// Timbre patches: the sound of a stem as data, so it can be listed, exported, imported and compared.
// Every field maps onto what the built-in synth already understands, plus per-stem sends applied
// after rendering. A patch is plain JSON: no closures, no hidden state.
import { writeFileSync } from 'node:fs'

/** The schema, in one place, so validation and docs cannot drift. */
export const PATCH_FIELDS = {
  id: 'string',
  label: 'string',
  family: 'pad|pluck|lead|bass|kit|air',
  wave: 'sine|triangle|saw|square',
  detune: 'cents (0–20)',
  gain: '0–1',
  attack: 'seconds',
  decay: 'seconds',
  sustain: '0–1',
  release: 'seconds',
  cutoff: 'Hz',
  q: 'resonance 0.5–8',
  pan: '-1..1',
  noise: '0–1 噪声层比例',
  sends: '{ reverb 0–1, delay 0–1 }',
}

function patch(input) {
  const base = {
    detune: 0, gain: 0.2, attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.15,
    cutoff: 4000, q: 0.9, pan: 0, noise: 0, sends: { reverb: 0, delay: 0 },
  }
  return Object.assign(base, input, { sends: Object.assign({ reverb: 0, delay: 0 }, input.sends || {}) })
}

/** Built-in registry: 16 patches across the families the workbench actually uses. */
export const PATCHES = {
  // --- pads (sustained harmony) ---
  'pad-warm': patch({ id: 'pad-warm', label: 'Warm Pad', labelZh: '暖色铺底', family: 'pad', wave: 'saw', detune: 6, gain: 0.16, attack: 0.06, decay: 0.22, sustain: 0.55, release: 0.35, cutoff: 2400, q: 0.9, pan: 0.18, sends: { reverb: 0.26 } }),
  'pad-glass': patch({ id: 'pad-glass', label: 'Glass Pad', labelZh: '玻璃质感铺底', family: 'pad', wave: 'triangle', detune: 9, gain: 0.13, attack: 0.12, decay: 0.3, sustain: 0.5, release: 0.5, cutoff: 5200, q: 1.4, pan: 0.28, sends: { reverb: 0.34 } }),
  'pad-dark': patch({ id: 'pad-dark', label: 'Dark Pad', labelZh: '暗色铺底', family: 'pad', wave: 'saw', detune: 4, gain: 0.18, attack: 0.2, decay: 0.4, sustain: 0.6, release: 0.6, cutoff: 1400, q: 0.8, pan: 0.1, sends: { reverb: 0.3 } }),

  // --- plucks (短促拨弦) ---
  'pluck-wood': patch({ id: 'pluck-wood', label: 'Wood Pluck', labelZh: '木吉他拨弦', family: 'pluck', wave: 'triangle', detune: 0, gain: 0.24, attack: 0.004, decay: 0.09, sustain: 0.08, release: 0.08, cutoff: 3800, q: 1.2, pan: -0.1, sends: { reverb: 0.12 } }),
  'pluck-guzheng': patch({ id: 'pluck-guzheng', label: 'Guzheng-ish Pluck', labelZh: '古筝拨弦', family: 'pluck', wave: 'saw', detune: 3, gain: 0.26, attack: 0.002, decay: 0.06, sustain: 0.12, release: 0.1, cutoff: 6200, q: 2.2, pan: -0.14, sends: { reverb: 0.18, delay: 0.05 } }),
  'pluck-koto': patch({ id: 'pluck-koto', label: 'Koto-ish Pluck', labelZh: '日本筝拨弦', family: 'pluck', wave: 'triangle', detune: 2, gain: 0.22, attack: 0.003, decay: 0.1, sustain: 0.1, release: 0.12, cutoff: 4200, q: 1.8, pan: 0.12, sends: { reverb: 0.16 } }),

  // --- leads ---
  'lead-modern': patch({ id: 'lead-modern', label: 'Modern Saw Lead', labelZh: '现代锯齿主音', family: 'lead', wave: 'saw', detune: 6, gain: 0.22, attack: 0.012, decay: 0.14, sustain: 0.62, release: 0.22, cutoff: 2600, q: 1.2, pan: 0, sends: { reverb: 0.14, delay: 0.12 } }),
  'lead-flute': patch({ id: 'lead-flute', label: 'Lead Triangle', labelZh: '三角波笛音', family: 'lead', wave: 'triangle', detune: 0, gain: 0.26, attack: 0.02, decay: 0.1, sustain: 0.75, release: 0.16, cutoff: 5200, q: 0.8, pan: 0, sends: { delay: 0.13 } }),
  'lead-dizi': patch({ id: 'lead-dizi', label: 'Dizi-ish Air Flute', labelZh: '笛子气声', family: 'air', wave: 'sine', detune: 0, gain: 0.3, attack: 0.03, decay: 0.08, sustain: 0.8, release: 0.2, cutoff: 6000, q: 0.7, pan: 0.04, noise: 0.22, sends: { reverb: 0.2, delay: 0.08 } }),
  'lead-shakuhachi': patch({ id: 'lead-shakuhachi', label: 'Shakuhachi-ish', labelZh: '尺八气声', family: 'air', wave: 'sine', detune: 0, gain: 0.28, attack: 0.05, decay: 0.12, sustain: 0.78, release: 0.26, cutoff: 3600, q: 0.6, pan: -0.06, noise: 0.3, sends: { reverb: 0.26 } }),

  // --- basses ---
  'bass-finger': patch({ id: 'bass-finger', label: 'Finger Bass', labelZh: '指弹贝斯', family: 'bass', wave: 'triangle', detune: 0, gain: 0.34, attack: 0.012, decay: 0.12, sustain: 0.7, release: 0.12, cutoff: 420, q: 0.8, pan: 0, sends: {} }),
  'bass-sine': patch({ id: 'bass-sine', label: 'Sub Sine', labelZh: '正弦低音', family: 'bass', wave: 'sine', detune: 0, gain: 0.38, attack: 0.01, decay: 0.1, sustain: 0.85, release: 0.1, cutoff: 260, q: 0.7, pan: 0, sends: {} }),
  'bass-picked': patch({ id: 'bass-picked', label: 'Picked Bass', labelZh: '拨片贝斯', family: 'bass', wave: 'saw', detune: 0, gain: 0.3, attack: 0.006, decay: 0.16, sustain: 0.5, release: 0.1, cutoff: 900, q: 1.4, pan: 0.02, sends: {} }),

  // --- kits / air ---
  'kit-tight': patch({ id: 'kit-tight', label: 'Tight Kit', labelZh: '紧致鼓组', family: 'kit', wave: 'sine', detune: 0, gain: 0.5, attack: 0.001, decay: 0.05, sustain: 0, release: 0.05, cutoff: 9000, q: 0.6, pan: 0, sends: {} }),
  'kit-roomy': patch({ id: 'kit-roomy', label: 'Roomy Kit', labelZh: '宽松鼓组', family: 'kit', wave: 'sine', detune: 0, gain: 0.46, attack: 0.002, decay: 0.08, sustain: 0, release: 0.08, cutoff: 7000, q: 0.6, pan: 0, sends: { reverb: 0.2 } }),
  'air-breath': patch({ id: 'air-breath', label: 'Breath Layer', labelZh: '呼吸气声', family: 'air', wave: 'sine', detune: 0, gain: 0.12, attack: 0.08, decay: 0.3, sustain: 0.4, release: 0.4, cutoff: 7000, q: 0.5, pan: 0.1, noise: 0.7, sends: { reverb: 0.3 } }),
}

