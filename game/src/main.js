// Pasar Malam Grand Prix — 12 karts, 3 laps, 9 power-ups, 6 circuits,
// 19 feats, 3-race championship, pit-pasar, barongsai parade, rival duel, bengkel
// upgrades, time-trial medals and a daily festival mission.
// Race loop, player physics (drift→boost), collisions, the scheduled
// JADWAL PASAR gate, laps/positions and the finish. Preview first,
// always: this file only plays the game.

import { W, H, SEG_LEN, LAPS, TRACKS, MAX_SPEED, clamp, overlap, fmtTime } from './config.js';
import { buildTrack, gateState } from './track.js';
import { makeRacers, updateAI } from './karts.js';
import { drawItem, useItem } from './items.js';
import { renderRace } from './render.js';
import { drawHUD, drawTitle, drawResults, drawGarage } from './hud.js';
import { buyUpgrade, upgradeLevel, medalFor, dailyMission } from './garage.js';
import { storeSave, COIN_BY_POS } from './save.js';
import { loadSave, recordRace, awardFeat } from './save.js';
import { crosswind, ghostGap, CUP_POINTS } from './events.js';
import { initAudio, updateAudio, sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed') || 7);
const rand = () => { // mulberry32, deterministic for screenshots
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const G = {
  state: 'title', trackIdx: 0, trackDef: TRACKS[0], track: null,
  player: null, ais: [], held: null, hazards: [],
  position: 0, time: 0, raceTime: 0, lapStart: 0, bestLap: null,
  countdown: 0, paused: false, skyShift: 0, gateCountdown: null,
  bannerText: '', bannerColor: '#fff', bannerUntil: 0, itemFlash: 0,
  save: loadSave(), newStamp: null, unlockedNow: null, lastGateLap: 0,
  cup: null, rival: null, rivalBeaten: false, lastPitLap: 0, pitTimer: 0,
  pickups: [], lanterns: 0, mission: dailyMission(), missionCount: 0, coinsEarned: 0,
  banner(msg, color) { this.bannerText = msg; this.bannerColor = color; this.bannerUntil = this.time + 2.4; },
};

function setupRace(trackIdx) {
  G.trackIdx = trackIdx;
  G.trackDef = TRACKS[trackIdx];
  G.track = buildTrack(G.trackDef, rand);
  const { player, ais } = makeRacers(rand);
  G.player = player; G.ais = ais;
  G.held = null; G.hazards = []; G.raceTime = 0; G.lapStart = 0;
  G.bestLap = null; G.newStamp = null; G.unlockedNow = null; G.lastGateLap = 0;
  G.lastPitLap = 0; G.pitTimer = 0; G.rivalBeaten = false; G.spunOnce = false; G.lastParadeLap = 0;
  G.lanterns = 0; G.missionCount = 0; G.coinsEarned = 0; G.mission = dailyMission();
  // Falling festival lanterns on the road: 8 per lap, collect for coins.
  G.pickups = [];
  for (let lap = 1; lap <= LAPS; lap++)
    for (let i = 0; i < 8; i++)
      G.pickups.push({ lap, z: G.track.length * ((i + 0.5) / 8), x: [-0.55, 0.1, 0.6, -0.2][(i + lap) % 4], taken: false });
  G.position = G.track.length - 966;
  updatePositions();
  // Duel rival: the kart starting just ahead of you, by name.
  const ahead = G.ais.filter((a) => a.pos < G.player.pos).sort((a, b) => b.pos - a.pos)[0];
  G.rival = ahead ? ahead.name : G.ais[0].name;
}

function updatePositions() {
  const all = [...G.ais, G.player].sort((a, b) => b.dist - a.dist);
  all.forEach((r, i) => { r.pos = i + 1; });
}

function startRace() {
  if (!G.cup && G.trackIdx + 1 > G.save.unlocked) { sfx.hit(); return; }
  setupRace(G.trackIdx);
  G.state = 'countdown'; G.countdown = 3.4; G.counted = 4;
  initAudio();
}

// Championship: 3 races (circuits 1→2→3), points P1=25 … P10=1.
function startCup() {
  G.cup = { race: 1, points: {} };
  G.trackIdx = 0;
  startRace();
  G.banner('🏆 KEJUARAAN — BALAPAN 1/3 · PASAR MALAM', '#ffd166');
}

const keys = {};
let mouseSteer = 0, mouseActive = false;
addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.repeat) return;
  keys[e.key.toLowerCase()] = true;
  initAudio();
  const k = e.key.toLowerCase();
  if (k === 'm') G.banner(toggleMute() ? '🔇 MUTED' : '🔊 SOUND ON', '#fff');
  if (k === 'p' && (G.state === 'race' || G.state === 'countdown')) G.paused = !G.paused;
  if (G.state === 'garage') {
    if (['1', '2', '3'].includes(k)) {
      const msg = buyUpgrade(G.save, Number(k) - 1, storeSave);
      if (msg) { G.banner(msg, '#ffd166'); if (msg.includes('Lv')) { sfx.pickup(); feat('garage'); } }
    }
    if (k === 'g' || k === 't' || k === 'escape' || k === 'enter') { G.state = 'title'; setupRace(G.trackIdx); G.position = G.track.length - 5600; }
  } else if (G.state === 'title') {
    if (['1', '2', '3', '4', '5', '6'].includes(k)) { G.cup = null; G.trackIdx = Number(k) - 1; setupRace(G.trackIdx); G.position = G.track.length - 5600; }
    if (k === 'g') G.state = 'garage';
    if (k === 'c') startCup();
    if (k === 'enter' || k === ' ') { G.cup = null; startRace(); }
  } else if (G.state === 'race') {
    if (k === 'e' || k === 'enter') useItem(G);
    if (k === 'r') startRace();
  } else if (G.state === 'results') {
    if (k === 'enter') {
      if (G.cup && G.cup.race < 3) { G.cup.race += 1; G.trackIdx = G.cup.race - 1; startRace(); }
      else if (G.cup) { G.cup = null; G.state = 'title'; setupRace(0); G.position = G.track.length - 5600; }
      else startRace();
    }
    if (k === 't') { G.cup = null; G.state = 'title'; setupRace(G.trackIdx); G.position = G.track.length - 5600; }
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseSteer = clamp(((e.clientX - r.left) / r.width - 0.5) * 2.4, -1, 1);
  mouseActive = true;
});
canvas.addEventListener('click', () => {
  initAudio();
  if (G.state === 'garage') { G.state = 'title'; setupRace(G.trackIdx); G.position = G.track.length - 5600; }
  else if (G.state === 'title') startRace();
  else if (G.state === 'race') useItem(G);
  else if (G.state === 'results') startRace();
});

