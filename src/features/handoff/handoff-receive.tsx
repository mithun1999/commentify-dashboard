import { useEffect, useRef, useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import {
  getReadableErrorMessage,
  isApiRequestError,
} from '@/lib/connection-recovery'
import {
  checkHandoffReturn,
  describeHandoffFailure,
  takeHandoffSession,
} from '@/lib/handoff'
import { takePostLoginRedirect } from '@/lib/post-login-redirect'
import { Button } from '@/components/ui/button'
import { redeemHandoff } from '@/features/askmysocials/api'
import { verifyMagicLinkTokenHash } from '@/features/auth/utils/auth.util'
import { HandoffCard } from './status-card'

/**
 * Step 3: AskMySocials sent the browser back with a one-time code. Only a
 * code this tab asked for is redeemed; then Supabase gives this site its own
 * session. Any failure falls back to the normal sign-in page.
 */
export default function HandoffReceive({
  code,
  state,
}: {
  code?: string
  state?: string
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    // StrictMode runs effects twice; the stored state is single use.
    if (started.current) return
    started.current = true

    const stored = takeHandoffSession(sessionStorage)
    const check = checkHandoffReturn({ code, state }, stored.state)
    if (!check.ok) {
      setError(describeHandoffFailure(check.reason))
      return
    }

    ;(async () => {
      try {
        const { tokenHash } = await redeemHandoff(check.code, check.state)
        await verifyMagicLinkTokenHash(tokenHash)
        // `/` runs the usual checks: the welcome screen, then setup.
        router.history.replace(stored.next ?? takePostLoginRedirect() ?? '/')
      } catch (err) {
        setError(
          isApiRequestError(err) && err.status === 410
            ? 'This sign-in link has expired. They last a minute and work once.'
            : getReadableErrorMessage(err, 'The sign-in link did not work.')
        )
      }
    })()
  }, [code, state, router])

  if (!error) return <HandoffCard busy='Signing you in…' />

  return (
    <HandoffCard title="We couldn't sign you in with AskMySocials">
      <p className='text-muted-foreground text-sm'>{error}</p>
      <p className='text-muted-foreground text-sm'>
        Log in with the same email and password you use for AskMySocials.
      </p>
      <div className='flex justify-center gap-2'>
        <Button variant='outline' asChild>
          <Link to='/auth/handoff/start' search={{ from: 'commentify' }}>
            Try again
          </Link>
        </Button>
        <Button asChild>
          <Link to='/sign-in'>Log in</Link>
        </Button>
      </div>
    </HandoffCard>
  )
}
