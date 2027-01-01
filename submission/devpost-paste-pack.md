# Devpost 提交粘贴包 — Ninth Cloud Reflex Arena

Cloud9 × JetBrains「Sky's The Limit」· Category 3 (Event Mini Game)
截止 2027-01-13 03:00 北京时间 · 内部目标 2027-01-11 提交
状态：文案就绪；公开仓库与 demo 已上线（2026-12-22）；演示视频已定稿（2027-01-01 逍遥哥确认，响度优化版 ninth-cloud-demo-final.mp4，76 秒，待上传 YouTube）；只剩 JetBrains IDE 真实使用证据待补（见文末清单）。2027-01-01 复核：655 checks 全过、demo 200。

---

## Project name
Ninth Cloud Reflex Arena

## Elevator pitch (tagline)
Sixty seconds, one booth, how fast are you? A zero-dependency reflex game for the Cloud9 event floor — hit sky orbs, dodge decoys, ignite FEVER.

## About the project (What it does / Inspiration / How we built it / Challenges / Accomplishments / What we learned / What's next)

### Inspiration
A booth game has one job: a fan in a noisy queue understands it in seconds, plays a fair 60-second run, and walks away wanting one rematch. We designed for that moment — no accounts, no downloads, no network, instant restart for the next fan in line.

### What it does
Six modes share one rule — hit glowing sky orbs, dodge the spiky magenta decoys (✕):
- **Practice 15s** with a 10-second tutorial card (no leaderboard pressure)
- **Chill** — bigger orbs for first-timers
- **Classic 60s** — the booth standard
- **Sprint 30s** — keeps the queue moving
- **Pro** — small orbs, dense decoys
- **Daily Challenge** — a seeded orb sequence that is identical for everyone that day, so rematches are provably fair

Golden orbs pay +250, decoys cost −150, and letting a decoy fade never breaks your combo — dodging is skill. Chain ×10 to ignite FEVER ×2 (×20 for ×3), ride two "cloud rush" orb-rain comeback windows, and hold your nerve through the final-10-seconds tension state. Runs end with a rank, a stats grid (accuracy, best combo, average/fastest reaction), nine unlockable achievements, a per-mode local top-10 leaderboard, and a shareable result card (copyable text or a downloadable 1200×630 PNG).

### How we built it
Pure HTML/CSS/JavaScript with zero dependencies and zero external assets — it runs offline after first load, which matters on event-floor Wi-Fi. All scoring, difficulty-ramp, fever/rush, spawn, achievement, and anti-cheat logic lives in a pure module (`web/game-logic.js`) shared by the browser and Node, so game balance is unit-tested (655 checks), not vibes. The canvas renderer layers an aurora sky, drifting clouds, particle bursts, floating score popups, and screen shake; sound is synthesized live with WebAudio (combo-pitched hits, fever jingles), so there are no audio files. Rank thresholds were calibrated with a player simulation across skill levels, then set a notch forgiving for real booth conditions.

### Challenges we ran into
Making 60 seconds feel deep without making it confusing: FEVER multipliers, rush windows, and decoys all had to read instantly at a glance. Fairness was the other half — the Daily Challenge needed a seeded RNG so every player faces the same orb sequence, and the leaderboard needed a score-sanity check (theoretical score ceiling, human hit-rate ceiling, repeated sub-70ms reactions) that flags edited scores without ever punishing a real pro. Accessibility on a booth floor meant full keyboard play (number badges 1–9), aria-live announcements, a reduced-motion toggle, and a layout that holds down to 390px phones.

### Accomplishments that we're proud of
A complete booth loop — attract mode, countdown, six modes, achievements, leaderboards, share cards — in a single static page with no build step. The whole run lifecycle is verified headlessly, and the difficulty ramp (spawn 950→400ms, orb life 1600→850ms) was tuned by simulation rather than guessed.

### What we learned
Splitting pure logic from rendering pays for itself immediately: every balance change became a testable function. We also learned that forgiving design (a fading decoy keeps your combo) makes players braver and scores higher — tension should come from the clock, not from punishment.

### What's next
A shared daily leaderboard so the whole event floor chases the same seeded run, and — if the booth wants it — a shared daily leaderboard so the whole event floor chases the same seeded run.

## Built with
JavaScript, HTML5 Canvas, WebAudio API, CSS — zero dependencies, no build step.
JetBrains tools: IntelliJ IDEA 2024.2.4 — opened the project (.idea/ module), ran Inspect Code (whole project), fixed the redundant local variable and cached repeated DOM lookups in web/app.js (editor warnings 19→5), fixed the .idea module root macro, and ran the 655-check test suite in the IDE terminal. Screenshots in submission/screenshots/. Junie and JetBrains Air were not used.

## Try it out / links
- Demo: https://xiaoyao-888-coder.github.io/ninth-cloud-reflex-arena/
- GitHub repo: https://github.com/xiaoyao-888-coder/ninth-cloud-reflex-arena (MIT)
- Video (<3 min): [已定稿 2027-01-01：76 秒 Classic 完整一局（S 级 27,000 分、最佳连击 ×26），成片 workspace/proactivity/2026-12-29-jetbrains-demo/ninth-cloud-demo-final.mp4（响度优化版），上传包 submission/youtube-upload-pack.md；已上传公开 https://youtu.be/jRUvj_a2vd0（2027-01-01，频道 yao xiao @yaoxiao-d5m3u，自定义封面已上）]

## Bonus: Best AI-Powered Workflow Story
见仓库 AI_SHOWCASE.md（诚实口径：区分 AI 助手与 JetBrains 工具的实际使用，JetBrains 会话完成后补真实 diff 与截图）。

---

## 提交前清单（只差 IDE 抛光证据与上传提交）
1. [x] 建公开 GitHub 仓库（xiaoyao-888-coder）并推送 — 2026-12-22 完成
2. [x] 部署 demo（GitHub Pages）拿到链接 — 2026-12-22 上线，实测可打开
3. [x] JetBrains IDE 抛光 — 2027-01-01 本地 IntelliJ IDEA 2024.2.4 完成，截图 submission/screenshots/
4. [x] 录 <3 分钟视频 — 2026-12-29 完成（76 秒成片已备，见上）
5. [x] 视频已上传公开 https://youtu.be/jRUvj_a2vd0，Devpost 草稿已保存；待补 Additional info 后提交
