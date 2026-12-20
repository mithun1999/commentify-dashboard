import { expect, test, type Page } from '@playwright/test'

/*
 * Opening a Radix Select or DropdownMenu locks page scroll by putting
 * `overflow: hidden` on <body>. That must freeze the page where it is, not
 * send it back to the top. It used to jump to the top because `#content` was
 * pinned to one screen height (see src/components/layout/content-layout.ts).
 */

const HARNESS = '/e2e/layout-harness/index.html'

const scrollY = (page: Page) => page.evaluate(() => window.scrollY)

async function scrollDown(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y)
  await expect.poll(() => scrollY(page)).toBeGreaterThanOrEqual(500)
  return scrollY(page)
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test.describe('page scroll position when a menu opens', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(HARNESS + '?page=list')
    await expect(page.getByTestId('rows-per-page')).toBeVisible()
  })

  test('"Rows per page" Select keeps the scroll position', async ({ page }) => {
    const trigger = page.getByTestId('rows-per-page')
    await trigger.scrollIntoViewIfNeeded()
    const before = await scrollDown(page, await scrollY(page))

    await trigger.click()
    await expect(page.getByRole('listbox')).toBeVisible()
    await expect(page.locator('body')).toHaveAttribute('data-scroll-locked', /.+/)
    expect(await scrollY(page)).toBe(before)

    await page.keyboard.press('Escape')
    await expect(page.getByRole('listbox')).toBeHidden()
    await expect(page.locator('body')).not.toHaveAttribute('data-scroll-locked')
    expect(await scrollY(page)).toBe(before)
    await expect(trigger).toBeInViewport()

    // Picking a value closes the menu the other way; check that too.
    await trigger.click()
    await page.getByRole('option', { name: '20' }).click()
    await expect(trigger).toHaveText('20')
    expect(await scrollY(page)).toBe(before)
  })

  test('row DropdownMenu keeps the scroll position', async ({ page }) => {
    const before = await scrollDown(page, 1200)
    const trigger = page.getByTestId('row-menu-25')
    await expect(trigger).toBeInViewport()

    await trigger.click()
    await expect(page.getByRole('menu')).toBeVisible()
    expect(await scrollY(page)).toBe(before)

    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()
    expect(await scrollY(page)).toBe(before)
    await expect(trigger).toBeInViewport()
  })

  test('normal pages grow with their content, no sideways scroll', async ({
    page,
  }) => {
    const { content, viewport } = await page.evaluate(() => ({
      content: document.getElementById('content')!.getBoundingClientRect()
        .height,
      viewport: window.innerHeight,
    }))
    expect(content).toBeGreaterThan(viewport)
    await expectNoHorizontalScroll(page)
  })
})

test.describe('fixed-main pages (chat-style)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(HARNESS + '?page=fixed')
    await expect(page.getByTestId('fixed-scroller')).toBeVisible()
  })

  test('fill exactly one screen and scroll inside the main area', async ({
    page,
  }) => {
    const m = await page.evaluate(() => ({
      content: document.getElementById('content')!.getBoundingClientRect()
        .height,
      viewport: window.innerHeight,
      docScroll:
        document.documentElement.scrollHeight -
        document.documentElement.clientHeight,
    }))
    expect(Math.round(m.content)).toBe(m.viewport)
    expect(m.docScroll).toBeLessThanOrEqual(0)

    const scroller = page.getByTestId('fixed-scroller')
    await scroller.evaluate((el) => (el.scrollTop = 600))
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(600)
    await expectNoHorizontalScroll(page)
  })

  test('opening a menu leaves the layout and inner scroll alone', async ({
    page,
  }) => {
    const scroller = page.getByTestId('fixed-scroller')
    await scroller.evaluate((el) => (el.scrollTop = 600))

    await page.getByTestId('row-menu-0').click()
    await expect(page.getByRole('menu')).toBeVisible()
    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(600)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toBeHidden()

    expect(await scroller.evaluate((el) => el.scrollTop)).toBe(600)
    expect(await scrollY(page)).toBe(0)
    await expect(page.getByTestId('row-menu-0')).toBeInViewport()
  })
})
