import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const webDir = path.resolve(scriptDir, '..')
const backendDir = path.resolve(webDir, '../backend')
const rootDir = path.resolve(webDir, '../..')
const node = process.execPath
const backendUrl = 'http://127.0.0.1:3101'
const webUrl = 'http://127.0.0.1:4173'
const ANSI_SGR = new RegExp(String.fromCharCode(27) + '\\[[0-9;]*m', 'g')

function start(command, args, cwd, extraEnv = {}, onLine) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
  })

  const prefix = path.basename(cwd) + ':'
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8')
    let pending = ''
    stream.on('data', (chunk) => {
      pending += chunk
      const lines = pending.split(/\r?\n/)
      pending = lines.pop() ?? ''

      for (const line of lines) {
        if (!line) continue
        process.stdout.write(prefix + ' ' + line + '\n')
        onLine?.(line)
      }
    })
    stream.on('end', () => {
      if (!pending) return
      process.stdout.write(prefix + ' ' + pending + '\n')
      onLine?.(pending)
    })
  }

  return child
}

function stopTree(child) {
  if (!child.pid || child.exitCode !== null) return
  try {
    child.kill('SIGKILL')
  } catch {
    // The process already exited between the check and kill.
  }
  child.stdout?.destroy()
  child.stderr?.destroy()
}

async function waitFor(url, child, label) {
  const deadline = Date.now() + 120_000

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`${label} exited before becoming ready (${child.exitCode})`)
    }

    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Server is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, 250))
  }

  throw new Error(`${label} did not become ready at ${url}`)
}

async function waitForExit(child) {
  if (child.exitCode !== null) return child.exitCode ?? 1
  return new Promise((resolve) => {
    child.once('exit', (code) => resolve(code ?? 1))
  })
}

async function run() {
  const tsNode = path.join(rootDir, 'node_modules/ts-node/dist/bin.js')
  const vite = path.join(rootDir, 'node_modules/vite/bin/vite.js')

  const backend = start(
    node,
    [
      tsNode,
      '--project',
      'tsconfig.json',
      '-r',
      'tsconfig-paths/register',
      'scripts/start-web-e2e.ts',
    ],
    backendDir,
    { TS_NODE_PROJECT: 'tsconfig.json' },
  )
  const frontend = start(
    node,
    [
      vite,
      '--host',
      '127.0.0.1',
      '--port',
      '4173',
      '--strictPort',
    ],
    webDir,
    { VITE_API_URL: backendUrl + '/api/v1' },
  )

  let playwright
  let resolveSummary
  const summary = new Promise((resolve) => {
    resolveSummary = resolve
  })

  try {
    await Promise.all([
      waitFor(backendUrl + '/api/v1/health', backend, 'backend'),
      waitFor(webUrl, frontend, 'web'),
    ])

    const playwrightCli = require.resolve('@playwright/test/cli')
    playwright = start(
      node,
      [playwrightCli, 'test', ...process.argv.slice(2)],
      webDir,
      {},
      (line) => {
        const plain = line.replace(ANSI_SGR, '').trim()
        if (/\b\d+ (passed|failed|skipped|flaky|interrupted|did not run)\b/.test(plain)) {
          const failed = /\b(failed|interrupted|did not run)\b/.test(plain)
          // Playwright on Windows can leave a worker handle open after it has
          // printed the final summary. Once the summary is complete, the
          // result is final; cleanup below terminates the process tree.
          setTimeout(() => resolveSummary(failed ? 1 : 0), 1500)
        }
      },
    )
    return await Promise.race([waitForExit(playwright), summary])
  } finally {
    for (const child of [playwright, frontend, backend]) {
      if (child) stopTree(child)
    }
  }
}

run()
  .then((code) => {
    process.exitCode = code
  })
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
