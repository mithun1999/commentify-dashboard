import { describe, expect, it } from 'vitest'
import {
  RULES_MAX_LENGTH,
  rulesLengthError,
  rulesLimitFor,
} from './rules-length'

const stored2000 = 'x'.repeat(2000)
const tooLong = `Rules must be at most ${RULES_MAX_LENGTH} characters.`

describe('rulesLengthError', () => {
  it('accepts long stored rules left unchanged', () => {
    expect(rulesLengthError(stored2000, stored2000)).toBeNull()
  })

  it('accepts long stored rules that were shortened', () => {
    expect(rulesLengthError('x'.repeat(1500), stored2000)).toBeNull()
  })

  it('rejects long stored rules that grew', () => {
    expect(rulesLengthError('x'.repeat(2001), stored2000)).toBe(tooLong)
  })

  it('holds normal rules to the cap', () => {
    expect(rulesLengthError('x'.repeat(150), 'old')).toBeNull()
    expect(rulesLengthError('x'.repeat(151), 'old')).toBe(tooLong)
  })

  it('accepts empty or missing rules', () => {
    expect(rulesLengthError('', undefined)).toBeNull()
    expect(rulesLengthError(undefined, undefined)).toBeNull()
  })
})

describe('rulesLimitFor', () => {
  it('is the cap when nothing longer is stored', () => {
    expect(rulesLimitFor(undefined)).toBe(150)
    expect(rulesLimitFor('old')).toBe(150)
  })

  it('is the stored length when that is longer', () => {
    expect(rulesLimitFor(stored2000)).toBe(2000)
  })
})