function updatePlayer(dt) {
  const p = G.player, len = G.track.length;
  for (const f of ['boost', 'shield', 'magnet', 'draft', 'ghost', 'surge', 'spin'])
    p[f] = Math.max(0, p[f] - dt);

  const gas = keys['w'] || keys['arrowup'] || (!keys['s'] && !keys['arrowdown'] && G.autoGas);
  const brake = keys['s'] || keys['arrowdown'];
  const steerIn = clamp(
    ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0)
    + (mouseActive && !keys['a'] && !keys['d'] ? mouseSteer * 0.7 : 0), -1, 1);
  p.steerVis += (steerIn - p.steerVis) * Math.min(1, dt * 10);

  const seg = G.track.segments[Math.floor(p.z / SEG_LEN) % G.track.segments.length];
  const speedRatio = p.speed / MAX_SPEED;
  let maxNow = MAX_SPEED * (1 + upgradeLevel(G.save, 'engine') * 0.03) * (p.boost > 0 || p.surge > 0 ? 1.34 : p.draft > 0 ? 1.16 : 1);
  if (Math.abs(p.x) > 1 && p.ghost <= 0) maxNow = Math.min(maxNow, MAX_SPEED * 0.55); // off-road rumble

  if (p.spin > 0) {
    p.speed = Math.max(0, p.speed - MAX_SPEED * 1.5 * dt);
  } else if (brake) {
    p.speed = Math.max(0, p.speed - MAX_SPEED * 0.9 * dt);
  } else if (gas) {
    p.speed += (maxNow - p.speed) * Math.min(1, dt * (p.boost > 0 ? 1.6 : 0.55));
  } else {
    p.speed = Math.max(0, p.speed - MAX_SPEED * 0.22 * dt);
  }
  if (p.speed > maxNow) p.speed = Math.max(maxNow, p.speed - MAX_SPEED * 0.8 * dt);

  // Drift: hold Shift while steering fast, release for a boost.
  const wantDrift = (keys['shift']) && Math.abs(steerIn) > 0.3 && speedRatio > 0.45 && p.spin <= 0;
  if (wantDrift) {
    p.drift = 1; p.driftCharge = Math.min(1.6, p.driftCharge + dt * 0.85 * (1 + upgradeLevel(G.save, 'tires') * 0.15));
    p.speed -= MAX_SPEED * 0.06 * dt;
  } else {
    if (p.drift && p.driftCharge >= 0.55) {
      p.boost = Math.max(p.boost, 0.7 + p.driftCharge * 0.8);
      G.banner('💨 DRIFT BOOST!', '#00bbf9'); sfx.boost(); feat('drift'); missionTick('drift');
    }
    p.drift = 0; p.driftCharge = Math.max(0, p.driftCharge - dt * 2.5);
  }

  const dx = dt * 2.1 * (1 + upgradeLevel(G.save, 'tires') * 0.08) * speedRatio * (p.drift ? 1.55 : 1);
  p.x += steerIn * dx + crosswind(G) * dt * speedRatio; // lap-3 kite wind
  p.x -= seg.curve * speedRatio * dt * 0.32; // centrifugal push
  if (Math.abs(steerIn) < 0.05) p.x -= p.x * dt * 0.55; // gentle racing-line assist
  p.x = clamp(p.x, -2.1, 2.1);
  G.skyShift += seg.curve * speedRatio * dt * 14;

  const prevZ = p.z;
  p.z += p.speed * dt;
  checkGate(prevZ, p.z);
  checkPit(prevZ, p.z);
  checkParade(prevZ, p.z);
  G.pitTimer = Math.max(0, G.pitTimer - dt);
  if (p.z >= len) {
    p.z -= len;
    const lapTime = G.raceTime - G.lapStart;
    if (p.lap >= 1 && lapTime > 5 && (!G.bestLap || lapTime < G.bestLap)) G.bestLap = lapTime;
    G.lapStart = G.raceTime;
    p.lap += 1;
    if (p.lap > LAPS) return finishRace();
    if (p.lap === LAPS) feat('final');
    G.banner(p.lap === LAPS ? '🐉 FINAL LAP — GERBANG NAGA TERBUKA!' : `LAP ${p.lap} — SHORTCUT GATE OPEN (RIGHT LANE)`, '#ffd166');
    sfx.lap();
  }
  p.dist = (p.lap - 1) * len + p.z;
  G.position = ((p.z - 966) % len + len) % len;
  checkPickupsAndHits(dt);
}

