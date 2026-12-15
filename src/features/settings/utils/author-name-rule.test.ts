import { describe, expect, it } from 'vitest'
import { forbidsAuthorName } from './author-name-rule'

describe('forbidsAuthorName', () => {
  it.each([
    // The rule that raised this, curly apostrophe and all.
    'Never type the author’s name. Be kind, warm and specific. Add one insight.',
    "Don't use the author's name",
    'do not start with their first name',
    'Avoid writing the name of the author',
    'Never address people by name',
    'Do not always tag the author, decide it based on the target post',
    'never mention the poster',
    'No @ the author please',
  ])('sees a rule against naming the author: %s', (rule) => {
    expect(forbidsAuthorName(rule)).toBe(true)
  })

  it.each([
    '',
    'Be kind, warm and specific. No canned praise or pitches.',
    'Personalize comments by addressing the author by name',
    'Do not write any company name in the comment',
    'Never sell, pitch, or mention services directly',
    "No pitches. Use the author's first name.",
    'Reframe the problem, name what they are missing',
    'Start by mentioning a specific point from the post',
  ])('leaves other instructions alone: %s', (rule) => {
    expect(forbidsAuthorName(rule)).toBe(false)
  })

  it('reads every instruction it is given', () => {
    expect(
      forbidsAuthorName('', undefined, "Never use the author's name")
    ).toBe(true)
    expect(forbidsAuthorName(undefined, null)).toBe(false)
  })
})
