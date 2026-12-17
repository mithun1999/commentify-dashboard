import type { ITwitterProfileFromExtension } from '@/lib/extension'
import type { IProfile } from '@/features/users/interface/profile.interface'

type XDetails = Partial<ITwitterProfileFromExtension> | null | undefined

/**
 * The X login the extension found, judged on what linking needs: the session
 * and the numeric user id, both read from cookies. The username comes from a
 * separate X call that breaks whenever X changes its site, and treating a
 * blank one as "logged out" told logged-in people to log in.
 */
export function hasXSession(
  details: XDetails
): details is ITwitterProfileFromExtension {
  return Boolean(
    details?.authToken?.trim() &&
      details.csrfToken?.trim() &&
      details.twitterUserId?.trim()
  )
}

/**
 * The link payload. The backend writes whatever it is sent, so a name the
 * extension could not read must not blank the one already saved: the username
 * is left out, and the display name falls back to the saved profile's. With
 * nothing saved it stays an empty string, because the backend derives the
 * first name from it and the dashboard expects one to exist.
 */
export function toXLinkPayload(
  details: ITwitterProfileFromExtension,
  profiles: IProfile[] = []
): ITwitterProfileFromExtension {
  const screenName = details.screenName?.trim()
  const saved = profiles.find(
    (profile) =>
      profile.platform === 'twitter' &&
      profile.twitterUserId === details.twitterUserId
  )
  const savedName =
    `${saved?.firstName ?? ''} ${saved?.lastName ?? ''}`.trim()
  return {
    ...details,
    screenName: screenName || undefined,
    displayName: details.displayName?.trim() || savedName,
  }
}

/**
 * Whether the browser is signed in to a different X account than `profile`.
 * Ids decide it when both sides have one: usernames can change or be missing.
 */
export function isDifferentXAccount(
  details: ITwitterProfileFromExtension,
  profile: Pick<IProfile, 'twitterUserId' | 'screenName'>
): boolean {
  if (details.twitterUserId && profile.twitterUserId) {
    return details.twitterUserId !== profile.twitterUserId
  }
  return Boolean(
    details.screenName &&
      profile.screenName &&
      details.screenName.toLowerCase() !== profile.screenName.toLowerCase()
  )
}

/** `@handle`, else the name, else enough of the id to tell two accounts apart. */
export function xAccountLabel(account: {
  screenName?: string
  firstName?: string
  lastName?: string
  twitterUserId?: string
}): string {
  const screenName = account.screenName?.trim()
  if (screenName) return `@${screenName}`
  const name = `${account.firstName ?? ''} ${account.lastName ?? ''}`.trim()
  if (name) return name
  const id = account.twitterUserId?.trim()
  return id ? `X account (ID ending ${id.slice(-4)})` : 'X account'
}
