import { runGit } from '../../run/function.ts'

export async function listGitPath(
  root: string,
  option: readonly string[]
): Promise<string[]> {
  const output = await runGit({
    args: ['ls-files', '-z', ...option],
    folder: root,
  })
  return output.split('\0').filter((path) => path !== '')
}
