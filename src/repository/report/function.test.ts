import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { runGit } from '../../git/run/function.ts'
import { message } from '../../message.ts'
import { checkRepository } from '../check/function.ts'

import { reportRepository } from './function.ts'

async function makeFolder(): Promise<string> {
  return await mkdtemp(path.join(tmpdir(), 'gitignore-reason-'))
}

async function makeRepository(text: string): Promise<string> {
  const root = await makeFolder()
  await runGit({ args: ['init', '--quiet'], folder: root })
  await writeFile(path.join(root, '.gitignore'), text)
  return root
}

await test('a clean repository exits 0 and says so', async () => {
  const cwd = await makeRepository('# tsc: the build\n/dist/\n')
  const { exitCode, stdout } = await reportRepository({ args: [], cwd })
  assert.equal(exitCode, 0)
  assert.equal(
    stdout,
    [
      message.check.head(1),
      message.check.entry({
        file: '.gitignore',
        line: 2,
        note: '',
        pattern: '/dist/',
        state: 'declared',
      }),
      message.check.clean,
      '',
    ].join('\n')
  )
})

await test('a dead entry exits 1, as JSON too', async () => {
  const cwd = await makeRepository('/gone/\n')
  const { exitCode, stdout } = await reportRepository({
    args: ['--json'],
    cwd,
  })
  assert.equal(exitCode, 1)
  const check = await checkRepository(cwd)
  assert.equal(stdout, `${JSON.stringify(check, undefined, 2)}\n`)
})

await test('a folder outside any repository exits 2', async () => {
  const cwd = await makeFolder()
  const { exitCode, stderr, stdout } = await reportRepository({ args: [], cwd })
  assert.equal(exitCode, 2)
  assert.match(stderr, /not a git repository/v)
  assert.equal(stdout, '')
})

await test('a folder that does not exist exits 2', async () => {
  const cwd = await makeFolder()
  const { exitCode, stderr } = await reportRepository({ args: ['gone'], cwd })
  assert.equal(exitCode, 2)
  assert.match(stderr, /cannot change to/v)
})

await test('an unknown option or a second folder exits 2', async () => {
  const cwd = await makeFolder()
  const unknown = await reportRepository({ args: ['--fix'], cwd })
  assert.equal(unknown.exitCode, 2)
  const second = await reportRepository({ args: ['a', 'b'], cwd })
  assert.deepEqual(second, {
    exitCode: 2,
    stderr: message.error.broken(message.error.badArgs),
    stdout: '',
  })
})

await test('help needs no repository', async () => {
  const cwd = await makeFolder()
  const help = await reportRepository({ args: ['--help'], cwd })
  assert.deepEqual(help, { exitCode: 0, stderr: '', stdout: message.help() })
})
