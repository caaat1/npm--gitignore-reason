import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { text } from 'node:stream/consumers'
import { pipeline } from 'node:stream/promises'

import { message } from '../../message.ts'
import { RefusalError } from '../../refusal/class.ts'

import type { GitRunSubject } from './subject/type.ts'

export async function runGit({
  args,
  folder,
  input = '',
  passing = [0],
}: GitRunSubject): Promise<string> {
  const child = spawn('git', ['-C', folder, ...args])
  const [closed, stdout, stderr] = await Promise.allSettled([
    once(child, 'close'),
    text(child.stdout),
    text(child.stderr),
    pipeline([input], child.stdin),
  ])
  if (closed.status === 'rejected') {
    throw new RefusalError(message.error.noGit, { cause: closed.reason })
  }
  if (stdout.status === 'rejected' || stderr.status === 'rejected') {
    throw new RefusalError(message.error.noOutput)
  }
  if (passing.every((code) => code !== child.exitCode)) {
    throw new RefusalError(stderr.value.trim())
  }
  return stdout.value
}
