import { test as base, expect } from '@playwright/test'

// Every page may only talk to the site under test. Google Fonts is the one
// third-party request the page makes; it gets an empty stylesheet so runs are
// offline and repeatable (the fonts themselves stay unverified). Anything else
// is blocked and fails the test. A test that needs a different outcome for
// Google Fonts uses page.route, which takes precedence over this context route.
export const test = base.extend<{ externalRequests: string[] }>({
  externalRequests: [
    async ({ context, baseURL }, use) => {
      const origin = new URL(baseURL!).origin
      const unexpected: string[] = []
      await context.route('**/*', (route) => {
        const url = new URL(route.request().url())
        if (url.origin === origin) return route.fallback()
        if (url.hostname === 'fonts.googleapis.com')
          return route.fulfill({ contentType: 'text/css', body: '' })
        unexpected.push(url.href)
        return route.abort('blockedbyclient')
      })
      await use(unexpected)
      expect(unexpected, 'requests to third-party hosts').toEqual([])
    },
    { auto: true }
  ]
})

export { expect }
