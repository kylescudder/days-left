// Rejects committed focused, skipped or placeholder tests in every test suite.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const roots = ['src', 'tests', 'deploy']
const testFile = /(\.spec\.ts|\.test\.m?[jt]s|^test_.*\.py)$/
// Playwright/bun/node:test modifiers (test.fail passes only while broken), plus
// node:test's { skip } and { todo } options.
const jsMarker =
  /\.(only|skip|todo|fixme|fail|skipIf|todoIf)\b|[{,]\s*(only|skip|todo)\s*:/
const pyMarker =
  /\bunittest\.(skip|skipIf|skipUnless|expectedFailure)\b|^\s*@(skip|skipIf|skipUnless|expectedFailure)\b|\bpytest\.mark\.(skip|skipif|xfail)\b|\bself\.skipTest\(/

function* files(directory: string): Generator<string> {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name)
    if (statSync(path).isDirectory()) yield* files(path)
    else if (testFile.test(name)) yield path
  }
}

const found: string[] = []
let checked = 0
for (const root of roots)
  for (const path of files(root)) {
    checked++
    const marker = path.endsWith('.py') ? pyMarker : jsMarker
    readFileSync(path, 'utf8')
      .split('\n')
      .forEach((line, index) => {
        if (marker.test(line))
          found.push(`${path}:${index + 1}: ${line.trim()}`)
      })
  }

if (checked === 0) {
  console.error('Test marker check found no test files.')
  process.exit(1)
}
if (found.length) {
  console.error('Focused, skipped or placeholder tests are not allowed:')
  for (const line of found) console.error(`  ${line}`)
  process.exit(1)
}
console.log(`Test marker check passed: ${checked} test files.`)
