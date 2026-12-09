# 第三方组件与许可（THIRD-PARTY）

本插件（`dsh-ai-music-workbench`）随包分发以下第三方数据与组件。这份文件就是许可归属记录：
分发、修改或再发布时请保留它。

## 一、随包分发的运行时组件

### Verovio（乐谱渲染）

| 项 | 内容 |
| --- | --- |
| 版本 | 6.4.1（npm `verovio@6.4.1` 的 `dist/` 子集） |
| 许可 | **LGPL-2.1** |
| 位置 | `tools/verovio/package/`（含原包的 `package.json` 与 `README.md`） |
| 用途 | 把 MusicXML 渲染成 SVG（`lib/score.js`） |
| 上游 | https://github.com/rism-digital/verovio |

**LGPL 合规说明**：

1. **可替换性**：Verovio 只通过 `tools/verovio/package/dist/verovio-module.mjs` +
   `verovio.mjs` 两个文件被 `lib/score.js` 动态导入。使用者**可以用任意同版本（或兼容）
   的 Verovio 构建替换整个 `tools/verovio/package/` 目录**，无需修改本插件其他代码，
   也不需要重新链接或重编译。这是 LGPL 对"允许用户替换库"的要求。
2. **未修改**：分发的是上游原样文件，未做任何补丁；`package.json` 与 `README.md` 一并保留。
3. **许可文本**：LGPL-2.1 全文已随包附带：`tools/verovio/package/COPYING`（GPL/LGPL 正文）
   与 `COPYING.LESSER`（LGPL 补充条款），取自上游仓库。
4. **无静态链接**：wasm 以独立模块动态加载，与本插件代码不构成结合作品。

### GeneralUser GS SoundFont

| 项 | 内容 |
| --- | --- |
| 文件 | `data/soundfonts/GeneralUser-GS.sf2`（约 31 MB） |
| 许可 | 作者 S. Christian Collins 的免费使用授权（可免费用于商业与非商业作品） |
| 用途 | 作为 FluidSynth 的音源；**不修改、不重采样** |
| 上游 | https://github.com/mrbumpy409/GeneralUser-GS |

注意：SoundFont 只是被 FluidSynth 读取的数据文件，本插件不把采样打包进代码。

## 二、随包分发的数据文件

### CMU Pronouncing Dictionary 0.7b

| 项 | 内容 |
| --- | --- |
| 文件 | `data/cmudict-0.7b.txt`（3.4 MB，125,633 词条） |
| 许可 | CMUdict 的 BSD 式许可（"free for any purpose"，允许再分发） |
| 用途 | 英语音素级韵脚（`lib/cmudict.js`） |
| 上游 | https://github.com/cmusphinx/cmudict |

### pinyin-data（汉字拼音）

| 项 | 内容 |
| --- | --- |
| 文件 | `data/pinyin-kMandarin.txt`（925 KB，44,355 条） |
| 许可 | MIT；数据源自 Unicode Unihan 的 `kMandarin` |
| 用途 | 汉字 → 拼音，支撑中文韵脚（`lib/zh.js`） |
| 上游 | https://github.com/mozillazg/pinyin-data |

### rime-cantonese（粤拼）

| 项 | 内容 |
| --- | --- |
| 文件 | `data/jyutping-chars.json`（362 KB，27,022 个单字） |
| 许可 | **CC BY 4.0**（需署名，允许改编与商用） |
| 来源 | rime-cantonese 的 `jyut6ping3.lettered.dict.yaml`，经 `pycantonese` 分发的
  `chars_to_jyutping.json` 提取；派生处理 = 只保留单字、每字取首读音 |
| 用途 | 汉字 → 粤拼，支撑粤语倒字检查（`lib/zh.js`、`lib/cantonese.js`） |
| 上游 | https://github.com/rime/rime-cantonese |

**CC BY 4.0 署名**：数据改编自 rime-cantonese（作者与贡献者见上游仓库），
以 CC BY 4.0 分发；本文件记录的派生方式（单字、首读音）即为改动说明。

## 三、运行期依赖（不随包分发，由用户机器提供）

| 组件 | 许可 | 说明 |
| --- | --- | --- |
| FFmpeg | LGPL / GPL（取决于构建） | 通过命令行调用，仅做解码、响度测量与母带处理；不随包分发 |
| FluidSynth | LGPL-2.1 | 可选；通过命令行调用渲染 MIDI，音源用上面的 GeneralUser GS；不随包分发 |

两者都是**独立进程调用**，不构成链接或结合作品。

## 四、明确未采用

| 项目 | 原因 |
| --- | --- |
| Demucs 预训练权重 | 代码 MIT，但权重基于 MUSDB18-HQ（仅限教育/非商业），法律状态未定 |
| madmom 部分模型 | 同类非商业限制 |
| aubio | GPL-3，传染性许可 |

## 五、检查清单（发布前）

- [x] 每个随包文件都能对应到上表的一行
- [x] LGPL 组件（Verovio）以独立模块形式分发，可整目录替换
- [x] CC BY 数据（rime-cantonese）有署名与改动说明
- [x] 没有把 GPL 代码放进插件包
- [x] LGPL-2.1 全文已放在 `tools/verovio/package/COPYING`（35 KB）与 `COPYING.LESSER`（7.6 KB）

## 六、可选的外部模型与引擎（不随包分发）

以下都不在插件包里，也没有被 vendor 进来：插件只做**探测、参数导出、提交与记录**。
用户装或不装，都不影响插件本身运行（缺失时给可读的安装指引）。

| 项目 | 许可 | 用途 | 我们的接法 |
| --- | --- | --- | --- |
| **Matchering** | MIT / Apache-2.0 | 参考曲母带匹配（响度/频谱） | Python sidecar（`mix topic=match`），CPU 可跑 |
| **Basic Pitch**（Spotify） | Apache-2.0 | 多音乐器/伴奏 → MIDI | Python 包，探测到就用；单音哼唱**不用**它（内置 YIN） |
| **ACE-Step** | Apache-2.0（可商用） | 文/词 → 完整音乐 | 生成 ComfyUI workflow 并 POST 到 `/prompt`；模型在用户自己的 GPU 机器上 |
| **YuE** | Apache-2.0（2025-01 起） | 歌词 → 带唱整曲 | 同上（社区 ComfyUI 节点） |
| **Stable Audio 3.0** | Stability Community License（年营收 <$1M 可商用） | 开源权重音乐生成 | 暂不接：营收门槛需要在分发时声明，先记录 |

### 明确不接（许可硬伤）

| 项目 | 问题 |
| --- | --- |
| **MusicGen**（Meta） | 代码 MIT，但**权重 CC-BY-NC 4.0** → 不可商用 |
| **MERT** | cc-by-nc-4.0 → 音乐理解模型里有代表性，但许可不允许 |
| **Demucs** 预训练权重 | 基于 MUSDB18-HQ（仅教育/非商业） |
| **madmom** 部分模型 | 同上性质的非商业限制 |

### 我们自己的实现（无模型、无依赖）

| 能力 | 做法 | 为什么不用模型 |
| --- | --- | --- |
| 哼唱 → 音高 | YIN 自相关（`lib/pitch.js`） | 单音干净音频，YIN 更快更准且零依赖 |
| 音色指纹 | FFT 谱特征（`lib/timbre.js`） | 可复现、可断言，不依赖模型输出 |
| 风格/年代反推 | 特征 → 特质 → 距离（`lib/reverse.js`） | 同上；模型（MERT）许可不允许 |
