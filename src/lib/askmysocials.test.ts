import { describe, expect, it } from 'vitest'
import {
  type AmsAccount,
  type AmsMe,
  importableFromAskMySocials,
  isAskMySocialsMember,
  needsCommentifyWelcome,
} from './askmysocials'

describe('needsCommentifyWelcome', () => {
  it('stops an AskMySocials sign-up until it joins Commentify', () => {
    expect(needsCommentifyWelcome({ signupProduct: 'askmysocials' })).toBe(true)
    expect(
      needsCommentifyWelcome({
        signupProduct: 'askmysocials',
        commentifyJoinedAt: null,
      })
    ).toBe(true)
    expect(
      needsCommentifyWelcome({
        signupProduct: 'askmysocials',
        commentifyJoinedAt: '2026-12-21T00:00:00.000Z',
      })
    ).toBe(false)
  })

  it('leaves Commentify accounts alone, old ones included', () => {
    expect(needsCommentifyWelcome({ signupProduct: 'commentify' })).toBe(false)
    expect(needsCommentifyWelcome({})).toBe(false)
    expect(needsCommentifyWelcome(undefined)).toBe(false)
    expect(needsCommentifyWelcome(null)).toBe(false)
  })
})

describe('isAskMySocialsMember', () => {
  const me = (member: AmsMe['member']): AmsMe => ({
    user: { id: 'u', email: 'a@b.c' },
    member,
    commentify: { joined: true },
  })
  const member = (status: NonNullable<AmsMe['member']>['status']) => ({
    joinedAt: '2026-12-01T00:00:00.000Z',
    source: 'direct' as const,
    termsAcceptedAt: '2026-12-01T00:00:00.000Z',
    marketingConsent: false,
    status,
  })

  it('is true for trial, active and expired members', () => {
    expect(isAskMySocialsMember(me(member('trial')))).toBe(true)
    expect(isAskMySocialsMember(me(member('active')))).toBe(true)
    expect(isAskMySocialsMember(me(member('expired')))).toBe(true)
  })

  it('fails closed: no membership, someone who left, or no answer', () => {
    expect(isAskMySocialsMember(me(null))).toBe(false)
    expect(isAskMySocialsMember(me(member('left')))).toBe(false)
    expect(isAskMySocialsMember(undefined)).toBe(false)
  })
})

describe('importableFromAskMySocials', () => {
  const account = (
    id: string,
    platform: AmsAccount['platform'],
    linkedToCommentify = false
  ): AmsAccount => ({
    id,
    platform,
    handle: id,
    displayName: id,
    enabled: true,
    sessionStatus: 'ok',
    source: 'extension',
    linkedToCommentify,
  })

  it('offers LinkedIn, X and Reddit accounts Commentify does not have', () => {
    const result = importableFromAskMySocials([
      account('li', 'linkedin'),
      account('x', 'twitter'),
      account('rd', 'reddit'),
      account('th', 'threads'),
      account('ss', 'substack'),
      account('shared', 'linkedin', true),
    ])
    expect(result.map((a) => a.id)).toEqual(['li', 'x', 'rd'])
  })

  it('handles a missing list', () => {
    expect(importableFromAskMySocials(undefined)).toEqual([])
  })
})
