import { describe, expect, it } from 'vitest'
import { notificationsFormSchema } from './post-form.schema'

const base = {
  keywords: ['AI'],
  authorTitles: [] as string[],
  geography: [],
  numberOfPostsToScrapePerDay: 10,
  engagementThreshold: 'moderate',
  skipHiringPosts: false,
  skipJobUpdatePosts: false,
  skipArticlePosts: false,
  autoSchedule: true,
  rules: '',
  startHour: '09',
  startMinute: '00',
  startPeriod: 'AM',
  checksPerDay: '1',
}

describe('notificationsFormSchema', () => {
  it('rejects a seventh author title', () => {
    const authorTitles = ['CEO', 'CTO', 'CFO', 'COO', 'CMO', 'Founder', 'VP']
    const result = notificationsFormSchema.safeParse({ ...base, authorTitles })
    expect(result.success).toBe(false)
  })

  it('accepts more than three author titles', () => {
    const authorTitles = [
      'CFO',
      'Head of Finance',
      'HR',
      'Founder',
      'CEO',
      'Recruitment Director',
    ]
    const result = notificationsFormSchema.safeParse({ ...base, authorTitles })
    expect(result.success).toBe(true)
  })

  it('tells the owner to remove keywords past the sixth', () => {
    const result = notificationsFormSchema.shape.keywords.safeParse([
      'a', 'b', 'c', 'd', 'e', 'f', 'g',
    ])
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].message).toMatch(/Keep to 6 keywords/)
  })
})
