// 从 e2e 的 stdout 生成 Markdown 报告（不依赖脚本内部写入）。
// 用法：node tests/e2e-report.mjs
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const output = execFileSync('node', ['tests/e2e-audio.mjs'], { encoding: 'utf8' })
const lines = String(output).split(/\r?\n/)
const rows = []
for (const line of lines) {
  const match = /^(\S+)\s{2,}(.+?)\s{2,}(PASS|FAIL)\s{2,}(.*)$/.exec(line)
  if (match !== null) rows.push({ module: match[1], check: match[2].trim(), pass: match[3] === 'PASS', detail: match[4].trim() })
}
const failed = rows.filter((row) => !row.pass)
const md = [
  '# 全模块实机测试报告',
  '',
  '素材：`F:/dsh/test-audio/band-100bpm.wav`（100 BPM · C–G–Am–F · 8 小节，本地合成）与 `hum-cdefg.wav`（C D E G A 单音哼唱）。',
  '',
  '| 模块 | 检查 | 结果 | 细节 |',
  '| --- | --- | --- | --- |',
  ...rows.map((row) => '| ' + row.module + ' | ' + row.check + ' | ' + (row.pass ? 'PASS' : 'FAIL') + ' | ' + String(row.detail).split('|').join('/') + ' |'),
  '',
  '合计：' + (rows.length - failed.length) + '/' + rows.length + ' 通过。',
].join('\n')
writeFileSync('docs/E2E-REPORT.md', md + '\n', 'utf8')
console.log('rows:', rows.length, '| failed:', failed.length, '| report bytes:', md.length)
