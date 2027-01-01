import { listGitPath } from '../../../git/path/list/function.ts'
import { listGitVerdict } from '../../../git/verdict/list/function.ts'
import type { GitVerdict } from '../../../git/verdict/type.ts'
import type { RepositoryEntry } from '../../entry/type.ts'

type Subject = Pick<RepositoryEntry, 'file' | 'pattern' | 'state'>

const globCharacter = /[*?\[\\]/gv

function anchorPattern(file: string, pattern: string): string {
  const folder = file.slice(0, -'.gitignore'.length)
  if (folder === '') {
    return pattern
  }
  const base = `/${folder.replaceAll(globCharacter, String.raw`\$&`)}`
  if (pattern.startsWith('/')) {
    return `${base}${pattern.slice(1)}`
  }
  if (pattern.slice(0, -1).includes('/')) {
    return `${base}${pattern}`
  }
  return `${base}**/${pattern}`
}

export async function findRepositoryCovering(
  root: string,
  { file, pattern, state }: Subject
): Promise<GitVerdict | undefined> {
  if (state === 'live' || pattern.startsWith('!')) {
    return undefined
  }
  const matched = await listGitPath(root, [
    '--others',
    '--ignored',
    '--directory',
    `--exclude=${anchorPattern(file, pattern)}`,
  ])
  const verdict = await listGitVerdict(root, matched.slice(0, 1))
  return verdict.at(0)
}
