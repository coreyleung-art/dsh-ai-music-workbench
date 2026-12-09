# AI 音乐制作工作台（dsh-ai-music-workbench）

把一句 brief 变成**可复现**的制作规格、作曲、歌词、声纹画像、引擎提示词、DAW 工程图、母带实测和交付闸门。生成音频交给 Suno / Udio / ACE-Step 之类的引擎，这里负责让生成可控、可复现、能交付。

侧栏入口：**Music**（8 个分页）。智能体入口：`music_studio` 工具。两者调用同一份实现（`index.js` 的 `runOperation`），不会出现「面板说 A、工具做 B」。

## 它做什么

| 环节 | 能力 | 依据 |
| --- | --- | --- |
| 蓝图 | brief → 曲风/速度/调式/情绪 → 段落表（小节 × 秒 × 能量）→ 编曲矩阵 | 12 个曲风预设 + 确定性扩张，同输入同输出 |
| 方言 | 10 个音乐方言：中国五声、和风都节、琉球、蓝调 shuffle、福音、弗拉门戈、阿拉伯 Hijaz、拉丁 clave、凯尔特 Dorian、Bossa Nova；含音阶、和弦池、进行、节奏型、装饰音、乐器、提示词标签与排除项 | `lib/dialects.js`；方言决定速度区间、和弦、节奏与风格词 |
| 理论 | 18 个音阶/调式、按字母拼写的音阶与和弦、级数与罗马数字、功能分析（T/S/D）、调式识别、移调、律制换算 | `lib/theory.js`；罗马数字相对调式，五声/蓝调按父音阶派生拼写 |
| 作曲 | 方言或曲风决定和弦池 → 最省力转位做声部连接（带平行五八度惩罚）→ 旋律按歌词音节逐字落位（限定在方言音阶内）→ 贝斯/鼓 → 装饰音（grace/tremolo）→ 5 轨 `composition.mid` + `chords.md` | 12 曲风进行库 + 10 方言进行库、终止式判定 |
| 节奏 | 9 个拍号（4/4、3/4、2/4、6/8、9/8、12/8、7/8、5/8、5/4）、小节长度数学、重音分组、12 个 groove 模板、swing 量化、切分权重评分 | `lib/rhythm.js`；6/8 是三个四分音符，7/8 是三个半 |
| 旋律论 | 动机变形（repeat/sequence/inversion/retrograde/fragment/answer/augmentation/diminution）、重复段继承动机轮廓、跳进后反向级进、高潮位置、非和弦音分类、声部进行（平行五八度/交叉/间距/导音解决） | `lib/motif.js`；findings 直接进 `compose` 输出 |
| 评估 | 六轴评分（和声 100 / 声部 / 旋律 / 律动 / 编曲 / 歌词贴合）+ 逐条 findings + A/B 对比；转调段按自己的主音判调内 | `lib/critic.js`；**坏样例 < 40 分**、好样例 80+，用于候选排序 |
| 搜索 | 8–24 个候选（变体种子 × humanize 模板）→ 评分排序 → 取最优，确定性、实测 8 候选 ≈ 40–65 ms | `lib/search.js`；`compose({ search: 8 })` |
| 和声色彩 | close / drop-2 / open / quartal 四种排列（带旋转搜索避免平行）、add9/11/13 张力音（与旋律保持 ≥3 半音，太近就放弃）、三全音替代 / 二级属 / 调式交替 / 持续低音四种重配算子（每个都过合法性校验） | `lib/voicing.js`、`lib/reharm.js`；drop-2 把平行五八度从 8 降到 0 |
| 音频拟真 | 状态变量滤波器 + 包络、Schroeder 混响、乒乓延迟、合唱、总线压缩、前瞻限幅、tanh 饱和、crest factor 测量 | `lib/dsp.js`；实测 crest 18.6 → 13.9 dB，峰值 −1 dBFS |
| 学律动 | ffmpeg 解码 → 谱通量 onset → 三频段分类 → 自相关估 BPM → 网格拟合测 swing | `lib/onsets.js`；0.5/0.55/0.58/0.62/0.667 五种 swing 回收误差 ≤0.006，噪声直接拒绝 |
| 记谱 | MusicXML 4.0（旋律 + `<harmony>` 和弦符号 + 歌词）+ ABC leadsheet，导出包自动附带 | `lib/musicxml.js`；`score.musicxml` / `score.abc` |
| 韵律 | 重音↔长音/高音耦合、虚词占强拍、高音闭元音、中文十三辙（拼音韵母） | `lib/prosody.js`；汉字本身不构成韵脚，需要拼音 |
| 起伏 | 段落边界 fill/transition（军鼓滚奏/嗵鼓下行/镲片渐强）、下行段落下沉、按能量给密度系数抽层、和弦抽层保留首尾（不破坏终止） | `lib/arrange.js`；实测编曲轴 84.8 → 97.3 |
| 人性化 | 按乐器的时值/力度曲线、乐句级力度包络、per-slot swing/shuffle 微差、提前/滞后 feel、ghost notes、确定性种子 | `lib/humanize.js`；9 个模板（tight / mpc54 / mpc58 / mpc62 / triplet / shuffle / lazy / pushed） |
| 和声节奏与转调 | 每段和弦密度（0.5/1/2/4 per bar，或按段落+曲风自动）、末副歌升半音（卡车司机转调）、桥段二级属与调式交替、和声节奏方差分析 | `lib/modulation.js`；转调后和弦与旋律音阶整体平移 |
| 音频 | 内置合成器（正弦/三角/锯齿 + ADSR、kick/snare/clap/hat 合成、低通、软限幅、16-bit PCM WAV）→ 每轨 stem WAV + mix.wav + ffmpeg 实测；装了 FluidSynth + .sf2 可切 GM 音色 | `lib/synth.js`、`lib/render.js`；无外部依赖也能出声 |
| 混音辅助 | 按实测 stem 算**相对基准轨**的增益建议、立体声相关性与低频相位冲突检测、两遍 loudnorm 母带（linear 模式，不用会抽吸的一遍模式） | `lib/mixassist.js`；增益不是「每轨推到 -14」，绝对值会叠加削波 |
| 结构编辑 | 段落顺序/小节数/增删后立即重算 blueprint 与重作曲，保留歌词与交付信息 | `structure` 动作；面板「结构编辑」卡 |
| 提示词闭环 | take 响度、声纹、歌词体检、交付闸门 → 具体到「删哪个描述词、加哪个」的建议，可一键应用（受引擎字符预算约束） | `lib/feedback.js`；建议带 evidence，不自动改词 |
| 开源整合 | 探测 ffmpeg / fluidsynth / sox / lilypond / midi2ly / demucs / basic-pitch / rubberband / timidity，给出能力矩阵（可用 → 解锁什么，缺失 → 用什么替代） | `lib/integrations.js`；只探测，不安装 |
| 交付 | MIDI 分轨（`stems/*.midi` + manifest）、REAPER `.rpp` 工程（tempo/拍号 + 段落 marker + 分轨轨道）、混音总线建议（5 条总线的处理与目标电平）、对用户分轨 WAV 做平衡实测 | `lib/session.js`；RPP 是纯文本格式，直接生成 |
| 作词 | 完美韵 / 近韵 / 韵式、压行重写到音节预算、钩子草稿、弱结尾与重音连续检测 | 328 词的韵库 + 拼写级韵脚引擎（近似，非音标级） |
| 声纹 | 解码 PCM → 自相关基频 → FFT 谱质心 → 谐噪比 → 音域/明暗/气声/颤音 + 建议旋律音域 + 提示词片段 | 真测量；另有同声线对比 |
| 提示词 | 方言标签 + 实测声线 + 风格框/歌词框/排除项，按引擎字符上限截断、合并同义与重叠描述 | Suno v5.5：风格 1000 / 歌词 5000 字符 / 最长 480s，支持 `[VERSE 1 8]` |
| 歌词体检 | 逐行音节、段落音节区间、韵式、词数、模型偏置词、陈词、长词、行首辅音连缀 → 0–100 分 | 规则化，可复现，附 ruleId 与修法 |
| 母带 | ffprobe 格式 + ffmpeg `ebur128` 实测 LUFS-I / LRA / 真峰 → 到 7 个平台目标的增益与判定 | 真测量；-14 LUFS / -1.0 dBTP 为通用参考 |
| 交付 | ISRC / ISWC 校验、分账合计 100%、AI 披露、封面尺寸、母带是否达标 → 阻塞/警告/提示 | 分发商与 DSP 的硬性字段 |
| 导出 | `plan.md`、`prompts/<engine>.md`、`lyrics.txt`、`lyrics-qc.md`、`craft.md`、`chords.md`、`composition.mid`、`stems/*.midi`、`stems/manifest.json`、`session.rpp`、`mix.md`、`structure.mid`、`energy.svg`、`voice.md`、`project.json` | MIDI 为 SMF：结构图 format-0，作曲 format-1 五轨，分轨每乐器一轨 |

