# AI-Powered Workflow Story — Ninth Cloud Reflex Arena

*Bonus prize entry (Best AI-Powered Workflow Story). Draft — finalize with real screenshots after JetBrains promo codes arrive.*

## The challenge
Build a booth-ready mini game solo, in parallel with final exams and three other hackathons, before a hard January deadline. The game had to be instantly understandable in a noisy event hall, fair across a 60-second run, and demonstrably working in a 3-minute video.

## How AI accelerated the build
1. **Rules-first scoping**: AI read the official rules and category blueprints, then compared win probability across VALORANT scouting, LoL scouting, and Event Mini Game. Category 3 won: no GRID data dependency, judges include Cloud9's events team, and a playable demo beats a dashboard in a 3-minute video.
2. **Logic/renderer split**: AI proposed extracting all scoring, difficulty-ramp, combo, and spawn math into a pure module (`web/game-logic.js`) shared by the browser and Node tests — so game balance is unit-tested, not vibes.
3. **Balance by simulation**: difficulty curves (spawn 950→400ms, orb life 1600→850ms) were tuned against score-rank thresholds so an S-rank (≥22,000 in Classic) is hard but reachable.
4. **Polish pass (2026-12-20)**: an AI coding assistant (not a JetBrains tool — see below) shipped the juice/depth/accessibility pass: particle bursts, floating score popups, FEVER ×2/×3 combo multipliers, cloud-rush bonus windows, final-10s tension state, synthesized WebAudio sound with mute, full keyboard play (number badges 1–9), pause-on-tab-hide, aria-live announcements, reduced-motion support, and a results stats grid. Rank thresholds were recalibrated with a player simulation (first-timer/casual/strong/pro profiles) rather than guessed, and the whole run lifecycle was verified headlessly with a DOM-stub harness playing a full 60-second game. All new balance logic landed in the pure module with unit tests.
5. **JetBrains workflow**: the repo carries `.idea/` WebStorm/IntelliJ module config and `.junie/guidelines.md` so Junie/Air sessions inherit project constraints (no build step, aurora theme, original assets only). After registration promo codes arrive, a further pass (refactors, test generation, code review) runs in a JetBrains IDE with Junie/Air, and this file will be updated with that session's real diffs and screenshots.

## What AI did not do
No generated artwork impersonating Riot/Cloud9 IP; all visuals are original canvas gradients. No fake usage claims: tool usage described here is limited to what was actually used, and the JetBrains IDE polish session will be documented when it happens.
