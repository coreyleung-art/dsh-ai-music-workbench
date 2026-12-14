import { execFileSync } from 'node:child_process'
import { isAbsolute, join, resolve } from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync, createReadStream, statSync, readdirSync, copyFileSync, rmSync } from 'node:fs'
import { buildPrompts, renderPromptMarkdown } from './lib/prompt.js'
import { buildPlan, genreList, slugify } from './lib/plan.js'
import { qcLyrics, renderLyricReport } from './lib/lyrics.js'
import { addTake, applyPlan, emptyDelivery, exportProject, hubRoot, listProjects, loadProject, projectFile, projectRoot, saveProject } from './lib/store.js'
import { analyzeAudio, renderAudioReport } from './lib/audio.js'
import { diagnoseFile } from './lib/audio-diag.js'
import { buildClickWav } from './lib/click.js'
import { analyzeAudio as analyzeAudioFile, renderAudioFeatures } from './lib/analyze-audio.js'
import { notesFromFile, renderPitch } from './lib/pitch.js'
import { defaultOutPath, matchMaster, probeMatchering, renderMatchering } from './lib/matchering.js'
import { aceStepWorkflow, probeBasicPitch, probeComfy, renderEngineReport as renderBridgeReport, submitWorkflow } from './lib/engine-bridge.js'
import { projectLevels, waveformPeaks } from './lib/levels.js'
import { projectVisuals } from './lib/visuals.js'
import { aceStepGenerate, probeAceStep } from './lib/ace-step.js'
import { probeBasicPitch as probeBasicPitchModel, transcribe } from './lib/basic-pitch.js'
import { appendClientLog, readClientLogs, summarizeClientLogs } from './lib/clientlog.js'
import { addClip, annotateClip, listClips, removeClip } from './lib/clips.js'
import { ensureHubHome, hubHomeReport, resolveHubHome, setHubHome } from './lib/hub-home.js'
import { answer as intakeAnswer, boundary as intakeBoundary, choose as intakeChoose, coldStart as intakeColdStart, createSession, finalize as intakeFinalize, humming as intakeHumming, keywords as intakeKeywords, nextQuestion as intakeNext, renderIntake, sample as intakeSample, screen as intakeScreen } from './lib/intake.js'
import { checkDelivery, renderDeliveryReport } from './lib/delivery.js'
import { compose, renderComposition } from './lib/compose.js'
import { writeCompositionMidi } from './lib/midi.js'
import { craft, renderCraft } from './lib/lyricist.js'
import { dictionaryRhymeKey, phonemeRhyme, rhymeKey, rhymeSuggestions } from './lib/rhyme.js'
import { analyzeVoice, compareVoices, renderVoiceReport } from './lib/voice.js'
import { analyzeProgression, diatonicChords, identifyKey, listScales, midiToNote, noteToMidi, parseChordSymbol, pcToName, pitchHistogram, QUALITY_SUFFIX, SCALES, spellScale, transposeNotes } from './lib/theory.js'
import { parseKey } from './lib/harmony.js'
import { voiceChord } from './lib/voicing.js'
import { explainChords } from './lib/reharm.js'
import { findDialect, listDialects } from './lib/dialects.js'
import { GROOVES, grooveHits, grooveOf, listGrooves, listMeters, meterOf, quantizeOnsets, syncopationScore } from './lib/rhythm.js'
import { analyzeMelody, checkVoiceLeading, contourOf, transformContour } from './lib/motif.js'
import { analyzeStems, midiStems, mixPlan, renderMixPlan, writeReaperProject, writeStems } from './lib/session.js'
import { probeSynth, renderCompositionAudio, renderFluidSynthAudio } from './lib/render.js'
import { gmPlan, renderEngineReport } from './lib/gm.js'
import { automix, renderAutomix } from './lib/automix.js'
import { analyzePhase, renderGainPlan, suggestGains, twoPassLoudnorm } from './lib/mixassist.js'
import { integrationMatrix, probeIntegrations, renderIntegrations } from './lib/integrations.js'
import { applyFeedback, promptFeedback, renderFeedback } from './lib/feedback.js'
import { critique, compareCritiques, renderCritique } from './lib/critic.js'
import { renderSearch, searchCompositions } from './lib/search.js'
import { renderCounterpoint, writeCounterpoint } from './lib/counterpoint.js'
import { renderArrangement } from './lib/arrange.js'
import { checkCantonese, fitMelodyToTones, renderCantonese, renderRhyme, rhymeReport } from './lib/cantonese.js'
import { PERSONAS, applyPersona, comparePersonas, fitPersonaToVoice, listPersonas, renderPersona, renderPersonaCompare, renderPersonaFit, resolvePersona, validatePersonas } from './lib/persona.js'
import { checkGrammar, grammarFor, renderGrammar } from './lib/grammar.js'
import { checkCulture, renderCulture } from './lib/culture.js'
import { soundfontAdvice } from './lib/soundfont.js'
import { countLine, renderLangs } from './lib/langs.js'
import { jyutpingOfText, rhymeFromText, zhDataStatus } from './lib/zh.js'
import { readSvgFile, renderScoreFile, scoreStatus, svgSize } from './lib/score.js'
import { applyCompositionStyle, checkConsistency, clicheCheck, findEra, findStyle, genreDetail, genreEraMatrix, genreLibraryList, imageryFor, libraryOverview, lyricProfile, renderLibraryReport, validateLibrary } from './lib/library/index.js'
import { buildPatchTable, describeTrack, featuresToTraits, inferTraits, matchEras, matchPatches, matchStyles, renderLyricReverse, renderReverse, reverseLyrics } from './lib/reverse.js'
import { cmudictStatus, coverage as cmuCoverage, rhymeGroupsOf } from './lib/cmudict.js'
import { exportPatch, getPatch, listPatches, renderPatchList, validatePatch } from './lib/patches.js'
import { fingerprintBuffer, renderFingerprint } from './lib/timbre.js'
import { renderStem } from './lib/synth.js'
import { buildAbc, buildMusicXml, renderNotation, validateAbc } from './lib/musicxml.js'
import { analyzeProsody, chineseRhymeReport } from './lib/prosody.js'
import { learnFeel, renderFeel } from './lib/onsets.js'
import { ENGINES, LOUDNESS_SOURCE, PLATFORMS, SECTION_KINDS, findEngine } from './lib/presets.js'
import { MUSIC_SKILL_CONTENT, MUSIC_SKILL_DESCRIPTION, MUSIC_SKILL_NAME, MUSIC_SKILL_WHEN_TO_USE } from './lib/skill.js'

export const inject = ['tools']

const log = (...args) => console.warn('[ai-music-workbench]', ...args)

// 生产记录：每个阶段留一行，说明"这条产物是怎么来的、什么时候来的"
function recordTrace(project, entry) {
  if (project === null || project === undefined || typeof project !== 'object') return
  const trace = Array.isArray(project.trace) ? project.trace : []
  trace.push(Object.assign({ at: new Date().toISOString() }, entry))
  project.trace = trace.slice(-60)
}

function projectDirOf(ctx, explicit) {
  if (typeof explicit === 'string' && explicit.trim() !== '') return resolve(explicit.trim())
  // 默认写到主仓库（已在非系统盘），不跟随会话 cwd，避免产出物落进 C 盘。
  try {
    return ensureHubHome(resolveHubHome()).home
  } catch { /* 仓库不可用时再退回 cwd */ }
  try {
    const agents = ctx.get('agents')
    const agent = agents && typeof agents.currentInitiator === 'function' ? agents.currentInitiator() : undefined
    const cwd = agent?.session?.header?.cwd
    if (typeof cwd === 'string' && cwd !== '') return cwd
  } catch { /* optional */ }
  try {
    const directory = ctx.get('workingDirectory')
    if (directory && typeof directory.defaultDirectory === 'string' && directory.defaultDirectory !== '') return directory.defaultDirectory
  } catch { /* optional */ }
  try {
    return ensureHubHome(resolveHubHome()).home
  } catch { /* 目录不可用时退回 cwd */ }
  return process.cwd()
}

function resolveInputPath(path, projectDir) {
  if (typeof path !== 'string' || path.trim() === '') return ''
  const text = path.trim()
  return isAbsolute(text) ? text : resolve(projectDir, text)
}

function catalogPayload(ctx, projectDir) {
  return {
    ok: true,
    engines: ENGINES.map((engine) => ({
      id: engine.id, label: engine.label, vendor: engine.vendor, kind: engine.kind,
      styleMax: engine.styleMax, lyricsMax: engine.lyricsMax, maxDurationSec: engine.maxDurationSec,
      barTags: engine.barTags, negatives: engine.negatives, stems: engine.stems,
      limitsSource: engine.limitsSource, licensing: engine.licensing,
    })),
    genres: genreList(),
    dialects: listDialects(),
    scales: listScales(),
    meters: listMeters(),
    grooves: listGrooves(),
    platforms: PLATFORMS,
    loudnessSource: LOUDNESS_SOURCE,
    defaults: { projectDir, engine: 'suno-v5.5', hubDir: hubRoot(projectDir) },
    home: hubHomeReport(),
  }
}

function requireProject(projectDir, slug) {
  const realSlug = slugify(slug || '')
  const project = loadProject(projectDir, realSlug)
  if (project === null) return { error: { ok: false, error: '找不到项目「' + realSlug + '」。先执行 plan 建立蓝图。' } }
  if (project.plan === null) return { error: { ok: false, error: '项目「' + realSlug + '」还没有制作蓝图。' } }
  return { project, slug: realSlug }
}

function registerExportArtifact(ctx, projectDir, out, title) {
  try {
    const hub = ctx.get('designHub')
    if (hub === undefined || hub === null || typeof hub.artifacts?.add !== 'function') return undefined
    const added = hub.artifacts.add({
      title: 'Music · ' + (title || 'pack'),
      paths: out.files.map((file) => join(out.dir, file.name)).slice(0, 6),
      kind: 'doc',
      source: 'other',
      tags: ['music', 'pack'],
      notes: '由 AI 音乐制作工作台导出。',
      lineage: { workflow: 'music-production', engine: out.engine },
    }, projectDir)
    return added !== null && added !== undefined && added.ok === true ? added.artifact : undefined
  } catch (error) {
    log('artifact registration failed', error)
    return undefined
  }
}

/**
 * One operation table shared by the agent tool and the panel routes.
 * Keeping a single implementation is what stops the UI and the tool from drifting apart.
 */
const intakeSessions = new Map()

function sessionDir(projectDir) {
  return join(projectDir, '.music-hub', 'sessions')
}

function saveSessionToDisk(session, projectDir) {
  const dir = sessionDir(projectDir)
  mkdirSync(dir, { recursive: true })
  const file = join(dir, session.id + '.json')
  writeFileSync(file, JSON.stringify(session, null, 2), 'utf8')
  return file
}

function loadSessionFromDisk(id, projectDir) {
  if (intakeSessions.has(id)) return intakeSessions.get(id)
  const file = join(sessionDir(projectDir), id + '.json')
  if (existsSync(file) === false) return undefined
  const session = JSON.parse(readFileSync(file, 'utf8'))
  intakeSessions.set(id, session)
  return session
}


