# 面板版面说明（当前实现 = v0.2.0 基线）

> 这份文档记录"面板长什么样、为什么这样、改的时候怎么改不坏"。
> 事故背景：曾用脚本按行区间 splice `client.js`，结束锚点匹配到远处，删掉约 250 行（含 `Panel` 头部）。
> 回滚到 v0.1.0 后重建了下面这些。**任何改动前先读本文档最后一节。**

## 1. 骨架：3 列 × 3 行栅格

```css
.mwb-root {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) 200px;  /* 导航 | 内容 | 侧栏 */
  grid-template-rows: auto minmax(0, 1fr) auto;      /* 走带 | 主体 | 时间轴 */
  gap: var(--mwb-gap);
  padding: 16px 16px 20px;
  max-width: 1440px; margin: 0 auto;
}
```

| 区域 | 类名 | 位置 | 内容 |
|---|---|---|---|
| 走带条 | `.mwb-transport` | `grid-column: 1/-1`，第 1 行 | 工程名/副标题、BPM、KEY、METER、BARS 读数、项目下拉、刷新/新建 |
| 导航 | `.mwb-nav` | 第 2 行，第 1 列 | 9 个分区（蓝图/作曲/歌词·作词/提示词/声纹/母带/交付/会话/版本） |
| 内容 | `.mwb-main` | 第 2 行，第 2 列 | 标题头 + 错误/提示卡 + 当前分区面板 |
| 侧栏 | `.mwb-rail` | 第 2 行，第 3 列，宽 200px | **产物**（置顶）+ 轨道列表 |
| 时间轴 | `.mwb-timeline` | `grid-column: 1/-1`，第 3 行 | 段落段块（Intro/Chorus…小节数） |

### 两种模式

根节点 `className` 二选一：`mwb-root is-simple`（默认）或 `mwb-root`（专业）。

| 模式 | 布局 | 内容 |
|---|---|---|
| 简单（默认） | `is-simple`：两列 `minmax(0,1fr) 240px`、两行；隐藏 `.mwb-nav` 与 `.mwb-timeline` | 主区只有 `.mwb-simple`（一句话输入 + 生成按钮 + 结果卡），右栏仍是产物卡 |
| 专业 | 三列三行（见上表） | 9 个分区的完整工作台 |

切换按钮在 `.mwb-head` 右侧（现在写着「专业模式」/「简单模式」）；
模式存在 `localStorage['music-hub:simple']`（`'1'`/`'0'`），**在 `useState` 初始化函数里读**，
所以首屏渲染即是正确模式（放到 `useEffect` 里读会导致首帧闪成简单模式）。

DOM 顺序（`return div('mwb-root', {}, [...])`，client.js 约 1511 行）：

```
style → transport → nav → main[header, error?, notice?, catalogError?, panels[tab]] → rail → timeline
```

## 2. 令牌：不硬编码颜色

```css
:root{
  --mwb-accent:  var(--dsw-alias-brand-primary,   #e0a44a);
  --mwb-ink:     var(--dsw-alias-label-primary,   #f2efe9);
  --mwb-ink-2:   var(--dsw-alias-label-secondary, #a8a49c);
  --mwb-line:    var(--dsw-alias-border-l1,       #2e2b27);
  --mwb-panel:   var(--dsw-alias-bg-layer-1,      #171614);
  --mwb-panel-2: var(--dsw-alias-bg-layer-2,      #1e1c19);
  --mwb-radius:  10px;
  --mwb-gap:     12px;
}
```

- 全部走 `--dsw-alias-*`（DSH 主题变量），回落值只是深色兜底；换主题会自动跟随。
- 字号：正文 12–13px，读数 14px + `tabular-nums`，标签 12px 大写 + `letter-spacing .08em`。
- 响应式：`@media (max-width: 900px)` 降为单列；`prefers-reduced-motion` 关闭过渡/动画。

## 3. 交互约定（别改坏这几条）

