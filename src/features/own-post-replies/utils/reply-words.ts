import type {
  CheckProblem,
  IApproveReply,
  IOwnPostReply,
  ReplyNote,
} from '../interface/own-post-replies.interface'

/** LinkedIn's own limit for a comment, and ours for a DM. */
export const REPLY_MAX = 1250
export const DM_MAX = 2000
export const OFFER_MAX = 2000
export const INSTRUCTIONS_MAX = 2000

export const PROBLEM_TEXT: Record<
  CheckProblem,
  { title: string; text: string }
> = {
  reconnect: {
    title: "We can't read your comments right now",
    text: 'Reconnect this LinkedIn account and we pick up where we left off.',
  },
  plan: {
    title: 'Your plan has ended',
    text: 'Start a plan again to get replies drafted.',
  },
  ai_key: {
    title: "Your AI key didn't work",
    text: 'Check that a key is saved and has credit. New comments are drafted at the next check.',
  },
  ai_unavailable: {
    title: "The AI didn't answer",
    text: 'We try again at the next check. No comments are lost.',
  },
  read_failed: {
    title: "The last check didn't finish",
    text: 'We try again at the next check. No comments are lost.',
  },
}

export const NOTE_TEXT: Record<ReplyNote, string> = {
  reply_failed:
    "This reply wasn't posted. Check that the comment is still there, then send it again.",
  dm_failed: "The DM wasn't delivered. You can still send a reply without it.",
  reconnect:
    'This went back to review because the LinkedIn account was disconnected. Nothing was sent.',
  turned_off:
    'This went back to review when replies were turned off. Nothing was sent.',
  check_reply:
    "We couldn't confirm this reply was posted. Check the comment on LinkedIn. We won't send it again.",
  check_dm:
    "We couldn't confirm this DM was delivered. Check your LinkedIn messages. We won't send it again.",
  not_written: "We couldn't draft this one. Write your own reply below.",
}

/** A note as it applies to this item: a DM may be out even though the reply isn't. */
export function noteFor(item: IOwnPostReply): string | undefined {
  if (!item.note) return undefined
  if (item.status === 'pending' && item.dm?.status === 'sent') {
    return "The DM was sent, but the reply wasn't posted yet. Send the reply when you're ready."
  }
  return NOTE_TEXT[item.note]
}

export function dmBlockedText(item: IOwnPostReply): string | undefined {
  const name = item.commenter.name || 'This person'
  if (item.dmBlocked === 'not_connected') {
    return `${name} isn't a connection, so LinkedIn won't deliver a DM. If you connect later, you'll need to message them yourself.`
  }
  if (item.dmBlocked === 'already_messaged') {
    return `You've already sent ${item.commenter.name || 'this person'} a DM from here. Each person gets one.`
  }
  return undefined
}

/** Whether the owner can choose to send a DM with this reply. */
export const canSendDm = (item: IOwnPostReply) => item.dm?.status === 'drafted'

/** The reply the box starts with. Once a DM is out, it is the one that mentions it. */
export function startingReply(item: IOwnPostReply, withDm: boolean): string {
  const mentionsDm = withDm || item.dm?.status === 'sent'
  return (mentionsDm ? item.dm?.replyText : item.replyText) ?? ''
}

/** What to send for approval, or why it can't go yet. */
export function approvalFor(input: {
  reply: string
  dm: string
  withDm: boolean
}): { payload: IApproveReply } | { problem: string } {
  const reply = input.reply.trim()
  const dm = input.dm.trim()
  if (!reply) return { problem: 'Write a reply first.' }
  if (reply.length > REPLY_MAX) {
    return { problem: `Keep the reply under ${REPLY_MAX} characters.` }
  }
  if (!input.withDm) return { payload: { reply } }
  if (!dm) return { problem: 'Write the DM first, or turn it off.' }
  if (dm.length > DM_MAX) {
    return { problem: `Keep the DM under ${DM_MAX} characters.` }
  }
  return { payload: { reply, dm } }
}

/** "in about 3 minutes", or "now" once the time has come. */
export function goesOut(sendAt: string | undefined, now = Date.now()): string {
  const ms = sendAt ? Date.parse(sendAt) - now : 0
  if (!(ms > 30_000)) return 'now'
  const minutes = Math.round(ms / 60_000)
  if (minutes <= 1) return 'in about a minute'
  if (minutes < 60) return `in about ${minutes} minutes`
  const hours = Math.round(minutes / 60)
  return hours === 1 ? 'in about an hour' : `in about ${hours} hours`
}

/** The start of a post, on one line, cut at a word. */
export function excerpt(text: string, max = 140): string {
  const line = text.replace(/\s+/g, ' ').trim()
  if (line.length <= max) return line
  const cut = line.slice(0, max)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6))}…`
}
