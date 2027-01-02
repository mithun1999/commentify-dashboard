import { type ReactNode, useMemo } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useSearch,
} from '@tanstack/react-router'
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconClock,
  IconLock,
} from '@tabler/icons-react'
import { getReadableErrorMessage } from '@/lib/connection-recovery'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import ProfileListError from '@/components/profile-list-error'
import { ThemeSwitch } from '@/components/theme-switch'
import { useAiKeysQuery } from '@/features/ai-keys/query/ai-keys.query'
import {
  lastRunAiKeyMessage,
  lastRunAiKeyProblem,
} from '@/features/ai-keys/utils/ai-key-readiness'
import { useGetUserQuery } from '@/features/auth/query/user.query'
import { useRepliesOverview } from '@/features/own-post-replies/query/own-post-replies.query'
import { PostingOnboarding } from '@/features/post-generator/components/posting-onboarding'
import { useOnboardingStatus } from '@/features/post-generator/query/post-generator.query'
import { ProfileStatusEnum } from '@/features/users/enum/profile.enum'
import { useCurrentAgent } from '../hooks/use-current-agent'
import { useGetAgentRunStatus } from '../query/agent-run.query'
import { hasLivePlanTier, isPostingAgentSlug } from '../registry'
import {
  getJobTiming,
  getNextRunTime,
  formatNextRunRelative,
} from '../utils/next-run'
import { AgentApprovalBanner } from './agent-approval-banner'
import { AgentNeedsAttentionBanner } from './agent-needs-attention-banner'
import { AgentPauseButton } from './agent-pause-button'
import { AgentReconnectBanner } from './agent-reconnect-banner'

const COMMENTING_TABS = [
  { value: 'stats', label: 'Stats' },
  { value: 'queue', label: 'Queue' },
  { value: 'settings', label: 'Settings' },
]

// A LinkedIn sales agent's comments are on prospects, so it also lists them.
const SALES_TABS = [
  { value: 'stats', label: 'Stats' },
  { value: 'queue', label: 'Queue' },
  { value: 'leads', label: 'Leads' },
  { value: 'settings', label: 'Settings' },
]

// "Upcoming" is the week view you act on; "Calendar" is every post ever
// generated. Naming both "Calendar" would make the split unreadable.
const POSTING_TABS = [
  { value: 'calendar', label: 'Upcoming' },
  { value: 'history', label: 'Calendar' },
  { value: 'knowledge-hub', label: 'Knowledge Hub' },
  { value: 'settings', label: 'Settings' },
]

// On a LinkedIn account's agents, before Settings: answers to comments on the
// account's own posts. Only there once the API says the account has it.
const REPLIES_TAB = { value: 'replies', label: 'Replies' }

// A pause the owner made outranks the profile's own state, except a broken
// session - that one has to stay visible because it needs a reconnect.
function isShownAsPaused(status: ProfileStatusEnum, isPaused: boolean) {
  return isPaused && status !== ProfileStatusEnum.ACTION_REQUIRED
}

function statusLabel(status: ProfileStatusEnum, isPaused: boolean) {
  if (isShownAsPaused(status, isPaused)) return 'Paused'

  switch (status) {
    case ProfileStatusEnum.OK:
      return 'Active'
    case ProfileStatusEnum.ACTION_REQUIRED:
      return 'Action Required'
    case ProfileStatusEnum.DEACTIVATED:
      return 'Inactive'
    case ProfileStatusEnum.NEEDS_ATTENTION:
      return 'Needs Attention'
    default:
      return status
  }
}

function statusVariant(
  status: ProfileStatusEnum,
  isPaused: boolean
): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (isShownAsPaused(status, isPaused)) return 'secondary'

  switch (status) {
    case ProfileStatusEnum.OK:
      return 'default'
    case ProfileStatusEnum.ACTION_REQUIRED:
      return 'destructive'
    case ProfileStatusEnum.DEACTIVATED:
      return 'secondary'
    case ProfileStatusEnum.NEEDS_ATTENTION:
      return 'outline'
    default:
      return 'outline'
  }
}

