import { describe, expect, it } from 'vitest'
import { ApprovalReasonEnum } from '@/features/agent-system/enum/agent-run.enum'
import { CommentStatusEnum } from '@/features/history/enum/comment.enum'
import type {
  AiKeyProvider,
  AiKeyStatus,
  AiKeyView,
  AiStarterView,
} from '../api/ai-keys.api'
import {
  aiKeyProblemFromFailureCause,
  aiKeyReadiness,
  isAiKeySetUp,
  isWaitingForAiKey,
  lastRunAiKeyMessage,
  lastRunAiKeyProblem,
  starterBannerMessage,
} from './ai-key-readiness'

const key = (provider: AiKeyProvider, status: AiKeyStatus): AiKeyView => ({
  provider,
  status,
  last4: '1234',
})

describe('aiKeyReadiness', () => {
  it('is missing when no key is saved', () => {
    expect(aiKeyReadiness([])).toEqual({ canRun: false, reason: 'missing' })
    expect(aiKeyReadiness(undefined)).toEqual({
      canRun: false,
      reason: 'missing',
    })
  })

  it('runs on a working OpenRouter key alone', () => {
    expect(aiKeyReadiness([key('openrouter', 'valid')])).toEqual({
      canRun: true,
    })
  })

  it('runs on a working OpenAI key alone', () => {
    expect(aiKeyReadiness([key('openai', 'valid')])).toEqual({ canRun: true })
  })

  // Unreachable was the provider having a moment, not the key.
  it('counts an unreachable key as usable', () => {
    expect(aiKeyReadiness([key('openrouter', 'unreachable')]).canRun).toBe(true)
    expect(aiKeyReadiness([key('openai', 'unreachable')]).canRun).toBe(true)
  })

  it('runs when one key works and the other does not', () => {
    expect(
      aiKeyReadiness([key('openrouter', 'invalid'), key('openai', 'valid')])
        .canRun
    ).toBe(true)
    expect(
      aiKeyReadiness([
        key('openrouter', 'valid'),
        key('openai', 'out_of_credit'),
      ]).canRun
    ).toBe(true)
  })

  it('names a rejected key', () => {
    expect(aiKeyReadiness([key('openrouter', 'invalid')])).toEqual({
      canRun: false,
      reason: 'invalid',
      provider: 'openrouter',
    })
    expect(aiKeyReadiness([key('openai', 'invalid')])).toEqual({
      canRun: false,
      reason: 'invalid',
      provider: 'openai',
    })
  })

  it('names a key that is out of credit', () => {
    expect(aiKeyReadiness([key('openrouter', 'out_of_credit')])).toEqual({
      canRun: false,
      reason: 'out_of_credit',
      provider: 'openrouter',
    })
    expect(aiKeyReadiness([key('openai', 'out_of_credit')])).toEqual({
      canRun: false,
      reason: 'out_of_credit',
      provider: 'openai',
    })
  })

  it("names OpenRouter's problem when neither saved key works", () => {
    expect(
      aiKeyReadiness([
        key('openai', 'invalid'),
        key('openrouter', 'out_of_credit'),
      ])
    ).toEqual({
      canRun: false,
      reason: 'out_of_credit',
      provider: 'openrouter',
    })
    expect(
      aiKeyReadiness([
        key('openai', 'out_of_credit'),
        key('openrouter', 'invalid'),
      ])
    ).toEqual({ canRun: false, reason: 'invalid', provider: 'openrouter' })
  })
})

describe('isAiKeySetUp', () => {
  it('is not set up without a key, or with only rejected keys', () => {
    expect(isAiKeySetUp(undefined)).toBe(false)
    expect(isAiKeySetUp([])).toBe(false)
    expect(
      isAiKeySetUp([key('openrouter', 'invalid'), key('openai', 'invalid')])
    ).toBe(false)
  })

  it('is set up with a usable key from either provider', () => {
    expect(isAiKeySetUp([key('openrouter', 'valid')])).toBe(true)
    expect(isAiKeySetUp([key('openai', 'valid')])).toBe(true)
    expect(isAiKeySetUp([key('openai', 'unreachable')])).toBe(true)
  })

  // The provider accepted it; the banner keeps asking for credit.
  it('is set up with a key that only needs credit', () => {
    expect(isAiKeySetUp([key('openrouter', 'out_of_credit')])).toBe(true)
    expect(isAiKeySetUp([key('openai', 'out_of_credit')])).toBe(true)
  })
})

describe('aiKeyProblemFromFailureCause', () => {
  it('maps the key failure causes', () => {
    expect(aiKeyProblemFromFailureCause('ai-key-missing')).toBe('missing')
    expect(aiKeyProblemFromFailureCause('ai-key-invalid')).toBe('invalid')
    expect(aiKeyProblemFromFailureCause('ai-key-out-of-credit')).toBe(
      'out_of_credit'
    )
  })

  it('is null for any other failure', () => {
    expect(aiKeyProblemFromFailureCause(undefined)).toBeNull()
    expect(aiKeyProblemFromFailureCause(null)).toBeNull()
    expect(aiKeyProblemFromFailureCause('')).toBeNull()
    expect(
      aiKeyProblemFromFailureCause('profile-token-unauthorized')
    ).toBeNull()
    expect(aiKeyProblemFromFailureCause('toString')).toBeNull()
  })
})

