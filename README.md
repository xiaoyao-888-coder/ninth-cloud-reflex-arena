# Ninth Cloud Reflex Arena ☁️

A 60-second reflex mini game built for a Cloud9 event booth — Category 3 (Event Mini Game), Cloud9 × JetBrains **Sky's The Limit** Hackathon 2026.

Fans queue, tap **Start**, and chase glowing sky orbs for 60 seconds. Golden orbs pay +250, magenta decoys cost −150, fast reactions and combos stack bonuses, and difficulty ramps every second. When time expires the booth leaderboard (local, on-device) updates and the next fan steps up — no accounts, no network, no queue friction.

## Play
Open `web/index.html` in any browser, or serve statically:
```bash
python3 -m http.server 8000 --directory web
# http://localhost:8000
```
Mouse, touch, and Space-to-start are supported. Works offline after first load.

## Design for a booth
- **30-second learnability**: one rule ("hit orbs, dodge ✕"), visible score/combo/timer HUD.
- **Queue-friendly**: fixed 60s runs, instant restart, attract overlay between players.
- **Social proof**: persistent local top-10 leaderboard + copyable result card.
- **Fair ramp**: spawn interval 950→400ms, orb life 1600→850ms, radius 46→30px across the minute.

## Architecture
- `web/game-logic.js` — pure, dependency-free scoring/difficulty/spawn logic (browser + Node).
- `web/app.js` — canvas renderer (aurora ribbons, shrinking life-ring timers), pointer input, leaderboard.
- `tests/test_logic.js` — `node tests/test_logic.js` verifies ramp monotonicity, scoring, combo, spawn bounds.

## JetBrains tools
Project is structured for JetBrains IDEs (WebStorm/IntelliJ): `.idea/` module config and `.junie/guidelines.md` are committed as supporting evidence. On registration, entrants receive All Products Pack + AI Ultimate promo codes (5 business days); the final submission will describe the actual IDE/Junie/Air usage during the polish phase — see `AI_SHOWCASE.md` for the honest workflow story. No Riot or Cloud9 trademarked assets are used; all artwork is original canvas drawing.

## License
MIT — see `LICENSE`.
