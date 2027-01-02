import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { Link } from '@tanstack/react-router'
import {
  IconAlertTriangle,
  IconRefresh,
  IconSettings,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useCurrentAgent } from '@/features/agent-system/hooks/use-current-agent'
import type {
  CheckProblem,
  IRepliesOverview,
  IReplySettingsState,
  ReplyList,
} from '../interface/own-post-replies.interface'
import {
  isChecking,
  useCheckForComments,
  useReplies,
  useRepliesOverview,
} from '../query/own-post-replies.query'
import { PROBLEM_TEXT } from '../utils/reply-words'
import { ReplyCard } from './reply-card'
import { ReplySettingsForm } from './reply-settings-form'

const LISTS: { value: ReplyList; label: string; empty: string }[] = [
  {
    value: 'review',
    label: 'To review',
    empty:
      'Nothing to review. When someone comments on one of your posts, the reply we draft shows up here.',
  },
  {
    value: 'sending',
    label: 'Going out',
    empty:
      'Nothing is on its way. Replies you approve wait here until they go out.',
  },
  {
    value: 'done',
    label: 'Sent',
    empty: 'No replies sent yet.',
  },
]

/**
 * The Replies tab: drafted answers to comments on this profile's own LinkedIn
 * posts. Nothing goes out until the customer approves it.
 */
export function OwnPostReplies() {
  const { agent } = useCurrentAgent()
  const profileId = agent?.profileId
  const { data, isPending, isError, refetch } = useRepliesOverview(profileId)

  if (!profileId) return null
  return (
    <div className='max-w-3xl space-y-6'>
      <div>
        <h2 className='text-lg font-semibold'>Replies on your posts</h2>
        <p className='text-muted-foreground text-sm'>
          When people comment on your LinkedIn posts, we draft your reply.
          Nothing goes out until you approve it.
        </p>
      </div>
      {isPending ? (
        <Skeleton className='h-40 w-full' />
      ) : isError ? (
        <div className='text-sm'>
          <p className='text-muted-foreground'>
            We couldn't load your replies.
          </p>
          <Button
            size='sm'
            variant='outline'
            className='mt-3'
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <Loaded profileId={profileId} overview={data} />
      )}
    </div>
  )
}

function Loaded({
  profileId,
  overview,
}: {
  profileId: string
  overview: IRepliesOverview
}) {
  const { available, canReply, canDm = false, setting, counts } = overview
  if (!available || !setting || !counts) {
    return (
      <p className='text-muted-foreground text-sm'>
        This isn't available on your account yet.
      </p>
    )
  }
  if (!canReply) return <Problem problem='plan' />

  const hasHistory = counts.review + counts.sending + counts.done > 0
  if (!setting.enabled && !hasHistory) {
    return (
      <div className='rounded-lg border p-4'>
        <ReplySettingsForm
          profileId={profileId}
          setting={setting}
          canDm={canDm}
        />
      </div>
    )
  }
  return (
    <>
      <StatusRow profileId={profileId} setting={setting} canDm={canDm} />
      {setting.problem && <Problem problem={setting.problem} />}
      <Lists profileId={profileId} counts={counts} />
    </>
  )
}

function StatusRow({
  profileId,
  setting,
  canDm,
}: {
  profileId: string
  setting: IReplySettingsState
  canDm: boolean
}) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const check = useCheckForComments(profileId)
  const checking = isChecking(setting)

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <p className='text-muted-foreground w-full text-sm sm:mr-auto sm:w-auto'>
        {!setting.enabled
          ? 'Replies are off. We are not checking your posts.'
          : checking
            ? 'Checking your posts for new comments…'
            : setting.lastCheckedAt
              ? `Last checked ${formatDistanceToNow(new Date(setting.lastCheckedAt), { addSuffix: true })}`
              : 'Waiting for the first check'}
      </p>
      {setting.enabled && (
        <Button
          size='sm'
          variant='outline'
          disabled={checking || check.isPending}
          onClick={() => check.mutate(undefined)}
        >
          <IconRefresh className={cn('size-4', checking && 'animate-spin')} />
          Check now
        </Button>
      )}
      <Button size='sm' variant='outline' onClick={() => setSettingsOpen(true)}>
        <IconSettings className='size-4' />
        {setting.enabled ? 'Reply settings' : 'Turn on'}
      </Button>
      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent className='flex flex-col overflow-y-auto sm:max-w-lg'>
          <SheetHeader className='text-left'>
            <SheetTitle>Reply settings</SheetTitle>
            <SheetDescription>
              Turning replies off moves anything still going out back to review.
            </SheetDescription>
          </SheetHeader>
          <div className='px-4 pb-6'>
            <ReplySettingsForm
              profileId={profileId}
              setting={setting}
              canDm={canDm}
              onSaved={() => setSettingsOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Problem({ problem }: { problem: CheckProblem }) {
  const { title, text } = PROBLEM_TEXT[problem]
  const fix =
    problem === 'ai_key'
      ? { to: '/ai-keys', label: 'AI keys' }
      : problem === 'plan'
        ? { to: '/plans', label: 'See plans' }
        : null
  return (
    <Alert className='border-amber-500/50 bg-amber-50 dark:bg-amber-950/20'>
      <IconAlertTriangle className='size-4' />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{text}</p>
        {fix && (
          <Button
            asChild
            size='sm'
            variant='outline'
            className='text-foreground mt-3'
          >
            <Link to={fix.to as string}>{fix.label}</Link>
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

function Lists({
  profileId,
  counts,
}: {
  profileId: string
  counts: Record<ReplyList, number>
}) {
  const [list, setList] = useState<ReplyList>('review')
  const [page, setPage] = useState(1)
  const { data, isPending } = useReplies(profileId, list, page, counts[list])
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1
  const current = LISTS.find(({ value }) => value === list)!

  const show = (next: ReplyList) => {
    setList(next)
    setPage(1)
  }

  return (
    <div className='space-y-4'>
      <Tabs value={list} onValueChange={(value) => show(value as ReplyList)}>
        <TabsList>
          {LISTS.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {label}
              {counts[value] > 0 && ` (${counts[value]})`}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {isPending ? (
        <Skeleton className='h-48 w-full' />
      ) : !data?.items.length ? (
        <div className='text-muted-foreground rounded-md border border-dashed p-8 text-center text-sm'>
          {page > 1 ? (
            <Button size='sm' variant='outline' onClick={() => setPage(1)}>
              Back to the first page
            </Button>
          ) : (
            current.empty
          )}
        </div>
      ) : (
        <>
          {data.items.map((item) => (
            <ReplyCard key={item.id} profileId={profileId} item={item} />
          ))}
          {pages > 1 && (
            <div className='flex items-center justify-between text-sm'>
              <Button
                size='sm'
                variant='outline'
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className='text-muted-foreground'>
                Page {page} of {pages}
              </span>
              <Button
                size='sm'
                variant='outline'
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
