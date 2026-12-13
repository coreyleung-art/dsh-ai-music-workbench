// Project persistence and the export pack. One folder per song under <project>/.music-hub/<slug>/.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { energyToSvg, slugify } from './plan.js'
import { midiSummary, writeCompositionMidi, writeStructureMidi } from './midi.js'
import { buildPrompts, renderPromptMarkdown } from './prompt.js'
import { renderLyricReport } from './lyrics.js'
import { renderAudioReport } from './audio.js'
import { renderDeliveryReport } from './delivery.js'
import { compose } from './compose.js'
import { craft, renderCraft } from './lyricist.js'
import { meterOf } from './rhythm.js'
import { findDialect } from './dialects.js'
import { midiStems, mixPlan, renderMixPlan, writeReaperProject, writeStems } from './session.js'
import { findEngine } from './presets.js'

export const HUB_DIR = '.music-hub'
import { ensureHubHome, resolveHubHome } from './hub-home.js'

export function hubRoot(projectDir) {
  const base = resolve(projectDir || '.')
  const home = resolveHubHome()
  // 主仓库模式：工程放在 <home>/projects/<slug>/，不再嵌套 .music-hub
  if (base === home) return join(ensureHubHome(home).dirs.projects)
  // 任何已经是"仓库结构"（含 projects/ 且没有 .music-hub/）的目录，同样按仓库处理
  if (existsSync(join(base, 'projects')) && !existsSync(join(base, HUB_DIR))) return join(base, 'projects')
  return join(base, HUB_DIR)
}

export function projectRoot(projectDir, slug) {
  return join(hubRoot(projectDir), slugify(slug))
}

export function projectFile(projectDir, slug) {
  return join(projectRoot(projectDir, slug), 'project.json')
}

export function emptyDelivery() {
  return {
    title: '',
    artist: '',
    isrc: '',
    iswc: '',
    releaseDate: '',
    explicit: null,
    aiInvolved: true,
    disclosure: { label: '', destinations: [] },
    licenseAcknowledged: false,
    writers: [
      { name: '', role: 'composer', share: 50 },
      { name: '', role: 'lyricist', share: 50 },
    ],
    artwork: { widthPx: 0, heightPx: 0, format: 'jpg' },
    lyrics: '',
  }
}

export function emptyProject(slug) {
  const now = new Date().toISOString()
  return {
    version: 1,
    slug: slugify(slug),
    createdAt: now,
    updatedAt: now,
    engine: 'suno-v5.5',
    plan: null,
    lyrics: '',
    qc: null,
    audio: null,
    delivery: emptyDelivery(),
    takes: [],
  }
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

export function loadProject(projectDir, slug) {
  const file = projectFile(projectDir, slug)
  if (!existsSync(file)) return null
  const data = readJson(file)
  if (data === null || typeof data !== 'object') return null
  return Object.assign(emptyProject(data.slug || slug), data)
}

export function saveProject(projectDir, slug, project) {
  const dir = projectRoot(projectDir, slug)
  mkdirSync(dir, { recursive: true })
  const next = Object.assign({}, project, { slug: slugify(project.slug || slug), updatedAt: new Date().toISOString() })
  writeFileSync(join(dir, 'project.json'), JSON.stringify(next, null, 2), 'utf8')
  return next
}

/** Merge a new plan into a project without losing lyrics, takes, audio, or delivery decisions. */
export function applyPlan(projectDir, plan) {
  const slug = slugify(plan.spec && plan.spec.slug ? plan.spec.slug : 'untitled')
  const existing = loadProject(projectDir, slug)
  const base = existing === null ? emptyProject(slug) : existing
  const next = Object.assign({}, base, {
    plan,
    qc: null,
    title: plan.spec && plan.spec.title ? plan.spec.title : base.title,
  })
  return saveProject(projectDir, slug, next)
}

export function listProjects(projectDir) {
  const root = hubRoot(projectDir)
  if (!existsSync(root)) return []
  const out = []
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const file = join(root, entry.name, 'project.json')
    if (!existsSync(file)) continue
    const data = readJson(file)
    if (data === null) continue
    const sections = data.plan && Array.isArray(data.plan.sections) ? data.plan.sections.length : 0
    out.push({
      slug: entry.name,
      title: (data.plan && data.plan.spec && data.plan.spec.title) || data.title || entry.name,
      genre: (data.plan && data.plan.spec && data.plan.spec.genre) || '',
      bpm: (data.plan && data.plan.spec && data.plan.spec.bpm) || null,
      duration: (data.plan && data.plan.totals && data.plan.totals.duration) || '',
      sections,
      takes: Array.isArray(data.takes) ? data.takes.length : 0,
      verdict: data.delivery && data.deliveryVerdict ? data.deliveryVerdict : '',
      updatedAt: data.updatedAt || '',
      size: statSync(file).size,
    })
  }
  return out.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
}

