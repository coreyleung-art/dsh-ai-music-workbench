# 全模块实机测试报告

素材：`F:/dsh/test-audio/band-100bpm.wav`（100 BPM · C–G–Am–F · 8 小节，本地合成）与 `hum-cdefg.wav`（C D E G A 单音哼唱）。

| 模块 | 检查 | 结果 | 细节 |
| --- | --- | --- | --- |
| features | analyzeAudio 解码 + 特征 | PASS | tempo=99.4 crest=15.3 centroid=268Hz |
| features | tempo 接近 100 BPM（±12%） | PASS | 99.4 |
| reverse | 风格 top3 | PASS | folk-story > bedroom-pop > piano-ballad |
| reverse | 年代 top2 | PASS | 1950s > 1960s |
| reverse | 音色 top3 | PASS | lead-flute > bass-sine > air-breath |
| reverse | 生成 prompt | PASS | 民谣叙事 · 1950 年代 · 99 BPM · C major · 主奏音色 ≈ Lead Triangle（lead-flute） |
| timbre | 参考表 15 个 patch | PASS | 15 patches |
| timbre | 自比 top1 命中 | PASS | pad-warm vs pad-warm |
| humming | YIN 还原 5 个音 | PASS | 60,62,64,67,69 |
| humming | 音高正确 C D E G A | PASS | 60,62,64,67,69 |
| levels | RMS 包络 | PASS | 202 帧 @100ms |
| waveform | 峰值波形 240 桶 | PASS | 240 buckets |
| master | loudnorm 渲染成功 | PASS | 3480 KB |
| master | 母带后可测量 | PASS | crest=14.6 centroid=269 |
| compose | 作曲输出 | PASS | 2 段 · 16 旋律音 |
| render | 分轨渲染 | PASS | 4 轨 · mix 3525KB |
| levels | 工程分轨电平 | PASS | chords:0.399 bass:0.677 melody:0.642 drums:0 |
| visuals | 和弦/响度/频谱/音域 | PASS | chords=8 loudness=21 spectrum=24 |
| score | MusicXML 生成 | PASS | 5168 字符 |
| score | Verovio 渲染 SVG | PASS | 85144 B · 1 页 |
| matchering | 探测（应给出安装指引） | PASS | missing-package → python -m pip install matchering |
| engine | ComfyUI 探测 | PASS | unreachable |
| engine | ACE-Step workflow 生成 | PASS | class=ACEStepPipeline |

合计：23/23 通过。
