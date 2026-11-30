/**
 * Copy for the connect step when the backend refuses a link because the
 * LinkedIn or X account is already connected to a different Commentify login.
 *
 * In every case seen so far the other login was the same person's older
 * signup under another email. The browser is signed in to the right LinkedIn
 * account, so "sign in as the right account" cannot help: the two real ways
 * out are signing in to Commentify with the older email, or asking us to move
 * the account to this login.
 */
export interface HeldAccountView {
  title: string
  body: string
  nextSteps: string
  signInLabel: string
  supportLabel: string
  /** Prefilled message for the support chat or email. */
  supportMessage: string
}

export function describeHeldAccount(args: {
  platform: 'linkedin' | 'twitter'
  accountName: string
  accountHandle?: string
  signedInEmail?: string | null
}): HeldAccountView {
  const label = args.platform === 'twitter' ? 'X' : 'LinkedIn'
  const email = args.signedInEmail?.trim()
  const account = args.accountHandle
    ? `${args.accountName} (${args.accountHandle})`
    : args.accountName

  return {
    title: `This ${label} account is already on another Commentify login`,
    body: email
      ? `${args.accountName} was connected to Commentify before, under a different email than ${email}. A ${label} account can only be on one Commentify login at a time.`
      : `${args.accountName} was connected to Commentify before, under a different email. A ${label} account can only be on one Commentify login at a time.`,
    nextSteps: `You are signed in to the right ${label} account, so switching it will not help. If the older Commentify login is yours, sign in with that email. To use it here instead, message us and we will move it.`,
    signInLabel: 'Sign in with another email',
    supportLabel: 'Ask us to move it here',
    supportMessage: email
      ? `Please move my ${label} account ${account} to my Commentify login ${email}. It is connected to an older Commentify login of mine.`
      : `Please move my ${label} account ${account} to this Commentify login. It is connected to an older Commentify login of mine.`,
  }
}
