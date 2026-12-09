// Prompt feedback loop: turn measurements (voice, lyric QC, rendered take loudness, delivery gate)
// into concrete prompt edits — keep / drop / add — with the evidence attached.
export function promptFeedback(options) {
  const input = options || {}
  const plan = input.plan !== null && typeof input.plan === 'object' ? input.plan : {}
  const spec = plan.spec || {}
  const qc = input.qc !== null && typeof input.qc === 'object' ? input.qc : null
  const voice = input.voice !== null && typeof input.voice === 'object' ? input.voice : null
  const audio = input.audio !== null && typeof input.audio === 'object' ? input.audio : null
  const prompts = input.prompts !== null && typeof input.prompts === 'object' ? input.prompts : null
  const takes = Array.isArray(input.takes) ? input.takes : []
  const suggestions = []

  const add = (ruleId, action, where, reason, evidence, descriptor) => {
    suggestions.push({ ruleId, action, where, reason, evidence, descriptor: descriptor === undefined ? null : descriptor })
  }

  // 1. A measured voice beats a guessed descriptor — but only suggest what is actually absent/present.
  const measuredLine = voice !== null && voice.profile !== undefined && typeof voice.profile.promptLine === 'string' ? String(voice.profile.promptLine).trim() : ''
  const guessed = String(spec.vocal || '').trim()
  const styleText = prompts !== null && prompts.style !== undefined && typeof prompts.style.text === 'string' ? prompts.style.text : ''
  if (measuredLine !== '' && guessed !== '' && guessed !== measuredLine && styleText.includes(guessed)) {
    add('feedback/voice-guess', 'drop', 'Style', '预设人声描述是猜的，与实测冲突', '原描述：' + guessed, guessed)
  }
  if (measuredLine !== '' && !styleText.includes(measuredLine)) {
    add('feedback/voice-measured', 'add', 'Style', '用实测声纹描述替换猜测', 'voice：' + String(voice.pitch && voice.pitch.medianNote) + ' · ' + measuredLine, measuredLine)
  }

  // 2. Lyric QC that changes what the prompt should ask for.
  if (qc !== null) {
    const syllable = (qc.findings || []).filter((entry) => entry.ruleId === 'lyrics/syllable-average')
    if (syllable.length > 0) {
      add('feedback/syllable-long', 'add', 'Style', '歌词音节偏多：让引擎少塞字', syllable.map((entry) => entry.actual).join('；'), 'short phrasing')
    }
    const words = (qc.findings || []).find((entry) => entry.ruleId === 'lyrics/word-count')
    if (words !== undefined) add('feedback/lyrics-long', 'add', 'Style', '歌词超长：加重复钩子或先删段', words.actual, 'repetitive hook')
    const bias = (qc.findings || []).find((entry) => entry.ruleId === 'lyrics/model-bias-words')
    if (bias !== undefined) add('feedback/model-bias', 'keep', 'Lyrics', '歌词里有模型偏置词：改写歌词比在 prompt 里禁止有效', bias.actual, null)
    const weak = (qc.findings || []).find((entry) => entry.ruleId === 'lyrics/weak-ending')
    if (weak !== undefined) add('feedback/weak-ending', 'keep', 'Lyrics', '行尾落在虚词上，长音会挂在冠词/介词上', weak.actual, null)
  }

  // 3. Take loudness says whether the master descriptor is helping.
  if (audio !== null && audio.ok === true && audio.loudnessMeasured === true) {
    const integrated = Number(audio.loudness.integrated)
    if (integrated > -8) {
      add('feedback/over-limited', 'drop', 'Style', '直出已经过限，风格里再写响度描述只会更扁', String(integrated) + ' LUFS-I', 'loud master')
      add('feedback/over-limited', 'add', 'Style', '改成留动态的描述', String(integrated) + ' LUFS-I', 'dynamic, unmastered, headroom')
    } else if (integrated < -20) {
      add('feedback/under-level', 'add', 'Style', '整体偏轻，提升存在感', String(integrated) + ' LUFS-I', 'punchy, forward drums')
    }
  }

  // 4. Descriptor budget: name the ones to drop instead of "too many".
  if (prompts !== null && prompts.style !== undefined && Array.isArray(prompts.style.descriptors) && prompts.style.descriptors.length > 12) {
    for (const entry of prompts.style.descriptors.slice(10, 13)) {
      add('feedback/too-many', 'drop', 'Style', '描述过多，注意力被稀释', String(prompts.style.descriptors.length) + ' 个描述', entry.text)
    }
  }

  // 5. Take lineage: was the prompt or the seed the variable?
  const measuredTakes = takes.filter((take) => take !== null && typeof take === 'object')
  if (measuredTakes.length >= 2) {
    const hashes = Array.from(new Set(measuredTakes.map((take) => take.promptHash).filter((value) => typeof value === 'string' && value !== '')))
    if (hashes.length > 1) {
      add('feedback/take-lineage', 'keep', 'Takes', '多个 take 用了不同 prompt：先固定 prompt 只换 seed，才能判断差异来源', hashes.length + ' 个不同 prompt hash', null)
    } else if (hashes.length === 1) {
      add('feedback/take-lineage', 'keep', 'Takes', 'prompt 固定、只换 seed 是好做法：差异全部来自引擎随机性', measuredTakes.length + ' 个 take 同 prompt', null)
    }
  }

  // 6. Engine documentation honesty.
  if (prompts !== null && prompts.engine !== undefined && prompts.engine.limitsSource === 'unverified') {
    add('feedback/unverified-limits', 'keep', 'Style', prompts.engine.label + ' 没有公布字符上限，按 200 字符以内更稳', 'limitsSource=unverified', null)
  }

  // 7. No measurements at all: say which step would make the loop work.
  if (suggestions.length === 0) {
    const missing = []
    if (qc === null) missing.push('qc（歌词体检）')
    if (voice === null) missing.push('voice（声纹）')
    if (audio === null) missing.push('audio（母带实测）')
    if (measuredTakes.length === 0) missing.push('take（生成记录）')
    add('feedback/no-data', 'keep', '项目', '还没有可用的实测数据，先跑这些再回写：' + missing.join('、'), 'feedback 闭环需要测量输入', null)
  }

  const grouped = { keep: [], add: [], drop: [] }
  for (const entry of suggestions) {
    ;(grouped[entry.action] || grouped.keep).push(entry)
  }
  return {
    ok: true,
    suggestions,
    grouped,
    counts: { keep: grouped.keep.length, add: grouped.add.length, drop: grouped.drop.length },
    note: '建议只描述「该改什么、为什么」，不自动改词；应用前请先看 evidence。',
  }
}

