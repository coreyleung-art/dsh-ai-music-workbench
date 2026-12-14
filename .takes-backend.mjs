import { readFileSync, writeFileSync } from 'node:fs'

const dir = 'C:/Users/YOUR_USERNAME/Documents/deepseek-harness/default-workspace/ai-music-workbench'
const indexPath = dir + '/index.js'
let code = readFileSync(indexPath, 'utf8')
const done = []

function replaceOnce(anchor, replacement, label) {
  const count = code.split(anchor).length - 1
  if (count !== 1) throw new Error('锚点 ' + label + ' 出现 ' + count + ' 次')
  code = code.replace(anchor, replacement)
  done.push(label)
}

// 1) compose 的 trace 里记下变体种子——"每次生成是独立片段"靠它区分
replaceOnce(
  `      voicing: args.voicing || null,
      humanize: args.humanize || null,
      warnings: composition.warnings.length,`,
  `      voicing: args.voicing || null,
      humanize: args.humanize || null,
      variantSeed: composition.chosenSeed === undefined ? (Number(args.variantSeed) || 0) : composition.chosenSeed,
      warnings: composition.warnings.length,`,
  'compose trace variantSeed',
)

// 2) 每次渲染都存一份独立 take（takes/take-NN.wav），mix.wav 仍是最新一份
replaceOnce(
  `      const measurement = await analyzeAudio(rendered.mix.path)`,
  `      const measurement = await analyzeAudio(rendered.mix.path)
      // 每一次生成都是独立片段：把这次渲染出来的 mix 存进 takes/，不覆盖历史
      let take = null
      try {
        const takesDir = join(dir, 'takes')
        if (existsSync(takesDir) === false) mkdirSync(takesDir, { recursive: true })
        const nextIndex = (Array.isArray(found.project.takes) ? found.project.takes : []).length + 1
        const takeId = 'take-' + String(nextIndex).padStart(2, '0')
        const takeRel = 'takes/' + takeId + '.wav'
        copyFileSync(rendered.mix.path, join(dir, takeRel))
        take = {
          id: takeId,
          engine: 'builtin',
          model: 'synth',
          seed: found.project.plan.spec.variantSeed === undefined ? null : String(found.project.plan.spec.variantSeed),
          audioPath: takeRel,
          promptHash: '',
          note: String(composition.bpm || '?') + ' BPM ' + String(composition.key || '') + ' · ' + (Array.isArray(found.project.composition && found.project.composition.seed && found.project.composition.seed.notes) ? String(found.project.composition.seed.notes.length) + ' 音种子' : '无种子'),
          keep: false,
          loudness: measurement.ok === true ? measurement.loudness : null,
          createdAt: new Date().toISOString(),
        }
        found.project.takes = Array.isArray(found.project.takes) ? found.project.takes : []
        found.project.takes.push(take)
      } catch { take = null }`,
  'snapshot render into take',
)

// 需要 copyFileSync / mkdirSync 已在文件顶部导入
replaceOnce(
  `        engine: String(args.engine || 'synth'),
      })
      recordTrace(found.project, {
        stage: 'render',`,
  `        engine: String(args.engine || 'synth'),
        take: take === null ? null : take.id,
      })
      recordTrace(found.project, {
        stage: 'render',`,
  'noop-check',
)

writeFileSync(indexPath, code, 'utf8')
console.log(done.join(' | '))
