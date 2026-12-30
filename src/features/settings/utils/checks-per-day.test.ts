import { describe, expect, it } from 'vitest'
import { checksPerDayHint, toChecksPerDay } from './checks-per-day'

describe('toChecksPerDay', () => {
  it('keeps a saved choice', () => {
    expect(toChecksPerDay(4)).toBe('4')
    expect(toChecksPerDay(8)).toBe('8')
  })

  it('reads settings saved before the choice existed as once a day', () => {
    expect(toChecksPerDay(undefined)).toBe('1')
    expect(toChecksPerDay(3)).toBe('1')
  })
})

describe('checksPerDayHint', () => {
  it('says how far apart the checks are and that the limit is shared', () => {
    expect(checksPerDayHint('4', 'comments')).toContain('every 6 hours')
    expect(checksPerDayHint('8', 'replies')).toContain('every 3 hours')
    expect(checksPerDayHint('8', 'replies')).toContain('daily limit is shared')
  })

  it('says a once-a-day agent runs at the start time', () => {
    expect(checksPerDayHint('1', 'comments')).toContain('at your start time')
  })

  it('does not point a sales agent at a start time its form lacks', () => {
    for (const checks of ['1', '4', '8'] as const) {
      expect(checksPerDayHint(checks, 'mentions')).not.toContain('start time')
    }
    expect(checksPerDayHint('4', 'mentions')).toContain('every 6 hours')
  })
})
