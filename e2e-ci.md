# Pull request end-to-end check

Every pull request runs the permanent browser suite in the independent `E2E tests`
job in `.github/workflows/ci.yml`, twice: against `astro preview`, then against the
production Caddy image (`scripts/e2e-image.sh`). The image run also checks
`/healthz`, the revision header, immutable `/_astro/` caching and 404s, and always
removes its container and image. Failures fail the check; reports and logs are
retained for seven days on success and failure.

Both runs end with `tests/support/verify-results.ts`, which fails on any failed,
skipped or flaky test, or fewer tests than its `MINIMUM_TESTS`. Unit tests use
`scripts/verify-unit-results.ts` the same way, and `bun run test:markers` rejects
committed `.only`, `.skip`, `.todo`, `.fixme` or `.fail` markers. Raise the minimums when
adding tests.

Pages may only request the site under test. Google Fonts receives an empty
stylesheet and any other third-party request fails the test
(`tests/support/fixtures.ts`), so real font rendering is not verified. Every test
that runs the page script fixes the browser clock, so the suite keeps passing
after 29 January 2027; the no-JavaScript test checks only static markup.

Run locally with Bun 1.4.4:

```sh
HUSKY=0 bun install --frozen-lockfile
bun run test:markers
bun run test
bunx --no-install playwright install chromium
bun run test:e2e
bun run test:e2e:image   # needs Docker
```

`bun run test:e2e` picks a free port and stops its server when done. Add
`E2E_EVIDENCE=1` to keep a video of each test for PR evidence. This check does not
deploy or access production.
