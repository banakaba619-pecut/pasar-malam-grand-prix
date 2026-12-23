// The 12 karts: grid, AI driving (racing line, rubber-banding, items,
// spins), and the vector kart sprite drawn from behind.

import { KARTS, MAX_SPEED, clamp } from './config.js';
import { aiUseItem } from './items.js';

export function makeRacers(rand) {
  const player = {
    isPlayer: true, name: KARTS[0].name, color: KARTS[0], x: 0, z: 0, lap: 1,
    dist: 0, speed: 0, pos: 12, boost: 0, shield: 0, magnet: 0, draft: 0,
    ghost: 0, surge: 0, spin: 0, steerVis: 0, drift: 0, driftCharge: 0,
  };
  const ais = KARTS.slice(1).map((kart, i) => ({
    isPlayer: false, name: kart.name, color: kart,
    // Staggered grid ahead of the player: two columns, front row furthest.
    x: i % 2 === 0 ? -0.45 : 0.45,
    z: 2600 - Math.floor(i / 2) * 420,
    lap: 1, dist: 0, speed: 0, pos: i + 1,
    skill: 0.925 + rand() * 0.065, wobble: rand() * Math.PI * 2,
    boost: 0, shield: 0, spin: 0, slow: 0, itemTimer: 6 + rand() * 14,
    finished: 0,
  }));
  for (const ai of ais) ai.dist = ai.z;
  player.dist = 0;
  return { player, ais };
}

export function updateAI(G, ai, dt, rand) {
  const trackLen = G.track.length;
  ai.boost = Math.max(0, ai.boost - dt);
  ai.shield = Math.max(0, ai.shield - dt);
  ai.slow = Math.max(0, ai.slow - dt);
  if (ai.spin > 0) {
    ai.spin -= dt;
    ai.speed = Math.max(0, ai.speed - MAX_SPEED * 1.4 * dt);
  } else {
    // Rubber-banding keeps the pack honest but beatable: leaders ease
    // off a touch, trailers push, nobody teleports.
    const gap = ai.dist - G.player.dist;
    const band = clamp(1 - gap / 90000, 0.94, 1.05);
    let target = MAX_SPEED * ai.skill * band;
    if (ai.boost > 0) target *= 1.28;
    if (ai.slow > 0) target *= 0.55;
    ai.speed += clamp(target - ai.speed, -MAX_SPEED * dt, MAX_SPEED * 0.35 * dt);
    // Racing line: drift toward the inside of the coming curve, wobble.
    const seg = G.track.segments[Math.floor(ai.z / 200) % G.track.segments.length];
    const lineX = clamp(-seg.curve * 0.16, -0.7, 0.7) + Math.sin(G.time * 0.7 + ai.wobble) * 0.18;
    ai.x += clamp(lineX - ai.x, -dt * 0.9, dt * 0.9);
    ai.x = clamp(ai.x, -0.92, 0.92);
  }
  ai.z += ai.speed * dt;
  if (ai.z >= trackLen) { ai.z -= trackLen; ai.lap += 1; }
  ai.dist = (ai.lap - 1) * trackLen + ai.z;
  ai.itemTimer -= dt;
  if (ai.itemTimer <= 0 && G.state === 'race') {
    ai.itemTimer = 10 + rand() * 16;
    aiUseItem(G, ai, rand);
  }
}