describe('lastRunAiKeyProblem', () => {
  const failed = (failureCause?: string) => ({
    status: 'failed',
    failureCause,
  })

  it('names what the keys need now after a run that failed on them', () => {
    expect(lastRunAiKeyProblem(failed('ai-key-missing'), [])).toBe('missing')
    expect(
      lastRunAiKeyProblem(failed('ai-key-invalid'), [key('openai', 'invalid')])
    ).toBe('invalid')
    expect(
      lastRunAiKeyProblem(failed('ai-key-missing'), [
        key('openrouter', 'out_of_credit'),
      ])
    ).toBe('out_of_credit')
  })

  it('is quiet once a usable key is saved', () => {
    expect(
      lastRunAiKeyProblem(failed('ai-key-missing'), [key('openai', 'valid')])
    ).toBeNull()
    expect(
      lastRunAiKeyProblem(failed('ai-key-invalid'), [
        key('openrouter', 'unreachable'),
      ])
    ).toBeNull()
  })

  it('is quiet for runs that did not fail on their keys', () => {
    expect(lastRunAiKeyProblem(null, [])).toBeNull()
    expect(
      lastRunAiKeyProblem(failed('profile-token-unauthorized'), [])
    ).toBeNull()
    expect(
      lastRunAiKeyProblem(
        { status: 'completed', failureCause: 'ai-key-missing' },
        []
      )
    ).toBeNull()
  })
})

describe('lastRunAiKeyMessage', () => {
  it('says what stopped the run', () => {
    expect(lastRunAiKeyMessage('missing')).toBe(
      "Last run didn't start: add an AI key"
    )
    expect(lastRunAiKeyMessage('invalid')).toBe(
      "Last run didn't start: your AI key was rejected"
    )
    expect(lastRunAiKeyMessage('out_of_credit')).toBe(
      "Last run didn't start: your AI key is out of credit"
    )
  })
})

describe('isWaitingForAiKey', () => {
  const waiting = ApprovalReasonEnum.WAITING_FOR_AI_KEY

  it('is true for a pending comment held for the key', () => {
    expect(
      isWaitingForAiKey({
        status: CommentStatusEnum.PENDING,
        approvalReason: waiting,
      })
    ).toBe(true)
  })

  it('is false once the comment is scheduled or has gone out', () => {
    expect(
      isWaitingForAiKey({
        status: CommentStatusEnum.SCHEDULED,
        approvalReason: waiting,
      })
    ).toBe(false)
    expect(
      isWaitingForAiKey({
        status: CommentStatusEnum.COMPLETED,
        approvalReason: waiting,
      })
    ).toBe(false)
  })

  it('is false for any other reason or none', () => {
    expect(
      isWaitingForAiKey({
        status: CommentStatusEnum.PENDING,
        approvalReason: ApprovalReasonEnum.ONBOARDING_PREVIEW,
      })
    ).toBe(false)
    expect(isWaitingForAiKey({ status: CommentStatusEnum.PENDING })).toBe(false)
    expect(isWaitingForAiKey(undefined)).toBe(false)
  })
})

describe('starterBannerMessage', () => {
  const starter = (over: Partial<AiStarterView> = {}): AiStarterView => ({
    active: true,
    limit: 15,
    used: 3,
    remaining: 12,
    waiting: 0,
    ...over,
  })

  it('counts the free comments down while they last', () => {
    expect(starterBannerMessage(starter())).toEqual({
      tone: 'info',
      message:
        'Your first 15 comments are on us: 12 left. Add your AI key so your agents keep going after that.',
    })
  })

  it('says the agents stopped once the free comments are used', () => {
    expect(
      starterBannerMessage(starter({ used: 15, remaining: 0, waiting: 8 }))
    ).toEqual({
      tone: 'warning',
      message:
        'Your 15 free comments are used, so your agents have stopped until you add an AI key. 8 more comments are written and waiting.',
    })
  })

  it('uses the singular for one waiting comment and says nothing of none', () => {
    expect(
      starterBannerMessage(starter({ remaining: 0, waiting: 1 }))?.message
    ).toMatch(/ 1 more comment is written and waiting\.$/)
    expect(
      starterBannerMessage(starter({ remaining: 0, waiting: 0 }))?.message
    ).toBe(
      'Your 15 free comments are used, so your agents have stopped until you add an AI key.'
    )
  })

  it('has nothing to say when the allowance does not apply', () => {
    expect(starterBannerMessage(undefined)).toBeNull()
    expect(starterBannerMessage(starter({ active: false }))).toBeNull()
    expect(starterBannerMessage(starter({ limit: 0, remaining: 0 }))).toBeNull()
  })
})
