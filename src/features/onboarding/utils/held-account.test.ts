import { describe, expect, it } from 'vitest'
import { describeHeldAccount } from './held-account'

describe('describeHeldAccount', () => {
  const view = describeHeldAccount({
    platform: 'linkedin',
    accountName: 'Anubhav Sethi',
    accountHandle: 'linkedin.com/in/anubhavintech',
    signedInEmail: 'new@example.com',
  })

  it('says the account is on another Commentify login, not that the wrong LinkedIn is signed in', () => {
    expect(view.title).toBe(
      'This LinkedIn account is already on another Commentify login'
    )
    expect(view.body).toContain('Anubhav Sethi')
    expect(view.body).toContain('new@example.com')
    expect(view.nextSteps).toMatch(/right LinkedIn account/)
    expect(`${view.title} ${view.body} ${view.nextSteps}`).not.toMatch(
      /wrong account|sign out of linkedin/i
    )
  })

  it('offers the two exits that can work', () => {
    expect(view.signInLabel).toBe('Sign in with another email')
    expect(view.supportLabel).toBe('Ask us to move it here')
  })

  it('prefills a support message that names the account and the login', () => {
    expect(view.supportMessage).toContain('linkedin.com/in/anubhavintech')
    expect(view.supportMessage).toContain('new@example.com')
  })

  it('reads for X and without an email', () => {
    const x = describeHeldAccount({
      platform: 'twitter',
      accountName: 'Jane Doe',
      accountHandle: '@jane',
    })
    expect(x.title).toContain('This X account')
    expect(x.body).not.toContain('undefined')
    expect(x.supportMessage).toContain('Jane Doe (@jane)')
    expect(x.supportMessage).toContain('this Commentify login')
  })
})
