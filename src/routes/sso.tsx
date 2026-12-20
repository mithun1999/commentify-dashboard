import { createFileRoute } from '@tanstack/react-router'
import Sso from '@/features/handoff/sso'

interface SsoSearch {
  to?: string
  state?: string
}

// Outside `_authenticated` on purpose: signing in only to hop to AskMySocials
// must not run Commentify's welcome, onboarding or plan redirects first.
export const Route = createFileRoute('/sso')({
  validateSearch: (search: Record<string, unknown>): SsoSearch => ({
    to: typeof search.to === 'string' ? search.to : undefined,
    state: typeof search.state === 'string' ? search.state : undefined,
  }),
  component: SsoRoute,
})

function SsoRoute() {
  const { to, state } = Route.useSearch()
  return <Sso to={to} state={state} />
}
