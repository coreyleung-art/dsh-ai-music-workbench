// Matchering 参考母带：把成品的响度与频谱"匹配到一首参考曲"。
// 走 Python sidecar（MIT/Apache-2.0，CPU 可跑），不带原生二进制进插件；
// 没装就返回安装指引，不崩、不假装能做。
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'

const PYTHON_CANDIDATES = ['python', 'python3', 'py']

export const MATCHERING_INFO = {
  name: 'Matchering',
  license: 'MIT / Apache-2.0',
  homepage: 'https://github.com/sergree/matchering',
  install: 'python -m pip install matchering',
}

function runPython(args, options) {
  const input = options || {}
  for (const candidate of PYTHON_CANDIDATES) {
    try {
      const output = execFileSync(candidate, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: Number(input.timeout) || 15000 })
      return { ok: true, output, python: candidate }
    } catch (error) {
      const message = String(error && error.message ? error.message : error)
      if (/ENOENT|not recognized|找不到/i.test(message)) continue
      return { ok: false, error: message, python: candidate, stderr: error && error.stderr ? String(error.stderr) : '' }
    }
  }
  return { ok: false, error: '找不到 python 可执行文件（试过 python / python3 / py）。' }
}

/** 探测 Matchering 是否可用。只读，不安装。 */
export function probeMatchering() {
  const probe = runPython(['-c', 'import matchering, sys; print("ok")'], { timeout: 20000 })
  if (probe.ok !== true) {
    const missingPython = /找不到 python/.test(String(probe.error || ''))
    return {
      ok: true,
      available: false,
      python: probe.python || null,
      reason: missingPython ? 'missing-python' : 'missing-package',
      install: missingPython ? '先安装 Python 3.9+，然后 python -m pip install matchering' : MATCHERING_INFO.install,
      error: probe.error,
      info: MATCHERING_INFO,
    }
  }
  const version = runPython(['-c', 'import matchering; print(getattr(matchering, "__version__", "unknown"))'], { timeout: 15000 })
  return {
    ok: true,
    available: true,
    install: MATCHERING_INFO.install,
    python: probe.python,
    version: version.ok === true ? String(version.output).trim() : 'unknown',
    info: MATCHERING_INFO,
    note: 'Matchering 在 CPU 上跑，几十秒一首；它匹配的是响度与频谱，不是"编曲风格"。',
  }
}

/**
 * 用参考曲把目标曲母带成同一响度/频谱。
 * @param {{target:string, reference:string, out:string}} options
 */
export function matchMaster(options) {
  const input = options || {}
  const target = String(input.target || '')
  const reference = String(input.reference || '')
  const out = String(input.out || '')
  if (target === '' || reference === '' || out === '') return { ok: false, error: '需要 target / reference / out 三个路径。' }
  if (existsSync(target) === false) return { ok: false, error: '找不到目标音频：' + target }
  if (existsSync(reference) === false) return { ok: false, error: '找不到参考音频：' + reference }
  const probe = probeMatchering()
  if (probe.available !== true) {
    return { ok: false, error: 'Matchering 未安装。', install: probe.install, probe }
  }
  mkdirSync(dirname(out), { recursive: true })
  // 一次性脚本：matchering 的 Python API 是 process(target, reference, results)
  const script = [
    'import sys',
    'import matchering as mg',
    'mg.log(warning_handler=lambda message: None)',
    'mg.process(',
    '  target=sys.argv[1],',
    '  reference=sys.argv[2],',
    '  results=[mg.pcm24(sys.argv[3])],',
    ')',
    'print("done")',
  ].join('\n')
  const run = runPython(['-c', script, target, reference, out], { timeout: Number(input.timeoutMs) || 600000 })
  if (run.ok !== true) {
    return { ok: false, error: 'Matchering 执行失败：' + String(run.error || ''), stderr: run.stderr || '', install: probe.install }
  }
  if (existsSync(out) === false) return { ok: false, error: 'Matchering 报告完成但没有生成文件：' + out }
  return {
    ok: true,
    out,
    target,
    reference,
    python: probe.python,
    note: '输出是 24-bit PCM WAV；它按参考曲的响度与频谱做匹配，不改变编曲。',
  }
}

/** ffprobe 读响度，用于对比"匹配前后"。 */
export function loudnessOf(path) {
  try {
    const output = execFileSync('ffmpeg', ['-hide_banner', '-i', String(path), '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 })
    return { ok: true }
  } catch (error) {
    // ffmpeg 把统计写到 stderr，退出码非 0 也可能是正常的
    const stderr = String((error && (error.stderr || error.message)) || '')
    const match = /I:\s*(-?\d+\.\d+)\s*LUFS/.exec(stderr)
    return match === null ? { ok: false, error: '没读到响度' } : { ok: true, integratedLufs: Number(match[1]) }
  }
}

export function renderMatchering(report) {
  if (report === null || report === undefined) return '—'
  if (report.available === false) {
    return ['# 参考母带 · 未就绪', '', '- 状态：Matchering 未安装', '- 原因：' + String(report.reason || ''), '- 安装：`' + String(report.install) + '`', '', '> 装上之后 `mix topic=match` 就能用；没装时不会崩，只是明确告诉你缺什么。'].join('\n')
  }
  if (report.ok !== true) return '# 参考母带\n\n❌ ' + String(report.error || '失败') + (report.install ? '\n\n安装：`' + report.install + '`' : '')
  return ['# 参考母带已完成', '', '- 输出：`' + String(report.out) + '`', '- 参考：`' + String(report.reference) + '`', '- Python：' + String(report.python), '', '> ' + String(report.note || '')].join('\n')
}

/** 插件根目录下的工作目录，给 mux 用。 */
export function defaultOutPath(projectDir, slug) {
  return join(projectDir, '.music-hub', String(slug || 'project'), 'mastered.wav')
}
