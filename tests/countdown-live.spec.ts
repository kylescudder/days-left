import { expect, test } from './support/fixtures'
import { attachScreenshot, settle } from './support/evidence'

const finishedMessage = 'You made it — maternity leave begins!'

test('ticks over the last day boundary while the page stays open', async ({
  page
}, testInfo) => {
  // 16:00 GMT on 20 January 2027 is exactly one day before leave starts.
  await page.clock.setFixedTime(new Date('2027-01-20T16:00:00Z'))
  await page.goto('/')

  const timer = page.getByRole('timer')
  await expect(timer.locator('#days')).toHaveText('1')
  await expect(timer.locator('#hours')).toHaveText('00')
  await expect(timer.locator('#minutes')).toHaveText('00')
  await expect(timer.locator('#seconds')).toHaveText('00')

  // The page's own once-a-second timer picks up the next second without a reload.
  await page.clock.setFixedTime(new Date('2027-01-20T16:00:01Z'))
  await expect(timer.locator('#days')).toHaveText('0')
  await expect(timer.locator('#hours')).toHaveText('23')
  await expect(timer.locator('#minutes')).toHaveText('59')
  await expect(timer.locator('#seconds')).toHaveText('59')
  await settle(page)
  await attachScreenshot(page, testInfo, 'day-rollover-1280x720')
})

test('reaches zero while the page stays open and announces it', async ({
  page
}, testInfo) => {
  await page.clock.setFixedTime(new Date('2027-01-21T15:59:58Z'))
  await page.goto('/')

  const card = page.locator('#countdown-card')
  const timer = page.getByRole('timer')
  const status = page.getByRole('status')
  await expect(timer.locator('#seconds')).toHaveText('02')
  await expect(timer.locator('#days')).toHaveText('0')
  await expect(card).not.toHaveAttribute('data-finished')
  await expect(status).toHaveText('')
  await expect(page.locator('#countdown-date')).toContainText(
    'until 4:00pm on Thursday, 21 January 2027'
  )

  await page.clock.setFixedTime(new Date('2027-01-21T16:00:00Z'))
  await expect(card).toHaveAttribute('data-finished', '')
  await expect(timer).toBeHidden()
  await expect(page.locator('#countdown-date')).toHaveText(finishedMessage)
  await expect(status).toHaveText(finishedMessage)
  await settle(page)
  await attachScreenshot(page, testInfo, 'reached-zero-1280x720')
})
