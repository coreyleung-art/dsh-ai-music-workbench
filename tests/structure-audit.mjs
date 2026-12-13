// 结构性自查：找同类问题（布局冲突 / 死代码 / 重复 id / 覆盖层 / 常驻块）
import { readFileSync } from 'node:fs'

const text = readFileSync('client.js', 'utf8')
const lines = text.split('\n')
const findings = []
const add = (level, title, detail) => findings.push({ level, title, detail })

// 1. CSS 里的显式 grid 定位
const gridRows = []
const gridCols = []
for (const [index, line] of lines.entries()) {
  if (line.includes('grid-row:')) gridRows.push((index + 1) + ': ' + line.trim().slice(0, 110))
  if (line.includes('grid-column:') && line.includes('mwb-')) gridCols.push((index + 1) + ': ' + line.trim().slice(0, 110))
}
add('info', '显式 grid-row 声明 ' + gridRows.length + ' 处', gridRows.join(' | ').slice(0, 400))
add('info', '跨列声明 ' + gridCols.length + ' 处', gridCols.join(' | ').slice(0, 300))

// 2. 根容器子元素顺序（运行时结构）
const rootIndex = lines.findIndex((line) => line.includes("return div('mwb-root'"))
const rootChildren = []
if (rootIndex >= 0) {
  for (let index = rootIndex + 1; index < Math.min(rootIndex + 30, lines.length); index += 1) {
    const line = lines[index].trim()
    if (line === '])' || line === '])]') break
    if (/^guideCard,$|^transport,$|^steps,$|^nav,$|^header,$|^visualsCard,$|^rail,$|^timeline,$|^div\('div', \{ key: 'player'/.test(line)) rootChildren.push(line.replace(/,$/, ''))
  }
}
add('info', '根容器子元素顺序', rootChildren.join(' → ') || '未识别')

// 3. 定义了但没被引用的顶层元素
const declared = new Set()
for (const line of lines) {
  const match = /^\s+const (\w+) = (?:h\(|div\(|h\('|div\(')/.exec(line)
  if (match !== null) declared.add(match[1])
}
for (const name of declared) {
  const uses = (text.match(new RegExp('\\b' + name + '\\b', 'g')) || []).length
  if (uses <= 1) add('warn', '定义了但没使用：' + name, '声明 1 次、引用 0 次（死代码）')
}

// 4. id 重复（a11y 与严格 DOM 都会出问题）
const ids = []
for (const line of lines) {
  const match = /'mwb-tab-' \+ entry\.id|id: '([\w-]+)'/g
  let hit = match.exec(line)
  while (hit !== null) {
    ids.push(hit[1])
    hit = match.exec(line)
  }
}
const dupIds = ids.filter((value, index) => ids.indexOf(value) !== index)
if (dupIds.length > 0) add('warn', '重复 id', Array.from(new Set(dupIds)).join(', '))

// 5. 覆盖层 / 固定定位
const fixed = lines.map((line, index) => ({ line, index })).filter((entry) => entry.line.includes('position:fixed')).map((entry) => (entry.index + 1) + ': ' + entry.line.trim().slice(0, 100))
add('info', '固定定位层 ' + fixed.length + ' 处', fixed.join(' | ') || '无')

// 6. 被 disabled 条件覆盖的按钮数量（“点了没反应”的潜在来源）
const disabledBusy = (text.match(/disabled: busy !== ''/g) || []).length
const disabledCurrent = (text.match(/disabled: [^,\n]*current === null/g) || []).length
add('warn', '按钮禁用条件统计', "busy !== '' : " + disabledBusy + ' 处；current === null : ' + disabledCurrent + ' 处（禁用时用户没有任何提示）')

// 7. 主区顶层常驻块（除面板外）
const mainIndex = lines.findIndex((line) => line.includes("div('main', { key: 'main'"))
if (mainIndex >= 0) {
  const children = []
  for (let index = mainIndex + 1; index < Math.min(mainIndex + 20, lines.length); index += 1) {
    const line = lines[index].trim()
    if (line.startsWith('])')) break
    if (/^(header|visualsCard|guideCard),$/.test(line)) children.push(line.replace(/,$/, ''))
  }
  add('info', '主区常驻块', children.join(' → ') || '只有面板')
}

// 8. 绝对定位元素是否会盖住交互
const absolute = lines.map((line, index) => ({ line, index })).filter((entry) => entry.line.includes('position:absolute') && !entry.line.includes('pointer-events')).map((entry) => (entry.index + 1) + ': ' + entry.line.trim().slice(0, 100))
add('info', '绝对定位但未声明 pointer-events ' + absolute.length + ' 处', absolute.join(' | ') || '无')

const groups = { warn: findings.filter((f) => f.level === 'warn'), info: findings.filter((f) => f.level === 'info') }
console.log('== 需要处理 ==')
if (groups.warn.length === 0) console.log('（无）')
for (const finding of groups.warn) console.log('- ' + finding.title + '\n  ' + finding.detail)
console.log('\n== 现状信息 ==')
for (const finding of groups.info) console.log('- ' + finding.title + '\n  ' + finding.detail)
