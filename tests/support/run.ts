// Runs the browser suite on a free port, then checks the results so a skipped,
// flaky or missing test fails the run. Extra arguments go to Playwright, but
// filtered runs fail the minimum-count check: use `bunx playwright test` for those.
import { spawnSync } from 'node:child_process'
import { createServer } from 'node:net'

async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() =>
        typeof address === 'object' && address
          ? resolve(address.port)
          : reject(new Error('Could not allocate a port'))
      )
    })
  })
}

const env = { ...process.env }
if (!env.PLAYWRIGHT_BASE_URL) env.E2E_PORT = String(await freePort())

const run = (command: string, args: string[]) =>
  spawnSync(command, args, { env, stdio: 'inherit' }).status ?? 1

const testExit = run('bunx', [
  '--no-install',
  'playwright',
  'test',
  ...process.argv.slice(2)
])
const verifyExit = run('bun', ['tests/support/verify-results.ts'])

process.exit(testExit || verifyExit)
