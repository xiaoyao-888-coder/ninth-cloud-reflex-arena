const assert = require('assert');
const L = require('../web/game-logic.js');
let checks = 0;
const eq = (a, b, msg) => { assert.strictEqual(a, b, msg); checks++; };
const ok = (v, msg) => { assert(v, msg); checks++; };

// difficulty ramps monotonically
const a = L.difficultyAt(0), b = L.difficultyAt(30000), c = L.difficultyAt(60000);
ok(a.spawnIntervalMs > b.spawnIntervalMs && b.spawnIntervalMs > c.spawnIntervalMs);
ok(a.radius > c.radius && a.targetLifeMs > c.targetLifeMs);
ok(a.decoyChance < c.decoyChance && a.goldenChance < c.goldenChance);
eq(L.difficultyAt(-5000).spawnIntervalMs, a.spawnIntervalMs); // clamped
eq(L.difficultyAt(999999).spawnIntervalMs, c.spawnIntervalMs);

// scoring basics
eq(L.scoreHit('decoy', 10, 200), -150);
ok(L.scoreHit('golden', 0, 900) > L.scoreHit('sky', 0, 900));
ok(L.scoreHit('sky', 0, 200) > L.scoreHit('sky', 0, 900)); // speed bonus
eq(L.scoreHit('sky', 0, 349), 150);  // +50 under 350ms
eq(L.scoreHit('sky', 0, 350), 125);  // +25 under 600ms
eq(L.scoreHit('sky', 0, 600), 100);

// fever / multiplier
eq(L.feverTier(0), 0); eq(L.feverTier(9), 0);
eq(L.feverTier(10), 1); eq(L.feverTier(19), 1);
eq(L.feverTier(20), 2); eq(L.feverTier(99), 2);
eq(L.multiplierFor(0), 1); eq(L.multiplierFor(10), 2); eq(L.multiplierFor(20), 3);
eq(L.nextFeverAt(0), 10); eq(L.nextFeverAt(10), 20); eq(L.nextFeverAt(20), null);
// fever multiplies the whole hit (base + speed + combo bonus)
eq(L.scoreHit('sky', 10, 900), (100 + 50) * 2);
eq(L.scoreHit('golden', 20, 200), (250 + 50 + 100) * 3);
// ...but never the decoy penalty, and explicit multiplier overrides
eq(L.scoreHit('decoy', 25, 100), -150);
eq(L.scoreHit('sky', 0, 900, 1), 100);
eq(L.scoreHit('sky', 99, 900), L.scoreHit('sky', 20, 900)); // combo bonus capped

// combo transitions, incl. the decoy-expire fairness rule
eq(L.nextCombo(5, 'hit'), 6);
eq(L.nextCombo(5, 'miss'), 0);
eq(L.nextCombo(5, 'decoy'), 0);
eq(L.nextCombo(5, 'expire'), 0);
eq(L.nextCombo(5, 'expire-decoy'), 5); // dodging a decoy keeps the combo

// accuracy + ranks (fever-era thresholds)
eq(L.accuracy(3, 4), 0.75);
eq(L.accuracy(0, 0), 0);
ok(L.rankFor(22000).startsWith('S') && L.rankFor(21999).startsWith('A'));
ok(L.rankFor(15000).startsWith('A') && L.rankFor(9500).startsWith('B'));
ok(L.rankFor(4500).startsWith('C') && L.rankFor(4499).startsWith('D'));
ok(L.rankFor(0).startsWith('D'));

// spawn inside bounds
for (let i = 0; i < 500; i++) {
  const p = L.spawnPosition(Math.random, 960, 540, 40);
  ok(p.x >= 40 && p.x <= 920 && p.y >= 40 && p.y <= 500);
}

// cloud-rush windows
eq(L.rushAt(0).active, false);
eq(L.rushAt(19999).active, false);
eq(L.rushAt(20000).active, true);
eq(L.rushAt(24999).active, true);
eq(L.rushAt(25000).active, false);
eq(L.rushAt(42000).active, true);
eq(L.rushAt(47000).active, false);
eq(L.rushAt(60000).nextInMs, null);
eq(L.rushAt(10000).nextInMs, 10000);
eq(L.rushAt(22000).endsInMs, 3000);
const calm = L.effectiveDifficulty(10000), rush = L.effectiveDifficulty(22000);
eq(calm.spawnIntervalMs, L.difficultyAt(10000).spawnIntervalMs); // untouched outside rush
ok(rush.spawnIntervalMs < L.difficultyAt(22000).spawnIntervalMs);
ok(rush.maxTargets > calm.maxTargets && rush.goldenChance > L.difficultyAt(22000).goldenChance);

// tension window
eq(L.tensionAt(10001), false);
eq(L.tensionAt(10000), true);
eq(L.tensionAt(1), true);
eq(L.tensionAt(0), false);

// keyboard slots
eq(L.slotFor([]), 1);
eq(L.slotFor([1, 2, 4]), 3);
eq(L.slotFor([1, 2, 3, 4, 5, 6, 7, 8, 9]), null);
const tg = [{ slot: 2, kind: 'sky' }, { slot: 5, kind: 'decoy' }];
eq(L.targetBySlot(tg, 5).kind, 'decoy');
eq(L.targetBySlot(tg, 3), null);

// run summary
const s = L.summarizeRun({ score: 16000, hits: 40, shots: 50, bestCombo: 18, reactions: [300, 500, 400], feverHits: 12 });
eq(s.rank, L.rankFor(16000));
eq(s.accuracyPct, 80);
eq(s.avgReactionMs, 400);
eq(s.fastestReactionMs, 300);
eq(s.bestCombo, 18);
eq(s.feverHits, 12);
const empty = L.summarizeRun({ score: 0, hits: 0, shots: 0, bestCombo: 0, reactions: [] });
eq(empty.accuracyPct, 0); eq(empty.avgReactionMs, 0); eq(empty.fastestReactionMs, 0);

console.log(`all tests passed (${checks} checks)`);
