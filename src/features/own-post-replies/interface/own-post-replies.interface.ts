export type ReplyTo = 'questions' | 'all'

export type CheckProblem =
  | 'reconnect'
  | 'plan'
  | 'ai_key'
  | 'ai_unavailable'
  | 'read_failed'

export interface IReplySettings {
  enabled: boolean
  replyTo: ReplyTo
  dmEnabled: boolean
  /** What the DM sends, links included. */
  offer: string
  instructions: string
}

export interface IReplySettingsState extends IReplySettings {
  lastCheckedAt?: string
  nextCheckAt?: string
  checking: boolean
  problem?: CheckProblem
}

export type ReplyList = 'review' | 'sending' | 'done'

export interface IRepliesOverview {
  /** False while the feature isn't open to this account. Nothing else is set then. */
  available: boolean
  canReply?: boolean
  canDm?: boolean
  setting?: IReplySettingsState
  counts?: Record<ReplyList, number>
}

export type ReplyNote =
  | 'reply_failed'
  | 'dm_failed'
  | 'reconnect'
  | 'turned_off'
  | 'check_reply'
  | 'check_dm'
  | 'not_written'

export interface IReplyDm {
  text: string
  /** The public reply that goes with the DM: it says one was sent. */
  replyText: string
  status: 'drafted' | 'approved' | 'sent' | 'refused' | 'unknown'
  sentAt?: string
}

/** One comment on the customer's own post, and the answer to it. */
export interface IOwnPostReply {
  id: string
  status: 'pending' | 'approved' | 'sending' | 'sent' | 'unknown'
  kind?: 'asked' | 'question' | 'opinion' | 'praise' | 'skip'
  comment: { text: string; url?: string; at?: string }
  commenter: {
    id: string
    name?: string
    headline?: string
    avatarUrl?: string
    url?: string
  }
  post: { id: string; url?: string; text: string }
  /** The reply without a DM. Blank when there is nothing to say without one. */
  replyText: string
  /** A fact the answer needs that only the customer knows. */
  missing?: string
  replyUrl?: string
  dm?: IReplyDm
  dmBlocked?: 'not_connected' | 'already_messaged'
  note?: ReplyNote
  sendAt?: string
  sentAt?: string
}

export interface IRepliesPage {
  items: IOwnPostReply[]
  total: number
  page: number
  limit: number
}

export interface IApproveReply {
  reply: string
  /** Left out: no DM is sent. */
  dm?: string
}
