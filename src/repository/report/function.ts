import path from 'node:path'
import { parseArgs } from 'node:util'

import { message } from '../../message.ts'
import { RefusalError } from '../../refusal/class.ts'
import { formatRepositoryCheck } from '../check/format/function.ts'
import { checkRepository } from '../check/function.ts'
import type { RepositoryCheck } from '../check/type.ts'

import type { RepositoryReportSubject } from './subject/type.ts'
import type { RepositoryReport } from './type.ts'

type Choice = Readonly<{ folder: string; isHelp: boolean; isJson: boolean }>

const passed = 0
const failed = 1
const broken = 2
const jsonIndent = 2

function parseChoice(argument: readonly string[]): Choice {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: [...argument],
    options: {
      help: { default: false, type: 'boolean' },
      json: { default: false, type: 'boolean' },
    },
  })
  const [folder = '.', ...rest] = positionals
  if (rest.length > 0) {
    throw new RefusalError(message.error.badArgs)
  }
  return { folder, isHelp: values.help, isJson: values.json }
}

function readChoice(argument: readonly string[]): Choice {
  try {
    return parseChoice(argument)
  } catch (error) {
    throw new RefusalError(message.error.badArgs, { cause: error })
  }
}

function findExitCode({ isPassed }: RepositoryCheck): number {
  if (isPassed) {
    return passed
  }
  return failed
}

function formatCheck(check: RepositoryCheck, { isJson }: Choice): string {
  if (isJson) {
    return `${JSON.stringify(check, undefined, jsonIndent)}\n`
  }
  return formatRepositoryCheck(check)
}

async function report({
  args,
  cwd,
}: RepositoryReportSubject): Promise<RepositoryReport> {
  const choice = readChoice(args)
  if (choice.isHelp) {
    return { exitCode: passed, stderr: '', stdout: message.help() }
  }
  const check = await checkRepository(path.resolve(cwd, choice.folder))
  return {
    exitCode: findExitCode(check),
    stderr: '',
    stdout: formatCheck(check, choice),
  }
}

export async function reportRepository(
  subject: RepositoryReportSubject
): Promise<RepositoryReport> {
  try {
    return await report(subject)
  } catch (error) {
    if (error instanceof RefusalError) {
      return {
        exitCode: broken,
        stderr: message.error.broken(error.message),
        stdout: '',
      }
    }
    throw new Error(message.error.unexpected, { cause: error })
  }
}