export async function runOperation(ctx, op, payload) {
  const args = payload !== null && typeof payload === 'object' ? payload : {}
  const projectDir = projectDirOf(ctx, args.project || args.projectPath)

  if (op === 'engine') {
    const engineTopic = String(args.topic || args.task || '')
    if (engineTopic === 'basic-pitch' || engineTopic === 'transcribe') {
      const audioPath = String(args.path || args.audio || '')
      if (audioPath === '') return { ok: false, error: '需要 path（要转录的音频）' }
      const target = resolveInputPath(audioPath, projectDir)
      const result = transcribe({
        audio: target,
        onnx: args.onnx !== false,
        modelPath: args.modelPath,
        tempo: args.bpm,
        outDir: args.outDir,
      })
      return result
    }
    if (engineTopic === 'ace' || engineTopic === 'ace-step') {
      const project = args.slug ? loadProject(projectDir, String(args.slug)) : null
      const spec = (project && project.plan && project.plan.spec) || {}
      const slug = String(args.slug || (project && project.slug) || 'ace-clip')
      const prompt = String(args.prompt || [spec.genreLabel, spec.mood, spec.vocal, spec.instrumentText].filter(Boolean).join(', ') || 'warm city pop, female vocal, mellow')
      const outPath = String(args.out || join(projectRoot(projectDir, slug), 'ace.wav'))
      const startedAt = Date.now()
      const generated = aceStepGenerate({
        prompt,
        lyrics: args.lyrics,
        duration: Number(args.durationSec || args.seconds || 12),
        steps: Number(args.steps || 8),
        seed: args.variantSeed || 42,
        keyscale: spec.key,
        out: outPath,
        timeoutMs: Number(args.timeoutMs) || 45 * 60 * 1000,
      })
      const seconds = Math.round(((Date.now() - startedAt) / 1000) * 10) / 10
      return {
        ok: generated.ok === true,
        engine: 'ace-step-1.5',
        out: generated.out || outPath,
        prompt,
        seconds,
        device: generated.device,
        sampleRate: generated.sampleRate,
        error: generated.error,
        probe: generated.probe,
        note: generated.ok === true
          ? 'ACE-Step 1.5 在本机生成（CPU 推理）。这是模型真正产出的音频，不是内置合成器的草图。'
          : 'ACE-Step 未就绪或推理失败：' + String(generated.error || ''),
      }
    }
    const topic = String(args.topic || 'probe')
    if (topic === 'probe') {
      const comfy = probeComfy(args.baseUrl)
      const basicPitch = probeBasicPitch()
      const lines = ['# 外部引擎探测', '',
        '- ComfyUI ' + String(comfy.url) + '：' + (comfy.available ? '可用（' + (comfy.devices || []).map((d) => d.name + ' ' + Math.round((d.vramTotal || 0) / 1024 / 1024 / 1024) + 'GB').join('、') + '）' : '不可达'),
        '- Basic Pitch：' + (basicPitch.available ? '可用（' + String(basicPitch.python) + '）' : '未安装 → ' + String(basicPitch.install)),
        '', '> 大模型不在本插件里跑：ACE-Step/YuE 需要外部 GPU，这里只做提交与记录。']
      return { ok: true, comfy, basicPitch, text: lines.join('\n') }
    }
    if (topic === 'workflow') {
      const built = aceStepWorkflow({
        prompt: String(args.prompt || ''),
        lyrics: String(args.lyrics || ''),
        duration: Number(args.duration) || 30,
        seed: args.seed === undefined ? undefined : Number(args.seed),
        steps: args.steps === undefined ? undefined : Number(args.steps),
        guidance: args.guidance === undefined ? undefined : Number(args.guidance),
        savePath: args.savePath === undefined ? undefined : String(args.savePath),
      })
      if (built.ok !== true) return built
      return Object.assign({ ok: true }, built, { text: renderBridgeReport(built) })
    }
    if (topic === 'submit') {
      const built = aceStepWorkflow({
        prompt: String(args.prompt || ''),
        lyrics: String(args.lyrics || ''),
        duration: Number(args.duration) || 30,
        seed: args.seed === undefined ? undefined : Number(args.seed),
        savePath: args.savePath === undefined ? undefined : String(args.savePath),
      })
      if (built.ok !== true) return built
      const submitted = submitWorkflow(built.workflow, { baseUrl: args.baseUrl })
      return Object.assign({ ok: submitted.ok === true }, submitted, { workflowSummary: built.summary, text: renderEngineReport(submitted) })
    }
    return { ok: false, error: '未知 engine 主题：' + topic + '（probe / workflow / submit）' }
  }

  if (op === 'intake') {
    const topic = String(args.topic || 'start')
    if (topic === 'start') {
      const session = createSession({ id: args.id })
      intakeSessions.set(session.id, session)
      saveSessionToDisk(session, projectDir)
      return { ok: true, id: session.id, session, coldStart: intakeColdStart(), text: '# 创作会话已开始\n\n- 会话 id：' + session.id + '\n\n三个入口：哼一段 / 丢几个词 / 做 ' + intakeColdStart().questions.length + ' 道冷启动题。随时可以跳过追问直接收口。' }
    }
    if (topic === 'cold-start') {
      const cold = intakeColdStart()
      return Object.assign({ ok: true }, cold, { text: renderIntake(cold) })
    }
    if (topic === 'screen') {
      const report = intakeScreen(String(args.text || ''))
      const lines = ['# 内容筛查 · ' + (report.blocked ? '已拦截' : '通过'), '']
      for (const hit of report.hits) lines.push('- ' + hit.id + '：' + hit.advice)
      lines.push('', '> ' + report.note)
      return Object.assign({ ok: true }, report, { text: lines.join('\n') })
    }
    if (topic === 'keywords') {
      const report = intakeKeywords(String(args.text || ''))
      if (report.ok !== true) return report
      const lines = ['# 关键词线索', '']
      for (const entry of report.imagery) lines.push('- ' + entry.label + '：' + entry.hits.join('、'))
      if (report.imagery.length === 0) lines.push('- 没有命中意象库的现成标签')
      lines.push('', '> ' + report.note)
      return Object.assign({ ok: true }, report, { text: lines.join('\n') })
    }
    if (topic === 'humming') {
      // 两种入口：直接给音高序列，或给一段哼唱音频（本地 YIN 追踪）。
      let pitches = Array.isArray(args.pitches) ? args.pitches.map(Number) : null
      let traced = null
      if (pitches === null && args.path !== undefined && args.path !== null && String(args.path).trim() !== '') {
        traced = notesFromFile(String(args.path), { minDurationSec: Number(args.minDurationSec) || 0.14 })
        if (traced.ok !== true) return traced
        // 低频（< ~93Hz）是呼吸/桌面震动的误判，不是哼唱：先剔除，后面的调性判断和旋律都干净
        const keptNotes = traced.notes.filter((note) => Number(note.midi) >= 42)
        if (keptNotes.length >= 2) traced.notes = keptNotes
        pitches = traced.notes.map((note) => note.midi)
      }
      const report = intakeHumming(pitches === null ? [] : pitches, { scale: String(args.scale || 'major'), tonicPc: Number(args.tonicPc) || 0 })
      if (report.ok !== true) return report
      const lines = ['# 哼唱 → 候选旋律', '',
        '- 提取轮廓：' + report.contour.join(' · '),
        '- 量化后：' + report.melody.map((note) => note.midi).join(' · '),
        '- 平均误差 ' + String(report.averageError) + ' 半音',
        report.detected === null ? '' : '- 听起来更像：' + ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][report.detected.tonicPc] + (report.detected.scaleId === 'natural-minor' ? ' 自然小调' : ' 大调') + '（平均 ' + String(report.detected.error) + ' 半音）' + (report.transposeSemitones === 0 ? '' : '；整体移 ' + String(report.transposeSemitones) + ' 半音对齐到工程调'),
        report.modeMismatch === true ? '- 注意：哼唱是大调、工程是小调（或反过来）——调式不同会被吸附，失真会多一些' : '',
        '',
        '> ' + report.note].filter((line) => line !== '')
      const melodyDur = traced === null ? [] : report.melody.map((unused, index) => {
        const note = traced.notes[index]
        return note !== undefined && Number.isFinite(Number(note.durationSec)) ? Math.round(Number(note.durationSec) * 1000) / 1000 : 0.3
      })
      return Object.assign({ ok: true }, report, { melodyDur }, traced === null ? {} : { traced: { notes: traced.notes, seconds: traced.seconds, noteCount: traced.noteCount } }, { text: lines.join('\n') + (traced === null ? '' : '\n\n' + renderPitch(traced)) })
    }
    const session = loadSessionFromDisk(String(args.id || ''), projectDir)
    if (session === undefined) return { ok: false, error: '找不到会话：' + String(args.id || '') + '（先调用 intake start）' }
    if (topic === 'status') return Object.assign({ ok: true, session }, { text: renderIntake(session) })
    if (topic === 'next') {
      const next = intakeNext(session)
      return Object.assign({ ok: true, session }, next, { text: renderIntake(next) })
    }
    if (topic === 'answer') {
      const result = intakeAnswer(session, String(args.question || ''), String(args.choice || ''))
      saveSessionToDisk(session, projectDir)
      if (result.ok !== true) return result
      return Object.assign({ ok: true, session }, result, { text: '# 已记录：' + result.slot.key + ' = ' + String(result.slot.value) + '（置信 ' + String(result.slot.after) + '）' + (result.next && result.next.question !== null ? '\n\n下一个问题：' + result.next.question.why : '\n\n问题问完了，可以试听或收口。') })
    }
    if (topic === 'sample') {
      const pair = intakeSample(session)
      // 试听 A/B：render 为 true 时真渲染两段 8 小节片段，返回文件路径。
      if (args.render === true && pair.ok === true) {
        const abDir = join(projectDir, '.music-hub', 'sessions', session.id)
        mkdirSync(abDir, { recursive: true })
        const audio = {}
        for (const side of ['left', 'right']) {
          const styleId = side === 'left' ? pair.left.id : pair.right.id
          const plan = buildPlan({ title: 'AB ' + side, genre: 'pop', style: styleId, structure: [{ kind: 'verse', bars: 4 }, { kind: 'chorus', bars: 4 }] })
          const composed = compose({ plan })
          if (composed.ok !== true) { audio[side] = { ok: false, error: composed.error }; continue }
          const outDir = join(abDir, 'round-' + String(pair.round) + '-' + side)
          const rendered = renderCompositionAudio(composed, outDir)
          audio[side] = rendered.ok === true
            ? { ok: true, style: styleId, file: rendered.mix.path, seconds: rendered.mix.seconds || rendered.seconds }
            : { ok: false, error: rendered.error }
        }
        return Object.assign({ ok: true, session }, pair, { audio }, { text: renderIntake(pair) + '\n\n- A 音频：' + String(audio.left && audio.left.file ? audio.left.file : '渲染失败') + '\n- B 音频：' + String(audio.right && audio.right.file ? audio.right.file : '渲染失败') })
      }
      return Object.assign({ ok: true, session }, pair, { text: renderIntake(pair) })
    }
    if (topic === 'choose') {
      const result = intakeChoose(session, String(args.side || ''))
      saveSessionToDisk(session, projectDir)
      if (result.ok !== true) return result
      const lines = ['# 已记录选择 · 第 ' + String(result.round) + ' 轮 → ' + result.chosen, '', '- 偏好：' + Object.entries(result.after).map(([key, value]) => key + ' ' + String(value)).join(' · '), result.remaining > 0 ? '- 还能比较 ' + String(result.remaining) + ' 轮' : '- 比较结束，可以收口']
      return Object.assign({ ok: true, session }, result, { text: lines.join('\n') })
    }
    if (topic === 'boundary') {
      const result = intakeBoundary(session)
      const lines = ['# 边界确认', '', '- 极端版本：' + result.extreme.label, '- 问题：' + result.question, '', '> ' + result.note]
      return Object.assign({ ok: true, session }, result, { text: lines.join('\n') })
    }
    if (topic === 'finalize') {
      const result = intakeFinalize(session)
      saveSessionToDisk(session, projectDir)
      if (result.ok !== true) return result
      return Object.assign({ ok: true, session }, result, { text: renderIntake(result) })
    }
    return { ok: false, error: '未知 intake 主题：' + topic }
  }

  if (op === 'reverse') {
    const topic = String(args.topic || 'audio')
    if (topic === 'patch-table') {
      const table = buildPatchTable()
      return { ok: true, count: table.length, patches: table.map((row) => ({ id: row.id, family: row.family, fingerprint: row.fingerprint })), text: '# 音色参考表\n\n' + table.map((row) => '- ' + row.id + '（' + row.family + '）质心 ' + String(row.fingerprint.centroidHz) + ' Hz · attack ' + String(row.fingerprint.attackMs) + ' ms').join('\n') }
    }
    if (topic === 'lyrics') {
      const source = args.text !== undefined && args.text !== null && String(args.text).trim() !== ''
        ? String(args.text)
        : (args.slug !== undefined && args.slug !== null ? (requireProject(projectDir, args.slug).project || {}).lyrics || '' : '')
      const report = reverseLyrics(source)
      return report.ok === true ? Object.assign({}, report, { text: renderLyricReverse(report) }) : report
    }
    if (topic === 'audio' || topic === 'report') {
      const target = String(args.path || '')
      if (target === '') return { ok: false, error: '需要 path（音频文件路径）。' }
      const features = analyzeAudioFile(target, { seconds: Number(args.seconds) || 45 })
      if (features.ok !== true) return features
      const traits = featuresToTraits(features)
      const styleMatch = matchStyles(traits, 3)
      const eraMatch = matchEras(features, 2)
      const patchMatch = matchPatches(features.fingerprint, 3)
      const description = describeTrack({ features, styleMatch, eraMatch, patchMatch })
      const report = { ok: true, features, traits, styleMatch, eraMatch, patchMatch, prompt: description.prompt, parts: description.parts, confidence: description.confidence, note: description.note }
      return topic === 'audio'
        ? Object.assign({}, report, { text: renderAudioFeatures(features) + '\n\n' + renderReverse(report) })
        : Object.assign({}, report, { text: renderReverse(report) })
    }
    return { ok: false, error: '未知 reverse 主题：' + topic + '（audio / report / patch-table）' }
  }


  if (op === 'catalog' || op === 'engines') {
    return catalogPayload(ctx, projectDir)
  }

  if (op === 'list') {
    return { ok: true, projectDir, projects: listProjects(projectDir) }
  }

  if (op === 'get') {
    const found = requireProject(projectDir, args.slug)
    if (found.error !== undefined) return found.error
    return { ok: true, projectDir, slug: found.slug, project: found.project, file: projectFile(projectDir, found.slug) }
  }

  if (op === 'plan') {
    const plan = buildPlan(args)
    const saved = applyPlan(projectDir, plan)
    const traced = requireProject(projectDir, saved.slug)
    if (traced.error === undefined) {
      recordTrace(traced.project, {
        stage: 'plan',
        title: plan.spec.title,
        bpm: plan.spec.bpm,
        key: plan.spec.key,
        genre: plan.spec.genreId,
        sections: plan.sections.length,
      })
      saveProject(projectDir, traced.slug, traced.project)
    }
    return { ok: true, projectDir, slug: saved.slug, plan, file: projectFile(projectDir, saved.slug) }
  }

  if (op === 'prompt') {
    const found = requireProject(projectDir, args.slug || (args.title ? slugify(args.title) : ''))
    if (found.error !== undefined) return found.error
    let prompts = buildPrompts({
      plan: found.project.plan,
      engine: args.engine || found.project.engine,
      lyricsText: args.lyrics !== undefined ? String(args.lyrics) : found.project.lyrics,
      dialect: args.dialect,
      cues: args.cues === true,
      voice: found.project.voice || null,
      persona: found.project.persona !== undefined && found.project.persona !== null ? PERSONAS[found.project.persona] || null : null,
    })
    // Closed loop: measurements from the project feed back into concrete prompt edits.
    const feedback = promptFeedback({
      plan: found.project.plan,
      qc: found.project.qc,
      voice: found.project.voice,
      audio: found.project.audio,
      takes: found.project.takes,
      prompts,
    })
    let applied = null
    if (args.applyFeedback === true) {
      applied = applyFeedback(prompts, feedback)
      if (applied.ok === true) prompts = applied.prompts
    }
    return { ok: true, projectDir, slug: found.slug, prompts, feedback, applied }
  }

  if (op === 'qc') {
    const found = requireProject(projectDir, args.slug || (args.title ? slugify(args.title) : ''))
    if (found.error !== undefined) {
      if (typeof args.lyrics !== 'string' || args.lyrics.trim() === '') return found.error
      const loose = qcLyrics({ text: args.lyrics, spec: {}, plan: null })
      return { ok: true, projectDir, slug: null, qc: loose }
    }
    const text = typeof args.lyrics === 'string' && args.lyrics.trim() !== '' ? args.lyrics : found.project.lyrics
    const qc = qcLyrics({ text, spec: found.project.plan.spec, plan: found.project.plan, title: found.project.plan.spec.title })
    if (typeof args.lyrics === 'string' && args.lyrics.trim() !== '') {
      found.project.lyrics = args.lyrics
    }
    found.project.qc = qc
    saveProject(projectDir, found.slug, found.project)
    return { ok: true, projectDir, slug: found.slug, qc }
  }

  if (op === 'audio') {
    const path = resolveInputPath(args.path || args.filePath, projectDir)
    const audio = await analyzeAudio(path, { maxDurationSec: findEngine(args.engine).maxDurationSec })
    const result = { ok: audio.ok === true, projectDir, audio }
    if (audio.ok !== true) result.error = audio.error
    if (audio.ok === true) {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error === undefined) {
        found.project.audio = audio
        saveProject(projectDir, found.slug, found.project)
        return { ok: true, projectDir, slug: found.slug, audio }
      }
    }
    return result
  }

  if (op === 'delivery') {
    const found = requireProject(projectDir, args.slug)
    if (found.error !== undefined) return found.error
    const delivery = Object.assign(emptyDelivery(), found.project.delivery || {}, args.delivery || {})
    const gate = checkDelivery({
      plan: found.project.plan,
      delivery,
      audio: found.project.audio,
      qc: found.project.qc,
      engine: args.engine || found.project.engine,
    })
    found.project.delivery = delivery
    found.project.deliveryGate = gate
    found.project.deliveryVerdict = gate.verdict
    saveProject(projectDir, found.slug, found.project)
    return { ok: true, projectDir, slug: found.slug, gate, delivery }
  }

  if (op === 'compose') {
    const found = requireProject(projectDir, args.slug)
    if (found.error !== undefined) return found.error
    const baseOptions = {
      plan: found.project.plan,
      lyricsText: typeof args.lyrics === 'string' && args.lyrics.trim() !== '' ? args.lyrics : found.project.lyrics,
      dialect: args.dialect,
      meter: args.meter,
      groove: args.groove,
      voice: found.project.voice !== undefined && found.project.voice !== null ? found.project.voice : null,
      arrange: args.arrange === true,
      voicing: args.voicing,
      tensions: args.tensions === true,
      bassStyle: args.bassStyle,
      reharm: args.reharm === true,
      counterpoint: args.counterpoint,
      persona: args.persona,
      melodySeed: Array.isArray(args.melodySeed) ? args.melodySeed.map(Number).filter((value) => Number.isFinite(value)) : undefined,
      melodySeedDur: Array.isArray(args.melodySeedDur) ? args.melodySeedDur.map(Number).filter((value) => Number.isFinite(value)) : undefined,
      double: args.double === true,
      harmony: args.harmony === true,
      seedSections: args.seedSections === 'vocal' ? 'vocal' : undefined,
    }
    let search = null
    let composition = null
    if (args.search !== undefined && args.search !== null && args.search !== false) {
      const wanted = args.search === true ? 8 : Number(args.search) || 8
      search = searchCompositions({
        plan: found.project.plan,
        candidates: wanted,
        base: {
          lyricsText: baseOptions.lyricsText,
          dialect: baseOptions.dialect,
          meter: baseOptions.meter,
          groove: baseOptions.groove,
          voice: baseOptions.voice,
          humanize: found.project.plan.spec.humanize === null ? undefined : found.project.plan.spec.humanize,
          arrange: baseOptions.arrange,
          voicing: baseOptions.voicing,
          tensions: baseOptions.tensions,
          bassStyle: baseOptions.bassStyle,
          reharm: baseOptions.reharm,
          persona: baseOptions.persona,
          melodySeed: baseOptions.melodySeed,
        },
        voice: baseOptions.voice,
        qc: found.project.qc,
      })
      if (search.ok !== true) return search
      composition = search.best.composition
    } else {
      composition = compose(Object.assign({}, baseOptions, { variantSeed: args.variantSeed }))
      if (composition.ok !== true) return composition
    }
    const verdict = critique({ composition, plan: found.project.plan, voice: baseOptions.voice, qc: found.project.qc })
    const midi = writeCompositionMidi(composition)
    const dir = projectRoot(projectDir, found.slug)
    writeFileSync(join(dir, 'composition.mid'), midi.buffer)
    writeFileSync(join(dir, 'chords.md'), composition.chart + '\n', 'utf8')
    found.project.composition = {
      key: composition.key,
      bpm: composition.bpm,
      feel: composition.feel,
      totals: composition.totals,
      warnings: composition.warnings,
      midi: midi.summary,
      chosenSeed: search === null ? (Number(args.variantSeed) || 0) : search.best.variantSeed,
      score: verdict.ok === true ? verdict.score : null,
      generatedAt: new Date().toISOString(),
      seed: Array.isArray(args.melodySeed) && args.melodySeed.length >= 2
        ? {
          notes: args.melodySeed.map(Number).filter((value) => Number.isFinite(value)),
          durations: Array.isArray(args.melodySeedDur) ? args.melodySeedDur.map(Number).filter((value) => Number.isFinite(value)) : [],
          sections: args.seedSections === 'vocal' ? 'vocal' : 'first',
        }
        : null,
      arrange: { double: args.double === true, harmony: args.harmony === true },
    }
    recordTrace(found.project, {
      stage: 'compose',
      bpm: composition.bpm,
      key: composition.key,
      seedNotes: found.project.composition.seed === null ? 0 : found.project.composition.seed.notes.length,
      seedSections: found.project.composition.seed === null ? null : found.project.composition.seed.sections,
      search: search === null ? null : search.candidates.length,
      voicing: args.voicing || null,
      humanize: args.humanize || null,
      variantSeed: composition.chosenSeed === undefined ? (Number(args.variantSeed) || 0) : composition.chosenSeed,
      warnings: composition.warnings.length,
    })
    // Persist the choices so render/export reproduce the same performance.
    found.project.plan.spec.arrange = args.arrange === true
    found.project.plan.spec.variantSeed = found.project.composition.chosenSeed
    saveProject(projectDir, found.slug, found.project)
    return {
      ok: true,
      projectDir,
      slug: found.slug,
      composition,
      critique: verdict,
      search,
      midi: midi.summary,
      files: [
        { name: 'composition.mid', bytes: midi.buffer.length, path: join(dir, 'composition.mid') },
        { name: 'chords.md', bytes: Buffer.byteLength(composition.chart, 'utf8'), path: join(dir, 'chords.md') },
      ],
    }
  }

  if (op === 'critic') {
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const spec = found.project.plan.spec || {}
    const composition = compose({
      plan: found.project.plan,
      lyricsText: found.project.lyrics,
      voice: found.project.voice || null,
      dialect: spec.dialectId,
      meter: spec.meter,
      groove: args.groove,
      arrange: args.arrange === true,
      variantSeed: args.variantSeed,
    })
    if (composition.ok !== true) return composition
    const result = critique({ composition, plan: found.project.plan, voice: found.project.voice, qc: found.project.qc, weights: args.weights })
    return { ok: true, projectDir, slug: found.slug, critique: result }
  }

  if (op === 'craft') {
    if (typeof args.lyrics === 'string' && args.lyrics.trim() !== '') {
      const found = requireProject(projectDir, args.slug || (args.title ? slugify(args.title) : ''))
      if (found.error !== undefined) return found.error
      found.project.lyrics = args.lyrics
      saveProject(projectDir, found.slug, found.project)
      const report = craft({ text: args.lyrics, title: found.project.plan.spec.title, plan: found.project.plan })
      return { ok: true, projectDir, slug: found.slug, craft: report }
    }
    const found = requireProject(projectDir, args.slug || (args.title ? slugify(args.title) : ''))
    if (found.error !== undefined) return found.error
    const report = craft({ text: found.project.lyrics, title: found.project.plan.spec.title, plan: found.project.plan })
    return { ok: true, projectDir, slug: found.slug, craft: report }
  }

  if (op === 'rhyme') {
    // English: phoneme-level rhyme from CMUdict, plus the spelling-based fallback.
    const englishWords = String(args.line || args.word || '').split(/[\s,，、]+/).filter((entry) => /^[a-zA-Z']+$/.test(entry))
    const phonemeSection = englishWords.length > 0
      ? { groups: rhymeGroupsOf(englishWords), coverage: cmuCoverage(englishWords) }
      : null
    const source = String(args.word || args.line || '').trim()
    if (source === '') return { ok: false, error: '需要 word（或 line，取行尾词）。' }
    const words = source.match(/[A-Za-z][A-Za-z'-]*/g) || []
    const word = String(args.word || (words.length > 0 ? words[words.length - 1] : '')).toLowerCase()
    const options = rhymeSuggestions(word, { limit: args.limit })
    // Phoneme-level answer from CMUdict: the dictionary key and the honest classification.
    const phonemeKey = dictionaryRhymeKey(word)
    const phonemeGroups = phonemeSection
    const nearWords = options.near.filter((entry) => {
      const kind = phonemeRhyme(word, typeof entry === 'string' ? entry : (entry.word || ''))
      return kind !== null && kind.kind === 'near'
    })
    return {
      ok: true, word, key: rhymeKey(word), perfect: options.perfect, near: options.near, source,
      phonemes: phonemeKey === null ? null : { key: phonemeKey, groups: phonemeGroups, nearVerified: nearWords },
      dictionary: phonemeKey === null ? '这个词不在 CMUdict 里，上面的结果来自拼写规则' : 'CMUdict 音素级',
    }
  }

  if (op === 'voice') {
    if (args.voiceAction === 'compare') {
      const first = args.path ? await analyzeVoice(resolveInputPath(args.path, projectDir), { seconds: args.seconds }) : null
      const second = args.comparePath ? await analyzeVoice(resolveInputPath(args.comparePath, projectDir), { seconds: args.seconds }) : null
      if (first === null || second === null) return { ok: false, error: 'compare 需要 path 与 comparePath 两个文件。' }
      const comparison = compareVoices(first, second)
      return { ok: comparison.ok === true, projectDir, comparison, voice: first, second }
    }
    const path = resolveInputPath(args.path || args.filePath, projectDir)
    const voice = await analyzeVoice(path, { seconds: args.seconds })
    if (voice.ok !== true) return voice
    if (typeof args.slug === 'string' && args.slug.trim() !== '') {
      const found = requireProject(projectDir, args.slug)
      if (found.error === undefined) {
        found.project.voice = {
          file: voice.file,
          name: voice.name,
          profile: voice.profile,
          pitch: voice.pitch,
          timbre: voice.timbre,
          analyzedAt: new Date().toISOString(),
        }
        saveProject(projectDir, found.slug, found.project)
        return { ok: true, projectDir, slug: found.slug, voice, saved: true }
      }
    }
    return { ok: true, projectDir, voice, saved: false }
  }

  if (op === 'theory') {
    const topic = String(args.topic || 'scales')
    if (topic === 'scales') return { ok: true, scales: listScales() }
    if (topic === 'dialects') return { ok: true, dialects: listDialects() }
    if (topic === 'chords') {
      const keyName = String(args.key || 'C major')
      const tonicName = keyName.split(/\s+/)[0]
      const scaleId = String(args.scale || (args.dialect ? (findDialect(args.dialect) || {}).scale : '') || (/(minor|min|小调)/i.test(keyName) ? 'natural-minor' : 'major'))
      const dialect = findDialect(args.dialect)
      return {
        ok: true,
        key: keyName,
        tonic: tonicName,
        scale: scaleId,
        notes: spellScale(tonicName, scaleId),
        chords: diatonicChords(tonicName, scaleId, { seventh: args.seventh === true }),
        dialect: dialect === null ? null : { id: dialect.id, label: dialect.label, chords: dialect.chordLabels, progressions: dialect.progressions },
      }
    }
    if (topic === 'analyze') {
      const keyName = String(args.key || 'C major')
      if (typeof args.chords === 'string' || Array.isArray(args.chords)) {
        const symbols = Array.isArray(args.chords)
          ? args.chords.map((entry) => String(entry))
          : String(args.chords).split(/[\s,|]+/).filter(Boolean)
        return Object.assign({ ok: true }, analyzeProgression(symbols, keyName, args.scale))
      }
      const notes = Array.isArray(args.notes) ? args.notes : String(args.notes || '').split(/[\s,]+/).filter(Boolean)
      if (notes.length === 0) return { ok: false, error: 'analyze 需要 chords（和弦串）或 notes（音名/音高）。' }
      const histogram = pitchHistogram(notes)
      return Object.assign({ ok: true, notes, histogram }, identifyKey(histogram))
    }
    if (topic === 'transpose') {
      const semitones = Number(args.semitones) || 0
      if (Array.isArray(args.notes) || typeof args.notes === 'string') {
        const notes = Array.isArray(args.notes) ? args.notes : String(args.notes).split(/[\s,]+/).filter(Boolean)
        return { ok: true, semitones, notes: transposeNotes(notes, semitones).map((note) => midiToNote(note)) }
      }
      if (typeof args.chords === 'string' || Array.isArray(args.chords)) {
        const symbols = Array.isArray(args.chords) ? args.chords : String(args.chords).split(/[\s,|]+/).filter(Boolean)
        const analysis = analyzeProgression(symbols, String(args.key || 'C major'), args.scale)
        const shifted = analysis.analysis.map((entry) => {
          if (entry.rootPc === null) return entry.symbol
          const target = (entry.rootPc + semitones + 120) % 12
          return midiToNote(60 + target).replace(/-?\d+$/, '') + (entry.quality === 'maj' ? '' : entry.quality === 'min' ? 'm' : entry.quality)
        })
        return { ok: true, semitones, from: symbols, to: shifted }
      }
      return { ok: false, error: 'transpose 需要 notes 或 chords。' }
    }
    return { ok: false, error: '未知 theory 主题：' + topic + '（scales / dialects / chords / analyze / transpose）' }
  }

  if (op === 'rhythm') {
    const topic = String(args.topic || 'meters')
    if (topic === 'meters') return { ok: true, meters: listMeters() }
    if (topic === 'grooves') return { ok: true, grooves: listGrooves(), meter: meterOf(args.meter), forMeter: listGrooves().map((entry) => entry.id).filter((id) => GROOVES[id] !== undefined) }
    if (topic === 'quantize') {
      const positions = Array.isArray(args.positions) ? args.positions.map(Number) : String(args.positions || '').split(/[\s,]+/).filter(Boolean).map(Number)
      return Object.assign({ ok: true }, quantizeOnsets(positions, { grid: args.grid, swing: args.swing, bpm: args.bpm }))
    }
    if (topic === 'syncopation') {
      const positions = Array.isArray(args.positions) ? args.positions.map(Number) : String(args.positions || '').split(/[\s,]+/).filter(Boolean).map(Number)
      return Object.assign({ ok: true }, syncopationScore(positions, args.meter || '4/4'))
    }
    if (topic === 'learn') {
      const path = resolveInputPath(args.path || args.filePath || args.dir, projectDir)
      if (path === '') return { ok: false, error: '需要 path（参考音频文件）。' }
      const learned = await learnFeel(path, { seconds: args.seconds, hop: args.hop, minBpm: args.minBpm, maxBpm: args.maxBpm })
      if (learned.ok !== true) return learned
      // Persist the learned template so compose can use it without the audio again.
      const found = requireProject(projectDir, args.slug || '')
      if (found.error === undefined) {
        found.project.feel = learned
        saveProject(projectDir, found.slug, found.project)
        learned.saved = found.slug
      }
      return { ok: true, feel: learned }
    }
    return { ok: false, error: '未知 rhythm 主题：' + topic + '（meters / grooves / quantize / syncopation / learn）' }
  }

  if (op === 'motif') {
    const topic = String(args.topic || 'transform')
    if (topic === 'transform') {
      const contour = Array.isArray(args.contour) ? args.contour.map(Number) : String(args.contour || '').split(/[\s,]+/).filter(Boolean).map(Number)
      if (contour.length === 0) return { ok: false, error: '需要 contour（相对第一个音的音程数组）或 notes。' }
      const result = transformContour(contour, args.operation || 'repeat', { step: args.step })
      return { ok: true, operation: args.operation || 'repeat', input: contour, contour: result.contour, detail: result.notes }
    }
    if (topic === 'voicing') {
      const symbols = Array.isArray(args.chords) ? args.chords : String(args.chords || '').split(/[\s,|]+/).filter(Boolean)
      const keyName = String(args.key || 'C major')
      const analysis = analyzeProgression(symbols, keyName, args.scale)
      const chordEvents = analysis.analysis.map((entry, index) => ({
        symbol: entry.symbol,
        degree: entry.degree,
        startTick: index * 1920,
        beats: 4,
        notes: entry.rootPc === null ? [60, 64, 67] : diatonicChords(keyName.split(/\s+/)[0], analysis.scale).find((chord) => chord.rootPc === entry.rootPc && chord.quality === entry.quality)?.intervals.map((interval) => 48 + ((entry.rootPc - (48 % 12) + 12) % 12) + interval) || [60, 64, 67],
      }))
      return Object.assign({ ok: true, key: keyName, scale: analysis.scale }, checkVoiceLeading(chordEvents, { leadingTonePc: /minor|min/i.test(keyName) ? undefined : (analysis.tonicPc + 11) % 12 }))
    }
    if (topic === 'analyze') {
      const notes = Array.isArray(args.notes) ? args.notes : []
      if (notes.length === 0) return { ok: false, error: 'analyze 需要 notes 数组（每项 {midi,tick,dur} 或音名）。' }
      const normalized = notes.map((note) => (typeof note === 'number' ? { midi: note, tick: 0, dur: 480 } : note))
      const symbols = Array.isArray(args.chords) ? args.chords : String(args.chords || '').split(/[\s,|]+/).filter(Boolean)
      const keyName = String(args.key || 'C major')
      const analysis = analyzeProgression(symbols, keyName, args.scale)
      const chordEvents = analysis.analysis.map((entry, index) => ({ startTick: index * 1920, beats: 4, notes: [60] }))
      return Object.assign({ ok: true }, analyzeMelody(normalized, chordEvents, {}))
    }
    return { ok: false, error: '未知 motif 主题：' + topic + '（transform / analyze / voicing）' }
  }

  if (op === 'mix' && String(args.topic || '') === 'match') {
    const probe = probeMatchering()
    if (probe.available !== true) {
      return { ok: false, error: 'Matchering 未安装：' + String(probe.install), probe, text: renderMatchering(probe) }
    }
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const reference = String(args.reference || '')
    if (reference === '') return { ok: false, error: '需要 reference（参考曲路径）。' }
    const mixPath = join(projectDir, '.music-hub', found.slug, 'mix.wav')
    if (existsSync(mixPath) === false) return { ok: false, error: '这个工程还没有渲染过：先跑 audio 或 mix render，生成 .music-hub/' + found.slug + '/mix.wav。' }
    const out = args.out === undefined ? defaultOutPath(projectDir, found.slug) : String(args.out)
    const result = matchMaster({ target: mixPath, reference, out })
    return Object.assign({ ok: result.ok === true, projectDir, slug: found.slug }, result, { text: renderMatchering(result) })
  }

  if (op === 'mix') {
    const topic = String(args.topic || 'plan')
    if (topic === 'plan') {
      const found = requireProject(projectDir, args.slug || '')
      const spec = found.error === undefined ? (found.project.plan.spec || {}) : {}
      const dialect = findDialect(args.dialect || spec.dialectId || '')
      const plan = mixPlan({ genreId: spec.genreId || args.genre || 'pop', dialect, meter: spec.meter || args.meter || '4/4' })
      plan.slug = found.error === undefined ? found.slug : null
      return plan
    }
    if (topic === 'stems' || topic === 'rpp') {
      const found = requireProject(projectDir, args.slug)
      if (found.error !== undefined) return found.error
      const composition = compose({
        plan: found.project.plan,
        lyricsText: found.project.lyrics,
        voice: found.project.voice || null,
        dialect: found.project.plan.spec.dialectId,
        meter: found.project.plan.spec.meter,
      })
      if (composition.ok !== true) return composition
      const dir = projectRoot(projectDir, found.slug)
      if (topic === 'stems') {
        const written = writeStems(dir, composition)
        return { ok: true, projectDir, slug: found.slug, dir: written.dir, files: written.files, manifest: written.manifest }
      }
      const stems = midiStems(composition)
      const rpp = writeReaperProject({ title: found.project.plan.spec.title, bpm: composition.bpm, meter: composition.meter.id, sections: composition.sections, stems: stems.stems })
      writeFileSync(join(dir, 'session.rpp'), rpp.text, 'utf8')
      writeFileSync(join(dir, 'stems', 'manifest.json'), JSON.stringify({ bpm: rpp.bpm, meter: rpp.meter, tracks: rpp.tracks }, null, 2), 'utf8')
      return { ok: true, projectDir, slug: found.slug, rpp: { file: join(dir, 'session.rpp'), tracks: rpp.tracks, markers: rpp.markers, seconds: rpp.seconds, bytes: Buffer.byteLength(rpp.text, 'utf8') } }
    }
    if (topic === 'balance') {
      const dir = resolveInputPath(args.dir || args.path, projectDir)
      return analyzeStems(dir)
    }
    if (topic === 'phase') {
      let dir = projectDir
      if (args.dir !== undefined && args.dir !== null) {
        dir = resolveInputPath(args.dir, projectDir)
      } else {
        const found = requireProject(projectDir, args.slug || '')
        dir = found.error === undefined ? join(projectRoot(projectDir, found.slug), 'stems') : projectDir
      }
      return analyzePhase(dir, { seconds: args.seconds })
    }
    if (topic === 'gains') {
      let dir = projectDir
      if (args.dir !== undefined && args.dir !== null) {
        dir = resolveInputPath(args.dir, projectDir)
      } else {
        const found = requireProject(projectDir, args.slug || '')
        dir = found.error === undefined ? join(projectRoot(projectDir, found.slug), 'stems') : projectDir
      }
      const stems = await analyzeStems(dir)
      if (stems.ok !== true) return stems
      const gains = suggestGains(stems.stems, { limitDb: args.limitDb })
      gains.dir = dir
      return gains
    }
    if (topic === 'master') {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error !== undefined) return found.error
      const dir = projectRoot(projectDir, found.slug)
      const source = args.path !== undefined && args.path !== null ? resolveInputPath(args.path, projectDir) : join(dir, 'mix.wav')
      const target = args.out !== undefined && args.out !== null ? resolveInputPath(args.out, projectDir) : join(dir, 'master.wav')
      const result = await twoPassLoudnorm(source, target, { integrated: args.integrated, truePeak: args.truePeak, lra: args.lra, sampleRate: args.sampleRate })
      if (result.ok !== true) return result
      const after = await analyzeAudio(target)
      return {
        ok: true,
        projectDir,
        slug: found.slug,
        master: Object.assign({}, result, {
          after: after.ok === true ? { integrated: after.loudness.integrated, truePeak: after.loudness.truePeak, duration: after.format.duration } : null,
        }),
      }
    }
    if (topic === 'synth') {
      return Object.assign({ ok: true }, await probeSynth())
    }
    if (topic === 'automix') {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error !== undefined) return found.error
      const spec = found.project.plan.spec || {}
      const composition = compose({
        plan: found.project.plan,
        lyricsText: found.project.lyrics,
        voice: found.project.voice || null,
        dialect: spec.dialectId,
        meter: spec.meter,
        groove: args.groove,
        arrange: spec.arrange === true,
        variantSeed: spec.variantSeed,
        voicing: spec.voicing,
        tensions: spec.tensions === true,
        counterpoint: spec.counterpoint,
      })
      if (composition.ok !== true) return composition
      const report = await automix({ composition, dir: projectRoot(projectDir, found.slug), rounds: args.rounds, toleranceDb: args.toleranceDb, sampleRate: args.sampleRate })
      if (report.ok !== true) return report
      return { ok: true, projectDir, slug: found.slug, automix: { ok: true, converged: report.converged, rounds: report.rounds, maxRounds: report.maxRounds, toleranceDb: report.toleranceDb, gains: report.gains, eq: report.eq, history: report.history, mix: report.mix, note: report.note } }
    }
    if (topic === 'render') {
      const found = requireProject(projectDir, args.slug)
      if (found.error !== undefined) return found.error
      const spec = found.project.plan.spec || {}
      const storedSeed = found.project.composition !== null && found.project.composition !== undefined && found.project.composition.seed !== null && found.project.composition.seed !== undefined ? found.project.composition.seed : null
      const storedArrange = found.project.composition !== null && found.project.composition !== undefined && found.project.composition.arrange !== null && found.project.composition.arrange !== undefined ? found.project.composition.arrange : null
      const storedNotes = storedSeed !== null && Array.isArray(storedSeed.notes) ? storedSeed.notes : []
      const storedDurations = storedSeed !== null && Array.isArray(storedSeed.durations) ? storedSeed.durations : []
      const composition = compose({
        plan: found.project.plan,
        lyricsText: found.project.lyrics,
        voice: found.project.voice || null,
        dialect: spec.dialectId,
        meter: spec.meter,
        groove: args.groove,
        melodySeed: storedNotes.length >= 2 ? storedNotes : undefined,
        melodySeedDur: storedDurations.length === storedNotes.length && storedDurations.length >= 2 ? storedDurations : undefined,
        seedSections: storedSeed !== null && storedSeed.sections === 'vocal' ? 'vocal' : undefined,
        double: storedArrange !== null ? storedArrange.double === true : false,
        harmony: storedArrange !== null ? storedArrange.harmony === true : false,
        variantSeed: found.project.composition !== null && found.project.composition !== undefined && Number.isFinite(Number(found.project.composition.chosenSeed)) ? Number(found.project.composition.chosenSeed) : args.variantSeed,
      })
      if (composition.ok !== true) return composition
      // 音色覆盖：项目里存的选择 < 本次传入的选择；未知 id 直接忽略（会退回默认）
      {
        const patchArgs = args.patches !== null && typeof args.patches === 'object' ? args.patches : null
        const storedPatches = found.project.patches !== null && typeof found.project.patches === 'object' ? found.project.patches : null
        const merged = Object.assign({}, storedPatches || {}, patchArgs || {})
        const clean = {}
        for (const [stem, id] of Object.entries(merged)) {
          if (typeof id === 'string' && id !== '' && getPatch(id) !== null) clean[stem] = id
        }
        if (Object.keys(clean).length > 0) composition.patches = Object.assign({}, composition.patches || {}, clean)
        if (patchArgs !== null && Object.keys(clean).length > 0) found.project.patches = clean
      }
      const dir = projectRoot(projectDir, found.slug)
      const wantAce = ['ace-step', 'ace', 'acestep'].includes(String(args.engine || '').toLowerCase())
      if (wantAce === true) {
        const probe = probeAceStep()
        if (probe.available !== true) return { ok: false, error: 'ACE-Step 未就绪：' + probe.notes.join('；'), probe }
        const sections = Array.isArray(composition.sections) ? composition.sections : []
        const totalTicks = sections.reduce((sum, section) => sum + (Number(section.ticks) || 0), 0)
        const songSeconds = Math.round((totalTicks / 480) * (60 / (Number(composition.bpm) || 120)))
        const requestedSec = Number(args.durationSec || args.seconds || 0)
        const durationSec = Math.max(8, Math.min(240, requestedSec > 0 ? requestedSec : Math.min(songSeconds || 30, 30)))
        const prompt = String(args.prompt || [spec.genreLabel || spec.genre, Array.isArray(spec.mood) ? spec.mood.join(' ') : spec.mood, spec.vocal, spec.instrumentText].filter(Boolean).join(', ') || 'warm city pop, female vocal, mellow')
        const lyrics = typeof args.lyrics === 'string' && args.lyrics.trim() !== '' ? args.lyrics : String(found.project.lyrics || '')
        const aceSeed = args.variantSeed === undefined || args.variantSeed === null ? (Number(spec.variantSeed) || 42) : Number(args.variantSeed)
        const aceOut = join(dir, 'ace.wav')
        const generated = aceStepGenerate({
          prompt,
          lyrics,
          duration: durationSec,
          steps: Number(args.steps) || 8,
          seed: aceSeed,
          keyscale: spec.key,
          out: aceOut,
          timeoutMs: Number(args.timeoutMs) || 45 * 60 * 1000,
        })
        if (generated.ok !== true) return { ok: false, error: 'ACE-Step 推理失败：' + String(generated.error || ''), probe: generated.probe || probe }
        copyFileSync(aceOut, join(dir, 'mix.wav'))
        const measurement = await analyzeAudio(aceOut)
        let take = null
        try {
          const takesDir = join(dir, 'takes')
          if (existsSync(takesDir) === false) mkdirSync(takesDir, { recursive: true })
          const usedNumbers = (Array.isArray(found.project.takes) ? found.project.takes : [])
            .map((entry) => Number(String(entry.id || '').replace(/[^0-9]/g, '')) || 0)
          const takeId = 'take-' + String(Math.max(0, ...usedNumbers) + 1).padStart(2, '0')
          const takeRel = 'takes/' + takeId + '.wav'
          copyFileSync(aceOut, join(dir, takeRel))
          take = {
            id: takeId,
            engine: 'ace-step',
            model: 'ace-step-1.5',
            seed: String(aceSeed),
            audioPath: takeRel,
            promptHash: '',
            prompt,
            note: 'ACE-Step 1.5 生成 · ' + String(durationSec) + ' 秒 · ' + String(Number(args.steps) || 8) + ' 步',
            keep: false,
            loudness: measurement.ok === true ? measurement.loudness : null,
            createdAt: new Date().toISOString(),
          }
          found.project.takes = Array.isArray(found.project.takes) ? found.project.takes : []
          found.project.takes.push(take)
        } catch { take = null }
        recordTrace(found.project, {
          stage: 'render',
          file: 'mix.wav',
          engine: 'ace-step',
          durationSec,
          steps: Number(args.steps) || 8,
          seed: aceSeed,
          seconds: measurement.ok === true ? Math.round(Number(measurement.format.durationSec) || 0) : null,
          sampleRate: measurement.ok === true ? Number(measurement.format.sampleRate) || null : null,
          integrated: measurement.ok === true ? measurement.loudness.integrated : null,
          take: take === null ? null : take.id,
          prompt,
        })
        saveProject(projectDir, found.slug, found.project)
        return {
          ok: true,
          projectDir,
          slug: found.slug,
          engine: 'ace-step',
          ace: {
            out: aceOut,
            prompt,
            durationSec,
            requestedSec,
            seconds: generated.seconds,
            device: generated.device,
            sampleRate: generated.sampleRate,
          },
          render: {
            engine: 'ace-step',
            dir,
            seconds: measurement.ok === true ? Number(measurement.format.durationSec) : null,
            stems: [],
            mix: { file: 'mix.wav', path: join(dir, 'mix.wav'), bytes: measurement.ok === true ? measurement.bytes : null, seconds: measurement.ok === true ? Number(measurement.format.durationSec) : null },
            measurement: measurement.ok === true
              ? { integrated: measurement.loudness.integrated, truePeak: measurement.loudness.truePeak, duration: measurement.format.duration, sampleRate: measurement.format.sampleRate }
              : null,
            note: 'ACE-Step 1.5（CPU 推理）生成的是模型真正产出的音频，不是内置合成器草图；旋律来自提示词与歌词，不是 MIDI 的那条线。',
          },
        }
      }
      const rendered = String(args.engine || '') === 'fluidsynth'
          ? await renderFluidSynthAudio(composition, dir, { sampleRate: args.sampleRate, keepStems: args.keepStems !== false })
          : renderCompositionAudio(composition, dir, { sampleRate: args.sampleRate, keepStems: args.keepStems !== false })
      if (rendered.ok !== true) return rendered
      const measurement = await analyzeAudio(rendered.mix.path)
      // 每一次生成都是独立片段：这次渲染出来的 mix 另存进 takes/，历史不覆盖
      let take = null
      try {
        const takesDir = join(dir, 'takes')
        if (existsSync(takesDir) === false) mkdirSync(takesDir, { recursive: true })
        const usedNumbers = (Array.isArray(found.project.takes) ? found.project.takes : [])
          .map((entry) => Number(String(entry.id || '').replace(/[^0-9]/g, '')) || 0)
        const nextIndex = Math.max(0, ...usedNumbers) + 1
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
      } catch { take = null }
      recordTrace(found.project, {
        stage: 'render',
        file: 'mix.wav',
        bytes: rendered.mix.bytes,
        seconds: measurement.ok === true ? Math.round(Number(measurement.format.durationSec) || 0) : null,
        sampleRate: measurement.ok === true ? Number(measurement.format.sampleRate) || null : null,
        integrated: measurement.ok === true ? measurement.loudness.integrated : null,
        engine: String(args.engine || 'synth'),
        take: take === null ? null : take.id,
        patches: composition.patches || null,
        double: composition.arrange ? composition.arrange.double === true : null,
        harmony: composition.arrange ? composition.arrange.harmony === true : null,
      })
      saveProject(projectDir, found.slug, found.project)
      return {
        ok: true,
        projectDir,
        slug: found.slug,
        render: Object.assign({}, rendered, {
          measurement: measurement.ok === true
            ? { integrated: measurement.loudness.integrated, truePeak: measurement.loudness.truePeak, duration: measurement.format.duration, sampleRate: measurement.format.sampleRate }
            : null,
          meter: composition.meter.id,
          humanize: composition.humanize === null || composition.humanize === undefined ? null : composition.humanize.template,
        }),
      }
    }
    return { ok: false, error: '未知 mix 主题：' + topic + '（plan / stems / rpp / balance / synth / render）' }
  }

  if (op === 'structure') {
    const found = requireProject(projectDir, args.slug)
    if (found.error !== undefined) return found.error
    const current = found.project.plan
    const spec = current.spec || {}
    let sections = current.sections.map((section) => ({ kind: section.kind, bars: section.bars }))
    if (Array.isArray(args.sections) && args.sections.length > 0) {
      sections = args.sections.map((section) => ({ kind: String(section.kind || '').toLowerCase(), bars: Math.max(1, Math.round(Number(section.bars) || 0)) }))
    } else if (args.move !== undefined && args.move !== null) {
      const from = Number(args.move.from)
      const to = Number(args.move.to)
      if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= sections.length || to < 0 || to >= sections.length) {
        return { ok: false, error: 'move 需要 0 ≤ from,to < 段落数' }
      }
      const [moved] = sections.splice(from, 1)
      sections.splice(to, 0, moved)
    } else if (args.resize !== undefined && args.resize !== null) {
      const index = Number(args.resize.index)
      if (!Number.isInteger(index) || index < 0 || index >= sections.length) return { ok: false, error: 'resize.index 越界' }
      sections[index] = { kind: sections[index].kind, bars: Math.max(1, Math.round(Number(args.resize.bars) || 0)) }
    } else if (args.remove !== undefined && args.remove !== null) {
      const index = Number(args.remove)
      if (!Number.isInteger(index) || index < 0 || index >= sections.length) return { ok: false, error: 'remove 越界' }
      if (sections.length <= 1) return { ok: false, error: '至少要保留一个段落' }
      sections.splice(index, 1)
    } else if (args.insert !== undefined && args.insert !== null) {
      const index = Math.max(0, Math.min(sections.length, Number(args.insert.index) || 0))
      const kind = String(args.insert.kind || 'verse').toLowerCase()
      sections.splice(index, 0, { kind, bars: Math.max(1, Math.round(Number(args.insert.bars) || 4)) })
    }
    const invalid = sections.filter((section) => SECTION_KINDS[section.kind] === undefined)
    if (invalid.length > 0) {
      return { ok: false, error: '未知段落类型：' + invalid.map((section) => section.kind).join('、') + '。可用：' + Object.keys(SECTION_KINDS).join(' / ') }
    }
    if (sections.every((section) => section.bars <= 0)) return { ok: false, error: '段落小节数为 0。' }
    const plan = buildPlan({
      title: spec.title,
      artist: spec.artist,
      genre: spec.genreId,
      dialect: spec.dialectId || undefined,
      meter: spec.meter,
      bpm: spec.bpm,
      key: spec.key,
      language: spec.language,
      mood: spec.mood,
      vocal: spec.vocal,
      avoid: spec.avoid,
      brief: spec.brief,
      humanize: spec.humanize === null ? undefined : spec.humanize,
      finalChorusUp: spec.finalChorusUp || 0,
      harmonicRhythm: spec.harmonicRhythm || undefined,
      bridgeColor: spec.bridgeColor,
      structure: sections,
    })
    const saved = applyPlan(projectDir, plan)
    const composition = compose({
      plan,
      lyricsText: saved.lyrics,
      voice: saved.voice || null,
      dialect: spec.dialectId,
      meter: spec.meter,
      groove: args.groove,
    })
    if (composition.ok === true) {
      const dir = projectRoot(projectDir, saved.slug)
      const midi = writeCompositionMidi(composition)
      writeFileSync(join(dir, 'composition.mid'), midi.buffer)
      writeFileSync(join(dir, 'chords.md'), composition.chart + '\n', 'utf8')
    }
    return {
      ok: true,
      projectDir,
      slug: saved.slug,
      sections: plan.sections.map((section) => ({ index: section.index, kind: section.kind, label: section.label, bars: section.bars, seconds: section.seconds, startSec: section.startSec })),
      totals: plan.totals,
      composition: null,
      recomposed: composition.ok === true ? { chords: composition.totals.chords, melodyNotes: composition.totals.melodyNotes, range: composition.totals.rangeLabel, warnings: composition.warnings.length } : null,
      lyricsKept: String(saved.lyrics || '').trim() !== '',
      note: '结构已重算并重作曲；歌词按段落类型匹配，段落类型变化后需要重新核对映射。',
      structure: true,
    }
  }

  if (op === 'integrations') {
    const zh = zhDataStatus()
    const cmu = cmudictStatus()
    const probe = await probeIntegrations()
    return Object.assign({ ok: true }, probe, { matrix: integrationMatrix(probe), zh, cmu })
  }

  if (op === 'voicing') {
    const parsed = typeof args.chord === 'string' && args.chord.trim() !== '' ? parseChordSymbol(args.chord.trim()) : null
    const rootPc = parsed !== null ? parsed.rootPc : Number(args.rootPc) || 0
    const quality = parsed !== null ? parsed.quality : (args.quality || 'maj')
    const result = voiceChord({
      rootPc,
      quality,
      style: args.style || 'drop2',
      baseMidi: Number(args.baseMidi) || 48,
      tension: args.tensions === true,
      melodyMidi: args.melodyMidi,
    })
    return { ok: true, voicing: Object.assign({ chord: pcToName(rootPc) + (QUALITY_SUFFIX[quality] || '') }, result) }
  }

  if (op === 'reharm') {
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const spec = found.project.plan.spec || {}
    const composition = compose({
      plan: found.project.plan,
      lyricsText: found.project.lyrics,
      voice: found.project.voice || null,
      dialect: spec.dialectId,
      meter: spec.meter,
      groove: args.groove,
      reharm: true,
      voicing: args.voicing,
      tensions: args.tensions === true,
    })
    if (composition.ok !== true) return composition
    const bridge = composition.sections.find((section) => section.kind === 'bridge') || composition.sections[Math.floor(composition.sections.length / 2)]
    const steps = (SCALES[composition.dialect && composition.dialect.scale ? composition.dialect.scale : (composition.key.mode === 'minor' ? 'natural-minor' : 'major')] || SCALES.major).steps
    const explained = explainChords(bridge.chords, { tonicPc: composition.key.tonicPc + (bridge.shift || 0), steps })
    return {
      ok: true,
      projectDir,
      slug: found.slug,
      section: { label: bridge.label, kind: bridge.kind },
      chords: bridge.chords.map((chord) => chord.name),
      applied: composition.reharm,
      legality: explained,
      rejected: explained.filter((entry) => entry.ok !== true),
    }
  }

  if (op === 'notation' && String(args.topic || '') === 'svg') {
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const spec = found.project.plan.spec || {}
    const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter })
    if (composition.ok !== true) return composition
    const outPath = join(found.projectDir || projectDir, '.music-hub', found.slug, 'score.svg')
    const rendered = await renderScoreFile(composition, outPath, { title: found.project.plan.title, pageWidth: Number(args.pageWidth) || 900, scale: Number(args.scale) || 40 })
    if (rendered.ok !== true) return { ok: false, error: rendered.error, stage: rendered.stage, status: scoreStatus() }
    const read = readSvgFile(rendered.path)
    const size = read.ok === true && read.size !== null ? read.size : svgSize(read.svg || '')
    const sizeText = size === null ? '未知' : String(size.width) + '×' + String(size.height)
    return {
      ok: true,
      projectDir,
      slug: found.slug,
      path: rendered.path,
      bytes: rendered.bytes,
      pages: rendered.pages,
      page: rendered.page,
      size,
      engine: 'verovio-wasm',
      // The panel asks for inline:true so it can show the score without reading local files.
      dataUri: args.inline === true && read.ok === true ? 'data:image/svg+xml;base64,' + Buffer.from(read.svg, 'utf8').toString('base64') : undefined,
      text: '# 乐谱已渲染 · ' + String(found.project.plan.title || found.slug) + '\n\n- 文件：' + rendered.path + '\n- ' + String(rendered.bytes) + ' 字节 · ' + String(rendered.pages) + ' 页 · 尺寸 ' + sizeText + '\n\n> 由内置 Verovio（wasm）在本机渲染，不联网。',
    }
  }

  if (op === 'notation') {
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const spec = found.project.plan.spec || {}
    const composition = compose({
      plan: found.project.plan,
      lyricsText: found.project.lyrics,
      voice: found.project.voice || null,
      dialect: spec.dialectId,
      meter: spec.meter,
      groove: args.groove,
      arrange: args.arrange === true,
      variantSeed: spec.variantSeed,
    })
    if (composition.ok !== true) return composition
    const dir = projectRoot(projectDir, found.slug)
    const xml = buildMusicXml({ composition, title: spec.title, lyricsText: found.project.lyrics, composer: args.composer })
    if (xml.ok !== true) return xml
    const abc = buildAbc({ composition, title: spec.title, composer: args.composer })
    const check = validateAbc(abc.abc)
    if (args.write !== false) {
      writeFileSync(join(dir, 'score.musicxml'), xml.xml, 'utf8')
      writeFileSync(join(dir, 'score.abc'), abc.abc, 'utf8')
    }
    return {
      ok: true,
      projectDir,
      slug: found.slug,
      notation: {
        measures: xml.measures, notes: xml.notes, chords: xml.chords,
        xmlBytes: xml.bytes, abcBytes: abc.bytes,
        lyricsAligned: xml.lyricsAligned, lyricsDropped: xml.lyricsDropped,
        warnings: xml.warnings, abcValid: check.ok, abcProblems: check.problems,
      },
      files: args.write === false ? [] : [
        { name: 'score.musicxml', bytes: xml.bytes },
        { name: 'score.abc', bytes: abc.bytes },
      ],
    }
  }

  if (op === 'prosody') {
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const spec = found.project.plan.spec || {}
    const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter })
    if (composition.ok !== true) return composition
    const melody = composition.sections.flatMap((section) => section.melody || [])
    const report = analyzeProsody({ lyrics: String(args.lyrics || found.project.lyrics || ''), words: args.words, melody, meter: composition.meter })
    const languageReport = args.language !== undefined && args.language !== null
      ? countLine(String(args.lyrics || found.project.lyrics || ''), String(args.language))
      : null
    // 词风格联动：行长区间与实测音节比对，越界给可读告警。
    let lyricAdvice = null
    if (args.lyricStyle !== undefined && args.lyricStyle !== null && String(args.lyricStyle).trim() !== '') {
      const profile = lyricProfile(String(args.lyricStyle), args.lyricEra === undefined ? '' : String(args.lyricEra))
      if (profile.ok === true) {
        // 行长直接按歌词行计算：不依赖 report.lines 的字段形状。
        const adviceLines = String(args.lyrics || found.project.lyrics || '').split(/\r?\n/).filter((line) => line.trim() !== '')
        const syllableTotal = adviceLines.reduce((sum, line) => sum + countLine(line, 'en').syllables, 0)
        const averageSyllables = adviceLines.length === 0 ? null : Math.round((syllableTotal / adviceLines.length) * 10) / 10
        const inBand = averageSyllables === null ? null : averageSyllables >= profile.lineChars[0] && averageSyllables <= profile.lineChars[1]
        lyricAdvice = {
          style: profile.style,
          lineChars: profile.lineChars,
          rhymeScheme: profile.rhymeScheme,
          averageSyllables,
          inBand,
          imagery: profile.imagery.slice(0, 2),
          warning: inBand === false
            ? '平均行长 ' + String(averageSyllables) + ' 字，超出「' + profile.style + '」的 ' + profile.lineChars.join('–') + ' 字区间：要么改行宽，要么换词风格。'
            : null,
        }
      }
    }
    let pinyin = args.pinyin !== undefined && args.pinyin !== null ? args.pinyin : null
    let pinyinSource = pinyin === null ? null : 'caller'
    if (pinyin === null) {
      const lyricText = String(args.lyrics || found.project.lyrics || '')
      const auto = /[\u3400-\u9fff]/.test(lyricText) ? rhymeFromText(lyricText) : null
      if (auto !== null && auto.ok === true) { pinyin = null; pinyinSource = 'characters' }
    }
    // Language counting and Chinese rhyme work even when the English prosody model cannot parse the line.
    if (report.ok !== true) {
      const lyricTextEarly = String(args.lyrics || found.project.lyrics || '')
      const chineseEarly = pinyin !== null
        ? chineseRhymeReport(pinyin)
        : (pinyinSource === 'characters' ? rhymeFromText(lyricTextEarly) : null)
      if (languageReport !== null || (chineseEarly !== null && chineseEarly.ok === true)) {
        return { ok: true, projectDir, slug: found.slug, languageReport, chinese: chineseEarly === null || chineseEarly.ok !== true ? undefined : chineseEarly }
      }
    }
    const lyricText = String(args.lyrics || found.project.lyrics || '')
    const chinese = pinyin !== null
      ? chineseRhymeReport(pinyin)
      : (pinyinSource === 'characters' ? rhymeFromText(lyricText) : null)
    return Object.assign({ ok: true, projectDir, slug: found.slug }, report, chinese === null ? {} : { chinese }, lyricAdvice === null ? {} : { lyricAdvice }, args.language !== undefined && args.language !== null ? { languageReport: countLine(lyricText, String(args.language)) } : {})
  }

  if (op === 'persona') {
    const topic = String(args.topic || 'list')
    if (topic === 'list') {
      const check = validatePersonas()
      if (check.ok !== true) return { ok: false, error: check.problems.join('；') }
      return { ok: true, personas: listPersonas() }
    }
    const id = String(args.id || args.persona || '')
    if (topic === 'get') {
      const persona = PERSONAS[id]
      if (persona === undefined) return { ok: false, error: '未知人设：' + id }
      return { ok: true, persona: { id: persona.id, label: persona.label, traits: persona.traits, register: persona.register, articulation: persona.articulation, promptLine: persona.promptLine }, patches: listPersonas().find((entry) => entry.id === id).patches }
    }
    if (topic === 'resolve') {
      const resolved = resolvePersona(String(args.text || args.description || id))
      if (resolved.ok !== true) return resolved
      return { ok: true, persona: { id: resolved.persona.id, label: resolved.persona.label, traits: resolved.persona.traits }, matched: resolved.matched, patches: listPersonas().find((entry) => entry.id === resolved.persona.id).patches }
    }
    if (topic === 'compare') {
      const report = comparePersonas(String(args.id || args.persona || ''), String(args.other || args.personaB || ''))
      return report.ok === true ? { ok: true, comparison: report, text: renderPersonaCompare(report) } : report
    }
    if (topic === 'voice') {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error !== undefined) return found.error
      const resolved = resolvePersona(id)
      if (resolved.ok !== true) return resolved
      const voice = found.project.voice !== undefined && found.project.voice !== null ? found.project.voice : null
      if (voice === null) return { ok: false, error: '这个项目还没有声纹：先跑 voice 分析。' }
      const fit = fitPersonaToVoice(resolved.persona, voice)
      if (fit.ok !== true) return fit
      return { ok: true, persona: resolved.persona.id, fit, text: renderPersonaFit(fit) }
    }
    if (topic === 'apply') {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error !== undefined) return found.error
      const spec = found.project.plan.spec || {}
      const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter })
      if (composition.ok !== true) return composition
      const resolved = resolvePersona(id)
      if (resolved.ok !== true) return resolved
      const applied = applyPersona(composition, resolved.persona)
      if (applied.ok !== true) return applied
      return { ok: true, projectDir, slug: found.slug, persona: applied.persona, patches: applied.patches, warnings: applied.warnings }
    }
    return { ok: false, error: '未知 persona 主题：' + topic + '（list / get / resolve / compare / apply）' }
  }

  if (op === 'library') {
    const topic = String(args.topic || 'list')
    if (topic === 'list') {
      const overview = libraryOverview()
      const genres = genreLibraryList()
      const counts = { composition: Object.assign({}, overview.composition, { genres: genres.count, genreAliases: genres.aliases }), lyric: overview.lyric }
      const lines = ['# 内容库总量', '', '## 曲', '', '- 风格 ' + String(counts.composition.styles) + ' · 年代 ' + String(counts.composition.eras) + ' · 流派 ' + String(counts.composition.genres) + '（别名 ' + String(counts.composition.genreAliases) + '）', '', '## 词', '', '- 风格 ' + String(counts.lyric.styles) + ' · 流派 ' + String(counts.lyric.genres) + ' · 年代 ' + String(counts.lyric.eras), '- 结构 ' + String(counts.lyric.forms) + ' · 韵式 ' + String(counts.lyric.rhymeSchemes) + ' · 意象库 ' + String(counts.lyric.imageryBanks) + ' · 陈词滥调词 ' + String(counts.lyric.cliches), '', '> ' + String(overview.note || '')]
      return { ok: true, counts, note: overview.note, text: lines.join('\n') }
    }
    if (topic === 'validate') return validateLibrary()
    if (topic === 'style') {
      const style = findStyle(String(args.id || args.style || ''))
      if (style === null) return { ok: false, error: '未知风格：' + String(args.id || args.style) }
      return { ok: true, style }
    }
    if (topic === 'era') {
      const era = findEra(String(args.id || args.era || ''))
      if (era === null) return { ok: false, error: '未知年代：' + String(args.id || args.era) }
      return { ok: true, era }
    }
    if (topic === 'genres') {
      const list = genreLibraryList()
      const lines = ['# 流派库 · ' + String(list.count) + ' 个（别名 ' + String(list.aliases) + '）', '']
      for (const genre of list.genres) {
        lines.push('- **' + genre.label + '**（' + genre.id + '） · BPM ' + genre.bpm.join('–') + (genre.style === null ? '' : ' · 风格 ' + genre.style) + (genre.eras.length === 0 ? '' : ' · 年代 ' + genre.eras.join('/')))
        lines.push('  - 别名：' + genre.aliases.join('、'))
      }
      return { ok: true, count: list.count, aliases: list.aliases, genres: list.genres, text: lines.join('\n') }
    }
    if (topic === 'genre') {
      const detail = genreDetail(String(args.id || args.genre || ''))
      if (detail.ok !== true) return detail
      const genre = detail.genre
      const lines = ['# 流派 · ' + genre.label + '（' + genre.id + '）', '',
        '- BPM ' + genre.bpm.join('–') + '（默认 ' + String(genre.bpmDefault) + '） · 调 ' + String(genre.key),
        '- 人声：' + genre.vocal,
        '- 乐器：' + genre.instruments.join('、'),
        '- 混音：' + genre.mix.join('、'),
        '- 别名：' + genre.aliases.join('、'),
        '- 映射风格：' + String(genre.style || '—') + ' · 常见年代：' + (genre.eras.length === 0 ? '—' : genre.eras.join('/')),
        '', '> ' + String(detail.note)]
      return { ok: true, genre, text: lines.join('\n') }
    }
    if (topic === 'genre-hints') {
      const matrix = genreEraMatrix(String(args.id || args.genre || ''))
      if (matrix.ok !== true) return matrix
      const lines = ['# 流派 × 年代 · ' + matrix.genre, '',
        '- 推荐年代：' + (matrix.recommended.length === 0 ? '—' : matrix.recommended.join('、')),
        '- 映射风格：' + String(matrix.style || '—'),
        '- 冲突年代：' + (matrix.clashes.length === 0 ? '无' : matrix.clashes.map((entry) => entry.era + '（' + entry.level + '）').join('、')),
        '', '> ' + String(matrix.note)]
      return { ok: true, matrix, text: lines.join('\n') }
    }
    if (topic === 'check') {
      const report = checkConsistency({
        style: args.style === undefined ? undefined : String(args.style),
        era: args.era === undefined ? undefined : String(args.era),
        persona: args.persona === undefined ? undefined : String(args.persona),
        dialect: args.dialect === undefined ? undefined : String(args.dialect),
        text: args.text === undefined ? undefined : String(args.text),
      })
      return Object.assign({ ok: true }, report, { text: renderLibraryReport(report) })
    }
    if (topic === 'cliche') {
      const report = clicheCheck(String(args.text || ''))
      return Object.assign({ ok: true }, report)
    }
    if (topic === 'imagery') {
      const report = imageryFor(String(args.style || args.id || ''), Number(args.limit) || 5)
      return report.ok === true ? Object.assign({ ok: true }, report, { text: renderLibraryReport(report) }) : report
    }
    if (topic === 'lyric') {
      const report = lyricProfile(String(args.style || args.id || ''), args.era === undefined ? '' : String(args.era))
      return report.ok === true ? Object.assign({ ok: true }, report, { text: renderLibraryReport(report) }) : report
    }
    if (topic === 'apply') {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error !== undefined) return found.error
      const spec = found.project.plan.spec || {}
      const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter })
      if (composition.ok !== true) return composition
      const applied = applyCompositionStyle(composition, String(args.id || args.style || ''))
      if (applied.ok !== true) return applied
      return Object.assign({ ok: true, projectDir, slug: found.slug }, applied, { text: '# 风格已应用 · ' + applied.style.label + '\n\n- 音色：' + Object.entries(applied.patches).map(([stem, id]) => stem + ' → ' + id).join(' · ') + '\n- 演奏法：' + String(applied.articulation) + ' · 律动：' + String(applied.groove || '—') + '\n- 速度带：' + applied.bpmBand.join('–') + ' BPM' })
    }
    return { ok: false, error: '未知 library 主题：' + topic + '（list / validate / style / era / check / cliche / imagery / lyric / apply）' }
  }

  if (op === 'dialect') {
    const topic = String(args.topic || 'grammar')
    const found = args.slug !== undefined && args.slug !== null ? requireProject(projectDir, args.slug) : { error: undefined, project: null, slug: null }
    const project = found.error === undefined ? found.project : null
    const spec = project !== null && project.plan !== undefined ? project.plan.spec || {} : {}
    const dialectId = String(args.dialect || spec.dialectId || '')
    if (topic === 'soundfont') {
      const probe = await probeIntegrations()
      const patches = project !== null && project.plan !== undefined && project.plan.spec ? project.plan.spec : {}
      return { ok: true, dialect: dialectId, recommendations: soundfontAdvice({ dialectId, probe, patches: args.patches || null }) }
    }
    if (topic === 'culture') {
      const dialect = findDialect(dialectId)
      return { ok: true, culture: checkCulture({
        dialectId,
        genreId: String(args.genre || spec.genreId || ''),
        promptTags: args.tags || (dialect === null ? [] : dialect.promptTags || []),
        instruments: args.instruments || (dialect === null ? [] : dialect.instruments || []),
        patches: args.patches || null,
      }) }
    }
    // grammar: check the project's melody (or an explicit note list)
    const grammar = grammarFor(dialectId)
    let melody = Array.isArray(args.notes) ? args.notes.map((value, index) => ({ tick: index * 480, midi: Number(value) })) : null
    let tonicPc = Number(args.tonicPc) || 0
    if (melody === null) {
      if (project === null) return { ok: false, error: '需要 slug（项目）或 notes（音高列表）。' }
      const composition = compose({ plan: project.plan, lyricsText: project.lyrics, voice: project.voice || null, dialect: spec.dialectId, meter: spec.meter })
      if (composition.ok !== true) return composition
      melody = composition.sections.flatMap((section) => section.melody || [])
      tonicPc = composition.key.tonicPc
    }
    const report = checkGrammar({ melody, tonicPc, grammar })
    return Object.assign({ ok: report.ok === true, dialect: dialectId, projectDir }, report)
  }

  if (op === 'patches') {
    const topic = String(args.topic || 'list')
    if (topic === 'list') return { ok: true, patches: listPatches() }
    const id = String(args.id || args.patch || '')
    if (topic === 'get' || topic === 'export') {
      const exported = exportPatch(id)
      if (exported.ok !== true) return exported
      return { ok: true, patch: exported.patch, json: topic === 'export' ? exported.json : undefined }
    }
    if (topic === 'fingerprint') {
      const patch = getPatch(id)
      if (patch === null) return { ok: false, error: '未知 patch：' + id }
      const check = validatePatch(patch)
      if (check.ok !== true) return { ok: false, error: check.errors.join('；') }
      const midi = Array.isArray(args.notes) && args.notes.length > 0 ? args.notes.map(Number) : [60, 64, 67, 72]
      const notes = midi.map((value, index) => ({ tick: index * 480, midi: value, dur: 480, velocity: 100 }))
      const buffer = renderStem(notes, { kind: args.kind || 'melody', bpm: 100, ppq: 480, totalTicks: midi.length * 480, patch })
      const fingerprint = fingerprintBuffer(buffer)
      return { ok: true, patch: { id: patch.id, label: patch.label, family: patch.family }, fingerprint, text: renderFingerprint(fingerprint) }
    }
    return { ok: false, error: '未知 patches 主题：' + topic + '（list / get / export / fingerprint）' }
  }

  if (op === 'cantonese') {
    const topic = String(args.topic || 'parse')
    let list = Array.isArray(args.jyutping)
      ? args.jyutping.map(String)
      : String(args.jyutping || args.line || '').split(/[\s,]+/).filter(Boolean)
    // Characters → Jyutping from the bundled rime-cantonese data.
    if (list.length === 0 && typeof args.text === 'string' && args.text.trim() !== '') {
      list = jyutpingOfText(args.text).map((entry) => entry.jyutping).filter((value) => typeof value === 'string')
    }
    if (list.length === 0) return { ok: false, error: '需要 jyutping（粤拼音节列表，例如 sam1 hoeng1 gong2）。' }
    if (topic === 'parse' || topic === 'rhyme') {
      const report = rhymeReport(list)
      if (topic === 'parse') return { ok: true, syllables: report.syllables }
      return Object.assign({ ok: true }, report)
    }
    const found = requireProject(projectDir, args.slug || '')
    if (found.error !== undefined) return found.error
    const spec = found.project.plan.spec || {}
    const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter })
    if (composition.ok !== true) return composition
    const melody = composition.sections.flatMap((section) => section.melody || [])
    const textChars = String(args.text || '')
    const syllables = list.map((jyutping, index) => ({ text: textChars[index] === undefined ? '' : textChars[index], jyutping }))
    const check = checkCantonese({ syllables, melody })
    if (check.ok !== true) return check
    if (topic === 'fit') {
      const steps = (SCALES[String(spec.dialectId ? 'major' : 'major')] || SCALES.major).steps
      const tonicPc = Number(composition.key && composition.key.tonicPc) || 0
      const pool = []
      for (let midi = 48; midi <= 84; midi += 1) if (steps.includes(((midi - tonicPc) % 12 + 12) % 12)) pool.push(midi)
      const fitted = fitMelodyToTones({ syllables, melody, pool, ppq: 480 })
      const after = checkCantonese({ syllables, melody: fitted.melody })
      return { ok: true, projectDir, slug: found.slug, before: check, after, changes: fitted.changes, fitted }
    }
    return { ok: true, projectDir, slug: found.slug, cantonese: check }
  }

  if (op === 'counterpoint') {
    let cantus = null
    if (typeof args.cantus === 'string' && args.cantus.trim() !== '') {
      const names = args.cantus.trim().split(/[\s,]+/).filter(Boolean)
      cantus = names.map((name, index) => ({ tick: index * 480, dur: 480, midi: noteToMidi(name) })).filter((note) => Number.isFinite(note.midi))
      if (cantus.length < 2) return { ok: false, error: 'cantus 解析不出至少两个音。' }
    } else {
      const found = requireProject(projectDir, args.slug || '')
      if (found.error !== undefined) return found.error
      const spec = found.project.plan.spec || {}
      const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter })
      if (composition.ok !== true) return composition
      const target = composition.sections.find((section) => section.kind === 'chorus') || composition.sections[0]
      cantus = target.melody.map((note) => ({ tick: note.tick, dur: note.dur, midi: note.midi }))
      args = Object.assign({}, args, { key: composition.key.name })
    }
    const steps = (SCALES[String(args.scale || '')] || SCALES[(String(args.key || 'C').toLowerCase().includes('minor') ? 'natural-minor' : 'major')]).steps
    const result = writeCounterpoint(cantus, {
      species: args.species || '1:1',
      mode: args.mode || 'below',
      low: Number(args.low) || 45,
      high: Number(args.high) || 72,
      steps,
      tonicPc: args.tonicPc !== undefined ? Number(args.tonicPc) : parseKey(args.key || 'C major').tonicPc,
      seed: args.seed,
    })
    return Object.assign({ ok: result.ok === true }, result, { projectDir })
  }

  if (op === 'take') {
    const found = requireProject(projectDir, args.slug)
    if (found.error !== undefined) return found.error
    const takes = Array.isArray(found.project.takes) ? found.project.takes : []
    const explicitAction = args.takeAction === 'remove' || args.takeAction === 'promote'
    if (explicitAction !== true && (args.takeAction === 'list' || args.take === undefined)) {
      return { ok: true, projectDir, slug: found.slug, takes }
    }
    if (args.takeAction === 'remove') {
      const id = String(args.id || args.takeId || '')
      const target = takes.find((entry) => String(entry.id) === id)
      if (target === undefined) return { ok: false, error: '没有这个片段：' + id }
      const dir = projectRoot(projectDir, found.slug)
      try {
        const file = join(dir, String(target.audioPath || ''))
        if (existsSync(file)) rmSync(file, { force: true })
      } catch { /* 文件删不掉也把记录移除 */ }
      found.project.takes = takes.filter((entry) => String(entry.id) !== id)
      recordTrace(found.project, { stage: 'take', action: 'remove', take: id })
      saveProject(projectDir, found.slug, found.project)
      return { ok: true, projectDir, slug: found.slug, takes: found.project.takes, removed: id }
    }
    if (args.takeAction === 'promote') {
      const id = String(args.id || args.takeId || '')
      const target = takes.find((entry) => String(entry.id) === id)
      if (target === undefined) return { ok: false, error: '没有这个片段：' + id }
      const dir = projectRoot(projectDir, found.slug)
      const source = join(dir, String(target.audioPath || ''))
      if (existsSync(source) === false) return { ok: false, error: '片段文件不见了：' + String(target.audioPath || '') }
      copyFileSync(source, join(dir, 'mix.wav'))
      recordTrace(found.project, { stage: 'take', action: 'promote', take: id })
      saveProject(projectDir, found.slug, found.project)
      return { ok: true, projectDir, slug: found.slug, takes, promoted: id }
    }
    const added = addTake(projectDir, found.slug, args.take)
    if (added.ok !== true) return added
    return { ok: true, projectDir, slug: found.slug, takes: added.takes, take: added.take }
  }

  if (op === 'export') {
    const found = requireProject(projectDir, args.slug)
    if (found.error !== undefined) return found.error
    const out = exportProject(projectDir, found.slug, { engine: args.engine || found.project.engine, cues: args.cues === true })
    if (out.ok !== true) return out
    // Notation rides along with the pack so a musician can open it in MuseScore/Dorico.
    try {
      const spec = found.project.plan.spec || {}
      const composition = compose({ plan: found.project.plan, lyricsText: found.project.lyrics, voice: found.project.voice || null, dialect: spec.dialectId, meter: spec.meter, arrange: spec.arrange === true, variantSeed: spec.variantSeed })
      if (composition.ok === true) {
        const dir = projectRoot(projectDir, found.slug)
        const xml = buildMusicXml({ composition, title: spec.title, lyricsText: found.project.lyrics })
        const abc = buildAbc({ composition, title: spec.title })
        if (xml.ok === true) {
          writeFileSync(join(dir, 'score.musicxml'), xml.xml, 'utf8')
          writeFileSync(join(dir, 'score.abc'), abc.abc, 'utf8')
          out.files.push({ name: 'score.musicxml', bytes: xml.bytes, path: join(dir, 'score.musicxml') })
          out.files.push({ name: 'score.abc', bytes: abc.bytes, path: join(dir, 'score.abc') })
          out.notation = { measures: xml.measures, notes: xml.notes, chords: xml.chords, lyricsAligned: xml.lyricsAligned, lyricsDropped: xml.lyricsDropped }
        const engineReport = renderEngineReport({ engine: 'builtin', sampleRate: 44100, plan: gmPlan(composition), fallback: '内置合成器（草图音色）' })
        writeFileSync(join(dir, 'render-engine.txt'), engineReport, 'utf8')
        out.files.push({ name: 'render-engine.txt', bytes: Buffer.byteLength(engineReport, 'utf8'), path: join(dir, 'render-engine.txt') })
        }
      }
    } catch { /* notation is best-effort: never fail the export over it */ }
    const artifact = registerExportArtifact(ctx, projectDir, out, found.project.plan.spec && found.project.plan.spec.title)
    if (artifact !== undefined) out.artifact = artifact
    out.slug = found.slug
    out.projectDir = projectDir
    return out
  }

  if (op === 'status') {
    const projects = listProjects(projectDir)
    return { ok: true, projectDir, hub: hubRoot(projectDir), projects, count: projects.length }
  }

  return { ok: false, error: '未知操作：' + String(op) }
}