function checkGate(prevZ, newZ) {
  const p = G.player, gateZ = G.track.gateZ;
  if (prevZ >= gateZ || newZ < gateZ || G.lastGateLap === p.lap) return;
  G.lastGateLap = p.lap;
  const gate = gateState(p.lap);
  const inLane = p.x > 0.3;
  if (gate.mode === 'shortcut' && inLane) {
    p.z += 9000; // the market alley cuts the corner
    p.boost = Math.max(p.boost, 1.4);
    G.banner('★ SHORTCUT! MARKET ALLEY!', '#06d6a0'); sfx.gate(); feat('shortcut');
  } else if (gate.mode === 'boost' && inLane) {
    p.boost = Math.max(p.boost, 2.4);
    G.banner('🐉 DRAGON BOOST!', '#ffd166'); sfx.gate(); feat('lantern');
  } else if (gate.mode === 'closed' && inLane) {
    p.speed *= 0.45;
    G.banner('★ GATE CLOSED — OPENS LAP 2!', '#ff9e9e'); sfx.hit();
  }
}

// Pit Pasar (left lane, once per lap): the crew swaps your item for a
// fresh draw and sends you out boosted — a real route decision.
function checkPit(prevZ, newZ) {
  const p = G.player, pitZ = G.track.pitZ;
  if (prevZ >= pitZ || newZ < pitZ || G.lastPitLap === p.lap) return;
  G.lastPitLap = p.lap;
  if (p.x >= -0.3) return; // missed the pit lane
  G.held = drawItem(p.pos, rand);
  p.boost = Math.max(p.boost, 1.6);
  G.pitTimer = 2.2;
  G.banner(`🛠 PIT PASAR! ITEM → ${G.held.icon} ${G.held.label} + BOOST`, '#00bbf9');
  sfx.pickup(); feat('pit');
}

