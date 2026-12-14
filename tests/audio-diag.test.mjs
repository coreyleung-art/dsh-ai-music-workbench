// 录音诊断：合成信号必须被正确判定
import test from 'node:test'
import assert from 'node:assert/strict'
import { diagnosePcm } from '../lib/audio-diag.js'

const RATE = 44100

function sine(freq, seconds, amp) {
  const length = Math.round(RATE * seconds)
  const samples = new Float32Array(length)
  for (let index = 0; index < length; index += 1) {
    samples[index] = Math.sin((2 * Math.PI * freq * index) / RATE) * amp
  }
  return samples
}

function ids(report) {
  return report.findings.map((item) => item.id)
}

test('纯 50Hz 哼声 → 判定 hum', () => {
  const report = diagnosePcm(sine(50, 2, 0.2), RATE)
  assert.equal(report.ok, true)
  assert.ok(ids(report).includes('hum'), '应报工频哼声，实际 ' + ids(report).join(','))
  const hum50 = report.humByFreq.find((item) => item.freq === 50)
  assert.ok(hum50.db > -40, '50Hz 应很突出，实际 ' + hum50.db)
})

test('满幅削波 → 判定 clip', () => {
  const length = RATE
  const samples = new Float32Array(length)
  for (let index = 0; index < length; index += 1) samples[index] = index % 2 === 0 ? 1 : -1
  const report = diagnosePcm(samples, RATE)
  assert.ok(ids(report).includes('clip'), '应报削波，实际 ' + ids(report).join(','))
  assert.ok(report.clippedRatio > 0.9)
})

test('小声正弦（-46dB）→ 判定 quiet，且不误报 hum', () => {
  const report = diagnosePcm(sine(300, 2, 0.005), RATE)
  assert.ok(ids(report).includes('quiet'), '应报太小声，实际 ' + ids(report).join(','))
  assert.equal(ids(report).includes('hum'), false, '300Hz 不该被当成工频')
})

test('干净的中等音量 → ok/clean 且没有 error 级结论', () => {
  const report = diagnosePcm(sine(300, 2, 0.3), RATE)
  assert.equal(report.findings.some((item) => item.level === 'error'), false)
})

test('直流偏置被识别，空数据返回错误', () => {
  const length = RATE
  const samples = new Float32Array(length)
  for (let index = 0; index < length; index += 1) samples[index] = 0.2 + Math.sin((2 * Math.PI * 300 * index) / RATE) * 0.1
  assert.ok(ids(diagnosePcm(samples, RATE)).includes('dc'))
  assert.equal(diagnosePcm(new Float32Array(0), RATE).ok, false)
})
