# AI 音乐制作工作台（dsh-ai-music-workbench）— 实施计划

> 状态：**已实施并安装**（`plugin_manager install_bundle` → `application: applied`，无警告）。
> 包目录：`C:/Users/YOUR_USERNAME/Documents/deepseek-harness/default-workspace/ai-music-workbench`
> 与其它 20+ 个 `@local/*` 插件同目录，安装后以 link 方式接入当前 profile。
> 验收结果见文末「交付对照」。

---

## 1. 调研结论（决定了产品边界）

| 事实 | 对设计的影响 |
| --- | --- |
| 商业生成端：Suno v5.5（2026-03）、Udio v4 领先；开源端：ACE-Step 1.5（MIT，可本地）、Stable Audio Open、MusicGen 跟进 | 工作台要**面向多个引擎**抽象，而不是绑定一家 |
| Suno v5.5 硬限制：Style 框 1000 字符、Lyrics 框 5000 字符、单次最长 8 分钟；支持 `[VERSE 1 8]` 小节数标签、2–4 个排除项 | 提示词构建器必须做**字符预算**与**标签方言**，否则用户会写出跑偏的提示词 |
| 歌词经验值：总体 200–350 词（说唱可到 500）、行音节 6–12（verse 7–9、chorus 10–12） | 歌词体检要按 `section × 音节 × 词数` 给确定性判定 |
| 模型 token 偏置词（neon / echo / ghost / silver / shadow / whisper / crystal / velvet）会自动混入 | 歌词体检要能标记这类"AI 味"词 |
| 流媒体响度：**-14 LUFS / -1.0 dBTP** 是通行母带目标（Spotify 另有 loud/normal/quiet 三档；Apple Music 更保守） | 母带环节做**实测**：ffmpeg `ebur128` 量 LUFS-I/LRA/True Peak，算到各平台目标的增益差 |
| 2025–2026 版权地震：WMG×Suno、UMG×Udio 和解转授权模式，DSP 要求 AI 内容标注；部分分发商直接拒收未授权训练数据的纯 AI 内容 | 交付环节必须有**披露 / 授权 / 分账**闸门，不能只写"导出成功" |

**结论：不做"一键生成音乐"（需要付费 API、不可确定性验证），做生成之下的整个制作管线**——把一句 brief 变成可复现的规格、提示词、歌词骨架、编曲与能量图、DAW 结构 MIDI、母带实测、交付闸门和 take 谱系。这些全部可离线、可测试、可复现。

---

## 2. 产品定位

一个 `music_studio` 工具 + 一个常驻侧栏面板，共享同一套纯函数内核。核心资产是**项目文件**：`<项目>/.music-hub/<slug>/project.json`，记录规格、结构、歌词、takes、交付元数据，保证任何一次生成都能被复述。

### 明确不做（避免虚假能力）

- 不调用 Suno/Udio 生成音频（无密钥、不可验证）
- 不做音源分离 / 自动混音（需要 Demucs 等模型）
- 不做 NLE 式剪辑
- 不替代 DAW：只交付可导入的结构图与规格

---

## 3. 交付物

```
ai-music-workbench/
  package.json          # bundle patch + dsh.client + icon/locale 导出
  cordis.patch.yml
  index.js              # Host：注册工具、技能、/music-hub 路由
  client.js             # Web：sidebar.panellist + main 面板（6 个 Tab）
  lib/presets.js        # 12 个曲风预设 + 引擎能力表 + 平台响度目标
  lib/plan.js           # brief → spec → 结构（小节/秒）→ 能量曲线 → 编曲矩阵
  lib/prompt.js         # 引擎方言提示词构建、字符预算、同义词去重
  lib/lyrics.js         # 音节切分、结构解析、歌词体检（规则化评分）
  lib/audio.js          # ffprobe/ffmpeg ebur128 实测、到目标增益、逐平台判定
  lib/midi.js           # SMF format-1：tempo map + 段落 marker
  lib/delivery.js       # 元数据/分账/披露/母带交付闸门
  lib/store.js          # 项目读写、take 谱系、导出打包
  lib/skill.js          # 运行时注册 ai-music-production 技能
  locale/{en,zh}.json   # 显示元数据
  docs/DETAIL.zh.md     # 详情页（单图）
  docs/preview.svg
  icon.svg
  tests/*.test.mjs      # node:test 纯函数与 CLI 级验收
  README.md
```

---

## 4. 工具动作（`music_studio`）

| action | 输入 | 输出 |
| --- | --- | --- |
| `engines` | — | 引擎能力表（字符上限、时长、stem、许可备注、来源标注） |
| `plan` | brief / genre / bpm / key / mood / duration / language | spec + 段落（小节、秒、能量、层次）+ 能量曲线 SVG + 编曲矩阵 |
| `prompt` | project + engine | style 提示词（去重后按优先级截断）、lyrics 骨架（带 `[VERSE 1 8]` 方言）、排除项、字符预算 |
| `qc` | lyrics（或 project） | 逐行音节表、段落音节偏差、词数、韵式、模型偏置词、可唱性、0–100 分 |
| `audio` | 音频路径 | 实测 LUFS-I / LRA / True Peak / 时长 / 采样率、到各平台目标增益、逐平台 verdict |
| `delivery` | 元数据 + 分账 + 披露 | pass/warn/block 与 `{ruleId, where, expected, actual, fix}` |
| `take` | add / list / select | take 谱系（引擎、模型、seed、提示词 hash、音频、响度） |
| `export` | project + slug | `plan.md` / `prompts/*.md` / `lyrics.txt` / `lyrics.qc.md` / `structure.mid` / `project.json` |

---

## 5. 面板结构（`sidebar.panellist`「Music」+ `main`）

1. **项目条**：项目目录、项目下拉、新建、状态
2. **蓝图**：brief + 曲风/BPM/调式/情绪/时长 → 段落表（小节×秒×能量）+ 内联能量 SVG + 编曲矩阵
3. **提示词**：引擎切换 → style/lyrics 双栏，带字符预算条与复制
4. **歌词体检**：粘贴 → 逐行音节、问题列表（阻塞/警告/提示）、总分
5. **母带**：音频路径 → 实测表 + 到目标增益 + 平台判定
6. **交付**：ISRC/ISWC/作者/分账/披露 → 闸门结果
7. **版本**：take 列表与新增

全部使用 `--dsw-alias-*` 主题令牌；无动画，`prefers-reduced-motion` 无副作用；键盘可达；`role=tablist/tab/tabpanel`。

---

## 6. 验收标准

- [ ] `node --test` 全绿：结构秒数自洽、提示词不超限、音节统计正确、闸门能阻塞、MIDI 头合法
- [ ] `plugin_manager install_bundle` → `application: applied`，无警告
- [ ] 侧栏出现「Music」，面板 6 个 Tab 可用，无 console 崩溃
- [ ] `music_studio` 在真实项目目录跑通 plan → prompt → export 全链路，产出文件被读回
- [ ] `audio` 对一个真实音频文件给出与 ffmpeg 一致的 LUFS
- [ ] 图标/语言/详情页齐备（en + zh）

## 7. 风险

- **字符上限**：只有 Suno v5.5 的上限是文档化的；其它引擎标 `limitsSource: 'unverified'`，面板显式提示"以服务为准"，不假装精确。
- **响度**：平台目标会变，全部写成可被 patch 覆盖的常量，并在输出里标注来源。
- **版权**：只做"闸门与提醒"，不构成法律意见，UI 与文档都写明。

---

## 8. 交付对照

| 计划项 | 结果 |
| --- | --- |
| 12 曲风预设 + 6 引擎能力表 + 7 平台响度目标 | `lib/presets.js` |
| brief → 结构/能量/编曲矩阵 | `lib/plan.js`，实测 170s 目标下不缩放、秒数求和自洽 |
| 引擎方言提示词 + 字符预算 + 同义合并 | `lib/prompt.js`，Suno v5.5 输出 191/1000 风格、1202/5000 歌词 |
| 歌词体检 | `lib/lyrics.js`，实测抓到 Verse 2 无押韵、11 音节行、标题不进副歌 |
| 母带实测 | `lib/audio.js`，ffmpeg 实测 -11.2 LUFS-I / -3.8 dBTP，给出 -2.8 dB 衰减 |
| 交付闸门 | `lib/delivery.js`，实测在元数据齐全时只报 1 条母带警告（`review`） |
| 结构 MIDI | `lib/midi.js`，SMF format-0，72 小节 + 10 个 marker |
| 导出包 | `lib/store.js`，9 个文件 + design-hub artifact `art-158cda18` |
| 工具 `music_studio` | 11 个 action 全部跑通 |
| 面板 6 Tab | Node 渲染验证：6 个 tab、空态、样式注入、无 undefined、无 React key 警告 |
| 单元测试 | `node --test` 17/17 通过 |
| 显示元数据 | en/zh locale + 双详情页 + 图标 508 B + 预览图 1.6 KB |