/** 把操作结果压成严格 JSON：丢掉 undefined、把非有限数字转 null，避免宿主判定 "not lossless JSON"。 */
function toJsonSafe(value, depth) {
  const level = Number(depth) || 0
  if (level > 12) return null
  if (value === null || value === undefined) return undefined
  const kind = typeof value
  if (kind === 'string' || kind === 'boolean') return value
  if (kind === 'number') return Number.isFinite(value) ? value : null
  if (kind === 'bigint') return Number(value)
  if (kind === 'function' || kind === 'symbol') return undefined
  if (Array.isArray(value)) return value.map((entry) => { const safe = toJsonSafe(entry, level + 1); return safe === undefined ? null : safe })
  if (value instanceof Date) return value.toISOString()
  if (value instanceof Map) return toJsonSafe(Object.fromEntries(value), level + 1)
  if (value instanceof Set) return toJsonSafe(Array.from(value), level + 1)
  if (kind === 'object') {
    const out = {}
    for (const [key, entry] of Object.entries(value)) {
      const safe = toJsonSafe(entry, level + 1)
      if (safe !== undefined) out[key] = safe
    }
    return out
  }
  return undefined
}

function toolDefinition(ctx) {
  return {
    name: 'music_studio',
    description:
      'AI 音乐制作工作台：brief → 制作蓝图（段落/小节/秒/能量/编曲矩阵）→ 作曲（和弦进行/声部连接/按音节落位的旋律/贝斯/鼓 + 多轨 composition.mid）→ 作词（拼写级韵脚、近韵、韵式、压行重写、钩子草稿、重音与弱结尾检测）→ 声纹（ffmpeg 解 PCM + 自相关基频 + 谱质心 + 谐噪比，得音域/明暗/气声画像与转调建议）→ 引擎提示词（字符预算、段落标签方言）→ 母带实测与交付闸门。可选调用本机 ACE-Step 1.5 模型生成真实音频（CPU 推理）；不做声音克隆与生物识别。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['catalog', 'plan', 'compose', 'craft', 'rhyme', 'voice', 'theory', 'rhythm', 'motif', 'mix', 'structure', 'integrations', 'critic', 'voicing', 'reharm', 'counterpoint', 'cantonese', 'patches', 'persona', 'dialect', 'library', 'reverse', 'intake', 'engine', 'notation', 'prosody', 'prompt', 'qc', 'audio', 'delivery', 'take', 'export', 'list', 'get', 'status'], description: '默认 catalog' },
        projectPath: { type: 'string', description: '可选：项目根目录；默认当前会话工作目录' },
        slug: { type: 'string', description: '项目标识；省略时按 title 生成' },
        title: { type: 'string' },
        artist: { type: 'string' },
        brief: { type: 'string', description: 'plan：一句创作 brief' },
        genre: { type: 'string', description: 'plan：曲风 id，例如 pop / synthwave / hip-hop-trap / cinematic' },
        dialect: { type: 'string', description: 'plan/compose/prompt：音乐方言 id，例如 chinese-pentatonic / japanese-hirajoshi / blues-shuffle / flamenco / latin-clave / celtic-dorian / bossa-nova' },
        topic: { type: 'string', description: 'theory: scales/dialects/chords/analyze/transpose; rhythm: meters/grooves/quantize/syncopation; motif: transform/analyze/voicing; mix: plan/stems/rpp/balance/phase/gains/master/synth/render' },
        sections: { type: 'array', items: { type: 'object', additionalProperties: true }, description: 'structure：完整段落数组 [{kind, bars}]（与 move/resize/remove/insert 二选一）' },
        move: { type: 'object', additionalProperties: true, description: 'structure：{from,to} 移动段落' },
        resize: { type: 'object', additionalProperties: true, description: 'structure：{index,bars} 改单个段落长度' },
        remove: { type: 'number', description: 'structure：删除第几段（0 起）' },
        insert: { type: 'object', additionalProperties: true, description: 'structure：{index,kind,bars} 插入段落' },
        applyFeedback: { type: 'boolean', description: 'prompt：是否把反馈建议直接应用到风格框' },
        integrated: { type: 'number', description: 'mix master：目标 LUFS，默认 -14' },
        truePeak: { type: 'number', description: 'mix master：目标真峰，默认 -1' },
        lra: { type: 'number', description: 'mix master：目标 LRA，默认 11' },
        out: { type: 'string', description: 'mix master：输出文件路径' },
        melodySeed: { type: 'array', items: { type: 'number' }, description: 'compose：哼唱得到的 MIDI 音高序列，用作主歌旋律种子（会吸附到调内音）' },
        melodySeedDur: { type: 'array', items: { type: 'number' }, description: 'compose：与 melodySeed 等长的每个音时长（秒），用于保留哼唱节奏；省略则按段落等分' },
        double: { type: 'boolean', description: 'compose：副歌旋律加八度叠奏（同轨高八度，音量 0.74）' },
        harmony: { type: 'boolean', description: 'compose：副歌加和声音线（调内三度下行，写进 counter 轨）' },
        patches: { type: 'object', description: 'mix render：按轨道覆盖音色，例如 {"melody":"lead-modern"}；合法 id 见 patches list' },
        seedSections: { type: 'string', enum: ['first', 'vocal'], description: 'compose：哼唱种子用在哪些段落。first=只第一段歌唱（默认），vocal=每种歌唱段落各一次，重复段落仍做动机发展' },
        search: { type: ['boolean', 'number'], description: 'compose：候选数（true=8，上限 24），按六轴评分选最优' },
        arrange: { type: 'boolean', description: 'compose：是否加段落边界 fill/transition 与密度预算' },
        counterpoint: { type: ['boolean', 'object'], additionalProperties: true, description: 'compose/counterpoint：true 或 {species, mode}，给副歌与桥段写一条对位线（第 6 轨）' },
        cantus: { type: 'string', description: 'counterpoint：固定旋律（音名，空格分隔），省略则用项目旋律' },
        variantSeed: { type: 'number', description: 'compose：候选变体种子（搜索会覆盖）' },
        voicing: { type: 'string', description: 'compose/voicing：排列风格 close / drop2 / open / quartal' },
        tensions: { type: 'boolean', description: 'compose：加 add9/11/13 张力音（与旋律保持 ≥3 半音）' },
        bassStyle: { type: 'string', description: 'compose：bass 写法 root / root-fifth / walking / pedal' },
        reharm: { type: 'boolean', description: 'compose/reharm：桥段加二级属/三全音替代/调式交替' },
        chord: { type: 'string', description: 'voicing：和弦符号，例如 Dm7' },
        style: { type: 'string', description: 'voicing：排列风格' },
        baseMidi: { type: 'number', description: 'voicing：基准八度 MIDI，默认 48' },
        melodyMidi: { type: 'number', description: 'voicing：张力音要避开的旋律音' },
        meter: { type: 'string', description: '拍号，例如 4/4 / 6/8 / 7/8 / 3/4 / 12/8 / 5/4' },
        groove: { type: 'string', description: 'groove 模板 id，例如 straight / swing8 / boomBap / clave32 / bell68' },
        humanize: { type: ['boolean', 'string'], description: '人性化：true 或模板 id（tight/straight/mpc54/mpc58/mpc62/triplet/shuffle/lazy/pushed）' },
        template: { type: 'string', description: 'humanize 模板 id（humanize=true 时使用）' },
        finalChorusUp: { type: 'number', description: '最后一个副歌升高几个半音（卡车司机转调），默认 0' },
        chorusLift: { type: 'number', description: '从第二个副歌起每次升高几个半音，默认 0' },
        harmonicRhythm: { type: 'number', description: '每小节和弦数（0.5/1/2/4）；省略按段落角色自动决定' },
        bridgeColor: { type: 'boolean', description: '桥段是否加二级属/调式交替，默认 true' },
        bridgeMixture: { type: 'boolean', description: '桥段是否用调式交替和弦' },
        sampleRate: { type: 'number', description: 'mix render：采样率，默认 44100' },
        keepStems: { type: 'boolean', description: 'mix render：是否同时写分轨 WAV，默认 true' },
        positions: { type: 'array', items: { type: 'number' }, description: 'rhythm：拍点位置（四分音符为单位）' },
        grid: { type: 'number', description: 'rhythm quantize：网格，例如 0.25 或 0.5' },
        swing: { type: 'number', description: 'rhythm quantize：反拍位置，0.5 直拍 / 0.667 三连音摇摆' },
        operation: { type: 'string', description: 'motif transform：repeat/sequence/inversion/retrograde/fragment/answer' },
        contour: { type: 'array', items: { type: 'number' }, description: 'motif transform：相对第一个音的音程数组' },
        step: { type: 'number', description: 'motif transform sequence：移位半音数' },
        dir: { type: 'string', description: 'mix balance：分轨 WAV 目录' },
        scale: { type: 'string', description: 'theory：音阶 id，例如 major / dorian / hijaz / hirajoshi / pentatonic-minor' },
        chords: { type: 'string', description: 'theory：和弦串，例如 "F#m D A E" 或数组' },
        notes: { type: 'string', description: 'theory：音名/音高串，例如 "D E F# G A B"' },
        semitones: { type: 'number', description: 'theory transpose：移调半音数' },
        seventh: { type: 'boolean', description: 'theory chords：是否叠七和弦' },
        bpm: { type: 'number', description: 'plan：BPM；省略用曲风默认值' },
        key: { type: 'string', description: 'plan：调式，例如 C major、F# minor' },
        mood: { type: 'array', items: { type: 'string' } },
        durationSec: { type: 'number', description: 'plan：目标时长（秒），与预设结构差异大时按比例调整小节' },
        language: { type: 'string', description: 'plan：歌词语言，默认 en' },
        vocal: { type: 'string', description: 'plan：人声描述' },
        avoid: { type: 'array', items: { type: 'string' }, description: 'plan：排除项（进入 negative prompt）' },
        structure: { type: 'array', items: { type: 'object', additionalProperties: true }, description: 'plan：显式结构 [{kind, bars}]' },
        engine: { type: 'string', description: 'prompt/export/mix render：引擎 id，例如 suno-v5.5 / udio-v4 / ace-step-1.5；mix render 传 ace-step 会用本机 ACE-Step 出真音频' },
        cues: { type: 'boolean', description: 'prompt：在歌词框里加入每段制作提示' },
        lyrics: { type: 'string', description: 'qc/craft：要处理的歌词；省略则用项目里已保存的' },
        word: { type: 'string', description: 'rhyme：要押韵的词；也可传 line 取行尾词' },
        line: { type: 'string', description: 'rhyme：取这一行的最后一个词' },
        limit: { type: 'number', description: 'rhyme：每类最多返回几个，默认 8' },
        voiceAction: { type: 'string', enum: ['analyze', 'compare'], description: 'voice：默认 analyze；compare 需要 path + comparePath' },
        comparePath: { type: 'string', description: 'voice compare：第二段音频' },
        seconds: { type: 'number', description: 'voice：分析前多少秒，默认 20，最多 60' },
        path: { type: 'string', description: 'audio：音频文件路径（相对项目目录或绝对）' },
        delivery: { type: 'object', additionalProperties: true, description: 'delivery：元数据/分账/披露/封面' },
        takeAction: { type: 'string', enum: ['add', 'list', 'remove', 'promote'], description: 'take：list 列出 / add 追加 / remove 删除片段 / promote 把片段设为当前 mix.wav' },
        take: { type: 'object', additionalProperties: true, description: 'take：{ engine, model, seed, audioPath, promptHash, note, keep }' },
        id: { type: 'string', description: 'take remove/promote：片段 id，例如 take-02' },
      },
      additionalProperties: false,
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        return [{ type: 'text', text: renderMusicResult(value) }]
      },
    },
    async execute(args) {
      const input = args !== null && typeof args === 'object' ? args : {}
      const action = typeof input.action === 'string' ? input.action : 'catalog'
      try {
        const result = await runOperation(ctx, action, input)
        return toJsonSafe(result)
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) }
      }
    },
  }
}

