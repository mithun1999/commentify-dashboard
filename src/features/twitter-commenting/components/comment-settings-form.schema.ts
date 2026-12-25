import { z } from 'zod'
import { rulesLengthError } from '@/features/settings/utils/rules-length'

const replySettingsSchema = z.object({
  about: z
    .string()
    .min(10, { message: 'Profile description must be at least 10 characters.' })
    .max(500, { message: 'Profile description must be at most 500 characters.' }),
  length: z.enum(['short', 'medium', 'long']),
  useKnowledgeHub: z.boolean(),
  turnOnEmoji: z.boolean(),
  turnOnExclamations: z.boolean(),
  turnOnHashtags: z.boolean(),
  tagAuthor: z.boolean(),
  rules: z.string().optional(),
})

export type ReplySettingsValues = z.infer<typeof replySettingsSchema>

// Rules already stored past the cap may stay as long as they are (or get
// shorter); only growing them is an error.
export function replySettingsSchemaFor(storedRules?: string | null) {
  return replySettingsSchema.superRefine((values, ctx) => {
    const message = rulesLengthError(values.rules, storedRules)
    if (message) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['rules'], message })
    }
  })
}
