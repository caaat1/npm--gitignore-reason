import { packageName } from './package/name/const.ts'

function place({
  file,
  line,
}: Readonly<{ file: string; line: number }>): string {
  return `${file}:${String(line)}`
}

function countEntry(count: number): string {
  if (count === 1) {
    return '1 entry'
  }
  return `${String(count)} entries`
}

export const message = {
  check: {
    clean: 'every entry has its reason',
    covered: (by: Readonly<{ file: string; line: number }>): string =>
      `its paths are decided by ${place(by)}`,
    duplicate: (line: number): string =>
      `given twice, first at line ${String(line)}`,
    entry: ({
      file,
      line,
      note,
      pattern,
      state,
    }: Readonly<{
      file: string
      line: number
      note: string
      pattern: string
      state: string
    }>): string => `  ${state}  ${place({ file, line })}  ${pattern}${note}`,
    failed: 'dead or doubled entries found',
    global: 'also in the global excludes file',
    head: (count: number): string => `${packageName}: ${countEntry(count)}`,
    note: (note: readonly string[]): string => `  (${note.join('; ')})`,
    suggested: (path: string): string =>
      `  suggest   ${path}  (untracked, looks generated)`,
  },
  error: {
    badArgs: 'give one folder at most and only known options (see --help)',
    broken: (reason: string): string => `${packageName}: ${reason}\n`,
    noGit: 'git could not be started; is it installed?',
    noOutput: 'git’s answer could not be read',
    unexpected: 'an unexpected failure, please report it',
  },
  help: (): string => `Usage: ${packageName} [folder] [--json]

Checks that every .gitignore entry of a git repository has a reason:
  live      it decides that some path is ignored or kept
  declared  a line above it in its block names its producer,
            "# <producer>: <why>"
  dead      neither

Options:
  --help  show this text
  --json  print the findings as JSON

Exit codes:
  0  every entry is live or declared, and none is given twice
  1  an entry is dead or given twice
  2  the check could not run
`,
} as const
