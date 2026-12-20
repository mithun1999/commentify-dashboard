import { describe, expect, it } from 'vitest'
import {
  HANDOFF_NEXT_KEY,
  HANDOFF_STATE_KEY,
  beginHandoff,
  buildHandoffStartUrl,
  buildSsoUrl,
  checkHandoffReturn,
  createHandoffState,
  parseSsoRequest,
  safeNextPath,
  takeHandoffSession,
} from './handoff'

function memoryStorage() {
  const store = new Map<string, string>()
  return {
    store,
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
}

describe('createHandoffState', () => {
  it('is 32 random bytes in base64url', () => {
    const state = createHandoffState()
    expect(state).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(createHandoffState()).not.toBe(state)
  })

  it('encodes the bytes it is given', () => {
    const state = createHandoffState((array) => array.fill(255))
    expect(state).toBe('_'.repeat(42) + '8')
  })
})

describe('handoff start (receiving side)', () => {
  it('stores the state and sends the browser to the AskMySocials /sso', () => {
    const storage = memoryStorage()
    const url = beginHandoff(storage, 'http://localhost:5174/', {
      state: 'abc',
      next: '/agents',
    })
    expect(url).toBe('http://localhost:5174/sso?to=commentify&state=abc')
    expect(storage.store.get(HANDOFF_STATE_KEY)).toBe('abc')
    expect(storage.store.get(HANDOFF_NEXT_KEY)).toBe('/agents')
  })

  it('drops an off-site next and a stale one', () => {
    const storage = memoryStorage()
    storage.setItem(HANDOFF_NEXT_KEY, '/old')
    beginHandoff(storage, 'https://app.askmysocials.com', {
      next: 'https://evil.example',
    })
    expect(storage.store.has(HANDOFF_NEXT_KEY)).toBe(false)
  })

  it('builds the other app start and sso URLs', () => {
    expect(buildSsoUrl('https://app.askmysocials.com', 'commentify', 's')).toBe(
      'https://app.askmysocials.com/sso?to=commentify&state=s'
    )
    expect(
      buildHandoffStartUrl('https://app.askmysocials.com/', 'askmysocials')
    ).toBe('https://app.askmysocials.com/auth/handoff/start?from=askmysocials')
  })
})

describe('parseSsoRequest (sending side)', () => {
  it('accepts a handoff to AskMySocials', () => {
    expect(parseSsoRequest({ to: 'askmysocials', state: 's1' })).toEqual({
      ok: true,
      target: 'askmysocials',
      state: 's1',
    })
  })

  it('refuses itself, unknown targets and a missing state', () => {
    expect(parseSsoRequest({ to: 'commentify', state: 's' })).toMatchObject({
      ok: false,
      reason: 'unknown-target',
    })
    expect(parseSsoRequest({ to: 'evil', state: 's' }).ok).toBe(false)
    expect(parseSsoRequest({ to: 'askmysocials' })).toMatchObject({
      ok: false,
      reason: 'missing-state',
    })
  })
})

describe('checkHandoffReturn (receiving side)', () => {
  it('accepts a code whose state matches the one this tab stored', () => {
    expect(checkHandoffReturn({ code: 'c', state: 's' }, 's')).toEqual({
      ok: true,
      code: 'c',
      state: 's',
    })
  })

  it('refuses a code this tab never asked for', () => {
    expect(checkHandoffReturn({ code: 'c', state: 's' }, null)).toMatchObject({
      reason: 'no-handoff-started',
    })
    expect(checkHandoffReturn({ code: 'c', state: 'x' }, 's')).toMatchObject({
      reason: 'state-mismatch',
    })
    expect(checkHandoffReturn({ code: 'c' }, 's')).toMatchObject({
      reason: 'state-mismatch',
    })
    expect(checkHandoffReturn({ state: 's' }, 's')).toMatchObject({
      reason: 'missing-code',
    })
  })

  it('uses the stored state once', () => {
    const storage = memoryStorage()
    beginHandoff(storage, 'http://x', { state: 's', next: '/agents' })
    expect(takeHandoffSession(storage)).toEqual({ state: 's', next: '/agents' })
    expect(takeHandoffSession(storage)).toEqual({ state: null, next: null })
  })
})

describe('safeNextPath', () => {
  it('keeps same-origin paths only', () => {
    expect(safeNextPath('/oauth/consent?request=1')).toBe(
      '/oauth/consent?request=1'
    )
    expect(safeNextPath('//evil.example')).toBeNull()
    expect(safeNextPath('/\\evil.example')).toBeNull()
    expect(safeNextPath('https://evil.example')).toBeNull()
    expect(safeNextPath(undefined)).toBeNull()
  })
})
