import { createFileRoute } from '@tanstack/react-router'
import HandoffStart from '@/features/handoff/handoff-start'

interface HandoffStartSearch {
  /** Informational (docs/askmysocials-api.md); this app only receives from AskMySocials. */
  from?: string
  /** Where to land once signed in; same-origin paths only. */
  next?: string
}

export const Route = createFileRoute('/auth/handoff/start')({
  validateSearch: (search: Record<string, unknown>): HandoffStartSearch => ({
    from: typeof search.from === 'string' ? search.from : undefined,
    next: typeof search.next === 'string' ? search.next : undefined,
  }),
  component: HandoffStartRoute,
})

function HandoffStartRoute() {
  const { next } = Route.useSearch()
  return <HandoffStart next={next} />
}
