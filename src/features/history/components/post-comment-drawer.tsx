import { useEffect, useRef, useState } from 'react'
import { Sparkles, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useProfileStore } from '@/stores/profile.store'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { LoadingButton } from '@/components/ui/LoadingButton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useHasNotes } from '@/features/library/query/library.query'
import { IPost } from '../interface/post.interface'
import {
  useRewritePostComment,
  useUpdatePostComment,
} from '../query/post.query'
import {
  buildRewritePayload,
  commentCharLimit,
  rewriteLengths,
  type RewriteLength,
} from '../utils/comment-rewrite'

interface PostCommentDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  post: IPost | null
}

export function PostCommentDrawer({ open, onOpenChange, post }: PostCommentDrawerProps) {
  const [commentContent, setCommentContent] = useState('')
  const [instruction, setInstruction] = useState('')
  const [length, setLength] = useState<RewriteLength>('same')
  const [useKnowledgeHub, setUseKnowledgeHub] = useState(true)
  /** The text before the last rewrite, for Undo. */
  const [previous, setPrevious] = useState<string | null>(null)

  const isX = useProfileStore((s) => s.activeProfile?.platform) === 'twitter'
  const hasNotes = useHasNotes(post?.profileId, open) ?? false

  // A rewrite that lands after another comment was opened must not fill it.
  const currentUrn = useRef<string | undefined>(undefined)
  useEffect(() => {
    currentUrn.current = post?.activityUrn
    setCommentContent(post?.comment?.content ?? '')
    setInstruction('')
    setLength('same')
    setPrevious(null)
  }, [post])

  const { updateComment, isUpdatingComment } = useUpdatePostComment(() => {
    onOpenChange(false)
  })
  const { rewriteComment, isRewritingComment } = useRewritePostComment()

  const handleSave = () => {
    if (!post) return
    updateComment({
      profileId: post.profileId,
      activityUrn: post.activityUrn,
      commentContent,
    })
  }

  const handleRewrite = () => {
    if (!post) return
    rewriteComment(
      buildRewritePayload({
        profileId: post.profileId,
        activityUrn: post.activityUrn,
        comment: commentContent,
        instruction,
        length,
        useKnowledgeHub: hasNotes && useKnowledgeHub,
      }),
      {
        onSuccess: ({ comment }, sent) => {
          if (currentUrn.current !== sent.activityUrn) return
          setPrevious(sent.commentContent)
          setCommentContent(comment)
        },
      }
    )
  }

  const handleUndo = () => {
    if (previous === null) return
    setCommentContent(previous)
    setPrevious(null)
  }

  const charLimit = commentCharLimit(isX)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex flex-col sm:max-w-lg'>
        <SheetHeader className='text-left'>
          <SheetTitle>Edit Comment</SheetTitle>
          <SheetDescription>
            Edit it yourself, or tell the AI what to change.
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 space-y-4 overflow-y-auto px-4 py-2'>
          <div>
            <div className='text-sm font-medium mb-1'>Post</div>
            <div className='text-muted-foreground max-h-60 overflow-y-auto whitespace-pre-wrap rounded-md border p-3 text-sm'>
              {post?.content ?? '--'}
            </div>
          </div>

          <div>
            <Label htmlFor='comment-text' className='mb-1'>
              Comment
            </Label>
            <Textarea
              id='comment-text'
              value={commentContent}
              onChange={(e) => setCommentContent(e.target.value)}
              placeholder='Enter your comment'
              className='min-h-32'
              disabled={isRewritingComment}
            />
            <div className='mt-1 flex min-h-7 items-center justify-between'>
              <span
                className={cn(
                  'text-xs',
                  commentContent.length > charLimit
                    ? 'text-destructive'
                    : 'text-muted-foreground'
                )}
              >
                {commentContent.length} / {charLimit} characters
              </span>
              {previous !== null && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-7'
                  onClick={handleUndo}
                  disabled={isRewritingComment}
                >
                  <Undo2 className='h-4 w-4' />
                  Undo rewrite
                </Button>
              )}
            </div>
          </div>

          <div className='space-y-3 rounded-lg border p-3'>
            <div>
              <Label htmlFor='comment-instruction' className='mb-1'>
                What would you like to change?
              </Label>
              <Textarea
                id='comment-instruction'
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder='Say what to change, like "friendlier, and ask a question". Or give your opinion: "I think most teams skip this step".'
                rows={3}
                maxLength={1000}
              />
            </div>

            <div className='flex items-center justify-between gap-3'>
              <Label htmlFor='comment-length'>Length</Label>
              <Select
                value={length}
                onValueChange={(v) => setLength(v as RewriteLength)}
              >
                <SelectTrigger id='comment-length' className='w-[230px]'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {rewriteLengths(isX).map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {hasNotes && (
              <div className='flex items-center justify-between gap-3'>
                <Label htmlFor='comment-knowledge-hub'>
                  Use my Knowledge Hub
                </Label>
                <Switch
                  id='comment-knowledge-hub'
                  checked={useKnowledgeHub}
                  onCheckedChange={setUseKnowledgeHub}
                />
              </div>
            )}

            <LoadingButton
              type='button'
              variant='secondary'
              className='w-full'
              loading={isRewritingComment}
              disabled={!post || isUpdatingComment}
              onClick={handleRewrite}
            >
              {!isRewritingComment && <Sparkles className='h-4 w-4' />}
              {isRewritingComment ? 'Rewriting…' : 'Rewrite with AI'}
            </LoadingButton>
            <p className='text-muted-foreground text-xs'>
              Nothing is saved until you click Save changes.
            </p>
          </div>
        </div>

        <SheetFooter className='gap-2'>
          <Button variant='outline' onClick={() => onOpenChange(false)} disabled={isUpdatingComment}>
            Close
          </Button>
          <Button
            onClick={handleSave}
            disabled={isUpdatingComment || isRewritingComment}
          >
            Save changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
