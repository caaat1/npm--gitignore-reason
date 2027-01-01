import { message } from '../../../message.ts'
import type { RepositoryEntry } from '../../entry/type.ts'
import type { RepositoryCheck } from '../type.ts'

const { check: text } = message
const { length: stateWidth } = 'declared'

function describeDuplicate({ duplicateOf }: RepositoryEntry): string {
  if (duplicateOf === undefined) {
    return ''
  }
  return text.duplicate(duplicateOf)
}

function describeCovering({ covering }: RepositoryEntry): string {
  if (covering === undefined) {
    return ''
  }
  return text.covered(covering)
}

function describeGlobal({ isGlobal }: RepositoryEntry): string {
  if (isGlobal) {
    return text.global
  }
  return ''
}

function describeNote(entry: RepositoryEntry): string {
  const note = [
    describeDuplicate(entry),
    describeCovering(entry),
    describeGlobal(entry),
  ].filter((part) => part !== '')
  if (note.length === 0) {
    return ''
  }
  return text.note(note)
}

function describeEntry(entry: RepositoryEntry): string {
  const { file, line, pattern, state } = entry
  return text.entry({
    file,
    line,
    note: describeNote(entry),
    pattern,
    state: state.padEnd(stateWidth),
  })
}

function describeResult(isPassed: boolean): string {
  if (isPassed) {
    return text.clean
  }
  return text.failed
}

export function formatRepositoryCheck({
  entry,
  isPassed,
  suggested,
}: RepositoryCheck): string {
  const line = [
    text.head(entry.length),
    ...entry.map((item) => describeEntry(item)),
    ...suggested.map((path) => text.suggested(path)),
    describeResult(isPassed),
  ]
  return `${line.join('\n')}\n`
}
