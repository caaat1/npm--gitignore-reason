import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseEntry } from './function.ts'

await test('a reason line declares its whole block, a blank line ends it', () => {
  const text = [
    '# npm: installed packages',
    'node_modules/',
    'package-lock.json',
    '',
    '/dist/',
    '# not a reason',
    '.eslintcache',
  ]
  assert.deepEqual(parseEntry(text), [
    { isDeclared: true, line: 2, pattern: 'node_modules/' },
    { isDeclared: true, line: 3, pattern: 'package-lock.json' },
    { isDeclared: false, line: 5, pattern: '/dist/' },
    { isDeclared: false, line: 7, pattern: '.eslintcache' },
  ])
})

await test('Windows line ends and trailing spaces are no part of a pattern', () => {
  assert.deepEqual(parseEntry(['/dist/  \r', '/out/\r']), [
    { isDeclared: false, line: 1, pattern: '/dist/' },
    { isDeclared: false, line: 2, pattern: '/out/' },
  ])
})

await test('an escaped hash starts a pattern, not a comment', () => {
  const pattern = String.raw`\#draft#`
  assert.deepEqual(parseEntry([pattern]), [
    { isDeclared: false, line: 1, pattern },
  ])
})
