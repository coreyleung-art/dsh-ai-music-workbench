// Honest borrowing check: flags the clichés that make "world music" sound like a costume,
// and produces the disclosure text that should travel with the export.
const EAST_ASIAN = ['chinese-pentatonic', 'japanese-hirajoshi', 'japanese-ryukyu']
const MAQAM = ['arabic-hijaz', 'maqam-rast', 'maqam-bayati', 'maqam-saba']
const AFRICAN = ['west-african-kora']
const INDONESIAN = ['indonesian-slendro', 'indonesian-pelog']
const INDIAN = ['indian-bhairav', 'indian-kafi']
const ELECTRONIC = ['house', 'techno', 'synthwave', 'drum-and-bass', 'hip-hop-trap']

function contains(text, words) {
  const value = String(text || '').toLowerCase()
  return words.some((word) => value.includes(word))
}

/**
 * @param {{dialectId?:string, genreId?:string, promptTags?:string[]|string, instruments?:string[], patches?:object}} options
 */
export function checkCulture(options) {
  const input = options || {}
  const dialectId = String(input.dialectId || '')
  const genreId = String(input.genreId || '')
  const tags = Array.isArray(input.promptTags) ? input.promptTags.join(' ') : String(input.promptTags || '')
  const instruments = Array.isArray(input.instruments) ? input.instruments : []
  const findings = []
  let score = 100

  const ethnic = EAST_ASIAN.includes(dialectId) || MAQAM.includes(dialectId) || AFRICAN.includes(dialectId) || INDONESIAN.includes(dialectId) || INDIAN.includes(dialectId)
  if (!ethnic) return { ok: true, score, level: 'none', findings: [], disclaimer: '', note: '当前方言不需要借用检查（或没有方言）。' }

  if (contains(tags, ['exotic', 'oriental', 'tribal', 'ethnic', 'asian flavour', 'mystic east'])) {
    findings.push({ ruleId: 'culture/exotic-label', severity: 'warning', what: '用了 "exotic/oriental" 这类标签', fix: '改成具体乐器与技法（如 guzheng、meend、colotomic gong），标签是印象不是描述。' })
    score -= 25
  }
  if (EAST_ASIAN.includes(dialectId) && instruments.length > 0 && instruments.every((name) => contains(name, ['flute', 'violin', 'string pad']))) {
    findings.push({ ruleId: 'culture/flute-only', severity: 'warning', what: '东亚方言只用长笛类音色', fix: '加弹拨（guzheng / koto）或打击（gamelan / 太鼓），单一音色最容易变成刻板印象。' })
    score -= 20
  }
  if (MAQAM.includes(dialectId) && ELECTRONIC.includes(genreId)) {
    findings.push({ ruleId: 'culture/maqam-electronic', severity: 'info', what: 'maqam 配电子舞曲', fix: '要么标明是 fusion，要么加 oud/ney 与 taqsim 段落，否则会像"贴一层中东滤镜"。' })
    score -= 10
  }
  if (AFRICAN.includes(dialectId) && instruments.length > 0 && instruments.every((name) => contains(name, ['drum', 'percussion', 'djembe']))) {
    findings.push({ ruleId: 'culture/percussion-only', severity: 'warning', what: '西非方言只有打击乐', fix: '加 kora / balafon 的旋律层，西非音乐不是只有鼓。' })
    score -= 20
  }
  if (INDONESIAN.includes(dialectId) && (input.patches === undefined || Object.values(input.patches || {}).every((id) => String(id).includes('pad') || String(id).includes('kit')))) {
    findings.push({ ruleId: 'culture/no-metallophone', severity: 'info', what: '印尼方言缺金属打击音色', fix: '换 pluck-koto/gamelan 类音色，或明确说明这是电子近似。' })
    score -= 10
  }

  const level = score >= 85 ? 'low' : score >= 60 ? 'medium' : 'high'
  const disclaimer = ethnic
    ? '本曲使用「' + dialectId + '」作为编曲与音阶的近似参考，不是该传统的准确再现；微分音、装饰音与演奏法由 12-TET 合成近似，文化语境不属于本工具。'
    : ''
  return {
    ok: true,
    score: Math.max(0, score),
    level,
    findings,
    disclaimer,
    note: '借用本身不是问题，不说明才是。免责文本会随交付包一起导出。',
  }
}

export function renderCulture(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 文化借用检查\n\n没有结果。'
  const lines = ['# 文化借用检查 · **' + String(report.score) + ' / 100**（借用程度 ' + report.level + '）', '']
  if (report.findings.length === 0) lines.push('- 没有发现明显的刻板组合')
  for (const entry of report.findings) lines.push('- `' + entry.ruleId + '` ' + entry.what + ' → ' + entry.fix)
  if (report.disclaimer) lines.push('', '## 免责文本（随交付导出）', '', '> ' + report.disclaimer)
  lines.push('', '> ' + String(report.note || ''))
  return lines.join('\n')
}
