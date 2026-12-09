export const MUSIC_SKILL_NAME = 'ai-music-production'
export const MUSIC_SKILL_DESCRIPTION =
  'AI 音乐制作工作台：brief → 制作蓝图 → 音乐方言与理论（多调式/音阶/级数和弦/功能分析/调式识别）→ 作曲（和弦/旋律/贝斯/鼓/装饰音 + 多轨 MIDI）→ 作词（韵脚/韵式/压行/钩子）→ 声纹（实测音域与音色）→ 引擎提示词 → 母带实测 → 交付闸门。'
export const MUSIC_SKILL_WHEN_TO_USE =
  '要用 Suno/Udio/ACE-Step 等引擎做歌、选地域/民族音乐方言（中国五声、和风、蓝调、弗拉门戈、阿拉伯、拉丁、凯尔特、Bossa）、分析调式与和弦功能、写提示词或歌词、押韵与压行、写和弦与旋律、按参考人声定音域、检查歌词可唱性、测母带响度，或准备发行交付时。'
export const MUSIC_SKILL_CONTENT = `# AI 音乐制作

生成模型负责出声，这个工作台负责让生成可控、可复现、能交付。全部计算在本机完成。

## 流程

1. \`music_studio({ action: 'plan', title, genre, dialect, meter, groove, brief, bpm, durationSec })\` — 制作蓝图：段落（小节/秒）、能量曲线、编曲矩阵。\`dialect\` 带方言音阶与和弦池，\`meter\` 决定小节长度（6/8 = 三拍、7/8 = 三拍半），\`groove\` 决定鼓组模板。
2. \`music_studio({ action: 'theory', topic: 'chords', key: 'F# minor', dialect })\` — 音阶拼写与级数和弦；\`topic: 'analyze', chords: 'F#m D A E', key: 'F# minor'\` 给罗马数字、功能与终止；\`topic: 'analyze', notes: 'D E F# G A B C#'\` 猜调式；\`topic: 'transpose'\` 移调。
3. \`music_studio({ action: 'rhythm', topic: 'meters' | 'grooves' | 'quantize' | 'syncopation' })\` — 拍号表、groove 模板、swing 量化、切分评分。
4. \`music_studio({ action: 'compose', slug, dialect, meter, groove, search, arrange })\` — 按方言音阶与和弦池生成和弦、旋律（逐音节 + 动机发展）、贝斯、鼓与装饰音；\`search: 8\` 会生成 8 个候选并按六轴评分选最优，\`arrange: true\` 会在段落边界加 fill/transition 并按能量抽层；写出 \`composition.mid\`（5 轨）与 \`chords.md\`。
5. \`music_studio({ action: 'critic', slug })\` — 六轴评分（和声/声部/旋律/律动/编曲/歌词贴合）+ findings；这是**候选排序用的启发式**，不是艺术评价。
6. \`music_studio({ action: 'motif', topic: 'transform' | 'analyze' | 'voicing' })\` — 动机变形、旋律检查、声部进行检查（平行五八度/交叉/间距/导音）。
7. 作词：\`craft\` 给钩子/压行/韵式，\`rhyme\` 给完美韵与近韵；\`qc\` 体检。
8. \`voice\` 声纹实测（存为项目声纹后作曲按实测音域出旋律、提示词用实测描述）。
9. \`prompt\` 引擎方言提示词（字符预算、段落标签、方言标签与排除项）；\`applyFeedback: true\` 把测量结果回写成取舍建议并应用。
10. 混音与交付：\`mix\` 的 \`stems\`/\`rpp\`/\`plan\`/\`phase\`/\`gains\`/\`render\`/\`master\`（两遍 loudnorm）→ \`audio\` 实测 → \`take\` 记谱系 → \`delivery\` 闸门 → \`export\` 打包（含 stems / session.rpp / mix.md / mix.wav）。
11. \`structure\` 改段落顺序与长度并立即重作曲；\`integrations\` 查本机可用的开源工具与能力矩阵。

## 判定口径

- 音阶/和弦：按字母拼写（F# 小调 = F# G# A B C# D E；Eb 大调 = Eb F G Ab Bb C D）；五声/蓝调/都节/Hijaz 从父音阶派生拼写，色彩音加临时记号。
- 罗马数字相对当前调式，不是相对大调：Hijaz 的 bII 在分析里写作 II，方言和弦池用 bII 这种相对大调的写法。
- 方言是「提示词 + 编曲近似」：四分音、装饰音细节需要人耳修正，不是民族音乐学结论。
- 母带：-14 LUFS / -1.0 dBTP 为通用参考；Apple Music 更保守（-16）。
- 交付：ISRC 12 位、分账合计 100%、AI 成分必须披露，否则闸门阻塞。

## 边界

- 不调用生成 API：不产生音频，也就不伪造音频。
- 不做音源分离、混音、自动母带；只测量并给增益建议。
- 声纹：只有基频/谱质心/谐噪比等声学量，不做身份识别，也不做声音克隆。
- MIDI 是结构与和声的交付物，不是成品编曲。
- 版权与披露建议不构成法律意见。
`;
