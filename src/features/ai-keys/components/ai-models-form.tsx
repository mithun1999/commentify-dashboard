import { useState } from 'react'
import { AlertCircle, Check, ChevronsUpDown, Loader2 } from 'lucide-react'
import { getReadableErrorMessage } from '@/lib/connection-recovery'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { AiKeyProvider } from '../api/ai-keys.api'
import type { AiModelChoice, AiModelTask } from '../api/ai-models.api'
import { useAiKeysQuery } from '../query/ai-keys.query'
import {
  useAiModelChoicesQuery,
  useAiModelOptionsQuery,
  useSetAiModel,
} from '../query/ai-models.query'
import {
  AI_KEY_PROVIDER_NAMES,
  isUsableAiKeyStatus,
} from '../utils/ai-key-readiness'
import {
  groupModelOptions,
  modelPriceLabel,
  testImageCostLabel,
} from '../utils/ai-model-options'

interface TaskText {
  task: AiModelTask
  label: string
  description: string
  /** Why ours is the one to keep, where there is more to it than our say-so. */
  recommended?: string
  /** What to know before choosing another. */
  note?: string
}

const TASKS: TaskText[] = [
  {
    task: 'comments',
    label: 'Comments',
    description: 'Writes and rewrites your comments and replies.',
  },
  {
    task: 'finding',
    label: 'Finding posts',
    description: 'Decides which posts are worth a comment.',
    recommended:
      'Tested on real posts, and costs a fraction of a cent for each one.',
    note: 'This model reads every post we find, many more than get a comment, so a slow or expensive one adds up.',
  },
  {
    task: 'posts',
    label: 'Posts',
    description: 'Plans, researches, writes, checks and edits your posts.',
  },
  {
    task: 'images',
    label: 'Images',
    description: 'Makes and edits the images and carousels for your posts.',
    recommended: 'Picked to suit our carousel, meme and note designs.',
    note: 'Choosing one makes a small test image on your key, at the normal price.',
  },
]

/** Where the recommended model is doing the work in spite of a choice. */
function notInUseMessage(choice: AiModelChoice): string | null {
  const provider = AI_KEY_PROVIDER_NAMES[choice.provider]
  switch (choice.notInUse) {
    case 'key':
      return `Your ${provider} key isn't working, so the recommended model is used for now.`
    case 'withdrawn':
      return `${provider} no longer offers this model, so the recommended one is used. Choose another.`
    default:
      return null
  }
}

