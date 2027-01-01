import type { Entry } from '../type.ts'

type NumberedLine = Readonly<{ number: number; text: string }>

const byteOrderMark = /^\u{FEFF}/v
const reasonPattern = /^#\s*[^\s:][^:]*:\s*\S/v

function isComment({ text }: NumberedLine): boolean {
  return text.startsWith('#')
}

function readBlock(block: readonly NumberedLine[]): Entry[] {
  const isDeclared = block.some(({ text }) => reasonPattern.test(text))
  return block
    .filter((line) => !isComment(line))
    .map(({ number, text }) => ({
      isDeclared,
      line: number,
      pattern: text.trimEnd(),
    }))
}

export function parseEntry(line: readonly string[]): Entry[] {
  const [first = '', ...rest] = line
  const blockList: NumberedLine[][] = [[]]
  for (const [index, text] of [
    first.replace(byteOrderMark, ''),
    ...rest,
  ].entries()) {
    if (text.trim() === '') {
      blockList.push([])
    } else {
      blockList.at(-1)?.push({ number: index + 1, text })
    }
  }
  return blockList.flatMap((block) => readBlock(block))
}
