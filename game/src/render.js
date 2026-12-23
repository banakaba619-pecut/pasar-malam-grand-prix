// Scene rendering: dusk sky, ferris wheel, pseudo-3D road with curves
// and hills, roadside market sprites, item boxes, hazards and karts.

import { W, H, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, DRAW_DIST, clamp } from './config.js';
import { drawKart } from './karts.js';
import { gateState } from './track.js';
import { ghostGap } from './events.js';
import { drawDuskLayers, drawDragonGate, drawBoostFeel, drawGrade } from './festival.js';
import { drawParade } from './parade.js';

const SPRITE_W = { tent: 1450, stall: 1150, lantern: 340, boat: 1650, palm: 850, tea: 1150, crowd: 1300, vendor: 1050 };

export function drawSky(ctx, G) {
  const t = G.trackDef;
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, t.sky[0]); grad.addColorStop(0.55, t.sky[1]); grad.addColorStop(1, t.sky[2]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // stars (night market) / soft clouds (day circuits)
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 137.5 + G.skyShift * 0.2) % W, sy = (i * 53.7) % (H * 0.34);
    if (t.id === 'kebun') { ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(sx, 40 + sy * 0.5, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    else ctx.fillRect(sx, sy, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
  // moon / sun
  const mx = W * 0.82 - G.skyShift * 0.4, my = H * 0.14;
  ctx.fillStyle = t.sun;
  ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
  if (t.id === 'pasar') { ctx.fillStyle = t.sky[0]; ctx.beginPath(); ctx.arc(mx + 14, my - 8, 26, 0, Math.PI * 2); ctx.fill(); }
  drawDuskLayers(ctx, G);
  // ferris wheel silhouette with lit cabins, parallax against the sky
  drawFerris(ctx, W * 0.16 - G.skyShift * 0.7, H * 0.47, 118, G.time);
  drawBalloon(ctx, G);
  drawMarketTrain(ctx, G);
  drawKites(ctx, G);
  if (G.player && G.player.lap >= 2 && ['pasar', 'lentera', 'bara'].includes(t.id)) drawFireworks(ctx, G);
  if (G.player && G.player.lap === 2) drawConfetti(ctx, G);
  // ground base
  ctx.fillStyle = t.grass[1]; ctx.fillRect(0, H * 0.58, W, H * 0.42);
}

function drawFerris(ctx, cx, baseY, r, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(86,60,150,0.95)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx - r * 0.55, baseY); ctx.lineTo(cx, baseY - r); ctx.lineTo(cx + r * 0.55, baseY); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(cx, baseY - r, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, baseY - r, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  const cols = ['#ffd166', '#ef476f', '#06d6a0', '#00bbf9', '#f15bb5', '#ff8c42'];
  for (let i = 0; i < 12; i++) {
    const a = time * 0.12 + (i / 12) * Math.PI * 2;
    const x = cx + Math.cos(a) * r, y = baseY - r + Math.sin(a) * r;
    ctx.strokeStyle = 'rgba(120,90,190,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, baseY - r); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.roundRect(x - 9, y - 2, 18, 15, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,243,196,0.95)';
    ctx.beginPath(); ctx.arc(x, y + 5, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(cx, baseY - r, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Kites over the market, drifting with parallax.
function drawKites(ctx, G) {
  const cols = ['#00bbf9', '#f15bb5', '#ffd166', '#06d6a0', '#ff8c42'];
  for (let i = 0; i < 5; i++) {
    const kx = ((i * 211 + G.time * (14 + i * 4) - G.skyShift * 0.5) % (W + 120)) - 60;
    const ky = 62 + (i % 3) * 44 + Math.sin(G.time * 1.7 + i * 2) * 10;
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.moveTo(kx, ky - 16); ctx.lineTo(kx + 13, ky); ctx.lineTo(kx, ky + 19); ctx.lineTo(kx - 13, ky);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(kx, ky + 19);
    ctx.quadraticCurveTo(kx - 8, ky + 40, kx + Math.sin(G.time * 3 + i) * 9, ky + 58); ctx.stroke();
  }
}

// Festival confetti rain on lap 2.
function drawConfetti(ctx, G) {
  const cols = ['#ffd166', '#ef476f', '#06d6a0', '#00bbf9', '#f15bb5'];
  for (let i = 0; i < 46; i++) {
    const x = (i * 173.3 + Math.sin(G.time * 2 + i) * 18) % W;
    const y = ((i * 97.7 + G.time * 130) % (H * 0.72));
    ctx.save(); ctx.translate(x, y); ctx.rotate(G.time * 3 + i);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function project(p, camX, camY, camZ) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = (p.world.y || 0) - camY;
  p.camera.z = (p.world.z || 0) - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * W) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function renderRace(ctx, G) {
  const track = G.track, t = G.trackDef, p = G.player;
  const base = track.segments[Math.floor(G.position / SEG_LEN) % track.segments.length];
  const basePct = (G.position % SEG_LEN) / SEG_LEN;
  const playerSeg = track.segments[Math.floor(p.z / SEG_LEN) % track.segments.length];
  const playerPct = (p.z % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  let maxY = H, x = 0, dx = -(base.curve * basePct);

  drawSky(ctx, G);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(base.index + n) % track.segments.length];
    seg.looped = seg.index < base.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2);
    seg.clip = maxY;
    const camZ = G.position - (seg.looped ? track.length : 0);
    project(seg.p1, p.x * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, p.x * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    const c = seg.color;
    ctx.fillStyle = t.grass[c];
    ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
    const r1 = seg.p1.screen.w / 7, r2 = seg.p2.screen.w / 7;
    polygon(ctx, seg.p1.screen.x - seg.p1.screen.w - r1, seg.p1.screen.y,
      seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x - seg.p2.screen.w - r2, seg.p2.screen.y, t.rumble[c]);
    polygon(ctx, seg.p1.screen.x + seg.p1.screen.w + r1, seg.p1.screen.y,
      seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x + seg.p2.screen.w + r2, seg.p2.screen.y, t.rumble[c]);
    polygon(ctx, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y, t.road[c]);
    if (c === 0) {
      const l1 = seg.p1.screen.w / 42, l2 = seg.p2.screen.w / 42;
      for (const laneX of [-0.34, 0.34]) {
        polygon(ctx, seg.p1.screen.x + laneX * seg.p1.screen.w - l1, seg.p1.screen.y,
          seg.p1.screen.x + laneX * seg.p1.screen.w + l1, seg.p1.screen.y,
          seg.p2.screen.x + laneX * seg.p2.screen.w + l2, seg.p2.screen.y,
          seg.p2.screen.x + laneX * seg.p2.screen.w - l2, seg.p2.screen.y, t.lane);
      }
    }
    // start/finish checker band
    if (seg.index < 3) {
      const cols = 8;
      for (let i = 0; i < cols; i++) {
        const fx1 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * i) / cols;
        const fx2 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * (i + 1)) / cols;
        const gx1 = seg.p2.screen.x - seg.p2.screen.w + (2 * seg.p2.screen.w * i) / cols;
        const gx2 = seg.p2.screen.x - seg.p2.screen.w + (2 * seg.p2.screen.w * (i + 1)) / cols;
        polygon(ctx, fx1, seg.p1.screen.y, fx2, seg.p1.screen.y, gx2, seg.p2.screen.y, gx1, seg.p2.screen.y,
          (i + seg.index) % 2 ? '#14141f' : '#ffffff');
      }
    }
    if (seg.fog > 0.02) {
      ctx.fillStyle = `${t.fog}${(seg.fog * 0.82).toFixed(3)})`;
      ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
    }
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  drawDragonGate(ctx, G);
  // Sprites, boxes, hazards and karts back-to-front.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const scale = seg.p1.screen.scale;
    for (const spr of seg.sprites) drawSprite(ctx, G, seg, spr, scale);
    for (const box of seg.boxes) {
      if (box.taken > G.time) continue;
      const bx = seg.p1.screen.x + scale * box.x * ROAD_W * (W / 2);
      const bw = scale * 330 * (W / 2);
      if (bw < 4 || bw > 92 || seg.p1.screen.y > seg.clip + bw) continue;
      drawItemBox(ctx, bx, seg.p1.screen.y - Math.sin(G.time * 4 + seg.index) * bw * 0.12, bw, G.time);
    }
    for (const pad of seg.pads) {
      const px = seg.p1.screen.x + scale * pad.x * ROAD_W * (W / 2);
      const pw = scale * 760 * (W / 2);
      if (pw < 6) continue;
      ctx.fillStyle = 'rgba(255,209,102,0.85)';
      ctx.beginPath();
      ctx.moveTo(px - pw / 2, seg.p1.screen.y); ctx.lineTo(px, seg.p1.screen.y - pw * 0.34);
      ctx.lineTo(px + pw / 2, seg.p1.screen.y); ctx.lineTo(px, seg.p1.screen.y - pw * 0.14);
      ctx.closePath(); ctx.fill();
    }
    for (const hz of G.hazards) {
      const hzSeg = Math.floor(((hz.z % track.length) + track.length) % track.length / SEG_LEN);
      if (hzSeg !== seg.index) continue;
      const hx = seg.p1.screen.x + scale * hz.x * ROAD_W * (W / 2);
      const hw = scale * 520 * (W / 2);
      if (hw < 4) continue;
      if (hz.kind === 'banana') {
        ctx.font = `${hw}px system-ui`; ctx.textAlign = 'center';
        ctx.fillText('🍌', hx, seg.p1.screen.y);
      } else {
        ctx.fillStyle = 'rgba(138,201,38,0.4)';
        ctx.beginPath(); ctx.ellipse(hx, seg.p1.screen.y, hw * 1.5, hw * 0.32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.font = `${hw * 0.9}px system-ui`; ctx.textAlign = 'center';
        ctx.fillText('🧋', hx, seg.p1.screen.y - hw * 0.1);
      }
    }
    for (const pk of (G.pickups || [])) {
      if (pk.taken || pk.lap !== G.player.lap) continue;
      const pkSeg = Math.floor(pk.z / SEG_LEN) % track.segments.length;
      if (pkSeg !== seg.index) continue;
      const px = seg.p1.screen.x + scale * pk.x * ROAD_W * (W / 2);
      const pw = scale * 620 * (W / 2);
      if (pw < 5 || pw > 118) continue;
      const bob = Math.sin(G.time * 3.4 + pk.z * 0.001) * pw * 0.14;
      ctx.save();
      ctx.shadowColor = '#ffd166'; ctx.shadowBlur = pw * 0.4;
      ctx.fillStyle = '#ff595e';
      ctx.beginPath(); ctx.ellipse(px, seg.p1.screen.y - pw * 0.62 + bob, pw * 0.3, pw * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.ellipse(px, seg.p1.screen.y - pw * 0.62 + bob, pw * 0.15, pw * 0.24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = `900 ${pw * 0.34}px system-ui`; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff'; ctx.fillText('🪙', px, seg.p1.screen.y - pw * 0.5 + bob);
      ctx.restore();
    }
    for (const ai of G.ais) {
      const aiSeg = Math.floor(ai.z / SEG_LEN) % track.segments.length;
      if (aiSeg !== seg.index) continue;
      const pct = (ai.z % SEG_LEN) / SEG_LEN;
      const sx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct
        + scale * ai.x * ROAD_W * (W / 2);
      const sy = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      const kw = Math.min(300, scale * 720 * (W / 2));
      if (kw < 5 || sy > seg.clip + kw) continue;
      drawKart(ctx, sx, sy, kw, ai.color, {
        flame: ai.boost > 0 ? 1.2 : 0, shield: ai.shield, time: G.time,
        spinA: ai.spin > 0 ? G.time : 0, number: ai.pos,
        bounce: Math.sin(G.time * 18 + ai.wobble) * kw * 0.012,
        label: kw > 52 && kw < 230 ? `${ai.pos} ${ai.name}` : null,
        labelColor: ai.color.color,
      });
    }
  }

  if (G.state === 'title' || G.state === 'results') return;
  drawGhostKart(ctx, G);
  drawParade(ctx, G);
  // Player kart, big in the foreground.
  const speedRatio = clamp(p.speed / (SEG_LEN * 62), 0, 1.4);
  const bounce = Math.sin(G.time * 22) * 2.2 * speedRatio;
  if (p.drift > 0) drawDriftSmoke(ctx, G);
  drawKart(ctx, W / 2 + p.steerVis * 30, H - 120 + bounce, 272, p.color, {
    steer: p.steerVis, hero: 1, time: G.time,
    flame: p.boost > 0 || p.surge > 0 ? 1.3 : speedRatio > 0.92 ? 0.45 : 0,
    ghost: p.ghost, shield: p.shield, spinA: p.spin > 0 ? G.time : 0,
  });
  if (p.draft > 0) drawKite(ctx, G);
  drawGrade(ctx, G);
  drawBoostFeel(ctx, G);
}

// Best-lap ghost: translucent kart at its true pace gap.
function drawGhostKart(ctx, G) {
  const gap = ghostGap(G);
  if (Math.abs(gap) > 14000 || G.state !== 'race') return;
  const ahead = gap >= 0;
  const t = clamp(Math.abs(gap) / 14000, 0, 1);
  const kw = 152 - t * 98;
  const gx = W / 2 + Math.sin(G.raceTime * 0.7) * 44 + (ahead ? 168 : -168);
  const gy = H - 176 - t * 160;
  ctx.save(); ctx.globalAlpha = 0.5;
  drawKart(ctx, gx, gy, kw, { color: '#bfe8ff', trim: '#ffffff', helmet: '#e8f6ff' },
    { ghost: 1, label: `👻 GHOST ${ahead ? '+' : ''}${(gap / 12400).toFixed(1)}s` });
  ctx.restore();
}

function drawFireworks(ctx, G) {
  const cols = ['#ffd166', '#ef476f', '#06d6a0', '#00bbf9', '#f15bb5'];
  for (let b = 0; b < 3; b++) {
    const cycle = (G.time * 0.45 + b * 0.37) % 1;
    const cx = W * (0.3 + b * 0.24) + Math.sin(b * 9) * 40, cy = H * (0.16 + (b % 2) * 0.07);
    const r = cycle * 74;
    ctx.save(); ctx.globalAlpha = 1 - cycle;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.fillStyle = cols[(i + b) % cols.length];
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82 + cycle * cycle * 26, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawDriftSmoke(ctx, G) {
  ctx.save();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI + G.time * 3;
    const x = W / 2 + Math.cos(a) * (120 + (i % 4) * 18), y = H - 72 + Math.sin(a) * 14;
    ctx.fillStyle = `rgba(255,255,255,${0.15 + (i % 3) * 0.08})`;
    ctx.beginPath(); ctx.arc(x, y, 13 + (i % 4) * 6, 0, Math.PI * 2); ctx.fill();
  }
  // Drift sparks flying off the rear tires, charge-coloured.
  const spark = G.player.driftCharge >= 1 ? '#ffd166' : '#00bbf9';
  ctx.fillStyle = spark;
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const x = W / 2 + side * (140 + ((i * 37 + G.time * 260) % 70));
    const y = H - 84 + ((i * 23 + G.time * 180) % 40);
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawKite(ctx, G) {
  const kx = W / 2 + Math.sin(G.time * 2.2) * 90, ky = H * 0.3 + Math.cos(G.time * 3) * 16;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(W / 2, H - 150); ctx.quadraticCurveTo(W / 2 + 40, H * 0.55, kx, ky + 26); ctx.stroke();
  ctx.fillStyle = '#00bbf9';
  ctx.beginPath(); ctx.moveTo(kx, ky - 30); ctx.lineTo(kx + 26, ky); ctx.lineTo(kx, ky + 34); ctx.lineTo(kx - 26, ky);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(kx, ky - 30); ctx.lineTo(kx + 26, ky); ctx.lineTo(kx, ky); ctx.closePath(); ctx.fill();
}

function drawItemBox(ctx, cx, baseY, w, time) {
  const h = w * 0.92, y = baseY - h;
  ctx.save();
  ctx.shadowColor = '#ffd166'; ctx.shadowBlur = w * 0.35;
  const grad = ctx.createLinearGradient(cx - w / 2, y, cx + w / 2, baseY);
  grad.addColorStop(0, '#ffe29a'); grad.addColorStop(0.5, '#ffb703'); grad.addColorStop(1, '#fb8500');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y, w, h, w * 0.14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#7a3b00'; ctx.lineWidth = Math.max(1.5, w * 0.045); ctx.stroke();
  ctx.fillStyle = '#7a3b00';
  ctx.font = `900 ${w * 0.62}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', cx, y + h * 0.54);
  ctx.restore();
}

const TENT_COLS = [['#ef476f', '#ffffff'], ['#118ab2', '#ffd166'], ['#06d6a0', '#ffffff'], ['#ff8c42', '#29335c']];

function drawSprite(ctx, G, seg, spr, scale) {
  const roadHalf = seg.p1.screen.w;
  const baseX = seg.p1.screen.x + scale * spr.offset * ROAD_W * (W / 2);
  const baseY = seg.p1.screen.y;
  if (spr.kind === 'lights') {
    if (roadHalf < 26) return;
    const topY = baseY - roadHalf * 1.15;
    ctx.strokeStyle = 'rgba(20,12,44,0.65)'; ctx.lineWidth = Math.max(1, roadHalf * 0.012);
    ctx.beginPath();
    ctx.moveTo(baseX - roadHalf * 1.25, topY);
    ctx.quadraticCurveTo(baseX, topY + roadHalf * 0.34, baseX + roadHalf * 1.25, topY);
    ctx.stroke();
    const cols = ['#ffd166', '#ef476f', '#06d6a0', '#00bbf9', '#ff8c42'];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, x = baseX - roadHalf * 1.25 + t * roadHalf * 2.5;
      const y = topY + Math.sin(t * Math.PI) * roadHalf * 0.17 + roadHalf * 0.03;
      ctx.fillStyle = cols[(i + seg.index) % cols.length];
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, roadHalf * 0.035), 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (spr.kind === 'gantry' || spr.kind === 'gate' || spr.kind === 'pit') {
    if (roadHalf < 20) return;
    drawArch(ctx, G, seg, spr, baseX, baseY, roadHalf);
    return;
  }
  const w = scale * (SPRITE_W[spr.kind] || 1200) * spr.s * (W / 2);
  if (w < 5 || w > 340 || baseY > seg.clip + w) return;
  const seed = seg.index * 7 + (spr.offset > 0 ? 3 : 0);
  ctx.save();
  ctx.translate(baseX, baseY);
  if (spr.kind === 'tent' || spr.kind === 'stall') {
    const [c1, c2] = TENT_COLS[seed % TENT_COLS.length];
    ctx.fillStyle = '#3a2b20'; ctx.fillRect(-w * 0.42, -w * 0.34, w * 0.84, w * 0.34);
    ctx.fillStyle = '#ffe9b0'; ctx.fillRect(-w * 0.36, -w * 0.3, w * 0.72, w * 0.2);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#ef476f','#ffd166','#06d6a0','#00bbf9','#ff8c42'][(seed+i)%5];
      ctx.beginPath(); ctx.arc(-w*0.26 + i*w*0.13, -w*0.17, w*0.045, 0, Math.PI*2); ctx.fill(); }
    ctx.fillStyle = 'rgba(58,43,32,0.85)'; ctx.fillRect(-w*0.42, -w*0.1, w*0.84, w*0.045);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? c1 : c2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.55 + (i * w * 1.1) / 6, -w * 0.34);
      ctx.lineTo(0, -w * 0.78);
      ctx.lineTo(-w * 0.55 + ((i + 1) * w * 1.1) / 6, -w * 0.34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -w * 0.8, w * 0.045, 0, Math.PI * 2); ctx.fill();
    if (spr.kind === 'stall') {
      ctx.font = `${w * 0.2}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText(['🍢', '🧋', '🍜', '🎈'][seed % 4], 0, -w * 0.12);
    }
  } else if (spr.kind === 'lantern') {
    ctx.strokeStyle = '#241a3d'; ctx.lineWidth = Math.max(2, w * 0.05);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -w * 1.5); ctx.stroke();
    const cols = ['#ff595e', '#ffd166', '#06d6a0', '#f15bb5'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[(seed + i) % cols.length];
      ctx.shadowColor = cols[(seed + i) % cols.length]; ctx.shadowBlur = w * 0.18;
      ctx.beginPath(); ctx.ellipse(0, -w * (1.42 - i * 0.34), w * 0.17, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (spr.kind === 'palm') {
    ctx.strokeStyle = '#5b4636'; ctx.lineWidth = Math.max(2, w * 0.06);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(w * 0.12, -w * 0.7, w * 0.3, -w * 1.25); ctx.stroke();
    ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = Math.max(2, w * 0.045);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI - 0.2;
      ctx.beginPath(); ctx.moveTo(w * 0.3, -w * 1.25);
      ctx.quadraticCurveTo(w * 0.3 + Math.cos(a) * w * 0.5, -w * 1.25 - Math.sin(a) * w * 0.34,
        w * 0.3 + Math.cos(a) * w * 0.72, -w * 1.05 - Math.sin(a) * w * 0.2);
      ctx.stroke();
    }
  } else if (spr.kind === 'boat') {
    ctx.fillStyle = ['#118ab2', '#e4572e', '#06d6a0'][seed % 3];
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -w * 0.18); ctx.lineTo(w * 0.5, -w * 0.18);
    ctx.lineTo(w * 0.34, 0); ctx.lineTo(-w * 0.34, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2b20'; ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.beginPath(); ctx.moveTo(0, -w * 0.18); ctx.lineTo(0, -w * 0.95); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, -w * 0.95); ctx.lineTo(w * 0.36, -w * 0.3); ctx.lineTo(0, -w * 0.3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -w * 0.98, w * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (spr.kind === 'crowd') {
    // Animated spectators: bobbing bodies, waving arms, flags.
    const cols = ['#ef476f', '#ffd166', '#06d6a0', '#00bbf9', '#f15bb5', '#ff8c42', '#ffffff'];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 7; i++) {
        const px = -w * 0.45 + i * w * 0.15 + row * w * 0.06;
        const bob = Math.abs(Math.sin(G.time * 6 + seed + i * 1.3 + row)) * w * 0.05;
        const py = -row * w * 0.16 - bob;
        ctx.fillStyle = cols[(seed + i + row * 3) % cols.length];
        ctx.beginPath(); ctx.roundRect(px - w * 0.045, py - w * 0.3, w * 0.09, w * 0.3, w * 0.03); ctx.fill();
        ctx.fillStyle = '#f2c49b';
        ctx.beginPath(); ctx.arc(px, py - w * 0.37, w * 0.05, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = cols[(seed + i + 2) % cols.length]; ctx.lineWidth = Math.max(1.5, w * 0.022);
        const wave = Math.sin(G.time * 8 + i * 2 + seed) * w * 0.05;
        ctx.beginPath(); ctx.moveTo(px, py - w * 0.26); ctx.lineTo(px + w * 0.09, py - w * 0.44 + wave); ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(w * 0.42, -w * 0.72); ctx.lineTo(w * 0.62, -w * 0.64); ctx.lineTo(w * 0.42, -w * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2b20'; ctx.lineWidth = Math.max(1.5, w * 0.02);
    ctx.beginPath(); ctx.moveTo(w * 0.42, -w * 0.72); ctx.lineTo(w * 0.42, 0); ctx.stroke();
  } else if (spr.kind === 'vendor') {
    // Pedagang cart: wheels, umbrella, steaming pots.
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-w * 0.4, -w * 0.42, w * 0.8, w * 0.34);
    ctx.fillStyle = '#ffe9b0'; ctx.fillRect(-w * 0.34, -w * 0.38, w * 0.68, w * 0.16);
    for (const wx of [-0.26, 0.26]) {
      ctx.fillStyle = '#241a3d';
      ctx.beginPath(); ctx.arc(w * wx, -w * 0.02, w * 0.09, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(w * wx, -w * 0.02, w * 0.035, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#3a2b20'; ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.beginPath(); ctx.moveTo(0, -w * 0.42); ctx.lineTo(0, -w * 0.86); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#06d6a0' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-w * 0.55 + (i * w * 1.1) / 6, -w * 0.72);
      ctx.lineTo(0, -w * 0.98);
      ctx.lineTo(-w * 0.55 + ((i + 1) * w * 1.1) / 6, -w * 0.72);
      ctx.closePath(); ctx.fill();
    }
    ctx.font = `${w * 0.22}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText(['🍜', '🍢', '🧋'][seed % 3], 0, -w * 0.16);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1.2, w * 0.018);
    for (let i = 0; i < 2; i++) {
      const sx = -w * 0.14 + i * w * 0.28;
      ctx.beginPath(); ctx.moveTo(sx, -w * 0.46);
      ctx.quadraticCurveTo(sx + Math.sin(G.time * 4 + i) * w * 0.04, -w * 0.58, sx, -w * 0.68); ctx.stroke();
    }
  } else if (spr.kind === 'tea') {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#3e7d4e', '#57a75a', '#6fbf73'][i];
      ctx.beginPath();
      ctx.ellipse(0, -w * (0.14 + i * 0.2), w * (0.52 - i * 0.11), w * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawArch(ctx, G, seg, spr, cx, baseY, roadHalf) {
  const isGate = spr.kind === 'gate';
  const isPit = spr.kind === 'pit';
  const gate = gateState(G.player.lap);
  const open = !isGate || gate.mode !== 'closed';
  const archW = (isGate || isPit) ? roadHalf * 0.62 : roadHalf * 2.3;
  const archCx = isGate ? seg.p1.screen.x + roadHalf * 0.72
    : isPit ? seg.p1.screen.x - roadHalf * 0.72 : cx;
  const topY = baseY - roadHalf * ((isGate || isPit) ? 0.95 : 1.25);
  ctx.save();
  ctx.fillStyle = isPit ? '#00bbf9' : isGate ? (open ? '#06d6a0' : '#8d2f39') : '#29335c';
  ctx.fillRect(archCx - archW / 2, topY, Math.max(3, roadHalf * 0.07), baseY - topY);
  ctx.fillRect(archCx + archW / 2 - Math.max(3, roadHalf * 0.07), topY, Math.max(3, roadHalf * 0.07), baseY - topY);
  ctx.fillStyle = isPit ? '#0a5d7d' : isGate ? (open ? '#0a7d5c' : '#6e2230') : '#1b1040';
  ctx.beginPath(); ctx.roundRect(archCx - archW / 2 - 4, topY - roadHalf * 0.3, archW + 8, roadHalf * 0.34, 6); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.font = `900 ${Math.max(9, roadHalf * 0.19)}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = isPit ? '🛠 PIT PASAR' : isGate ? `★ ${gate.label}` : `★ ${G.trackDef.name} ★`;
  ctx.fillText(label, archCx, topY - roadHalf * 0.13);
  if (isGate && !open) {
    ctx.fillStyle = 'rgba(228,87,46,0.85)';
    for (let i = 0; i < 4; i++)
      ctx.fillRect(archCx - archW / 2, baseY - (i + 1) * roadHalf * 0.16, archW, roadHalf * 0.07);
  }
  if ((isGate && open) || isPit) {
    ctx.fillStyle = 'rgba(255,209,102,0.9)';
    for (let i = 0; i < 5; i++) {
      const lx = archCx - archW / 2 + ((i + 0.5) * archW) / 5;
      ctx.beginPath(); ctx.arc(lx, topY + roadHalf * 0.1 + Math.sin(G.time * 5 + i) * 2, Math.max(2, roadHalf * 0.045), 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Hot-air balloon drifting over the market, banner trailing.
function drawBalloon(ctx, G) {
  const bx = W * 0.66 + Math.sin(G.time * 0.22) * 130 - G.skyShift * 0.2;
  const by = 92 + Math.sin(G.time * 0.8) * 12;
  ctx.save();
  const cols = ['#ef476f', '#ffd166', '#06d6a0', '#00bbf9'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.ellipse(bx, by, 44 - i * 10, 52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(bx, by, 15, 52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,20,50,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx - 20, by + 42); ctx.lineTo(bx - 11, by + 68);
  ctx.moveTo(bx + 20, by + 42); ctx.lineTo(bx + 11, by + 68);
  ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath(); ctx.roundRect(bx - 13, by + 68, 26, 17, 3); ctx.fill();
  // trailing banner
  ctx.fillStyle = '#f15bb5';
  ctx.beginPath();
  ctx.moveTo(bx - 14, by + 76);
  ctx.quadraticCurveTo(bx - 78, by + 66 + Math.sin(G.time * 4) * 5, bx - 128, by + 80);
  ctx.lineTo(bx - 128, by + 96);
  ctx.quadraticCurveTo(bx - 78, by + 84, bx - 14, by + 90);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('GRAND PRIX', bx - 72, by + 86);
  ctx.restore();
}

// Market train crossing the hills, lit windows, steam puffs.
function drawMarketTrain(ctx, G) {
  const cycle = (G.time * 26 + 620 - G.skyShift * 0.9) % (W + 760);
  const tx = W + 380 - cycle, ty = H * 0.545;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,14,40,0.7)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, ty + 16); ctx.lineTo(W, ty + 16); ctx.stroke();
  const cols = ['#e4572e', '#118ab2', '#06d6a0', '#9b5de5'];
  for (let car = 0; car < 4; car++) {
    const x = tx + car * 104;
    ctx.fillStyle = cols[car];
    ctx.beginPath(); ctx.roundRect(x, ty - 30, 96, 42, 7); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    for (let win = 0; win < 4; win++) ctx.fillRect(x + 10 + win * 22, ty - 20, 15, 14);
    ctx.fillStyle = '#241a3d';
    for (const wx of [18, 76]) { ctx.beginPath(); ctx.arc(x + wx, ty + 14, 8, 0, Math.PI * 2); ctx.fill(); }
  }
  // locomotive + steam
  ctx.fillStyle = '#29335c';
  ctx.beginPath(); ctx.roundRect(tx - 92, ty - 38, 86, 50, 8); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(tx - 92, ty - 38, 86, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const sx = tx - 70 - i * 26, sy = ty - 52 - i * 13 - Math.sin(G.time * 5 + i) * 3;
    ctx.beginPath(); ctx.arc(sx, sy, 9 + i * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
