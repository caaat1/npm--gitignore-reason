import type { RepositoryEntry } from '../entry/type.ts'

export type RepositoryCheck = Readonly<{
  entry: readonly RepositoryEntry[]
  isPassed: boolean
  root: string
  suggested: readonly string[]
}>
