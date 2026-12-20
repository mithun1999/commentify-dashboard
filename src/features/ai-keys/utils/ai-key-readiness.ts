import { ApprovalReasonEnum } from '@/features/agent-system/enum/agent-run.enum'
import { CommentStatusEnum } from '@/features/history/enum/comment.enum'
import type { IPostComment } from '@/features/history/interface/post.interface'
import type {
  AiKeyProvider,
  AiKeyStatus,
  AiKeyView,
  AiStarterView,
} from '../api/ai-keys.api'

/**
 * When an account on its own AI keys can run its agents, and why not.
 *
 * Either key is enough: a working OpenRouter key or a working OpenAI key.
 * OpenRouter stays the recommended one, since on OpenAI alone the steps built
 * on other models run on a GPT stand-in. This mirrors the backend's rule, so
 * the dashboard says the agents can't run exactly when the backend refuses.
 */

export const AI_KEY_PROVIDER_NAMES: Record<AiKeyProvider, string> = {
  openrouter: 'OpenRouter',
  openai: 'OpenAI',
}

/** Why the agents can't run. */
type AiKeyProblem = 'missing' | 'invalid' | 'out_of_credit'

type AiKeyReadiness =
  | { canRun: true }
  | { canRun: false; reason: 'missing' }
  | {
      canRun: false
      reason: 'invalid' | 'out_of_credit'
      /** The saved key the reason is about. */
      provider: AiKeyProvider
    }

/**
 * A key the agents can run on. `unreachable` counts: that was the provider
 * having a moment when the key was last checked, not the key.
 */
export function isUsableAiKeyStatus(status: AiKeyStatus | undefined): boolean {
  return status === 'valid' || status === 'unreachable'
}

export function aiKeyOf(
  keys: readonly AiKeyView[] | undefined,
  provider: AiKeyProvider
): AiKeyView | undefined {
  return keys?.find((k) => k.provider === provider)
}

export function aiKeyReadiness(
  keys: readonly AiKeyView[] | undefined
): AiKeyReadiness {
  const saved = keys ?? []
  if (saved.some((k) => isUsableAiKeyStatus(k.status))) return { canRun: true }
  // With both saved and neither working, name OpenRouter's problem: it is the
  // key we recommend fixing.
  const key = aiKeyOf(saved, 'openrouter') ?? aiKeyOf(saved, 'openai')
  if (!key) return { canRun: false, reason: 'missing' }
  return {
    canRun: false,
    reason: key.status === 'out_of_credit' ? 'out_of_credit' : 'invalid',
    provider: key.provider,
  }
}

/**
 * Setup (onboarding, redeeming a license) counts a key as added once one is
 * saved that its provider accepted. That is every usable key, plus one that
 * only needs credit: the banner keeps asking for that, and the key form says
 * where to add it.
 */
export function isAiKeySetUp(keys: readonly AiKeyView[] | undefined): boolean {
  return (keys ?? []).some(
    (k) => isUsableAiKeyStatus(k.status) || k.status === 'out_of_credit'
  )
}

/**
 * Runs the backend could not start because of the account's AI keys are
 * recorded as failed with one of these causes.
 */
const FAILURE_CAUSE_PROBLEMS = new Map<string, AiKeyProblem>([
  ['ai-key-missing', 'missing'],
  ['ai-key-invalid', 'invalid'],
  ['ai-key-out-of-credit', 'out_of_credit'],
])

/** The key problem a run failed on, or null when it failed for anything else. */
export function aiKeyProblemFromFailureCause(
  failureCause: string | null | undefined
): AiKeyProblem | null {
  return (failureCause && FAILURE_CAUSE_PROBLEMS.get(failureCause)) || null
}

/**
 * What to tell the owner about a last run that didn't start because of their
 * AI keys, or null when there is nothing to say: the run did not fail on its
 * keys, or a usable key has been saved since and the next run goes ahead.
 * The problem named is the one the keys have now, since that is what the
 * owner has to fix.
 */
export function lastRunAiKeyProblem(
  run: { status?: string; failureCause?: string } | null | undefined,
  keys: readonly AiKeyView[] | undefined
): AiKeyProblem | null {
  if (run?.status !== 'failed') return null
  if (!aiKeyProblemFromFailureCause(run.failureCause)) return null
  const readiness = aiKeyReadiness(keys)
  return readiness.canRun ? null : readiness.reason
}

export function lastRunAiKeyMessage(problem: AiKeyProblem): string {
  switch (problem) {
    case 'missing':
      return "Last run didn't start: add an AI key"
    case 'invalid':
      return "Last run didn't start: your AI key was rejected"
    case 'out_of_credit':
      return "Last run didn't start: your AI key is out of credit"
  }
}

/**
 * A queued comment that was due while the account had no working AI key and
 * came back to the queue instead of going out. Only while it is still
 * pending: the backend clears the reason once a key is saved, and a comment
 * that has gone out since has nothing left to wait for.
 */
export function isWaitingForAiKey(
  comment: Pick<IPostComment, 'status' | 'approvalReason'> | null | undefined
): boolean {
  return (
    comment?.approvalReason === ApprovalReasonEnum.WAITING_FOR_AI_KEY &&
    comment.status === CommentStatusEnum.PENDING
  )
}

/**
 * What the banner tells an account with no key saved, given its starter
 * allowance: a heads-up while its free comments last, and a stop once they
 * are spent. Null when the allowance is off, so the banner falls back to
 * "can't run until you add a key".
 */
export function starterBannerMessage(
  starter: AiStarterView | undefined
): { tone: 'info' | 'warning'; message: string } | null {
  if (!starter?.active || starter.limit <= 0) return null
  const { limit, remaining, waiting } = starter
  if (remaining > 0) {
    return {
      tone: 'info',
      message: `Your first ${limit} comments are on us: ${remaining} left. Add your AI key so your agents keep going after that.`,
    }
  }
  const queued =
    waiting === 1
      ? ' 1 more comment is written and waiting.'
      : waiting > 1
        ? ` ${waiting} more comments are written and waiting.`
        : ''
  return {
    tone: 'warning',
    message: `Your ${limit} free comments are used, so your agents have stopped until you add an AI key.${queued}`,
  }
}
