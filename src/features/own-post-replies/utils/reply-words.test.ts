import { describe, expect, it } from 'vitest'
import type { IOwnPostReply } from '../interface/own-post-replies.interface'
import {
  approvalFor,
  canSendDm,
  dmBlockedText,
  excerpt,
  goesOut,
  noteFor,
  startingReply,
} from './reply-words'

const item = (over: Partial<IOwnPostReply> = {}): IOwnPostReply => ({
  id: '1',
  status: 'pending',
  comment: { text: 'GUIDE' },
  commenter: { id: 'a', name: 'Sam' },
  post: { id: 'p', text: '' },
  replyText: 'plain',
  ...over,
})
const dm = (status: NonNullable<IOwnPostReply['dm']>['status']) => ({
  text: 'the dm',
  replyText: "it's in your messages",
  status,
})

describe('approvalFor', () => {
  it('sends the DM only when it is switched on', () => {
    const input = { reply: ' hi ', dm: ' hello ', withDm: true }
    expect(approvalFor(input)).toEqual({
      payload: { reply: 'hi', dm: 'hello' },
    })
    expect(approvalFor({ ...input, withDm: false })).toEqual({
      payload: { reply: 'hi' },
    })
  })

  it('stops on an empty or overlong text', () => {
    expect(approvalFor({ reply: ' ', dm: '', withDm: false })).toHaveProperty(
      'problem'
    )
    expect(approvalFor({ reply: 'hi', dm: ' ', withDm: true })).toHaveProperty(
      'problem'
    )
    expect(
      approvalFor({ reply: 'a'.repeat(1251), dm: '', withDm: false })
    ).toHaveProperty('problem')
  })
})

describe('the reply box', () => {
  it('never claims a DM that is not going out', () => {
    const drafted = item({ dm: dm('drafted') })
    expect(startingReply(drafted, true)).toBe("it's in your messages")
    expect(startingReply(drafted, false)).toBe('plain')
    expect(startingReply(item({ dm: dm('refused') }), false)).toBe('plain')
  })

  it('keeps the reply that goes with a DM already out', () => {
    expect(startingReply(item({ dm: dm('sent') }), false)).toBe(
      "it's in your messages"
    )
  })

  it('offers a DM only while one is waiting', () => {
    expect(canSendDm(item())).toBe(false)
    expect(canSendDm(item({ dm: dm('drafted') }))).toBe(true)
    expect(canSendDm(item({ dm: dm('refused') }))).toBe(false)
    expect(canSendDm(item({ dm: dm('sent') }))).toBe(false)
  })
})

it("doesn't say nothing was sent when the DM was", () => {
  const note = noteFor(item({ note: 'turned_off', dm: dm('sent') }))
  expect(note).toContain('The DM was sent')
  expect(noteFor(item({ note: 'turned_off' }))).toContain('Nothing was sent')
  expect(noteFor(item())).toBeUndefined()
})

it('says why there is no DM', () => {
  expect(dmBlockedText(item({ dmBlocked: 'not_connected' }))).toContain(
    "Sam isn't a connection"
  )
  expect(dmBlockedText(item())).toBeUndefined()
})

it('says when a reply goes out', () => {
  const now = Date.UTC(2027, 0, 2)
  const at = (ms: number) => new Date(now + ms).toISOString()
  expect(goesOut(undefined, now)).toBe('now')
  expect(goesOut(at(-5000), now)).toBe('now')
  expect(goesOut(at(60_000), now)).toBe('in about a minute')
  expect(goesOut(at(7 * 60_000), now)).toBe('in about 7 minutes')
  expect(goesOut(at(5 * 3_600_000), now)).toBe('in about 5 hours')
})

it('cuts a long post at a word', () => {
  expect(excerpt('one\n\ntwo')).toBe('one two')
  expect(excerpt('word '.repeat(60), 20)).toBe('word word word word…')
})