/**
 * Apply add/drop suggestions to a prompt result.
 * Drop removes the named descriptor; add appends it while respecting the engine's character budget.
 */
export function applyFeedback(prompts, feedback) {
  if (prompts === null || prompts === undefined || feedback === null || feedback === undefined) {
    return { ok: false, error: '需要 prompts 与 feedback。', prompts }
  }
  const limit = typeof prompts.engine.styleMax === 'number' ? prompts.engine.styleMax : null
  const current = Array.isArray(prompts.style.descriptors)
    ? prompts.style.descriptors.map((entry) => entry.text)
    : String(prompts.style.text || '').split(',').map((entry) => entry.trim()).filter(Boolean)
  let list = current.slice()
  const applied = []
  const skipped = []
  for (const entry of feedback.suggestions || []) {
    const descriptor = typeof entry.descriptor === 'string' ? entry.descriptor.trim() : ''
    if (entry.action === 'drop') {
      if (descriptor === '') continue
      const index = list.findIndex((text) => text === descriptor || text.includes(descriptor) || descriptor.includes(text))
      if (index >= 0) {
        applied.push({ action: 'drop', text: list[index] })
        list.splice(index, 1)
      } else {
        skipped.push({ action: 'drop', text: descriptor, reason: '风格框里没有这个描述' })
      }
    } else if (entry.action === 'add') {
      if (descriptor === '' || list.includes(descriptor)) continue
      const candidate = list.concat([descriptor]).join(', ')
      if (limit !== null && candidate.length > limit) {
        skipped.push({ action: 'add', text: descriptor, reason: '会超出 ' + limit + ' 字符上限' })
        continue
      }
      applied.push({ action: 'add', text: descriptor })
      list = list.concat([descriptor])
    }
  }
  const text = list.join(', ')
  return {
    ok: true,
    applied,
    skipped,
    prompts: Object.assign({}, prompts, {
      style: Object.assign({}, prompts.style, { text, used: text.length, descriptors: list.map((entry) => ({ text: entry, group: '反馈' })) }),
    }),
  }
}

export function renderFeedback(feedback) {
  if (feedback === null || feedback === undefined || feedback.ok !== true) return '—'
  const lines = ['# 提示词反馈 · 保留 ' + String(feedback.counts.keep) + ' · 新增 ' + String(feedback.counts.add) + ' · 删除 ' + String(feedback.counts.drop)]
  for (const entry of feedback.suggestions || []) {
    lines.push('- `' + entry.action + '` [' + entry.ruleId + '] ' + entry.reason + (entry.descriptor ? ' → `' + entry.descriptor + '`' : '') + '（' + entry.evidence + '）')
  }
  lines.push('')
  lines.push('> ' + feedback.note)
  return lines.join('\n')
}
