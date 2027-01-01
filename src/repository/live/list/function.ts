import { listGitPath } from '../../../git/path/list/function.ts'
import { listGitVerdict } from '../../../git/verdict/list/function.ts'
import type { GitVerdict } from '../../../git/verdict/type.ts'

function listWithFolder(file: string): string[] {
  const part = file.split('/')
  return part
    .keys()
    .map((last) => part.slice(0, last + 1).join('/'))
    .toArray()
}

export async function listRepositoryLive(root: string): Promise<GitVerdict[]> {
  const [ignored, kept] = await Promise.all([
    listGitPath(root, [
      '--others',
      '--ignored',
      '--exclude-standard',
      '--directory',
    ]),
    listGitPath(root, ['--cached', '--others', '--exclude-standard']),
  ])
  const keptWithFolder = new Set(kept.flatMap((file) => listWithFolder(file)))
  const [ignoring, keeping] = await Promise.all([
    listGitVerdict(root, ignored),
    listGitVerdict(root, [...keptWithFolder]),
  ])
  return [
    ...ignoring,
    ...keeping.filter(({ pattern }) => pattern.startsWith('!')),
  ]
}
