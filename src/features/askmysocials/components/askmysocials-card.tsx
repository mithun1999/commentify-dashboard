import { useState } from 'react'
import { X } from 'lucide-react'
import { ASKMYSOCIALS_SITE_URL, isAskMySocialsMember } from '@/lib/askmysocials'
import { useAmsMeQuery } from '../query'

const DISMISSED_KEY = 'cmfy_ams_card_dismissed'

function readDismissed() {
  try {
    return localStorage.getItem(DISMISSED_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * A small pointer to AskMySocials in the sidebar footer, for people who do
 * not use it yet. Members get "Open AskMySocials" in the user menu instead.
 * An unanswered `/ams/me` (older backend, network) counts as "not a member".
 */
export function AskMySocialsCard() {
  const { data, isSuccess, isError } = useAmsMeQuery()
  const [dismissed, setDismissed] = useState(readDismissed)

  if (dismissed) return null
  if (!isSuccess && !isError) return null
  if (isSuccess && isAskMySocialsMember(data)) return null

  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      // Private mode: hidden for this visit only.
    }
  }

  return (
    <div className='bg-sidebar-accent/50 relative rounded-md border px-3 py-2 text-xs group-data-[collapsible=icon]:hidden'>
      <button
        type='button'
        onClick={dismiss}
        aria-label='Hide'
        className='text-muted-foreground hover:text-foreground absolute top-1.5 right-1.5'
      >
        <X className='size-3.5' />
      </button>
      <p className='pr-4 font-medium'>Use your accounts from Claude</p>
      <a
        href={ASKMYSOCIALS_SITE_URL}
        target='_blank'
        rel='noreferrer'
        className='text-muted-foreground hover:text-foreground underline underline-offset-4'
      >
        AskMySocials
      </a>
    </div>
  )
}