## 它不做什么

- **不生成音频**：不接生成 API，也不伪造音频。
- **不克隆声音、不做生物识别**：声纹只是基频/谱质心/谐噪比这类声学量，用于对齐提示词与旋律音域。
- **不分轨、不混音、不自动母带**：只测量，给增益建议。
- **押韵是拼写级近似**：`love / prove` 这类拼写陷阱靠例外表修正，但仍需要人耳复核。
- MIDI 是结构与和声交付物，不是成品编曲：音色、力度、人性化回 DAW。
- 响度目标与引擎上限是常量，随平台/厂商政策变化，需要时改 `lib/presets.js`；不构成交付保证。
- 版权与披露建议不构成法律意见。

## 项目数据

写入 `<项目目录>/.music-hub/<slug>/project.json`：

```json
{
  "slug": "neon-mile",
  "engine": "suno-v5.5",
  "plan": { "spec": {}, "sections": [], "totals": {} },
  "lyrics": "...",
  "qc": { "score": 82, "verdict": "revise", "findings": [] },
  "voice": { "name": "ref-vocal.wav", "profile": { "register": "女低音区（Alto）", "melodyRange": [49, 61], "promptLine": "alto-range voice, median 196 Hz, ..." } },
  "composition": { "key": { "label": "F# 小调" }, "totals": { "chords": 36, "melodyNotes": 236 }, "midi": { "tracks": 5 } },
  "audio": { "loudness": { "integrated": -9.2 } },
  "delivery": {},
  "deliveryGate": { "verdict": "review" },
  "takes": [{ "id": "take-01", "engine": "suno-v5.5", "seed": "42", "audioPath": "..." }]
}
```

