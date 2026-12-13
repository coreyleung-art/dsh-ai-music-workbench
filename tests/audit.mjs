// 一键自审：语法 → 单测 → 渲染冒烟 → 能力覆盖矩阵。
// 用法：node tests/audit.mjs   （建议带上 SEMANTIC_REACT_DIR）
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pkg = resolve(here, '..')
const reactDir = process.env.SEMANTIC_REACT_DIR || ''

function run(label, command, args, options) {
  const started = Date.now()
  try {
    const out = execFileSync(command, args, Object.assign({ cwd: pkg, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: process.env }, options || {}))
    return { label, ok: true, ms: Date.now() - started, out: String(out) }
  } catch (error) {
    const out = [error.stdout, error.stderr].filter(Boolean).join('\n')
    return { label, ok: false, ms: Date.now() - started, out: String(out) }
  }
}

const results = []
results.push(run('语法 client.js', 'node', ['--check', 'client.js']))
results.push(run('语法 index.js', 'node', ['--check', 'index.js']))
const pkgJson = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'))
const testScript = String((pkgJson.scripts && pkgJson.scripts.test) || '')
const testFiles = testScript.split(/\s+/).filter((piece) => piece.startsWith('tests/') && piece.endsWith('.mjs'))
results.push(run('单元测试', 'node', ['--test', ...testFiles]))
results.push(run('渲染冒烟', 'node', ['tests/panel.smoke.mjs']))

// 能力覆盖矩阵：把 catalog 里的 op 与 tests/ 中出现的名字对照
const indexSource = readFileSync(join(pkg, 'index.js'), 'utf8')
const ops = new Set()
const actionEnum = /action:\s*\{[^}]*enum:\s*\[([^\]]+)\]/.exec(indexSource)
if (actionEnum !== null) {
  for (const match of actionEnum[1].matchAll(/'([a-z-]+)'/g)) ops.add(match[1])
}
const testText = readdirSync(join(pkg, 'tests'))
  .filter((name) => name.endsWith('.mjs'))
  .map((name) => readFileSync(join(pkg, 'tests', name), 'utf8'))
  .join('\n')
const covered = []
const uncovered = []
for (const op of [...ops].sort()) {
  if (testText.includes("'" + op + "'") || testText.includes('"' + op + '"') || testText.includes('op: ' + "'" + op + "'")) covered.push(op)
  else uncovered.push(op)
}

console.log('=== 自审报告 ===')
for (const item of results) {
  const tail = item.out.trim().split('\n').filter((line) => /^ℹ (tests|pass|fail)|^FAIL|^PASS/.test(line) || /^# (pass|fail)/.test(line))
  const counts = item.out.match(/smoke PASS: (\d+)/)
  console.log((item.ok ? 'PASS ' : 'FAIL ') + item.label + ' (' + item.ms + 'ms)' + (counts ? ' · ' + counts[0] : ''))
  if (item.ok === false) console.log(item.out.trim().split('\n').slice(-8).join('\n'))
}
console.log('')
console.log('能力覆盖：' + covered.length + ' 有测试 / ' + uncovered.length + ' 未覆盖')
if (uncovered.length > 0) console.log('未覆盖：' + uncovered.join(', '))

const failed = results.filter((item) => item.ok === false)
console.log('')
console.log(failed.length === 0 ? '结论：全部通过' : '结论：' + failed.length + ' 项失败')
if (failed.length > 0) process.exitCode = 1
