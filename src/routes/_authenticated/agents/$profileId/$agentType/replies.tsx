import { createFileRoute } from '@tanstack/react-router'
import { OwnPostReplies } from '@/features/own-post-replies/components/own-post-replies'

export const Route = createFileRoute(
  '/_authenticated/agents/$profileId/$agentType/replies'
)({
  component: OwnPostReplies,
})