1. **一键生成卡**在「蓝图」分区最上方（`.mwb-card` + `busyHint`）：
   按钮文案 `生成一首歌`，跑起来后按钮文案变成当前阶段（`① 生成蓝图` 等），旁边 `正在：…`。
2. **结论行两态分离**：
   - 失败 → `.mwb-note.is-error`，文案 `<阶段>失败：<原因>（已完成：…）`
   - 成功 → `.mwb-note.is-done`，文案 `三步都跑完了：① → ② → ③…`
   - 结论存 `chainNote` 独立状态，**不能**用 `notice`/`error`，因为它们会被 `run()` 首行的 `setNotice('')`/`setError('')` 清掉。
3. **产物卡置顶在侧栏**：显示工程真实目录 + `mix.wav` 播放器 + 其他文件 + `刷新产物`；
   空态时列最近工程按钮（`.mwb-recent-item`），点一下 `openProject(slug)`。
4. **走带读数取 `shellPlan`**：`current.project.plan` 优先，回退 `current.plan`，再回退 `{}`。
   绝不能直接写 `current.plan.bpm`（工程文件里 plan 挂在 project 下，直接取会白屏）。
5. **工程路径三件套**（产物接口要的是"根目录"）：
   - `projectDirOfCurrent(current, fallback)` → 工程目录
   - `projectRootOf(current, fallback)` → 根目录（剥掉 `/.music-hub/<slug>`）
   - `buildArtifactsUrl/buildAudioUrl(slug, root, file)` → 带 `project=` 查询参数
6. **错误边界** `MwbBoundary` 包住 `Panel`：渲染崩了显示 `面板渲染出错：<消息>` + 堆栈前 900 字，不再白屏。
7. **读数就地编辑**：走带四个读数渲染成 `.mwb-readout.is-clickable` 按钮（无工程时 `disabled`），
   点击进入 `.mwb-readout.is-editing` 输入框；`Enter` 或失焦提交、`Escape` 取消。
   提交走纯函数 `buildPlanOverride(shellPlan, shellSpec, {label, value})` 校验（BPM 40–220 整数、
   KEY 形如 `F# minor`、METER 形如 `4/4`），再以 `plan` op 写回——**标题不变 → slug 不变 → 合并回同一工程**，
   并带回当前 `structure` 以免改动编排。成功后在简单/专业两种模式下都显示 `notice`。
8. **走带只有一行**（`.mwb-transport` 用 `flex-wrap:nowrap` + `overflow-x:auto`）：
   顺序是 `▶ | 工程名+副标题 | BPM KEY METER BARS | 工程 ▾`。
   项目目录 / 项目下拉 / 刷新列表 / 新建蓝图都在 `.mwb-popover`（`id="mwb-project-menu"`）里，
   由右上「工程 ▾ / 工程 ▴」开合（`aria-expanded` 同步），默认不渲染；简单模式没有这个按钮。
9. **步骤条**（`.mwb-steps`，仅专业模式）：方向 → 蓝图 → 作曲 → 渲染，四步状态来自纯函数
   `computeStepDone(current, artifacts)`（渲染完成 = 产物里有 `.wav`）。已完成的显示 `✓` 并变绿，
   当前分区高亮；点击跳到对应分区（方向/蓝图→`plan`，作曲→`compose`，渲染→`master`）。
   没打开工程时除「方向」外都 `disabled`。
10. **节拍器 / 循环**（走带右侧）：
    - 节拍器 `.mwb-toggle` 按当前 BPM 用 WebAudio 振荡器打拍子（`setInterval` 间隔 `60000/bpm`）；
      环境不支持 AudioContext 时降级为提示，不报错。
    - 循环开启后出现两个小节输入（`.mwb-loop-input`），换算用纯函数
      `loopRangeSeconds({from,to}, bpm, meterId)`，公式 `每小节秒数 = (60/bpm) × 分子 × (4/分母)`；
      播放条 `timeupdate` 超过终点会跳回起点，播放条右侧显示「循环 a–b 小节」。
