// Ninth Cloud Reflex Arena — pure game logic (shared by browser + tests)
// No DOM, no timers, no randomness except through injected rng: everything
// here is deterministic and unit-tested in tests/test_logic.js.
(function (root) {
  'use strict';
  const DURATION_MS = 60000;
  const FEVER_COMBO = 10;        // combo >= 10  -> FEVER       (score x2)
  const SUPER_FEVER_COMBO = 20;  // combo >= 20  -> SUPER FEVER (score x3)
  const TENSION_MS = 10000;      // final 10 seconds
  // "Cloud rush" bonus windows: spawns come ~2.2x faster and more orbs fit
  // on screen at once. Two per run, so every player meets at least one.
  const RUSH_WINDOWS = [[20000, 25000], [42000, 47000]];

  function difficultyAt(elapsedMs) {
    const t = Math.min(1, Math.max(0, elapsedMs / DURATION_MS));
    return {
      spawnIntervalMs: Math.round(950 - 550 * t),      // 950 -> 400
      targetLifeMs: Math.round(1600 - 750 * t),        // 1600 -> 850
      radius: Math.round(46 - 16 * t),                  // 46 -> 30
      goldenChance: 0.08 + 0.07 * t,
      decoyChance: 0.16 + 0.06 * t,                    // decoys creep up too
      maxTargets: 6,
    };
  }

  // Fever tier for a combo: 0 = none, 1 = fever (x2), 2 = super fever (x3).
  function feverTier(combo) {
    if (combo >= SUPER_FEVER_COMBO) return 2;
    if (combo >= FEVER_COMBO) return 1;
    return 0;
  }
  function multiplierFor(combo) { return 1 + feverTier(combo); }
  // Combo needed for the next fever tier (null at max) — drives the HUD meter.
  function nextFeverAt(combo) {
    if (combo < FEVER_COMBO) return FEVER_COMBO;
    if (combo < SUPER_FEVER_COMBO) return SUPER_FEVER_COMBO;
    return null;
  }

  function scoreHit(kind, combo, reactionMs, multiplier) {
    const base = kind === 'golden' ? 250 : kind === 'decoy' ? -150 : 100;
    if (base < 0) return base; // decoy penalty is never multiplied: fair
    const speedBonus = reactionMs < 350 ? 50 : reactionMs < 600 ? 25 : 0;
    const comboBonus = Math.min(combo, 20) * 5;
    const mult = multiplier == null ? multiplierFor(combo) : multiplier;
    return (base + speedBonus + comboBonus) * mult;
  }

  // Thresholds recalibrated for fever multipliers via player simulation
  // (first-timer median ~3.8k, casual ~12k, strong ~29k, pro ~45k), then
  // set a notch forgiving because real booth players pay visual-search cost
  // the simulation does not.
  function rankFor(score) {
    if (score >= 22000) return 'S — Booth Legend';
    if (score >= 15000) return 'A — Pro Reflexes';
    if (score >= 9500) return 'B — Ranked Ready';
    if (score >= 4500) return 'C — Warming Up';
    return 'D — Keep Practicing';
  }

  function nextCombo(combo, event) {
    if (event === 'hit') return combo + 1;
    // Letting a decoy fade is good play — it must not break the combo.
    if (event === 'expire-decoy') return combo;
    return 0; // miss, decoy hit, sky/golden expire all break combo
  }

  function accuracy(hits, shots) { return shots === 0 ? 0 : hits / shots; }

  function spawnPosition(rng, w, h, r, margin) {
    margin = margin == null ? 12 : margin;
    return {
      x: margin + r + rng() * Math.max(1, w - 2 * (margin + r)),
      y: margin + r + rng() * Math.max(1, h - 2 * (margin + r)),
    };
  }

  // Cloud-rush state at a point in the run.
  function rushAt(elapsedMs) {
    for (const [from, to] of RUSH_WINDOWS) {
      if (elapsedMs >= from && elapsedMs < to) {
        return { active: true, endsInMs: to - elapsedMs, nextInMs: null };
      }
      if (elapsedMs < from) {
        return { active: false, endsInMs: null, nextInMs: from - elapsedMs };
      }
    }
    return { active: false, endsInMs: null, nextInMs: null };
  }
  // Difficulty with the rush window applied: faster spawns, fuller screen,
  // slightly longer-lived orbs so the rush feels generous, not chaotic.
  function effectiveDifficulty(elapsedMs) {
    const d = difficultyAt(elapsedMs);
    if (!rushAt(elapsedMs).active) return d;
    return {
      ...d,
      spawnIntervalMs: Math.round(d.spawnIntervalMs * 0.45),
      targetLifeMs: Math.round(d.targetLifeMs * 1.15),
      goldenChance: d.goldenChance + 0.05,
      maxTargets: 9,
    };
  }

  function tensionAt(remainMs) { return remainMs > 0 && remainMs <= TENSION_MS; }

  // Keyboard play: every orb carries a number badge 1-9 (smallest free slot).
  function slotFor(usedSlots) {
    for (let s = 1; s <= 9; s++) if (!usedSlots.includes(s)) return s;
    return null;
  }
  function targetBySlot(targets, slot) {
    return targets.find(t => t.slot === slot) || null;
  }

  // End-of-run summary shown on the results overlay / result card.
  function summarizeRun(run) {
    const reactions = run.reactions || [];
    const avg = reactions.length
      ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length) : 0;
    const fastest = reactions.length ? Math.round(Math.min(...reactions)) : 0;
    return {
      score: run.score,
      rank: rankFor(run.score),
      accuracyPct: Math.round(accuracy(run.hits, run.shots) * 100),
      hits: run.hits,
      shots: run.shots,
      bestCombo: run.bestCombo,
      avgReactionMs: avg,
      fastestReactionMs: fastest,
      feverHits: run.feverHits || 0,
    };
  }

  const api = {
    DURATION_MS, FEVER_COMBO, SUPER_FEVER_COMBO, TENSION_MS, RUSH_WINDOWS,
    difficultyAt, effectiveDifficulty, scoreHit, rankFor, nextCombo,
    accuracy, spawnPosition, feverTier, multiplierFor, nextFeverAt,
    rushAt, tensionAt, slotFor, targetBySlot, summarizeRun,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GameLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
