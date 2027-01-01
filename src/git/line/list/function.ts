import { runGit } from '../../run/function.ts'
import type { GitLine } from '../type.ts'

import type { GitLineListSubject } from './subject/type.ts'

const fieldCount = 3
const nothingMatched = 1

function readLine(line: string): GitLine[] {
  const [file, , text] = line.split('\0', fieldCount)
  if (file === undefined || text === undefined) {
    return []
  }
  return [{ file, text }]
}

export async function listGitLine({
  folder,
  passing = [0, nothingMatched],
  path,
  scope,
}: GitLineListSubject): Promise<GitLine[]> {
  const output = await runGit({
    args: [
      'grep',
      scope,
      '--no-color',
      '--no-column',
      '--text',
      '--line-number',
      '--null',
      '-e',
      '',
      '--',
      path,
    ],
    folder,
    passing,
  })
  return output.split('\n').flatMap((line) => readLine(line))
}
