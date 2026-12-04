import { expect, test } from './support/fixtures'
import { attachScreenshot } from './support/evidence'

// The countdown is to 4pm UK time, so every visitor sees the same numbers
// whatever their device's time zone. Offsets are for 15 September 2026.
const zones = [
  { timezoneId: 'Europe/London', offsetMinutes: -60 },
  { timezoneId: 'America/Los_Angeles', offsetMinutes: 420 },
  { timezoneId: 'Pacific/Kiritimati', offsetMinutes: -840 }
]

for (const { timezoneId, offsetMinutes } of zones) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId })

    test(`shows the UK countdown to a visitor in ${timezoneId}`, async ({
      page
    }, testInfo) => {
      await page.clock.setFixedTime(new Date('2026-09-15T12:00:00Z'))
      await page.goto('/')

      // Prove the browser really is in this zone, so the check is not vacuous.
      expect(await page.evaluate(() => new Date().getTimezoneOffset())).toBe(
        offsetMinutes
      )

      const timer = page.getByRole('timer')
      await expect(timer.locator('#days')).toHaveText('136')
      await expect(timer.locator('#hours')).toHaveText('03')
      await expect(timer.locator('#minutes')).toHaveText('00')
      await expect(timer.locator('#seconds')).toHaveText('00')
      await attachScreenshot(
        page,
        testInfo,
        `${timezoneId.replace('/', '-').toLowerCase()}-1280x720`
      )
    })
  })
}
