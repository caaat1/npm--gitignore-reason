import { listGitPath } from '../../../git/path/list/function.ts'

const generatedPattern = [
  /(?:^|\/)(?:\.cache|\.next|\.turbo|build|coverage|dist|out)\/$/v,
  /(?:^|\/)\.eslintcache$/v,
  /\.log$/v,
  /\.tsbuildinfo$/v,
]

export async function listRepositorySuggested(root: string): Promise<string[]> {
  const untracked = await listGitPath(root, [
    '--others',
    '--exclude-standard',
    '--directory',
  ])
  return untracked.filter((path) =>
    generatedPattern.some((pattern) => pattern.test(path))
  )
}
