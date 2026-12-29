import { expect, test } from './support/fixtures'
import { attachScreenshot } from './support/evidence'

test('keeps counting when Google Fonts cannot be reached', async ({
  page
}, testInfo) => {
  let fontRequests = 0
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => {
    fontRequests++
    return route.abort('connectionrefused')
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.setFixedTime(new Date('2026-09-15T12:00:00Z'))
  await page.goto('/')

  const timer = page.getByRole('timer')
  await expect(timer.locator('#days')).toHaveText('128')
  await expect(timer.locator('#hours')).toHaveText('03')
  await page.clock.setFixedTime(new Date('2026-09-15T12:00:01Z'))
  await expect(timer.locator('#seconds')).toHaveText('59')
  expect(fontRequests, 'the page asked for its web fonts').toBeGreaterThan(0)

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await attachScreenshot(page, testInfo, 'fonts-unavailable-390x844')
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('still shows when leave starts', async ({ page }, testInfo) => {
    await page.goto('/')

    const card = page.locator('#countdown-card')
    await expect(card).toHaveAccessibleName(
      'Countdown to 4:00pm on Thursday, 21 January 2027'
    )
    await expect(page.locator('#countdown-date')).toContainText(
      'until 4:00pm on Thursday, 21 January 2027'
    )
    // The numbers need the script; they stay as placeholders rather than wrong values.
    await expect(page.locator('#days')).toHaveText('---')
    await expect(page.locator('#seconds')).toHaveText('--')
    await expect(card).not.toHaveAttribute('data-finished')
    await expect(
      page.getByAltText('Two parent otters floating with their baby')
    ).toBeVisible()
    await attachScreenshot(page, testInfo, 'no-javascript-1280x720')
  })
})
