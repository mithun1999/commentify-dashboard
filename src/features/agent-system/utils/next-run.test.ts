import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ISetting } from '@/features/settings/interface/setting.interface'
import { getJobTiming, getNextRunTime } from './next-run'

describe('getNextRunTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const nextAt = (now: string, checksPerDay?: number) => {
    vi.setSystemTime(new Date(now))
    return getNextRunTime({
      hours: 13,
      minutes: 15,
      checksPerDay,
    }).toISOString()
  }

  it('waits for tomorrow once a daily run has started', () => {
    expect(nextAt('2027-01-04T10:00:00Z')).toBe('2027-01-04T13:15:00.000Z')
    expect(nextAt('2027-01-04T13:15:00Z')).toBe('2027-01-05T13:15:00.000Z')
    expect(nextAt('2027-01-04T20:00:00Z', 1)).toBe('2027-01-05T13:15:00.000Z')
  })

  it('names the next check when there are several a day', () => {
    expect(nextAt('2027-01-04T13:20:00Z', 4)).toBe('2027-01-04T19:15:00.000Z')
    expect(nextAt('2027-01-04T19:20:00Z', 4)).toBe('2027-01-05T01:15:00.000Z')
    expect(nextAt('2027-01-04T08:00:00Z', 4)).toBe('2027-01-04T13:15:00.000Z')
    expect(nextAt('2027-01-04T13:20:00Z', 8)).toBe('2027-01-04T16:15:00.000Z')
  })
})

describe('getJobTiming', () => {
  it("reads each platform's own number of checks", () => {
    const setting = {
      scrapeSetting: {
        jobTiming: { hours: 9, minutes: 0, tz: 'UTC' },
        checksPerDay: 4,
      },
      twitterScrapeSetting: { jobTiming: { hours: 7, minutes: 30 } },
    } as unknown as ISetting

    expect(getJobTiming(setting, 'linkedin')).toEqual({
      hours: 9,
      minutes: 0,
      checksPerDay: 4,
    })
    expect(getJobTiming(setting, 'twitter')).toEqual({
      hours: 7,
      minutes: 30,
      checksPerDay: undefined,
    })
  })
})
