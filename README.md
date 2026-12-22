# Ninth Cloud Reflex Arena ☁️

A 60-second reflex mini game built for a Cloud9 event booth — Category 3 (Event Mini Game), Cloud9 × JetBrains **Sky's The Limit** Hackathon 2026.

Fans queue, pick a mode, tap **Start**, and chase glowing sky orbs. Six modes share one rule:
**Practice 15s** (10-second tutorial, no leaderboard), **Chill** (bigger orbs for first-timers),
**Classic 60s** (booth standard), **Sprint 30s** (queue moves faster), **Pro** (small orbs, dense
decoys), and a **Daily Challenge** whose seeded orb sequence is identical for everyone that day —
a fair rematch. Rank thresholds scale per mode. Golden orbs pay +250, spiky magenta decoys cost −150, fast reactions and combos stack bonuses, and difficulty ramps every second. Chain a ×10 combo to ignite **FEVER ×2** (×20 for ×3), ride the **cloud rush** orb-rain at 0:20 and 0:42, and hold your nerve through the tense final 10 seconds. When time expires the booth leaderboard (local, on-device) updates and the next fan steps up — no accounts, no network, no queue friction.

## Play
**▶ Play online:** https://xiaoyao-888-coder.github.io/ninth-cloud-reflex-arena/

Or open `web/index.html` in any browser, or serve statically:
```bash
python3 -m http.server 8000 --directory web
# http://localhost:8000
```
- **Mouse / touch**: click or tap orbs. **Keyboard**: `Space` start, `1`–`9` hit the orb wearing that number badge, `P` pause, `R` restart, `M` mute. Reduced-motion can be toggled in the header (🌙) and persists.
- Sound is synthesized live with WebAudio (combo-pitched hits, fever jingles, rush whoosh) — no audio files, mutable, starts only after your first tap/keypress.
- Works offline after first load; zero dependencies, zero external assets, no build step.
- Accessible: aria-live announcements (fever, rush, final 10s, result), visible focus rings, `prefers-reduced-motion` respected (no shake, calmer particles/aurora), layout holds down to 390px phones. The game auto-pauses if the tab is hidden.

## Design for a booth
- **30-second learnability**: one rule ("hit orbs, dodge ✕"), visible score/combo/timer HUD with a fever meter, 3-2-1 countdown so hands are ready.
- **Queue-friendly**: fixed 60s runs, instant restart, animated attract mode between players.
- **Depth in 60 seconds**: FEVER multipliers reward streaks, cloud-rush windows create two comeback moments per run, letting a decoy fade never breaks your combo (dodging is skill), final-10s tension state.
- **Social proof**: persistent per-mode local top-10 leaderboards, new-record callout, end-of-run stats grid (accuracy, best combo, avg/fastest reaction, fever/golden hits), copyable result card **and a downloadable 1200×630 result PNG** for sharing.
- **Achievements**: nine device-local badges (First/Super Fever, Sharpshooter, Lightning Hands, Golden Touch, Clean Hands, Booth Legend, Daily Challenger…) unlock with a banner and persist across modes.
- **Score sanity**: a pure `validateRun` check (theoretical score ceiling, human hit-rate ceiling, repeated sub-70ms reactions) flags edited/flooded scores and keeps them off the leaderboard — generous enough never to punish real pros.
- **Fair ramp**: spawn interval 950→400ms, orb life 1600→850ms, radius 46→30px, decoy share 16%→22% across the minute. Rank thresholds (S ≥ 22,000) were calibrated with a player simulation across skill levels, then set a notch forgiving for real booth conditions.

## Architecture
- `web/game-logic.js` — pure, dependency-free scoring/difficulty/fever/rush/slot/summary logic (browser + Node).
- `web/app.js` — canvas renderer (layered aurora, drifting clouds, particle bursts, floating score popups, screen shake, decoy flash), WebAudio sound engine, pointer + keyboard input, pause/visibility handling, leaderboard.
- `web/index.html` / `web/style.css` — semantic page, aurora theme, responsive + reduced-motion styles.
- `tests/test_logic.js` — `node tests/test_logic.js` (655 checks) verifies ramp monotonicity, scoring, fever tiers, rush windows, keyboard slots, combo rules, spawn bounds, run summary, mode tuning, seeded daily RNG determinism, achievements, anti-cheat validation, leaderboard merge/sanitisation, share text.

## JetBrains tools
Project is structured for JetBrains IDEs (WebStorm/IntelliJ): `.idea/` module config and `.junie/guidelines.md` are committed as supporting evidence. On registration, entrants receive All Products Pack + AI Ultimate promo codes (5 business days); the final submission will describe the actual IDE/Junie/Air usage during the polish phase — see `AI_SHOWCASE.md` for the honest workflow story. No Riot or Cloud9 trademarked assets are used; all artwork is original canvas drawing.

## License
MIT — see `LICENSE`.
