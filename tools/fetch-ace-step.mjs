// ACE-Step 1.5 权重下载（hf-mirror + curl，断点续传，逐文件）
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'

const REPO = 'ACE-Step/acestep-v15-xl-turbo-diffusers'
const MIRROR = 'https://hf-mirror.com'
const DEST = 'F:/AI-Music-Hub/models/ace-step-v15-xl-turbo'
mkdirSync(DEST, { recursive: true })

const listing = JSON.parse(execFileSync('curl.exe', ['-fsSL', '--max-time', '60', `${MIRROR}/api/models/${REPO}`], { encoding: 'utf8' }))
const files = listing.siblings.map((entry) => entry.rfilename).filter((name) => !name.startsWith('.git'))
console.log('files:', files.length)

let total = 0
for (const name of files) {
  const target = join(DEST, name)
  mkdirSync(dirname(target), { recursive: true })
  const url = `${MIRROR}/${REPO}/resolve/main/${name}`
  // 已有完整文件就跳过：用 HEAD 拿 content-length 比对
  let expected = 0
  try {
    const head = execFileSync('curl.exe', ['-fsSI', '--max-time', '30', url], { encoding: 'utf8' })
    const match = /content-length:\s*(\d+)/i.exec(head)
    expected = match === null ? 0 : Number(match[1])
  } catch { expected = 0 }
  if (existsSync(target) && expected > 0 && statSync(target).size === expected) {
    console.log(`skip ${name} ${(expected / 1048576).toFixed(1)}MB`)
    total += expected
    continue
  }
  const started = Date.now()
  try {
    execFileSync('curl.exe', ['-fsSL', '-C', '-', '--retry', '3', '--retry-delay', '2', '--max-time', '3600', '-o', target, url], { stdio: 'ignore' })
    const size = existsSync(target) ? statSync(target).size : 0
    total += size
    console.log(`done ${name} ${(size / 1048576).toFixed(1)}MB ${((Date.now() - started) / 1000).toFixed(1)}s`)
  } catch (error) {
    console.log('FAIL', name, String(error.message).slice(0, 100))
  }
}
console.log('total GB:', (total / 1073741824).toFixed(2))
console.log('model_index present:', existsSync(join(DEST, 'model_index.json')))
readFileSync(join(DEST, 'model_index.json'), 'utf8')
