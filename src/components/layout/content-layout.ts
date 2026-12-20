/**
 * Classes for the `#content` column that wraps every signed-in page.
 *
 * Normal pages must NOT get a fixed height here. When a Radix Select or
 * DropdownMenu opens, react-remove-scroll sets `overflow: hidden` on <body>.
 * If `#content` were pinned to one screen height, everything below the first
 * screen would be clipped, the document would shrink to one screen and the
 * browser would reset the scroll position to the top — and keep it there
 * after the menu closes. So normal pages only get a minimum height.
 *
 * Pages that render `<Main fixed>` (chat-style pages that scroll inside the
 * main area) still need the column to be exactly one screen tall.
 *
 * Shared with the browser test in e2e/ so the test checks the real classes.
 */
export const contentLayoutClassName = [
  'ml-auto w-full max-w-full',
  'peer-data-[state=collapsed]:w-[calc(100%-var(--sidebar-width-icon)-1rem)]',
  'peer-data-[state=expanded]:w-[calc(100%-var(--sidebar-width))]',
  'sm:transition-[width] sm:duration-200 sm:ease-linear',
  'flex min-h-svh flex-col',
  'has-[main.fixed-main]:h-svh',
].join(' ')
