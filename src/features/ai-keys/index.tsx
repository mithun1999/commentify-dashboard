import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { AiKeysForm } from './components/ai-keys-form'
import { AiModelsForm } from './components/ai-models-form'
import { useAiStarterQuery } from './query/ai-keys.query'
import { starterBannerMessage } from './utils/ai-key-readiness'

export default function AiKeys() {
  // The banner stays off this page, and the emails about the free comments
  // link here, so the page says where they stand itself.
  const { data: starter } = useAiStarterQuery(true)
  const starterNote = starterBannerMessage(starter)

  return (
    <>
      <Header fixed>
        <div className='ml-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className='mb-2'>
          <h2 className='text-2xl font-bold tracking-tight'>AI keys</h2>
          <p className='text-muted-foreground'>
            Your plan runs on your own AI keys, so AI usage is billed by your
            provider, not by Commentify.
          </p>
          {starterNote && (
            <p
              className={
                starterNote.tone === 'warning'
                  ? 'mt-2 text-sm font-medium text-amber-600'
                  : 'mt-2 text-sm font-medium'
              }
            >
              {starterNote.message}
            </p>
          )}
        </div>

        <Card className='mt-6 max-w-2xl'>
          <CardHeader>
            <CardTitle>Your keys</CardTitle>
          </CardHeader>
          <CardContent>
            <AiKeysForm />
          </CardContent>
        </Card>

        <Card className='mt-6 max-w-2xl'>
          <CardHeader>
            <CardTitle>AI models</CardTitle>
            <CardDescription>
              Choose the model for each job, or leave it to us.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AiModelsForm />
          </CardContent>
        </Card>
      </Main>
    </>
  )
}
