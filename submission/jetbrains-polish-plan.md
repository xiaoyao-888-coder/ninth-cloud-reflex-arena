# JetBrains IDE 抛光证据 — 不等兑换码的 Plan B

背景：2026-12-20 报名 Cloud9 × JetBrains，All Products Pack 兑换码说 5 个工作日内邮件发，
2026-12-28 上午核查 Devpost 面板无码、zhnxnlng 邮箱无码（可能假期延迟）。
规则只要求「用至少一个 JetBrains 工具」，兑换码不是唯一入口，不必等它。

## 两条免费入口（任选一，装在逍遥哥本地电脑）
1. **WebStorm 30 天试用**：官方文档写明可免费评估 30 天，覆盖到 2027-01-13 截止绰绰有余；
   另有免费非商业许可（需 JetBrains 账号激活，Help | Register → Non-commercial use）。
   来源：https://www.jetbrains.com/help/webstorm/register.html
2. **IntelliJ IDEA 免费核心**：统一发行版，Community 核心功能免费（商用亦可），
   Ultimate 功能 30 天试用。仓库已有 .idea/ 配置，打开即认。

注意：非商业/学生许可对「有奖金竞赛」是否算商业用途口径模糊，为稳妥优先用 30 天试用，
提交文案只写真实用过的工具与动作，不写许可类型。

## 一次抛光会话做完（约 20–30 分钟，他本地操作，lucky 可陪跑看截图）
1. 用 WebStorm/IDEA 打开仓库 ninth-cloud-reflex-arena（.idea/ 已在仓库里）。
2. 跑 Code → Inspect Code，截图检查结果面板；挑真实警告逐个修或说明为何保留。
3. 在 IDE 内置终端跑 `node tests/test_logic.js`，截图 655 checks 全过。
4. 做一处真实小改并提交：例如 IDE 的 Reformat Code / Optimize Imports 产生的 diff，
   或检查提示的等价重构；提交信息写明 JetBrains IDE polish。
5. 截图三张：IDE 打开项目全景、Inspect 结果、测试全过终端。存 submission/screenshots/。
6. 回填 devpost-paste-pack.md 的 Built with 与 AI_SHOWCASE.md 第 5 点：工具名、实际动作、diff 链接。

## 终检记录（2026-12-28 下午，lucky）
- 本地测试：655 checks 全过。
- 线上 demo https://xiaoyao-888-coder.github.io/ninth-cloud-reflex-arena/ 实测可打开，
  首页文案与六模式/FEVER/键盘说明一致。
- 粘贴包数字与代码核对一致：金球 +250、诱饵 −150、FEVER ×10→×2 / ×20→×3、
  cloud rush 20s 与 42s、S 级 ≥22,000、六模式、九成就。
- 当时仍差两件：本计划的 IDE 抛光证据、<3 分钟视频。
- 更新（2026-12-30）：演示视频已于 2026-12-29 录制完成（76 秒，成片 workspace/proactivity/2026-12-29-jetbrains-demo/ninth-cloud-demo.mp4，待逍遥哥确认后上传）；现在只差本计划的 IDE 抛光证据这一件。