### 已知未验证项

- 面板的**视觉**只在侧栏入口层面确认（截图可见「Music」项与图标）；面板正文没有在运行中的页面里截图确认，因为另一个会话在同时操控同一 GUI，坐标点击会互相抢占。
- 浏览器已加载的是安装时的 client 包；`client.js` 之后的改动需要刷新一次页面才会生效。

---

## 9. 第二阶段：作词 / 作曲 / 声纹

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 作曲 | 调式解析、12 曲风功能进行、最省力声部连接、终止式判定、按音节落位的旋律、贝斯/鼓、五轨 MIDI | `lib/harmony.js`、`lib/compose.js`、`lib/midi.js`（+`writeMidi` / `writeCompositionMidi`） | F# 小调 i–VI–III–VII = F#m–D–A–E；末段强制回主（正格终止）；`composition.mid` format 1 / 5 轨 / 11882 B |
| 作词 | 拼写级韵脚引擎（6 元音类 + 韵尾归一 + 例外表）、328 词韵库、完美韵/近韵、韵式、压行重写、钩子草稿、弱结尾、重音连续 | `lib/rhyme.js`、`lib/lyricist.js`、`lib/words.js` | `night→light/right`；`love→above/glove/dove` 且不再误配 `prove`；压行 12→11 音节并直说「压不下去」 |
| 声纹 | PCM 解码、自相关基频（等长窗 + 首个强峰）、FFT 谱质心、谐噪比、颤音/抖动、音域分档、提示词片段、同声线对比 | `lib/voice.js` | 220 Hz 正弦 → 220 Hz/A3；440 Hz → 440 Hz/A4；196 Hz 带颤音 → 196 Hz、31 音分颤音、100% 有声段；两段对比判不同声线 |
| 串联 | 声纹 → 作曲音域；声纹 → 提示词人声描述；导出新增 `craft.md` / `chords.md` / `composition.mid` / `voice.md` | `index.js`、`lib/store.js`、`lib/prompt.js` | 实测音域 C#3–C#4 直接作用于旋律（跳进从 6 处降到 1 处），风格框换成实测描述 |
| 界面 | 新增「作曲」「声纹」分页 + 「歌词 / 作词」里的押韵助手与作词建议；钢琴卷帘 SVG | `client.js` | Node 渲染 8 个 tab 通过，无 React key 警告 |

### 调试记录（都修掉了）

1. 和弦拼成 C/Am/Em/B°：`chordsForSection` 内部又把已解析的 key 当字符串再解析一次 → 改为同时接受对象。
2. 终止式全部「开放」：映射 chordEvents 时漏了 `degree` → 补上，末段回主被正确识别。
3. 旋律 note 缺音节标签：用「音节序号」当「词序号」→ 改为按词的多音节展开映射。
4. 声纹把 196 Hz 读成 646 Hz：自相关用「最短强峰」抢先 + 不同 lag 用不同窗长 → 改为等长窗、取首个 ≥95% 峰值的局部极大，基频立刻正确。
5. 作曲忽略声纹音域：读 `voice.rangeLow`，而项目里存的是 `voice.profile.melodyRange` → 两种形态都接受。
6. `love/prove` 被当成完美韵：例外表把 /ʌ/ 与 /uː/ 混在一起 → 拆开；未匹配元音不再塌缩成同一个类。

---

## 10. 第三阶段：音乐方言与理论内核

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 理论 | 18 个音阶/调式注册表、按字母拼写、级数叠三度、罗马数字、T/S/D 功能、终止式、调式识别（音级权重打分）、和弦符号解析、移调、Hz/MIDI/音分 | `lib/theory.js` | F# 小调 → F# G# A B C# D E；Eb 大调 → Eb F G Ab Bb C D；C 都节 → C D Eb G Ab；A 蓝调 → A C D Eb E G；D Hijaz → D Eb F# G A Bb C |
| 方言 | 10 个方言：音阶、和弦池、进行、节奏型（swing 8 / clave 3-2 / jig 3+3+2 / 16 分）、贝斯型、装饰音（grace/tremolo）、乐器、提示词标签、排除项、歌词与理论说明 | `lib/dialects.js` | 中国风五声在 C：C D E G A，和弦池 I/vi/IV/V；弗拉门戈在 F#：F#m–C#…；蓝调在 F#：F#7–B7 |
| 作曲 | 方言路径：和弦池 + 最省力转位、旋律限定在方言音阶、每段按 ornaments 轮换装饰音、末段回主；曲风路径保留 | `lib/compose.js` | 中国风工程：旋律音级全部落在五声内、和弦全部来自池、grace 与 none 交替、5 轨 MIDI 10440 B |
| 提示词 | 方言标签前置（priority 0.5）、方言乐器、方言排除项并入负向词、方言警告 | `lib/prompt.js` | `Chinese pentatonic, guzheng, dizi, erhu, pop, 90 BPM…` + `no blues inflections, no 12-bar form, no power chords` |
| 规划 | `dialect` 进入 spec，速度取方言区间中点，乐器与排除项合并，输出方言提示 | `lib/plan.js` | 中国风 → 90 BPM（方言 70–110 中点），notes 带和弦池与歌词提示 |
| 工具 | 新增 `theory`（scales/dialects/chords/analyze/transpose）；`plan`/`compose`/`prompt` 接受 `dialect` | `index.js` | `analyze F#m D A E @F# minor` → i VI III VII；`Am F C G +2` → `Bm G D A` |
| 界面 | 蓝图页加「音乐方言」下拉；作曲页显示方言/音阶、装饰列表、「查看音阶 / 和弦」表 | `client.js` | 面板冒烟 8 项全通过 |
| 测试 | 新增 `tests/theory.test.mjs`（7 个），共 31 个 | `tests/` | 31/31 通过 |

### 调试记录

1. 都节/蓝调拼成 `F##`：派生音阶按「级数→字母」拼写 → 改为继承父音阶拼写，只有色彩音加临时记号。
2. `Dm7` 被解析成 `Dmaj7`：`M7` 与 `m7` 大小写不敏感比较 → 该条比较改为大小写敏感。
3. 风格框里 `guzheng` 出现两次、`dizi` 与 `dizi flute` 并存：去重只做精确匹配 → 增加「重叠描述」判定（一个词被另一个词覆盖时丢弃短的）。
4. 方言乐器与 spec 乐器重复注入：plan 已合并，prompt 又注入一次 → 只保留 spec 一份。
5. 分析 `Eb` 显示成 `D#`：分析结果覆盖了调用方拼写 → 保留入参拼写，另存 `canonicalSymbol`。
6. `dialect: 'chinese-pentatonic'` 时仍提示「BPM 不在 Pop 区间」：方言已接管速度 → 有方言时抑制该提示。

### 已知边界

- 四分音（Hijaz 的中立三度、阿拉伯 maqam 的其他微分音）无法在 12-TET/MIDI 表示，只用近似音高，需要人耳修正。
- 罗马数字相对调式，不相对大调：Hijaz 的 bII 在分析里写作 II，方言和弦池用 bII（相对大调）——两种写法都在输出里标注。
- 方言是「提示词 + 编曲近似」，不是民族音乐学结论；节奏型是 4/4 下的近似（jig 用 3+3+2 重音，clave 用 16 分位置）。

---