## 工具

```text
music_studio({ action: 'plan',     title, genre, dialect, meter, groove, humanize, finalChorusUp, harmonicRhythm, brief, bpm, durationSec, mood, vocal, avoid, structure })
music_studio({ action: 'compose',  slug, dialect, meter, groove, lyrics, search, arrange, variantSeed })
music_studio({ action: 'rhythm',   topic: 'meters'|'grooves'|'quantize'|'syncopation', meter, positions, grid, swing, bpm })
music_studio({ action: 'motif',    topic: 'transform'|'analyze'|'voicing', contour, operation, step, notes, chords, key })
music_studio({ action: 'mix',      topic: 'plan'|'stems'|'rpp'|'balance'|'phase'|'gains'|'master'|'synth'|'render', slug, dir, meter, sampleRate, keepStems, integrated, truePeak, lra, out })
music_studio({ action: 'structure', slug, sections | move | resize | remove | insert })
music_studio({ action: 'critic',    slug, arrange, variantSeed })
music_studio({ action: 'voicing',   chord, style: 'close'|'drop2'|'open'|'quartal', baseMidi, tensions, melodyMidi })
music_studio({ action: 'reharm',    slug, voicing, tensions })
music_studio({ action: 'counterpoint', cantus, species, mode, key, low, high, seed })
music_studio({ action: 'cantonese',  topic: 'parse'|'rhyme'|'check'|'fit', jyutping, text, slug })
music_studio({ action: 'patches',    topic: 'list'|'get'|'export'|'fingerprint', id })
music_studio({ action: 'dialect',    topic: 'grammar'|'culture'|'soundfont', dialect, slug })
music_studio({ action: 'persona',    topic: 'list'|'get'|'resolve'|'compare'|'apply', id, text, other, slug })
music_studio({ action: 'notation',   topic: 'svg', slug, inline })   // 本地渲染乐谱 SVG（内置 Verovio wasm）
music_studio({ action: 'engine',     topic: 'probe'|'workflow'|'submit', prompt, lyrics, duration, seed })  // 外部引擎（ComfyUI + ACE-Step）
music_studio({ action: 'library',    topic: 'list'|'style'|'era'|'check'|'cliche'|'imagery'|'lyric'|'apply', id, style, era, slug })
music_studio({ action: 'intake',     topic: 'start'|'next'|'answer'|'keywords'|'screen'|'humming'|'sample'|'choose'|'boundary'|'finalize', id, ... })  // 交互式创作会话
// humming 支持音频：intake({ topic: 'humming', path: '哼唱.wav' }) → 本地 YIN 追踪 → 音阶内候选旋律（无需任何模型/依赖）
music_studio({ action: 'integrations' })
music_studio({ action: 'theory',   topic: 'scales'|'dialects'|'chords'|'analyze'|'transpose', key, scale, chords, notes, semitones, seventh })
music_studio({ action: 'craft',    slug, lyrics })
music_studio({ action: 'rhyme',    word | line, limit })
music_studio({ action: 'voice',    path, slug, seconds, voiceAction: 'analyze'|'compare', comparePath })
music_studio({ action: 'prompt',   slug, engine, cues })
music_studio({ action: 'qc',       slug, lyrics })
music_studio({ action: 'audio',    slug, path })
music_studio({ action: 'delivery', slug, delivery })
music_studio({ action: 'take',     slug, takeAction: 'add'|'list', take })
music_studio({ action: 'export',   slug, engine, cues })
music_studio({ action: 'catalog' | 'list' | 'get' | 'status' })
```