// Rear-view vector kart. (cx, cy) is the ground contact centre, w = width.
export function drawKart(ctx, cx, cy, w, kart, opts = {}) {
  const { steer = 0, bounce = 0, flame = 0, ghost = 0, shield = 0, spinA = 0, label = null, hero = 0, time = 0 } = opts;
  const h = w * 0.62;
  ctx.save();
  ctx.translate(cx, cy + bounce);
  if (spinA) ctx.rotate(Math.sin(spinA * 14) * 0.5);
  ctx.globalAlpha = ghost > 0 ? 0.45 : 1;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, w * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  const tilt = steer * w * 0.03;
  ctx.translate(tilt, 0);
  // rear wheels
  ctx.fillStyle = '#191b26';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.roundRect(s * w * 0.5 - w * 0.11, -h * 0.42, w * 0.22, h * 0.42, w * 0.06); ctx.fill();
    ctx.fillStyle = kart.trim;
    ctx.beginPath(); ctx.arc(s * w * 0.5, -h * 0.2, w * 0.055, 0, Math.PI * 2); ctx.fill();
    if (hero) { // tread stripes + warm rim light on the outer edge
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let tI = 0; tI < 3; tI++)
        ctx.fillRect(s * w * 0.5 - w * 0.1, -h * (0.36 - tI * 0.13), w * 0.2, h * 0.035);
      ctx.strokeStyle = 'rgba(255,170,90,0.85)'; ctx.lineWidth = w * 0.016;
      ctx.beginPath();
      ctx.moveTo(s * w * 0.61, -h * 0.4); ctx.lineTo(s * w * 0.61, -h * 0.04);
      ctx.stroke();
    }
    ctx.fillStyle = '#191b26';
  }
  // body (hero gets a dusk-lit gradient, rivals a flat fill)
  if (hero) {
    const bg = ctx.createLinearGradient(0, -h * 0.55, 0, 0);
    bg.addColorStop(0, '#ffe29a'); bg.addColorStop(0.45, kart.color); bg.addColorStop(1, '#e4572e');
    ctx.fillStyle = bg;
  } else ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.08); ctx.lineTo(-w * 0.34, -h * 0.52);
  ctx.lineTo(w * 0.34, -h * 0.52); ctx.lineTo(w * 0.42, -h * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.fillRect(-w * 0.4, -h * 0.2, w * 0.8, h * 0.09);
  if (hero) { // racing number plate, readable at cover scale
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.roundRect(-w * 0.13, -h * 0.46, w * 0.26, h * 0.2, w * 0.03); ctx.fill();
    ctx.fillStyle = '#1b1040';
    ctx.font = `900 ${w * 0.15}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('12', 0, -h * 0.355);
  }
  // seat + driver torso
  ctx.fillStyle = '#23263a';
  ctx.beginPath(); ctx.roundRect(-w * 0.2, -h * 0.78, w * 0.4, h * 0.4, w * 0.08); ctx.fill();
  ctx.fillStyle = kart.trim;
  ctx.beginPath(); ctx.roundRect(-w * 0.16, -h * 0.72, w * 0.32, h * 0.3, w * 0.07); ctx.fill();
  // arms to wheel
  ctx.strokeStyle = kart.trim; ctx.lineWidth = w * 0.07; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * w * 0.14, -h * 0.62);
    ctx.lineTo(s * w * 0.24 + steer * w * 0.04, -h * 0.46); ctx.stroke();
  }
  if (hero) { // fluttering scarf, speed-readable silhouette
    ctx.fillStyle = '#ef476f';
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(time * 11 + i * 1.4) * w * 0.03;
      ctx.beginPath();
      ctx.moveTo(-w * 0.05, -h * 0.92);
      ctx.quadraticCurveTo(-w * (0.24 + i * 0.09), -h * (1.0 - i * 0.05) + sway,
        -w * (0.38 + i * 0.1), -h * (0.88 - i * 0.07) + sway * 1.6);
      ctx.quadraticCurveTo(-w * (0.22 + i * 0.08), -h * (0.82 - i * 0.04),
        -w * 0.04, -h * 0.82);
      ctx.closePath(); ctx.fill();
    }
  }
  // helmet
  ctx.fillStyle = kart.helmet;
  ctx.beginPath(); ctx.arc(steer * w * 0.03, -h * 0.86, w * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(steer * w * 0.03 - w * 0.05, -h * 0.93, w * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = kart.color;
  ctx.fillRect(steer * w * 0.03 - w * 0.17, -h * 0.9, w * 0.34, h * 0.07);
  if (hero) { // centre stripe + sunset rim on the helmet
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(steer * w * 0.03 - w * 0.035, -h * 1.03, w * 0.07, h * 0.2);
    ctx.strokeStyle = 'rgba(255,170,90,0.95)'; ctx.lineWidth = w * 0.02;
    ctx.beginPath(); ctx.arc(steer * w * 0.03, -h * 0.86, w * 0.165, -0.5, 0.9); ctx.stroke();
  }
  // spoiler
  ctx.fillStyle = '#23263a';
  ctx.fillRect(-w * 0.3, -h * 0.62, w * 0.05, h * 0.2);
  ctx.fillRect(w * 0.25, -h * 0.62, w * 0.05, h * 0.2);
  ctx.fillStyle = hero ? kart.trim : kart.color;
  ctx.beginPath(); ctx.roundRect(-w * 0.46, -h * 0.7, w * 0.92, h * 0.1, w * 0.03); ctx.fill();
  if (hero) { // spoiler endplates + warm top edge
    ctx.fillStyle = kart.color;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.roundRect(s * w * 0.46 - w * 0.025, -h * 0.82, w * 0.05, h * 0.24, w * 0.015); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,220,150,0.9)';
    ctx.fillRect(-w * 0.46, -h * 0.7, w * 0.92, h * 0.025);
  }
  // exhausts + flames
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#3a3e55';
    ctx.beginPath(); ctx.arc(s * w * 0.18, -h * 0.14, w * 0.05, 0, Math.PI * 2); ctx.fill();
    if (flame > 0) {
      const fl = w * (0.22 + flame * 0.25) * (0.8 + Math.random() * 0.4);
      const fg = ctx.createLinearGradient(0, -h * 0.14, 0, -h * 0.14 + fl);
      fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.4, '#ff8c42'); fg.addColorStop(1, 'rgba(228,87,46,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(s * w * 0.18 - w * 0.05, -h * 0.12);
      ctx.lineTo(s * w * 0.18 + w * 0.05, -h * 0.12);
      ctx.lineTo(s * w * 0.18, -h * 0.12 + fl);
      ctx.closePath(); ctx.fill();
    }
  }
  if (shield > 0) {
    ctx.strokeStyle = 'rgba(126,200,227,0.9)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = 'rgba(126,200,227,0.16)';
    ctx.beginPath(); ctx.arc(0, -h * 0.5, w * 0.62, Math.PI, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h * 1.12); ctx.lineTo(0, -h * 1.3); ctx.stroke();
  }
  ctx.restore();
  if (label && w > 46) {
    ctx.save();
    ctx.font = `700 ${Math.max(11, w * 0.13)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(10,8,30,0.72)';
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy - h - w * 0.3, tw, w * 0.2, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, cx, cy - h - w * 0.3 + w * 0.15);
    ctx.restore();
  }
}
