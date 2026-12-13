import { readFileSync, writeFileSync } from 'node:fs'

const path = 'tests/e2e-audio.mjs'
let text = readFileSync(path, 'utf8')
const marker = "const failed = rows.filter((row) => !row.pass)"
if (!text.includes('E2E-REPORT')) {
  const writer = [
    'const failed = rows.filter((row) => !row.pass)',
    "const reportLines = [",
    "  '# 全模块实机测试报告',",
    "  '',",
    '  \'素材：`F:/dsh/test-audio/band-100bpm.wav`（100 BPM · C–G–Am–F · 8 小节，本地合成）与 `hum-cdefg.wav`（C D E G A 单音哼唱）。\',',
    "  '',",
    "  '| 模块 | 检查 | 结果 | 细节 |',",
    "  '| --- | --- | --- | --- |',",
    '  ...rows.map((row) => \'| \' + row.module + \' | \' + row.check + \' | \' + (row.pass ? \'PASS\' : \'FAIL\') + \' | \' + String(row.detail).split(\'|\').join(\'/\') + \' |\'),',
    "  '',",
    "  '合计：' + (rows.length - failed.length) + '/' + rows.length + ' 通过。',",
    "].join('\\n')",
    "try { writeFileSync('docs/E2E-REPORT.md', reportLines + '\\n', 'utf8') } catch {}",
  ].join('\n')
  text = text.replace(marker, writer)
  writeFileSync(path, text, 'utf8')
  console.log('report writer added')
} else {
  console.log('already has report writer')
}
void readFileSync
