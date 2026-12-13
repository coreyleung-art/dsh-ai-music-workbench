// Basic Pitch 转录适配：用 py -3.11 调用官方 CLI（TF 或 ONNX 后端），解析音符事件。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'

export const DEFAULT_BP_MODEL = 'F:/AI-Music-Hub/models/basic-pitch/nmp.onnx'

function tryRun(command, args, options) {
  return execFileSync(command, args, Object.assign({ encoding: 'utf8', timeout: 300000, env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', TF_CPP_MIN_LOG_LEVEL: '3' }) }, options || {}))
}

/** 探测：py -3.11 里有没有 basic_pitch。 */
export function probeBasicPitch() {
  const report = { ok: true, python: 'py -3.11', ready: false, version: '', onnx: false, notes: [] }
  try {
    const out = tryRun('py', ['-3.11', '-c', 'import basic_pitch; print(getattr(basic_pitch, "__version__", "unknown"))'], { timeout: 60000 })
    report.version = String(out).trim()
    report.ready = true
  } catch {
    report.notes.push('Python 3.11 环境里没有 basic-pitch（winget install Python.Python.3.11；py -3.11 -m pip install basic-pitch）')
  }
  try {
    tryRun('py', ['-3.11', '-c', 'import onnxruntime; print(onnxruntime.__version__)'], { timeout: 60000 })
    report.onnx = true
  } catch {
    report.notes.push('未装 onnxruntime：ONNX 后端不可用（pip install onnxruntime）')
  }
  return report
}

/**
 * 转录一段音频。
 * @param {{audio:string, outDir?:string, onnx?:boolean, modelPath?:string, tempo?:number, minLength?:number}} args
 */
export function transcribe(args) {
  const input = args || {}
  const audio = String(input.audio || '')
  if (audio === '' || existsSync(audio) === false) return { ok: false, error: '找不到音频：' + audio }
  const probe = probeBasicPitch()
  if (probe.ready !== true) return { ok: false, error: probe.notes.join('；'), probe }

  const outDir = String(input.outDir || join(audio, '..', 'basic-pitch'))
  mkdirSync(outDir, { recursive: true })
  const cli = ['-3.11', '-m', 'basic_pitch.predict', outDir, audio, '--save-midi', '--save-note-events', '--midi-tempo', String(Number(input.tempo) || 100), '--minimum-note-length', String(Number(input.minLength) || 60)]
  if (input.onnx === true && probe.onnx === true) {
    const model = String(input.modelPath || DEFAULT_BP_MODEL)
    if (existsSync(model)) cli.push('--model-serialization', 'onnx', '--model-path', model)
  }

  try {
    tryRun('py', cli)
  } catch (error) {
    return { ok: false, error: '转录失败：' + String(error instanceof Error ? error.message : error).slice(0, 300), probe }
  }

  const files = readdirSync(outDir)
  const csvName = files.find((name) => name.endsWith('.csv'))
  const midName = files.find((name) => name.endsWith('.mid'))
  const notes = []
  if (csvName !== undefined) {
    const lines = readFileSync(join(outDir, csvName), 'utf8').split(/\r?\n/).filter((line) => line.trim() !== '')
    for (const line of lines.slice(1)) {
      const cells = line.split(',')
      const start = Number(cells[0])
      const end = Number(cells[1])
      const midi = Number(cells[2])
      if (!Number.isFinite(start) || !Number.isFinite(midi)) continue
      notes.push({ start: Math.round(start * 100) / 100, end: Math.round(end * 100) / 100, midi, velocity: Number(cells[3]) || 0 })
    }
  }
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  for (const note of notes) note.name = NAMES[((note.midi % 12) + 12) % 12] + String(Math.floor(note.midi / 12) - 1)
  notes.sort((a, b) => a.start - b.start)

  return {
    ok: true,
    engine: 'basic-pitch',
    backend: cli.includes('--model-serialization') ? 'onnx' : 'tf',
    source: audio,
    outDir,
    midi: midName === undefined ? '' : join(outDir, midName),
    csv: csvName === undefined ? '' : join(outDir, csvName),
    noteCount: notes.length,
    notes: notes.slice(0, 128),
    noteText: notes.map((note) => note.name + '@' + note.start + 's').join(' '),
    probe,
  }
}
