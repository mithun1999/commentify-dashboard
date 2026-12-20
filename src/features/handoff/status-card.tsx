import { ReactNode } from 'react'
import { IconLoader2 } from '@tabler/icons-react'
import { Card, CardContent } from '@/components/ui/card'
import AuthLayout from '@/features/auth/auth-layout'

/** One card for every step of a handoff: working, or why it stopped. */
export function HandoffCard({
  busy,
  title,
  children,
}: {
  busy?: string
  title?: string
  children?: ReactNode
}) {
  return (
    <AuthLayout redirectIfSignedIn={false}>
      <Card>
        <CardContent className='space-y-4 py-2 text-center'>
          {busy ? (
            <div className='text-muted-foreground flex items-center justify-center gap-2 py-6 text-sm'>
              <IconLoader2 className='size-4 animate-spin' />
              {busy}
            </div>
          ) : (
            <>
              {title && <h1 className='text-lg font-semibold'>{title}</h1>}
              {children}
            </>
          )}
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
