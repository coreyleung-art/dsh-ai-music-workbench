// 驱动：反复「清理重复 noop setter → 跑 auto-repair」，直到冒烟通过。
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

function cleanupNoops() {
  const lines = readFileSync('client.js', 'utf8').split('\n')
  const realSetters = new Set()
  for (const line of lines) {
    const match = /const\s*\[[A-Za-z0-9_$]+,\s*(set[A-Za-z0-9_$]+)\]\s*=\s*useState/.exec(line)
    if (match) realSetters.add(match[1])
  }
  const kept = []
  let removed = 0
  for (const line of lines) {
    const noop = /^\s*const (set[A-Za-z0-9_$]+) = \(\) => \{ \/\* 后文接管/.exec(line)
    if (noop && realSetters.has(noop[1])) { removed += 1; continue }
    kept.push(line)
  }
  writeFileSync('client.js', kept.join('\n'), 'utf8')
  return removed
}

for (let round = 0; round < 12; round += 1) {
  const removed = cleanupNoops()
  let output = ''
  try {
    output = execFileSync('node', ['tools/auto-repair.mjs'], { encoding: 'utf8', env: process.env, stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (error) {
    output = String(error.stdout || '') + String(error.stderr || '')
  }
  const done = /repaired in \d+ rounds/.test(output)
  console.log('round', round, '| noops removed', removed, '|', done ? 'SMOKE OK' : 'still failing')
  if (done) {
    console.log(output.split('\n').slice(-6).join('\n'))
    process.exit(0)
  }
  const tail = output.trim().split('\n').slice(-3).join(' | ')
  console.log('   ', tail.slice(0, 220))
}
console.log('driver gave up')
process.exit(1)