11. **时间轴交互**：每段 `.mwb-seg` 内是「定位按钮 `.mwb-seg-seek` + 删除按钮 `.mwb-seg-del`」。
    定位用纯函数 `sectionStartSeconds(sections, index, bpm, meterId)` 算起点秒数并写进 `<audio>`；
    删除调 `structure` op 写回（至少保留一段，忙碌时禁用）。
12. **播放条 `.mwb-player`**（通栏、产物有 wav 才出现）：隐藏 `<audio>` + 播放/暂停 + `分:秒 / 分:秒` + 文件名。
13. **录音**（声纹分区）：`MediaRecorder` 录 hum/人声（**30 秒上限自动停**）→
    `POST /music-hub/upload?kind=hum&ext=webm`（既有路由：ffmpeg 转 wav、ffprobe 取时长、
    登记 clip 索引，返回 `{ok, wav, rel, seconds}`）→ 客户端读 `payload.wav` 填进「参考人声路径」，
    接着点「分析声纹」。麦克风不可用/权限被拒时给中文提示，不静默失败。

> 修订：我一度给这个接口又写了一条同名路由（配 `lib/upload.js` + `saveUpload`），
> 它注册在前面把既有路由遮蔽了，测试脚本也一并多余 —— 已全部删除。**同一路径只留一条。**

14. **节拍器用真实 WAV，不再用振荡器**：`lib/click.js` 的 `buildClickWav({bpm, meter, bars, accent})`
    生成 16bit/44.1k 单声道 WAV（重音 1568Hz 振幅 0.85、弱拍 1046Hz 0.5、30ms 指数衰减包络），
    `GET /music-hub/click?bpm=&meter=&bars=` 直接返回 `audio/wav`。
    - 节拍器开关 = `<audio loop>` 播 `bars=1`；「试听节拍」按两小节播一次。
    - 这份字节可下载试听（`F:/AI-Music-Hub/exports/click-108-4bars.wav` 是同一函数产物），
      也能被 `tests/click.test.mjs` 断言头/时长/拍点振幅/重音关系——**"听不到"不再是黑盒**。
15. **页面铺满**：`.mwb-root` 去掉 `max-width:1440px`，改 `width:100%; max-width:none`；
   侧栏列宽改 `clamp(200px,15vw,300px)`（≥1800px 时 `clamp(260px,16vw,340px)` 且 gap 14px）；
   简单模式侧栏 `clamp(240px,18vw,340px)`；`.mwb-main` 加 `min-height:0` 让内部滚动正确。
   **不要再写固定 max-width**——那会在宽屏留两条大空白。
16. **节拍器跟随循环**：循环打开时点击音按 `bars = loopTo - loopFrom + 1` 生成，并带 `gap=1`
   （收尾留一拍"换气"）；`buildClickWav` 的 `gapBeats` 参与总时长计算，末尾那段是静音。
17. **哼唱 → 旋律 → 作曲**（声纹分区）：
    - 「开始录音」录到的音频经 `POST /music-hub/upload?kind=hum&ext=webm` 转成 wav，路径填入「参考人声路径」。
    - 「哼唱 → 候选旋律」调 `intake topic=humming path=<wav>`：YIN 自相关取基频 → 量化到音阶 →
      返回 `contour` / `melody[{midi,dur,...}]` / `averageError`，面板显示轮廓、量化音高、误差与原始报告。
    - 「照这个旋律作曲」把量化音高作为 `compose.melodySeed` 传回：`lib/compose.js` 的 `seedMelody()`
      只改写**第一个非器乐段落**的旋律（等时值落拍、越界换八度、非调内音吸附最近音阶音），
      其余段落照常做动机发展；warnings 里会出现 `compose/melody-seed`。
    - 单测：`tests/melody-seed.test.mjs`（4 条）覆盖改写、未传种子时行为不变、越界换八度、种子过短忽略。
