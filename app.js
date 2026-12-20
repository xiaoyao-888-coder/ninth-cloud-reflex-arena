'use strict';
const L = window.GameLogic;
const cv = document.getElementById('stage'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
let targets = [], running = false, startAt = 0, lastSpawn = 0, raf = 0;
let score = 0, combo = 0, hits = 0, shots = 0, bestCombo = 0, reactions = [];
const COLORS = { sky: ['#7dd3fc', '#0284c7'], golden: ['#fde68a', '#d97706'], decoy: ['#f9a8d4', '#be185d'] };

function draw(now) {
  ctx.clearRect(0, 0, cv.width, cv.height);
  // aurora ribbons
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    for (let x = 0; x <= cv.width; x += 24) ctx.lineTo(x, 90 + i * 150 + Math.sin(x / 140 + now / 900 + i) * 26);
    ctx.strokeStyle = ['#38bdf833', '#a78bfa33', '#f472b633'][i]; ctx.lineWidth = 34; ctx.stroke();
  }
  for (const t of targets) {
    const age = now - t.born, life = 1 - age / t.life;
    const r = t.r * (0.75 + 0.25 * Math.min(1, age / 120));
    const g = ctx.createRadialGradient(t.x - r / 3, t.y - r / 3, 2, t.x, t.y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, COLORS[t.kind][0]); g.addColorStop(1, COLORS[t.kind][1]);
    ctx.globalAlpha = Math.max(0.15, life); ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(t.x, t.y, r + 4, -Math.PI / 2, -Math.PI / 2 + 7 * life); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(r * 0.8)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t.kind === 'golden' ? '★' : t.kind === 'decoy' ? '✕' : '☁', t.x, t.y + 1);
  }
}
function spawn(now, elapsed) {
  const d = L.difficultyAt(elapsed);
  const roll = Math.random();
  const kind = roll < d.goldenChance ? 'golden' : roll < d.goldenChance + 0.18 ? 'decoy' : 'sky';
  const p = L.spawnPosition(Math.random, cv.width, cv.height, d.radius);
  targets.push({ ...p, r: d.radius, kind, born: now, life: d.targetLifeMs });
}
function hud(remain) { $('score').textContent = score; $('combo').textContent = '×' + combo; $('time').textContent = Math.max(0, remain / 1000).toFixed(1); }
function loop(now) {
  if (!running) return;
  const elapsed = now - startAt, remain = L.DURATION_MS - elapsed;
  if (remain <= 0) return finish();
  const d = L.difficultyAt(elapsed);
  if (now - lastSpawn >= d.spawnIntervalMs && targets.length < 6) { spawn(now, elapsed); lastSpawn = now; }
  const before = targets.length;
  targets = targets.filter(t => now - t.born < t.life);
  if (targets.length < before) combo = L.nextCombo(combo, 'expire');
  draw(now); hud(remain); raf = requestAnimationFrame(loop);
}
function start() {
  targets = []; score = combo = hits = shots = bestCombo = 0; reactions = [];
  running = true; startAt = performance.now(); lastSpawn = 0;
  $('overlay').classList.add('hidden'); raf = requestAnimationFrame(loop);
}
function board() { try { return JSON.parse(localStorage.getItem('ncra-board') || '[]'); } catch { return []; } }
function renderBoard() {
  const b = board();
  $('board').innerHTML = b.length ? b.map(e => `<li><b>${e.name}</b> — ${e.score} <span class="muted">${e.rank}</span></li>`).join('') : '<li class="muted">No scores yet — be the first.</li>';
}
function finish() {
  running = false; cancelAnimationFrame(raf); targets = []; draw(performance.now()); hud(0);
  const name = ($('player').value || 'Anonymous').slice(0, 16);
  const rank = L.rankFor(score), acc = Math.round(L.accuracy(hits, shots) * 100);
  const avg = reactions.length ? Math.round(reactions.reduce((a, b) => a + b, 0) / reactions.length) : 0;
  const b = board(); b.push({ name, score, rank }); b.sort((a, c) => c.score - a.score);
  localStorage.setItem('ncra-board', JSON.stringify(b.slice(0, 10))); renderBoard();
  $('ov-title').textContent = `${rank} · ${score} pts`;
  $('ov-text').textContent = `${name}: accuracy ${acc}%, best combo ×${bestCombo}, avg reaction ${avg}ms. Next fan, step up!`;
  $('start').textContent = '▶ Play again';
  $('overlay').classList.remove('hidden');
  $('last').textContent = `${name} scored ${score} (${rank}), ${acc}% accuracy, best combo ×${bestCombo}.`;
  $('share').disabled = false;
  $('share').onclick = () => navigator.clipboard.writeText(`☁️ Ninth Cloud Reflex Arena — ${name}: ${score} pts, ${rank}, ${acc}% accuracy, best combo ×${bestCombo}. Can you beat it at the Cloud9 booth?`);
}
cv.addEventListener('pointerdown', e => {
  if (!running) return;
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * cv.width / rect.width, y = (e.clientY - rect.top) * cv.height / rect.height;
  shots++;
  const now = performance.now();
  const hit = [...targets].reverse().find(t => Math.hypot(t.x - x, t.y - y) <= t.r + 6);
  if (!hit) { combo = L.nextCombo(combo, 'miss'); return; }
  targets = targets.filter(t => t !== hit);
  const reaction = now - hit.born;
  score = Math.max(0, score + L.scoreHit(hit.kind, combo, reaction));
  if (hit.kind === 'decoy') combo = L.nextCombo(combo, 'decoy');
  else { hits++; reactions.push(reaction); combo = L.nextCombo(combo, 'hit'); bestCombo = Math.max(bestCombo, combo); }
});
$('start').addEventListener('click', start);
addEventListener('keydown', e => { if (e.code === 'Space' && !running) { e.preventDefault(); start(); } });
renderBoard(); draw(performance.now());
