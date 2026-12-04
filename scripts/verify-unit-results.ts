// Fails when the last unit run had failed or skipped tests, or fewer tests than
// expected, so a renamed, deleted or undiscovered test file cannot go unnoticed.
import { readFileSync } from 'node:fs'

// Raise this when adding tests.
const MINIMUM_TESTS = 7

const file = 'artifacts/unit/junit.xml'

let summary: string
try {
  summary = readFileSync(file, 'utf8').match(/<testsuites\b[^>]*>/)?.[0] ?? ''
} catch (error) {
  console.error(`Unit results check: cannot read ${file}: ${error}`)
  process.exit(1)
}

const count = (name: string) => {
  const value = summary.match(new RegExp(`\\b${name}="(\\d+)"`))?.[1]
  if (value === undefined) {
    console.error(`Unit results check: ${file} has no ${name} count.`)
    process.exit(1)
  }
  return Number(value)
}

const tests = count('tests')
const failures = count('failures')
const skipped = count('skipped')

const problems: string[] = []
if (failures > 0) problems.push(`${failures} failed`)
if (skipped > 0) problems.push(`${skipped} skipped`)
if (tests < MINIMUM_TESTS)
  problems.push(`${tests} ran, expected at least ${MINIMUM_TESTS}`)

if (problems.length) {
  console.error(`Unit results check failed: ${problems.join(', ')}.`)
  process.exit(1)
}
console.log(`Unit results check passed: ${tests} passed, 0 failed, 0 skipped.`)
