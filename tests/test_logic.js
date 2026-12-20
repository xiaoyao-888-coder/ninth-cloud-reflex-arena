const assert = require('assert');
const L = require('../web/game-logic.js');
// difficulty ramps monotonically
const a = L.difficultyAt(0), b = L.difficultyAt(30000), c = L.difficultyAt(60000);
assert(a.spawnIntervalMs > b.spawnIntervalMs && b.spawnIntervalMs > c.spawnIntervalMs);
assert(a.radius > c.radius && a.targetLifeMs > c.targetLifeMs);
// scoring
assert.strictEqual(L.scoreHit('decoy', 10, 200), -150);
assert(L.scoreHit('golden', 0, 900) > L.scoreHit('sky', 0, 900));
assert(L.scoreHit('sky', 0, 200) > L.scoreHit('sky', 0, 900)); // speed bonus
assert(L.scoreHit('sky', 20, 900) > L.scoreHit('sky', 0, 900)); // combo bonus capped
assert.strictEqual(L.scoreHit('sky', 99, 900), L.scoreHit('sky', 20, 900));
// combo + accuracy + rank
assert.strictEqual(L.nextCombo(5, 'hit'), 6);
assert.strictEqual(L.nextCombo(5, 'miss'), 0);
assert.strictEqual(L.accuracy(3, 4), 0.75);
assert(L.rankFor(9500).startsWith('S') && L.rankFor(0).startsWith('D'));
// spawn inside bounds
for (let i = 0; i < 500; i++) {
  const p = L.spawnPosition(Math.random, 960, 540, 40);
  assert(p.x >= 40 && p.x <= 920 && p.y >= 40 && p.y <= 500);
}
console.log('all tests passed');
