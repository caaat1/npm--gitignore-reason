import { parseEntry } from '../../entry/parse/function.ts'
import type { Entry } from '../../entry/type.ts'
import { listGitLine } from '../../git/line/list/function.ts'
import type { GitLine } from '../../git/line/type.ts'
import { findGitRoot } from '../../git/root/find/function.ts'
import type { GitVerdict } from '../../git/verdict/type.ts'
import { readGlobalPattern } from '../../global/pattern/read/function.ts'
import { findRepositoryCovering } from '../covering/find/function.ts'
import type { RepositoryEntryState } from '../entry/state/type.ts'
import type { RepositoryEntry } from '../entry/type.ts'
import { listRepositoryLive } from '../live/list/function.ts'
import { listRepositorySuggested } from '../suggested/list/function.ts'

import type { RepositoryCheck } from './type.ts'

type Ground = Readonly<{
  globalPattern: readonly string[]
  live: readonly GitVerdict[]
  root: string
}>

function findState(
  { isDeclared, line }: Entry,
  live: readonly GitVerdict[]
): RepositoryEntryState {
  if (live.some((verdict) => verdict.line === line)) {
    return 'live'
  }
  if (isDeclared) {
    return 'declared'
  }
  return 'dead'
}

async function checkFile(
  { globalPattern, live, root }: Ground,
  [file, lineList]: readonly [string, readonly GitLine[]]
): Promise<RepositoryEntry[]> {
  const entryList = parseEntry(lineList.map(({ text }) => text))
  const liveHere = live.filter((verdict) => verdict.file === file)
  return await Promise.all(
    entryList.map(async (entry) => {
      const { line, pattern } = entry
      const state = findState(entry, liveHere)
      const earlier = entryList.find(
        (other) => other.pattern === pattern && other.line < line
      )
      return {
        ...entry,
        covering: await findRepositoryCovering(root, { file, pattern, state }),
        duplicateOf: earlier?.line,
        file,
        isGlobal: globalPattern.includes(pattern),
        state,
      }
    })
  )
}

export async function checkRepository(
  folder: string
): Promise<RepositoryCheck> {
  const root = await findGitRoot(folder)
  const [line, globalPattern, live, suggested] = await Promise.all([
    listGitLine({
      folder: root,
      path: ':(glob)**/.gitignore',
      scope: '--untracked',
    }),
    readGlobalPattern(root),
    listRepositoryLive(root),
    listRepositorySuggested(root),
  ])
  const byFile = Map.groupBy(line, ({ file }) => file)
  const checked = await Promise.all(
    [...byFile].map(
      async (item) => await checkFile({ globalPattern, live, root }, item)
    )
  )
  const entry = checked.flat()
  return {
    entry,
    isPassed: entry.every(
      ({ duplicateOf, state }) => state !== 'dead' && duplicateOf === undefined
    ),
    root,
    suggested,
  }
}
