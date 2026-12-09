// 外部引擎桥：本机跑不动的生成模型（ACE-Step / YuE 这类）交给外部引擎。
// 这里只做三件事：探测 ComfyUI、生成 ACE-Step 的 API 格式 workflow、提交并给 runId。
// 不下载模型、不管理 Docker——那是用户的机器。
import { execFileSync } from 'node:child_process'

export const DEFAULT_COMFY = 'http://127.0.0.1:8188'

export const ENGINE_INFO = {
  'ace-step': {
    name: 'ACE-Step',
    license: 'Apache-2.0（可商用）',
    homepage: 'https://github.com/ace-step/ACE-Step',
    comfySupport: 'ComfyUI 原生节点（ComfyUI-Manager 可装）',
    note: '文/词 → 完整音乐；本机 4GB 显存跑不动，需要外部 GPU 机器或云端。',
  },
  yue: {
    name: 'YuE',
    license: 'Apache-2.0（2025-01 起）',
    homepage: 'https://github.com/multimodal-art-projection/YuE',
    comfySupport: '社区节点',
    note: '歌词 → 带唱整曲；同样需要大显存。',
  },
  'basic-pitch': {
    name: 'Basic Pitch（Spotify）',
    license: 'Apache-2.0',
    pip: 'python -m pip install basic-pitch onnxruntime',
    note: '多音乐器/伴奏 → MIDI。单音哼唱用内置 YIN，不需要它。',
  },
}

function requestJson(url, options) {
  const input = options || {}
  try {
    const body = input.body === undefined ? undefined : JSON.stringify(input.body)
    const args = ['-sS', '--max-time', String(input.timeout || 10), '-X', String(input.method || 'GET')]
    if (body !== undefined) args.push('-H', 'Content-Type: application/json', '--data-binary', body)
    args.push(url)
    const output = execFileSync('curl.exe', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: (input.timeout || 10) * 1000 + 2000 })
    return { ok: true, json: output.trim() === '' ? null : JSON.parse(output), raw: output }
  } catch (error) {
    const message = String(error && (error.stderr || error.message) || error)
    return { ok: false, error: message.split('\n')[0] }
  }
}

/** 探测 ComfyUI 是否可用。 */
export function probeComfy(baseUrl) {
  const url = String(baseUrl || DEFAULT_COMFY)
  const result = requestJson(url.replace(/\/+$/, '') + '/system_stats', { timeout: 6 })
  if (result.ok !== true) {
    return {
      ok: true,
      available: false,
      url,
      reason: 'unreachable',
      hint: '启动 ComfyUI（默认 127.0.0.1:8188）后重试；插件不会替你拉起它。',
    }
  }
  const stats = result.json || {}
  const devices = Array.isArray(stats.devices) ? stats.devices : []
  return {
    ok: true,
    available: true,
    url,
    devices: devices.map((device) => ({ name: device.name, type: device.type, vramTotal: device.vram_total, vramFree: device.vram_free })),
    system: stats.system || null,
  }
}

/** 探测 Basic Pitch（Python 包）是否可用。 */
export function probeBasicPitch() {
  for (const candidate of ['python', 'python3', 'py']) {
    try {
      execFileSync(candidate, ['-c', 'import basic_pitch; print("ok")'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 20000 })
      return { ok: true, available: true, python: candidate, info: ENGINE_INFO['basic-pitch'], note: '用于多音转录；单音哼唱请用 intake topic=humming 的内置 YIN。' }
    } catch (error) {
      const message = String(error && error.message ? error.message : error)
      if (/ENOENT|not recognized|找不到/i.test(message)) continue
      return { ok: true, available: false, python: candidate, reason: 'missing-package', install: ENGINE_INFO['basic-pitch'].pip, info: ENGINE_INFO['basic-pitch'] }
    }
  }
  return { ok: true, available: false, reason: 'missing-python', install: '先装 Python，再：' + ENGINE_INFO['basic-pitch'].pip, info: ENGINE_INFO['basic-pitch'] }
}

