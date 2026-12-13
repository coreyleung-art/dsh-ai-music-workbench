// 全模块实机测试：用真实音频文件跑一遍插件的每个音频相关模块。
// 用法：node tests/e2e-audio.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { analyzeAudio } from '../lib/analyze-audio.js'
import { notesFromFile } from '../lib/pitch.js'
import { buildPatchTable, matchPatches, featuresToTraits, matchStyles, matchEras, describeTrack } from '../lib/reverse.js'
import { buildEnvelope, projectLevels, waveformPeaks } from '../lib/levels.js'
import { projectVisuals, clearVisualsCache } from '../lib/visuals.js'
import { probeMatchering } from '../lib/matchering.js'
import { aceStepWorkflow, probeComfy } from '../lib/engine-bridge.js'
import { buildPlan } from '../lib/plan.js'
import { compose } from '../lib/compose.js'
import { renderCompositionAudio } from '../lib/render.js'
import { buildMusicXml } from '../lib/musicxml.js'
import { renderScoreSvg } from '../lib/score.js'
import { applyPlan } from '../lib/store.js'

const BAND = 'F:/dsh/test-audio/band-100bpm.wav'
const HUM = 'F:/dsh/test-audio/hum-cdefg.wav'
const rows = []
const record = (module, check, pass, detail) => rows.push({ module, check, pass, detail })

// 1. 解码 + 特征
const features = analyzeAudio(BAND, { seconds: 20 })
record('features', 'analyzeAudio 解码 + 特征', features.ok === true, features.ok === true ? `tempo=${features.tempo && features.tempo.bpm} crest=${features.crestDb} centroid=${features.fingerprint.centroidHz}Hz` : features.error)
record('features', 'tempo 接近 100 BPM（±12%）', features.ok === true && features.tempo !== null && Math.abs(features.tempo.bpm - 100) / 100 <= 0.12, features.ok && features.tempo ? String(features.tempo.bpm) : 'n/a')

// 2. 反向描述
if (features.ok === true) {
  const traits = featuresToTraits(features)
  const styleMatch = matchStyles(traits, 3)
  const eraMatch = matchEras(features, 2)
  const patchMatch = matchPatches(features.fingerprint, 3)
  const description = describeTrack({ features, styleMatch, eraMatch, patchMatch })
  record('reverse', '风格 top3', styleMatch.matches.length === 3, styleMatch.matches.map((entry) => entry.id).join(' > '))
  record('reverse', '年代 top2', eraMatch.matches.length === 2, eraMatch.matches.map((entry) => entry.id).join(' > '))
  record('reverse', '音色 top3', patchMatch.matches.length === 3, patchMatch.matches.map((entry) => entry.id).join(' > '))
  record('reverse', '生成 prompt', typeof description.prompt === 'string' && description.prompt.length > 10, description.prompt.split('\n')[0].slice(0, 70))
}

// 3. 音色往返（用参考表本身验证匹配器）
const table = buildPatchTable()
record('timbre', '参考表 15 个 patch', table.length === 15, table.length + ' patches')
const selfMatch = matchPatches(table[0].fingerprint, 3)
record('timbre', '自比 top1 命中', selfMatch.best.id === table[0].id, selfMatch.best.id + ' vs ' + table[0].id)

// 4. 哼唱（YIN）
const hum = notesFromFile(HUM)
record('humming', 'YIN 还原 5 个音', hum.ok === true && hum.noteCount === 5, hum.ok === true ? hum.notes.map((note) => note.midi).join(',') : hum.error)
record('humming', '音高正确 C D E G A', hum.ok === true && JSON.stringify(hum.notes.map((note) => note.midi)) === JSON.stringify([60, 62, 64, 67, 69]), hum.ok === true ? hum.notes.map((note) => note.midi).join(',') : 'n/a')

// 5. 电平 / 波形
const envelope = buildEnvelope(BAND)
record('levels', 'RMS 包络', envelope.ok === true, envelope.ok ? envelope.envelope.frames.length + ' 帧 @' + envelope.envelope.frameMs + 'ms' : envelope.error)
const peaks = waveformPeaks(BAND, 240)
record('waveform', '峰值波形 240 桶', peaks.ok === true && peaks.peaks.buckets === 240, peaks.ok ? peaks.peaks.buckets + ' buckets' : peaks.error)

