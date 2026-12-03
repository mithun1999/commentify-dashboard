/**
 * Copy for the extension step.
 *
 * Our own "Add to Chrome" button installs nothing: it opens the Chrome Web
 * Store in a new tab, where a second "Add to Chrome" button and the browser's
 * own "Add extension" box do the install. The step used to say none of that,
 * so people clicked our button, came straight back, pressed "Check again",
 * were told the extension could not be reached, and left.
 */

const STORE_STEPS =
  'click Add to Chrome on that page, then Add extension when your browser asks'

/** The line under the install button. */
export function installHint(args: {
  /** The button opens the Chrome Web Store (not the manual ZIP guide). */
  storeInstall: boolean
  /** The user has already pressed the button on this visit. */
  storeOpened: boolean
}): string | null {
  if (!args.storeInstall) return null
  if (args.storeOpened) {
    return `The Chrome Web Store opened in a new tab. One more step there: ${STORE_STEPS}. Then come back to this tab.`
  }
  return `This opens the Chrome Web Store in a new tab. To install, ${STORE_STEPS}.`
}

/** Shown after "Check again" finds no extension. */
export function checkFailedMessage(args: { storeInstall: boolean }): string {
  if (!args.storeInstall) {
    return "We couldn't reach the Commentify extension. If it's already installed, make sure it's enabled, then check again."
  }
  return `We can't see the extension yet. Our button only opens the Chrome Web Store: to install, ${STORE_STEPS}. If it's already installed, make sure it's enabled, then check again.`
}
