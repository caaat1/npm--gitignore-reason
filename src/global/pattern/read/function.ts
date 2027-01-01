import path from 'node:path'

import { parseEntry } from '../../../entry/parse/function.ts'
import { listGitLine } from '../../../git/line/list/function.ts'
import { runGit } from '../../../git/run/function.ts'

const gitDefault = '~/.config/git/ignore'
const nothingMatched = 1
const noFolder = 128

export async function readGlobalPattern(root: string): Promise<string[]> {
  const configured = await runGit({
    args: [
      'config',
      '--type=path',
      '--default',
      gitDefault,
      '--get',
      'core.excludesFile',
    ],
    folder: root,
  })
  const file = path.resolve(root, configured.trim())
  const line = await listGitLine({
    folder: path.dirname(file),
    passing: [0, nothingMatched, noFolder],
    path: path.basename(file),
    scope: '--no-index',
  })
  return parseEntry(line.map(({ text }) => text)).map(({ pattern }) => pattern)
}
