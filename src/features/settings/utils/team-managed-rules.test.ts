import { describe, expect, it } from 'vitest'
import {
  RULES_MAX_LENGTH,
  rulesAreTeamManaged,
  rulesToSave,
} from './team-managed-rules'

const longRules = 'x'.repeat(2000)

describe('rulesAreTeamManaged', () => {
  it('is true for stored rules over the typing limit', () => {
    expect(rulesAreTeamManaged(longRules, true)).toBe(true)
  })

  it('is false at or under the limit', () => {
    expect(rulesAreTeamManaged('x'.repeat(RULES_MAX_LENGTH), true)).toBe(false)
    expect(rulesAreTeamManaged('', true)).toBe(false)
    expect(rulesAreTeamManaged(undefined, true)).toBe(false)
  })

  it('is false when the plan has no rules', () => {
    expect(rulesAreTeamManaged(longRules, false)).toBe(false)
  })
})

describe('rulesToSave', () => {
  it('sends long stored rules back unchanged, whatever is in the form', () => {
    expect(
      rulesToSave({ rulesUnlocked: true, storedRules: longRules, typedRules: '' })
    ).toBe(longRules)
  })

  it('sends what the customer typed for normal rules', () => {
    expect(
      rulesToSave({
        rulesUnlocked: true,
        storedRules: 'old',
        typedRules: 'new rules',
      })
    ).toBe('new rules')
  })

  it('clears rules when the plan has none', () => {
    expect(
      rulesToSave({ rulesUnlocked: false, storedRules: longRules, typedRules: 'a' })
    ).toBe('')
  })
})
