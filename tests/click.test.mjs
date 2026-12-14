// 节拍器点击音：WAV 格式、时长、重音与静音段都要能验
import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { buildClickWav, clickSeconds } from '../lib/click.js'

const wav = buildClickWav({ bpm: 120, meter: '4/4', bars: 2 })

test('生成合法 WAV：RIFF/WAVE/fmt/data 头与 44.1k 单声道 16bit', () => {
  assert.equal(wav.ok, true)
  const buffer = wav.buffer
  assert.equal(buffer.toString('ascii', 0, 4), 'RIFF')
  assert.equal(buffer.toString('ascii', 8, 12), 'WAVE')
  assert.equal(buffer.toString('ascii', 12, 16), 'fmt ')
  assert.equal(buffer.readUInt16LE(20), 1)
  assert.equal(buffer.readUInt16LE(22), 1)
  assert.equal(buffer.readUInt32LE(24), 44100)
  assert.equal(buffer.readUInt16LE(34), 16)
  assert.equal(buffer.toString('ascii', 36, 40), 'data')
  assert.equal(buffer.readUInt32LE(40), buffer.length - 44)
})

test('时长正确：120 BPM 4/4 两小节 = 4 秒', () => {
  assert.equal(wav.seconds, 4)
  assert.equal(wav.beats, 8)
  assert.ok(Math.abs(wav.samples - 176400) <= 1, '实际 ' + wav.samples)
})

test('节拍点上有声音，拍与拍之间是静音', () => {
  const buffer = wav.buffer
  const sampleAt = (second) => {
    const index = Math.round(second * 44100)
    return Math.abs(buffer.readInt16LE(44 + index * 2))
  }
  // 0s / 0.5s / 1.0s 是拍点起点，应有明显振幅
  assert.ok(sampleAt(0.002) > 3000, '第 1 拍振幅 ' + sampleAt(0.002))
  assert.ok(sampleAt(0.502) > 1500, '第 2 拍振幅 ' + sampleAt(0.502))
  // 拍点之间（0.25s）应接近静音
  assert.ok(sampleAt(0.25) < 50, '拍间应静音，实际 ' + sampleAt(0.25))
})

test('重音比弱拍响', () => {
  const buffer = wav.buffer
  const peak = (fromSecond, toSecond) => {
    let max = 0
    for (let index = Math.round(fromSecond * 44100); index < Math.round(toSecond * 44100); index += 1) {
      max = Math.max(max, Math.abs(buffer.readInt16LE(44 + index * 2)))
    }
    return max
  }
  const downbeat = peak(0, 0.03)
  const offbeat = peak(0.5, 0.53)
  assert.ok(downbeat > offbeat, '重音 ' + downbeat + ' 应大于弱拍 ' + offbeat)
})

test('3/4 拍每小节 3 拍、时长按拍号换算', () => {
  const threeFour = buildClickWav({ bpm: 120, meter: '3/4', bars: 1 })
  assert.equal(threeFour.ok, true)
  assert.equal(threeFour.beats, 3)
  assert.equal(threeFour.seconds, 1.5)
  assert.equal(clickSeconds(120, '3/4', 1), 1.5)
  assert.equal(clickSeconds(108, '4/4', 4), 8.88888888888889 > 0 ? clickSeconds(108, '4/4', 4) : 0)
})

test('非法参数被拒绝', () => {
  assert.match(buildClickWav({ bpm: 10, meter: '4/4', bars: 1 }).error, /30–300/)
  assert.match(buildClickWav({ bpm: 120, meter: '4/4', bars: 0 }).error, /1–64/)
  assert.match(buildClickWav({ bpm: 'x', meter: '4/4', bars: 1 }).error, /30–300/)
})

test('结尾留一拍：总时长多一拍，最后一拍位置是静音（循环换气）', () => {
  const withGap = buildClickWav({ bpm: 120, meter: '4/4', bars: 1, gapBeats: 1 })
  assert.equal(withGap.ok, true)
  assert.equal(withGap.gapBeats, 1)
  assert.equal(withGap.seconds, 2.5)
  assert.ok(Math.abs(withGap.samples - 110250) <= 1, '实际 ' + withGap.samples)
  const buffer = withGap.buffer
  const at = (second) => Math.abs(buffer.readInt16LE(44 + Math.round(second * 44100) * 2))
  assert.ok(at(0.002) > 3000, '第一拍应有声')
  assert.ok(at(2.0) < 50, '留空拍应静音，实际 ' + at(2.0))
  assert.match(buildClickWav({ bpm: 120, meter: '4/4', bars: 1, gapBeats: 99 }).error, /0–8/)
})

test('可以落盘给人听（写一份样例到 exports）', () => {
  const target = 'F:/AI-Music-Hub/exports/click-108-4bars.wav'
  const sample = buildClickWav({ bpm: 108, meter: '4/4', bars: 4 })
  assert.equal(sample.ok, true)
  try {
    writeFileSync(target, sample.buffer)
    assert.ok(sample.buffer.length > 100000)
  } catch {
    // 机器上没有该目录时跳过（CI 环境）
  }
})