// Parade barongsai (left verge, just before the gate, every lap):
// sweep past close on the left and the drumbeat boosts you — the
// left-line answer to the right-lane shortcut/dragon gate.
function checkParade(prevZ, newZ) {
  const p = G.player, paradeZ = G.track.paradeZ;
  if (prevZ >= paradeZ || newZ < paradeZ || G.lastParadeLap === p.lap) return;
  G.lastParadeLap = p.lap;
  if (p.x >= -0.25) return; // stayed right: no drumbeat
  p.boost = Math.max(p.boost, 1.9);
  G.save.coins = (G.save.coins || 0) + 6; G.coinsEarned += 6; storeSave(G.save);
  G.banner('🦁 BARONGSAI BOOST! +6🪙 — TABUHAN MENDORONGMU!', '#ef476f');
  sfx.gate(); feat('parade');
}

function missionTick(id) {
  if (G.mission && G.mission.id === id) G.missionCount += 1;
}

function checkPickupsAndHits(dt) {
  const p = G.player, len = G.track.length;
  for (const pk of G.pickups) {
    if (pk.taken || pk.lap !== p.lap) continue;
    if (Math.abs(p.z - pk.z) < 700 && overlap(p.x, 0.6, pk.x, 0.55)) {
      pk.taken = true; G.lanterns += 1;
      const gain = 4 + upgradeLevel(G.save, 'item');
      G.save.coins = (G.save.coins || 0) + gain; G.coinsEarned += gain;
      storeSave(G.save); missionTick('lantern');
      if (G.lanterns >= 6) feat('lanterns');
      G.banner(`🏮 LAMPION +${gain}🪙 (${G.lanterns} terkumpul)`, '#ffd166'); sfx.pickup();
    }
  }
  const segIdx = Math.floor(p.z / SEG_LEN) % G.track.segments.length;
  for (let ahead = 0; ahead <= (p.magnet > 0 ? 7 : 0); ahead++) {
    const seg = G.track.segments[(segIdx + ahead) % G.track.segments.length];
    for (const box of seg.boxes) {
      if (box.taken > G.time || G.held) continue;
      if (ahead === 0 && !overlap(p.x, 0.55, box.x, 0.5)) continue;
      box.taken = G.time + 9;
      G.held = drawItem(p.pos, rand);
      G.banner(`${G.held.icon} ${G.held.label} — press E`, '#ffd166'); feat('item'); missionTick('item');
      sfx.pickup();
    }
    for (const pad of seg.pads) {
      if (ahead === 0 && overlap(p.x, 0.55, pad.x, 0.55) && p.boost < 0.7) {
        p.boost = 0.85; sfx.boost();
      }
    }
  }
  // Kart contact: bump, unless ghosting.
  if (p.ghost <= 0) {
    for (const ai of G.ais) {
      const dz = ai.dist - p.dist;
      if (Math.abs(dz) < 620 && overlap(p.x, 0.62, ai.x, 0.62)) {
        if (p.speed > ai.speed) { p.speed = ai.speed * 0.96; ai.x += (ai.x >= p.x ? 1 : -1) * dt * 2.4; }
        p.x += (p.x >= ai.x ? 1 : -1) * dt * 1.6;
      }
    }
  }
  // Hazards
  for (const hz of G.hazards) {
    hz.ttl -= dt;
    const hzDist = (hz.lap - 1) * len + ((hz.z % len) + len) % len;
    const hitKart = (r) => Math.abs(r.dist - hzDist) < 560 && overlap(r.x, 0.6, hz.x, 0.75);
    if (hz.kind === 'banana') {
      if (hitKart(p) && p.ghost <= 0 && p.spin <= 0) {
        if (p.shield > 0) { p.shield = 0; G.banner('☂ SHIELD BLOCKED THE BANANA!', '#7ec8e3'); }
        else { p.spin = 1.5; G.spunOnce = true; G.banner('🍌 PISANG! YOU SPIN', '#ff9e9e'); sfx.hit(); }
        hz.ttl = 0;
      }
      for (const ai of G.ais) {
        if (hitKart(ai) && ai.spin <= 0) {
          if (ai.shield > 0) ai.shield = 0; else ai.spin = 1.6;
          hz.ttl = 0;
        }
      }
    } else if (hz.kind === 'esteh') {
      for (const ai of G.ais) if (hitKart(ai)) ai.slow = Math.max(ai.slow, 0.4);
      if (hitKart(p) && p.ghost <= 0) p.speed = Math.min(p.speed, MAX_SPEED * 0.5);
    }
  }
  G.hazards = G.hazards.filter((h) => h.ttl > 0);
}