function renderMusicResult(value) {
  const safeValue = toJsonSafe(value)
  value = safeValue === undefined ? value : safeValue
  // Pre-rendered payloads win over every structural branch.
  if (typeof value.text === 'string' && value.text.trim() !== '') return value.text
  if (value === null || value === undefined || typeof value !== 'object') return '# Music Studio\n\nNo result.'
  if (value.ok === false) return '❌ ' + String(value.error || '失败')
  if (Array.isArray(value.dialects)) {
    return '# 音乐方言（' + String(value.dialects.length) + '）\n\n' + value.dialects.map((entry) => '- `' + entry.id + '` ' + entry.label + ' · ' + entry.family + ' · 音阶 `' + entry.scale + '` · ' + entry.bpm[0] + '–' + entry.bpm[1] + ' BPM · 和弦 ' + entry.chordLabels.join(' ') + ' · ' + entry.instruments.slice(0, 3).join('/')).join('\n')
  }
  if (Array.isArray(value.scales)) {
    return '# 音阶 / 调式（' + String(value.scales.length) + '）\n\n' + value.scales.map((entry) => '- `' + entry.id + '` ' + entry.label + ' · ' + entry.family + ' · ' + entry.noteCount + ' 音 · ' + String(entry.steps.join('-')) + (entry.harmony ? ' · 可叠和弦' : '')).join('\n')
  }
  if (value.analysis !== undefined && value.analysis !== null) {
    const analysis = value.analysis
    const lines = ['# 和声分析 · ' + analysis.key + ' · ' + analysis.scale, '', '| 和弦 | 罗马数字 | 功能 | 调内 |', '| --- | --- | --- | --- |']
    for (const entry of analysis.analysis) lines.push('| ' + entry.symbol + ' | ' + entry.roman + ' | ' + entry.function + ' | ' + (entry.diatonic ? '是' : '否') + ' |')
    lines.push('')
    lines.push('- 终止：' + analysis.cadence.label + ' · 功能链：' + analysis.functions)
    if (analysis.chromatic.length > 0) lines.push('- 调外和弦：' + analysis.chromatic.join('、'))
    lines.push('- ' + String(analysis.caveat || ''))
    return lines.join('\n')
  }
  if (Array.isArray(value.notes) && value.best !== undefined) {
    return '# 调式识别\n\n- 最佳猜测：**' + value.best.label + '**（' + value.best.key + '）· 得分 ' + String(value.best.score) + '\n- 次选：' + value.alternatives.map((entry) => entry.label).join(' / ') + '\n\n> ' + String(value.caveat || '')
  }
  if (Array.isArray(value.notes) && value.semitones !== undefined) {
    return '# 移调 ' + (value.semitones > 0 ? '+' : '') + String(value.semitones) + ' 半音\n\n- ' + value.notes.join(' ')
  }
  if (value.to !== undefined && value.from !== undefined) {
    return '# 移调 ' + (value.semitones > 0 ? '+' : '') + String(value.semitones) + ' 半音\n\n- ' + value.from.join(' ') + '\n- ' + value.to.join(' ')
  }
  if (Array.isArray(value.chords) && value.key !== undefined && value.notes !== undefined) {
    const lines = ['# ' + value.key + ' · ' + value.scale, '', '- 音阶：' + value.notes.map((note) => note.name).join(' – ')]
    if (value.chords.length > 0) {
      lines.push('')
      lines.push('| 级数 | 和弦 | 罗马数字 |')
      lines.push('| --- | --- | --- |')
      for (const chord of value.chords) lines.push('| ' + chord.degreeLabel + ' | ' + chord.symbol + ' | ' + chord.roman + ' |')
    }
    if (value.dialect !== null && value.dialect !== undefined) {
      lines.push('')
      lines.push('- 方言和弦池：' + value.dialect.chords.join(' / '))
    }
    return lines.join('\n')
  }
  if (Array.isArray(value.engines)) {
    return '# 引擎与能力\n\n' + value.engines.map((engine) => '- `' + engine.id + '` ' + engine.label + ' · 风格 ' + (engine.styleMax === null ? '未公布' : engine.styleMax) + ' 字符 · 歌词 ' + (engine.lyricsMax === null ? '未公布' : engine.lyricsMax) + ' 字符 · 最长 ' + (engine.maxDurationSec === null ? '未公布' : engine.maxDurationSec + 's') + ' · ' + engine.limitsSource).join('\n')
      + '\n\n# 曲风预设\n\n' + value.genres.map((genre) => '- `' + genre.id + '` ' + genre.label + ' · ' + genre.bpm[0] + '–' + genre.bpm[1] + ' BPM').join('\n')
  }
  if (value.plan !== undefined && value.plan !== null) {
    const plan = value.plan
    const lines = ['# 制作蓝图 · ' + (plan.spec.title || '') + ' · `' + (value.slug || plan.spec.slug) + '`', '',
      '- ' + plan.spec.genre + ' · ' + plan.spec.bpm + ' BPM · ' + plan.spec.key + ' · ' + plan.totals.duration + ' · ' + plan.totals.bars + ' 小节 · ' + plan.totals.sections + ' 段',
      '- 保存：`' + String(value.file || '') + '`', '', '| # | 段落 | 小节 | 起点 | 能量 | 音节/行 |', '| --- | --- | --- | --- | --- | --- |']
    for (const [index, section] of plan.sections.entries()) {
      lines.push('| ' + String(index + 1) + ' | ' + section.label + ' | ' + String(section.bars) + ' | ' + String(section.startSec) + 's | ' + String(section.energy) + ' | ' + (section.instrumental ? '器乐' : section.syllableTarget.join('–')) + ' |')
    }
    for (const note of plan.notes || []) lines.push('', '- ' + note)
    return lines.join('\n')
  }
  if (value.search !== undefined && value.search !== null) {
    const parts = [renderSearch(value.search)]
    if (value.composition !== undefined && value.composition !== null) parts.push(renderComposition(value.composition))
    if (value.critique !== undefined && value.critique !== null) parts.push(renderCritique(value.critique))
    return parts.join('\n\n')
  }
  if (value.critique !== undefined && value.critique !== null && (value.composition === undefined || value.composition === null)) {
    return renderCritique(value.critique)
  }
  if (value.composition !== undefined && value.composition !== null) {
    return renderComposition(value.composition)
      + (value.composition.arrangement ? '\n\n' + renderArrangement(value.composition.arrangement) : '')
      + (value.midi ? '\n\n- `composition.mid`：' + String(value.midi.tracks) + ' 轨 · 和弦音 ' + String(value.midi.chords) + ' · 旋律音 ' + String(value.midi.melodyNotes) + ' · 贝斯 ' + String(value.midi.bassNotes) + ' · 鼓点 ' + String(value.midi.drumHits) : '')
  }
  if (value.craft !== undefined && value.craft !== null) return renderCraft(value.craft)
  if (value.comparison !== undefined && value.comparison !== null) {
    const comparison = value.comparison
    const lines = ['# 声纹对比', '',
      '- ' + comparison.first.name + ' · ' + comparison.first.medianNote + ' · ' + comparison.first.register,
      '- ' + comparison.second.name + ' · ' + comparison.second.medianNote + ' · ' + comparison.second.register,
      '',
      '- 半音差 ' + String(comparison.delta.semitones) + ' · 谱质心差 ' + String(comparison.delta.centroidHz) + ' Hz · 谐噪比差 ' + String(comparison.delta.hnrDb) + ' dB',
      '- 判定：**' + comparison.verdict + '**',
      '',
      comparison.advice,
    ]
    return lines.join('\n')
  }
  if (value.voice !== undefined && value.voice !== null) return renderVoiceReport(value.voice) + (value.saved === true ? '\n\n- 已保存为项目声纹，作曲会按这条声线的音域生成旋律。' : '')
  if (value.phonemes !== null && value.phonemes !== undefined && typeof value.phonemes.key === 'string' && Array.isArray(value.perfect)) {
    const phonemes = value.phonemes
    const lines = ['# 押韵 · ' + value.word + '（CMUdict 音素级）', '', '- 韵脚键：' + phonemes.key]
    lines.push('- 完美韵：' + (value.perfect.length === 0 ? '—' : value.perfect.join(' ')))
    const nearVerified = Array.isArray(phonemes.nearVerified)
      ? phonemes.nearVerified.map((entry) => (typeof entry === 'string' ? entry : entry.word)).filter(Boolean)
      : []
    lines.push('- 近韵（音素验证）：' + (nearVerified.length === 0 ? '—' : nearVerified.join(' ')))
    const spellingOnly = Array.isArray(value.near)
      ? value.near.map((entry) => (typeof entry === 'string' ? entry : entry.word)).filter((entry) => !nearVerified.includes(entry))
      : []
    if (spellingOnly.length > 0) lines.push('- 拼写近似（未通过音素验证，仅供参考）：' + spellingOnly.slice(0, 6).join(' '))
    lines.push('', '> ' + String(value.dictionary || ''))
    return lines.join('\n')
  }
  if (Array.isArray(value.perfect) || Array.isArray(value.near)) {
    return '# 押韵 · ' + String(value.word) + '\n\n- 韵脚键：`' + String(value.key || '') + '`\n- 完美韵：' + (value.perfect.length > 0 ? value.perfect.map((entry) => '`' + entry + '`').join(' ') : '—') + '\n- 近韵：' + (value.near.length > 0 ? value.near.map((entry) => '`' + entry + '`').join(' ') : '—') + '\n\n> 拼写级近似韵，不是音标级押韵。'
  }
  if (value.render !== undefined && value.render !== null) {
    const report = value.render
    const lines = ['# 渲染 · ' + String(report.engine) + ' · ' + String(report.meter || '4/4') + (report.humanize ? ' · ' + report.humanize : ''), '',
      '- 目录：`' + String(report.dir || '') + '`',
      '- 混音 `' + String(report.mix.file) + '` · ' + String(report.seconds) + 's · ' + String(report.mix.bytes) + ' bytes']
    for (const stem of report.stems || []) lines.push('- `' + stem.file + '` · ' + String(stem.seconds) + 's · 峰值 ' + String(stem.peak))
    if (report.measurement !== null && report.measurement !== undefined) {
      lines.push('')
      lines.push('- 实测：' + String(report.measurement.integrated) + ' LUFS-I · ' + String(report.measurement.truePeak) + ' dBTP · ' + String(report.measurement.duration) + ' · ' + String(report.measurement.sampleRate) + ' Hz')
    }
    if (report.note) lines.push('', '> ' + String(report.note))
    return lines.join('\n')
  }
  if (value.structure === true) {
    const lines = ['# 结构已更新 · ' + String(value.slug), '', '| # | 段落 | 小节 | 起点 | 时长 |', '| --- | --- | --- | --- | --- |']
    for (const section of value.sections || []) {
      lines.push('| ' + String(section.index + 1) + ' | ' + section.label + ' | ' + String(section.bars) + ' | ' + String(section.startSec) + 's | ' + String(section.seconds) + 's |')
    }
    lines.push('')
    lines.push('- 总长 ' + String(value.totals.duration) + ' · ' + String(value.totals.bars) + ' 小节 · ' + String(value.totals.sections) + ' 段')
    if (value.recomposed !== null && value.recomposed !== undefined) {
      lines.push('- 重作曲：和弦 ' + String(value.recomposed.chords) + ' · 旋律 ' + String(value.recomposed.melodyNotes) + ' 音 · 音域 ' + String(value.recomposed.range))
    }
    lines.push('- ' + String(value.note || ''))
    return lines.join('\n')
  }
  if (value.lowEnd !== undefined && value.lowEnd !== null) {
    const lines = ['# 相位 / 单声道兼容', '', '| 轨 | 相关性 | 电平 | 判定 |', '| --- | --- | --- | --- |']
    for (const stem of value.stems || []) lines.push('| ' + stem.id + ' | ' + String(stem.correlation) + ' | ' + String(stem.rmsDb) + ' dBFS | ' + stem.verdict + ' |')
    lines.push('')
    lines.push('- 低频：' + String(value.lowEnd.verdict) + '（相关性 ' + String(value.lowEnd.correlation) + '）· ' + String(value.lowEnd.note || ''))
    if ((value.findings || []).length > 0) {
      lines.push('')
      for (const entry of value.findings) lines.push('- `' + entry.ruleId + '` ' + entry.where + '：' + entry.actual + ' → ' + entry.fix)
    }
    lines.push('')
    lines.push('> ' + String(value.note || ''))
    return lines.join('\n')
  }
  if (value.reference !== undefined && Array.isArray(value.stems) && value.stems.every((entry) => entry.gainDb !== undefined)) {
    return renderGainPlan(value)
  }
  if (value.master !== undefined && value.master !== null) {
    const master = value.master
    return '# 两遍 loudnorm 母带\n\n- 输出 `' + String(master.file) + '` · ' + String(master.bytes) + ' bytes\n- 目标 ' + String(master.target.integrated) + ' LUFS / ' + String(master.target.truePeak) + ' dBTP / LRA ' + String(master.target.lra) + '\n- 原测 ' + String(master.measured.integrated) + ' LUFS · ' + String(master.measured.truePeak) + ' dBTP · LRA ' + String(master.measured.lra) + '\n'
      + (master.after ? '- 成品实测 ' + String(master.after.integrated) + ' LUFS · ' + String(master.after.truePeak) + ' dBTP\n' : '')
      + '\n> ' + String(master.note || '')
  }
  if (Array.isArray(value.tools) && Array.isArray(value.matrix)) {
    return renderIntegrations(value) + '\n\n## 能力矩阵\n\n' + value.matrix.map((entry) => '- ' + entry.feature + '：' + (entry.ready ? '✅ 就绪' : '— ' + entry.fallback)).join('\n')
  }
  if (value.voicing !== undefined && value.voicing !== null && value.voicing.notes !== undefined) {
    const voicing = value.voicing
    return '# 排列 · ' + String(voicing.chord) + ' · ' + String(voicing.style) + '\n\n- 音：' + voicing.notes.join(', ') + '\n- 跨度：' + String(voicing.span) + ' 半音'
      + ((voicing.added || []).length > 0 ? '\n- 张力音：' + voicing.added.join(', ') : '')
      + ((voicing.rejected || []).length > 0 ? '\n- 被拒绝：' + voicing.rejected.map((entry) => entry.midi + '（' + entry.reason + '）').join('；') : '')
  }
  if (Array.isArray(value.legality) && Array.isArray(value.chords)) {
    const lines = ['# 重配检查 · ' + String(value.section && value.section.label), '', '- 和弦：' + value.chords.join(' – ')]
    for (const entry of value.applied || []) lines.push('- ✅ `' + entry.operator + '`：' + entry.from + ' → ' + entry.to + ' · ' + entry.reason)
    for (const entry of value.legality) lines.push('- ' + (entry.ok ? '✅' : '⛔') + ' ' + entry.name + '：' + entry.reason)
    return lines.join('\n')
  }
  if (value.notes !== undefined && Array.isArray(value.notes) && value.stats !== undefined && value.stats.consonance !== undefined) {
    return renderCounterpoint(value)
  }
  if (value.automix !== undefined && value.automix !== null) return renderAutomix(value.automix)
  if (value.cantonese !== undefined && value.cantonese !== null) return renderCantonese(value.cantonese)
  if (value.before !== undefined && value.after !== undefined && value.after.violations !== undefined) {
    const lines = [renderCantonese(value.before), '', '## 修正后', '', renderCantonese(Object.assign({}, value.after, { changes: value.changes }))]
    return lines.join('\n')
  }
  if (Array.isArray(value.patches)) return renderPatchList(value.patches)
  if (typeof value.recommendations === 'string') return value.recommendations
  if (value.language !== undefined && value.unit !== undefined) return renderLangs(value)
  if (value.culture !== undefined && value.culture !== null) return renderCulture(value.culture)
  if (value.vadi !== undefined && value.samvadi !== undefined) return renderGrammar(value)
  if (typeof value.text === 'string' && value.text.trim() !== '') return value.text
  if (Array.isArray(value.personas)) return renderPersona(value.personas)
  if (value.comparison !== undefined && value.comparison !== null) return renderPersonaCompare(value.comparison)
  if (value.persona !== undefined && value.persona !== null && value.patches !== undefined && value.patches !== null) {
    return renderPersona({ ok: true, persona: value.persona, patches: Array.isArray(value.patches) ? null : value.patches, warnings: value.warnings || [], note: value.note })
  }
  if (typeof value.word === 'string' && Array.isArray(value.perfect)) {
    const phonemes = value.phonemes
    if (phonemes !== null && phonemes !== undefined && typeof phonemes.key === 'string') {
      const lines = ['# 押韵 · ' + value.word + '（CMUdict 音素级）', '', '- 韵脚键：' + phonemes.key]
      lines.push('- 完美韵：' + (value.perfect.length === 0 ? '—' : value.perfect.join(' ')))
      const nearVerified = Array.isArray(phonemes.nearVerified)
        ? phonemes.nearVerified.map((entry) => (typeof entry === 'string' ? entry : entry.word)).filter(Boolean)
        : []
      lines.push('- 近韵（音素验证）：' + (nearVerified.length === 0 ? '—' : nearVerified.join(' ')))
      const spellingOnly = Array.isArray(value.near)
        ? value.near.map((entry) => (typeof entry === 'string' ? entry : entry.word)).filter((entry) => !nearVerified.includes(entry))
        : []
      if (spellingOnly.length > 0) lines.push('- 拼写近似（未通过音素验证，仅供参考）：' + spellingOnly.slice(0, 6).join(' '))
      lines.push('', '> ' + String(value.dictionary || ''))
      return lines.join('\n')
    }
    return renderRhyme(value)
  }
  if (Array.isArray(value.rhymed)) return renderRhyme(value)
  if (value.fingerprint !== undefined && value.fingerprint !== null) {
    const patch = value.patch || {}
    return '# 音色指纹 · ' + String(patch.label || patch.id || '') + '\n\n- ' + renderFingerprint(value.fingerprint)
  }
  if (Array.isArray(value.syllables) && value.syllables.every((entry) => entry.final !== undefined || entry.error !== undefined)) return renderCantonese(value)
  if (value.notation !== undefined && value.notation !== null) {
    return renderNotation(Object.assign({ ok: true }, value.notation))
      + (value.files && value.files.length > 0 ? '\n\n- 已写出：' + value.files.map((file) => '`' + file.name + '`（' + String(file.bytes) + ' bytes）').join(' · ') : '')
  }
  if (value.feel !== undefined && value.feel !== null) return renderFeel(value.feel)
  if (value.stats !== undefined && value.stats.stressedTotal !== undefined) {
    const lines = ['# 韵律体检 · **' + String(value.score) + ' / 100**', '',
      '- 音节 ' + String(value.aligned) + '/' + String(value.syllables) + '（覆盖 ' + String(Math.round((value.coverage || 0) * 100)) + '%）',
      '- 重音落在强拍 ' + String(value.stats.stressedOnStrong) + ' · 更长 ' + String(value.stats.stressedLonger) + ' · 更高 ' + String(value.stats.stressedHigher),
      '- 虚词占强拍 ' + String(value.stats.weakAccented) + ' · 高音闭元音 ' + String(value.stats.closedVowelHigh)]
    for (const entry of value.findings || []) lines.push('- `' + entry.ruleId + '` ' + entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix)
    if (value.chinese !== undefined) {
      lines.push('', '## 中文韵脚（十三辙）')
      for (const group of value.chinese.groups || []) lines.push('- ' + group.category + '：' + group.words.map((entry) => entry.word).join('、'))
      if ((value.chinese.unknown || []).length > 0) lines.push('- 非拼音（无法判韵）：' + value.chinese.unknown.join('、'))
      lines.push('', '> ' + String(value.chinese.note || ''))
    }
    lines.push('', '> ' + String(value.note || ''))
    return lines.join('\n')
  }
  if (Array.isArray(value.meters)) {
    return '# 拍号（' + String(value.meters.length) + '）\n\n' + value.meters.map((entry) => '- `' + entry.id + '` ' + entry.label + ' · ' + entry.beats + '/' + entry.unit + ' · 小节 ' + entry.barQuarters + ' 拍 · 分组 ' + entry.grouping.join('+')).join('\n')
  }
  if (Array.isArray(value.grooves)) {
    return '# Groove 模板（' + String(value.grooves.length) + '）\n\n' + value.grooves.map((entry) => '- `' + entry.id + '` ' + entry.label + ' · kick ' + entry.kick.join(',') + ' · snare ' + (entry.snare.join(',') || '—') + ' · hat ' + entry.hat).join('\n')
  }
  if (Array.isArray(value.snapped)) {
    return '# 量化\n\n- 网格 ' + String(value.grid) + ' · swing ' + String(value.swing) + '\n- 输入：' + String(value.snapped.length) + ' 个拍点 → 最大偏移 ' + String(value.maxOffsetQuarters) + ' 拍（' + String(value.maxOffsetMs) + ' ms）\n- 结果：' + value.snapped.join(', ')
  }
  if (value.byPosition !== undefined && Array.isArray(value.byPosition) && value.score !== undefined) {
    return '# 切分评分\n\n- 得分 ' + String(value.score) + '（0 直拍 → 1 高度切分）· ' + String(value.onsets) + ' 个拍点，其中弱位 ' + String(value.weak) + ' 个\n' + value.byPosition.map((entry) => '- ' + String(entry.position) + ' 拍 → 权重 ' + String(entry.weight)).join('\n')
  }
  if (Array.isArray(value.contour) && value.operation !== undefined) {
    return '# 动机变形 · ' + String(value.operation) + '\n\n- 输入：' + value.input.join(', ') + '\n- 输出：' + value.contour.join(', ') + '\n- ' + String(value.detail || '')
  }
  if (value.stats !== undefined && value.stats.parallels !== undefined) {
    const stats = value.stats
    return '# 声部进行检查\n\n- 和弦 ' + String(stats.chords) + ' · 平行五/八度 ' + String(stats.parallels) + ' · 交叉 ' + String(stats.crossings) + ' · 间距过宽 ' + String(stats.spacings) + ' · 导音未解决 ' + String(stats.unresolvedLeading) + '\n' + (value.findings || []).map((entry) => '- `' + entry.ruleId + '` ' + entry.actual + ' → ' + entry.fix).join('\n')
  }
  if (Array.isArray(value.buses)) return renderMixPlan(value)
  if (value.manifest !== undefined && value.manifest !== null) {
    return '# 分轨导出\n\n- 目录：`' + String(value.dir || '') + '`\n- ' + String(value.manifest.meter) + ' · ' + String(value.manifest.bpm) + ' BPM\n' + (value.files || []).map((file) => '- `' + file.name + '` · ' + String(file.bytes) + ' bytes' + (file.notes ? ' · ' + String(file.notes) + ' 音' : '')).join('\n')
  }
  if (value.rpp !== undefined && value.rpp !== null) {
    return '# REAPER 工程\n\n- `' + String(value.rpp.file) + '`\n- ' + String(value.rpp.tracks) + ' 轨 · ' + String(value.rpp.markers) + ' 个段落 marker · 时长 ' + String(value.rpp.seconds) + 's · ' + String(value.rpp.bytes) + ' bytes'
  }
  if (value.balance !== undefined && value.balance !== null) {
    return '# 分轨平衡\n\n- ' + String(value.balance.count) + ' 轨 · 最响：' + String(value.balance.loudest) + ' · 平均 ' + String(value.balance.averageLufs) + ' LUFS · 极差 ' + String(value.balance.spreadDb) + ' dB\n' + (value.stems || []).map((stem) => '- ' + stem.name + ' · ' + (stem.integrated === null ? '未测到' : String(stem.integrated) + ' LUFS') + ' · ' + (stem.truePeak === null ? '—' : String(stem.truePeak) + ' dBTP')).join('\n') + '\n\n> ' + String(value.note || '')
  }
  if (Array.isArray(value.files)) {
    return '# 导出完成\n\n- 目录：`' + String(value.dir || '') + '`\n' + value.files.map((file) => '- `' + file.name + '` · ' + String(file.bytes) + ' bytes').join('\n') + (value.artifact ? '\n- artifact：`' + value.artifact.id + '`' : '')
  }
  if (value.prompts !== undefined && value.prompts !== null) {
    const base = renderPromptMarkdown(value.prompts)
    return value.feedback === undefined || value.feedback === null ? base : base + '\n\n' + renderFeedback(value.feedback)
  }
  if (value.qc !== undefined && value.qc !== null) return renderLyricReport(value.qc)
  if (value.audio !== undefined && value.audio !== null) return value.audio.ok === true ? renderAudioReport(value.audio) : '❌ ' + String(value.audio.error || '音频分析失败')
  if (value.gate !== undefined && value.gate !== null) return renderDeliveryReport(value.gate)
  if (Array.isArray(value.projects)) {
    if (value.projects.length === 0) return '# 项目\n\n`' + String(value.projectDir || '') + '` 下还没有项目。'
    return '# 项目 · `' + String(value.projectDir || '') + '`\n\n' + value.projects.map((entry) => '- `' + entry.slug + '` ' + entry.title + ' · ' + entry.genre + ' · ' + (entry.bpm || '—') + ' BPM · ' + (entry.duration || '—') + ' · takes ' + String(entry.takes)).join('\n')
  }
  if (Array.isArray(value.takes)) {
    if (value.takes.length === 0) return '# Take\n\n还没有 take。'
    return '# Take 谱系\n\n' + value.takes.map((take) => '- `' + take.id + '` ' + take.engine + (take.seed === null ? '' : ' · seed ' + take.seed) + (take.keep ? ' · 保留' : '') + (take.audioPath ? ' · `' + take.audioPath + '`' : '')).join('\n')
  }
  if (value.project !== undefined) {
    const project = value.project
    const plan = project.plan || {}
    return '# 项目 · ' + String(project.slug) + '\n\n- 标题：' + String((plan.spec && plan.spec.title) || '—') + '\n- 结构：' + String((plan.totals && plan.totals.bars) || 0) + ' 小节 · ' + String((plan.totals && plan.totals.duration) || '—') + '\n- 歌词：' + (String(project.lyrics || '').trim() === '' ? '未写' : String(project.lyrics).trim().split(/\r?\n/).length + ' 行') + '\n- 体检：' + (project.qc ? project.qc.score + '/100 · ' + project.qc.verdict : '未做') + '\n- 交付：' + (project.deliveryGate ? project.deliveryGate.verdict : '未过闸门') + '\n- Take：' + String((project.takes || []).length)
  }
  return '```json\n' + JSON.stringify(value, null, 2).slice(0, 4000) + '\n```'
}

