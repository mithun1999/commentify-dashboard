import { useState } from 'react'
import { IconLock } from '@tabler/icons-react'
import { LoadingButton } from '@/components/ui/LoadingButton'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type {
  IReplySettings,
  IReplySettingsState,
  ReplyTo,
} from '../interface/own-post-replies.interface'
import { useSaveReplySettings } from '../query/own-post-replies.query'
import { INSTRUCTIONS_MAX, OFFER_MAX } from '../utils/reply-words'

const REPLY_TO: { value: ReplyTo; label: string; hint: string }[] = [
  {
    value: 'questions',
    label: 'Questions and requests',
    hint: 'People who ask you something, or ask for what your post offers.',
  },
  {
    value: 'all',
    label: 'Everyone',
    hint: 'Also opinions, thanks and emoji. Spam is always left out.',
  },
]

/** How replies on this profile's own posts work, and the switch that starts them. */
export function ReplySettingsForm({
  profileId,
  setting,
  canDm,
  onSaved,
}: {
  profileId: string
  setting: IReplySettingsState
  canDm: boolean
  onSaved?: () => void
}) {
  const [form, setForm] = useState<IReplySettings>({
    // The first time, saving is what starts it.
    enabled: setting.enabled || !setting.lastCheckedAt,
    replyTo: setting.replyTo,
    dmEnabled: setting.dmEnabled && canDm,
    offer: setting.offer,
    instructions: setting.instructions,
  })
  const change = (next: Partial<IReplySettings>) =>
    setForm((current) => ({ ...current, ...next }))
  const { mutate: save, isPending } = useSaveReplySettings(profileId)
  const offerMissing = form.enabled && form.dmEnabled && !form.offer.trim()

  return (
    <form
      className='space-y-6'
      onSubmit={(event) => {
        event.preventDefault()
        save(
          // Off with nothing to send, rather than refusing to switch it all off.
          { ...form, dmEnabled: form.dmEnabled && Boolean(form.offer.trim()) },
          { onSuccess: onSaved }
        )
      }}
    >
      <div className='flex items-start justify-between gap-4'>
        <div>
          <Label htmlFor='replies-enabled'>
            Draft replies to comments on my posts
          </Label>
          <p className='text-muted-foreground mt-1 text-sm'>
            We check your posts from the last two weeks every couple of hours.
          </p>
        </div>
        <Switch
          id='replies-enabled'
          checked={form.enabled}
          onCheckedChange={(enabled) => change({ enabled })}
        />
      </div>

      {form.enabled && (
        <>
          <fieldset>
            <legend className='mb-2 text-sm font-medium'>
              Who to reply to
            </legend>
            <RadioGroup
              value={form.replyTo}
              onValueChange={(value) => change({ replyTo: value as ReplyTo })}
            >
              {REPLY_TO.map(({ value, label, hint }) => (
                <div key={value} className='flex items-start gap-2'>
                  <RadioGroupItem
                    id={`reply-to-${value}`}
                    value={value}
                    className='mt-0.5'
                  />
                  <div>
                    <Label htmlFor={`reply-to-${value}`}>{label}</Label>
                    <p className='text-muted-foreground text-sm'>{hint}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </fieldset>

          <div className='space-y-3 rounded-lg border p-4'>
            <div className='flex items-start justify-between gap-4'>
              <div>
                <Label htmlFor='replies-dm'>
                  Draft a DM for people who ask for something
                  {!canDm && (
                    <IconLock
                      aria-hidden
                      className='text-muted-foreground size-3.5'
                    />
                  )}
                </Label>
                <p className='text-muted-foreground mt-1 text-sm'>
                  {canDm
                    ? 'For posts like "Comment GUIDE and I\'ll send it". LinkedIn only delivers DMs to your connections, and each person gets one.'
                    : 'Part of the Pro plan, and of AppSumo Tiers 3 and 4.'}
                </p>
              </div>
              <Switch
                id='replies-dm'
                checked={form.dmEnabled}
                disabled={!canDm}
                onCheckedChange={(dmEnabled) => change({ dmEnabled })}
              />
            </div>
            {form.dmEnabled && (
              <div>
                <Label htmlFor='replies-offer' className='mb-1'>
                  What should the DM send?
                </Label>
                <Textarea
                  id='replies-offer'
                  value={form.offer}
                  maxLength={OFFER_MAX}
                  rows={3}
                  placeholder='The 30-day checklist: https://yoursite.com/checklist'
                  onChange={(event) => change({ offer: event.target.value })}
                />
                <p className='text-muted-foreground mt-1 text-xs'>
                  Include the full link. We only ever send links you give us.
                </p>
              </div>
            )}
          </div>

          <div>
            <Label htmlFor='replies-instructions' className='mb-1'>
              Anything the replies should know? (optional)
            </Label>
            <Textarea
              id='replies-instructions'
              value={form.instructions}
              maxLength={INSTRUCTIONS_MAX}
              rows={3}
              placeholder='If someone asks about price, say projects start at $2,000. Keep it casual.'
              onChange={(event) => change({ instructions: event.target.value })}
            />
          </div>
        </>
      )}

      <div className='flex items-center gap-3'>
        <LoadingButton
          type='submit'
          loading={isPending}
          disabled={offerMissing}
        >
          {setting.enabled || !form.enabled ? 'Save' : 'Start drafting replies'}
        </LoadingButton>
        {offerMissing && (
          <p className='text-muted-foreground text-sm'>
            Say what the DM should send first.
          </p>
        )}
      </div>
    </form>
  )
}