## 11. 第四阶段：节奏、旋律论、交付

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 节奏 | 9 个拍号（含 6/8、9/8、12/8、7/8、5/8、5/4）的小节长度与重音分组、重音权重、切分评分、swing 量化、12 个 groove 模板与拍号投影 | `lib/rhythm.js` | 6/8 小节 = 3 个四分音符（1440 ticks）；7/8 = 3.5；`TEMPO 108 6 8` 写入 MIDI |
| 旋律论 | 动机变形 8 种、重复段继承动机轮廓、跳进反向级进回填、高潮位置、非和弦音、声部进行（平行五八度/交叉/间距/导音） | `lib/motif.js` | 平行五八度 15 → 3（声部连接加了 24 分惩罚）；跳进未回填 11/12 → 2/6 |
| 交付 | MIDI 分轨 + manifest、REAPER `.rpp`（tempo/拍号 + marker + 分轨）、5 条总线的混音方案、分轨 WAV 平衡实测 | `lib/session.js` | 6/8 工程：4 分轨 942–3945 B、RPP 1244 B / 4 轨 / 8 markers / 81.95 s |
| 工具 | `rhythm`（meters/grooves/quantize/syncopation）、`motif`（transform/analyze/voicing）、`mix`（plan/stems/rpp/balance） | `index.js` | 全部跑通 |
| 界面 | 拍号与 groove 下拉、作曲页显示拍号/groove、交付页「分轨 · DAW 工程 · 混音」卡 | `client.js` | 面板冒烟 8 项通过 |
| 测试 | 新增 `tests/rhythm.test.mjs`（9 个），共 **40** 个 | `tests/` | 40/40 |

### 调试记录

1. `metricWeight` 按 4/4 的二进制层级算，6/8 的 1.5 拍被算成弱位 → 改为按拍号的重音分组 + 书写单位。
2. 4/4 只有一个重音（[0]），半小节没有次级重音 → 分组改为 2+2。
3. swing 量化把 1.49 拍到 1（偏移 0.49 拍）→ 改为在「正拍 / 反拍」两个候选里取最近。
4. 旋律跳进过多（11/12 未回填）→ 生成时限幅 ≤ 四度，跳进后强制反向级进回填。
5. 器乐动机连续同音 87% → 正拍取和弦音、次重音取调内音，并禁止连续三次同音。
6. Dorian 被报「导音未解决」→ 导音只在音阶含大七度（11 半音）时才检查。
7. 平行五八度 15 处 → `voiceLead` 增加平行惩罚（×24），和声与方言共用同一套转位选择。
8. 分轨响度求和 `0.4 LUFS` 无意义 → 改为算术平均 + 极差，并注明不等于总线响度。

### 已知边界

- Groove 模板是「一拍网格上的位置表」，不包含人性化时值/力度随机；需要真人感请回 DAW。
- RPP 只写 tempo/拍号/marker/分轨轨道，不含插件、路由、自动化曲线。
- 混音目标是通用起步值（不是母带），必须按素材实测调整。
- 分轨平衡只看单轨之间关系，不能推出总线或母带响度。

---

## 12. 第五阶段：人性化、和声节奏与转调、音频渲染

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 人性化 | 按乐器 profile 的时值/力度抖动、乐句力度包络、per-slot swing/shuffle、提前/滞后、ghost notes、9 个模板、确定性种子 | `lib/humanize.js` | 同一 seed 两次结果完全一致；mpc58 在 120 BPM 上最大偏移 11–38 ticks；鼓组 63 个 ghost |
| 和声节奏 | 每段和弦密度（含曲风加成）、方差分析 | `lib/modulation.js` | 8 小节副歌在 `harmonicRhythm: 2` 下变成 16 个和弦 |
| 转调 | 末副歌升半音（累计到结尾）、副歌再次升调、桥段二级属、调式交替 | `lib/modulation.js` + `lib/compose.js` | 第 9 段起整体 +1 半音（C→C#、Am→A#m）；桥段 `C → D7(V7/V) → G` |
| 音频 | 内置合成器（4 类音色 + 鼓组合成 + 低通 + tanh 软限幅）、WAV 写入、每轨 stem WAV + mix.wav、FluidSynth 探测与可选引擎 | `lib/synth.js`、`lib/render.js` | 2:30 的工程渲染出 26 MB `mix.wav`，ffmpeg 实测 **-13.1 LUFS / -0.9 dBTP** |
| 工具 | `mix` 新增 `synth`（探测）与 `render`（渲染 + 实测）；`plan`/`compose` 接受 humanize / finalChorusUp / harmonicRhythm | `index.js` | 全部跑通 |
| 界面 | 蓝图页加人性化/升调/和弦密度三控件；交付页加「渲染 WAV」并显示实测响度 | `client.js` | 面板冒烟 8 项通过 |
| 测试 | 新增 `tests/audio.test.mjs`（9 个），共 **49** 个 | `tests/` | 49/49 |

### 调试记录

1. 旋律/和弦/贝斯三轨静音：包络在第一个采样点值为 0，循环里 `if (env <= 0) break` 直接退出 → 去掉该 break。
2. 和弦轨整轨静音：和弦事件用的是 `startTick` 而不是 `tick` → 渲染前把和弦展开成可播放音符。
3. 和弦会在 humanize 时散架：按 tick 分组，同一和弦共用一个偏移。
4. 三声部转身后出现 7 处声部交叉 → 给 `voiceLead` 加交叉惩罚（×30），交叉归零。
5. 平行五八度 10 处 → 增加八度搜索（48/60 两个基线）+ 音域惩罚，降到 7 处，并把该条从 warning 降为 info（三声部流行写法里外层平行很常见）。
6. 混音只有 -25.5 LUFS → 母带加 tanh 驱动（1.8）再归一化，到 -13 LUFS 附近。
7. 转调测试误判：用带 `finalChorusUp` 的 plan 当基准，两边都被升调 → 基准改用不带该参数的 plan。

### 已知边界

- 内置合成器是**草图音色**：用于核对编曲/和声/旋律，不是混音成品；要像样音色请装 FluidSynth + .sf2（面板会显示是否就绪）。
- 人性化只做时值与力度，不含 articulation、连奏、呼吸与真实演奏技法。
- 转调是段落级整体平移，不做枢轴和弦（pivot chord）级别的平滑过渡。
- 渲染是离线一次性写出，长曲目（>5 分钟）会占用较多内存。

---

## 13. 第六阶段：混音辅助、结构编辑、提示词闭环、开源整合

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 混音辅助 | 相对基准轨的增益建议、立体声相关性、低频相位冲突、两遍 loudnorm | `lib/mixassist.js` | lift-me：drums 0 / bass -0.2 / chords +2.4 / melody +1.7 dB；两遍 loudnorm 把 -13.22 调到 **-13.9 LUFS**（目标 -14） |
| 结构编辑 | 整表替换、move/resize/remove/insert，重算后立即重作曲 | `structure` 动作 | 桥段 8→4 小节、末副歌 8→12 小节，64 小节不变，重作曲 128 和弦 / 128 旋律音 |
| 提示词闭环 | 声纹/歌词体检/take 响度/描述预算 → keep/drop/add，可应用 | `lib/feedback.js` | neon-mile：建议删掉猜测的 `female alto, breathy…`、加入实测声线；无实测时提示先跑 qc/voice/audio |
| 开源整合 | 探测 10 个工具 + 能力矩阵 | `lib/integrations.js` | 本机：ffmpeg / ffprobe 就绪；fluidsynth、sox、lilypond、demucs、basic-pitch、rubberband、timidity 未装（矩阵给出替代方案） |
| 测试 | 新增 `tests/integration.test.mjs`（7 个），共 **56** 个 | `tests/` | 56/56 |

### 调研结论（可整合的开源项目）

