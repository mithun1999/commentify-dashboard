import { describe, expect, it, vi } from 'vitest'
import { handleCopilotShortcut } from './copilot-shortcut'

function event(init: { key?: string; metaKey?: boolean; ctrlKey?: boolean }) {
  return {
    key: init.key as string,
    metaKey: init.metaKey ?? false,
    ctrlKey: init.ctrlKey ?? false,
    preventDefault: vi.fn(),
  }
}

describe('handleCopilotShortcut', () => {
  it('ignores keydown events with no key (autofill, password managers)', () => {
    const open = vi.fn()
    const e = event({})
    expect(() => handleCopilotShortcut(e, open)).not.toThrow()
    expect(() =>
      handleCopilotShortcut(event({ metaKey: true }), open)
    ).not.toThrow()
    expect(open).not.toHaveBeenCalled()
    expect(e.preventDefault).not.toHaveBeenCalled()
  })

  it('opens Copilot on Cmd+I and Ctrl+I, any case', () => {
    for (const e of [
      event({ key: 'I', metaKey: true }),
      event({ key: 'i', ctrlKey: true }),
    ]) {
      const open = vi.fn()
      handleCopilotShortcut(e, open)
      expect(open).toHaveBeenCalledOnce()
      expect(e.preventDefault).toHaveBeenCalledOnce()
    }
  })

  it('ignores I without a modifier and other keys with one', () => {
    const open = vi.fn()
    handleCopilotShortcut(event({ key: 'i' }), open)
    handleCopilotShortcut(event({ key: 'k', metaKey: true }), open)
    expect(open).not.toHaveBeenCalled()
  })
})