18. **哼唱量化要用工程调性**：`intakeHumming` 的 `scale` 只认 `lib/theory.js` 的 `SCALES` 键
    （`major` / `natural-minor` / `dorian` …，**没有 `minor`**，传错会静默回退成 major = 改调）。
    客户端用纯函数 `keyToScaleTonic('F# minor') → {scale:'natural-minor', tonicPc:6}` 从工程 key 推导，
    并把 `tonicPc` 一并传下去；`tests/key-scale.test.mjs` 会校验产物 id 确实在 `SCALES` 里。
19. **哼唱种子的覆盖范围**：`compose.seedSections`
    - `first`（默认）：只改写第一个非器乐段落；
    - `vocal`：**每种歌唱段落各用一次**（Verse 1 / Chorus 1 / Bridge 1 各一条 `compose/melody-seed`），
      同类型的重复段落（Verse 2 / Chorus 2 / Chorus 3）仍走动机发展，从种子里长出来。
    面板上对应「副歌也跟随哼唱」勾选框；`tests/melody-seed.test.mjs` 覆盖两种范围。
20. **节拍器输入防抖**：循环小节是输入框，effect 里用 350ms `setTimeout` 后再建 `Audio`，
    避免每敲一个字符重启一次音频（会听见"咔"）；清理函数会 `clearTimeout` + `pause` + 清 `src`。
21. **模式切换是常驻胶囊，不是头部内联按钮**（`.mwb-mode-fab`）：
    - `position:fixed; right:16px; bottom:16px`，专业模式 `bottom:172px`（避开 时间轴 84px + 播放条 56px + gap）；
    - 结构与语义：`<button aria-pressed aria-label="模式切换：当前X模式，点击切到Y模式">` + 图标（◧/◫）+ 模式名 + ⇄；
    - 状态：hover 抬 1px、active 落回、`:focus-visible` 2px 强调色环、`[aria-pressed="true"]` 边框转强调色、`:disabled`；
    - 令牌：只用 `--mwb-panel-2 / -3 / --mwb-line / --mwb-ink / --mwb-ink-2 / --mwb-accent / --mwb-accent-weak / --mwb-shadow-fab(-active)`；
      **新增令牌必须先在 `:root` 块定义**，不要在组件里写 rgba/hex（design_validate 会报 color.hardcoded）；
    - 快捷键 `M` 切换，输入框/文本域/下拉内不触发；
    - 冒烟断言 7 条：两模式都有、可访问名称、文案、无重复、hover/focus 存在、避让时间轴。
22. **录音要看得见电平**（`.mwb-meter`）：
    - 录音开始时 `startMeter(stream)`：`AudioContext → createMediaStreamSource → AnalyserNode(fftSize 1024)`，
      rAF 里取时域数据算 RMS，`meterLevel(rms) = min(1, rms × 3.4)`（放大系数让小音量也可见，纯函数有单测）；
    - 显示 16 段电平条（绿=正常、最后 3 段转红=接近削波）+「● 录制中 0:0N」（`aria-live="polite"`）；
    - 容器带 `role="meter"` / `aria-valuenow` / `aria-valuetext`，读屏也能读到电平；
    - `stopRecording` 与 `onstop` 都会 `stopMeter()`：cancelAnimationFrame + `ctx.close()`，不留悬空音频上下文；
    - 声纹分区与简单模式两处录音入口共用同一个 `levelMeter()`。
23. **产物可选，播放条写明在放哪一段**：
    - `wavNames` 列出工程里所有 `.wav`；`mixName = selectedFile 在列表里 ? selectedFile : wavNames[0]`；
    - 右栏每行 `.mwb-artifact-pick` 是 `<button aria-pressed>`（● 选中 / ○ 未选），点击 `selectArtifact(name)`：
      设选中、写提示「已选中产物 X」、置 `wantPlayRef`；
    - `mixName` 变化的 effect 会 pause + 归零 + 尝试 `play()`（点击是用户手势，允许自动播放；被拦则提示点 ▶）；
    - 播放条文案 `正在放：<文件名>`，让"放的是哪一份"无需猜。
