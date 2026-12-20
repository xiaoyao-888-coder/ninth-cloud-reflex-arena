// Ninth Cloud Reflex Arena — pure game logic (shared by browser + tests)
(function (root) {
  'use strict';
  const DURATION_MS = 60000;
  function difficultyAt(elapsedMs) {
    const t = Math.min(1, Math.max(0, elapsedMs / DURATION_MS));
    return {
      spawnIntervalMs: Math.round(950 - 550 * t),      // 950 -> 400
      targetLifeMs: Math.round(1600 - 750 * t),        // 1600 -> 850
      radius: Math.round(46 - 16 * t),                  // 46 -> 30
      goldenChance: 0.08 + 0.07 * t,
    };
  }
  function scoreHit(kind, combo, reactionMs) {
    const base = kind === 'golden' ? 250 : kind === 'decoy' ? -150 : 100;
    if (base < 0) return base;
    const speedBonus = reactionMs < 350 ? 50 : reactionMs < 600 ? 25 : 0;
    const comboBonus = Math.min(combo, 20) * 5;
    return base + speedBonus + comboBonus;
  }
  function rankFor(score) {
    if (score >= 9000) return 'S — Booth Legend';
    if (score >= 6500) return 'A — Pro Reflexes';
    if (score >= 4200) return 'B — Ranked Ready';
    if (score >= 2200) return 'C — Warming Up';
    return 'D — Keep Practicing';
  }
  function nextCombo(combo, event) {
    if (event === 'hit') return combo + 1;
    return 0; // miss, decoy, expire all break combo
  }
  function accuracy(hits, shots) { return shots === 0 ? 0 : hits / shots; }
  function spawnPosition(rng, w, h, r, margin) {
    margin = margin == null ? 12 : margin;
    return {
      x: margin + r + rng() * Math.max(1, w - 2 * (margin + r)),
      y: margin + r + rng() * Math.max(1, h - 2 * (margin + r)),
    };
  }
  const api = { DURATION_MS, difficultyAt, scoreHit, rankFor, nextCombo, accuracy, spawnPosition };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GameLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
