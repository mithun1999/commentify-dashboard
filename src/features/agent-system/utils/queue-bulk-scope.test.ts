import { describe, expect, it } from 'vitest'
import type { IPost } from '@/features/history/interface/post.interface'
import { ApprovalReasonEnum } from '../enum/agent-run.enum'
import { getQueueBulkScope } from './queue-bulk-scope'

const row = (i: number, approvalReason?: ApprovalReasonEnum) =>
  ({
    _id: `post-${i}`,
    activityUrn: `urn:li:activity:${i}`,
    profileId: 'profile-1',
    comment: approvalReason ? { approvalReason } : {},
  }) as unknown as IPost

// 25 pending posts at the default page size of 10: pages of 10, 10 and 5.
const queue = Array.from({ length: 25 }, (_, i) => row(i))
const page = (n: number) => queue.slice((n - 1) * 10, n * 10)

describe('getQueueBulkScope', () => {
  describe('25 pending posts over 3 pages, nothing selected', () => {
    const scope = getQueueBulkScope({
      pageRows: page(1),
      selectedRows: [],
      totalDocs: 25,
    })

    it('deletes only the rows on the current page', () => {
      expect(scope.deleteRows.map((r) => r._id)).toEqual(
        page(1).map((r) => r._id)
      )
      expect(scope.coversWholeQueue).toBe(false)
    })

    it('labels the buttons as page actions, not "All"', () => {
      expect(scope.deleteLabel).toBe('Delete page (10)')
      expect(scope.approveLabel).toBe('Approve page (10)')
      expect(scope.deleteLabel).not.toMatch(/all/i)
      expect(scope.approveLabel).not.toMatch(/all/i)
    })

    it('says in the dialog that only this page goes and the rest stays', () => {
      expect(scope.deleteTitle).not.toMatch(/all/i)
      expect(scope.deleteDesc).toContain('the 10 posts on this page')
      expect(scope.deleteDesc).toContain('The other 15 posts on other pages')
      expect(scope.deleteDesc).not.toMatch(/delete all/i)
    })

    it('counts the last, short page correctly', () => {
      const last = getQueueBulkScope({
        pageRows: page(3),
        selectedRows: [],
        totalDocs: 25,
      })
      expect(last.deleteRows).toHaveLength(5)
      expect(last.deleteLabel).toBe('Delete page (5)')
      expect(last.deleteDesc).toContain('the 5 posts on this page')
      expect(last.deleteDesc).toContain('The other 20 posts on other pages')
    })
  })

  it('treats an unknown total as a page, never as "All"', () => {
    const scope = getQueueBulkScope({
      pageRows: page(1),
      selectedRows: [],
      totalDocs: undefined,
    })
    expect(scope.deleteLabel).toBe('Delete page (10)')
    expect(scope.deleteDesc).not.toContain('other pages')
  })

  it('keeps "All" when the page holds the whole queue', () => {
    const rows = queue.slice(0, 7)
    const scope = getQueueBulkScope({
      pageRows: rows,
      selectedRows: [],
      totalDocs: 7,
    })
    expect(scope.coversWholeQueue).toBe(true)
    expect(scope.deleteRows).toHaveLength(7)
    expect(scope.deleteLabel).toBe('Delete All')
    expect(scope.approveLabel).toBe('Approve All')
    expect(scope.deleteTitle).toBe('Delete all posts')
    expect(scope.deleteDesc).toContain('delete all 7 posts')
  })

  it('acts on the selection when rows are ticked', () => {
    const selected = [page(2)[0], page(2)[3]]
    const scope = getQueueBulkScope({
      pageRows: page(2),
      selectedRows: selected,
      totalDocs: 25,
    })
    expect(scope.deleteRows).toEqual(selected)
    expect(scope.approveRows).toEqual(selected)
    expect(scope.deleteLabel).toBe('Delete Selected (2)')
    expect(scope.approveLabel).toBe('Approve Selected (2)')
    expect(scope.deleteDesc).toContain('2 selected post(s)')
  })

  it('still holds onboarding-preview drafts back from a page approve', () => {
    const rows = [
      row(100, ApprovalReasonEnum.ONBOARDING_PREVIEW),
      ...page(1).slice(1),
    ]
    const scope = getQueueBulkScope({
      pageRows: rows,
      selectedRows: [],
      totalDocs: 25,
    })
    expect(scope.approveRows).toHaveLength(9)
    expect(scope.heldBackCount).toBe(1)
    expect(scope.approveLabel).toBe('Approve page (9)')
    // Delete is not filtered - the preview draft can be cleared with the rest.
    expect(scope.deleteRows).toHaveLength(10)
  })
})