24. **已录片段是目录，不是下拉框**（`.mwb-clip-lib`，声纹分区与简单模式各一份）：
    - 数据：`GET /music-hub/clips?limit=20&kind=hum`（只要哼唱）；
    - 每行：文件名 + 时长 + 大小 + 日期 + **原生 `<audio controls>` 重播**（`GET /music-hub/clip?path=<rel>`，支持 Range 拖动）
      + 「用这段」（填进参考人声路径，供声纹/哼唱作曲）+ 「删除」；
    - 「删除」走 `DELETE /music-hub/clips?rel=…`：`lib/clips.js` 的 `removeClip` 会同时删 `.wav`、同名 `.webm` 与索引项；
      若删的正是当前选中片段，会一并清空 `voicePath`；删除中有 `clipBusy` 防重复点；
    - 空态写明下一步；`刷新` 重新拉列表；行内含 `:focus-visible` 焦点环；
    - `.mwb-audio{color-scheme:dark}` 让原生播放器控件在深色面板里不再是一块白板。
25. **产物溯源与生产记录**（右栏三张卡，回答"这条是不是我哼唱之后生成的"）：
    - `GET /music-hub/artifacts` 每个文件多返回 `mtime` / `mtimeMs`（以前只有 name+bytes，**没有时间就无法核对**）；
    - 纯函数 `stampOf(ms)`（本地 `YYYY-MM-DD HH:mm`，不用 toLocaleString）、`relativeOf(ms, now)`（刚刚/N 分钟前…）、
      `provenanceOf(artifactMs, humMs)`：产物晚于哼唱 → after（"是照这段哼唱生成的"），
      早于 → before（"是旧文件，需要重新渲染"），缺数据 → unknown / nohum；均有单测（`tests/provenance.test.mjs`）。
    - `recordTrace(project, entry)`：plan / compose / render 三个阶段各写一行到 `project.json.trace`（保留最近 60 条，
      每条含 `at` 与参数摘要：BPM/KEY/段数、种子音数与范围、警告数、时长/采样率/LUFS/引擎）；compose 另有
      `composition.seed = {notes, sections}` 记录用了哪段哼唱当种子。
    - 注意：`trace` 只记录**新代码生效之后**发生的阶段，旧工程的历史为空是正常的。
    - 「微调后重跑」：排列（close/drop2/open/quartal）× 律动（tight/mpc54/triplet/lazy）× 是否用当前哼唱作种子，
      点一次依次跑 `compose` + `mix(render)`，完成后刷新产物并重新读工程，新 mix.wav 的 mtime 就是新时间。
26. **每次生成是独立片段（take），不是覆盖同一份**：
    - 每次 `mix render` 成功后把 `mix.wav` 复制成 `takes/take-NN.wav`，并往 `project.takes` 追加
      `{id, engine, model, seed, audioPath, note, loudness, createdAt}`；`mix.wav` 只保留"最新一次"。
    - `compose` 的 trace 记录 `variantSeed`；客户端每次点生成/重跑都传一个新的 `freshVariantSeed()`（1000–901000），
      所以"按几次就是几段不同的片段"，种子进 trace/take 后可复现同一段。
    - 右栏「生成的片段 · N」逐条列出 take：`take-02 · 时间 · -16.4 LUFS · 种子 4021` + 原生播放器
      （`GET /music-hub/audio?slug=&file=takes/take-02.wav`，支持 Range）。
    - 实测（临时工程，已删）：同工程两次 render 得到 `take-01`/`take-02`，sha1 分别为 `18671cc29173` 与 `7b6cde196c9f` —— 内容确实不同。
