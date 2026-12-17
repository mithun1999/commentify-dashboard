import { describe, expect, it } from 'vitest'
import type { ITwitterProfileFromExtension } from '@/lib/extension'
import type { IProfile } from '@/features/users/interface/profile.interface'
import {
  hasXSession,
  isDifferentXAccount,
  toXLinkPayload,
  xAccountLabel,
} from './x-account'

const details = (over: Partial<ITwitterProfileFromExtension> = {}) =>
  ({
    platform: 'twitter',
    authToken: 'a',
    csrfToken: 'c',
    cookieDump: [],
    twitterUserId: '1001',
    screenName: 'jane',
    displayName: 'Jane Doe',
    firstName: 'Jane',
    lastName: 'Doe',
    userAgent: 'ua',
    ...over,
  }) as ITwitterProfileFromExtension

const saved = {
  platform: 'twitter',
  twitterUserId: '1001',
  screenName: 'jane',
  firstName: 'Jane',
  lastName: 'Doe',
} as IProfile

describe('hasXSession', () => {
  it('accepts a logged-in account whose username could not be read', () => {
    expect(hasXSession(details({ screenName: '', displayName: '' }))).toBe(true)
  })

  it.each(['authToken', 'csrfToken', 'twitterUserId'] as const)(
    'rejects a session without %s',
    (field) => {
      expect(hasXSession(details({ [field]: '' }))).toBe(false)
    }
  )

  it('rejects no answer at all', () => {
    expect(hasXSession(undefined)).toBe(false)
  })
})

describe('toXLinkPayload', () => {
  const blank = details({ screenName: '', displayName: '' })

  it('keeps the names when they were read', () => {
    expect(toXLinkPayload(details(), [saved])).toMatchObject({
      screenName: 'jane',
      displayName: 'Jane Doe',
    })
  })

  it('does not send a blank username or wipe the saved name', () => {
    const sent = JSON.parse(JSON.stringify(toXLinkPayload(blank, [saved])))
    expect(sent).not.toHaveProperty('screenName')
    expect(sent.displayName).toBe('Jane Doe')
  })

  it('never borrows the name of another account', () => {
    const other = { ...saved, twitterUserId: '2002' } as IProfile
    expect(toXLinkPayload(blank, [other]).displayName).toBe('')
  })
})

describe('isDifferentXAccount', () => {
  it('compares ids when the username is missing', () => {
    const blank = details({ screenName: '' })
    expect(isDifferentXAccount(blank, saved)).toBe(false)
    expect(
      isDifferentXAccount({ ...blank, twitterUserId: '2002' }, saved)
    ).toBe(true)
  })

  it('treats a renamed account as the same one', () => {
    expect(isDifferentXAccount(details({ screenName: 'jane2' }), saved)).toBe(
      false
    )
  })

  it('falls back to usernames when the profile has no id', () => {
    const noId = { screenName: 'jane' }
    expect(isDifferentXAccount(details({ screenName: 'Jane' }), noId)).toBe(
      false
    )
    expect(isDifferentXAccount(details({ screenName: 'bob' }), noId)).toBe(true)
  })
})

describe('xAccountLabel', () => {
  it('prefers the handle, then the name, then the id', () => {
    expect(xAccountLabel(saved)).toBe('@jane')
    expect(xAccountLabel({ ...saved, screenName: '' })).toBe('Jane Doe')
    expect(xAccountLabel({ twitterUserId: '123456789' })).toBe(
      'X account (ID ending 6789)'
    )
    expect(xAccountLabel({})).toBe('X account')
  })
})
