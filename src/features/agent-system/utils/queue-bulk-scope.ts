import type { IPost } from '@/features/history/interface/post.interface'
import { ApprovalReasonEnum } from '../enum/agent-run.enum'

export interface QueueBulkScopeInput {
  /** Rows on the page the user is looking at. */
  pageRows: IPost[]
  /** Rows the user ticked on that page. */
  selectedRows: IPost[]
  /** Pending posts across every page, from the server. */
  totalDocs: number | undefined
}

export interface QueueBulkScope {
  /** The rows the bulk delete sends to DELETE /post/bulk. */
  deleteRows: IPost[]
  /** The rows the bulk approve sends. */
  approveRows: IPost[]
  /** Onboarding-preview drafts left out of a no-selection approve. */
  heldBackCount: number
  /** True when the page holds every pending post, so "All" is accurate. */
  coversWholeQueue: boolean
  deleteLabel: string
  approveLabel: string
  deleteTitle: string
  deleteDesc: string
}

const posts = (n: number) => `${n} post${n === 1 ? '' : 's'}`

// The bulk buttons only ever act on the rows of the current page - the
// backend route takes an explicit list of ids. With more than one page of
// drafts, calling that "All" made customers delete page after page wondering
// why the queue never emptied, so the wording says "page" unless the page
// really is the whole queue.
export function getQueueBulkScope({
  pageRows,
  selectedRows,
  totalDocs,
}: QueueBulkScopeInput): QueueBulkScope {
  const hasSelection = selectedRows.length > 0
  const coversWholeQueue =
    typeof totalDocs === 'number' && totalDocs <= pageRows.length

  // Onboarding-preview drafts are excluded from the blanket approve. The
  // preview searches all of LinkedIn rather than the current day to find a
  // good example, so these can sit on posts that are weeks or months old, and
  // publishing one of those unread reads worse than not commenting at all.
  // Selecting a row is an explicit choice and is still honoured - this only
  // removes them from the sweep nobody chose row by row.
  const approveRows = hasSelection
    ? selectedRows
    : pageRows.filter(
        (row) =>
          row.comment?.approvalReason !== ApprovalReasonEnum.ONBOARDING_PREVIEW
      )
  const heldBackCount = hasSelection ? 0 : pageRows.length - approveRows.length
  const deleteRows = hasSelection ? selectedRows : pageRows

  if (hasSelection) {
    const n = selectedRows.length
    return {
      deleteRows,
      approveRows,
      heldBackCount,
      coversWholeQueue,
      deleteLabel: `Delete Selected (${n})`,
      approveLabel: `Approve Selected (${n})`,
      deleteTitle: 'Delete selected posts',
      deleteDesc: `You are about to permanently delete ${n} selected post(s) from the approval list. This action cannot be undone.`,
    }
  }

  if (coversWholeQueue) {
    return {
      deleteRows,
      approveRows,
      heldBackCount,
      coversWholeQueue,
      deleteLabel: 'Delete All',
      approveLabel:
        heldBackCount > 0 ? `Approve All (${approveRows.length})` : 'Approve All',
      deleteTitle: 'Delete all posts',
      deleteDesc: `You are about to permanently delete all ${posts(deleteRows.length)} from the approval list. This action cannot be undone.`,
    }
  }

  const elsewhere =
    typeof totalDocs === 'number' ? totalDocs - pageRows.length : 0
  return {
    deleteRows,
    approveRows,
    heldBackCount,
    coversWholeQueue,
    deleteLabel: `Delete page (${deleteRows.length})`,
    approveLabel: `Approve page (${approveRows.length})`,
    deleteTitle: 'Delete posts on this page',
    deleteDesc:
      `You are about to permanently delete the ${posts(deleteRows.length)} on this page from the approval list.` +
      (elsewhere > 0
        ? ` The other ${posts(elsewhere)} on other pages are not affected.`
        : '') +
      ' This action cannot be undone.',
  }
}
