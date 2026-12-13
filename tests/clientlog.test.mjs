import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { appendClientLog, readClientLogs, summarizeClientLogs, clearClientLogs } from '../lib/clientlog.js'

test('client logs append to a jsonl file and read back', () => {
  const dir = mkdtempSync(join(tmpdir(), 'clientlog-'))
  try {
    clearClientLogs()
    appendClientLog(dir, { kind: 'click', label: '生成蓝图' })
    appendClientLog(dir, { kind: 'api', op: 'plan', ok: true, ms: 42 })
    const report = readClientLogs(dir, 10)
    assert.equal(report.ok, true)
    assert.equal(report.source, 'file')
    assert.equal(report.total, 2)
    assert.equal(report.entries[0].kind, 'click')
    assert.equal(report.entries[0].label, '生成蓝图')
    assert.equal(report.entries[1].op, 'plan')
    const file = report.file
    const lines = readFileSync(file, 'utf8').trim().split('\n')
    assert.equal(lines.length, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('summaries group by kind and list failures', () => {
  const dir = mkdtempSync(join(tmpdir(), 'clientlog2-'))
  try {
    clearClientLogs()
    appendClientLog(dir, { kind: 'api', op: 'plan', ok: false, detail: 'boom' })
    appendClientLog(dir, { kind: 'api', op: 'plan', ok: true })
    appendClientLog(dir, { kind: 'click', label: 'x' })
    const summary = summarizeClientLogs(dir, 20)
    assert.equal(summary.ok, true)
    assert.equal(summary.byKind.api, 2)
    assert.equal(summary.byKind.click, 1)
    assert.equal(summary.failures.length, 1)
    assert.match(summary.failures[0].detail, /boom/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('tail limits how many entries come back', () => {
  const dir = mkdtempSync(join(tmpdir(), 'clientlog3-'))
  try {
    clearClientLogs()
    for (let index = 0; index < 30; index += 1) appendClientLog(dir, { kind: 'click', label: 'b' + index })
    const report = readClientLogs(dir, 5)
    assert.equal(report.entries.length, 5)
    assert.equal(report.entries[4].label, 'b29')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