export function AgentLayout({ children }: { children: ReactNode }) {
  const {
    agent,
    profile,
    agentTypeDef,
    listState,
    listError,
    isFetching,
    refetch,
  } = useCurrentAgent()
  const { data: user } = useGetUserQuery()
  // Only once the user is loaded, so a Pro account never sees the lock flash.
  const leadsLocked = Boolean(user) && !hasLivePlanTier(user, 'comment', 'pro')
  const location = useLocation()
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as {
    calendarId?: string
    month?: string
    week?: number
  }

  const isPostingAgent = isPostingAgentSlug(agent?.type)
  const { data: onboardingStatus, isLoading: isLoadingOnboarding } =
    useOnboardingStatus(isPostingAgent ? agent?.profileId : undefined)
  const onboardingComplete = !isPostingAgent || onboardingStatus?.completed
  const { data: replies } = useRepliesOverview(
    agent?.platform === 'linkedin' ? agent.profileId : undefined
  )

  // A scheduled run that could not start on the account's own AI keys only
  // shows as a failed run, so say so by the next run time. Only accounts on
  // their own keys can have one. Same queries as the AI key banner and the
  // run status card, so neither is fetched twice.
  const ownAiKeys = Boolean(user?.aiKeyRequired)
  const { data: aiKeys, isSuccess: aiKeysLoaded } = useAiKeysQuery(ownAiKeys)
  const { data: latestRun } = useGetAgentRunStatus(
    ownAiKeys && !isPostingAgent ? agent?.profileId : undefined,
    agent?.platform
  )
  const lastRunKeyProblem = aiKeysLoaded
    ? lastRunAiKeyProblem(latestRun, aiKeys)
    : null

  if (!agent || !agentTypeDef) {
    return (
      <>
        <Header>
          <div className='ml-auto flex items-center space-x-4'>
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <Main>
          {listState === 'load-error' ? (
            <ProfileListError
              message={getReadableErrorMessage(
                listError,
                'Something went wrong while loading this agent.'
              )}
              onRetry={() => void refetch()}
              isRetrying={isFetching}
            />
          ) : listState === 'loading' ? (
            <div className='flex items-center justify-center py-20'>
              <p className='text-muted-foreground'>Loading…</p>
            </div>
          ) : (
            <div className='flex flex-col items-center justify-center py-20'>
              <p className='text-muted-foreground'>Agent not found.</p>
              <Button asChild variant='link'>
                <Link to='/'>Back to Agent Hub</Link>
              </Button>
            </div>
          )}
        </Main>
      </>
    )
  }

  const Icon = agentTypeDef.icon
  const basePath = `/agents/${agent.profileId}/${agent.type}`
  const jobTiming = getJobTiming(profile?.setting, agent.platform)
  const nextRunLabel = useMemo(() => {
    if (isPostingAgent) return null
    if (agent.status !== ProfileStatusEnum.OK || agent.isPaused || !jobTiming)
      return null
    return formatNextRunRelative(getNextRunTime(jobTiming))
  }, [agent.status, agent.isPaused, jobTiming, isPostingAgent])
  const isSalesAgent =
    agent.platform === 'linkedin' && agent.agentMode === 'sales'
  const agentTabs = isPostingAgent
    ? POSTING_TABS
    : isSalesAgent
      ? SALES_TABS
      : COMMENTING_TABS
  const tabs = replies?.available
    ? [...agentTabs.slice(0, -1), REPLIES_TAB, ...agentTabs.slice(-1)]
    : agentTabs
  const repliesToReview = replies?.counts?.review ?? 0
  const defaultTab = isPostingAgent ? 'calendar' : 'queue'

  const activeTab = tabs.reduce((match, tab) => {
    if (location.pathname.endsWith(`/${tab.value}`)) return tab.value
    return match
  }, defaultTab)

  const isPostDetailPage =
    location.pathname.includes('/post/') ||
    location.pathname.endsWith('/compose')

  if (isPostingAgent && !isLoadingOnboarding && !onboardingComplete) {
    return (
      <>
        <Header>
          <div className='flex items-center gap-3'>
            <Button variant='ghost' size='icon' asChild>
              <Link to='/'>
                <IconArrowLeft className='size-4' />
              </Link>
            </Button>
            <Icon className='size-5' />
            <div>
              <h1 className='text-sm leading-tight font-semibold'>
                {agentTypeDef.name}
              </h1>
              <p className='text-muted-foreground text-xs'>
                {agent.profileName}
              </p>
            </div>
          </div>
          <div className='ml-auto flex items-center space-x-4'>
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <Main>
          <PostingOnboarding
            profileId={agent.profileId}
            platform={
              agentTypeDef.platform === 'twitter' ? 'twitter' : 'linkedin'
            }
            onComplete={() =>
              navigate({
                to: `${basePath}/calendar` as string,
              })
            }
          />
        </Main>
      </>
    )
  }

  if (isPostDetailPage) {
    // A `calendarId` in the URL means the all-time calendar linked here, and
    // the week view it would otherwise return to may not hold this post. The
    // month/week ride back too, so the user lands where they left.
    const postBackPath = search.calendarId
      ? `${basePath}/history`
      : `${basePath}/calendar`
    const postBackSearch = search.calendarId
      ? { month: search.month }
      : { week: search.week }

    return (
      <>
        <Header fixed>
          <div className='flex items-center gap-3'>
            <Button variant='ghost' size='icon' asChild>
              <Link to={postBackPath as string} search={postBackSearch}>
                <IconArrowLeft className='size-4' />
              </Link>
            </Button>
            <Icon className='size-5' />
            <div>
              <h1 className='text-sm leading-tight font-semibold'>
                {agentTypeDef.name}
              </h1>
              <p className='text-muted-foreground text-xs'>
                {agent.profileName}
              </p>
            </div>
          </div>
          <div className='ml-auto flex items-center space-x-4'>
            <ThemeSwitch />
            <ProfileDropdown />
          </div>
        </Header>
        <main className='fixed-main flex grow flex-col overflow-hidden peer-[.header-fixed]/header:mt-16'>
          {children}
        </main>
      </>
    )
  }

  return (
    <>
      <Header>
        <div className='flex items-center gap-3'>
          <Button variant='ghost' size='icon' asChild>
            <Link to='/'>
              <IconArrowLeft className='size-4' />
            </Link>
          </Button>
          <Icon className='size-5' />
          <div>
            <h1 className='text-sm leading-tight font-semibold'>
              {agentTypeDef.name}
            </h1>
            <p className='text-muted-foreground text-xs'>{agent.profileName}</p>
          </div>
          <Badge variant={statusVariant(agent.status, agent.isPaused)}>
            {statusLabel(agent.status, agent.isPaused)}
          </Badge>
          {nextRunLabel && (
            <span className='text-muted-foreground flex items-center gap-1 text-xs'>
              <IconClock className='size-3.5' />
              Next run {nextRunLabel}
            </span>
          )}
          {lastRunKeyProblem && (
            <Link
              to='/ai-keys'
              className='flex items-center gap-1 text-xs font-medium text-amber-700 underline-offset-2 hover:underline dark:text-amber-400'
            >
              <IconAlertTriangle className='size-3.5 shrink-0' />
              {lastRunAiKeyMessage(lastRunKeyProblem)}
            </Link>
          )}
        </div>
        <div className='ml-auto flex items-center space-x-4'>
          <AgentPauseButton
            profileId={agent.profileId}
            profileName={agent.profileName}
            agentType={agent.type}
            status={agent.status}
            isPaused={agent.isPaused}
            platform={agent.platform}
            profile={profile}
            showLabel
          />
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>
      <Main>
        <Tabs value={activeTab} className='mb-6'>
          <TabsList>
            {tabs.map((tab) => {
              const locked = tab.value === 'leads' && leadsLocked
              const trigger = (
                <TabsTrigger key={tab.value} value={tab.value} asChild>
                  <Link to={`${basePath}/${tab.value}` as string}>
                    {tab.label}
                    {tab.value === 'replies' &&
                      repliesToReview > 0 &&
                      ` (${repliesToReview})`}
                    {locked && (
                      <IconLock
                        aria-label='Pro feature'
                        className='text-muted-foreground size-3.5'
                      />
                    )}
                  </Link>
                </TabsTrigger>
              )
              if (!locked) return trigger
              // Still opens the tab, which carries the upgrade button.
              return (
                <Tooltip key={tab.value}>
                  <TooltipTrigger asChild>{trigger}</TooltipTrigger>
                  <TooltipContent className='max-w-52'>
                    Part of the Pro plan. Upgrade to see and export your leads.
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </TabsList>
        </Tabs>
        {profile && <AgentReconnectBanner profile={profile} />}
        {profile && (
          <AgentNeedsAttentionBanner
            profile={profile}
            settingsPath={`${basePath}/settings`}
          />
        )}
        {!isPostingAgent && (
          <AgentApprovalBanner
            profileId={agent.profileId}
            queueHref={`${basePath}/queue`}
          />
        )}
        {children}
      </Main>
    </>
  )
}
