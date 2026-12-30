import type { ISetting } from '@/features/settings/interface/setting.interface'
import type { Platform } from '../types/agent.types'

interface RunTiming {
  hours: number
  minutes: number
  /** Checks for new posts per day, spread evenly from the start time. */
  checksPerDay?: number
}

export function getNextRunTime(timing: RunTiming): Date {
  const now = new Date()
  const next = new Date(now)
  next.setUTCHours(timing.hours, timing.minutes, 0, 0)
  // Step back to the start of the current day of checks, then forward to the
  // first check that is still to come.
  if (next > now) next.setUTCDate(next.getUTCDate() - 1)
  const hoursBetween = 24 / (timing.checksPerDay ?? 1)
  while (next <= now) next.setUTCHours(next.getUTCHours() + hoursBetween)
  return next
}

export function formatNextRunRelative(date: Date): string {
  const diff = date.getTime() - Date.now()
  if (diff <= 0) return 'soon'
  const hours = Math.floor(diff / 3_600_000)
  const minutes = Math.floor((diff % 3_600_000) / 60_000)
  if (hours > 0) return `in ${hours}h ${minutes}m`
  return `in ${minutes}m`
}

export function getJobTiming(
  setting: ISetting | undefined,
  platform: Platform
): RunTiming | null {
  if (!setting) return null
  const scrape =
    platform === 'twitter'
      ? setting.twitterScrapeSetting
      : setting.scrapeSetting
  const timing = scrape?.jobTiming
  if (!timing || timing.hours == null || timing.minutes == null) return null
  return {
    hours: timing.hours,
    minutes: timing.minutes,
    checksPerDay: scrape?.checksPerDay,
  }
}