// 6. 母带链（响度两遍）
const dir = mkdtempSync(join(tmpdir(), 'e2e-'))
try {
  const masterOut = join(dir, 'mastered.wav')
  try {
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', BAND, '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-ar', '44100', masterOut], { stdio: 'ignore', timeout: 180000 })
    const size = statSync(masterOut).size
    record('master', 'loudnorm 渲染成功', size > 100000, Math.round(size / 1024) + ' KB')
    const mastered = analyzeAudio(masterOut, { seconds: 20 })
    record('master', '母带后可测量', mastered.ok === true, mastered.ok ? 'crest=' + mastered.crestDb + ' centroid=' + mastered.fingerprint.centroidHz : mastered.error)
  } catch (error) {
    record('master', 'loudnorm 渲染成功', false, String(error.message).slice(0, 60))
  }

  // 7. 工程链路：蓝图 → 作曲 → 渲染 → 可视化 → 记谱
  applyPlan(dir, buildPlan({ title: 'E2E', genre: 'pop', bpm: 104, structure: [{ kind: 'verse', bars: 4 }, { kind: 'chorus', bars: 4 }] }))
  const project = JSON.parse(readFileSync(join(dir, '.music-hub', 'e2e', 'project.json'), 'utf8'))
  const composition = compose({ plan: project.plan })
  record('compose', '作曲输出', composition.ok === true, composition.ok ? composition.sections.length + ' 段 · ' + composition.sections.reduce((sum, section) => sum + section.melody.length, 0) + ' 旋律音' : composition.error)
  const rendered = renderCompositionAudio(composition, join(dir, '.music-hub', 'e2e'))
  record('render', '分轨渲染', rendered.ok === true && rendered.stems.length >= 4, rendered.ok ? rendered.stems.length + ' 轨 · mix ' + Math.round(rendered.mix.bytes / 1024) + 'KB' : rendered.error)
  const levels = projectLevels(dir, 'e2e', 5)
  record('levels', '工程分轨电平', levels.ok === true && levels.available === true, levels.ok ? levels.stems.map((entry) => entry.id + ':' + entry.norm).join(' ') : levels.error)
  clearVisualsCache()
  const visuals = projectVisuals(dir, 'e2e')
  record('visuals', '和弦/响度/频谱/音域', visuals.ok === true && visuals.chords.length > 0 && visuals.spectrum !== null, visuals.ok ? 'chords=' + visuals.chords.length + ' loudness=' + (visuals.loudness || []).length + ' spectrum=' + (visuals.spectrum || []).length : visuals.error)
  const xml = buildMusicXml({ composition, title: 'E2E' })
  record('score', 'MusicXML 生成', xml.ok === true, xml.ok ? xml.xml.length + ' 字符' : xml.error)
  if (xml.ok === true) {
    const svg = await renderScoreSvg(xml.xml)
    record('score', 'Verovio 渲染 SVG', svg.ok === true, svg.ok ? svg.bytes + ' B · ' + svg.pages + ' 页' : svg.error)
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}

// 8. 外部依赖探测
const matchering = probeMatchering()
record('matchering', '探测（应给出安装指引）', matchering.ok === true, matchering.available ? 'available' : matchering.reason + ' → ' + matchering.install)
const comfy = probeComfy()
record('engine', 'ComfyUI 探测', comfy.ok === true && comfy.available === false, comfy.available ? 'available' : comfy.reason)
const workflow = aceStepWorkflow({ prompt: 'test', duration: 20 })
record('engine', 'ACE-Step workflow 生成', workflow.ok === true, workflow.ok ? 'class=' + workflow.workflow['1'].class_type : workflow.error)

// 输出
const width = (value, size) => String(value).padEnd(size).slice(0, size)
console.log('\n模块'.padEnd(12) + '检查'.padEnd(28) + '结果   细节')
console.log('-'.repeat(96))
for (const row of rows) {
  console.log(width(row.module, 12) + width(row.check, 28) + width(row.pass ? 'PASS' : 'FAIL', 7) + row.detail)
}
const failed = rows.filter((row) => !row.pass)
console.log('\n' + (rows.length - failed.length) + '/' + rows.length + ' passed')
if (failed.length > 0) process.exitCode = 1
void existsSync
