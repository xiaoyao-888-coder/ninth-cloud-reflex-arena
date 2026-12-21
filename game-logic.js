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

  // Modes: same one-rule game, tuned for booth queue / practice / pros.
  // rankScale scales rank thresholds so ranks stay meaningful per mode.
  const MODES = {
    practice:{id:'practice',label:'Practice 15s',durationMs:15000,spawnScale:1.3,lifeScale:1.45,radiusDelta:8,decoyScale:0.45,goldenDelta:0.03,rankScale:0.22,leaderboard:false,blurb:'Learn the orbs, no leaderboard pressure.'},
    chill:{id:'chill',label:'Chill 60s',durationMs:60000,spawnScale:1.22,lifeScale:1.3,radiusDelta:6,decoyScale:0.6,goldenDelta:0.02,rankScale:0.72,leaderboard:true,blurb:'Bigger orbs, gentler ramp — first-timers and kids.'},
    classic:{id:'classic',label:'Classic 60s',durationMs:60000,spawnScale:1,lifeScale:1,radiusDelta:0,decoyScale:1,goldenDelta:0,rankScale:1,leaderboard:true,blurb:'The booth standard.'},
    sprint:{id:'sprint',label:'Sprint 30s',durationMs:30000,spawnScale:0.82,lifeScale:0.92,radiusDelta:-2,decoyScale:1.05,goldenDelta:0.02,rankScale:0.58,leaderboard:true,blurb:'Half the time, queue moves twice as fast.'},
    pro:{id:'pro',label:'Pro 60s',durationMs:60000,spawnScale:0.78,lifeScale:0.82,radiusDelta:-5,decoyScale:1.35,goldenDelta:0.01,rankScale:1.18,leaderboard:true,blurb:'Small orbs, dense decoys. For ranked grinders.'},
    daily:{id:'daily',label:'Daily Challenge',durationMs:60000,spawnScale:0.95,lifeScale:0.98,radiusDelta:0,decoyScale:1.05,goldenDelta:0.01,rankScale:1.02,leaderboard:true,seeded:true,blurb:'Same orb sequence for everyone today — fair rematch.'},
  };
  function modeById(id){return MODES[id]||MODES.classic;}
  function difficultyAt(elapsedMs, mode) {
    const m=modeById(typeof mode==='string'?mode:mode&&mode.id);
    const t = Math.min(1, Math.max(0, elapsedMs / m.durationMs));
    return {
      spawnIntervalMs: Math.round((950 - 550 * t)*m.spawnScale),
      targetLifeMs: Math.round((1600 - 750 * t)*m.lifeScale),
      radius: Math.max(22,Math.round(46 - 16 * t)+m.radiusDelta),
      goldenChance: Math.min(0.3,0.08 + 0.07 * t+m.goldenDelta),
      decoyChance: Math.min(0.42,(0.16 + 0.06 * t)*m.decoyScale),
      maxTargets: 6,
    };
  }
  // Deterministic RNG (mulberry32) + date seed for Daily Challenge.
  function hashSeed(str){let h=2166136261;for(let i=0;i<String(str).length;i++){h^=String(str).charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
  function seededRng(seed){let a=(typeof seed==='string'?hashSeed(seed):seed)>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function dailySeed(date){const d=date||new Date();const iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return 'ncra-daily-'+iso;}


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
  function rankFor(score, mode) {
    const k=modeById(typeof mode==='string'?mode:mode&&mode.id).rankScale;
    if (score >= 22000*k) return 'S — Booth Legend';
    if (score >= 15000*k) return 'A — Pro Reflexes';
    if (score >= 9500*k) return 'B — Ranked Ready';
    if (score >= 4500*k) return 'C — Warming Up';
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
  function rushWindowsFor(mode){const m=modeById(typeof mode==='string'?mode:mode&&mode.id);if(m.durationMs<=20000)return[];const k=m.durationMs/DURATION_MS;return RUSH_WINDOWS.map(([a,b])=>[Math.round(a*k),Math.round(b*k)]);}
  function rushAt(elapsedMs, mode) {
    for (const [from, to] of rushWindowsFor(mode)) {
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
  function effectiveDifficulty(elapsedMs, mode) {
    const d = difficultyAt(elapsedMs, mode);
    if (!rushAt(elapsedMs, mode).active) return d;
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
      rank: rankFor(run.score, run.mode), mode: modeById(run.mode).id, goldenHits: run.goldenHits||0, decoyHits: run.decoyHits||0,
      accuracyPct: Math.round(accuracy(run.hits, run.shots) * 100),
      hits: run.hits,
      shots: run.shots,
      bestCombo: run.bestCombo,
      avgReactionMs: avg,
      fastestReactionMs: fastest,
      feverHits: run.feverHits || 0,
    };
  }

  const ACHIEVEMENTS=[
    {id:'first-fever',icon:'🔥',name:'First Fever',hint:'Reach a ×10 combo',test:s=>s.bestCombo>=10},
    {id:'super-fever',icon:'🌋',name:'Super Fever',hint:'Reach a ×20 combo',test:s=>s.bestCombo>=20},
    {id:'combo-30',icon:'☄️',name:'Untouchable',hint:'Reach a ×30 combo',test:s=>s.bestCombo>=30},
    {id:'sharpshooter',icon:'🎯',name:'Sharpshooter',hint:'90%+ accuracy over 30+ shots',test:s=>s.shots>=30&&s.accuracyPct>=90},
    {id:'lightning',icon:'⚡',name:'Lightning Hands',hint:'Hit an orb in under 250ms',test:s=>s.fastestReactionMs>0&&s.fastestReactionMs<250},
    {id:'golden-touch',icon:'★',name:'Golden Touch',hint:'Catch 5 golden orbs in a run',test:s=>(s.goldenHits||0)>=5},
    {id:'clean-hands',icon:'🧤',name:'Clean Hands',hint:'Finish a full run with zero decoy hits (20+ hits)',test:s=>s.hits>=20&&(s.decoyHits||0)===0},
    {id:'booth-legend',icon:'👑',name:'Booth Legend',hint:'Earn an S rank',test:s=>String(s.rank).startsWith('S')},
    {id:'daily-clear',icon:'📅',name:'Daily Challenger',hint:'Complete a Daily Challenge',test:s=>s.mode==='daily'},
  ];
  function achievementsFor(summary,already){const have=new Set(already||[]);return ACHIEVEMENTS.filter(a=>a.test(summary)&&!have.has(a.id)).map(({id,icon,name,hint})=>({id,icon,name,hint}));}
  // Score sanity / anti-cheat: generous physical ceilings, catches edited
  // localStorage / synthetic click floods without punishing real pros.
  function validateRun(run){
    const reasons=[];const m=modeById(run.mode);
    const maxHits=Math.ceil(m.durationMs/400)+10; // ~2.5 hits/s sustained ceiling
    if(run.hits>run.shots)reasons.push('hits exceed shots');
    if(run.bestCombo>run.hits)reasons.push('combo exceeds hits');
    if(run.hits>maxHits)reasons.push('hit rate beyond human ceiling');
    const maxScore=run.hits*(250+50+100)*3;
    if(run.score>maxScore)reasons.push('score exceeds theoretical maximum');
    if(run.score<0||run.hits<0||run.shots<0)reasons.push('negative counters');
    const fast=(run.reactions||[]).filter(r=>r<70).length;
    if(fast>=3)reasons.push('repeated sub-70ms reactions');
    return {ok:reasons.length===0,reasons,maxHits,maxScore};
  }
  function mergeLeaderboard(board,entry,limit){
    const clean=(board||[]).filter(e=>e&&isFinite(e.score)&&e.score>=0)
      .map(e=>({name:String(e.name||'Anonymous').slice(0,16),score:Math.round(e.score),rank:String(e.rank||''),mode:e.mode||'classic',date:e.date||''}));
    if(entry)clean.push({name:String(entry.name||'Anonymous').slice(0,16),score:Math.round(entry.score),rank:String(entry.rank||''),mode:entry.mode||'classic',date:entry.date||''});
    clean.sort((a,b)=>b.score-a.score);
    return clean.slice(0,limit||10);
  }
  function shareText(name,s){
    return '☁️ Ninth Cloud Reflex Arena — '+name+': '+Number(s.score).toLocaleString('en-US')+' pts ('+modeById(s.mode).label+'), '
      +s.rank+', '+s.accuracyPct+'% accuracy, best combo ×'+s.bestCombo+', fastest hit '+s.fastestReactionMs+'ms. Can you beat it at the Cloud9 booth?';
  }
  const TUTORIAL=[
    {icon:'☁',title:'Hit sky orbs',text:'Tap glowing orbs — or press their number badge 1–9 — before the ring empties.'},
    {icon:'★',title:'Grab gold, dodge ✕',text:'Golden orbs pay +250. Spiky magenta decoys cost −150; letting one fade is safe.'},
    {icon:'🔥',title:'Chain FEVER',text:'×10 combo doubles points, ×20 triples them. Ride the cloud rush, hold the final 10s.'},
  ];
  const api = {
    DURATION_MS, FEVER_COMBO, SUPER_FEVER_COMBO, TENSION_MS, RUSH_WINDOWS,
    difficultyAt, effectiveDifficulty, scoreHit, rankFor, nextCombo,
    accuracy, spawnPosition, feverTier, multiplierFor, nextFeverAt,
    rushAt, rushWindowsFor, tensionAt, slotFor, targetBySlot, summarizeRun,
    MODES, modeById, hashSeed, seededRng, dailySeed,
    ACHIEVEMENTS, achievementsFor, validateRun, mergeLeaderboard, shareText, TUTORIAL,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GameLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
