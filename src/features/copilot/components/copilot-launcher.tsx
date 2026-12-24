import { useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Sparkles } from 'lucide-react'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { handleCopilotShortcut } from './copilot-shortcut'

export function CopilotLauncher() {
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) =>
      handleCopilotShortcut(e, () => void navigate({ to: '/copilot' }))
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          onClick={() => navigate({ to: '/copilot' })}
          tooltip='Copilot'
        >
          <Sparkles />
          <span>Copilot</span>
          <kbd className='text-muted-foreground ml-auto text-[10px] group-data-[collapsible=icon]:hidden'>
            ⌘I
          </kbd>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
