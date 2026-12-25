import { describe, expect, it } from 'vitest'
import { replySettingsSchemaFor } from './comment-settings-form.schema'

const stored = 'x'.repeat(400)

const values = {
  about: 'I help founders grow their audience.',
  length: 'medium',
  useKnowledgeHub: false,
  turnOnEmoji: true,
  turnOnExclamations: true,
  turnOnHashtags: false,
  tagAuthor: false,
  rules: stored,
}

function rulesErrors(rules: string | undefined, storedRules?: string | null) {
  const result = replySettingsSchemaFor(storedRules).safeParse({
    ...values,
    rules,
  })
  return result.success ? [] : result.error.issues.map((i) => [i.path, i.message])
}

const tooLong = [[['rules'], 'Rules must be at most 150 characters.']]

describe('replySettingsSchemaFor', () => {
  it('saves another setting when the stored rules are over the cap', () => {
    const result = replySettingsSchemaFor(stored).safeParse({
      ...values,
      turnOnEmoji: false,
    })
    expect(result.success).toBe(true)
  })

  it('accepts long stored rules that were shortened', () => {
    expect(rulesErrors('x'.repeat(300), stored)).toEqual([])
  })

  it('reports long stored rules that grew on the rules field', () => {
    expect(rulesErrors('x'.repeat(401), stored)).toEqual(tooLong)
  })

  it('holds new rules to the cap', () => {
    expect(rulesErrors('x'.repeat(150), undefined)).toEqual([])
    expect(rulesErrors('x'.repeat(151), undefined)).toEqual(tooLong)
    expect(rulesErrors('x'.repeat(151), null)).toEqual(tooLong)
  })

  it('accepts empty or missing rules', () => {
    expect(rulesErrors('', undefined)).toEqual([])
    expect(rulesErrors(undefined, undefined)).toEqual([])
  })
})