function feat(id) {
  const label = awardFeat(G.save, id);
  if (label) setTimeout(() => G.banner(`🏅 FEAT: ${label} (${G.save.feats.length}/19)`, '#ffd166'), 900);
}

function finishRace() {
  updatePositions();
  G.state = 'results';
  if (ghostGap(G) < 0) awardFeat(G.save, 'ghost');
  if (G.player.spin <= 0 && !G.spunOnce) awardFeat(G.save, 'clean');
  const before = G.save.unlocked;
  G.coinsEarned += COIN_BY_POS[G.player.pos - 1] || 8;
  G.newStamp = recordRace(G.save, G.trackDef, G.player.pos, G.bestLap);
  if (medalFor(G.trackDef.id, G.save.bestLap[G.trackDef.id])) awardFeat(G.save, 'medal');
  if (G.mission && G.missionCount >= G.mission.goal && G.save.missionDone !== G.mission.key) {
    G.save.missionDone = G.mission.key;
    G.save.coins = (G.save.coins || 0) + G.mission.reward;
    G.coinsEarned += G.mission.reward;
    storeSave(G.save);
  }
  if (G.save.unlocked > before) G.unlockedNow = TRACKS[G.save.unlocked - 1].name;
  const rival = G.ais.find((a) => a.name === G.rival);
  if (rival && G.player.pos < rival.pos) awardFeat(G.save, 'duel');
  if (G.cup) {
    for (const r of [...G.ais, G.player]) {
      const key = r.isPlayer ? 'YOU' : r.name;
      G.cup.points[key] = (G.cup.points[key] || 0) + (CUP_POINTS[r.pos - 1] || 0);
    }
    if (G.cup.race >= 3) {
      const table = Object.entries(G.cup.points).sort((a, b) => b[1] - a[1]);
      if (table[0] && table[0][0] === 'YOU') awardFeat(G.save, 'cup');
    }
  }
  sfx.finish();
}

