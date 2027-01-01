'use strict';
/* Ninth Cloud Reflex Arena — renderer, input, sound.
   All scoring/balance math lives in game-logic.js (pure + unit-tested);
   this file is presentation and state only. No assets, no network. */
const L = window.GameLogic;
const cv = document.getElementById('stage'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);
const W = cv.width, H = cv.height;
let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
try{const rm=localStorage.getItem('ncra-motion');if(rm)reducedMotion=rm==='reduced';}catch(e){}
const COLORS = {
  sky:    { hi: '#bae6fd', mid: '#38bdf8', lo: '#0369a1', glow: '#38bdf8', glyph: '☁' },
  golden: { hi: '#fef3c7', mid: '#fbbf24', lo: '#b45309', glow: '#f59e0b', glyph: '★' },
  decoy:  { hi: '#fbcfe8', mid: '#ec4899', lo: '#9d174d', glow: '#ec4899', glyph: '✕' },
};

// ---------- state ----------
let state = 'idle';           // idle | countdown | running | paused
let targets = [], particles = [], floaters = [], rings = [];
let score = 0, combo = 0, hits = 0, shots = 0, bestCombo = 0, feverHits = 0;
let reactions = [], startAt = 0, lastSpawn = 0, cdStart = 0, pausedAt = 0;
let shake = 0, flash = null, wasRush = false, lastTickSec = -1, lastMilestone = 0;
let lastSummary = null, lastName = '';
let modeId='classic'; try{modeId=localStorage.getItem('ncra-mode')||'classic';}catch(e){}
if(!L.MODES[modeId])modeId='classic';
let runRng=Math.random, goldenHits=0, decoyHits=0, strikeTimes=[];
const mode=()=>L.modeById(modeId);
const durationMs=()=>mode().durationMs;

// ---------- sound (WebAudio oscillators only, no audio files) ----------
let audio = null, master = null;
let muted = false;
try { muted = localStorage.getItem('ncra-muted') === '1'; } catch (e) { /* private mode */ }
function ensureAudio() {
  if (audio) { if (audio.state === 'suspended') audio.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio = new AC();
  master = audio.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(audio.destination);
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (!audio || muted) return;
  const t0 = audio.currentTime + (delay || 0);
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, freq, vol) {
  if (!audio || muted) return;
  const n = Math.floor(audio.sampleRate * dur);
  const buf = audio.createBuffer(1, n, audio.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = audio.createBufferSource(); src.buffer = buf;
  const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = audio.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
const PENTA = [0, 2, 4, 7, 9];
function sfxHit(comboNow, golden) {
  const step = PENTA[comboNow % 5] + 12 * Math.min(2, Math.floor(comboNow / 5));
  const f = 523.25 * Math.pow(2, step / 12);
  tone(f, 0.16, 'triangle', 0.28);
  tone(f * 2, 0.1, 'sine', 0.1);
  if (golden) [784, 988, 1319].forEach((g, i) => tone(g, 0.22, 'triangle', 0.22, null, i * 0.06));
}
const sfx = {
  miss: () => tone(160, 0.12, 'sine', 0.12, 90),
  decoy: () => { tone(220, 0.3, 'sawtooth', 0.22, 70); noiseBurst(0.18, 900, 0.12); },
  fever: tier => [523, 659, 784, 1047].slice(0, 2 + tier)
    .forEach((f, i) => tone(f, 0.24, 'triangle', 0.26, null, i * 0.07)),
  rush: () => { noiseBurst(0.7, 1400, 0.16); tone(392, 0.5, 'sine', 0.12, 784); },
  tick: () => tone(880, 0.07, 'square', 0.08),
  count: go => tone(go ? 1047 : 587, go ? 0.35 : 0.14, 'triangle', 0.25),
  finish: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.24, null, i * 0.11)),
};
function setMuted(m) {
  muted = m;
  try { localStorage.setItem('ncra-muted', m ? '1' : '0'); } catch (e) { /* ignore */ }
  if (master) master.gain.value = m ? 0 : 0.5;
  const muteBtn = $('mute');
  muteBtn.textContent = m ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(m));
}

// ---------- helpers ----------
function announce(msg) { $('live').textContent = msg; }
let bannerTimer = 0;
function banner(text, cls, ms) {
  const b = $('banner');
  b.textContent = text;
  b.className = cls || '';
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.add('hidden'), ms || 1400);
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const easeOutBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