export const PATCH_IDS = Object.keys(PATCHES)

export function listPatches() {
  return PATCH_IDS.map((id) => {
    const entry = PATCHES[id]
    return { id, label: entry.label, labelZh: entry.labelZh || entry.label, family: entry.family, wave: entry.wave, cutoff: entry.cutoff, sends: entry.sends }
  })
}

export function getPatch(id) {
  return PATCHES[String(id)] === undefined ? null : PATCHES[String(id)]
}

/** Validate a patch object; returns {ok, errors}. */
export function validatePatch(value) {
  const errors = []
  if (value === null || typeof value !== 'object') return { ok: false, errors: ['不是对象'] }
  for (const field of ['id', 'label', 'family']) {
    if (typeof value[field] !== 'string' || value[field].trim() === '') errors.push('缺少 ' + field)
  }
  if (['sine', 'triangle', 'saw', 'square'].includes(value.wave) !== true) errors.push('wave 必须是 sine/triangle/saw/square')
  for (const [field, range] of Object.entries({ gain: [0, 1], sustain: [0, 1], release: [0, 5], attack: [0, 5], cutoff: [40, 18000], pan: [-1, 1], noise: [0, 1] })) {
    const number = Number(value[field])
    if (!Number.isFinite(number) || number < range[0] || number > range[1]) errors.push(field + ' 越界：' + String(value[field]))
  }
  if (value.sends !== null && typeof value.sends === 'object') {
    for (const band of ['reverb', 'delay']) {
      const number = Number(value.sends[band])
      if (!Number.isFinite(number) || number < 0 || number > 1) errors.push('sends.' + band + ' 越界')
    }
  }
  return { ok: errors.length === 0, errors }
}

/** Import a patch (from JSON), validating and normalising it. */
export function importPatch(value) {
  const check = validatePatch(value)
  if (check.ok !== true) return { ok: false, errors: check.errors }
  return { ok: true, patch: patch(Object.assign({}, value, { id: String(value.id), label: String(value.label), family: String(value.family) })) }
}

export function exportPatch(id) {
  const entry = getPatch(id)
  if (entry === null) return { ok: false, error: '未知 patch：' + String(id) }
  return { ok: true, patch: entry, json: JSON.stringify(entry, null, 2) }
}

export function writePatchFile(path, id) {
  const exported = exportPatch(id)
  if (exported.ok !== true) return exported
  writeFileSync(path, exported.json, 'utf8')
  return { ok: true, file: path, bytes: Buffer.byteLength(exported.json, 'utf8') }
}

/** Resolve a stem's patch from a composition, with a safe fallback. */
export function patchForStem(stem, composition) {
  const map = composition !== null && composition !== undefined && composition.patches !== null && typeof composition.patches === 'object' ? composition.patches : null
  const id = map !== null && typeof map[stem] === 'string' ? map[stem] : null
  if (id !== null && getPatch(id) !== null) return getPatch(id)
  const fallback = { chords: 'pad-warm', bass: 'bass-finger', melody: 'lead-modern', counter: 'lead-modern', drums: 'kit-tight' }
  return getPatch(fallback[stem] || 'pad-warm')
}

export function renderPatchList(patches) {
  const list = Array.isArray(patches) ? patches : listPatches()
  const lines = ['# 音色 patch · ' + String(list.length) + ' 个', '']
  lines.push('| id | 名称 | 族 | 波形 | 滤波 | 发送 |')
  lines.push('| --- | --- | --- | --- | --- | --- |')
  for (const entry of list) {
    lines.push('| ' + entry.id + ' | ' + entry.label + ' | ' + entry.family + ' | ' + entry.wave + ' | ' + String(entry.cutoff) + ' Hz | ' + (entry.sends.reverb > 0 ? 'reverb ' + String(entry.sends.reverb) : '') + (entry.sends.delay > 0 ? ' delay ' + String(entry.sends.delay) : '') + ' |')
  }
  return lines.join('\n')
}
