import { Link, useLocation } from '@tanstack/react-router'
import { KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { IUser } from '@/features/auth/interface/user.interface'
import { useAiKeysQuery } from '../query/ai-keys.query'
import {
  AI_KEY_PROVIDER_NAMES,
  aiKeyReadiness,
} from '../utils/ai-key-readiness'

/**
 * Tells an account on its own AI keys that its agents can't run, and why.
 * Quiet while any saved key works, and while one can't be checked: that is
 * the provider being briefly unreachable, not something the customer has to
 * fix.
 */
export function AiKeyBanner({ user }: { user: IUser }) {
  const location = useLocation()
  const { data: keys, isSuccess } = useAiKeysQuery(Boolean(user.aiKeyRequired))
  if (!user.aiKeyRequired || !isSuccess) return null
  if (location.pathname.startsWith('/ai-keys')) return null

  const readiness = aiKeyReadiness(keys)
  if (readiness.canRun) return null

  let message: string
  if (readiness.reason === 'missing') {
    message = "Your agents can't run until you add an AI key."
  } else {
    const provider = AI_KEY_PROVIDER_NAMES[readiness.provider]
    message =
      readiness.reason === 'out_of_credit'
        ? `Your ${provider} key is out of credit, so your agents can't run. Add credit, then check the key again.`
        : `${provider} no longer accepts your key, so your agents can't run. Replace it.`
  }

  return (
    <div className='relative flex items-center justify-center gap-3 bg-amber-500 px-4 py-2.5 text-sm text-white'>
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