27. **片段管理：可删、可设为当前、可 A/B 对比**：
    - 后端 `take` 动作扩到 4 个：`list / add / remove / promote`（`promote` 把 `takes/take-NN.wav` 复制回 `mix.wav`）。
      **注意**：`remove/promote` 调用时不带 `take` 对象，所以列表兜底判断必须先放行它们
      （`explicitAction` 守卫），否则会静默掉回 list —— 这个坑已踩过并写单测。
    - take 编号改成「已有最大编号 + 1」，删掉中间某条后新片不会撞号；删除会连 `takes/*.wav` 文件一起删；
      两种操作都写一条 `stage:'take'` 的 trace。
    - 右栏每条片段：`设为 A / 设为 B / 设为当前 / 删除` + 原生播放器；
      下方 A/B 对比播放器切边时保留 `currentTime` 与播放状态（同一进度听差别）。
    - 实测：promote take-01 后 `mix.wav` 的 sha1 从 `8268…` 变成 `15e9…`（= take-01）；
      remove take-02 后 `takes/` 只剩 take-01.wav，trace 尾部出现 `take promote` / `take remove`。
28. **录音噪声诊断**（回答"是不是麦克风有电流声"，不靠猜）：
    - `lib/audio-diag.js`：`diagnosePcm(samples, rate)` 是纯函数——峰值/RMS/直流偏置/削波样本数/
      50·100·150·200·250Hz 的 Goertzel 幅度/4–10kHz 嘶声/10% 分位帧 RMS 当底噪，输出 `findings[{id, level, text}]`；
    - `diagnoseFile(path)` 用 `decodePcm`（ffmpeg → f32le）读任意音频；
    - `GET /music-hub/audio-diag?rel=uploads/xxx.wav`（只允许 uploads 下、拒绝 `..`）；
    - 片段库每行「诊断」按钮 → 显示 `峰值/RMS/底噪/工频/嘶声/削波` + 结论行（is-error 红 / is-warn 琥珀 / is-ok 绿）；
    - 判定阈值：削波比 > 0.1% → clip；工频 > -55 dB → hum；嘶声 > -75 dB → hiss；RMS < -40 dB → quiet；|DC| > 0.01 → dc；
    - 单测 `tests/audio-diag.test.mjs` 用合成信号覆盖：纯 50Hz 判 hum、满幅方波判 clip、-46dB 正弦判 quiet、
      300Hz 不误判工频、直流偏置被识别、空数据报错。
29. **输入通道管理器**（`.mwb-input`，声纹分区与简单模式各一份）：
    - 借鉴 DAW 的两层模型：**设备层**（Ableton：Preferences → Audio → Audio Device；Reaper：Preferences → Device）
      + **通道层**（Ableton 的 Input Config / 轨道 Input 选择）。浏览器对应 `enumerateDevices()` 列 `audioinput`、
      `getUserMedia({audio:{deviceId:{exact}}})` 选设备、`devicechange` 监听插拔。
    - 面板：设备下拉（`系统默认输入` + 每个 `audioinput` 的 label）+「刷新设备」+「试 3 秒」（开流 → 电平表 → 报
      实际 `track.getSettings().deviceId` 与 `sampleRate`）+「按原始信号录」开关（关 AGC/降噪/回声消除）。
    - 选择存 `localStorage['music-hub:input']`；录音时用它构造 constraints，并在 `track.getSettings().deviceId`
      与选择不一致时提示"浏览器没给到选中的设备，已退回"。
    - 权限未授予前 label 为空：提示"名字被浏览器遮住了——先点一次录音允许权限"，不假装能选到设备。
    - 冒烟断言 7 条：面板存在、enumerateDevices、devicechange、exact deviceId、试 3 秒、原始信号开关、本地记忆。
