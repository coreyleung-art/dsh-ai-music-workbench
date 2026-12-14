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

// 专业模式：注入 localStorage，让面板读到 music-hub:simple = '0'
let capturedPro = null
const loaderPro = { load: (spec) => { capturedPro = spec } }
const runPro = new Function('window', 'require', code)
runPro({
  __ModuleLoader__: loaderPro,
  setTimeout,
  localStorage: { getItem: () => '0', setItem: () => {} },
}, fakeRequire)
const PanelPro = capturedPro.factory(fakeRequire).__internals.Panel
const htmlPro = renderToStaticMarkup(React.createElement(PanelPro))

const checks = [
  ['module id', captured.id === 'dsh-ai-music-workbench'],
  ['root rendered', html.includes('mwb-root')],
  ['title rendered', html.includes('AI 音乐制作工作台')],
  ['nine tabs (pro mode)', (htmlPro.match(/role="tab"/g) || []).length === 9],
  ['intake tab exists (pro mode)', htmlPro.includes('mwb-tab-intake')],
  ['first tab selected (pro mode)', htmlPro.includes('aria-selected="true"')],
  ['simple mode by default', html.includes('is-simple') && html.includes('用一句话做一首歌')],
  ['simple mode hides pro nav', html.includes('aria-label="工作台分区"') === false && htmlPro.includes('aria-label="工作台分区"')],
  ['mode toggle present', html.includes('专业模式')],
  ['pro transport has project menu toggle', htmlPro.includes('工程 ▾') && htmlPro.includes('aria-controls="mwb-project-menu"')],
  ['simple mode has no project menu toggle', html.includes('mwb-project-menu') === false],
  ['project popover hidden by default', htmlPro.includes('id="mwb-project-menu"') === false],
  ['steps strip in pro mode', htmlPro.includes('mwb-steps') && htmlPro.includes('方向') && htmlPro.includes('渲染')],
  ['steps strip hidden in simple mode', html.includes('aria-label="制作进度"') === false],
  ['metronome and loop toggles in pro mode', htmlPro.includes('节拍器') && htmlPro.includes('循环')],
  ['player hidden until a mix exists', html.includes('aria-label="播放"') === false],
  ['simple hero button', html.includes('生成一首歌')],
  ['one-click card exists (pro mode)', htmlPro.includes('一键生成') && htmlPro.includes('生成一首歌')],
  ['simple draft box', html.includes('mwb-textarea') && html.includes('夜路驾车')],
  ['normalizeProject (if present) tolerates missing plan', (() => {
    const normalize = module.__internals.normalizeProject
    if (typeof normalize !== 'function') return true
    const broken = normalize({ slug: 'x' }, 'x')
    const missing = normalize(undefined, 'y')
    return broken.plan !== undefined && missing.plan !== undefined
  })()],
  ['artifact card exists', html.includes('产物') && html.includes('刷新产物')],
  ['chain helpers exported', typeof module.__internals.runSongChain === 'function'],
  ['artifacts url helper exported', typeof module.__internals.buildArtifactsUrl === 'function'],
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
checks.push(['intake panel renders (pro mode)', htmlPro.includes('mwb-panel-intake') || htmlPro.includes('创作会话')])
// 常驻模式切换胶囊：两种模式都要在，且头部不再重复一个模式按钮
checks.push(['mode fab present (simple)', html.includes('mwb-mode-fab')])
checks.push(['mode fab present (pro)', htmlPro.includes('mwb-mode-fab')])
const fabMarkup = (html.match(/<button[^>]*class="mwb-mode-fab"[^>]*>/) || [''])[0]
const fabMarkupPro = (htmlPro.match(/<button[^>]*class="mwb-mode-fab"[^>]*>/) || [''])[0]
checks.push(['mode fab is a button with accessible name', fabMarkup.includes('aria-label="模式切换：当前简单模式') && fabMarkup.includes('aria-pressed="false"') && fabMarkupPro.includes('aria-label="模式切换：当前专业模式') && fabMarkupPro.includes('aria-pressed="true"')])
checks.push(['mode fab says what you get next', html.includes('简单模式') && htmlPro.includes('专业模式')])
checks.push(['mode toggle not duplicated in header', (html.match(/class="mwb-mode-fab"/g) || []).length === 1 && (htmlPro.match(/class="mwb-mode-fab"/g) || []).length === 1])
checks.push(['mode fab has hover/focus states in css', html.includes('.mwb-mode-fab:focus-visible') && html.includes('.mwb-mode-fab:hover')])
checks.push(['mode fab clears timeline + player bar (pro mode)', html.includes('.mwb-root:not(.is-simple) .mwb-mode-fab{bottom:172px}')])
// 已录片段要给目录（可重播/可删），不是下拉框
checks.push(['clip library rendered in simple mode', html.includes('已录片段 · ') && html.includes('mwb-clip-lib')])
checks.push(['clip library is in the voice panel too', htmlPro.includes('mwb-clip-lib')])
checks.push(['clip library empty state explains what to do', html.includes('还没有录音')])
checks.push(['old clip dropdown is gone', html.includes('选一段已录的哼唱') === false])
checks.push(['clip rows can replay the uploaded wav', code.includes('/music-hub/clip?path=')])
checks.push(['clip rows can delete (DELETE /music-hub/clips)', code.includes("fetch('/music-hub/clips?rel=' + encodeURIComponent(rel), { method: 'DELETE' })")])
// 输入通道管理器：设备层 + 通道层
checks.push(['input channel panel rendered', html.includes('输入通道') && html.includes('mwb-input')])
checks.push(['input panel can list devices', code.includes('enumerateDevices()')])
checks.push(['input panel listens to devicechange', code.includes("addEventListener('devicechange'")])
checks.push(['recording uses the chosen device (exact)', code.includes('base.deviceId = { exact: inputDevice }')])
checks.push(['input panel can test the device for 3s', code.includes("'试 3 秒'") && html.includes('试 3 秒')])
checks.push(['raw signal toggle exists', html.includes('按原始信号录')])
checks.push(['chosen device is remembered', code.includes("localStorage.setItem('music-hub:input'")])
checks.push(['ACE-Step entry rendered', html.includes('ACE-Step 出成品') && html.includes('ACE-Step 真音色')])
checks.push(['ACE-Step duration picker rendered', html.includes('15 秒') || code.includes("label: '15 秒'")])
checks.push(['patch picker rendered', code.includes('旋律音色') && code.includes('和弦音色') && code.includes('换音色重渲染')])
checks.push(['patch list is fetched', code.includes("api('patches', { topic: 'list' })")])
checks.push(['patch choice is sent to render', code.includes('patches: selectedPatches()')])
checks.push(['take ops live in the header above the player (delete stays visible)', code.includes('mwb-take-ops') && code.indexOf('mwb-take-ops') < code.indexOf("button(takePlaying === String(take.id)")])
checks.push(['take rows use our own player (no browser audio kebab menu)', code.includes("button(takePlaying === String(take.id) ? '⏸ 停止' : '▶ 试听'")])
checks.push(['deleting the playing take stops the audio', code.includes('if (takePlaying === String(payload.id)) stopTake()')])
checks.push(['a fixed stop button is shown while a take plays', code.includes("button('⏹ 停止播放', stopTake")])
checks.push(['hum instrument picker exists (after humming, choose what plays the melody)', code.includes('这条旋律由谁演奏') && code.includes('function pickHumPatch(')])
checks.push(['hum instrument choice is passed into the song chain', code.includes("patches: humPatch === '' ? undefined : { melody: humPatch }")])
checks.push(['rail scrolls on its own', code.includes('max-height:calc(100vh - 96px);overflow-y:auto')])
for (const [label, ok] of checks) console.log((ok ? 'PASS ' : 'FAIL ') + label)
if (!checks.every(([, ok]) => ok)) process.exitCode = 1
