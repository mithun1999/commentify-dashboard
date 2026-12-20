import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { envConfig } from '@/config/env.config'
import { useAuthStore } from '@/stores/auth.store'
import { getReadableErrorMessage } from '@/lib/connection-recovery'
import { describeHandoffFailure, parseSsoRequest } from '@/lib/handoff'
import { rememberPostLoginRedirect } from '@/lib/post-login-redirect'
import { Button } from '@/components/ui/button'
import { createHandoff } from '@/features/askmysocials/api'
import { HandoffCard } from './status-card'

/**
 * Step 2 on the sending side: AskMySocials asked Commentify to sign this user
 * in over there (`/sso?to=askmysocials&state=…`). Sign in here first if
 * needed, then ask the backend for a one-time code bound to AskMySocials'
 * state and follow its redirect.
 */
export default function Sso({ to, state }: { to?: string; state?: string }) {
  const navigate = useNavigate()
  const isSessionLoaded = useAuthStore((s) => s.isSessionLoaded)
  const signedIn = useAuthStore((s) => Boolean(s.session?.user?.id))
  const request = useMemo(() => parseSsoRequest({ to, state }), [to, state])
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const sent = useRef<number | null>(null)

  useEffect(() => {
    if (!request.ok || !isSessionLoaded) return
    if (!signedIn) {
      // Every sign-in lands on `/`, which brings the user back here.
      const params = new URLSearchParams({ to: to ?? '', state: state ?? '' })
      rememberPostLoginRedirect(`/sso?${params.toString()}`)
      navigate({ to: '/sign-in', replace: true })
      return
    }
    if (sent.current === attempt) return
    sent.current = attempt
    setError(null)
    createHandoff(request.target, request.state)
      .then(({ redirectUrl }) => window.location.replace(redirectUrl))
      .catch((err) =>
        setError(
          getReadableErrorMessage(
            err,
            "We couldn't open AskMySocials. Try again."
          )
        )
      )
  }, [request, isSessionLoaded, signedIn, to, state, navigate, attempt])

  if (!request.ok) {
    return (
      <HandoffCard title="This link can't sign you in">
        <p className='text-muted-foreground text-sm'>
          {describeHandoffFailure(request.reason)}
        </p>
        <Button asChild>
          <a href={envConfig.askmysocialsAppUrl}>Go to AskMySocials</a>
        </Button>
      </HandoffCard>
    )
  }

  if (error) {
    return (
      <HandoffCard title="We couldn't open AskMySocials">
        <p className='text-muted-foreground text-sm'>{error}</p>
        <div className='flex justify-center gap-2'>
          <Button variant='outline' asChild>
            <a href={envConfig.askmysocialsAppUrl}>Log in to AskMySocials</a>
          </Button>
          <Button onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
        </div>
      </HandoffCard>
    )
  }

  return <HandoffCard busy='Opening AskMySocials…' />
}