| 方向 | 项目 | 能补什么 | 现状 |
| --- | --- | --- | --- |
| 音乐理论 | [tonal.js](https://relatedrepos.com/gh/tonaljs/tonal) | 与自研 theory.js 交叉校验音阶/和弦拼写 | 未接入（需要 npm 依赖，插件刻意零依赖） |
| 记谱 | [VexFlow](https://relatedrepos.com/gh/0xfe/vexflow)、[abcjs](https://relatedrepos.com/gh/paulrosen/abcjs)、[OpenSheetMusicDisplay](https://relatedrepos.com/gh/opensheetmusicdisplay/opensheetmusicdisplay) | 浏览器内五线谱渲染 | 未接入（客户端渲染，体积大） |
| 记谱（CLI） | LilyPond + `midi2ly` | MIDI → 排版级谱与歌词 PDF | 探测已就绪，装上即可接 |
| 分轨 | Demucs（[libretta](https://pypi.org/project/libretta/) 封装了 Demucs + Basic Pitch + librosa） | 成品音频拆回人声/鼓/贝斯 | 探测已就绪 |
| 转写 | Basic Pitch（Apache-2.0） | 哼唱/参考音频 → MIDI | 探测已就绪 |
| 合成 | FluidSynth（LGPL-2.1）+ .sf2 | 把 composition.mid 渲染成真实音色 | 探测已就绪 |
| 母带 | ffmpeg `loudnorm` 两遍（[参考实现](https://github.com/indiscipline/ffmpeg-loudnorm-helper)） | 线性整体增益而非动态压缩 | **已接入** |

已接线的开放链路：ffmpeg（实测 + 两遍 loudnorm + 相位/响度分析）与内置合成器。其余项目在 `integrations` 里给出「装上能解锁什么」，不自动安装。

### 调试记录

1. 增益建议第一版把每轨往总线目标推，算出 +7~+9 dB → 会直接削波；改成**相对基准轨**（drums）的平衡修正。
2. `gains` 主题没传 dir 时读不到目录 → 默认用项目的 `stems/`。
3. 结构操作渲染成「# 作曲 没有结果」→ 结果里 `composition` 字段被通用的 composition 渲染分支抢走，改名为 `recomposed`。
4. 提示词反馈对已经替换过的描述仍建议删除 → 先判断该描述是否真的还在风格框里。
5. 没有实测数据时反馈是空的、看起来像 bug → 增加 `feedback/no-data`，直接说清该先跑哪几步。

### 已知边界

- 增益建议只按响度相对关系，不含频段重叠与掩蔽；相位是 8 kHz 下采样后的相关性，只做风险提示。
- 两遍 loudnorm 用 linear 模式：不压缩动态，若源真峰超上限，需要用限峰器而不是 loudnorm。
- 结构编辑按段落类型重新匹配歌词，类型顺序变了要人工核对映射。
- 开源工具只探测不安装；矩阵里的「替代方案」是当前能力，不是承诺。

---

## 14. 第七阶段（ROADMAP Wave 1）：评估与搜索、编曲起伏

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 评估 | 六轴评分（和声/声部/旋律/律动/编曲/歌词贴合），0–100 + 等级 + findings + A/B 对比 | `lib/critic.js` | 同一工程：修 bug 前 65.2（C）→ 修后 **88.8（A）** |
| 搜索 | 8–24 候选（变体种子 × humanize 模板），排序取最优 | `lib/search.js` | 8 候选 **39–64 ms**，分差 3.8 |
| 起伏 | 段落边界 fill（滚奏/嗵鼓/镲片）、下行沉降、按能量给密度系数抽层、和弦抽层保留首尾 | `lib/arrange.js` | 编曲轴 84.8 → **97.3**，总分红 +2.3；每边界 1 个 fill 且不越界 |
| 工具/面板 | `critic` 动作；`compose` 支持 `search`/`arrange`/`variantSeed`；作曲页加候选对比表 | `index.js`、`client.js` | 面板冒烟 8/8 |
| 测试 | `tests/critic.test.mjs`（10 个），共 **66** 个 | `tests/` | 66/66 |

### 调试记录

1. 转调被判成离调：和声轴拿全曲主音去比对 C# 副歌 → 改成按**每段自己的主音**（`tonicPc + section.shift`）判断，chromatic 0.25 → 0。
2. 律动轴把正确的 backbeat 判为错：只认强拍 → 改成「任何拍点都算 on-beat，重音额外加权」，pop 从 56 → 89。
3. 起伏轴对 fill 无感：fill 既不算密度也不算律动 → 增加 transition 项（覆盖边界数 ×10），并让密度把 fill 排除。
4. 抽层把结尾和弦抽掉了 → 和弦抽层改成「保留首尾、从中间抽」，终止式不再被破坏。
5. 稀疏和声节奏下结尾落不到主和弦（4 小节 outro 只有 2 个和弦，取的是进行前两个）→ `chordsForSection` 增加 `finalDegree`，最后一拍强制落回 I。
6. arrange 的 finding 缺 `message`，在 compose 警告里显示 `undefined` → 补齐 message。
7. 密度预算用「音符跨度」算小节数，测试里构造的超长音符让预算失效 → 改用段落声明的小节数。

### 已知边界

- 评分是**候选排序用的启发式**：分数高只说明"在这套规则下更规整"，不说明更好听。它不评音色、不评歌词文学性、不评编曲创意。
- 权重（和声 .25 / 声部 .2 / 旋律 .2 / 律动 .15 / 编曲 .15 / 歌词 .05）是手调的，按曲风有微调；没有经过听测校准。
- fill 是规则生成的（3 种形态），不学习具体鼓手的打法；三声部平行五八度仍是结构性问题（7 处/128 和弦），要彻底解决需要四声部与转位搜索空间。
- 搜索只变 seed 与 feel 模板，不变和声进行与结构。

---

## 15. 第八阶段（ROADMAP Wave 2）：和声色彩与音频拟真

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 排列 | close / drop-2 / open / quartal；每种都做旋转 + 八度搜索，按移动量与平行惩罚取最优 | `lib/voicing.js` | drop-2 把平行五八度 8 → 0，声部轴 68 → 100，总分 85.5 → 91.9 |
| 张力音 | add9 / add11 / add13，按和弦真实根音放置（不是最低音），与旋律 <3 半音就放弃 | `lib/voicing.js` | Dm7 drop-2 + 张力 = 45,50,53,60,64,67；被拒的音会说明相距几半音 |
| 重配 | 三全音替代 / 二级属 / 调式交替 / 持续低音；每个改写都过合法性校验，非法就不应用并说明原因 | `lib/reharm.js` | 桥段 F → Fm、G → E7；每个保留的和弦都能给出「调内/五度解决/半音解决」的理由 |
| 拟真 | 状态变量滤波器、Schroeder 混响、乒乓延迟、合唱、总线压缩、前瞻限幅、tanh 饱和、crest factor | `lib/dsp.js` | 渲染链路：crest 18.6 → 13.9 dB，RMS −19.1 → −16.7，峰值 −1 dBFS，无削波 |
| 面板 | 作曲页加排列下拉 + 张力音/桥段重配开关 | `client.js` | 面板冒烟 8/8 |
| 测试 | `tests/colour.test.mjs`（8 个），共 **74** 个 | `tests/` | 74/74 |

### 调试记录

1. drop-2/open 一上来平行五八度 52 处：只做八度平移，没做转位搜索 → 加旋转候选 + 平行惩罚，降到 0。
2. `closeVoicing` 直接用 baseMidi 当根音，baseMidi 与 rootPc 不同时就弹错音 → 加 `rootMidiFor` 把基线对齐到正确音级。
3. 张力音按「最低音」算根音，drop-2 的最低音是五音，导致算出一堆错的张力音 → 改为按 `rootPc` 找真实根音。
4. 张力音让声部间距告警 27 处：规则是 ≤12 半音，太严 → 放宽到 ≤16（十度），张力音不再被误判。
5. 限幅器先把整个混音清零（LUFS −70）：单调队列里存的是索引但读的是还没写入的 `required` → 改成队列存 `{frame, value}`。
6. 压缩器压不住峰值（crest 反而升高）：RMS 检测 + 慢启动抓不到瞬态 → 改用「压缩 + tanh 饱和 + 峰值归一化」链路，crest 稳定在 13–15。
7. compose 的 voicing/tensions/reharm 参数在 HTTP 与搜索路径没透传 → 两处都补上。
8. 张力音被拒的警告刷屏 70 条 → 每条段聚合为一条，带放弃数量与最近距离。

### 已知边界

- 排列风格是「固定音型 + 旋转搜索」，不是真正的对位写作；drop-2 得到 4 声部后平行会更少，但内声部仍可能撞。
- 张力音只按与旋律的距离过滤，不检查与其它声部的半音冲突。
- 重配算子的合法性只校验「根音关系」（调内 / 五度 / 半音解决），不校验功能与声部进行的整体合理性。
- 拟真是草图级：滤波与混响是单声道近似与短混响，没有真实乐器采样；crest 13–15 dB 属于「温和母带」，不是商业电平。
- 内置合成器仍然是证明性质，不是音色库；要好音色请接 FluidSynth + .sf2。

---

## 16. 第九阶段（ROADMAP Wave 3）：学律动、记谱、韵律

| 领域 | 新增 | 文件 | 实测 |
| --- | --- | --- | --- |
| 学律动 | ffmpeg 解码 → 谱通量 onset（回退到 attack start）→ 三频段分类 → 自相关估 BPM → 八分网格拟合 swing | `lib/onsets.js` | 五种 swing（0.5/0.55/0.58/0.62/0.667）回收误差全部 ≤0.006；BPM 120.2（真值 120）；噪声被拒 |
| 记谱 | MusicXML 4.0 partwise（旋律 + `<harmony>` + 歌词按音节）+ ABC leadsheet，导出包自动附带 | `lib/musicxml.js` | 64 小节 / 128 和弦 / 289 音符 / 44 KB；ABC 头校验通过 |
| 韵律 | 重音↔长音/高音、虚词占强拍、高音闭元音、中文十三辙 | `lib/prosody.js` | 功能词堆在强拍 30 分 vs 正常歌词 60 分；an/ian/uan 同归言前 |
| 工具 | `rhythm topic: learn`、`notation`、`prosody`；export 附带 `score.musicxml` / `score.abc` | `index.js` | 全部跑通 |
| 测试 | `tests/wave3.test.mjs`（8 个），共 **82** 个 | `tests/` | 82/82 |

### 调试记录

1. swing 公式量纲错：16 分槽位偏移直接当拍用 → 改成「相对最近八分的位置差（以拍为单位）」，0.667 的三连音才测得准。
2. 直拍被读成 0.56：kick+hat 同时击打时 flux 峰值比单独 hat 更晚，均值被拉偏 → swing 只取非 kick 的起音（hat 承载律动线）。
3. onset 峰值滞后：改为回退到 attack start（flux 升到峰值 30% 的位置）。
4. 网格相位没对齐：槽位偏移出现 -0.3/+0.3 交替 → 用中位偏移做相位校正后重算。
5. `K:C major` 不是合法 ABC → 去掉 major 后缀、小调加 m。
6. 文件写到了错误的目录（少一层 `default-workspace`），改完没生效 → 发现后同步到真实路径再 reload。

### 已知边界

- 学律动只学「时值落点 + swing」，不学音色/力度/演奏法；对已人性化的素材，每槽位偏移会被抖动掩盖，只有 BPM 与 swing 仍稳定。
- 拉丁/复合拍 loop 的 16 分网格假设可能对不上（当前按 4/4 十六分网格）。
- MusicXML 是 leadsheet 级：不写连音、装饰、多声部与排版；歌词与音符数不一致时按缺省降级并告警。
- 中文韵脚必须输入拼音；汉字本身不构成韵脚（明确拒绝，不猜）。

---

## 17. 第十阶段（Wave 4-H）：二声部对位

| 项 | 内容 | 实测 |
| --- | --- | --- |
| 写作 | `lib/counterpoint.js`：五类写作（1:1 / 2:1 / 4:1 / 切分 / 混合），逐音在音阶内搜索，代价含平行五八度(40)、强拍不协和(14)、跳进(3/半音)、方向与随机微扰 | 四种 species 全部 0 平行、0 交叉、强拍协和率 100% |
| 检查 | `checkCounterpoint` 按 tick 对齐（不是按索引），区分强拍/弱拍协和率 | 手工构造的平行五度、交叉样例都能被抓到 |
| 转位 | `invertible` 以「转位后是否出现平行五八度」为判据（交叉属于音域问题，不算非法） | 四种 species 转位后 legal=true |
| 模仿 | `imitate(subject, {delayTicks, semitones})` | 位移与移调正确 |
| 集成 | `compose({counterpoint})` 在副歌/桥段写第 6 轨；MIDI 从 5 轨变 6 轨；渲染按 melody 音色出声；critic 加 `counterpoint` 轴（权重 0，只报告不参与总分） | 真实工程：4 段有对位线，16/16/8/24 音，轴分 87（协和 0.99、平行 1） |
| 测试 | `tests/counterpoint.test.mjs`（6 个），共 **88** 个 | 88/88 |

### 调试记录

1. 一声部检查按索引比对音符 → 2:1 时对位 16 音 vs 主旋律 8 音全错位 → 改成按 tick 找「正在响的音」。
2. 混入 humanize 后出现平行与不协和：两个声部各自随机偏移，音程被破坏 → 让 counter 复用 melody 的种子（同一口气），音程保持。
3. `counterpointOption` 为 undefined 时崩（读 `undefined.species`）→ 先规范化 `true`/对象/空。
4. critic 一律按「对位在上方」检查 → mode 为 below 时全判成交叉 → 按两轨平均音高推断上下。
5. `parseKey` 在 harmony.js 不在 theory.js → 导入修正。

### 已知边界

- 只有二声部；对位是贪心+局部代价，不做全局最优搜索。
- 协和规则用 12 音级近似，不含声部倾向的调性语境（如导音在低音要解决）。
- 只给副歌与桥段写对位线（全曲都加会过载）。
- Wave 4 的 I（FluidSynth 真实音源）与 J（自动混音迭代）还没开工，见 ROADMAP §6。

---

## 18. 第十一阶段（Wave 4-I / 4-J）：真实音源与自动混音

| 项 | 内容 | 实测 |
| --- | --- | --- |
| GM 映射 | `lib/gm.js`：六条轨的 program（pad 89 / bass 33 / flute 73 / cello 42 / drums ch10），支持项目覆盖；`renderEngineReport` 生成可审计的引擎说明 | counter 轨自动带上大提琴 |
| 真实音源 | `renderFluidSynthAudio`：逐轨 MIDI → fluidsynth → 解码 → 母线链混音；缺 fluidsynth/sf2 时**明确回退**并写清原因 | 本机未装 → 回退内置，返回 fallback 原因 + GM 计划 |
| 引擎报告 | 导出包多一份 `render-engine.txt`（引擎、SoundFont、采样率、每轨 program） | 已接入 export |
| 自动混音 | `lib/automix.js`：测响度与三段能量 → 相对增益 + 三段 EQ → 重渲 → 再测，2–5 轮；输出轮次表 + `automix.json` | 实测 3.9 dB → 1.7 → **1.4 dB，3 轮收敛** |
| 约束 | gain ≤ ±12 dB、EQ ≤ ±4 dB、峰值 ≤ -1 dBTP | 全部生效 |
| 工具 | `mix` 新增 `automix` 主题与 `render` 的 `engine: 'fluidsynth'` | 实测通过 |
| 测试 | `tests/wave4.test.mjs`（6 个），共 **94** 个 | 94/94 |

### 调试记录

1. 自动混音第一版拿**绝对目标**（drums -13 等）算误差，永远收敛不了：每轨增益改变不了已归一化的总输出 → 改成**相对基准轨的平衡误差**。
2. 首轮就把 EQ 推到 ±4 上限：修正系数 0.5 太大 → 降到 0.3 并每轮只修剩余误差。
3. 工具里 automix 显示「失败」：op 把结果塞进 `automix: {...}`，渲染分支却检查 `report.ok` → 载荷补 `ok: true`。
4. `index.js` 的 patch 锚点因格式差异没匹配（render 调用那行）→ 改成按行定位替换。

### 已知边界

- FluidSynth 链路本机**无法端到端验证**（未安装 + 无 .sf2）：代码路径、回退与报告都测了，真实音色质量未听测。
- 自动混音是「平衡收敛」不是「好听」：EQ 只有三段，目标是计划里的相对关系，不是审美判断。
- 3 轮在 21 秒素材上约 13 秒（含 3 次渲染 + 12 次测量）；2:30 的曲子请把 rounds 降到 2。

---

## 19. 第十二阶段（Wave 6-0）：粤语（用户指定优先）

| 项 | 内容 | 实测 |
| --- | --- | --- |
| 九声表 | `lib/cantonese.js` 的 `TONES`：1 阴平 55 / 2 阴上 35 / 3 阴去 33 / 4 阳平 21 / 5 阳上 13 / 6 阳去 22，7/8/9 入声短促 | 9 个调全覆盖，contour 与 checked 正确 |
| Jyutping 解析 | 声母 + 韵母 + 调号；入声韵尾 -p/-t/-k 自动识别（`jat6` → 第 9 声） | `sam1 / hoeng1 / gong2 / jat6 / baat3 / luk6` 全部解析正确 |
| 粤语韵脚 | 按韵母严格分组：同韵母=完美韵；同韵腹不同韵尾=近韵并标注；跨韵腹=不押 | `saam/saam` 完美；`saan/saang` 近韵；`sam/saan` 不押 |
| 倒字检测 | 平调移动 ≤2 半音、升调不下行、降调不上行、入声 ≤ 八分音符 | 构造样例 40 分（3 处违规）；真实工程 83 分（1 处） |
| 修正器 | `fitMelodyToTones`：只动违规音，且只动到「满足轮廓的音阶音」 | 构造样例 40 → 100；真实工程 83 → 100（69 → 71） |
| 工具 | 新增 `cantonese` 动作（parse / rhyme / check / fit） | 四个 topic 实测通过 |
| 测试 | `tests/cantonese.test.mjs`（7 个），共 **101** 个 | 101/101 |

### 调试记录

1. 入声判定：Jyutping 里入声写作 1/3/6，但语义上是 7/8/9 → 按韵尾 -p/-t/-k 与调号联合判定。
2. 韵脚「近韵」要区分韵腹：直接比韵母会把 `sam` 与 `saan` 判成押韵 → 先剥韵尾再比。
3. 修正器第一版出现 `69 → 69` 的空改动：pool 归一到最近音时又选回原音 → 改成「先按轮廓过滤候选，再取离原音最近的」。
4. `rhyme` 主题被 parse 的渲染分支抢走 → 渲染分支按 `rhymed` 优先判断。

### 已知边界

- Jyutping 调值是约定值（55/35/33/21/13/22），实际音高因人而异；不做变调（pinjam）、不做懒音。
- 韵辙按韵母严格分组，不做「听起来像」的宽韵；`-n`/`-ng`、入声/非入声只算近韵。
- 倒字规则是二值阈值（≤2 半音、≥−1、≤+1），没有做完整的调值曲线匹配。
- 修正器只在音阶池内找音，可能改变原旋律的动机走向；它给的是"能唱"，不是"更好听"。

---

## 20. 第十三阶段（Wave 6-A）：音色层

| 项 | 内容 | 实测 |
| --- | --- | --- |
| patch 系统 | `lib/patches.js`：15 个内置音色（pad×3 / pluck×3 / lead×3 / bass×3 / kit×2 / air×1），字段含波形、失谐、ADSR、滤波与 Q、噪声层、reverb/delay 发送、pan；JSON 导出导入可 round-trip | 15 个全部通过 validatePatch；export→import 逐字段一致 |
| 渲染按 patch | `synth.js` 的 `renderStem` 接受 `patch`，滤波截止/Q/发送/噪声都来自 patch；VOICES 降级为兜底 | pad-warm 质心 1757 Hz vs pluck-guzheng 5074 Hz |
| 音色指纹 | `lib/timbre.js`：谱质心、带宽、attack time、HNR、高频比；`compareFingerprints` 给加权距离 | 同 patch 自比 0.000；pad vs pluck 0.689；flute vs dizi 0.547 |
| 方言绑定 | 10 个方言各带 `patches`（chords/melody/bass/counter/drums），compose 写进 `composition.patches`，render 按 stem 取 patch | 中国五声 → dizi + guzheng；和风 → shakuhachi + koto |
| 工具 | 新增 `patches` 动作（list / get / export / fingerprint） | 四个 topic 实测通过 |
| 测试 | `tests/wave6.test.mjs`（6 个），共 **107** 个 | 107/107 |

### 调试记录

1. 指纹全部相同：`renderStem` 没读 `patch`，还是用 VOICES → 改成 patch 优先。
2. splice 把 `if (kind === 'bass')` 的右括号切掉，留下孤儿行导致 `Illegal return statement` → 手工删孤儿行并去掉多余的 onePole 预滤波。
3. 鼓组的指纹算出 NaN（sustain=0 的包络让帧能量接近 0）→ 在 fingerprint 里做 `Number.isFinite` 兜底。
4. `listDialects()` 是白名单投影，新加的 `patches` 字段没被带出来 → 补进投影。
5. 指纹工具输出重复两行 → 渲染分支里删掉重复字段。

### 已知边界

- patch 是「参数化合成」，不是采样：guzheng / dizi / shakuhachi 都是近似，不是真乐器。
- 指纹只是 5 个统计量，不构成听感结论；它用来证明"换了音色"，不用来证明"更好听"。
- 噪声层是按信号包络门控的宽带噪声，气声感有限。
- 跨 family 距离阈值 0.2 是经验值（实测 pad/pluck 0.69、flute/dizi 0.55、pad/pad-glass 0.35）。

---

## 21. 第十四阶段（Wave 6-B）：音阶扩展、节奏绑定、演奏法

| 项 | 内容 | 实测 |
| --- | --- | --- |
| D1 音阶 | theory.js 新增 8 个音阶：Bhairav / Kafi / Rast / Bayati / Saba / Slendro / Pelog / Kora；微分音音阶带 `approximation` 字段 | 8/8 存在且从主音开始；三个 maqam 明确标注四分音近似 |
| D1 方言 | `lib/dialects-extra.js`：8 个新方言从已有方言模板克隆（复用和弦池/节奏/bass），覆盖 scale/meter/groove/patches/instruments/promptTags/approximation | 注册表 10 → **18**，新增 indian / indonesian / african 三族 |
| D2 节奏 | 方言自带 `meter` 与 `groove`；plan.js 在调用方未指定时使用方言的 meter | Bhairav → 7/8、Kora → 12/8；显式传 meter 时以调用方为准 |
| T3 演奏法 | `lib/articulation.js`：grace / slide / tremolo / strum / bend 五种技法，把方言 ornament（含 meend）映射成技法；compose 的 `articulation: true` 应用并上报 | Kora 工程：10 段全部应用，melody 256 → 384 音 |
| 测试 | `tests/wave6b.test.mjs`（7 个），共 **114** 个 | 114/114 |

### 调试记录

1. 新方言直接写进大数组失败（结构是对象且有 chords 字段）→ 改成「克隆模板方言 + 覆盖字段」，避免编造和弦池。
2. 方言的 meter 没被使用：plan.js 只读 `input.meter` → 加方言兜底，显式传参仍优先。
3. `listDialects()` 白名单投影又不带新字段（approximation）→ 补进投影（第二次踩同一个坑）。
4. 测试里用 listDialects 当模板源，投影没有 chords → 改用显式模板对象。

### 已知边界

- 8 个新方言是「借用已有和弦池 + 自己的音阶/节奏/音色」，不是独立的功能和声体系。
- 微分音（shruti / 中立音）只能用 12-TET 近似；`approximation` 字段就是承认这一点。
- 演奏法只改变 MIDI 音符（加倚音、切分、重复、标记 bend），不生成 pitch-bend 事件，也不改合成器包络。
- 爪哇的 pathet、印度的 vadi/samvadi 展开没有建模。

---

## 22. 第十五阶段（Wave 6-C）：和声语法、多语言歌词、文化检查、SoundFont 建议

| 项 | 内容 | 实测 |
| --- | --- | --- |
| D3 语法 | `lib/grammar.js`：18 个方言的 vadi / samvadi / avoid / landing；`checkGrammar` 查四项（主音占比、次音占比、避免音、乐句落点）；`grammarWeight` 供生成加权 | Bhairav 构造反例得 3 类违规；生成的五声旋律违规 ≤2 |
| D4 歌词 | `lib/langs.js`：日语 mora（拗音合并、促音/长音各 1）、西语音节与重音、韩语音节块 | きょう=2、がっこう=4；canción=2、corazón=3；사랑해=3 |
| D5 文化 | `lib/culture.js`：识别 exotic 标签、东亚只用长笛、maqam 配电子舞曲、西非只有打击、印尼缺金属音色；输出借用程度与免责文本 | 刻板组合 75 分（medium），具体乐器组合更高 |
| T4 SoundFont | `lib/soundfont.js`：per-dialect GM program 建议（如 maqam → Bassoon 71、Koto 107）+ 本机探测结论 | 5 轨建议表 + 就绪/回退两种文案 |
| 工具 | 新增 `dialect` 动作（grammar / culture / soundfont）；prosody 支持 `language` | 三个 topic 实测通过 |
| 测试 | `tests/wave6c.test.mjs`（7 个），共 **121** 个 | 121/121 |

### 调试记录

1. 生成旋律本来就有 vadi/samvadi 分布（因为音阶内均匀采样）→ checkGrammar 的阈值取 10%/5%，让"有语法意识"和"随便走音阶"能区分开。
2. 西语重音的「倒数第几个」用元音计数近似，未做 sinalefa（连读）→ 在输出里写明。
3. 文化检查需要 instruments 与 promptTags：从方言注册表取默认值，允许调用方覆盖。

### 已知边界

- grammar 只约束「出现频率与落点」，不约束具体的 raga 展开（aalap、vakra 走向）。
- 日语 mora 不做音便与外来语长音规则；西语不做 sinalefa；韩语不做连音化。
- 文化检查是**提示**不是判决：它只指出"容易变成刻板印象"的组合，不判断创作者意图。
- SoundFont 建议表是"装上之后该用哪个乐器"，本机没装时只输出建议。
---

## 23. 第十六阶段：人设 → 音色（含人设 ↔ 声纹）

| 项 | 内容 | 实测 |
| --- | --- | --- |
| persona.js | 8 个人设 × 5 维特质向量（warmth/brightness/grit/space/intimacy）；`patchesForTraits` 按特质对 15 个 patch 逐轨打分；`resolvePersona` 关键词匹配；`comparePersonas` 特质距离；`applyPersona` 写回 patches + 音域偏移 | 8/8 通过 validatePersonas；对比距离 2.35、3 条轨换音色 |
| 特质 → 音色 | 亮度 = log2(截止/200)/6；空间 = reverb 发送；粗粝 = 波形粗度 × (0.4+亮度×0.6)；暖 = 1−亮度；亲密 = 1−起音×3 | 明亮人设 → pad-glass，暖暗人设 → pad-dark；同一人设不同轨也不同 |
| 写作集成 | `compose({persona})`（id 或描述）→ `composition.persona` 与 `composition.patches` | 电影英雄 → pad-dark 系；霓虹仿生 → pad-glass 系 |
| 提示词 | 人设的 promptLine 占据 vocal 位置；**实测声纹仍优先** | 有人设时风格框出现 "late-night radio"，有声纹时人设让位 |
| 人设 ↔ 声纹 | `fitPersonaToVoice`：人设音域偏移按实测音域收紧/折中 | 电影英雄 −3 → 窄音域折中到 −7 并告警；宽音域保持 −3 |
| 测试 | 新增 `persona.test.mjs`（6）+ `persona-voice.test.mjs`（3），共 **130** 个 | 130/130 |

### 调试记录

1. 特质映射塌缩：所有人设选同一 shakuhachi → grit 只看波形，忽略了滤波 → 改为粗度 × 亮度。
2. warmth 公式与亮度重复冲突 → 统一成 `1 − 亮度`。
3. chords 允许 air 族 → 和弦变成独奏笛；限定 chords 只能 pad、counter 只能 pluck。
4. `compose` 的 persona 参数没透传（第三次踩同一个坑：voicing、counterpoint、persona）。
5. persona compare 撞上声纹对比渲染分支（读 `comparison.first.name`）→ 崩溃；加「预渲染 text 优先」的顶层分支。
6. 人设基准带（19 半音）比实测音域宽时无法用单一偏移满足 → 改为居中折中并明确告警，不假装两全。

### 已知边界

- 人设是**特质向量 + 推导规则**，不是艺人复刻；不生成音频、不含真实人声。
- 音域偏移是整体平移，不按音重排；基准带固定 C4–G5。
- 推导只看音色参数（截止/波形/发送/起音），不含演奏法与混音。
- 自建人设必须传 `{ traits }` 对象，且 5 个维度都要给。

---

## 24. 第十七阶段：词 / 曲内容库（三层 + 补充库）

### 曲（composition）

| 库 | 规模 | 字段 | 文件 |
| --- | --- | --- | --- |
| 风格库 | **18** | family、6 维特质（energy/density/brightness/warmth/space/swing）、BPM 带、patches、articulation、groove、和声倾向、编配（层数/加花率/动态曲线）、promptTags、avoid | `lib/library/styles.js` |
| 年代库 | **8**（1950s–2020s） | 录音特征（tape/hiss/brickwall/gatedReverb/dry/saturation/mono）、乐器、鼓组、编配惯例、速度带、歌词主题 | `lib/library/eras.js` |
| 流派库 | 12（现有 presets） | bpm/key/moods/vocal/instruments/mix/structure/syllables/words | `lib/presets.js` |

**年代 × 风格兼容矩阵**：只判技术矛盾（1950s 单声道 vs 宽立体声、磁带时代 vs 响度墙、现代数字 vs 磁带噪声），不判审美。

### 词（lyrics）

| 库 | 规模 | 字段 | 文件 |
| --- | --- | --- | --- |
| 词风格库 | **10** | 人称、行长区间（字）、韵密度、意象密度、语域、惯用结构、do/avoid、意象库权重 | `lib/library/lyric.js` |
| 词流派库 | **8** | 主题、人称、结构 | 同上 |
| 词年代库 | **6**（港乐 80s / 校园 90s / 网络 00s / 电子抒情 10s / 短视频 20s / 口语诗） | 行长、韵密度、语域、主题、备注 | 同上 |
| 叙事结构库 | **6** | verse-chorus / AABA / 故事弧 / 列举体 / 呼应体 / 通谱体 | 同上 |
| 韵式库 | **5** | AABB / ABAB / ABBA / AAAA / free | 同上 |
| 意象库 | **5 库**（都市/自然/器物/身体/时间，每库 10 项） | 供词风格按权重取用 | 同上 |
| 陈词滥调库 | **36 词** | AI 文本高频空洞词，附密度评级 | 同上 |

### 编排器（`lib/library/index.js`）

- `libraryOverview()` 库总量
- `applyCompositionStyle(composition, style)` → patches + articulation + groove + BPM 带校验
- `lyricProfile(style, era)` → 行长/韵式/意象/do-avoid，含风格×年代行长不重叠告警
- `checkConsistency({style, era, persona, dialect, text})` → 年代冲突、陈词滥调、未知 id
- `clicheCheck(text)` → 命中词 + 密度评级
- `imageryFor(style)` → 按权重排序的意象库
- `validateLibrary()` → 交叉引用校验（不允许指向不存在的 patch/意象库）

### 接入

- `compose({ style })` → `composition.style`，音色优先级 **方言 → 风格 → 人设**（后者覆盖前者）
- 工具新增 `library` 动作：list / validate / style / era / check / cliche / imagery / lyric / apply

### 实测

```
library list      → 曲：风格 18 · 年代 8 · 流派 12；词：风格 10 · 流派 8 · 年代 6 · 结构 6 · 韵式 5 · 意象 5 · 陈词 36
library check style=trap-dark era=1950s → conflicting（1 处 era/style-clash）
library check text=璀璨永恒灵魂深处      → 3 命中，heavy
compose style=jazz-lounge → melody:lead-flute · articulation:grace · 音色来自风格基线
```

### 测试

新增 `tests/library.test.mjs`（13 个），总计 **159** 个。

### 已知边界

- 曲流派仍是原有 12 个（尚未扩到 18）；风格库的 18 个是"制作风格"，与流派是两层。
- 年代是技术近似：1950s 的 mono/磁带是参数化的，不是真实母带。
- 词风格只给"写法约束"，不生成文本；意象库是候选词，不是模板。
- 陈词滥调表是**启发式**，会漏也会误伤，只作提示。

---

## 25. 第十八阶段：四项遗留收口（G1–G4）

### G1 流派库 12 → 18

| 流派 | 别名 | 映射风格 | 年代提示 |
| --- | --- | --- | --- |
| disco-funk | disco/funk/放克/迪斯科 | funk-groove | 1970s / 1980s |
| shoegaze | shoe gaze/瞪鞋/噪响 | shoegaze-wall | 1990s |
| ambient | 氛围/drone/环境音乐 | minimal-ambient | 1970s / 2020s |
| orchestral | 管弦/symphonic/交响 | orchestral-pop | 2000s |
| gospel | 福音/choir/合唱 | gospel-choir | 1960s / 1990s |
| children | kids/儿歌/童谣 | children-song | 2020s |

合计 **18 个流派 / 73 个别名**。

修掉的两个坑：

1. `findGenre` 找不到时静默回退到 `pop`（打错字也变流行）→ 新增 `findGenreStrict` 返回 null
2. **别名遮蔽**：`cinematic` 的别名里有 `orchestral`，新流派 `orchestral` 被旧流派抢走 → 精确 id 优先于别名
3. 加载顺序：18 个流派靠 `genres-extra.js` 副作用挂载，`plan.js` 现在直接引入，避免入口不同导致只有 12 个

### G2 流派接进 library 动作

```
library list              → 流派 18（别名 73）
library genre gospel      → 福音 Gospel · BPM 66–96 · 风格 gospel-choir · 年代 1960s/1990s
library genre-hints disco-funk → 推荐 1970s/1980s · 冲突 0
```

### G3 年代真正驱动渲染

`lib/era-master.js`：五个旋钮全部自包含实现（不依赖 dsp 的其它函数，逐步可测）

| 旋钮 | 实现 |
| --- | --- |
| tape | tanh 软削 + 一阶低通（16000 − tape×7000 Hz） |
| brickwall | tanh 限幅 + 归一到 0.89 |
| gatedReverb | 45 ms 短反馈混响 |
| dry | 高频保留比例 |
| hiss | 按 hiss 电平铺噪声 |
| mono | 左右合并 |

接在 `renderCompositionAudio` 的 `finalizeMix` 之后、写盘之前；返回值新增 `mix.era / mix.eraApplied / mix.eraCrestAfter`。

**实测 A/B（同一 composition，只换年代）**：

| 年代 | crest | 噪声底 | 应用的步骤 |
| --- | --- | --- | --- |
| 1970s | 12.3 dB | −63.1 dB | saturate ×1.74 · tape rolloff 10750 Hz · hiss |
| 2020s | 9.8 dB | −82.6 dB | saturate ×1.07 · tape rolloff 14950 Hz · brickwall soft-limit ×2.8 · hiss |

磁带年代噪声底高 19.5 dB、动态更宽；数字年代被限幅压平。

### G4 词风格接进 prosody

`prosody({ lyricStyle: 'children-rhyme' })` → 返回 `lyricAdvice`：行长区间、韵式、意象建议、平均音节与是否在区间内；越界给可读告警：

> 平均行长 8.9 字，超出「children-rhyme」的 4–8 字区间：要么改行宽，要么换词风格。

对比原文用的是 `countLine` 直接算音节，不依赖 `report.lines` 的字段形状（避免 null 静默）。

### 测试

新增 `tests/genres-eras.test.mjs`（5 个），总计 **172** 个，全绿。

### 已知边界

- 年代的"门限混响"是 45 ms 短反馈近似，不是真的噪声门。
- brickwall 是 tanh 软限幅，不是真正的砖墙限幅器。
- 词风格告警只比"平均行长"，不判断单行是否超长。

---

## 26. 第十九阶段：交互式创作会话（Guided Intake Session）

需求文档：[docs/INTERACTIVE-SESSION.md](./docs/INTERACTIVE-SESSION.md)

### 术语对照

| 用户说法 | 专业术语 |
| --- | --- |
| 一步步追问 | 多轮对话 / 引导式采集（guided intake） |
| 每题只问最关键的 | 主动提问（active elicitation）/ 信息增益 |
| 答案填进参数位 | 槽位填充（slot filling） |
| 哼一段变旋律 | 哼唱检索（Query by Humming）/ 哼唱转 MIDI |
| 给两个版本让他选 | 成对比较（paired comparison）/ ABX |
| 选完更新偏好 | 偏好向量 / Bradley–Terry |
| 敏感词、零散词 | 内容安全筛查 + 关键词抽取 |
| 说不清时给选择题 | 冷启动画像（cold-start profiling） |
| 告诉他为什么问 | 可解释性（explainability） |
| 确认边界 | 边界探测（boundary probing） |

### 实现

`lib/intake.js`

- 状态机：`intake → questioning → listening → boundary → ready`，完整日志
- 9 个槽位（mood/energy/tempo/era/genre/style/persona/dialect/language）带 value / confidence / source
- 12 道问题库，每题带 `why`，按「槽位权重 ×(1−置信度)」选题，上限 6 题，「不确定」合法
- 三入口：`keywords` / `humming` / `coldStart`
- `screen`：命中只回类型与建议，**会话不落原文**
- `sample` / `choose` / `boundary`：成对比较 + 偏好向量更新 + 边界探测
- `finalize`：结构化参数 + 可读复述 + `composeArgs`

### 工具与面板

- `intake` 动作 11 个 topic；会话落盘到 `项目/.music-hub/sessions/<id>.json`，**刷新后能续聊**
- 面板新增第 9 个 tab「会话」：开始 / 重新开始、问题卡片（选项 + 为什么）、A/B 试听卡片、复述 + 「按这个生成」、会话日志
- `sample(render: true)` 会真渲染两段 8 小节片段（A/B 各一个 wav）

### 实测

```
intake start                       → ses-...
intake answer q-mood nostalgic     → mood = nostalgic（置信 0.6）
intake keywords "下雨 地铁 霓虹 前任" → 都市：霓虹、地铁 · 时间：旧照片
intake sample render=true          → A/B 两个 wav 落到 .music-hub/sessions/<id>/
intake choose left                 → 偏好向量移动
intake finalize                    → readback + composeArgs
```

### 测试

新增 `tests/intake.test.mjs`（10 个，覆盖验收 A1–A8），总计 **182** 个；
面板冒烟 **14/14**（含 9 个 tab 与会话面板）。

### 已知边界

- `humming` 吃的是**已提取的音高序列**，不是录音文件；真正读 wav 还差音高追踪（YIN/pYIN）。
- A/B 试听是 8 小节的合成片段，不是人声成品。
- 敏感筛查是关键词/模式匹配，不做语义判断，会漏也会误伤。
- 会话存在进程内 Map + 磁盘 JSON，没有并发控制（同一会话不要两个进程同时写）。

---

## 27. 第二十阶段：模型接入与外部引擎

### 判断：哪些环节需要模型

| 环节 | 需要模型 | 结论 |
| --- | --- | --- |
| 会话追问 / 槽位 / 收口 | ❌ | 规则 + 信息增益 |
| A/B 试听差异判定 | ❌ | 已有可测指标（质心/crest/噪声底） |
| 风格/年代反推 | 🟡 | 主流模型（MERT）是 CC-BY-NC，保持 DSP |
| 哼唱 → 旋律 | ✅ 需要「音高」，但**不需要模型** | YIN 实测 0 半音误差 |
| 真出成品音频 | ✅ 需要生成模型 | 本机 4GB 显存跑不动 → 外部引擎 |

### 本机能力实测

```
GPU: Quadro M1200, 4096 MiB   ← 跑不动 ACE-Step
ComfyUI: 127.0.0.1:8188 不可达
Python: 3.12.10
```

### 实现

**M1 Matchering（`lib/matchering.js`）**：Python sidecar 探测 → `matchMaster(target, reference, out)`；
`mix topic=match` 接进工具；未安装时返回安装指引而不是崩溃。

**M2 Basic Pitch（`engine-bridge.js` 的 `probeBasicPitch`）**：探测 + pip 指引；明确它是**多音转录**，
单音哼唱用内置 YIN。

**M3 外部引擎桥（`lib/engine-bridge.js`）**：`aceStepWorkflow()` 生成 ComfyUI API 格式节点图，
`submitWorkflow()` POST 到 `/prompt` 拿 `prompt_id`；`probeComfy()` 探测系统与显存。
工具新增 `engine` 动作（probe / workflow / submit）。

### 实测

```
engine probe     → ComfyUI 不可达 · Basic Pitch 未安装（给 pip 命令）
engine workflow  → ACEStepPipeline · 24s · seed 7 · 可 POST 的 JSON
engine submit    → ok:false，错误为「ComfyUI 不可达」，附启动提示（不崩）
mix topic=match  → ok:false，错误为「Matchering 未安装」，附 pip 命令
```

### 测试

新增 `tests/matchering.test.mjs`（5）、`tests/engine-bridge.test.mjs`（5），总计 **196** 个。

### 已知边界

- 生成模型**不在插件里跑**：4GB 显存跑不动 ACE-Step；这里只做提交与记录。
- ACE-Step 节点字段名以用户装的 ComfyUI 节点版本为准（`ACEStepPipeline` 是当前常见命名，不是契约）。
- Matchering 是"匹配响度与频谱"，不是"匹配编曲风格"。
- 不接 MusicGen / MERT / Demucs 权重（许可不允许商用）。
