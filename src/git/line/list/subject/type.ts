export type GitLineListSubject = Readonly<{
  folder: string
  passing?: readonly number[]
  path: string
  scope: '--no-index' | '--untracked'
}>