30. **音色：不再像 8-bit 机声**（lib/synth.js + lib/dsp.js + lib/patches.js）：
    - `waveAt` 加 **polyBLEP** 抗混叠（saw/square 跳变处补多项式）；C#8 测试音 9–12kHz 折叠伪影能量
      从 +19.3 dB 降到 −11.0 dB（约 −30 dB）。
    - `svf` / `svfSweep` 从 Chamberlin 结构换成 **TPT/ZDF**：旧结构在 cutoff 接近 Nyquist 时
      `f = 2 sin(π fc/fs)` 过大而发散（实测 cutoff 18000 输出 NaN/Infinity），新结构全频段稳定。
    - 新 patch `lead-modern`（saw + 5 段滤波 + delay/reverb 发送），并成为旋律/对位的默认 fallback；
      `lead-flute` 保留。内置 `VOICES.melody` 同步改成 saw lead。
    - 单测同步：patch 数 15→16、fallback 由 `lead-flute` 改为 `lead-modern`。
31. **A · ACE-Step 真音色进面板**（index.js mix render + client.js 简单模式）：
    - `mix topic=render engine=ace-step` → `probeAceStep()` → `aceStepGenerate()` → 写 `<项目>/ace.wav`，
      同时复制成 `mix.wav` 与新的 `takes/take-NN.wav`（engine 记 `ace-step`），trace 记 engine/durationSec/steps/seed/prompt；
      时长钳在 8–240 秒，默认取歌曲长度（最多 30 秒）。
    - 面板简单模式加一行：时长下拉（15/30/60 秒）+「ACE-Step 出成品」；因为 CPU 推理 10 秒≈155 秒，按钮提示预计耗时。
    - 实测（临时工程）：10 秒/4 步 = 155 秒推理，输出 48kHz 立体声、-16.5 LUFS-I、-1 dBTP，
      `mix.wav` = `ace.wav` = `takes/take-01.wav`（sha1 `e5248a7b9f0b`）。
    - 边界：ACE 出的是「提示词 + 歌词」的模型歌，**不是**我们那条 MIDI 旋律；要相关就得换回 builtin/后续接旋律条件。
32. **B · 副歌八度叠奏 + 和声线**（lib/compose.js + client.js 微调卡）：
    - compose 新参数 `double` / `harmony`；`double` 给 chorus 的每个旋律音加高八度（`layer:'octave'`，velocity×0.74，上限 88），
      `harmony` 按调内两度下行写进 `counter` 轨（`layer:'harmony'`，velocity×0.68，低于主旋律）；主歌/预副歌不加。
    - 面板「微调后重跑」两个勾选框，默认勾上；链式生成（`runSongChain`）默认 `double/harmony=true`。
    - 实测：pop 120 C major，Chorus 旋律 16→32 音（+16 八度层），counter 16 音；verse/pre-chorus 不变；
      渲染多出 `stems/counter.wav`。
33. **C · 音色 patch 下拉**（index.js mix render + client.js 微调卡）：
    - `mix render` 接受 `patches` 对象（按轨覆盖），优先级：项目里存的 < 本次传入；未知 id 过滤掉退回默认；
      选择存进 `project.patches`，trace 记录生效的 `patches`。
    - 面板「微调后重跑」加 4 个下拉（和弦/旋律/贝斯/鼓，按 family 过滤：pad/pluck、lead/air/pluck、bass、kit）+「换音色重渲染」；
      patch 清单从 `patches topic=list` 拉取（16 个）。
    - 实测（临时工程，传 `{"melody":"pluck-wood","chords":"pad-glass"}`）：`project.patches` 落盘、trace 生效音色为
      `melody:pluck-wood / chords:pad-glass / bass:bass-finger / counter:lead-modern / drums:kit-tight`。
34. **关键修复：render 会重新 compose，之前把哼唱种子丢了**：
    - 现象：`mix topic=render` 内部 `compose()` 只传 plan/lyrics/voice/dialect/meter/groove → **不带 melodySeed**，
      所以每次重渲染出来的旋律都跟哼唱无关 —— 这就是"完全听不出相关性"的真正根因。
    - 修复：compose 时把 `seed.durations` 与 `arrange:{double,harmony}` 存进 `project.composition`；
      render 的 compose 读取 stored seed/durations/sections/double/harmony/chosenSeed 全部带上。
    - 实测（临时工程「种子复现测试」）：`stems/melody.wav`、`stems/counter.wav`、`mix.wav` 的 sha1 与
      用存下来的参数 node 重建渲染完全一致（`ff375190c8fe` / `e4ed9f3b37b1` / `9f4c455794c1`）；不带种子渲染 melody 为 `91685957d904`（不同）。