function ModelPicker({
  text: { task, label, recommended, note },
  choice,
  providers,
}: {
  text: TaskText
  choice: AiModelChoice | null
  /** The keys that work, OpenRouter first. */
  providers: AiKeyProvider[]
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<AiKeyProvider | null>(null)
  const provider =
    [tab, choice?.provider].find((p) => p && providers.includes(p)) ??
    providers[0]
  const options = useAiModelOptionsQuery(provider, task, open)
  const setModel = useSetAiModel(task)
  const groups = groupModelOptions(options.data, task, search)
  const warning = choice && notInUseMessage(choice)
  const testCost = choice && testImageCostLabel(choice)
  const images = task === 'images'

  const pick = (next: { provider: AiKeyProvider; model: string } | null) => {
    setOpen(false)
    setSearch('')
    const same = next
      ? next.provider === choice?.provider && next.model === choice.id
      : !choice
    if (!same) setModel.mutate(next)
  }

  return (
    <div className='min-w-0 space-y-2'>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type='button'
            variant='outline'
            role='combobox'
            aria-expanded={open}
            aria-label={`Model for ${label.toLowerCase()}`}
            disabled={setModel.isPending}
            className='h-auto min-h-9 w-full justify-between gap-2 py-2 text-left font-normal'
          >
            {setModel.isPending ? (
              <span className='flex items-center gap-2'>
                <Loader2 className='size-4 animate-spin' />
                {!setModel.variables
                  ? 'Switching back…'
                  : images
                    ? 'Making a test image on your key…'
                    : 'Testing it on your key…'}
              </span>
            ) : (
              <span className='min-w-0'>
                <span className='block truncate'>
                  {choice?.name ?? 'Recommended'}
                </span>
                {choice && (
                  <span className='text-muted-foreground block truncate text-xs'>
                    {providers.length > 1 &&
                      `${AI_KEY_PROVIDER_NAMES[choice.provider]} · `}
                    {modelPriceLabel(choice)}
                  </span>
                )}
              </span>
            )}
            <ChevronsUpDown className='size-4 shrink-0 opacity-50' />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className='w-[var(--radix-popover-trigger-width)] min-w-72 p-0 sm:w-96'
          align='end'
        >
          <Command shouldFilter={false}>
            <CommandInput
              value={search}
              onValueChange={setSearch}
              placeholder={
                images ? 'Search models' : 'Search models, or type "free"'
              }
            />
            {note && (
              <p className='text-muted-foreground border-b px-3 py-2 text-xs'>
                {note}
              </p>
            )}
            {providers.length > 1 && (
              <Tabs
                value={provider}
                onValueChange={(value) => setTab(value as AiKeyProvider)}
                className='border-b p-2'
              >
                <TabsList className='w-full'>
                  {providers.map((p) => (
                    <TabsTrigger key={p} value={p}>
                      {AI_KEY_PROVIDER_NAMES[p]} key
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            )}
            <CommandList>
              {!search.trim() && (
                <CommandGroup>
                  <CommandItem value='recommended' onSelect={() => pick(null)}>
                    <Check
                      className={cn('size-4', choice && 'text-transparent')}
                    />
                    <span>
                      Recommended
                      <span className='text-muted-foreground block text-xs'>
                        {recommended ??
                          'We pick it, and update it as better models come out.'}
                      </span>
                    </span>
                  </CommandItem>
                </CommandGroup>
              )}
              {groups.map((group) => (
                <CommandGroup key={group.maker} heading={group.maker}>
                  {group.models.map((model) => {
                    const chosen =
                      choice?.provider === provider && choice.id === model.id
                    return (
                      <CommandItem
                        key={model.id}
                        value={model.id}
                        onSelect={() => pick({ provider, model: model.id })}
                      >
                        <Check
                          className={cn(
                            'size-4',
                            !chosen && 'text-transparent'
                          )}
                        />
                        <span className='min-w-0 flex-1'>
                          <span className='block truncate'>
                            {model.shortName}
                          </span>
                          <span className='text-muted-foreground block text-xs'>
                            {modelPriceLabel(model)}
                            {!model.zdr && ' · May keep data'}
                          </span>
                        </span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              ))}
              {options.isLoading ? (
                <p className='text-muted-foreground flex items-center justify-center gap-2 py-6 text-sm'>
                  <Loader2 className='size-4 animate-spin' />
                  Loading models…
                </p>
              ) : options.error ? (
                <p className='text-destructive px-3 py-6 text-center text-sm'>
                  {getReadableErrorMessage(
                    options.error,
                    `We couldn't load the model list.`
                  )}
                </p>
              ) : (
                groups.length === 0 && (
                  <CommandEmpty>No model matches.</CommandEmpty>
                )
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {setModel.error ? (
        <p className='text-destructive flex items-start gap-1.5 text-sm'>
          <AlertCircle className='mt-0.5 size-4 shrink-0' />
          <span>
            {getReadableErrorMessage(
              setModel.error,
              `We couldn't switch the model. Try again.`
            )}
          </span>
        </p>
      ) : warning ? (
        <p className='flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-400'>
          <AlertCircle className='mt-0.5 size-4 shrink-0' />
          <span>{warning}</span>
        </p>
      ) : (
        choice && (
          <div className='text-muted-foreground space-y-1 text-xs empty:hidden'>
            {testCost && <p>{testCost}</p>}
            {!choice.zdr && (
              <p>
                The company hosting this model may keep what it's sent,
                including{' '}
                {images
                  ? 'the descriptions of your images and any image you edit.'
                  : 'the posts it reads and your profile details.'}
              </p>
            )}
          </div>
        )
      )}
    </div>
  )
}

/** Which model does each job, for accounts on their own key. */
export function AiModelsForm() {
  const { data: keys } = useAiKeysQuery(true)
  const providers = (['openrouter', 'openai'] as const).filter((provider) =>
    isUsableAiKeyStatus(keys?.find((k) => k.provider === provider)?.status)
  )
  const choices = useAiModelChoicesQuery(providers.length > 0)

  if (providers.length === 0) {
    return (
      <p className='text-muted-foreground text-sm'>
        Add a working key above to choose which models your agents use.
      </p>
    )
  }
  if (choices.isLoading) {
    return (
      <div className='text-muted-foreground flex items-center gap-2 py-4 text-sm'>
        <Loader2 className='size-4 animate-spin' />
        Loading your models…
      </div>
    )
  }
  if (!choices.data) {
    return (
      <p className='text-destructive text-sm'>
        {getReadableErrorMessage(
          choices.error,
          `We couldn't load your models.`
        )}
      </p>
    )
  }

  const current = choices.data
  return (
    <div className='space-y-6 pt-2'>
      {TASKS.map((text) => (
        <div key={text.task} className='grid gap-3 sm:grid-cols-2 sm:gap-6'>
          <div>
            <p className='text-sm font-medium'>{text.label}</p>
            <p className='text-muted-foreground text-sm'>{text.description}</p>
          </div>
          <ModelPicker
            text={text}
            choice={current[text.task]}
            providers={providers}
          />
        </div>
      ))}
      <div className='text-muted-foreground space-y-2 border-t pt-4 text-sm'>
        <p>
          Our instructions are tuned for the recommended models. After you
          switch, check a few results before you leave auto-posting on.
        </p>
        <p>
          If your model fails or reaches its limit, the recommended one steps in
          on your own key, so your agents don't stop. That can use credit even
          when your model is free.
        </p>
        <p>
          Voice analysis, account setup and Copilot chat always use our models.
        </p>
      </div>
    </div>
  )
}
