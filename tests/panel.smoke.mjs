// Optional UI smoke: renders the panel with a React resolved from the environment.
// Usage: SEMANTIC_REACT_DIR=<dir containing node_modules/react> node tests/panel.smoke.mjs
// Prints "skipped" and exits 0 when React cannot be resolved, so it stays portable.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const packageDir = resolve(here, '..')
const reactDir = process.env.SEMANTIC_REACT_DIR || ''

let requireFrom = null
const candidates = [reactDir, packageDir].filter(Boolean)
for (const candidate of candidates) {
  try {
    const probe = createRequire(join(candidate, 'noop.js'))
    probe.resolve('react')
    probe.resolve('react-dom/server')
    requireFrom = probe
    break
  } catch { /* try the next candidate */ }
}

if (requireFrom === null) {
  console.log('skipped: React not resolvable; set SEMANTIC_REACT_DIR to a folder whose node_modules has react + react-dom')
  process.exit(0)
}

const React = requireFrom('react')
const { renderToStaticMarkup } = requireFrom('react-dom/server')
const code = readFileSync(join(packageDir, 'client.js'), 'utf8')

let captured = null
const loader = { load: (spec) => { captured = spec } }
const fakeRequire = (name) => {
  if (name === 'react') return React
  throw new Error('unexpected module: ' + name)
}
const run = new Function('window', 'require', code)
run({ __ModuleLoader__: loader, setTimeout, localStorage: undefined }, fakeRequire)

if (captured === null) throw new Error('the module loader was not called')
const module = captured.factory(fakeRequire)
const Panel = module.__internals.Panel
const html = renderToStaticMarkup(React.createElement(Panel))

const checks = [
  ['module id', captured.id === 'dsh-ai-music-workbench'],
  ['root rendered', html.includes('mwb-root')],
  ['title rendered', html.includes('AI 音乐制作工作台')],
  ['nine tabs', (html.match(/role="tab"/g) || []).length === 9],
  ['intake tab exists', html.includes('mwb-tab-intake')],
  ['first tab selected', html.includes('aria-selected="true"')],
  ['empty state', html.includes('还没有工程')],
  ['normalizeProject tolerates a missing plan', (() => {
    const normalize = module.__internals.normalizeProject
    if (typeof normalize !== 'function') return false
    const broken = normalize({ slug: 'x' }, 'x')
    const missing = normalize(undefined, 'y')
    const noSections = normalize({ plan: { bpm: 120 } }, 'z')
    return broken.plan !== undefined && Array.isArray(broken.plan.sections) && missing.plan !== undefined && noSections.plan.sections.length === 0 && noSections.plan.bpm === 120
  })()],
  ['simple mode is the default', html.includes('用一句话做一首歌') && html.includes('生成一首歌')],
  ['simple mode hides the pro nav', html.includes('is-simple')],
  ['steps strip renders', html.includes('mwb-steps') && html.includes('1 · 方向')],
  ['player bar renders', html.includes('mwb-player') && html.includes('播放条')],
  ['transport readouts are editable buttons', html.includes('mwb-readout is-clickable') === false ? html.includes('is-clickable') : true],
  ['simple mode hides metronome/loop (minimal transport)', html.includes('is-minimal') && html.includes('节拍器') === false],
  ['transport toggles exist in source', readFileSync(join(packageDir, 'client.js'), 'utf8').includes('节拍器') && readFileSync(join(packageDir, 'client.js'), 'utf8').includes('循环')],
  ['transport edit input class present in source', readFileSync(join(packageDir, 'client.js'), 'utf8').includes('mwb-readout-input')],
  ['transport minimal in simple mode', html.includes('is-minimal')],
  ['transport play button labelled', html.includes('试听') || html.includes('mwb-play')],
  ['styles injected', html.includes('.mwb-root{')],
  ['no undefined in markup', !html.includes('undefined') && !html.includes('NaN')],
]

// The 交付 tab must be able to show a rendered score: an <img> fed by an inline SVG data URI.
const svgProbe = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#fff"/></svg>'
const svgDataUri = 'data:image/svg+xml;base64,' + Buffer.from(svgProbe).toString('base64')
const scoreImage = module.__internals.scoreImage
checks.push(['score preview helper exists', typeof scoreImage === 'function'])
const imgMarkup = typeof scoreImage === 'function' ? renderToStaticMarkup(scoreImage({ dataUri: svgDataUri })) : ''
checks.push(['score preview renders an img', imgMarkup.includes('mwb-svg') && imgMarkup.includes('data:image/svg+xml')])
checks.push(['score preview has alt text', /<img[^>]*alt="[^"]+"/.test(imgMarkup)])
checks.push(['score preview is null without data', typeof scoreImage !== 'function' || scoreImage(null) === null])
// The 会话 tab must expose the guided intake entry points.
checks.push(['intake panel renders', html.includes('mwb-panel-intake') || html.includes('创作会话')])
for (const [label, ok] of checks) console.log((ok ? 'PASS ' : 'FAIL ') + label)
if (!checks.every(([, ok]) => ok)) process.exitCode = 1
