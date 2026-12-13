// ACE-Step 1.5 适配层：探测 Python / diffusers / 权重目录，并调用 tools/ace_step_run.py 真出音频。
import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const DEFAULT_MODEL_DIR = 'F:/AI-Music-Hub/models/ace-step-v15-xl-turbo'
export const DEFAULT_PY = 'python'

function run(command, args, options) {
  return execFileSync(command, args, Object.assign({ encoding: 'utf8', timeout: 120000 }, options || {}))
}

/** 探测：python 能否 import diffusers 的 AceStepPipeline，权重目录是否完整。 */
export function probeAceStep(options) {
  const modelDir = resolve(options && options.modelDir ? options.modelDir : process.env.ACE_STEP_MODEL || DEFAULT_MODEL_DIR)
  const python = (options && options.python) || process.env.ACE_STEP_PYTHON || DEFAULT_PY
  const report = { ok: true, python, modelDir, pythonReady: false, modelReady: false, notes: [] }

  try {
    const version = run(python, ['-c', 'import sys; print(sys.version.split()[0])']).trim()
    report.pythonVersion = version
    report.pythonReady = true
  } catch {
    report.notes.push('找不到可用的 python')
    return report
  }

  try {
    const out = run(python, ['-c', 'import torch, diffusers; from diffusers import AceStepPipeline; print(torch.__version__, diffusers.__version__)'])
    report.torchDiffusers = out.trim()
    report.pipelineReady = true
  } catch (error) {
    report.pipelineReady = false
    report.notes.push('diffusers 里没有 AceStepPipeline 或 torch 缺失')
  }

  const indexFile = join(modelDir, 'model_index.json')
  report.modelReady = existsSync(indexFile)
  if (report.modelReady) {
    let bytes = 0
    try {
      bytes = statSync(join(modelDir, 'transformer')).isDirectory() ? 1 : 0
    } catch { bytes = 0 }
    report.notes.push(bytes === 1 ? '权重目录结构完整' : '权重目录可能不完整')
  } else {
    report.notes.push('权重未下载：' + modelDir)
  }

  report.available = report.pythonReady === true && report.pipelineReady === true && report.modelReady === true
  report.install = [
    'python -m pip install -i https://pypi.tuna.tsinghua.edu.cn/simple torch --index-url https://download.pytorch.org/whl/cpu',
    'python -m pip install -i https://pypi.tuna.tsinghua.edu.cn/simple diffusers transformers accelerate safetensors soundfile',
    'node tools/fetch-ace-step.mjs   # 从 hf-mirror 下载权重到 F:/AI-Music-Hub/models/ace-step-v15-xl-turbo',
  ]
  return report
}

/**
 * 生成一段音频。
 * @returns {{ok:boolean, out?:string, seconds?:number, error?:string, command?:string}}
 */
export function aceStepGenerate(args) {
  const input = args || {}
  const probe = probeAceStep({ modelDir: input.modelDir, python: input.python })
  if (probe.available !== true) {
    return { ok: false, error: 'ACE-Step 未就绪：' + probe.notes.join('；'), probe }
  }
  const script = join(HERE, '..', 'tools', 'ace_step_run.py')
  const out = String(input.out || '')
  if (out === '') return { ok: false, error: '需要 out 输出路径' }
  const cli = [
    script,
    '--model', probe.modelDir,
    '--prompt', String(input.prompt || 'warm city pop, female vocal, mellow'),
    '--out', out,
    '--duration', String(Math.max(4, Math.min(240, Number(input.duration) || 10))),
    '--steps', String(Math.max(4, Math.min(50, Number(input.steps) || 8))),
    '--seed', String(Number(input.seed) || 42),
  ]
  if (typeof input.lyrics === 'string' && input.lyrics.trim() !== '') cli.push('--lyrics', input.lyrics)
  if (typeof input.keyscale === 'string' && input.keyscale.trim() !== '') cli.push('--keyscale', input.keyscale)

  try {
    const raw = run(probe.python, cli, { timeout: Number(input.timeoutMs) || 45 * 60 * 1000, maxBuffer: 8 * 1024 * 1024 })
    const lines = String(raw).trim().split('\n')
    const last = lines[lines.length - 1]
    const parsed = JSON.parse(last)
    return Object.assign({ ok: parsed.ok === true }, parsed, { probe })
  } catch (error) {
    return { ok: false, error: '推理失败：' + String(error instanceof Error ? error.message : error).slice(0, 400), probe }
  }
}

export function createAceStepRunner() {
  return { probe: probeAceStep, generate: aceStepGenerate }
}
