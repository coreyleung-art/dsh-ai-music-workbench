// 节拍器点击音：生成一段真实 WAV（16-bit 单声道），可试听、可用单测断言波形。
// 这样"听不到"就不再是黑盒：同样的字节既走 <audio> 播放，也能落盘给人听、给测试验。

const SAMPLE_RATE = 44100
const CLICK_MS = 30

function writeString(buffer, offset, text) {
  for (let index = 0; index < text.length; index += 1) buffer.writeUInt8(text.charCodeAt(index), offset + index)
}

function parseMeter(meterId) {
  const match = typeof meterId === 'string' ? meterId.match(/^(\d+)\/(\d+)$/) : null
  const beats = match ? Number(match[1]) : 4
  const unit = match ? Number(match[2]) : 4
  return { beats: beats > 0 ? beats : 4, unit: unit > 0 ? unit : 4 }
}

/**
 * @param {{bpm?:number, meter?:string, bars?:number, accent?:boolean, gapBeats?:number}} options
 * @returns {{ok:true, buffer:Buffer, samples:number, sampleRate:number, seconds:number, beats:number, bpm:number} | {ok:false, error:string}}
 */
export function buildClickWav(options) {
  const input = options || {}
  const bpm = Number(input.bpm)
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 300) return { ok: false, error: 'BPM 需在 30–300 之间' }
  const bars = Number(input.bars)
  if (!Number.isFinite(bars) || bars < 1 || bars > 64) return { ok: false, error: '小节数需在 1–64 之间' }
  const { beats, unit } = parseMeter(input.meter)
  const accent = input.accent !== false
  const gapBeats = Number(input.gapBeats)
  if (Number.isFinite(gapBeats) && (gapBeats < 0 || gapBeats > 8)) return { ok: false, error: '结尾留空需在 0–8 拍之间' }
  const gap = Number.isFinite(gapBeats) ? gapBeats : 0

  const secondsPerBeat = (60 / bpm) * (4 / unit)
  const totalBeats = Math.round(bars * beats)
  const seconds = (totalBeats + gap) * secondsPerBeat
  const samples = Math.round(seconds * SAMPLE_RATE)
  const dataBytes = samples * 2
  const buffer = Buffer.alloc(44 + dataBytes)

  writeString(buffer, 0, 'RIFF')
  buffer.writeUInt32LE(36 + dataBytes, 4)
  writeString(buffer, 8, 'WAVE')
  writeString(buffer, 12, 'fmt ')
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(SAMPLE_RATE, 24)
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  writeString(buffer, 36, 'data')
  buffer.writeUInt32LE(dataBytes, 40)

  const clickSamples = Math.round((CLICK_MS / 1000) * SAMPLE_RATE)
  for (let beatIndex = 0; beatIndex < totalBeats; beatIndex += 1) {
    const startSample = Math.round(beatIndex * secondsPerBeat * SAMPLE_RATE)
    const isDownbeat = beatIndex % beats === 0
    const amplitude = accent === true && isDownbeat === true ? 0.85 : 0.5
    const frequency = accent === true && isDownbeat === true ? 1568 : 1046
    for (let index = 0; index < clickSamples; index += 1) {
      const position = startSample + index
      if (position >= samples) break
      const t = index / SAMPLE_RATE
      // 指数衰减包络，避免爆音
      const envelope = Math.exp(-28 * t)
      const value = Math.sin(2 * Math.PI * frequency * t) * envelope * amplitude
      const clamped = Math.max(-1, Math.min(1, value))
      buffer.writeInt16LE(Math.round(clamped * 32767), 44 + position * 2)
    }
  }

  return { ok: true, buffer, samples, sampleRate: SAMPLE_RATE, seconds, beats: totalBeats, gapBeats: gap, bpm }
}

/** 只算时长，给 UI 显示与校验用 */
export function clickSeconds(bpm, meter, bars) {
  const { beats, unit } = parseMeter(meter)
  const tempo = Number(bpm)
  if (!Number.isFinite(tempo) || tempo <= 0) return 0
  return Math.round(bars) * beats * (60 / tempo) * (4 / unit)
}
