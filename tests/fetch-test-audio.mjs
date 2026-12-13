// 找一个能下载的公开测试音频：先试几个已知 URL，再退回自己合成。
// 用法：node tests/fetch-test-audio.mjs
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'

const OUT = 'F:/dsh/test-audio'
mkdirSync(OUT, { recursive: true })

const CANDIDATES = [
  { name: 'wikimedia-cello.flac', url: 'https://upload.wikimedia.org/wikipedia/commons/2/24/Bach_Cello_Suite_No.1_Prelude.ogg' },
  { name: 'wikimedia-piano.ogg', url: 'https://upload.wikimedia.org/wikipedia/commons/6/6c/Chopin_-_Nocturne_Op._9_No._2.ogg' },
  { name: 'testdata-sine.wav', url: 'https://raw.githubusercontent.com/sox/sox/master/src/tests.sh' },
  { name: 'librosa-test.wav', url: 'https://raw.githubusercontent.com/librosa/librosa/0.10.2/tests/data/test1_8000.wav' },
]

function tryDownload(candidate) {
  const target = OUT + '/' + candidate.name
  if (existsSync(target)) return { name: candidate.name, ok: true, cached: true, bytes: statSync(target).size }
  try {
    execFileSync('curl.exe', ['-fsSL', '--max-time', '90', '-o', target, candidate.url], { stdio: 'ignore' })
    const size = statSync(target).size
    if (size < 20000) return { name: candidate.name, ok: false, reason: 'too small (' + size + 'B)' }
    return { name: candidate.name, ok: true, bytes: size }
  } catch (error) {
    return { name: candidate.name, ok: false, reason: 'download failed' }
  }
}

const results = CANDIDATES.map(tryDownload)
for (const result of results) console.log(result.ok ? 'OK   ' + result.name + ' ' + result.bytes + 'B' : 'FAIL ' + result.name + ' · ' + result.reason)

// 兜底：合成一段有鼓有贝斯的测试曲，保证后续模块测试永远有素材。
const synthetic = OUT + '/synthetic-band.wav'
if (!existsSync(synthetic)) {
  const filter = [
    'sine=frequency=110:duration=8[a]',
    'sine=frequency=220:duration=8[b]',
    'sine=frequency=330:duration=8[c]',
    'sine=frequency=880:duration=8[d]',
    '[a]volume=0.5[a1]', '[b]volume=0.3[b1]', '[c]volume=0.2[c1]',
    '[a1][b1][c1]amix=inputs=3:normalize=0,lowpass=f=4000[pad]',
    'anoisesrc=color=white:duration=8:amplitude=0.06[noise]',
    '[pad][noise]amix=inputs=2:normalize=0,volume=0.8',
  ].join(';')
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', filter, '-ac', '2', '-ar', '44100', synthetic], { stdio: 'inherit' })
  console.log('OK   synthetic-band.wav ' + statSync(synthetic).size + 'B')
}

const usable = results.filter((entry) => entry.ok)
console.log('downloaded usable files:', usable.length, '| synthetic always available')