function update(dt) {
  G.time += dt;
  if (G.paused) return;
  if (G.state === 'countdown') {
    G.countdown -= dt;
    const n = Math.ceil(G.countdown);
    if (n !== G.counted && n >= 0) { G.counted = n; sfx.count(n === 0); }
    if (G.countdown <= -0.45) { G.state = 'race'; G.lapStart = 0; }
    return;
  }
  if (G.state !== 'race') return;
  G.raceTime += dt;
  updatePlayer(dt);
  if (G.state !== 'race') return; // finished inside updatePlayer
  const prevPos = G.player.pos;
  for (const ai of G.ais) updateAI(G, ai, dt, rand);
  updatePositions();
  if (G.player.pos < prevPos) { feat('overtake'); missionTick('overtake'); }
  const rival = G.ais.find((a) => a.name === G.rival);
  if (rival && !G.rivalBeaten && G.player.dist > rival.dist) {
    G.rivalBeaten = true;
    G.banner(`🎯 DUEL MENANG — ${G.rival} TERSALIP!`, '#f15bb5'); sfx.gate(); feat('duel');
  }
  // Gate countdown for the forecast panel.
  const p = G.player, len = G.track.length;
  let toGate = G.track.gateZ - p.z;
  if (toGate < 0) toGate += len;
  G.gateCountdown = toGate / Math.max(p.speed, MAX_SPEED * 0.35);
  updateAudio(dt, p.speed / MAX_SPEED, true);
}

function render() {
  renderRace(ctx, G);
  if (G.state === 'garage') drawGarage(ctx, G);
  else if (G.state === 'title') drawTitle(ctx, G);
  else if (G.state === 'results') drawResults(ctx, G);
  else drawHUD(ctx, G);
  const status = document.getElementById('status');
  if (status) status.textContent = G.state === 'race'
    ? `Lap ${Math.min(G.player.lap, LAPS)} of ${LAPS}, position ${G.player.pos} of 12, time ${fmtTime(G.raceTime)}`
    : `Pasar Malam Grand Prix, ${G.state}`;
}

