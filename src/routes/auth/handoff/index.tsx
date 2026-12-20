import { createFileRoute } from '@tanstack/react-router'
import HandoffReceive from '@/features/handoff/handoff-receive'

interface HandoffSearch {
  code?: string
  state?: string
}

// Outside `_authenticated`: there is no session yet when this page opens.
export const Route = createFileRoute('/auth/handoff/')({
  validateSearch: (search: Record<string, unknown>): HandoffSearch => ({
    code: typeof search.code === 'string' ? search.code : undefined,
    state: typeof search.state === 'string' ? search.state : undefined,
  }),
  component: HandoffRoute,
})

function HandoffRoute() {
  const { code, state } = Route.useSearch()
  return <HandoffReceive code={code} state={state} />
}
