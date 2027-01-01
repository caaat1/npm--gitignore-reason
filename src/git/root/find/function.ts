import path from 'node:path'

import { runGit } from '../../run/function.ts'

export async function findGitRoot(folder: string): Promise<string> {
  const up = await runGit({ args: ['rev-parse', '--show-cdup'], folder })
  return path.resolve(folder, up.trim())
}