// ---- Deterministic screenshot scenes (real renders of the game) ----
function stageShot(name) {
  G.autoGas = false;
  if (name === 'grid') {
    G.state = 'title'; G.position = G.track.length - 5600;
    G.save = { ...G.save, stamps: [{ track: 'Pasar Malam', pos: 1 }, { track: 'Dermaga Fajar', pos: 2 }],
      wins: 1, podiums: 2, races: 4, unlocked: 4, coins: 340,
      upgrades: { engine: 2, tires: 1, item: 1 },
      feats: ['drift', 'shortcut', 'item', 'overtake', 'top3', 'pit', 'duel', 'medal', 'garage'],
      bestLap: { pasar: 18.6, dermaga: 19.4, kebun: 20.1 } };
    return;
  }
  const p = G.player, len = G.track.length;
  const place = (ai, distAhead, x) => {
    ai.dist = p.dist + distAhead;
    ai.lap = Math.floor(ai.dist / len) + 1;
    ai.z = ai.dist - (ai.lap - 1) * len;
    ai.x = x; ai.speed = MAX_SPEED * 0.82;
  };
  if (name === 'cover' || name === 'action') {
    G.save = { ...G.save, stamps: [{ track: 'Pasar Malam', pos: 2 }, { track: 'Pasar Malam', pos: 1 }],
      wins: 1, podiums: 2, races: 4, unlocked: 4, coins: 340,
      upgrades: { engine: 2, tires: 1, item: 1 },
      feats: ['drift', 'shortcut', 'item', 'overtake', 'top3', 'pit', 'duel', 'medal', 'garage'],
      bestLap: { ...G.save.bestLap, [G.trackDef.id]: 18.6 } };
    G.lanterns = 5; G.missionCount = 5;
    G.cup = { race: 2, points: { YOU: 18, Sinta: 25, Bimo: 15, Rara: 12 } };
    G.rival = 'Sinta';
  }
  if (name === 'cover') {
    // Lap 2, P4, shortcut gate ahead on the right, sambal in the tray.
    p.lap = 2; p.z = G.track.paradeZ - 1500; p.x = 0.18;
    p.dist = len + p.z; p.speed = MAX_SPEED * 0.88; p.steerVis = 0.35; p.boost = 2;
    G.raceTime = 18.6 * (p.dist + 6500) / len; G.state = 'race'; G.time = 12.3;
    G.held = { id: 'sambal', icon: '🌶', label: 'SAMBAL BOOST', hint: 'fire boost 2.5s' };
    // Overtake drama around the hero: Rara spins from a petasan just
    // ahead-left, Bimo's payung shield is up ahead-right, Joko closes in.
    G.ais.forEach((ai, i) => place(ai, [3400, 1900, 1150, -1100, -2600, -4200, -5800, -7600, -9500, -11500, -13800][i],
      [-0.35, 0.55, -0.58, 0.62, -0.55, 0.15, -0.3, 0.6, -0.65, 0.25, -0.45][i]));
    G.ais[1].shield = 6; G.ais[2].spin = 1.4; G.ais[0].boost = 1;
    G.pickups = [{ lap: 2, z: G.track.gateZ - 3400, x: 0.55, taken: false },
      { lap: 2, z: G.track.gateZ - 9800, x: -0.5, taken: false }];
    G.banner('★ SHORTCUT OPEN — RIGHT LANE!', '#06d6a0');
  } else if (name === 'action') {
    // Final lap, P2, drifting with shield up and petasan ready.
    p.lap = 3; p.z = len * 0.34; p.x = -0.3;
    p.dist = 2 * len + p.z; p.speed = MAX_SPEED * 0.94; p.steerVis = -0.8;
    p.drift = 1; p.driftCharge = 1.25; p.shield = 6;
    G.raceTime = 18.6 * (p.dist - 4500) / len; G.state = 'race'; G.time = 30.7;
    G.held = { id: 'petasan', icon: '✦', label: 'PETASAN STUN', hint: 'spins kart ahead' };
    G.ais.forEach((ai, i) => place(ai, [1750, -1400, -3000, -5200, -7000, -9000, -11200, -13500, -16000, -18800, -22000][i],
      [0.34, -0.62, 0.45, -0.2, 0.6, -0.6, 0.1, -0.35, 0.55, -0.15, 0.3][i]));
    G.ais[0].shield = 6; G.ais[1].spin = 1.4;
    G.banner('🐉 FINAL LAP — GERBANG NAGA TERBUKA!', '#ffd166');
  } else if (name === 'garage') {
    G.state = 'garage'; G.time = 12.3;
    G.save = { ...G.save, coins: 340, upgrades: { engine: 2, tires: 1, item: 0 },
      stamps: [{ track: 'Pasar Malam', pos: 1 }], wins: 1, podiums: 2, races: 4, unlocked: 4,
      feats: ['drift', 'shortcut', 'item', 'overtake', 'top3', 'pit', 'duel', 'medal', 'garage'],
      bestLap: { pasar: 18.6, dermaga: 19.4, kebun: 20.1 } };
    G.banner('🔥 MESIN SAMBAL Lv2 — top speed +6%', '#ffd166');
  } else if (name === 'podium') {
    p.lap = 3; p.z = len * 0.05; p.x = 0;
    p.dist = 3 * len; p.speed = MAX_SPEED * 0.4;
    G.raceTime = 57.9; G.bestLap = 18.6; G.state = 'results'; G.time = 44.1;
    G.ais.forEach((ai, i) => place(ai, -1800 - i * 2400, [-0.4, 0.4, -0.2, 0.55, -0.6, 0.15, -0.35, 0.6, -0.5, 0.25, -0.1][i]));
    G.coinsEarned = 70 + 20; G.lanterns = 5;
    G.newStamp = { track: G.trackDef.name, pos: 1 };
    G.unlockedNow = 'GUNUNG BARA';
    G.cup = { race: 3, points: { YOU: 68, Sinta: 61, Bimo: 54, Rara: 47, Joko: 40 } };
  }
  G.position = ((p.z - 966) % len + len) % len;
  let toGate = G.track.gateZ - p.z; if (toGate < 0) toGate += len;
  G.gateCountdown = toGate / Math.max(p.speed, 1);
  updatePositions();
}

setupRace(0);
G.position = G.track.length - 5600;
G.autoGas = true; // holding nothing still rolls; W is full gas, S brakes
if (shot) {
  stageShot(shot);
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
window.__game = G;
window.__startRace = startRace;
