# 开源整合调研（INTEGRATIONS）

调研时间：2026-11-18。目标：**能真正接进这个插件、并且不破坏"离线零依赖"** 的项目。
每条都给结论：接（已接/建议接）、暂缓、不接。

## 已在用

| 项目 | 许可 | 用途 | 状态 |
| --- | --- | --- | --- |
| FFmpeg | LGPL/GPL | 解码、响度（ebur128）、两遍 loudnorm、相位 | ✅ 已接 |
| FluidSynth | LGPL-2.1 | 可选真实音源渲染（需用户自备 .sf2） | ✅ 已接（探测 + 回退） |
| pinyin-data（mozillazg） | MIT / Unihan | 汉字 → 拼音，支撑中文韵脚 | ✅ 已接入（925 KB） |
| rime-cantonese | CC BY 4.0 | 汉字 → 粤拼，支撑粤语倒字检查 | ✅ 已接入（单字表 362 KB） |
| **CMU Pronouncing Dictionary 0.7b** | CMUdict（BSD 式） | 英语韵脚从拼写近似升级为**音素级**（125,633 词条，ARPAbet + 重音） | ✅ 本轮接入（3.4 MB） |
| **GeneralUser GS.sf2** | 免费使用 | 随包音源，FluidSynth 装上即可出真实音色 | ✅ 本轮接入（约 31 MB） |

## 建议接（按价值/成本排序）

| 项目 | 许可 | 补什么 | 成本 | 结论 |
| --- | --- | --- | --- | --- |
| ~~CMUdict 0.7b~~ | CMU（BSD 式） | 英语韵脚音素级 | — | ✅ **已完成**：`lib/cmudict.js`，韵脚键 = 最后重读音节起 |
| ~~Verovio~~ | LGPL-2.1 | MusicXML → SVG | — | ⚠️ **本轮尝试失败**：官方最新版只发 JS/wasm 工具包（无 Windows CLI），wasm 在纯 Node 里加载会挂起（需要浏览器/wasm 宿主）。保留 `verovio` CLI 探测，装上命令行版即可用 |
| Basic Pitch | Apache-2.0 | 音频 → MIDI，把哼唱/参考旋律导进来 | 中（Python + 模型） | 推荐（可选链） |
| Verovio / LilyPond + midi2ly | LGPL / GPL-3 | MIDI → 排版级谱（比 leadsheet 更进一步） | 中 | 暂缓（Verovio 已覆盖大部分需求） |
| ~~generaluser-gs.sf2~~ | 免费（作者许可） | 通用音源 | — | ✅ **已完成**：随包 `data/soundfonts/GeneralUser-GS.sf2`（31 MB），缺的只是 FluidSynth 可执行文件 |
| Rubber Band CLI | GPL-2.0 | 变速变调（人设音域偏移不用重渲染） | 低 | 暂缓（当前重渲染够快） |

## 明确不接

| 项目 | 许可问题 | 结论 |
| --- | --- | --- |
| Demucs 预训练权重 | 代码 MIT，但权重基于 MUSDB18-HQ（**非商业**），法律状态未定 | 不接；如要分轨，让用户自带并自行承担许可 |
| madmom 部分模型 | 类似 MUSDB 的非商业限制 | 不接 |
| aubio | GPL-3 | 不接（避免传染性许可进入插件包） |
| tonal.js / music21 | MIT / BSD | 暂缓：自研 theory.js 已够用，引入会增加依赖面 |
| VexFlow / abcjs | MIT | 暂缓：Verovio 一个就够，避免两套渲染栈 |

## 三个推荐的最终结果

| 推荐 | 结果 | 证据 |
| --- | --- | --- |
| CMUdict 0.7b | ✅ 接入 | 125,633 词条；love/above 判 perfect（拼写规则做不到）、night/heart 判 none；音节数与重音型可直接查 |
| Verovio | ❌ 未接入（诚实记录） | 官方 v6.4.1 只有 js/wasm 资产；wasm 在 Node 里挂起 120 秒无输出 → 已删除下载物，保留 CLI 探测 |
| GeneralUser GS.sf2 | ✅ 随包 | `soundfontAdvice` 会显示「📦 已随包附带」，缺 FluidSynth 时明确说明 |

## 本轮的整合决定

1. **接拼音与粤拼数据**（已做）：中文韵脚不再要求用户手填拼音，粤语不再要求手填 Jyutping；两份数据随包分发，运行时不联网。
2. **CMUdict 列为一号候选**：它是目前最大的一处"近似"，音素级韵脚能直接提升英文作词能力。
3. **Verovio 列为二号候选**：交付包已有 MusicXML/ABC，缺的只是"能看见谱"。

## 数据与许可

- `data/pinyin-kMandarin.txt` — mozillazg/pinyin-data（MIT），上游 Unihan kMandarin。
- `data/jyutping-chars.json` — rime-cantonese（CC BY 4.0）的 `chars_to_jyutping`，仅保留单字、每字取首读音；由 `pycantonese` 分发的副本提取。
- 两份数据都**不参与运行时网络请求**；导出交付包时不复制数据文件。
- 使用时需保留上述署名（本文件即署名记录）。