function sendJson(response, status, value) {
  const body = JSON.stringify(value)
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(body)
}

function readRawBody(request, limitBytes) {
  const limit = Number(limitBytes) || 24 * 1024 * 1024
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let size = 0
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) { rejectBody(new Error('上传超过 ' + Math.round(limit / 1024 / 1024) + 'MB')); request.destroy(); return }
      chunks.push(chunk)
    })
    request.on('end', () => resolveBody(Buffer.concat(chunks)))
    request.on('error', rejectBody)
  })
}

function readJsonBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = []
    let size = 0
    request.on('data', (chunk) => {
      size += chunk.length
      if (size > 4 * 1024 * 1024) { rejectBody(new Error('请求体过大')); request.destroy(); return }
      chunks.push(chunk)
    })
    request.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim()
        resolveBody(text === '' ? {} : JSON.parse(text))
      } catch (error) { rejectBody(new Error('请求体不是合法 JSON：' + String(error))) }
    })
    request.on('error', rejectBody)
  })
}

function createMusicRouteHandler(ctx) {
  return async function handler(request, response) {
    const url = new URL(request.url, 'http://127.0.0.1')
    const pathname = url.pathname.replace(/\/+$/, '')
    const method = request.method || 'GET'
    try {
      // 可视化汇总：和弦轨 / 响度曲线 / 频谱 / 音域 / 歌词对齐。
      if (pathname === '/music-hub/visuals') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const slug = String(url.searchParams.get('slug') || '')
        if (slug === '') { sendJson(response, 400, { ok: false, error: '需要 slug' }); return }
        const visuals = projectVisuals(projectDir, slug)
        sendJson(response, visuals.ok === true ? 200 : 404, visuals)
        return
      }

      // 静态波形：把 mix.wav 压成 N 个峰值对，面板用 SVG 画。
      if (pathname === '/music-hub/waveform') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const slug = String(url.searchParams.get('slug') || '')
        if (slug === '') { sendJson(response, 400, { ok: false, error: '需要 slug' }); return }
        const target = join(projectDir, '.music-hub', slug, 'mix.wav')
        const peaks = waveformPeaks(target, Number(url.searchParams.get('buckets') || 240))
        sendJson(response, peaks.ok === true ? 200 : 404, peaks)
        return
      }

      // 真实电平：面板按播放位置轮询，返回每轨 RMS/峰值。
      if (pathname === '/music-hub/levels') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const slug = String(url.searchParams.get('slug') || '')
        if (slug === '') { sendJson(response, 400, { ok: false, error: '需要 slug' }); return }
        const at = Number(url.searchParams.get('at') || 0)
        sendJson(response, 200, projectLevels(projectDir, slug, Number.isFinite(at) ? at : 0))
        return
      }

      // 音频流：面板里的 <audio> 通过它播放与拖动进度，避免 iframe 读本地文件。
      if (pathname === '/music-hub/audio') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const slug = String(url.searchParams.get('slug') || '')
        const rawFile = String(url.searchParams.get('file') || 'mix.wav')
        const relative = rawFile.split('\\').join('/')
        if (slug === '' || relative.includes('..')) { sendJson(response, 400, { ok: false, error: '需要 slug 且 file 不能跳出工程目录' }); return }
        const target = join(projectDir, '.music-hub', slug, relative)
        if (existsSync(target) === false) { sendJson(response, 404, { ok: false, error: '找不到音频：' + relative }); return }
        const stat = statSync(target)
        const range = String(request.headers.range || '')
        const headers = { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'cache-control': 'no-store' }
        if (range.startsWith('bytes=')) {
          const [startText, endText] = range.slice(6).split('-')
          const start = Number(startText) || 0
          const end = endText === undefined || endText === '' ? stat.size - 1 : Math.min(Number(endText), stat.size - 1)
          const length = Math.max(1, end - start + 1)
          response.writeHead(206, Object.assign({}, headers, { 'content-length': String(length), 'content-range': 'bytes ' + start + '-' + end + '/' + stat.size }))
          if (method === 'HEAD') { response.end(); return }
          const ranged = createReadStream(target, { start, end })
          ranged.on('error', () => { try { response.destroy() } catch { /* 已断开 */ } })
          response.on('close', () => { try { ranged.destroy() } catch { /* 忽略 */ } })
          ranged.pipe(response)
          return
        }
        response.writeHead(200, Object.assign({}, headers, { 'content-length': String(stat.size) }))
        if (method === 'HEAD') { response.end(); return }
        const whole = createReadStream(target)
        whole.on('error', () => { try { response.destroy() } catch { /* 已断开 */ } })
        response.on('close', () => { try { whole.destroy() } catch { /* 忽略 */ } })
        whole.pipe(response)
        return
      }

      if (pathname === '/music-hub/catalog' || pathname === '/music-hub/health') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        sendJson(response, 200, catalogPayload(ctx, projectDir))
        return
      }
      // 产物清单：某个工程目录下实际生成了什么（面板右侧固定显示）。
      if (pathname === '/music-hub/artifacts') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const slug = String(url.searchParams.get('slug') || '')
        if (slug === '') { sendJson(response, 400, { ok: false, error: '需要 slug' }); return }
        const dir = projectRoot(projectDir, slug)
        if (existsSync(dir) === false) { sendJson(response, 200, { ok: true, exists: false, dir, files: [] }); return }
        const files = []
        for (const name of ['mix.wav', 'composition.mid', 'project.json', 'score.musicxml', 'score.svg', 'prompt.md', 'lyrics.txt']) {
          const target = join(dir, name)
          if (existsSync(target)) {
            const stat = statSync(target)
            files.push({ name, bytes: stat.size, mtime: stat.mtime.toISOString(), mtimeMs: stat.mtimeMs })
          }
        }
        const stemsDir = join(dir, 'stems')
        if (existsSync(stemsDir)) {
          for (const name of readdirSync(stemsDir)) {
            if (/\.wav$/i.test(name)) {
              const stat = statSync(join(stemsDir, name))
              files.push({ name: 'stems/' + name, bytes: stat.size, mtime: stat.mtime.toISOString(), mtimeMs: stat.mtimeMs })
            }
          }
        }
        sendJson(response, 200, { ok: true, exists: true, dir, slug, files })
        return
      }

      // 片段库：列出每次上传的哼唱/说话，供面板复用。
      if (pathname === '/music-hub/clips' && method === 'DELETE') {
        const home = ensureHubHome(resolveHubHome()).home
        const rel = String(url.searchParams.get('rel') || '')
        if (rel === '') { sendJson(response, 400, { ok: false, error: '需要 rel' }); return }
        sendJson(response, 200, removeClip(home, rel))
        return
      }
      if (pathname === '/music-hub/audio-diag') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const rel = String(url.searchParams.get('rel') || '').replace(/\\/g, '/')
        if (rel === '' || rel.includes('..')) { sendJson(response, 400, { ok: false, error: '需要 rel，且不能跳出 uploads' }); return }
        const home = ensureHubHome(resolveHubHome()).home
        const target = join(home, 'uploads', rel.replace(/^uploads\//, ''))
        if (existsSync(target) === false) { sendJson(response, 404, { ok: false, error: '找不到录音：' + rel }); return }
        sendJson(response, 200, diagnoseFile(target))
        return
      }

      if (pathname === '/music-hub/clips') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const home = ensureHubHome(resolveHubHome()).home
        sendJson(response, 200, listClips(home, Number(url.searchParams.get('limit') || 50), String(url.searchParams.get('kind') || '')))
        return
      }

      if (pathname === '/music-hub/clip') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const home = ensureHubHome(resolveHubHome()).home
        const rel = String(url.searchParams.get('path') || '').replace(/\\/g, '/')
        if (rel === '' || rel.includes('..')) { sendJson(response, 400, { ok: false, error: '需要 path，且不能跳出 uploads' }); return }
        const target = join(home, 'uploads', rel.replace(/^uploads\//, ''))
        if (existsSync(target) === false) { sendJson(response, 404, { ok: false, error: '找不到录音：' + rel }); return }
        const stat = statSync(target)
        const headers = { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'cache-control': 'no-store' }
        const range = String(request.headers.range || '')
        if (range.startsWith('bytes=')) {
          const [startText, endText] = range.slice(6).split('-')
          const start = Number(startText) || 0
          const end = endText === undefined || endText === '' ? stat.size - 1 : Math.min(Number(endText), stat.size - 1)
          const length = Math.max(1, end - start + 1)
          response.writeHead(206, Object.assign({}, headers, { 'content-length': String(length), 'content-range': 'bytes ' + start + '-' + end + '/' + stat.size }))
          if (method === 'HEAD') { response.end(); return }
          const part = createReadStream(target, { start, end })
          part.on('error', () => { try { response.destroy() } catch { /* 已断开 */ } })
          response.on('close', () => { try { part.destroy() } catch { /* 忽略 */ } })
          part.pipe(response)
          return
        }
        response.writeHead(200, Object.assign({}, headers, { 'content-length': String(stat.size) }))
        if (method === 'HEAD') { response.end(); return }
        const whole = createReadStream(target)
        whole.on('error', () => { try { response.destroy() } catch { /* 已断开 */ } })
        response.on('close', () => { try { whole.destroy() } catch { /* 忽略 */ } })
        whole.pipe(response)
        return
      }

      if (pathname === '/music-hub/click') {
        const built = buildClickWav({
          bpm: Number(url.searchParams.get('bpm') || 108),
          meter: String(url.searchParams.get('meter') || '4/4'),
          bars: Number(url.searchParams.get('bars') || 1),
          gapBeats: Number(url.searchParams.get('gap') || 0),
          accent: true,
        })
        if (built.ok !== true) { sendJson(response, 400, { ok: false, error: built.error }); return }
        response.writeHead(200, {
          'content-type': 'audio/wav',
          'content-length': String(built.buffer.length),
          'cache-control': 'no-store',
        })
        response.end(built.buffer)
        return
      }

      // 上传：录音（哼唱 / 说话）落到仓库 uploads/，按需转成 wav。
      if (pathname === '/music-hub/upload') {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '只接受 POST' }); return }
        const body = await readRawBody(request, 24 * 1024 * 1024)
        if (body.length === 0) { sendJson(response, 400, { ok: false, error: '空文件' }); return }
        const kind = String(url.searchParams.get('kind') || 'clip').replace(/[^a-z0-9-]/gi, '').slice(0, 20) || 'clip'
        const ext = String(url.searchParams.get('ext') || 'webm').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'webm'
        const home = ensureHubHome(resolveHubHome())
        const dir = join(home.home, 'uploads')
        mkdirSync(dir, { recursive: true })
        const stamp = new Date().toISOString().replace(/[:.]/g, '-')
        const rawPath = join(dir, stamp + '-' + kind + '.' + ext)
        writeFileSync(rawPath, body)
        const wavPath = join(dir, stamp + '-' + kind + '.wav')
        try {
          execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', rawPath, '-ac', '1', '-ar', '44100', wavPath], { stdio: 'ignore', timeout: 120000 })
        } catch (error) {
          sendJson(response, 500, { ok: false, error: '转码失败：' + (error instanceof Error ? error.message : String(error)), raw: rawPath })
          return
        }
        let seconds = 0
        try {
          const probe = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', wavPath], { encoding: 'utf8', timeout: 20000 })
          seconds = Math.round(Number(String(probe).trim()) * 10) / 10
        } catch { seconds = 0 }
        const relName = 'uploads/' + rawPath.split(/[\\/]/).pop().replace(/\.[a-z0-9]+$/i, '.wav')
        try {
          addClip(home.home, { rel: relName, wav: wavPath, kind, bytes: body.length, seconds })
        } catch { /* 索引失败不影响上传 */ }
        sendJson(response, 200, {
          ok: true,
          kind,
          bytes: body.length,
          raw: rawPath,
          wav: wavPath,
          rel: 'uploads/' + rawPath.split(/[\\/]/).pop().replace(/\.[a-z0-9]+$/i, '.wav'),
        })
        return
      }

      // 客户端交互日志：面板把点击/请求/报错打进来，排查"点了没反应"。
      if (pathname === '/music-hub/log') {
        if (method !== 'POST') { sendJson(response, 405, { ok: false, error: '只接受 POST' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const body = await readJsonBody(request)
        const entries = Array.isArray(body.entries) ? body.entries : [body]
        let accepted = 0
        for (const entry of entries.slice(0, 50)) {
          if (entry === null || typeof entry !== 'object') continue
          appendClientLog(projectDir, entry)
          accepted += 1
        }
        sendJson(response, 200, { ok: true, accepted })
        return
      }
      if (pathname === '/music-hub/logs' || pathname === '/music-hub/diagnostics') {
        if (method !== 'GET' && method !== 'HEAD') { sendJson(response, 405, { ok: false, error: '该接口只读' }); return }
        const projectDir = projectDirOf(ctx, url.searchParams.get('project') || undefined)
        const tail = Number(url.searchParams.get('tail') || 50)
        sendJson(response, 200, pathname === '/music-hub/diagnostics' ? summarizeClientLogs(projectDir, tail) : readClientLogs(projectDir, tail))
        return
      }

      if (pathname === '/music-hub/api') {
        const payload = method === 'POST' ? await readJsonBody(request) : Object.fromEntries(url.searchParams)
        const op = String(payload.op || 'catalog')
        const result = await runOperation(ctx, op, payload)
        sendJson(response, 200, result)
        return
      }
      sendJson(response, 404, { ok: false, error: '未知接口：' + pathname })
    } catch (error) {
      sendJson(response, 500, { ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  }
}

function registerMusicSkill(ctx) {
  const skills = typeof ctx.get === 'function' ? ctx.get('skills') : undefined
  if (skills === null || skills === undefined || typeof skills.register !== 'function') return false
  try {
    ctx.effect(
      () => skills.register({ name: MUSIC_SKILL_NAME, description: MUSIC_SKILL_DESCRIPTION, whenToUse: MUSIC_SKILL_WHEN_TO_USE, content: MUSIC_SKILL_CONTENT, source: 'runtime' }),
      'ai-music-workbench: music-production skill',
    )
    return true
  } catch (error) {
    log('music-production skill registration failed', error)
    return false
  }
}

export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(toolDefinition(ctx)), 'ai-music-workbench: music_studio tool')
  registerMusicSkill(ctx)
  ctx.inject(['webServer'], (webCtx) => {
    try {
      const handler = createMusicRouteHandler(ctx)
      webCtx.effect(() => webCtx.webServer.register({ kind: 'prefix', path: '/music-hub', handler }), 'ai-music-workbench: web routes')
    } catch (error) {
      log('web route registration failed', error)
    }
  })
}

export { toJsonSafe }
