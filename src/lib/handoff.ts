/**
 * Signed-in handoff between Commentify and AskMySocials
 * (docs/askmysocials-api.md section 1, plan 6.5). Pure helpers, so the
 * security-relevant parts (state, target checks, return validation) are
 * unit-tested; the pages only wire them to the router and the API.
 *
 * Receiving app R, sending app S:
 * 1. R /auth/handoff/start: make `state`, keep it in sessionStorage, go to
 *    <S>/sso?to=<R product>&state=<state>.
 * 2. S /sso: sign in if needed, POST /auth/handoff {target, state}, follow
 *    the redirectUrl.
 * 3. R /auth/handoff?code&state: state must match sessionStorage, then
 *    POST /auth/handoff/redeem and verifyOtp.
 */

export type Product = 'askmysocials' | 'commentify'

export const THIS_PRODUCT: Product = 'commentify'
export const OTHER_PRODUCT: Product = 'askmysocials'

export const HANDOFF_STATE_KEY = 'handoff_state'
export const HANDOFF_NEXT_KEY = 'handoff_next'

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** 32 random bytes, base64url: what the receiving app binds the handoff to. */
export function createHandoffState(
  getRandomValues: (array: Uint8Array) => Uint8Array = (array) =>
    crypto.getRandomValues(array)
): string {
  return base64UrlEncode(getRandomValues(new Uint8Array(32)))
}

/** A same-origin path, or null. Keeps a crafted `next` from leaving the app. */
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== 'string') return null
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\'))
    return null
  return next
}

/** Step 1: where the receiving app sends the browser. */
export function buildSsoUrl(
  senderAppUrl: string,
  receiver: Product,
  state: string
): string {
  const params = new URLSearchParams({ to: receiver, state })
  return `${senderAppUrl.replace(/\/+$/, '')}/sso?${params.toString()}`
}

/** Where to send someone to start a handoff into the other app. */
export function buildHandoffStartUrl(
  receiverAppUrl: string,
  receiver: Product
) {
  const params = new URLSearchParams({ from: receiver })
  return `${receiverAppUrl.replace(/\/+$/, '')}/auth/handoff/start?${params.toString()}`
}

/**
 * Step 1, with storage: remember the state (and where to land afterwards)
 * and return the URL to leave for.
 */
export function beginHandoff(
  storage: StorageLike,
  senderAppUrl: string,
  options: { next?: unknown; state?: string } = {}
): string {
  const state = options.state ?? createHandoffState()
  storage.setItem(HANDOFF_STATE_KEY, state)
  const next = safeNextPath(options.next)
  if (next) storage.setItem(HANDOFF_NEXT_KEY, next)
  else storage.removeItem(HANDOFF_NEXT_KEY)
  return buildSsoUrl(senderAppUrl, THIS_PRODUCT, state)
}

export type SsoRequest =
  | { ok: true; target: Product; state: string }
  | { ok: false; reason: 'missing-state' | 'unknown-target' }

/**
 * Step 2, on the sending side. Only the other product is a valid target:
 * the backend picks the redirect origin from its own list, but refusing
 * early gives a clear message instead of a failed request.
 */
export function parseSsoRequest(search: {
  to?: unknown
  state?: unknown
}): SsoRequest {
  const state = typeof search.state === 'string' ? search.state.trim() : ''
  if (search.to !== OTHER_PRODUCT)
    return { ok: false, reason: 'unknown-target' }
  if (!state) return { ok: false, reason: 'missing-state' }
  return { ok: true, target: OTHER_PRODUCT, state }
}

export type HandoffReturn =
  | { ok: true; code: string; state: string }
  | {
      ok: false
      reason: 'missing-code' | 'no-handoff-started' | 'state-mismatch'
    }

/**
 * Step 3: the code may only be redeemed when this browser tab started the
 * handoff with the same state. Without that check, a link from someone
 * else could sign the user into the sender's account.
 */
export function checkHandoffReturn(
  search: { code?: unknown; state?: unknown },
  storedState: string | null
): HandoffReturn {
  const code = typeof search.code === 'string' ? search.code : ''
  const state = typeof search.state === 'string' ? search.state : ''
  if (!code) return { ok: false, reason: 'missing-code' }
  if (!storedState) return { ok: false, reason: 'no-handoff-started' }
  if (!state || !constantTimeEqual(state, storedState))
    return { ok: false, reason: 'state-mismatch' }
  return { ok: true, code, state }
}

/** Read and clear the stored state and landing path: single use. */
export function takeHandoffSession(storage: StorageLike): {
  state: string | null
  next: string | null
} {
  const state = storage.getItem(HANDOFF_STATE_KEY)
  const next = safeNextPath(storage.getItem(HANDOFF_NEXT_KEY))
  storage.removeItem(HANDOFF_STATE_KEY)
  storage.removeItem(HANDOFF_NEXT_KEY)
  return { state, next }
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export function describeHandoffFailure(
  reason:
    | Extract<HandoffReturn, { ok: false }>['reason']
    | Extract<SsoRequest, { ok: false }>['reason']
): string {
  switch (reason) {
    case 'missing-code':
    case 'missing-state':
      return 'This sign-in link is incomplete.'
    case 'no-handoff-started':
    case 'state-mismatch':
      return "This sign-in link wasn't started in this browser tab, so we didn't use it."
    case 'unknown-target':
      return "This sign-in link doesn't point anywhere we know."
  }
}
