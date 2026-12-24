import { Link } from '@tanstack/react-router'
import { useHasNotes } from '../query/library.query'

/**
 * Under a switch that writes from the notes: says so when this profile has
 * none, so turning it on doesn't quietly do nothing.
 */
export function NoNotesHint({
  profileId,
  show,
}: {
  profileId?: string
  show: boolean
}) {
  const hasNotes = useHasNotes(profileId, show)
  if (!show || hasNotes !== false) return null
  return (
    <p className='text-sm text-amber-700 dark:text-amber-400'>
      This profile has no notes yet.{' '}
      <Link to='/knowledge-hub' className='underline underline-offset-2'>
        Add some in your Knowledge Hub
      </Link>
      .
    </p>
  )
}
