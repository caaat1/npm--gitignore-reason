import { runGit } from '../../run/function.ts'
import type { GitVerdict } from '../type.ts'

const fieldCount = 4
const nothingMatched = 1

function readVerdict(field: readonly string[]): GitVerdict[] {
  const [file = '', line = '', pattern = ''] = field
  if (file === '') {
    return []
  }
  return [{ file, line: Number(line), pattern }]
}

export async function listGitVerdict(
  root: string,
  path: readonly string[]
): Promise<GitVerdict[]> {
  if (path.length === 0) {
    return []
  }
  const output = await runGit({
    args: [
      'check-ignore',
      '--no-index',
      '--verbose',
      '--non-matching',
      '-z',
      '--stdin',
    ],
    folder: root,
    input: path.join('\0'),
    passing: [0, nothingMatched],
  })
  const byVerdict = Map.groupBy(output.split('\0').entries(), ([index]) =>
    Math.floor(index / fieldCount)
  )
  return byVerdict
    .values()
    .flatMap((group) => readVerdict(group.map(([, field]) => field)))
    .toArray()
}
