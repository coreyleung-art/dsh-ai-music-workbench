#!/usr/bin/env node
// 安全改文件：只做"唯一锚点字符串替换"，锚点不唯一就拒绝写入。
// 事故教训：按行区间 splice 时结束锚点匹配到了远处，删掉 250 行。
//
// 用法：
//   node tools/safe-edit.mjs <file> <旧片段文件> <新片段文件>
//   node tools/safe-edit.mjs --check <file> <旧片段文件>     # 只校验锚点唯一性
//
// 也可以在代码里 import { replaceOnce } from './safe-edit.mjs'
import { readFileSync, writeFileSync } from 'node:fs'

export function replaceOnce(text, anchor, replacement, label) {
  if (typeof anchor !== 'string' || anchor === '') throw new Error('锚点不能为空')
  const count = text.split(anchor).length - 1
  if (count !== 1) throw new Error('锚点「' + (label || anchor.slice(0, 40)) + '」出现 ' + count + ' 次（必须恰好 1 次），已放弃写入')
  return text.replace(anchor, replacement)
}

function main(argv) {
  const args = argv.slice(2)
  const checkOnly = args[0] === '--check'
  const files = args.filter((item) => item.startsWith('--') === false)
  if (checkOnly) {
    if (files.length < 2) {
      console.error('用法: node tools/safe-edit.mjs --check <file> <旧片段文件>')
      process.exit(2)
    }
    const [target, anchorFile] = files
    const text = readFileSync(target, 'utf8')
    const anchor = readFileSync(anchorFile, 'utf8')
    const count = text.split(anchor).length - 1
    console.log('锚点出现 ' + count + ' 次' + (count === 1 ? '：唯一，可以替换' : '：不唯一，禁止替换'))
    process.exit(count === 1 ? 0 : 1)
  }
  if (files.length < 3) {
    console.error('用法: node tools/safe-edit.mjs <file> <旧片段文件> <新片段文件>')
    process.exit(2)
  }
  const [target, anchorFile, replacementFile] = files
  const text = readFileSync(target, 'utf8')
  const anchor = readFileSync(anchorFile, 'utf8')
  const replacement = readFileSync(replacementFile, 'utf8')
  const next = replaceOnce(text, anchor, replacement, target)
  writeFileSync(target, next, 'utf8')
  console.log('已替换 1 处：' + target)
}

if (process.argv[1] && process.argv[1].endsWith('safe-edit.mjs')) {
  try {
    main(process.argv)
  } catch (error) {
    console.error(String(error && error.message ? error.message : error))
    process.exit(1)
  }
}
