import { describe, expect, it } from 'vitest'
import { voiceStepView } from './voice-step'

describe('voiceStepView', () => {
  it('offers the first analysis when nothing is saved', () => {
    expect(
      voiceStepView({ hasResult: false, postsAnalyzed: 0, isRunning: false })
    ).toBe('start')
  })

  it('shows the result when posts were analyzed', () => {
    expect(
      voiceStepView({ hasResult: true, postsAnalyzed: 42, isRunning: false })
    ).toBe('done')
  })

  // A read that failed is saved as a result with no posts. The customer must be
  // able to run it again from setup, not only after finishing setup.
  it('keeps a saved result with no posts retryable', () => {
    expect(
      voiceStepView({ hasResult: true, postsAnalyzed: 0, isRunning: false })
    ).toBe('empty')
  })

  it('shows progress while a re-run is going, over the saved empty result', () => {
    expect(
      voiceStepView({ hasResult: true, postsAnalyzed: 0, isRunning: true })
    ).toBe('running')
  })

  it('shows progress during the first run', () => {
    expect(
      voiceStepView({ hasResult: false, postsAnalyzed: 0, isRunning: true })
    ).toBe('running')
  })
})