export function addTake(projectDir, slug, take) {
  const project = loadProject(projectDir, slug)
  if (project === null) return { ok: false, error: '项目不存在：' + slug }
  const clean = {
    id: 'take-' + String((project.takes || []).length + 1).padStart(2, '0'),
    engine: String((take && take.engine) || project.engine || 'suno-v5.5'),
    model: String((take && take.model) || ''),
    seed: take && take.seed !== undefined && take.seed !== null && String(take.seed) !== '' ? String(take.seed) : null,
    audioPath: String((take && take.audioPath) || ''),
    promptHash: String((take && take.promptHash) || ''),
    note: String((take && take.note) || ''),
    keep: (take && take.keep) === true,
    loudness: take && take.loudness !== null && typeof take.loudness === 'object' ? take.loudness : null,
    createdAt: new Date().toISOString(),
  }
  project.takes = Array.isArray(project.takes) ? project.takes : []
  project.takes.push(clean)
  saveProject(projectDir, slug, project)
  return { ok: true, take: clean, takes: project.takes }
}

function table(headers, rows) {
  const lines = []
  lines.push('| ' + headers.join(' | ') + ' |')
  lines.push('| ' + headers.map(() => '---').join(' | ') + ' |')
  for (const row of rows) lines.push('| ' + row.join(' | ') + ' |')
  return lines.join('\n')
}

export function renderPlanMarkdown(plan) {
  const spec = plan.spec || {}
  const totals = plan.totals || {}
  const lines = []
  lines.push('# ' + (spec.title || 'Untitled') + (spec.artist ? ' — ' + spec.artist : ''))
  lines.push('')
  if (spec.brief) {
    lines.push('> ' + spec.brief.replace(/\n/g, '\n> '))
    lines.push('')
  }
  lines.push(table(['项目', '值'], [
    ['曲风', spec.genre || ''], ['BPM', String(spec.bpm || '')], ['调式', spec.key || ''],
    ['语言', spec.language || ''], ['总长', totals.duration || ''], ['小节', String(totals.bars || '')],
    ['段落', String(totals.sections || '')], ['演唱段落', String(totals.vocalSections || '')],
  ]))
  lines.push('')
  lines.push('## 结构')
  lines.push('')
  lines.push(table(['#', '段落', '小节', '起点', '时长', '能量', '音节/行'], (plan.sections || []).map((section, index) => [
    String(index + 1), section.label, String(section.bars), section.startSec + 's', section.seconds + 's',
    String(section.energy), section.instrumental ? '器乐' : section.syllableTarget.join('–'),
  ])))
  lines.push('')
  lines.push('## 编曲矩阵')
  lines.push('')
  const layers = (plan.arrangement && plan.arrangement.layers) || []
  lines.push(table(['段落', ...layers.map((layer) => layer.label)], (plan.arrangement ? plan.arrangement.sections : []).map((section) => [
    section.label,
    ...layers.map((layer) => {
      const value = section.cells[layer.id]
      return value === 'on' ? '●' : value === 'lite' ? '◐' : '·'
    }),
  ])))
  if ((plan.notes || []).length > 0) {
    lines.push('')
    lines.push('## 提示')
    lines.push('')
    for (const note of plan.notes) lines.push('- ' + note)
  }
  return lines.join('\n')
}

