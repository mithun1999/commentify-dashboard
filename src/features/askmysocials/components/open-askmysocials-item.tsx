import { envConfig } from '@/config/env.config'
import { ExternalLink } from 'lucide-react'
import { isAskMySocialsMember } from '@/lib/askmysocials'
import { buildHandoffStartUrl } from '@/lib/handoff'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { useAmsMeQuery } from '../query'

/** Signs the user in to AskMySocials through the handoff (contract section 1). */
function openAskMySocials() {
  window.location.assign(
    buildHandoffStartUrl(envConfig.askmysocialsAppUrl, 'askmysocials')
  )
}

/**
 * "Open AskMySocials" for people who use it. Renders nothing for everyone
 * else, and while the membership is unknown or could not be read.
 */
export function OpenAskMySocialsMenuItem() {
  const { data } = useAmsMeQuery()
  if (!isAskMySocialsMember(data)) return null

  return (
    <DropdownMenuItem onClick={openAskMySocials}>
      <ExternalLink className='mr-2 h-4 w-4' />
      Open AskMySocials
    </DropdownMenuItem>
  )
}