/**
 * 生成 ACE-Step 的 ComfyUI API 格式 workflow。
 * 节点 id 用字符串，值里只有 input 与 class_type——这是 ComfyUI /prompt 的格式。
 */
export function aceStepWorkflow(options) {
  const input = options || {}
  const prompt = String(input.prompt || '')
  if (prompt === '') return { ok: false, error: '需要 prompt（风格/乐器/情绪的英文或中文描述）。' }
  const seconds = Math.max(10, Math.min(600, Number(input.duration) || 30))
  const seed = Number.isFinite(Number(input.seed)) ? Math.floor(Number(input.seed)) : 42
  const lyrics = String(input.lyrics || '')
  const workflow = {
    '1': {
      class_type: 'ACEStepPipeline',
      inputs: {
        prompt,
        lyrics,
        duration: seconds,
        infer_step: Number(input.steps) || 60,
        guidance_scale: Number(input.guidance) || 15,
        seed,
        sampler_type: String(input.sampler || 'euler'),
        save_path: String(input.savePath || 'output'),
      },
    },
  }
  return {
    ok: true,
    workflow,
    summary: { prompt, lyrics: lyrics === '' ? '(纯器乐)' : lyrics.slice(0, 40), seconds, seed },
    note: '这是 API 格式（class_type + inputs），可直接 POST 到 /prompt；节点名按 ACE-Step 的 ComfyUI 节点填，具体字段名以你装的节点版本为准。',
  }
}

/**
 * 提交 workflow 到 ComfyUI，返回 prompt_id（ComfyUI 里叫 prompt_id，等价于一次 run）。
 */
export function submitWorkflow(workflow, options) {
  const input = options || {}
  const url = String(input.baseUrl || DEFAULT_COMFY)
  if (workflow === null || typeof workflow !== 'object') return { ok: false, error: '需要 workflow 对象。' }
  const probe = probeComfy(url)
  if (probe.available !== true) {
    return { ok: false, error: 'ComfyUI 不可达：' + url, hint: probe.hint, probe }
  }
  const response = requestJson(url.replace(/\/+$/, '') + '/prompt', { method: 'POST', body: { prompt: workflow, client_id: 'ai-music-workbench' }, timeout: 30 })
  if (response.ok !== true) return { ok: false, error: '提交失败：' + String(response.error || ''), probe }
  const payload = response.json || {}
  return {
    ok: true,
    promptId: payload.prompt_id || null,
    number: payload.number === undefined ? null : payload.number,
    url,
    note: '提交成功；产物由 ComfyUI 写在它自己的 output 目录，本插件不复制。',
  }
}

export function renderEngineReport(report) {
  if (report === null || report === undefined || report.ok !== true) return '# 外部引擎\n\n❌ ' + String((report && report.error) || '没有结果')
  if (report.available === false) {
    return ['# 外部引擎 · 未就绪', '', '- ComfyUI：' + String(report.url || DEFAULT_COMFY) + ' 不可达', '- ' + String(report.hint || ''), '', '> 生成模型不在这个插件里跑：4GB 显存跑不动 ACE-Step。'].join('\n')
  }
  if (report.workflow !== undefined) {
    const summary = report.summary || {}
    return ['# ACE-Step workflow', '', '- prompt：' + String(summary.prompt), '- 歌词：' + String(summary.lyrics), '- 时长：' + String(summary.seconds) + 's · seed ' + String(summary.seed), '', '```json', JSON.stringify(report.workflow, null, 2).slice(0, 900), '```', '', '> ' + String(report.note || '')].join('\n')
  }
  if (report.promptId !== undefined) {
    return ['# 已提交到 ComfyUI', '', '- prompt_id：`' + String(report.promptId) + '`', '- 地址：' + String(report.url), '', '> ' + String(report.note || '')].join('\n')
  }
  return '# 外部引擎\n\n' + JSON.stringify(report, null, 2)
}
