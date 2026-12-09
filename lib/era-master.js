// 年代音色：把 eras.js 的 recording 参数真正作用到混音上。
// 自包含实现（不依赖 dsp 的其它函数），每一步都能单独测量。
const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

/** 一阶低通（原地）。 */
function onePoleLowpass(channel, cutoffHz, sampleRate) {
  const coefficient = Math.exp((-2 * Math.PI * cutoffHz) / sampleRate)
  let previous = 0
  for (let index = 0; index < channel.length; index += 1) {
    previous = channel[index] * (1 - coefficient) + previous * coefficient
    channel[index] = previous
  }
}

function peakOf(channelA, channelB) {
  let peak = 0
  for (let index = 0; index < channelA.length; index += 1) {
    peak = Math.max(peak, Math.abs(channelA[index]), Math.abs(channelB[index]))
  }
  return peak
}

function rmsOf(channelA, channelB) {
  let total = 0
  for (let index = 0; index < channelA.length; index += 1) total += channelA[index] * channelA[index] + channelB[index] * channelB[index]
  return Math.sqrt(total / Math.max(1, channelA.length * 2))
}

/**
 * @param {{left:Float32Array, right:Float32Array}} buffer 就地修改
 * @param {{tape:number,hiss:number,brickwall:number,gatedReverb:number,dry:number,saturation:number,mono?:boolean}} recording
 * @param {number} sampleRate
 */
export function applyEraCharacter(buffer, recording, sampleRate) {
  const left = buffer && buffer.left
  const right = buffer && buffer.right
  if (!left || !right || typeof left.length !== 'number') return { ok: false, error: '需要 {left,right} 缓冲区。' }
  const rate = Number(sampleRate) || 44100
  const rec = recording || {}
  const tape = clamp(Number(rec.tape) || 0, 0, 1)
  const hiss = clamp(Number(rec.hiss) || 0, 0, 1)
  const brickwall = clamp(Number(rec.brickwall) || 0, 0, 1)
  const gated = clamp(Number(rec.gatedReverb) || 0, 0, 1)
  const saturation = clamp(Number(rec.saturation) || 0, 0, 1)
  const dry = Number.isFinite(Number(rec.dry)) ? clamp(Number(rec.dry), 0, 1) : 0.5
  const applied = []
  const peakBefore = peakOf(left, right)

  // 1. 磁带：饱和（tanh 软削）+ 高频衰减
  if (tape > 0.05) {
    const drive = 1 + saturation * tape * 1.8
    for (let index = 0; index < left.length; index += 1) {
      left[index] = Math.tanh(left[index] * drive)
      right[index] = Math.tanh(right[index] * drive)
    }
    applied.push('saturate ×' + drive.toFixed(2))
    const cutoff = clamp(16000 - tape * 7000, 4000, 20000)
    onePoleLowpass(left, cutoff, rate)
    onePoleLowpass(right, cutoff, rate)
    applied.push('tape rolloff ' + Math.round(cutoff) + ' Hz')
  }

  // 2. 门限混响：短衰减 + 低干湿，近似 80s gated reverb
  if (gated > 0.1) {
    const mix = Math.min(0.5, gated * 0.4)
    const delay = Math.round(rate * 0.045)
    for (let index = delay; index < left.length; index += 1) {
      left[index] += left[index - delay] * mix
      right[index] += right[index - delay] * mix * 0.9
    }
    applied.push('gated reverb ' + Math.round(mix * 100) + '%')
  }

  // 3. 干声：dry 高时压掉空间感（用轻微高通近似）
  if (dry > 0.6) {
    const keep = 1 - (dry - 0.6) * 0.8
    onePoleLowpass(left, 14000 + keep * 4000, rate)
    onePoleLowpass(right, 14000 + keep * 4000, rate)
    applied.push('dry ' + dry.toFixed(2))
  }

  // 4. 响度墙：软限幅 + 提升
  if (brickwall > 0.2) {
    const ceiling = 0.89
    const drive = 1 + brickwall * 3
    for (let index = 0; index < left.length; index += 1) {
      left[index] = clamp(Math.tanh(left[index] * drive) * 0.95, -ceiling, ceiling)
      right[index] = clamp(Math.tanh(right[index] * drive) * 0.95, -ceiling, ceiling)
    }
    applied.push('brickwall soft-limit ×' + drive.toFixed(1))
  }

  // 5. 底噪：磁带噪声
  if (hiss > 0.02) {
    let seed = 123456789
    const random = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed / 0x7fffffff) * 2 - 1 }
    const level = hiss * 0.006
    for (let index = 0; index < left.length; index += 1) {
      const noise = random() * level
      left[index] += noise
      right[index] += noise
    }
    applied.push('hiss floor')
  }

  // 6. 单声道
  if (rec.mono === true) {
    for (let index = 0; index < left.length; index += 1) {
      const mid = (left[index] + right[index]) / 2
      left[index] = mid
      right[index] = mid
    }
    applied.push('mono')
  }

  // 7. 收尾：归一到 -1 dBFS（避免削波）
  const peak = peakOf(left, right)
  const gain = peak > 1e-9 ? Math.min(1, 0.891 / peak) : 1
  if (gain !== 1) {
    for (let index = 0; index < left.length; index += 1) {
      left[index] *= gain
      right[index] *= gain
    }
  }
  return {
    ok: true,
    applied,
    peakBefore: Math.round(peakBefore * 1000) / 1000,
    peakAfter: Math.round(peakOf(left, right) * 1000) / 1000,
    crestAfter: Math.round(20 * Math.log10((peakOf(left, right) || 1e-9) / Math.max(1e-9, rmsOf(left, right))) * 10) / 10,
  }
}

/** 只在混响之前用：dry 越高，整体空间感越小。 */
export function eraReverbScale(recording) {
  const dry = Number((recording || {}).dry)
  if (!Number.isFinite(dry)) return 1
  return clamp(1.35 - dry, 0.25, 1.4)
}
