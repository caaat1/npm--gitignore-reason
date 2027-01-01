import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

import { runGit } from '../../git/run/function.ts'

import { checkRepository } from './function.ts'

const npmReason = '# npm: installed packages\nnode_modules/\n'

async function makeRepository(
  file: Readonly<Record<string, string>>,
  globalText = ''
): Promise<string> {
  const base = await mkdtemp(path.join(tmpdir(), 'gitignore-reason-'))
  const root = path.join(base, 'repository')
  const globalFile = path.join(base, 'ignore')
  await mkdir(root)
  await writeFile(globalFile, globalText)
  await runGit({ args: ['init', '--quiet'], folder: root })
  await runGit({
    args: ['config', 'core.excludesFile', globalFile],
    folder: root,
  })
  await Promise.all(
    Object.entries(file).map(async ([name, text]) => {
      await mkdir(path.dirname(path.join(root, name)), { recursive: true })
      await writeFile(path.join(root, name), text)
    })
  )
  return root
}

async function readState(
  root: string
): Promise<Readonly<Record<string, string>>> {
  const { entry } = await checkRepository(root)
  return Object.fromEntries(
    entry.map(({ file, pattern, state }) => [`${file} ${pattern}`, state])
  )
}

await test('an entry is live, declared or dead', async () => {
  const root = await makeRepository({
    '.gitignore': `${npmReason}\n# tsc: the build\n/dist/\n\n/coverage/\n*.bak\n`,
    'node_modules/a/index.js': '',
    'note.bak': '',
  })
  assert.deepEqual(await readState(root), {
    '.gitignore *.bak': 'live',
    '.gitignore /coverage/': 'dead',
    '.gitignore /dist/': 'declared',
    '.gitignore node_modules/': 'live',
  })
  const { isPassed } = await checkRepository(root)
  assert.equal(isPassed, false)
})

await test('a fresh clone passes when every entry names its producer', async () => {
  const root = await makeRepository({ '.gitignore': npmReason })
  const { isPassed } = await checkRepository(root)
  assert.equal(isPassed, true)
})

await test('a negation is live when it keeps a path, committed or not', async () => {
  const root = await makeRepository({
    '.gitignore': '/log/*\n!/log/keep.txt\n!/log/new.txt\n!/log/gone.txt\n',
    'log/a.txt': '',
    'log/keep.txt': '',
    'log/new.txt': '',
  })
  await runGit({ args: ['add', 'log/keep.txt'], folder: root })
  assert.deepEqual(await readState(root), {
    '.gitignore !/log/gone.txt': 'dead',
    '.gitignore !/log/keep.txt': 'live',
    '.gitignore !/log/new.txt': 'live',
    '.gitignore /log/*': 'live',
  })
})

await test('a negation is live when it keeps a folder', async () => {
  const root = await makeRepository({
    '.gitignore': '/*\n!/src/\n!.gitignore\n',
    'other/a.ts': '',
    'src/deep/a.ts': '',
  })
  assert.deepEqual(await readState(root), {
    '.gitignore !.gitignore': 'live',
    '.gitignore !/src/': 'live',
    '.gitignore /*': 'live',
  })
})

await test('a negation under an ignored folder keeps nothing', async () => {
  const root = await makeRepository({
    '.gitignore': '/log/\n!/log/keep.txt\n',
    'log/keep.txt': '',
  })
  assert.deepEqual(await readState(root), {
    '.gitignore !/log/keep.txt': 'dead',
    '.gitignore /log/': 'live',
  })
})

await test('nested files are checked, those in ignored folders are not', async () => {
  const root = await makeRepository({
    '.gitignore': npmReason,
    'node_modules/a/.gitignore': '/gone/\n',
    'pkg/.gitignore': '/dist/\n/gone/\n',
    'pkg/dist/a.js': '',
  })
  assert.deepEqual(await readState(root), {
    '.gitignore node_modules/': 'live',
    'pkg/.gitignore /dist/': 'live',
    'pkg/.gitignore /gone/': 'dead',
  })
})

await test('an entry whose paths another one decides names that one', async () => {
  const root = await makeRepository({
    '.gitignore': 'dist/\n/dist/\n',
    'dist/a.js': '',
  })
  const { entry } = await checkRepository(root)
  assert.deepEqual(
    entry.map(({ covering, state }) => [state, covering?.line]),
    [
      ['dead', 2],
      ['live', undefined],
    ]
  )
})

await test('a nested entry is covered only by what decides its own paths', async () => {
  const root = await makeRepository({
    '.gitignore': 'other.log\n',
    'pkg/.gitignore': '*.log\n/deep/*.log\nsub/*.log\n',
    'pkg/deep/.gitignore': 'a.log\n',
    'pkg/deep/a.log': '',
    'sub/b.log': '',
  })
  const { entry } = await checkRepository(root)
  assert.deepEqual(
    entry.map(({ covering, pattern }) => [pattern, covering?.file]),
    [
      ['other.log', undefined],
      ['*.log', 'pkg/deep/.gitignore'],
      ['/deep/*.log', 'pkg/deep/.gitignore'],
      ['sub/*.log', undefined],
      ['a.log', undefined],
    ]
  )
})

await test('an entry given twice fails, one the global file holds is noted', async () => {
  const root = await makeRepository(
    {
      '.gitignore': `${npmReason}node_modules/\n\n# scratch: temporary\n-*\n`,
      'node_modules/a.js': '',
    },
    '-*\n'
  )
  const { entry, isPassed } = await checkRepository(root)
  assert.deepEqual(
    entry.map(({ duplicateOf, isGlobal }) => [duplicateOf, isGlobal]),
    [
      [undefined, false],
      [2, false],
      [undefined, true],
    ]
  )
  assert.equal(isPassed, false)
})

await test('a byte order mark is no part of the first line', async () => {
  const mark = String.fromCodePoint(0xfe_ff)
  const root = await makeRepository({ '.gitignore': `${mark}${npmReason}` })
  assert.deepEqual(await readState(root), {
    '.gitignore node_modules/': 'declared',
  })
})

await test('a folder inside the repository checks the whole of it', async () => {
  const root = await makeRepository({
    '.gitignore': '/gone/\n',
    'src/a.ts': '',
  })
  assert.deepEqual(await readState(path.join(root, 'src')), {
    '.gitignore /gone/': 'dead',
  })
})

await test('untracked paths that look generated are suggested', async () => {
  const root = await makeRepository({
    'coverage/lcov.info': '',
    'debug.log': '',
    'dist/index.js': '',
    'src/a.ts': '',
  })
  const { entry, isPassed, suggested } = await checkRepository(root)
  assert.deepEqual(entry, [])
  assert.equal(isPassed, true)
  assert.deepEqual(
    new Set(suggested),
    new Set(['coverage/', 'debug.log', 'dist/'])
  )
})
