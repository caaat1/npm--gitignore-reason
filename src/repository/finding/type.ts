import type { GitVerdict } from '../../git/verdict/type.ts'
import type { RepositoryEntryState } from '../entry/state/type.ts'

export type RepositoryFinding = Readonly<{
  covering: GitVerdict | undefined
  duplicateOf: number | undefined
  file: string
  isGlobal: boolean
  state: RepositoryEntryState
}>
