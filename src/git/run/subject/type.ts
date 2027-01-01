export type GitRunSubject = Readonly<{
  args: readonly string[]
  folder: string
  input?: string
  passing?: readonly number[]
}>
