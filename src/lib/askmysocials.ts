/**
 * Commentify's side of AskMySocials (docs/askmysocials-api.md sections 2, 3
 * and 8). Pure helpers, so the decisions that gate a user are unit-tested;
 * the pages only wire them to the router and the API.
 */
import type { IUser } from '@/features/auth/interface/user.interface'

export const ASKMYSOCIALS_SITE_URL = 'https://www.askmysocials.com'
export const COMMENTIFY_TERMS_URL = 'https://commentify.co/terms'

/**
 * `POST /commentify/join` accepts `importAccountIds` but does not act on them
 * yet: Commentify profiles are still connected with the Commentify extension
 * (docs/askmysocials-api.md section 8). The welcome screen keeps its import
 * list hidden until the backend imports, so nobody is promised accounts that
 * never arrive.
 */
export const IMPORT_FROM_AMS_ENABLED: boolean = false

export type AmsMemberStatus = 'trial' | 'active' | 'expired' | 'left'

export interface AmsMember {
  joinedAt: string
  source: 'direct' | 'commentify' | 'claude'
  termsAcceptedAt: string
  marketingConsent: boolean
  status: AmsMemberStatus
  trialEndsAt?: string
  eligible?: boolean
}

/** `GET /ams/me`. */
export interface AmsMe {
  user: { id: string; email: string; firstName?: string; lastName?: string }
  member: AmsMember | null
  commentify: { joined: boolean }
}

export type AmsPlatform =
  | 'linkedin'
  | 'twitter'
  | 'reddit'
  | 'threads'
  | 'substack'

/** One entry of `GET /ams/accounts`. */
export interface AmsAccount {
  id: string
  platform: AmsPlatform
  handle: string
  displayName: string
  avatarUrl?: string
  enabled: boolean
  sessionStatus: 'ok' | 'action_required'
  source: 'extension' | 'import' | 'app_password'
  linkedToCommentify: boolean
}

/**
 * Someone who signed up through AskMySocials and has not yet agreed to
 * Commentify's terms. Accounts without `signupProduct` predate AskMySocials
 * and are Commentify accounts.
 */
export function needsCommentifyWelcome(
  user: Pick<IUser, 'signupProduct' | 'commentifyJoinedAt'> | null | undefined
): boolean {
  return user?.signupProduct === 'askmysocials' && !user.commentifyJoinedAt
}

/**
 * Whether this person uses AskMySocials. Anything short of a loaded
 * membership (an older backend without `/ams/me`, a failed read, someone who
 * left) counts as no.
 */
export function isAskMySocialsMember(me: AmsMe | null | undefined): boolean {
  return Boolean(me?.member && me.member.status !== 'left')
}

/** Commentify has no Threads or Substack (plan 5.4). */
const COMMENTIFY_PLATFORMS: readonly AmsPlatform[] = [
  'linkedin',
  'twitter',
  'reddit',
]

/** AskMySocials accounts Commentify could take over, not already shared. */
export function importableFromAskMySocials(
  accounts: AmsAccount[] | null | undefined
): AmsAccount[] {
  return (accounts ?? []).filter(
    (account) =>
      COMMENTIFY_PLATFORMS.includes(account.platform) &&
      !account.linkedToCommentify
  )
}

export function amsPlatformLabel(platform: AmsPlatform): string {
  switch (platform) {
    case 'linkedin':
      return 'LinkedIn'
    case 'twitter':
      return 'X'
    case 'reddit':
      return 'Reddit'
    case 'threads':
      return 'Threads'
    case 'substack':
      return 'Substack'
  }
}
