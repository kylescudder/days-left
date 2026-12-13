import { expect, test } from './support/fixtures'
import { attachScreenshot } from './support/evidence'

test('an unknown address shows the page-not-found page with a way back to the countdown', async ({
  page
}, testInfo) => {
  // The home page runs the countdown script, so fix the clock as the other tests do.
  await page.clock.setFixedTime(new Date('2026-09-15T12:00:00Z'))
  const response = await page.goto('/e2e-missing-page')

  expect(response?.status()).toBe(404)
  await expect(page).toHaveTitle('Page not found')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Page not found' })
  ).toBeVisible()
  await attachScreenshot(page, testInfo, 'page-not-found-1280x720')

  await page.getByRole('link', { name: 'Back to the countdown' }).click()

  await expect(page).toHaveURL('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Nearly there, my love.' })
  ).toBeVisible()
  await expect(page.locator('#days')).toHaveText('136')
})
