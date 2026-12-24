type ShortcutEvent = Pick<
  KeyboardEvent,
  'key' | 'metaKey' | 'ctrlKey' | 'preventDefault'
>

/**
 * Window keydown handler for the Copilot shortcut (Cmd/Ctrl+I).
 *
 * `key` is typed as a string, but Chrome autofill and password managers send
 * synthetic keydown events with `key` undefined, so it is checked before use.
 */
export function handleCopilotShortcut(
  e: ShortcutEvent,
  openCopilot: () => void
) {
  if (
    typeof e.key === 'string' &&
    e.key.toLowerCase() === 'i' &&
    (e.metaKey || e.ctrlKey)
  ) {
    e.preventDefault()
    openCopilot()
  }
}
