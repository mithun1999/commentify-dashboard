import { KeyRound } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { IPostComment } from '@/features/history/interface/post.interface'
import { isWaitingForAiKey } from '../utils/ai-key-readiness'

/** Marks a queued comment that is waiting for the account's AI key. */
export function WaitingForAiKeyBadge({
  comment,
}: {
  comment?: Pick<IPostComment, 'status' | 'approvalReason'>
}) {
  if (!isWaitingForAiKey(comment)) return null

  return (
    <Badge
      variant='outline'
      className='mb-1 border-amber-300 bg-amber-50 text-amber-800'
      title="This comment was due while your AI key wasn't working. Add a working key and it goes out on its own."
    >
      <KeyRound />
      Waiting for your AI key
    </Badge>
  )
}
