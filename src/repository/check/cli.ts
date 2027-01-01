#!/usr/bin/env node

import { reportRepository } from '../report/function.ts'

const commandLength = 2

const { exitCode, stderr, stdout } = await reportRepository({
  args: process.argv.slice(commandLength),
  cwd: process.cwd(),
})
process.stdout.write(stdout)
process.stderr.write(stderr)
process.exitCode = exitCode
