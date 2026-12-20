import { useNavigate } from '@tanstack/react-router'
import { usePostHog } from 'posthog-js/react'
import { Button } from '@/components/ui/button'
import { AiKeysForm } from '@/features/ai-keys/components/ai-keys-form'
import {
  useAiKeysQuery,
  useAiStarterQuery,
} from '@/features/ai-keys/query/ai-keys.query'
import {
  aiKeyOf,
  isAiKeySetUp,
} from '@/features/ai-keys/utils/ai-key-readiness'
import {
  appsumoAccounts,
  StartWithOneNote,
} from '@/features/appsumo/components/start-with-one'
import {
  useGetUserQuery,
  useUpdateOnboardingStatus,
} from '@/features/auth/query/user.query'
import { useTrackStepView } from '../hooks/useTrackStepView'
import { OnboardingCard } from '../onboarding-card'
import { OnboardingNavigation } from '../onboarding-navigation'

/**
 * The last setup step for an AppSumo license, in place of "where did you hear
 * about us" (AppSumo) and the trial (they already paid). The preview ran on
 * Commentify's key; the agents run on theirs.
 *
 * The key can wait. A buyer without an AI provider account would otherwise be
 * held here while they open one, unable to look around the product they just
 * bought. Their first account was connected and set up on the steps before,
 * and its agents post their first comments on Commentify's AI (the starter
 * allowance), so a buyer who skips the key still sees it work. The banner on
 * every dashboard page counts those comments down, and the agents stop once
 * they are used until a key is added.
 */
export function AiKeyStep() {
  useTrackStepView('ai-key')
  const posthog = usePostHog()
  const navigate = useNavigate()
  const { data: user } = useGetUserQuery()
  const { data: keys } = useAiKeysQuery(true)
  const { data: starter } = useAiStarterQuery(true)
  // Null when the allowance is off or no longer applies (a key is saved): the
  // copy then asks for the key up front.
  const freeComments =
    starter?.active && starter.limit > 0 && starter.remaining > 0
      ? starter.remaining
      : null
  const { updateOnboardingStatusAsync, isUpdatingOnboardingStatus } =
    useUpdateOnboardingStatus()

  const ready = isAiKeySetUp(keys)
  // `status` stays the OpenRouter key's, as it was before an OpenAI key alone
  // was enough.
  const keyStatuses = {
    status: aiKeyOf(keys, 'openrouter')?.status ?? 'missing',
    openAiStatus: aiKeyOf(keys, 'openai')?.status ?? 'missing',
  }
  const accounts = appsumoAccounts(user)

  const completeSetup = () =>
    updateOnboardingStatusAsync({
      status: 'completed',
      stepKey: 'identity',
      heardFrom: 'AppSumo',
    })

  const finish = async (): Promise<boolean> => {
    if (!ready) return false
    try {
      await completeSetup()
      posthog?.capture('onboarding_ai_key_completed', keyStatuses)
      return true
    } catch {
      return false
    }
  }

  const addLater = async () => {
    try {
      await completeSetup()
    } catch {
      return
    }
    posthog?.capture('onboarding_ai_key_later', keyStatuses)
    navigate({ to: '/' })
  }

  return (
    <div className='space-y-8'>
      <OnboardingCard
        title='Keep your agents running on your own AI key'
        description={
          freeComments
            ? `Your first ${freeComments} comments are on us. After that your agents write with your own AI key, so you pay your AI provider directly for what they use: usually a few dollars a month per account.`
            : 'Your preview ran on our AI key. From here your agents write with yours, so you pay your AI provider directly for what they use: usually a few dollars a month per account.'
        }
      >
        <div className='space-y-6'>
          <AiKeysForm />
          <p className='text-muted-foreground text-sm'>
            Tip: give the key a monthly limit with your provider. About $5 per
            account covers typical use.
          </p>
          <StartWithOneNote accounts={accounts} done />
          {!ready && (
            <p className='text-muted-foreground text-sm'>
              {freeComments
                ? `Save an OpenRouter or OpenAI key to finish. No key yet? Add it later from AI keys in the sidebar: your agents post their first ${freeComments} comments on our AI, then wait for your key.`
                : "Save an OpenRouter or OpenAI key to finish. No key yet? You can add it later from AI keys in the sidebar, but your agents can't run until you do."}
            </p>
          )}
        </div>
        <OnboardingNavigation
          nextStep='/'
          nextLabel='Finish'
          loading={isUpdatingOnboardingStatus}
          onNext={finish}
          currentStep='ai-key'
        />
        {!ready && (
          <div className='mt-3 flex justify-end'>
            <Button
              type='button'
              variant='link'
              size='sm'
              className='text-muted-foreground h-auto px-0'
              disabled={isUpdatingOnboardingStatus}
              onClick={addLater}
            >
              Add it later
            </Button>
          </div>
        )}
      </OnboardingCard>
    </div>
  )
}