`meter` 可选：`4/4`、`3/4`、`2/4`、`6/8`、`9/8`、`12/8`、`7/8`、`5/8`、`5/4`。`groove` 可选：`straight`、`fourOnFloor`、`boomBap`、`trap`、`halfTime`、`swing8`、`shuffle12`、`bossa`、`clave32`、`clave23`、`tresillo`、`motown`、`jig`、`bell68`。

`genre` 可选：`pop`、`indie-folk`、`hip-hop-trap`、`boom-bap`、`house`、`techno`、`synthwave`、`lofi`、`alt-rock`、`rnb-soul`、`cinematic`、`k-pop`。

`dialect` 可选：`chinese-pentatonic`、`japanese-hirajoshi`、`japanese-ryukyu`、`blues-shuffle`、`gospel-soul`、`flamenco`、`arabic-hijaz`、`latin-clave`、`celtic-dorian`、`bossa-nova`。

`engine` 可选：`suno-v5.5`、`suno-v4.5`、`udio-v4`、`ace-step-1.5`、`stable-audio-open`、`musicgen`。

## HTTP 接口（面板使用）

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/music-hub/catalog` | 引擎、曲风、平台响度目标、默认目录 |
| POST | `/music-hub/api` | `{ op, project?, ... }`，`op` 同工具 action，另加 `save` 类操作 |

## 测试

```powershell
cd <本目录>
node --test tests/workbench.test.mjs tests/theory.test.mjs tests/rhythm.test.mjs tests/audio.test.mjs tests/integration.test.mjs tests/critic.test.mjs tests/colour.test.mjs tests/wave3.test.mjs tests/counterpoint.test.mjs tests/wave4.test.mjs tests/wave6.test.mjs tests/wave6b.test.mjs tests/wave6c.test.mjs tests/persona.test.mjs tests/persona-voice.test.mjs tests/zh.test.mjs tests/cmudict.test.mjs tests/soundfont.test.mjs tests/score.test.mjs tests/library.test.mjs tests/genres-eras.test.mjs
$env:SEMANTIC_REACT_DIR = "<任意含 node_modules/react 的目录>"
node tests/panel.smoke.mjs   # 用真实 React 渲染面板，检查 8 个 tab 与首屏
```

196 个测试：蓝图自洽、时长缩放、显式结构、提示词预算与方言、同义词/重叠描述合并、负向提示词上限、音节切分（含中文）、歌词体检规则、结构 MIDI、交付闸门正反例、项目读写与导出、响度增益方向、ffmpeg 真实测量；作曲（调式拼写、确定性、音节落位、五轨 MIDI）；押韵与韵律；作词；声纹；理论；方言；节奏（拍号数学、重音权重、切分评分、swing 量化、groove 投影、6/8 与 7/8 的 MIDI 拍号）；动机与声部进行；人性化（确定性、偏移边界、力度范围、swing 槽位、和弦不散、ghost notes）；和声节奏与转调（升半音、密度、二级属）；音频（内置合成器出声、WAV 头、渲染时长与 ffmpeg 实测一致）；混音辅助（相对增益、两遍 loudnorm、相位相关性）；提示词闭环；结构编辑；开源工具探测；**评分（六轴、坏样例 < 40、转调不算离调）**；**搜索（确定性、排序、性能）**；**起伏（每边界有 fill 且不越界、密度按能量抽层、和弦抽层保留终止）**；交付（分轨、RPP、混音方案、导出落盘）。

面板冒烟测试可选：没有 React 时会打印 `skipped` 并以 0 退出。

## 依赖

- Node 18+（用到 `node:test`、`node:util` promisify）
- 母带实测需要 `ffmpeg` / `ffprobe` 在 PATH 中（本机为 9.0.2）。缺失时该 Tab 明确报「找不到 ffmpeg」，其它功能不受影响。


## 第三方组件与许可

随包分发的 Verovio（LGPL-2.1）、GeneralUser GS、CMUdict、pinyin-data、rime-cantonese
的许可与可替换性说明见 [THIRD-PARTY.md](./THIRD-PARTY.md)。