## 4. 已知丢失、待重建（按优先级）

回滚前做过、回滚后没有的（不要以为是 bug，是没写）：

| 优先 | 功能 | 备注 |
|---|---|---|
| ~~P0~~ | ~~简单模式（一句话做歌 + 一键产物卡）~~ | ✅ 已恢复（`v0.3.0-simple`）：`.mwb-simple`、`is-simple`、模式切换 |
| ~~P1~~ | ~~走带条压缩为一行 + 「工程 ▾」弹层~~ | ✅ 已做（`v0.5.0-transport`）：走带 `flex-wrap:nowrap`，工具栏进 `.mwb-popover` |
| ~~P1~~ | ~~BPM / KEY / METER 点开就地编辑~~ | ✅ 已做（`v0.4.0-readout`）：点读数 → 输入框 → Enter/失焦提交 → `plan` 合并回同一工程 |
| P1 | 步骤条（方向→蓝图→作曲→渲染）+ 点击跳转 | `.mwb-steps` |
| P2 | 节拍器 / 循环区间 | 走带右侧开关 |
| P2 | 片段删除、播放条 | 时间轴与 rail |
| P2 | 录音条（hum/voice） | 声纹分区 |
| ~~P2~~ | ~~步骤条 / 节拍器·循环 / 片段删除·播放条 / 录音~~ | ✅ 已做（`v0.6.0-p2`），见下方第 9–12 条 |

## 5. 改动规则（事故后立的硬规矩）

1. **禁止按行区间 splice**。只用 `edit` / `apply_patch` 或"唯一锚点字符串替换"。
2. 脚本替换必须**先断言锚点出现次数 == 1**，否则退出不写文件（`tools/safe-edit.mjs` 已实现）。
3. 每次改完立刻：
   ```powershell
   node --check client.js
   $env:SEMANTIC_REACT_DIR="C:\Users\YOUR_USERNAME\Documents\deepseek-harness\default-workspace\connector-hub"
   node tests/panel.smoke.mjs
   npm run check      # 语法 + 单测 + 冒烟 + 能力覆盖
   ```
4. **绿了就 commit**（一个功能一个提交）。今天的回滚之所以只能退回 v0.1.0，就是因为中途没提交。
5. 重载插件：`plugin_manager set_plugin(include:ai-music-workbench, false)` → `true`（热重载 401 不可用）。

## 6. 改坏了怎么回滚（已验证）

已知可用基线打成了 tag `v0.2.0-panel`（提交 `06f5da0`）。回滚单文件：

```powershell
cd C:\Users\YOUR_USERNAME\Documents\deepseek-harness\default-workspace\ai-music-workbench
git checkout v0.2.0-panel -- client.js
node --check client.js
```

整仓回滚：

```powershell
git status                       # 先确认没有想保留的改动
git reset --hard v0.2.0-panel
```

验证 tag 与工作区一致（只允许换行符差异）：

```powershell
node -e "const{execFileSync}=require('child_process');const fs=require('fs');const c=require('crypto');const a=execFileSync('git',['show','v0.2.0-panel:client.js']);const b=Buffer.from(fs.readFileSync('client.js','utf8').replace(/\r\n/g,'\n'),'utf8');console.log(c.createHash('sha256').update(a).digest('hex')===c.createHash('sha256').update(b).digest('hex')?'一致':'不同')"
```

本次实测：tag 版 `client.js` 114,248 字节，`node --check` 通过，转 LF 后 sha256 与工作区完全一致。
