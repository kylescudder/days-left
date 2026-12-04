// Fails when the last Playwright run had failed, skipped or flaky tests, or
// fewer tests than expected, so coverage cannot quietly disappear.
import { readFileSync } from 'node:fs'

// Raise this when adding tests.
const MINIMUM_TESTS = 13

const file = process.env.E2E_RESULTS_FILE || 'test-results/report.json'

type Stats = {
  expected: number
  unexpected: number
  skipped: number
  flaky: number
}

let stats: Stats
try {
  stats = JSON.parse(readFileSync(file, 'utf8')).stats
} catch (error) {
  console.error(`E2E results check: cannot read ${file}: ${error}`)
  process.exit(1)
}

const problems: string[] = []
if (stats.unexpected > 0) problems.push(`${stats.unexpected} failed`)
if (stats.skipped > 0) problems.push(`${stats.skipped} skipped`)
if (stats.flaky > 0) problems.push(`${stats.flaky} flaky`)
if (stats.expected < MINIMUM_TESTS)
  problems.push(`${stats.expected} passed, expected at least ${MINIMUM_TESTS}`)

if (problems.length) {
  console.error(`E2E results check failed: ${problems.join(', ')}.`)
  process.exit(1)
}
console.log(
  `E2E results check passed: ${stats.expected} passed, 0 failed, 0 skipped, 0 flaky.`
)
