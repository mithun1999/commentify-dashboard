import { z } from 'zod'

/**
 * How many times a day the agent looks for new posts. The backend accepts
 * only these values. A select works in strings, so the form keeps them that
 * way and the payload turns them back into numbers.
 */
export const CHECKS_PER_DAY = ['1', '4', '8'] as const

export type ChecksPerDay = (typeof CHECKS_PER_DAY)[number]

export const checksPerDaySchema = z.enum(CHECKS_PER_DAY)

export const CHECKS_PER_DAY_OPTIONS: { value: ChecksPerDay; label: string }[] =
  [
    { value: '1', label: 'Once a day' },
    { value: '4', label: '4 times a day' },
    { value: '8', label: '8 times a day' },
  ]

/** The saved number as a form value. Anything unknown means once a day. */
export function toChecksPerDay(saved: number | undefined): ChecksPerDay {
  return CHECKS_PER_DAY.find((value) => Number(value) === saved) ?? '1'
}

export type AgentOutput = 'comments' | 'replies' | 'mentions'

/** What the choice means for the day, in one or two sentences. */
export function checksPerDayHint(
  checks: ChecksPerDay,
  noun: AgentOutput
): string {
  // The sales form ("mentions") has no start time to point at.
  const showsStartTime = noun !== 'mentions'
  if (checks === '1') {
    return showsStartTime
      ? 'The agent looks for posts once, at your start time.'
      : 'The agent looks for posts once a day.'
  }
  const every = `every ${24 / Number(checks)} hours`
  const when = showsStartTime
    ? `The first check is at your start time, then ${every}.`
    : `The agent looks for posts ${every}.`
  return `${when} Your daily limit is shared across the checks, so you never get more ${noun} than you set.`
}
