import { useEffect } from 'react'
import { envConfig } from '@/config/env.config'
import { beginHandoff } from '@/lib/handoff'
import { HandoffCard } from './status-card'

/**
 * Step 1 on the receiving side: Commentify asks AskMySocials to send the
 * signed-in user over ("Run this automatically with Commentify" inside
 * AskMySocials lands here).
 */
export default function HandoffStart({ next }: { next?: string }) {
  useEffect(() => {
    const url = beginHandoff(sessionStorage, envConfig.askmysocialsAppUrl, {
      next,
    })
    window.location.replace(url)
  }, [next])

  return <HandoffCard busy='Taking you to AskMySocials to sign in…' />
}