// ---------- background scenery (pre-generated, original canvas art) ----------
const stars = Array.from({ length: 110 }, () => ({
  x: Math.random() * W, y: Math.random() * H * 0.85,
  r: 0.6 + Math.random() * 1.7, ph: Math.random() * 7,
}));
const clouds = Array.from({ length: 9 }, (_, i) => ({
  x: Math.random() * W, y: 40 + Math.random() * (H - 80),
  s: 46 + Math.random() * 90, v: 4 + Math.random() * 10, a: 0.05 + Math.random() * 0.08, i,
}));
const attract = Array.from({ length: 7 }, (_, i) => ({
  x: Math.random() * W, y: Math.random() * H, r: 26 + Math.random() * 22,
  vx: (Math.random() - 0.5) * 26, vy: (Math.random() - 0.5) * 18,
  kind: i === 3 ? 'golden' : i === 5 ? 'decoy' : 'sky', ph: Math.random() * 7,
}));
const bgGrad = ctx.createLinearGradient(0, 0, W * 0.4, H);
bgGrad.addColorStop(0, '#241b52'); bgGrad.addColorStop(0.52, '#0c4a6e'); bgGrad.addColorStop(1, '#581c63');

function drawBackground(now, fever, rush, tension) {
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);
  const t = reducedMotion ? 0 : now;
  // stars
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t / 700 + s.ph));
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // aurora ribbons: wide soft band + bright core, hotter in fever
  const ribbons = [
    ['#22d3ee', 86], ['#a78bfa', 218], ['#f472b6', 356], ['#34d399', 468],
  ];
  ribbons.forEach(([color, baseY], i) => {
    const amp = 24 + fever * 10, speed = 900 - fever * 160;
    for (const [width, alpha] of [[46, 0.13 + fever * 0.05], [13, 0.2 + fever * 0.08]]) {
      ctx.beginPath();
      for (let x = -20; x <= W + 20; x += 22) {
        const y = baseY + Math.sin(x / 150 + t / speed + i * 1.7) * amp
                        + Math.sin(x / 61 - t / (speed * 1.6) + i) * 7;
        x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color; ctx.globalAlpha = alpha;
      ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  // drifting cloud blobs
  for (const c of clouds) {
    const x = ((c.x + (reducedMotion ? 0 : now / 1000 * c.v)) % (W + 260)) - 130;
    ctx.fillStyle = `rgba(224,242,254,${c.a})`;
    for (const [dx, dy, s] of [[0, 0, 1], [-0.55, 0.14, 0.68], [0.55, 0.16, 0.74], [0.1, -0.3, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * c.s, c.y + dy * c.s, c.s * s, c.s * s * 0.42, 0, 0, 7);
      ctx.fill();
    }
  }
  // cloud-rush rain streaks
  if (rush && !reducedMotion) {
    ctx.strokeStyle = 'rgba(186,230,253,0.5)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 34; i++) {
      const x = ((i * 173 + now * 0.55) % (W + 80)) - 40;
      const y = ((i * 311 + now * 0.9) % (H + 60)) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26);
    }
    ctx.stroke();
  }
  // tension vignette pulses in the final seconds
  if (tension) {
    const pulse = reducedMotion ? 0.32 : 0.26 + 0.16 * Math.sin(now / 160);
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.95);
    g.addColorStop(0, 'rgba(239,68,68,0)');
    g.addColorStop(1, `rgba(220,38,38,${pulse})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}

function drawOrb(x, y, r, kind, alpha, now, slot, lifeFrac) {
  const c = COLORS[kind];
  ctx.save();
  ctx.globalAlpha = alpha;
  if (kind === 'golden' && !reducedMotion) { // rotating rays
    ctx.save(); ctx.translate(x, y); ctx.rotate(now / 1400);
    ctx.fillStyle = 'rgba(251,191,36,0.35)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(r * 1.05, -r * 0.13); ctx.lineTo(r * 1.62, 0); ctx.lineTo(r * 1.05, r * 0.13);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.shadowColor = c.glow;
  ctx.shadowBlur = 22;
  const g = ctx.createRadialGradient(x - r / 3, y - r / 3, 2, x, y, r * 1.15);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, c.hi);
  g.addColorStop(0.72, c.mid); g.addColorStop(1, c.lo);
  ctx.fillStyle = g;
  ctx.beginPath();
  if (kind === 'decoy') { // spiky silhouette: readable even without colour
    const rot = reducedMotion ? 0 : now / 2600;
    for (let i = 0; i < 24; i++) {
      const ang = rot + i * Math.PI / 12;
      const rr = i % 2 ? r * 0.8 : r * 1.12;
      const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else {
    ctx.arc(x, y, r, 0, 7);
  }
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = kind === 'golden' ? '#78350f' : '#ffffff';
  ctx.font = `bold ${Math.round(r * 0.82)}px system-ui`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.glyph, x, y + 1);
  if (lifeFrac != null) { // shrinking life ring
    ctx.strokeStyle = lifeFrac < 0.3 ? '#fca5a5' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, lifeFrac));
    ctx.stroke();
  }
  if (slot != null) { // keyboard badge
    const bx = x + r * 0.78, by = y - r * 0.78;
    ctx.fillStyle = 'rgba(15,15,40,0.88)';
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(bx, by, 12, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui';
    ctx.fillText(String(slot), bx, by + 0.5);
  }
  ctx.restore();
}

function burst(x, y, color, n, power) {
  if (reducedMotion) n = Math.ceil(n / 4);
  if (particles.length > 260) n = Math.min(n, 6); // perf guard on booth hardware
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = (0.25 + Math.random()) * (power || 240);
    particles.push({
      x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60,
      born: performance.now(), life: 420 + Math.random() * 420,
      r: 2 + Math.random() * 4, color,
    });
  }
}
function floater(x, y, text, color, size) {
  floaters.push({ x, y, text, color, size: size || 24, born: performance.now() });
}

function render(now) {
  const elapsed = state === 'running' || state === 'paused' ? now - startAt : 0;
  const remain = durationMs() - elapsed;
  const fever = L.feverTier(combo);
  const rush = state === 'running' && L.rushAt(elapsed, modeId).active;
  const tension = state === 'running' && L.tensionAt(remain);
  ctx.save();
  if (shake > 0.4 && !reducedMotion) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawBackground(now, state === 'running' ? fever : 0, rush, tension);
  if (state === 'idle') { // attract mode ghost orbs behind the overlay
    for (const o of attract) {
      const bob = reducedMotion ? 0 : Math.sin(now / 900 + o.ph) * 8;
      drawOrb(o.x, o.y + bob, o.r, o.kind, 0.5, now, null, null);
    }
  }
  for (const t of targets) {
    const age = now - t.born, lifeFrac = 1 - age / t.life;
    const spawnScale = easeOutBack(Math.min(1, age / 190));
    const fadeScale = lifeFrac < 0.22 ? 0.72 + 0.28 * (lifeFrac / 0.22) : 1;
    const pulse = 1 + (reducedMotion ? 0 : Math.sin(now / 240 + t.ph) * 0.03);
    const alpha = Math.max(0.12, Math.min(1, lifeFrac * 2.4));
    drawOrb(t.x, t.y, Math.max(4, t.r * spawnScale * fadeScale * pulse),
            t.kind, alpha, now, t.slot, lifeFrac);
  }
  for (const r of rings) {
    const k = (now - r.born) / 380;
    if (k >= 1) continue;
    ctx.globalAlpha = (1 - k) * 0.8;
    ctx.strokeStyle = r.color; ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + k * 56, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const p of particles) {
    const k = (now - p.born) / p.life;
    if (k >= 1) continue;
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - k * 0.6), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of floaters) {
    const k = (now - f.born) / 900;
    if (k >= 1) continue;
    const rise = reducedMotion ? 12 : 64;
    ctx.globalAlpha = 1 - k * k;
    ctx.font = `900 ${Math.round(f.size * (1 + 0.25 * Math.max(0, 1 - k * 4)))}px system-ui`;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,10,35,0.75)';
    const y = f.y - rise * k;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
  if (flash && now - flash.born < 260) {
    ctx.fillStyle = flash.color;
    ctx.globalAlpha = 0.34 * (1 - (now - flash.born) / 260);
    ctx.fillRect(-30, -30, W + 60, H + 60);
    ctx.globalAlpha = 1;
  }
  if (state === 'countdown') {
    const k = (now - cdStart) / 500;               // 0..3
    const n = 3 - Math.floor(k);
    if (n >= 1) {
      const frac = k - Math.floor(k);
      const scale = reducedMotion ? 1 : 1.7 - 0.7 * Math.min(1, frac * 2.2);
      ctx.globalAlpha = Math.min(1, (1 - frac) * 2.4);
      ctx.font = `900 ${Math.round(150 * scale)}px system-ui`;
      ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(10,10,35,0.7)';
      ctx.strokeText(String(n), W / 2, H / 2);
      const grad = ctx.createLinearGradient(W / 2 - 90, 0, W / 2 + 90, 0);
      grad.addColorStop(0, '#38bdf8'); grad.addColorStop(0.55, '#a78bfa'); grad.addColorStop(1, '#f472b6');
      ctx.fillStyle = grad;
      ctx.fillText(String(n), W / 2, H / 2);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// ---------- HUD ----------
function hud(remain) {
  $('score').textContent = score.toLocaleString('en-US');
  $('combo').textContent = '×' + combo;
  $('time').textContent = Math.max(0, remain / 1000).toFixed(1);
  const tier = L.feverTier(combo);
  const lo = tier === 0 ? 0 : tier === 1 ? L.FEVER_COMBO : L.SUPER_FEVER_COMBO;
  const hi = L.nextFeverAt(combo);
  $('combo-meter').style.width = (hi == null ? 100 : ((combo - lo) / (hi - lo)) * 100) + '%';
  document.body.classList.toggle('fever-1', tier === 1 && state === 'running');
  document.body.classList.toggle('fever-2', tier === 2 && state === 'running');
  document.body.classList.toggle('tension',
    state === 'running' && L.tensionAt(remain));
  document.body.classList.toggle('playing', state === 'running');
}

// ---------- game flow ----------
function spawn(now, elapsed) {
  const d = L.effectiveDifficulty(elapsed, modeId);
  const roll = runRng();
  const kind = roll < d.goldenChance ? 'golden'
    : roll < d.goldenChance + d.decoyChance ? 'decoy' : 'sky';
  // a couple of tries to avoid stacking exactly on another orb
  let p = L.spawnPosition(runRng, W, H, d.radius);
  for (let i = 0; i < 3 && targets.some(t => Math.hypot(t.x - p.x, t.y - p.y) < d.radius * 1.7); i++) {
    p = L.spawnPosition(runRng, W, H, d.radius);
  }
  const slot = L.slotFor(targets.map(t => t.slot).filter(s => s != null));
  targets.push({ ...p, r: d.radius, kind, born: now, life: d.targetLifeMs, slot, ph: runRng() * 7 });
  burst(p.x, p.y, COLORS[kind].hi, 5, 90); // spawn sparkle
}

function breakCombo(reason) {
  if (L.feverTier(combo) > 0) {
    banner('FEVER LOST', '', 900);
    announce('Fever lost. ' + reason);
  }
  combo = L.nextCombo(combo, 'miss'); // every break path zeroes the combo
}

function strike(target, x, y) {
  const now = performance.now();
  strikeTimes.push(now); if(strikeTimes.length>400)strikeTimes.shift();
  shots++;
  if (!target) {
    if (combo > 0) floater(x, y, 'MISS', '#cbd5e1', 19);
    breakCombo('Miss.');
    sfx.miss();
    return;
  }
  targets = targets.filter(t => t !== target);
  const reaction = now - target.born;
  const pts = L.scoreHit(target.kind, combo, reaction);
  score = Math.max(0, score + pts);
  if (target.kind === 'decoy') {
    decoyHits++;
    floater(target.x, target.y, '−150', '#f9a8d4', 28);
    burst(target.x, target.y, '#ec4899', 22, 300);
    rings.push({ x: target.x, y: target.y, r0: target.r, color: '#ec4899', born: now });
    flash = { color: '#db2777', born: now };
    shake = 15;
    sfx.decoy();
    breakCombo('Decoy hit, minus 150.');
    return;
  }
  const tierBefore = L.feverTier(combo);
  const mult = L.multiplierFor(combo);
  if (mult > 1) feverHits++;
  hits++;
  if(target.kind==='golden')goldenHits++;
  reactions.push(reaction);
  combo = L.nextCombo(combo, 'hit');
  bestCombo = Math.max(bestCombo, combo);
  const c = COLORS[target.kind];
  burst(target.x, target.y, c.mid, target.kind === 'golden' ? 34 : 20, target.kind === 'golden' ? 340 : 260);
  burst(target.x, target.y, '#ffffff', 7, 170);
  rings.push({ x: target.x, y: target.y, r0: target.r * 0.8, color: c.hi, born: now });
  floater(target.x, target.y - target.r * 0.4,
          '+' + pts + (mult > 1 ? ' ×' + mult : ''),
          target.kind === 'golden' ? '#fde68a' : mult > 1 ? '#fdba74' : '#e0f2fe',
          target.kind === 'golden' ? 34 : 25);
  if (reaction < 350) floater(target.x, target.y + target.r * 0.75, '⚡ fast!', '#7dd3fc', 16);
  sfxHit(combo, target.kind === 'golden');
  const tierAfter = L.feverTier(combo);
  if (tierAfter > tierBefore) {
    banner(tierAfter === 2 ? '🔥 SUPER FEVER ×3 🔥' : '🔥 FEVER ×2 🔥', '', 1600);
    sfx.fever(tierAfter);
    announce((tierAfter === 2 ? 'Super fever, triple points!' : 'Fever, double points!')
      + ' Combo ' + combo + '. Score ' + score + '.');
    flash = { color: '#f59e0b', born: now };
  }
  const milestone = Math.floor(score / 5000);
  if (milestone > lastMilestone) {
    lastMilestone = milestone;
    announce('Score ' + score + '. Combo ' + combo + '.');
  }
}

function startCountdown() {
  ensureAudio();
  targets = []; particles = []; floaters = []; rings = [];
  score = combo = hits = shots = bestCombo = feverHits = goldenHits = decoyHits = 0;
  strikeTimes=[];
  runRng = mode().seeded ? L.seededRng(L.dailySeed()) : Math.random;
  reactions = []; shake = 0; flash = null; wasRush = false;
  lastTickSec = -1; lastMilestone = 0; lastSummary = null;
  $('overlay').classList.add('hidden');
  $('ov-stats').classList.add('hidden');
  state = 'countdown';
  cdStart = performance.now();
  lastCountShown = 4;
  hud(durationMs());
  announce(mode().label+'. Get ready. Three, two, one.');
  cv.focus({ preventScroll: true });
}
let lastCountShown = 4;
function beginRun(now) {
  state = 'running';
  startAt = now;
  lastSpawn = now - 9999; // first orb immediately
  const pauseBtn = $('pause');
  pauseBtn.disabled = false;
  pauseBtn.textContent = '⏸️';
  banner('GO! ☁️', 'rush', 800);
  sfx.count(true);
  announce('Go! Hit the orbs.');
}
let pausedFrom = 'running';
function pauseGame() {
  if (state !== 'running' && state !== 'countdown') return;
  pausedAt = performance.now();
  pausedFrom = state;
  state = 'paused';
  $('paused-chip').classList.remove('hidden');
  $('pause').textContent = '▶️';
  announce('Paused.');
}
function resumeGame() {
  if (state !== 'paused') return;
  const shift = performance.now() - pausedAt;
  startAt += shift; cdStart += shift; lastSpawn += shift;
  for (const t of targets) t.born += shift;
  for (const p of particles) p.born += shift;
  for (const f of floaters) f.born += shift;
  for (const r of rings) r.born += shift;
  state = pausedFrom;
  $('paused-chip').classList.add('hidden');
  $('pause').textContent = '⏸️';
  announce('Resumed.');
}

function board(m) {
  try { const all=JSON.parse(localStorage.getItem('ncra-boards')||'{}');
    if(all && !Array.isArray(all)) return L.mergeLeaderboard(all[m||modeId]||[],null);
    const legacy=JSON.parse(localStorage.getItem('ncra-board')||'[]');
    return (m||modeId)==='classic'?L.mergeLeaderboard(legacy,null):[];
  } catch (e) { return []; }
}
function saveBoard(m,entries){try{const all=JSON.parse(localStorage.getItem('ncra-boards')||'{}');
  const obj=(all&&!Array.isArray(all))?all:{};obj[m]=entries;
  localStorage.setItem('ncra-boards',JSON.stringify(obj));}catch(e){}}
function unlockedAchievements(){try{return JSON.parse(localStorage.getItem('ncra-achievements')||'[]');}catch(e){return[];}}
function renderAchievements(){const have=new Set(unlockedAchievements());
  $('achievements').innerHTML=L.ACHIEVEMENTS.map(a=>
   `<li class="${have.has(a.id)?'got':''}"><span>${a.icon}</span><div><b>${a.name}</b><small>${a.hint}</small></div><em>${have.has(a.id)?'✓':'·'}</em></li>`).join('');}
function renderBoard() {
  const b = board();
  $('board-title').textContent='🏆 '+mode().label+' leaderboard';
  $('board').innerHTML = b.length
    ? b.map(e => `<li><b>${escapeHtml(e.name)}</b> — ${Number(e.score).toLocaleString('en-US')} <span class="muted">${escapeHtml(e.rank)}</span></li>`).join('')
    : '<li class="muted">No scores yet — be the first.</li>';
}
function finish() {
  state = 'idle';
  targets = [];
  $('pause').disabled = true;
  const name = ($('player').value.trim() || 'Anonymous').slice(0, 16);
  lastName = name;
  const s = L.summarizeRun({ score, hits, shots, bestCombo, reactions, feverHits, goldenHits, decoyHits, mode: modeId });
  const verdict = L.validateRun({score,hits,shots,bestCombo,reactions,mode:modeId});
  const fresh = verdict.ok ? L.achievementsFor(s, unlockedAchievements()) : [];
  if(fresh.length){try{localStorage.setItem('ncra-achievements',
    JSON.stringify([...unlockedAchievements(),...fresh.map(a=>a.id)]));}catch(e){}
    setTimeout(()=>banner(fresh[0].icon+' '+fresh[0].name+' unlocked!','rush',2200),350);}
  renderAchievements();
  lastSummary = s;
  const b = board();
  const isRecord = verdict.ok && mode().leaderboard && score > 0 && (b.length === 0 || score > b[0].score);
  if(verdict.ok && mode().leaderboard)
    saveBoard(modeId, L.mergeLeaderboard(b,{name,score,rank:s.rank,mode:modeId,date:new Date().toISOString().slice(0,10)}));
  renderBoard();
  hud(0);
  $('ov-title').textContent = `${s.rank} · ${score.toLocaleString('en-US')} pts`;
  $('ov-text').innerHTML = (!verdict.ok ? '⚠️ <b>Score flagged by sanity check — not saved to leaderboard.</b> '
      : isRecord ? '👑 <b>New booth record!</b> ' : '')
    + `${escapeHtml(name)}, the sky has spoken.`
    + (fresh.length?` Unlocked: ${fresh.map(a=>a.icon+' '+a.name).join(', ')}.`:'')
    + (mode().leaderboard?' Next fan, step up!':' Practice complete — try Classic when ready!');
  const ovStats = $('ov-stats');
  ovStats.innerHTML = [
    ['Accuracy', s.accuracyPct + '%'],
    ['Best combo', '×' + s.bestCombo],
    ['Avg reaction', s.avgReactionMs ? s.avgReactionMs + 'ms' : '—'],
    ['Fastest hit', s.fastestReactionMs ? s.fastestReactionMs + 'ms' : '—'],
    ['Orbs hit', s.hits + ' / ' + s.shots],
    ['Fever hits', String(s.feverHits)],
    ['Golden ★', String(s.goldenHits)],
    ['Mode', mode().label],
    ['Rank', s.rank.split(' — ')[0]],
    ['Score', score.toLocaleString('en-US')],
  ].map(([k, v]) => `<div><label>${k}</label><strong>${v}</strong></div>`).join('');
  ovStats.classList.remove('hidden');
  const startBtn = $('start');
  startBtn.textContent = '▶ Play again';
  $('overlay').classList.remove('hidden');
  $('last').textContent = `${name} scored ${score.toLocaleString('en-US')} (${s.rank}), `
    + `${s.accuracyPct}% accuracy, best combo ×${s.bestCombo}, fastest ${s.fastestReactionMs}ms.`;
  $('share').disabled = false;
  $('share-png').disabled = false;
  sfx.finish();
  announce(`Time! ${name} scored ${score} points, rank ${s.rank}. Accuracy ${s.accuracyPct} percent, best combo ${s.bestCombo}.`
    + (isRecord ? ' New booth record!' : ''));
  startBtn.focus({ preventScroll: true });
}

// ---------- main loop ----------
let lastFrame = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(50, now - lastFrame);
  lastFrame = now;
  if (document.hidden) return;
  if (state === 'paused') { render(pausedAt); return; }

  if (state === 'idle' && !reducedMotion) { // attract drift
    for (const o of attract) {
      o.x += o.vx * dt / 1000; o.y += o.vy * dt / 1000;
      if (o.x < o.r || o.x > W - o.r) o.vx *= -1;
      if (o.y < o.r || o.y > H - o.r) o.vy *= -1;
      o.x = Math.max(o.r, Math.min(W - o.r, o.x));
      o.y = Math.max(o.r, Math.min(H - o.r, o.y));
    }
  }
  if (state === 'countdown') {
    const n = 3 - Math.floor((now - cdStart) / 500);
    if (n !== lastCountShown && n >= 1) { lastCountShown = n; sfx.count(false); }
    if (now - cdStart >= 1500) beginRun(now);
  }
  if (state === 'running') {
    const elapsed = now - startAt, remain = durationMs() - elapsed;
    if (remain <= 0) { render(now); finish(); return; }
    const d = L.effectiveDifficulty(elapsed, modeId);
    if (now - lastSpawn >= d.spawnIntervalMs && targets.length < d.maxTargets) {
      spawn(now, elapsed);
      lastSpawn = now;
    }
    const rush = L.rushAt(elapsed, modeId).active;
    if (rush && !wasRush) {
      banner('☁️ CLOUD RUSH! ☁️', 'rush', 1500);
      sfx.rush();
      announce('Cloud rush! Orbs are raining — hit as many as you can.');
    }
    wasRush = rush;
    // expiries: sky/golden fading breaks combo, decoy fading is good play
    const expired = targets.filter(t => now - t.born >= t.life);
    if (expired.length) {
      targets = targets.filter(t => now - t.born < t.life);
      for (const t of expired) {
        burst(t.x, t.y, COLORS[t.kind].hi, 6, 80);
        if (t.kind !== 'decoy') {
          floater(t.x, t.y, '💨', '#cbd5e1', 20);
          breakCombo('An orb faded.'); // zeroes combo, banners if fever died
        } else {
          combo = L.nextCombo(combo, 'expire-decoy');
        }
      }
    }
    if (L.tensionAt(remain)) {
      const sec = Math.ceil(remain / 1000);
      if (sec !== lastTickSec) {
        lastTickSec = sec;
        if (sec <= 5) sfx.tick();
        if (sec === 10) announce('Final ten seconds!');
      }
    }
    hud(remain);
  }
  // fx physics
  shake *= Math.pow(0.0018, dt / 1000); // fast decay
  if (shake < 0.4) shake = 0;
  for (const p of particles) {
    p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
    p.vy += 520 * dt / 1000; p.vx *= 0.985;
  }
  particles = particles.filter(p => now - p.born < p.life);
  floaters = floaters.filter(f => now - f.born < 900);
  rings = rings.filter(r => now - r.born < 380);
  render(now);
}

// ---------- input ----------
cv.addEventListener('pointerdown', e => {
  ensureAudio();
  if (state === 'countdown') { beginRun(performance.now()); return; } // impatient skip
  if (state !== 'running') return;
  const rect = cv.getBoundingClientRect();
  const x = (e.clientX - rect.left) * W / rect.width;
  const y = (e.clientY - rect.top) * H / rect.height;
  const hit = [...targets].reverse()
    .find(t => Math.hypot(t.x - x, t.y - y) <= t.r + 8);
  strike(hit || null, x, y);
  hud(durationMs() - (performance.now() - startAt));
});
$('start').addEventListener('click', startCountdown);
$('mute').addEventListener('click', () => { ensureAudio(); setMuted(!muted); });
$('pause').addEventListener('click', () => {
  ensureAudio();
  if (state === 'paused') resumeGame(); else pauseGame();
});
const shareBtn = $('share');
shareBtn.addEventListener('click', async () => {
  if (!lastSummary) return;
  const text = L.shareText(lastName, lastSummary);
  try {
    await navigator.clipboard.writeText(text);
    shareBtn.textContent = '✓ Copied!';
  } catch (e) {
    shareBtn.textContent = 'Copy failed — long-press to copy';
  }
  setTimeout(() => { shareBtn.textContent = 'Copy result card'; }, 2000);
});
addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT') {
    if (e.code === 'Enter' && state === 'idle') { e.preventDefault(); startCountdown(); }
    return;
  }
  if (e.code === 'KeyR' && (state==='running'||state==='paused'||state==='countdown')) { startCountdown(); return; }
  if (e.code === 'KeyM') { ensureAudio(); setMuted(!muted); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state === 'paused') resumeGame();
    else if (state === 'running' || state === 'countdown') pauseGame();
    return;
  }
  if (state === 'running' && !e.repeat && /^Digit[1-9]$/.test(e.code)) {
    ensureAudio();
    const slot = Number(e.code.slice(5));
    const target = L.targetBySlot(targets, slot);
    if (target) { // empty slot = no-op, never a miss
      strike(target, target.x, target.y);
      hud(durationMs() - (performance.now() - startAt));
    }
    return;
  }
  if (e.code === 'Space' && state === 'idle' && tag !== 'BUTTON') {
    e.preventDefault();
    startCountdown();
  } else if (e.code === 'Space' && state === 'countdown') {
    e.preventDefault();
    beginRun(performance.now());
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (state === 'running' || state === 'countdown')) pauseGame();
});

// ---------- mode / tutorial / share-card UI ----------
function renderModes(){
  $('modes').innerHTML=Object.values(L.MODES).map(m=>
   `<button type="button" class="mode-pill${m.id===modeId?' active':''}" data-mode="${m.id}" aria-pressed="${m.id===modeId}" title="${m.blurb}">${m.id==='daily'?'📅 ':''}${m.label}</button>`).join('');
  $('mode-blurb').textContent=mode().blurb+(mode().seeded?' Seed: '+L.dailySeed():'');
  $('start').textContent='▶ Start '+mode().label;
  document.querySelectorAll('.mode-pill').forEach(btn=>btn.addEventListener('click',()=>{
    if(state==='running'||state==='countdown')return;
    modeId=btn.dataset.mode;
    try{localStorage.setItem('ncra-mode',modeId);}catch(e){}
    renderModes(); renderBoard(); hud(durationMs());
    announce(mode().label+' selected. '+mode().blurb);
  }));
}
$('tutorial').innerHTML=L.TUTORIAL.map((t,i)=>
 `<div class="tut-step"><span>${t.icon}</span><div><b>${i+1}. ${t.title}</b><p>${t.text}</p></div></div>`).join('');
$('practice').addEventListener('click',()=>{modeId='practice';renderModes();renderBoard();startCountdown();});
$('restart').addEventListener('click',()=>{if(state==='paused'||state==='running'||state==='countdown')startCountdown();});
const motionBtn = $('motion');
function syncMotionBtn() {
  motionBtn.setAttribute('aria-pressed', String(reducedMotion));
  motionBtn.textContent = reducedMotion ? '🌙' : '✨';
}
motionBtn.addEventListener('click', () => {
  reducedMotion = !reducedMotion;
  try { localStorage.setItem('ncra-motion', reducedMotion ? 'reduced' : 'full'); } catch (e) {}
  syncMotionBtn();
  announce(reducedMotion ? 'Reduced motion on.' : 'Full motion on.');
});
syncMotionBtn();
$('share-png').addEventListener('click',()=>{
  if(!lastSummary)return;
  const s=lastSummary,c=document.createElement('canvas');c.width=1200;c.height=630;
  const g=c.getContext('2d');const grad=g.createLinearGradient(0,0,1200,630);
  grad.addColorStop(0,'#241b52');grad.addColorStop(.52,'#0c4a6e');grad.addColorStop(1,'#581c63');
  g.fillStyle=grad;g.fillRect(0,0,1200,630);
  g.fillStyle='#fff';g.textAlign='center';
  g.font='900 64px system-ui';g.fillText('☁️ Ninth Cloud Reflex Arena',600,130);
  g.font='900 120px system-ui';g.fillStyle='#fde68a';
  g.fillText(s.score.toLocaleString('en-US')+' pts',600,300);
  g.font='700 44px system-ui';g.fillStyle='#e0f2fe';
  g.fillText(lastName+' · '+s.rank+' · '+mode().label,600,390);
  g.font='36px system-ui';
  g.fillText(s.accuracyPct+'% accuracy · best combo ×'+s.bestCombo+' · fastest '+s.fastestReactionMs+'ms',600,470);
  g.font='32px system-ui';g.fillStyle='#c7d2fe';
  g.fillText('Can you beat it at the Cloud9 booth?',600,550);
  const a=document.createElement('a');
  a.download='ninth-cloud-result.png';a.href=c.toDataURL('image/png');a.click();
  announce('Result card image downloaded.');
});

// ---------- boot ----------
setMuted(muted);
renderModes();
renderBoard();
renderAchievements();
hud(durationMs());
requestAnimationFrame(loop);