export function exportProject(projectDir, slug, extra) {
  const project = loadProject(projectDir, slug)
  if (project === null) return { ok: false, error: '项目不存在：' + slug }
  if (project.plan === null) return { ok: false, error: '项目还没有制作蓝图，先 plan 再 export。' }
  const dir = projectRoot(projectDir, slug)
  mkdirSync(dir, { recursive: true })
  const files = []
  const write = (name, content) => {
    const target = join(dir, name)
    mkdirSync(join(target, '..'), { recursive: true })
    writeFileSync(target, content, 'utf8')
    files.push({ name, bytes: Buffer.byteLength(content, 'utf8') })
    return target
  }

  write('plan.md', renderPlanMarkdown(project.plan))

  const engine = findEngine((extra && extra.engine) || project.engine)
  const prompts = buildPrompts({ plan: project.plan, engine: engine.id, lyricsText: project.lyrics, cues: extra !== undefined && extra.cues === true, voice: project.voice || null })
  mkdirSync(join(dir, 'prompts'), { recursive: true })
  const promptMarkdown = renderPromptMarkdown(prompts)
  writeFileSync(join(dir, 'prompts', engine.id + '.md'), promptMarkdown, 'utf8')
  files.push({ name: 'prompts/' + engine.id + '.md', bytes: Buffer.byteLength(promptMarkdown, 'utf8') })

  if (String(project.lyrics || '').trim() !== '') {
    const craftReport = craft({ text: project.lyrics, title: project.plan.spec.title, plan: project.plan })
    if (craftReport.ok === true) write('craft.md', renderCraft(craftReport))
  }

  const composition = compose({ plan: project.plan, lyricsText: project.lyrics, voice: project.voice || null, dialect: project.plan.spec.dialectId, meter: project.plan.spec.meter })
  if (composition.ok === true) {
    write('chords.md', composition.chart + '\n')
    const compositionMidi = writeCompositionMidi(composition)
    writeFileSync(join(dir, 'composition.mid'), compositionMidi.buffer)
    files.push({ name: 'composition.mid', bytes: compositionMidi.buffer.length })

    // Delivery layer: per-instrument MIDI stems, a REAPER project, and the mix-bus plan.
    const stemResult = writeStems(dir, composition)
    for (const file of stemResult.files) files.push({ name: file.name, bytes: file.bytes })

    const rpp = writeReaperProject({
      title: project.plan.spec.title,
      bpm: composition.bpm,
      meter: composition.meter.id,
      sections: composition.sections,
      stems: midiStems(composition).stems,
    })
    write('session.rpp', rpp.text)

    const mix = mixPlan({ genreId: project.plan.spec.genreId, dialect: findDialect(project.plan.spec.dialectId), meter: composition.meter.id })
    write('mix.md', renderMixPlan(mix) + '\n')
  }

  if (project.voice !== null && project.voice !== undefined && project.voice.profile !== undefined) {
    const voice = project.voice
    write('voice.md', [
      '# 声纹画像 · ' + String(voice.name || ''),
      '',
      '- 来源：`' + String(voice.file || '') + '`',
      '- 中位基频 ' + String(voice.pitch.medianHz) + ' Hz（' + String(voice.pitch.medianNote) + '）· 区间 ' + String(voice.pitch.lowNote) + '–' + String(voice.pitch.highNote),
      '- ' + String(voice.profile.register) + ' · ' + String(voice.profile.brightness) + ' · ' + String(voice.profile.breathiness) + ' · ' + String(voice.profile.vibrato),
      '- 建议旋律音域 ' + String(voice.profile.melodyRangeLabel),
      '',
      '```text',
      String(voice.profile.promptLine),
      '```',
      '',
      '> 声学测量，不是生物识别，也不做声音克隆。',
    ].join('\n'))
  }

  if (String(project.lyrics || '').trim() !== '') write('lyrics.txt', project.lyrics)
  if (project.qc !== null && project.qc !== undefined) write('lyrics-qc.md', renderLyricReport(project.qc))
  if (project.audio !== null && project.audio !== undefined && project.audio.ok === true) write('master.md', renderAudioReport(project.audio))
  if (project.deliveryGate !== null && project.deliveryGate !== undefined) write('delivery.md', renderDeliveryReport(project.deliveryGate))

  const svg = energyToSvg(project.plan.curve || [], 720, 160, '#8a8a8a')
  write('energy.svg', svg)

  const midi = writeStructureMidi({
    bpm: project.plan.spec.bpm,
    title: project.plan.spec.title,
    sections: project.plan.sections,
  })
  const midiPath = join(dir, 'structure.mid')
  writeFileSync(midiPath, midi)
  files.push({ name: 'structure.mid', bytes: midi.length })

  write('README.md', [
    '# ' + (project.plan.spec.title || slug),
    '',
    '由 AI 音乐制作工作台生成。目录内容：',
    '',
    '- `plan.md` — 制作蓝图（结构、能量、编曲矩阵）',
    '- `prompts/' + engine.id + '.md` — 可直接粘贴的引擎提示词',
    '- `lyrics.txt` / `lyrics-qc.md` / `craft.md` — 歌词、体检报告、作词建议（钩子/压行/韵脚）',
    '- `structure.mid` — 速度图 + 段落 marker，可直接拖进 DAW',
    '- `composition.mid` / `chords.md` — 和弦 + 贝斯 + 旋律 + 鼓，5 轨 MIDI 与和弦谱',
    '- `energy.svg` — 能量曲线',
    '- `voice.md` — 声纹画像（存在时）',
    '- `master.md` / `delivery.md` — 母带实测与交付闸门（存在时）',
    '- `project.json` — 机器可读状态，包含 take 谱系',
    '',
    '引擎：' + engine.label + '。' + engine.licensing,
  ].join('\n'))

  return {
    ok: true,
    dir,
    engine: engine.id,
    files,
    midi: midiSummary({ bpm: project.plan.spec.bpm, sections: project.plan.sections }),
    prompts,
  }
}
