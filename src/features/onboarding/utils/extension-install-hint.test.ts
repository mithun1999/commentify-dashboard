import { describe, expect, it } from 'vitest'
import { checkFailedMessage, installHint } from './extension-install-hint'

describe('installHint', () => {
  it('says before the click that the button opens the store and a second click installs', () => {
    const hint = installHint({ storeInstall: true, storeOpened: false })
    expect(hint).toContain('opens the Chrome Web Store in a new tab')
    expect(hint).toContain('click Add to Chrome on that page')
    expect(hint).toContain('Add extension')
  })

  it('names the remaining step once the store tab is open', () => {
    const hint = installHint({ storeInstall: true, storeOpened: true })
    expect(hint).toContain('opened in a new tab')
    expect(hint).toContain('One more step there')
    expect(hint).toContain('click Add to Chrome on that page')
    expect(hint).toContain('come back to this tab')
  })

  it('stays out of the manual install path, which has its own guide', () => {
    expect(installHint({ storeInstall: false, storeOpened: false })).toBeNull()
    expect(installHint({ storeInstall: false, storeOpened: true })).toBeNull()
  })
})

describe('checkFailedMessage', () => {
  it('tells a store signup whose check found nothing how to finish the install', () => {
    const message = checkFailedMessage({ storeInstall: true })
    expect(message).toContain('only opens the Chrome Web Store')
    expect(message).toContain('click Add to Chrome on that page')
    expect(message).toContain('Add extension')
    expect(message).toContain("make sure it's enabled")
  })

  it('keeps the old message on the manual path', () => {
    expect(checkFailedMessage({ storeInstall: false })).toBe(
      "We couldn't reach the Commentify extension. If it's already installed, make sure it's enabled, then check again."
    )
  })
})
