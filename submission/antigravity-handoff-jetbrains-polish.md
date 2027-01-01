# 交接包：JetBrains IDE 抛光证据（给本地 Antigravity）

> 用途：Cloud9 × JetBrains「Sky's The Limit」黑客松 Category 3 参赛作品
> **Ninth Cloud Reflex Arena** 的最后一件证据。规则要求「用至少一个 JetBrains 工具」，
> 评委看工具使用深度。你的任务是在逍遥哥本地电脑上真实完成一轮 JetBrains IDE 抛光，
> 并把证据交回。**所有声明必须真实：只写实际用过的工具、实际做过的动作，不编造。**

## 背景速览

- 截止：2027-01-13 03:00 北京时间，内部目标 2027-01-11 提交。
- 仓库（公开，MIT）：https://github.com/xiaoyao-888-coder/ninth-cloud-reflex-arena
  仓库内已有 `.idea/` 模块配置与 `.junie/guidelines.md`。
- Demo：https://xiaoyao-888-coder.github.io/ninth-cloud-reflex-arena/
- 演示视频已公开：https://youtu.be/jRUvj_a2vd0（76 秒）
- Devpost 草稿已保存（未提交），只差 JetBrains 工具声明等 Additional info。
- All Products Pack 兑换码截至 2026-12-28 未收到，**不要等码**，用免费入口（见下）。
- 项目结构：零依赖纯 HTML/CSS/JS，`web/` 是站点（`web/game-logic.js` 纯逻辑模块），
  测试 `node tests/test_logic.js`（655 checks）。

## 任务（按顺序做，约 20–30 分钟）

### 1. 装 JetBrains IDE（二选一，优先 WebStorm）
- WebStorm 30 天免费试用：https://www.jetbrains.com/webstorm/download/
  （试用覆盖到截止后；不要用非商业许可口径，文案也不写许可类型。）
- 或 IntelliJ IDEA（免费核心）：https://www.jetbrains.com/idea/download/
- 需要 JetBrains 账号激活试用时，让逍遥哥本人登录，不要索要密码。

### 2. 打开项目
- clone 仓库到本地（若已有本地副本先 `git pull`），用 IDE 打开项目根目录。
- 确认 `.idea/` 被识别、项目能正常索引。

### 3. 代码检查（Inspect Code）
- 菜单 Code → Inspect Code，范围 Whole project，跑完截图结果面板。
- 挑真实警告逐个处理：能等价修复的修掉；不修的记录警告内容与保留理由。
- 不要为了「好看」大改逻辑；游戏数值（金球 +250、诱饵 −150、FEVER ×10→×2 / ×20→×3、
  S 级 ≥22,000、六模式、九成就）一个都不能变。

### 4. IDE 内跑测试
- 在 IDE 内置终端跑：`node tests/test_logic.js`
- 截图终端显示 655 checks 全过（改动后必须仍全过，不过就回滚改动）。

### 5. 一处真实小改并提交
- 用 IDE 功能产生真实 diff，例如 Reformat Code、Optimize Imports、
  或 Inspect 提示的等价重构（extract variable、var→const 等）。
- 本地 commit，提交信息示例：`JetBrains IDE polish: <实际动作>`
- **不要 push**（push 由 lucky 核对后统一做），把 commit hash 和 diff 摘要交回。

### 6. 截图三张（存到仓库 `submission/screenshots/`）
1. `01-ide-project.png` — IDE 打开项目全景（能看到项目树和代码）
2. `02-inspect-results.png` — Inspect Code 结果面板
3. `03-tests-pass.png` — IDE 终端测试全过
- 截图里不要出现密码、token、邮箱等隐私信息。

## 交回清单（做完把这些发回给 lucky / 逍遥哥）

- [ ] 实际用的工具名与版本（如 WebStorm 2026.x，30 天试用）
- [ ] Inspect Code 结果：警告总数、修了哪几条、保留哪几条及理由
- [ ] 测试结果截图（655 checks 全过）
- [ ] 小改 commit hash + diff 摘要（改了哪些文件、为什么）
- [ ] 三张截图文件
- [ ] 一段英文草稿（3–5 句）说明这次 IDE 会话实际做了什么，
      供填 Devpost 的 "Which JetBrains tools did you use" 与
      "Explain how your project meets the main technology requirement"，
      以及仓库 AI_SHOWCASE.md 第 5 点。只写真实动作。

## 红线

- 不编造 JetBrains / Junie / Air 使用记录；没用 Junie 就明确说没用。
- 不改游戏数值与玩法；改动后测试必须全过。
- 不 push、不改 Devpost、不动视频。
- 账号登录、试用激活由逍遥哥本人操作。
