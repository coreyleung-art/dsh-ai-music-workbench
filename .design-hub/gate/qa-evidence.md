# 音乐插件面板 UX 重设计 · 证据

日期：2026-12-10

## 调研依据（截图与结构来自官方文档/产品页）

| 产品 | 我们借鉴的 | 来源 |
| --- | --- | --- |
| Suno | 左功能区 / 中创作区（一个大输入框 + 主按钮）/ 右产物区的三区结构；生成后产物并排出现 | [Suno 界面说明](https://shift-ai.co.jp/blog/17337/) · [三区定位法](https://www.php.cn/faq/2627629.html) |
| Udio | **常驻播放器**（每个页面都在，不跳走也能听）；Create 页用滑杆与字段微调 | [Explore the Udio Interface](https://help.udio.com/en/articles/10716509-explore-the-udio-interface) |
| BandLab / DAW | 走带控制 + 轨道车道 + 时间轴的心智模型 | [BandLab Studio 入门](https://help.bandlab.com/hc/en-us/articles/115002945153-Getting-Started-with-the-BandLab-Studio) |
| ACE-Step-DAW（开源） | 空态要有中心引导 + "Start creating" + 三张行动卡（Add Track / Import Audio / Browse Templates）；首次 onboarding | [issue #1134](https://github.com/ace-step/ACE-Step-DAW/issues/1134) |

## 从设计中枢领取的能力

| 工具 | 领取了什么 |
| --- | --- |
| `design_plan` | 方向判定（暗色/低干扰/高对比）+ 页面结构（全局导航 / 页头 / 主数据区 / 空态）+ 风险（品牌值未定、暗色对比度需单独查） |
| `design_recipe(dashboard)` | 分区与状态清单：导航 expanded/collapsed、KPI loading/error、主区 empty/error/partial、a11y（表格 caption、图表文本摘要、aria-live 通知） |
| `design_bridge(antd → css)` | 12 个语义槽位的基线令牌契约（`--mwb-color-*` / `--mwb-radius-md` / `--mwb-space-md` / `--mwb-shadow-overlay` / `--mwb-motion-fast`），附暗色覆盖与"替换品牌值"提示 |
| `design_prototype` | 原型 v1 `proto-mxge30nihczr`（三区 + 步骤条 + 空态三卡 + 常驻播放条） |
| `design_validate` | 硬规则验收；首次 FAIL 80（字号过小 + 间距脱网格）→ 修复后 WARN 95（0 error） |

> 截图：`design_evidence` 调用返回"浏览器没有生成截图"，所以**没有视觉截图证据**；以原型修订号与 DOM 断言代替。

## 具体改动（client.js）

1. **四步流程条**：1 方向 → 2 作曲 → 3 词与人声 → 4 母带与交付；已完成打勾态、当前步高亮、未开始灰。用户永远知道"我在第几步、下一步是什么"。
2. **空态三卡**（替代原来一句"还没有蓝图"）：
   - 开始一首新歌 → 蓝图
   - 哼一段 / 导入音频 → 会话
   - 用模板起手 → 蓝图（18 个风格）
3. **常驻播放条**（底部）：播放（示意）· 工程名与版本 · 进度条 · 「A/B 试听」·「导出交付包」。对应 Udio 的 Player。
4. **token 层**：新增 `--mwb-*` 语义变量（bg/surface/fg/fg-muted/border/brand/radius/space/shadow/motion），全部指向 `--dsw-*`，不引入第二套色阶。
5. **交互状态**：按钮补齐 hover / active / focus-visible / disabled；卡片与行动卡都有 hover 边框与焦点环。

## 自动化结果

| 检查 | 结果 |
| --- | --- |
| design_validate | **WARN 95/100**，0 error（1 个 warning 已在实现中修掉：`gap:6px` → 8px） |
| 面板冒烟 | **17/17 PASS**（新增：空态三卡、步骤条、播放条三项断言） |
| 插件重载 | `reloadedCode: true`（当前 GUI 端口 58526） |

## 未做 / 未验证（不粉饰）

1. **没有视觉截图**：design_evidence 报"浏览器没有生成截图"，所以视觉效果**未经肉眼确认**，只有原型 HTML 与 DOM 断言。
2. **320px 宽度未验证**：只写了 CSS 断点（<900px 单列）。
3. **播放条是示意**：不播放音频，进度条是固定值；真实播放需要宿主提供音频组件。
4. **创建区的大输入框还没接进蓝图面板**：本轮先把空态三卡与流程条做完，蓝图面板内的字段仍是原来的表单结构（下一步要把它重排成"一句话描述 + 展开高级设置"）。

---

## 第二轮（三件都做）

### 1. 蓝图面板改成「一句话 + 展开高级设置」

- 新增 hero 卡：标题「你想要一首什么样的歌？」+ 一段说明 + **大 textarea**（14px，最小高 88px）+ 主按钮「生成蓝图」+「高级设置」开关 + 6 个快捷风格按钮
- 原来的字段网格（标题/艺人/曲风/方言/语言/BPM/调式/时长/拍号/Groove/…）整体收进 `planAdvanced` 开关后的一张「高级设置」卡
- 默认视图只剩：一句话 + 一个按钮 + 几个快捷风格 → 与 Suno 的 Create 区一致

### 2. 真实截图：仍然失败

`design_evidence` 两次调用（1440×1100、1280×1000）都返回「浏览器没有生成截图」。
**这一项没做到**：视觉证据仍然只有 `design_prototype` 的 HTML 修订（proto-mxge30nihczr r1）与 17 项 DOM 断言。

### 3. 播放条接真实音频（已跑通）

后端新增流式接口：

```
GET /music-hub/audio?project=…&slug=…&file=mix.wav
→ 200 · content-type: audio/wav · accept-ranges: bytes · 26,405,768 bytes
→ Range: bytes=0-1023 → 206 · content-range: bytes 0-1023/26405768 · 1024 bytes
```

前端把假进度条换成原生 `<audio controls>`，指向该接口；面板不再需要读本地文件（iframe 也读不到）。

### 本轮验证

| 检查 | 结果 |
| --- | --- |
| 面板冒烟 | **17/17 PASS** |
| 音频接口（HEAD） | 200 · audio/wav · 26.4 MB · accept-ranges: bytes |
| 音频接口（Range） | **206** · content-range: bytes 0-1023/26405768 |
| 插件重载 | `reloadedCode: true` |

---

## 第三轮：轨道电平接真实数据

### 后端（lib/levels.js + /music-hub/levels）

- `parseWav`：支持 PCM 16 / 24 / 32-bit 与 float32
- `buildEnvelope`：每 **100ms** 一帧 RMS + peak，按 (路径 + mtime) 缓存，最多 40 条
- `projectLevels(projectDir, slug, seconds)`：返回五轨在该时刻的 `{norm, rmsDb, peakDb}`
- 路由：`GET /music-hub/levels?slug=&at=`；没有分轨时返回 `available:false` 与可读提示

### 前端

- `<audio onTimeUpdate>` 上报播放位置 → 300ms 节流轮询 `/music-hub/levels`
- 轨道条宽度 = 真实 `norm`；`aria-label` 读 dB（例如「drums 电平 -9.8 dB，93%」）
- 取不到数据时回落到原来的示意值，不至于空白

### 实测（同一工程，不同时间点）

| 时刻 | chords | bass | melody | drums |
| --- | --- | --- | --- | --- |
| t=10s | 0.545（-30.6 dB） | 0.706（-21.9 dB） | 0.438（-36.3 dB） | **0（-66 dB，静音）** |
| t=30s | 0.694（-22.5 dB） | 0.747（-19.7 dB） | 0.765（-18.7 dB） | **0.929（-9.8 dB）** |

t=10s 时 drums 是静音、t=30s 时最响——这是编曲里的真实差别（前奏 vs 副歌），不是随机数。

### 验证

| 检查 | 结果 |
| --- | --- |
| 单元测试 | **200/200**（新增 4 个：WAV 解析、包络与归一化、缓存、缺分轨时不编造） |
| 面板冒烟 | 17/17 |
| 路由实测 | 200 · available:true · 4 轨有值 |
| 插件重载 | `reloadedCode: true` |

### 仍缺

- 只有 `lift-me` 有 4 条分轨（counter 未见，可能渲染时还没有这条轨）
- 截图仍未成功（design_evidence 两次失败）

---

## 第四轮：可视化配套（调研 → 差距 → 实现）

### 调研：同类产品有哪些可视化

| 产品 / 项目 | 可视化 | 我们对照 |
| --- | --- | --- |
| Suno / Udio | 三区 + 每首曲目的波形条 + 播放头 | 之前只有假进度条，**波形缺失** |
| Playhead（QMUL 研究） | 波形 **叠加校准曲线**：响度、活动度、张力、刺耳度、起音强度、结构变化、局部脉冲 | 我们只有段落色块，没有曲线 |
| Cubase Chord Track | 和弦轨：把进行显示成一条可读的轨 | 我们和弦只在表格里 |
| Luftr / OpenMeters | LUFS 瞬时/短时/积分 + 真峰 + 响度历史 | 我们只有数字，无历史曲线 |
| synkopa | 当前和弦 + 下一个和弦倒计时 | 无 |
| sense-music | 频谱图 + 能量曲线 + 段落 | 只有段落 |

### 差距清单（按价值排序）

1. **波形 + 播放头 + 点击定位** ← 本轮做
2. **段落能量条**（时间轴读出强弱） ← 本轮做
3. 和弦轨（进行可视化，当前和弦高亮） ← 未做
4. 响度历史曲线（母带） ← 未做
5. 频谱图 / 音域图 / 歌词音节对齐 ← 未做

### 本轮实现

**A. 波形（lib/levels.js + /music-hub/waveform）**

- `waveformPeaks(path, buckets)`：把整首压成 N 个 `[min,max]` 峰值对，按 (路径+mtime+buckets) 缓存
- 路由：`GET /music-hub/waveform?slug=&buckets=240`
- 实测：`ok:true · buckets=240 · seconds=150`

**B. 波形组件（client.js）**

- SVG 逐桶画柱（`rect`），高度来自真实峰值
- **播放头**：按 `playAt / duration` 定位，随 `onTimeUpdate` 移动
- **点击定位**：点波形任意位置 → 设置 `audio.currentTime`（seek）
- **键盘**：`role="slider"` + 左右方向键 ±5 秒
- 没有波形时画一条基线，不留空白

**C. 段落能量条**

- 每个段落块底部加一条按 `section.energy` 比例的条（`aria-label` 读能量百分比）
- 时间轴从「只有名字和小节数」变成「能看出哪里强、哪里弱」

### 验证

| 检查 | 结果 |
| --- | --- |
| 波形接口 | 200 · ok:true · 240 buckets · 150 秒 |
| 面板冒烟 | 17/17 |
| 插件重载 | `reloadedCode: true` |

### 仍未做 / 未验证

- **截图仍未成功**（design_evidence 两次失败），波形与能量条的视觉未肉眼确认
- 和弦轨、响度历史、频谱图还没做
- 波形是静态峰值，不随播放高亮「已播放部分」（可下一步加）

---

## 第五轮：四项可视化全部落地

| # | 需求 | 实现 | 验证 |
| --- | --- | --- | --- |
| 1 | **和弦轨**（C–G–Am–F，播放时高亮当前） | `lib/visuals.js` 从 compose 结果生成 128 个和弦区间（`startSec/endSec`），前端渲染成横向和弦条，`playAt` 落在哪段就高亮哪个 | `/music-hub/visuals` → chords=128；首个 C@0 → G@1.15 → Am@2.31 → F@3.46 |
| 2 | **响度历史曲线** | 每秒一条 RMS→近似 dB 曲线，SVG polyline + **−14 dB 目标虚线** | loudness=150 点（150 秒曲目） |
| 3a | **频谱** | 24 个对数频段（40 Hz 起每段 ×2^(7/24)），取前 30 秒平均归一化 | spectrum=24 |
| 3b | **音域图** | 从 composition 旋律取 min/max，显示 D4–D5（13 个半音）的区间条 | range: D4–D5，13 notes |
| 3c | **歌词音节对齐** | 每段的「目标音节区间 vs 旋律音数」做成 chip，越界标 ⚠ | alignment 逐段输出，带 title 显示目标与实测 |
| 4 | **波形已播放高亮** | 波形柱按 `index / total <= progressRatio` 加 `.is-played`，透明度 0.45 → 0.92 | 代码断言 `is-played` 存在 |

### 接口

```
GET /music-hub/visuals?slug=lift-me
→ ok:true · chords=128 · loudness=150 · spectrum=24 · range=D4–D5
```

按 (slug + project mtime + mix mtime) 缓存，面板每次切换工程拉一次。

### 验证

| 检查 | 结果 |
| --- | --- |
| 单元测试 | **204/204**（新增 4 个：可视化的五项完整性、缓存与缺失工程可读报错、和弦随 BPM 推进、读可视化不改写 project.json） |
| 面板冒烟 | 17/17 |
| visuals 接口 | 200 · 五项齐全 |
| 插件重载 | `reloadedCode: true` |

### 仍未做

- **截图仍未成功**（design_evidence 三次失败），所有可视化的**视觉效果未经肉眼确认**
- 频谱是静态平均，不是可交互频谱分析
- 音域图只画旋律区间，没有和实测声纹区间叠在一起（voice 数据为空时无法叠）
- 歌词对齐只比「数量」与「区间」，没做逐音节落位可视化
