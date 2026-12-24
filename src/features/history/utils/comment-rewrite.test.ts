import { describe, expect, it } from 'vitest'
import { CommentLengthEnum } from '@/features/settings/enum/setting.enum'
import { buildRewritePayload, rewriteLengths } from './comment-rewrite'

const base = {
  profileId: 'p1',
  activityUrn: 'urn:li:activity:1',
  comment: 'Edited, not saved yet.',
  instruction: '',
  length: 'same' as const,
  useKnowledgeHub: false,
}

describe('rewriteLengths', () => {
  it('offers the detailed length on LinkedIn only', () => {
    const values = (isX: boolean) => rewriteLengths(isX).map((l) => l.value)
    expect(values(false)).toContain(CommentLengthEnum.DETAILED)
    expect(values(true)).not.toContain(CommentLengthEnum.DETAILED)
    expect(values(true)[0]).toBe('same')
  })
})

describe('buildRewritePayload', () => {
  it('sends the text in the box, and leaves out what was not chosen', () => {
    expect(buildRewritePayload({ ...base, instruction: '   ' })).toEqual({
      profileId: 'p1',
      activityUrn: 'urn:li:activity:1',
      commentContent: 'Edited, not saved yet.',
      useKnowledgeHub: false,
    })
  })

  it('sends the request, the length and the Knowledge Hub switch', () => {
    expect(
      buildRewritePayload({
        ...base,
        instruction: ' I think most teams skip this ',
        length: CommentLengthEnum.LONG,
        useKnowledgeHub: true,
      })
    ).toMatchObject({
      instruction: 'I think most teams skip this',
      length: 'long',
      useKnowledgeHub: true,
    })
  })
})
