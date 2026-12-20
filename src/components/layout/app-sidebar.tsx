import logoBlack from '@/assets/images/logo-black.svg'
import logoWhite from '@/assets/images/logo.svg'
import { useTheme } from '@/context/theme-context'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { NavAgents } from '@/components/layout/nav-agents'
import { NavGroup } from '@/components/layout/nav-group'
import { NavUser } from '@/components/layout/nav-user'
import { canUseMcp } from '@/features/ai-tools/plan'
import { AskMySocialsCard } from '@/features/askmysocials/components/askmysocials-card'
import { useGetUserQuery } from '@/features/auth/query/user.query'
import { CopilotLauncher } from '@/features/copilot/components/copilot-launcher'
import { useGetAllProfileQuery } from '@/features/users/query/profile.query'
import { sidebarData } from './data/sidebar-data'

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { theme } = useTheme()
  const { data: user } = useGetUserQuery()
  // Only once the user is loaded, so a Pro account never sees the lock flash.
  const proLocked = Boolean(user) && !canUseMcp(user)
  // Linking shares posts between LinkedIn and X: shown to accounts with both
  // and a posting agent on either.
  const { data: profiles } = useGetAllProfileQuery()
  const posting = (p: { activeAgentTypes?: string[] }) =>
    (p.activeAgentTypes ?? []).some((a) => a.endsWith('-posting'))
  const hasLinkablePair =
    !!profiles?.some((p) => p.platform === 'twitter') &&
    !!profiles?.some((p) => p.platform !== 'twitter') &&
    !!profiles?.some(posting)
  const navGroups = sidebarData.navGroups.map((group) => ({
    ...group,
    items: group.items
      .filter((item) => !item.requiresLinkablePair || hasLinkablePair)
      .filter((item) => !item.requiresPosting || !!profiles?.some(posting))
      .map((item) =>
        item.requiresPro && proLocked ? { ...item, locked: true } : item
      ),
  }))

  const bottomGroups = sidebarData.bottomGroups.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.requiresOwnAiKey || Boolean(user?.aiKeyRequired)
    ),
  }))

  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <Sidebar collapsible='icon' variant='floating' {...props}>
      <SidebarHeader className='px-4 pt-6 pb-4'>
        <img
          src={isDark ? logoWhite : logoBlack}
          alt='Commentify'
          className='h-5 w-auto'
        />
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((props, index) => (
          <NavGroup key={index} {...props} />
        ))}
        <NavAgents />
      </SidebarContent>

      {bottomGroups.map((props, index) => (
        <NavGroup key={index} {...props} />
      ))}
      <SidebarFooter>
        <AskMySocialsCard />
        <CopilotLauncher />
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
