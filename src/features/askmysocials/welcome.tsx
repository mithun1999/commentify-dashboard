import { useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { IconLoader2 } from '@tabler/icons-react'
import { useAuthStore } from '@/stores/auth.store'
import {
  COMMENTIFY_TERMS_URL,
  IMPORT_FROM_AMS_ENABLED,
  amsPlatformLabel,
  importableFromAskMySocials,
  isAskMySocialsMember,
  needsCommentifyWelcome,
} from '@/lib/askmysocials'
import { getReadableErrorMessage } from '@/lib/connection-recovery'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import MainLoader from '@/components/main-loader'
import AuthLayout from '@/features/auth/auth-layout'
import { useGetUserQuery } from '@/features/auth/query/user.query'
import { signOut } from '@/features/auth/utils/auth.util'
import GeneralError from '@/features/errors/general-error'
import {
  useAmsAccountsQuery,
  useAmsMeQuery,
  useJoinCommentifyMutation,
} from './query'

/**
 * The one-time welcome an AskMySocials sign-up sees before using Commentify
 * (plan 5.4, docs/askmysocials-api.md section 8): agree to Commentify's terms,
 * then the usual setup. Everyone else is sent straight on.
 */
export default function CommentifyWelcome() {
  const navigate = useNavigate()
  const isSessionLoaded = useAuthStore((s) => s.isSessionLoaded)
  const signedIn = useAuthStore((s) => Boolean(s.session?.user?.id))
  const { data: user, isFetched, isLoading } = useGetUserQuery()
  const join = useJoinCommentifyMutation()

  const me = useAmsMeQuery(IMPORT_FROM_AMS_ENABLED)
  const accounts = useAmsAccountsQuery(
    IMPORT_FROM_AMS_ENABLED && isAskMySocialsMember(me.data)
  )
  const importable = IMPORT_FROM_AMS_ENABLED
    ? importableFromAskMySocials(accounts.data)
    : []

  const [acceptTerms, setAcceptTerms] = useState(false)
  const [importIds, setImportIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)

  // Sign-in lands on `/`, whose checks bring the user back here.
  useEffect(() => {
    if (isSessionLoaded && !signedIn)
      navigate({ to: '/sign-in', replace: true })
  }, [isSessionLoaded, signedIn, navigate])

  // Nothing to agree to (a Commentify account, or already joined).
  const done = Boolean(user) && !needsCommentifyWelcome(user)
  useEffect(() => {
    if (done) navigate({ to: '/', replace: true })
  }, [done, navigate])

  if (!isSessionLoaded || !signedIn || (!isFetched && isLoading) || done)
    return <MainLoader />
  if (!user) return <GeneralError />

  const toggleImport = (id: string, checked: boolean) =>
    setImportIds((ids) =>
      checked ? [...ids, id] : ids.filter((other) => other !== id)
    )

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!acceptTerms) return
    setError(null)
    join.mutate(
      {
        acceptTerms: true,
        ...(importIds.length ? { importAccountIds: importIds } : {}),
      },
      {
        // `/` picks up from here: setup for a new account, home otherwise.
        onSuccess: () => navigate({ to: '/', replace: true }),
        onError: (err) =>
          setError(
            getReadableErrorMessage(err, 'Could not finish. Try again.')
          ),
      }
    )
  }

  return (
    <AuthLayout redirectIfSignedIn={false}>
      <Card>
        <CardContent>
          <form onSubmit={onSubmit} className='space-y-6'>
            <div className='space-y-2'>
              <h1 className='text-2xl font-semibold tracking-tight'>
                Welcome to Commentify
              </h1>
              <p className='text-muted-foreground text-sm'>
                You're signed in with your AskMySocials account (
                <span className='text-foreground font-medium'>
                  {user.email}
                </span>
                ). Your AskMySocials accounts and AI apps stay as they are.
              </p>
            </div>

            {importable.length > 0 && (
              <fieldset className='space-y-3 rounded-lg border p-4'>
                <legend className='px-1 text-sm font-medium'>
                  Import my connected accounts from AskMySocials
                </legend>
                <p className='text-muted-foreground text-sm'>
                  Optional. AskMySocials keeps using them too.
                </p>
                <ul className='space-y-2'>
                  {importable.map((account) => (
                    <li key={account.id}>
                      <Label className='hover:bg-muted/60 flex cursor-pointer items-center gap-3 rounded-md p-2 font-normal'>
                        <Checkbox
                          checked={importIds.includes(account.id)}
                          onCheckedChange={(checked) =>
                            toggleImport(account.id, checked === true)
                          }
                        />
                        <Avatar className='size-8'>
                          <AvatarImage src={account.avatarUrl} alt='' />
                          <AvatarFallback>
                            {account.displayName.slice(0, 1).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className='min-w-0 flex-1'>
                          <span className='block truncate text-sm font-medium'>
                            {account.displayName}
                          </span>
                          <span className='text-muted-foreground block truncate text-xs'>
                            {account.handle}
                          </span>
                        </span>
                        <span className='text-muted-foreground text-xs'>
                          {amsPlatformLabel(account.platform)}
                        </span>
                      </Label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}

            <Label className='flex items-start gap-3 leading-snug font-normal'>
              <Checkbox
                className='mt-0.5'
                checked={acceptTerms}
                onCheckedChange={(checked) => setAcceptTerms(checked === true)}
                aria-required='true'
              />
              <span className='text-sm'>
                I agree to the Commentify{' '}
                <a
                  href={COMMENTIFY_TERMS_URL}
                  target='_blank'
                  rel='noreferrer'
                  className='underline underline-offset-4'
                >
                  Terms of Service
                </a>
                .
              </span>
            </Label>

            {error && (
              <p role='alert' className='text-destructive text-sm'>
                {error}
              </p>
            )}

            <div className='flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between'>
              <Button
                type='button'
                variant='ghost'
                onClick={async () => {
                  await signOut()
                  navigate({ to: '/sign-in' })
                }}
              >
                Not you? Log out
              </Button>
              <Button type='submit' disabled={!acceptTerms || join.isPending}>
                {join.isPending && (
                  <IconLoader2 className='mr-2 size-4 animate-spin' />
                )}
                Continue
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
