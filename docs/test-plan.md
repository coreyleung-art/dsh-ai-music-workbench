# 自动化测试计划 · AI 音乐制作工作台

> 目标：把“按钮能点但不跳转 / 白屏 / 产物找不到”这类问题挡在交付前，而不是靠用户发现。

## 现状（已落地）

| 层次 | 命令 | 覆盖 |
|---|---|---|
| 语法 | `node --check client.js && node --check index.js` | 所有入口文件可解析 |
| 单元测试 | `npm test`（`node --test tests/`） | 35 个测试文件：蓝图、作曲、和弦、旋律、作词韵脚、声纹、母带、混音、MIDI、片段库、JSON 安全、ACE-Step 适配、Basic Pitch 适配、Matchering、steps 纯函数 |
| 渲染冒烟 | `SEMANTIC_REACT_DIR=<dir> node tests/panel.smoke.mjs` | 20 项：根节点、9 个 tab、空状态、简单模式默认、步骤条、播放条、样式注入、无 undefined、记谱预览 alt、normalizeProject 容错 |
| 纯函数回归 | `tests/steps.test.mjs` | 步骤条四步判定（含 lyrics 为 undefined / 空串）、lyricsText 残留检查 |
| 真机截图 | 桌面自动化 `screenshot` | 人工确认渲染是否白屏（唯一能发现"渲染崩了但没报错"的手段） |

## 缺口（按优先级）

### P0 · 渲染态覆盖
现在冒烟只在 `current === null`（无工程）下渲染，所以 `steps` 里引用未声明变量这类"有工程才炸"的 bug 抓不到。
- [ ] 引入 `jsdom + react-dom/client`（或 `happy-dom`），用真实的 `useEffect` 挂载面板
- [ ] 用桩 `fetch` 返回一个工程，让 `current !== null`，断言：`mwb-steps` 存在、无抛错、`console.error` 为空
- [ ] 同一套桩再切到 9 个 tab 逐个渲染，任一 tab 抛错即 fail

### P0 · 交互覆盖
- [ ] 步骤条四个按钮 → 断言 `tab` 变成 plan/compose/lyrics/master 且退出简单模式
- [ ] 「生成一首歌」→ 断言依次发出 plan/compose/mix 三个请求（桩 fetch 计数）
- [ ] 片段卡「删除」→ 断言先本地移除、再发 DELETE，最后重拉列表
- [ ] 产物卡「设为参考」→ 断言状态变化与「按参考曲做母带」按钮出现

### P1 · 宿主能力回归
- [ ] `catalog` 里每个 op 至少一条集成测试（当前由 35 个测试文件覆盖大部分，但 `notation/delivery/export/take/prompt/critic/voice/dialect/library/reverse` 尚未逐个断言）
- [ ] ACE-Step / Basic Pitch / Matchering 三者的"未安装"路径：断言返回 `ok:false` 且给出安装命令，而不是抛异常
- [ ] 模型产物落盘：断言 `ace.wav` / `*.mid` 存在且可被 `ffprobe` 读出时长

### P1 · 性能与超时
- [ ] ACE-Step CPU 推理加超时守卫（默认 45 分钟），超时返回结构化错误而不是挂死
- [ ] `mix render` 在 3 分钟工程上的耗时上限断言（防止回归到不可用）

### P2 · 真机视觉
- [ ] 用一个 Playwright/CDP 脚本：打开面板 → 截图 → 断言非纯白（像素方差阈值）
- [ ] 关键状态截图对比（简单模式 / 专业模式 / 有产物 / 有错误）

## 运行方式

```powershell
cd C:\Users\YOUR_USERNAME\Documents\deepseek-harness\default-workspace\ai-music-workbench
node --check client.js; node --check index.js
$env:SEMANTIC_REACT_DIR = "C:\Users\YOUR_USERNAME\Documents\deepseek-harness\default-workspace\connector-hub"
node tests/panel.smoke.mjs
node --test tests/
node tests/audit.mjs          # 汇总报告
```

## 判定标准

- 任何 `FAIL` 不得交付
- 渲染类改动必须先跑 `panel.smoke` + `audit`，再用桌面截图人工确认一次
- 新增 op 必须同时新增单元测试或在 `audit.mjs` 的覆盖矩阵里登记为 TODO
