import { CommentLengthEnum } from '@/features/settings/enum/setting.enum'
import type { RewriteCommentPayload } from '../api/post.api'

export type RewriteLength = 'same' | CommentLengthEnum

/** What the length menu offers. X has no room for a detailed reply. */
export function rewriteLengths(
  isX: boolean
): Array<{ value: RewriteLength; label: string }> {
  return [
    { value: 'same', label: 'Same length' },
    { value: CommentLengthEnum.SHORT, label: 'Short (10 words)' },
    { value: CommentLengthEnum.MEDIUM, label: 'Medium (15 words)' },
    { value: CommentLengthEnum.LONG, label: 'Long (25 words)' },
    ...(isX
      ? []
      : [
          {
            value: CommentLengthEnum.DETAILED,
            label: 'Detailed (40 to 100 words)',
          },
        ]),
  ]
}

/** The most characters each platform takes in one comment. */
export const commentCharLimit = (isX: boolean) => (isX ? 280 : 1250)

export function buildRewritePayload(input: {
  profileId: string
  activityUrn: string
  comment: string
  instruction: string
  length: RewriteLength
  useKnowledgeHub: boolean
}): RewriteCommentPayload {
  const instruction = input.instruction.trim()
  return {
    profileId: input.profileId,
    activityUrn: input.activityUrn,
    commentContent: input.comment,
    ...(instruction ? { instruction } : {}),
    ...(input.length === 'same' ? {} : { length: input.length }),
    useKnowledgeHub: input.useKnowledgeHub,
  }
}
