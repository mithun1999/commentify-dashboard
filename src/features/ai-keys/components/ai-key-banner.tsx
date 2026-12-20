import { Link, useLocation } from '@tanstack/react-router'
import { KeyRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import type { IUser } from '@/features/auth/interface/user.interface'
import { useAiKeysQuery, useAiStarterQuery } from '../query/ai-keys.query'
import {
  AI_KEY_PROVIDER_NAMES,
  aiKeyReadiness,
  starterBannerMessage,
} from '../utils/ai-key-readiness'

/**
 * Tells an account on its own AI keys that its agents can't run, and why.
 * Quiet while any saved key works, and while one can't be checked: that is
 * the provider being briefly unreachable, not something the customer has to
 * fix.
 *
 * With no key saved, the first comments run on Commentify's AI, so the banner
 * counts those down instead of saying the agents can't run, and says they
 * stopped once the free comments are used.
 */
export function AiKeyBanner({ user }: { user: IUser }) {
  const location = useLocation()
  const required = Boolean(user.aiKeyRequired)
  const { data: keys, isSuccess } = useAiKeysQuery(required)
  const readiness = aiKeyReadiness(keys)
  const missing =
    isSuccess && !readiness.canRun && readiness.reason === 'missing'
  const starter = useAiStarterQuery(required && missing)

  if (!required || !isSuccess) return null
  if (location.pathname.startsWith('/ai-keys')) return null
  if (readiness.canRun) return null
  // Wait for the allowance rather than flash "can't run" at an account whose
  // agents are running on its free comments.
  if (missing && starter.isPending) return null

  let message: string
  let tone: 'info' | 'warning' = 'warning'
  if (readiness.reason === 'missing') {
    const fromStarter = starterBannerMessage(starter.data)
    message =
      fromStarter?.message ?? "Your agents can't run until you add an AI key."
    tone = fromStarter?.tone ?? 'warning'
  } else {
    const provider = AI_KEY_PROVIDER_NAMES[readiness.provider]
    message =
      readiness.reason === 'out_of_credit'
        ? `Your ${provider} key is out of credit, so your agents can't run. Add credit, then check the key again.`
        : `${provider} no longer accepts your key, so your agents can't run. Replace it.`
  }

  return (
    <div
      className={cn(
        'relative flex items-center justify-center gap-3 px-4 py-2.5 text-sm',
        tone === 'info' ? 'bg-gray-900 text-white' : 'bg-amber-500 text-white'
      )}
    >
      <KeyRound className='h-4 w-4 shrink-0' />
      <span className='font-medium'>{message}</span>
      <Button
        size='sm'
        variant='secondary'
        className='h-7 bg-white/90 text-gray-900 hover:bg-white'
        asChild
      >
        <Link to='/ai-keys'>
          {readiness.reason === 'missing' ? 'Add key' : 'Fix it'}
        </Link>
      </Button>
    </div>
  )
}
