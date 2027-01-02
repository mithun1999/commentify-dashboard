import { useId, useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { IconExternalLink } from '@tabler/icons-react'
import { LoadingButton } from '@/components/ui/LoadingButton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { IOwnPostReply } from '../interface/own-post-replies.interface'
import {
  useApproveReply,
  useDismissReply,
  useTakeBackReply,
} from '../query/own-post-replies.query'
import {
  approvalFor,
  canSendDm,
  dmBlockedText,
  excerpt,
  goesOut,
  noteFor,
  startingReply,
} from '../utils/reply-words'

const KIND_LABEL: Partial<Record<NonNullable<IOwnPostReply['kind']>, string>> =
  {
    asked: 'Asked for it',
    question: 'Question',
  }

/** One comment with its answer, in whichever list it is in. */
export function ReplyCard({
  profileId,
  item,
}: {
  profileId: string
  item: IOwnPostReply
}) {
  const note = noteFor(item)
  return (
    <Card className='gap-4 p-4'>
      <TheComment item={item} />
      {note && (
        <p className='rounded-md border border-amber-500/50 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/20 dark:text-amber-200'>
          {note}
        </p>
      )}
      {item.status === 'pending' ? (
        <ReviewForm profileId={profileId} item={item} />
      ) : (
        <Outgoing profileId={profileId} item={item} />
      )}
    </Card>
  )
}

function TheComment({ item }: { item: IOwnPostReply }) {
  const { commenter, comment, post } = item
  const name = commenter.name || 'LinkedIn member'
  const kind = item.kind && KIND_LABEL[item.kind]
  return (
    <div className='flex gap-3'>
      <Avatar className='size-9'>
        <AvatarImage src={commenter.avatarUrl} alt='' />
        <AvatarFallback>{name.charAt(0)}</AvatarFallback>
      </Avatar>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
          {commenter.url ? (
            <a
              href={commenter.url}
              target='_blank'
              rel='noreferrer'
              className='text-sm font-medium hover:underline'
            >
              {name}
            </a>
          ) : (
            <span className='text-sm font-medium'>{name}</span>
          )}
          {kind && <Badge variant='secondary'>{kind}</Badge>}
          {comment.at && (
            <span className='text-muted-foreground text-xs'>
              {formatDistanceToNow(new Date(comment.at), { addSuffix: true })}
            </span>
          )}
          {comment.url && (
            <a
              href={comment.url}
              target='_blank'
              rel='noreferrer'
              className='text-muted-foreground hover:text-foreground ml-auto flex items-center gap-1 text-xs'
            >
              See on LinkedIn
              <IconExternalLink aria-hidden className='size-3.5' />
            </a>
          )}
        </div>
        {commenter.headline && (
          <p className='text-muted-foreground truncate text-xs'>
            {commenter.headline}
          </p>
        )}
        <p className='mt-2 text-sm break-words whitespace-pre-wrap'>
          {comment.text}
        </p>
        {post.text && (
          <p className='text-muted-foreground mt-2 text-xs'>
            On your post: {excerpt(post.text)}
          </p>
        )}
      </div>
    </div>
  )
}

function ReviewForm({
  profileId,
  item,
}: {
  profileId: string
  item: IOwnPostReply
}) {
  const id = useId()
  const dmOffered = canSendDm(item)
  const [withDm, setWithDm] = useState(dmOffered)
  const [dm, setDm] = useState(item.dm?.text ?? '')
  // One text for each way of sending it, so switching back loses no edits.
  const [replies, setReplies] = useState({
    alone: startingReply(item, false),
    withDm: startingReply(item, true),
  })
  const which = withDm ? 'withDm' : 'alone'
  const reply = replies[which]

  const approve = useApproveReply(profileId)
  const dismiss = useDismissReply(profileId)
  const busy = approve.isPending || dismiss.isPending
  const approval = approvalFor({ reply, dm, withDm })
  const problem = 'problem' in approval ? approval.problem : undefined
  const blocked = dmBlockedText(item)

  return (
    <div className='space-y-3'>
      {item.missing && (
        <p className='text-sm'>
          <span className='font-medium'>Only you know this:</span>{' '}
          {item.missing}. Add it to the reply if you can.
        </p>
      )}
      {dmOffered && (
        <div className='space-y-2'>
          <div className='flex items-center gap-2'>
            <Switch
              id={`${id}-with-dm`}
              checked={withDm}
              onCheckedChange={setWithDm}
              disabled={busy}
            />
            <Label htmlFor={`${id}-with-dm`}>Send a DM first</Label>
          </div>
          {withDm && (
            <Textarea
              aria-label='DM'
              value={dm}
              onChange={(event) => setDm(event.target.value)}
              className='min-h-24'
              disabled={busy}
            />
          )}
        </div>
      )}
      {item.dm?.status === 'sent' && (
        <p className='text-muted-foreground text-sm'>
          DM sent: {excerpt(item.dm.text)}
        </p>
      )}
      <div>
        <Label htmlFor={`${id}-reply`} className='mb-1'>
          {withDm ? 'Then reply publicly' : 'Reply'}
        </Label>
        <Textarea
          id={`${id}-reply`}
          value={reply}
          onChange={(event) =>
            setReplies((all) => ({ ...all, [which]: event.target.value }))
          }
          placeholder='Write your reply'
          disabled={busy}
        />
      </div>
      {blocked && <p className='text-muted-foreground text-sm'>{blocked}</p>}
      <div className='flex flex-wrap items-center gap-2'>
        <LoadingButton
          size='sm'
          loading={approve.isPending}
          disabled={busy || Boolean(problem)}
          onClick={() => {
            if ('payload' in approval) {
              approve.mutate({ id: item.id, payload: approval.payload })
            }
          }}
        >
          {withDm ? 'Send DM and reply' : 'Send reply'}
        </LoadingButton>
        <Button
          size='sm'
          variant='ghost'
          disabled={busy}
          onClick={() => dismiss.mutate(item.id)}
        >
          Dismiss
        </Button>
        {problem && (
          <span className='text-muted-foreground text-sm'>{problem}</span>
        )}
      </div>
    </div>
  )
}

function Outgoing({
  profileId,
  item,
}: {
  profileId: string
  item: IOwnPostReply
}) {
  const takeBack = useTakeBackReply(profileId)
  const { dm } = item
  const dmGoes = dm && ['approved', 'sent', 'unknown'].includes(dm.status)
  const reply = dmGoes ? dm.replyText : item.replyText
  const replyPosted = item.status === 'sent'

  return (
    <div className='space-y-3 border-l-2 pl-3 text-sm'>
      {dmGoes && (
        <div>
          <p className='text-muted-foreground text-xs'>
            {dm.status === 'sent' ? 'DM, sent' : 'DM'}
          </p>
          <p className='break-words whitespace-pre-wrap'>{dm.text}</p>
        </div>
      )}
      <div>
        <p className='text-muted-foreground text-xs'>
          {replyPosted ? 'Reply, posted' : 'Reply'}
        </p>
        <p className='break-words whitespace-pre-wrap'>{reply}</p>
      </div>
      <div className='text-muted-foreground flex flex-wrap items-center gap-3 text-xs'>
        {item.status === 'approved' && (
          <>
            <span>Goes out {goesOut(item.sendAt)}</span>
            <Button
              size='sm'
              variant='outline'
              disabled={takeBack.isPending}
              onClick={() => takeBack.mutate(item.id)}
            >
              Take back
            </Button>
          </>
        )}
        {item.status === 'sending' && <span>Going out now</span>}
        {replyPosted && item.sentAt && (
          <span>
            {formatDistanceToNow(new Date(item.sentAt), { addSuffix: true })}
          </span>
        )}
        {replyPosted && item.replyUrl && (
          <a
            href={item.replyUrl}
            target='_blank'
            rel='noreferrer'
            className='hover:text-foreground flex items-center gap-1'
          >
            See your reply
            <IconExternalLink aria-hidden className='size-3.5' />
          </a>
        )}
      </div>
    </div>
  )
}
