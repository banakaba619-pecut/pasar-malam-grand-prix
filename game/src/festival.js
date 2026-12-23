// Festival signature art: painterly dusk layers and the dragon gate
// that wakes on the final lap (the lap-3 boost gate, per JADWAL PASAR).

import { W, H, clamp } from './config.js';

// Layered dusk: brush bands, sun glow, three mountain depths, mist.
export function drawDuskLayers(ctx, G) {
  const t = G.trackDef;
  ctx.save();
  // Horizontal painterly brush bands across the sky.
  for (let i = 0; i < 9; i++) {
    const y = 26 + i * 34 + Math.sin(i * 2.7) * 7;
    ctx.fillStyle = i % 2 ? 'rgba(255,140,90,0.10)' : 'rgba(120,70,180,0.12)';
    ctx.beginPath();
    ctx.ellipse(W * (0.28 + (i % 3) * 0.24) - G.skyShift * (0.12 + i * 0.03), y,
      300 - i * 12, 13 + (i % 3) * 5, -0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  // Warm glow around the sun/moon.
  const mx = W * 0.82 - G.skyShift * 0.4, my = H * 0.14;
  const glow = ctx.createRadialGradient(mx, my, 8, mx, my, 190);
  glow.addColorStop(0, 'rgba(255,205,130,0.5)');
  glow.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = glow; ctx.fillRect(mx - 190, my - 190, 380, 380);
  // Three mountain depths, nearer = darker, each with a mist band.
  const layers = [
    { base: 0.50, amp: 34, par: 0.7, col: 'rgba(86,52,140,0.55)', mist: 0.16 },
    { base: 0.535, amp: 42, par: 1.15, col: 'rgba(56,32,104,0.78)', mist: 0.12 },
    { base: 0.565, amp: 30, par: 1.7, col: t.hill, mist: 0.08 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.col;
    ctx.beginPath(); ctx.moveTo(0, H * 0.64);
    for (let x = 0; x <= W; x += 32) {
      const y = H * L.base
        - L.amp * (0.45 + 0.55 * Math.abs(Math.sin((x + G.skyShift * L.par) * 0.005 + L.par * 3)))
        - 12 * Math.sin((x + G.skyShift * L.par) * 0.017);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H * 0.64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,190,150,${L.mist})`;
    ctx.fillRect(0, H * (L.base + 0.035), W, 13);
  }
  // Distant village lanterns twinkling on the far ridge.
  for (let i = 0; i < 26; i++) {
    const x = (i * 173.3 - G.skyShift * 1.1) % (W + 40);
    const y = H * 0.545 + (i % 4) * 7 + Math.sin(i * 5.1) * 4;
    ctx.fillStyle = `rgba(255,209,102,${0.45 + 0.4 * Math.abs(Math.sin(G.time * 2 + i))})`;
    ctx.beginPath(); ctx.arc(x < 0 ? x + W + 40 : x, y, 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The dragon gate: a serpent arch over the road. Dormant (stone-teal,
// eyes shut) on laps 1-2; on the final lap it wakes — glowing eyes,
// fire breath, lanterns lit — and its mouth is the boost gate.
export function drawDragonGate(ctx, G) {
  const lap = G.player ? G.player.lap : 1;
  const awake = lap >= 3;
  const cx = W / 2, baseY = H * 0.625;
  const archW = awake ? 512 : 466, topY = awake ? 246 : 260;
  const body = awake ? '#0e9f7a' : '#2e7d74';
  const belly = awake ? '#ffd166' : '#c9b458';
  ctx.save();
  ctx.lineCap = 'round';
  // Serpent body arching over the road.
  const archPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - archW / 2, baseY);
    ctx.bezierCurveTo(cx - archW / 2, topY + 60, cx - archW * 0.24, topY, cx, topY);
    ctx.bezierCurveTo(cx + archW * 0.24, topY, cx + archW / 2, topY + 60, cx + archW / 2, baseY);
  };
  ctx.strokeStyle = 'rgba(10,40,44,0.85)'; ctx.lineWidth = 34; archPath(); ctx.stroke();
  ctx.strokeStyle = body; ctx.lineWidth = 27; archPath(); ctx.stroke();
  // Belly segments + scale ticks along the arch.
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, a = Math.PI * (1 - t);
    const x = cx + Math.cos(a) * archW * 0.47;
    const y = baseY - Math.sin(a) * (baseY - topY) * 0.96;
    ctx.strokeStyle = belly; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x - Math.sin(a) * 11, y - Math.cos(a) * 11);
    ctx.lineTo(x + Math.sin(a) * 11, y + Math.cos(a) * 11);
    ctx.stroke();
    if (i % 2 === 0) { // dorsal fin
      ctx.fillStyle = awake ? '#ef476f' : '#7a4a72';
      ctx.beginPath();
      ctx.moveTo(x, y - 13); ctx.lineTo(x + 9, y - 30); ctx.lineTo(x + 16, y - 10);
      ctx.closePath(); ctx.fill();
    }
  }
  // Claws gripping the roadside at both feet.
  for (const s of [-1, 1]) {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(cx + s * archW / 2, baseY - 6, 30, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 4;
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * archW / 2 + c * 13, baseY - 2);
      ctx.lineTo(cx + s * archW / 2 + c * 17, baseY + 13);
      ctx.stroke();
    }
  }
  // Hanging lanterns under the arch, lit brighter when awake.
  const cols = ['#ff595e', '#ffd166', '#06d6a0', '#f15bb5'];
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7, a = Math.PI * (1 - t);
    const x = cx + Math.cos(a) * archW * 0.44;
    const y = baseY - Math.sin(a) * (baseY - topY) * 0.92 + 26 + Math.sin(G.time * 3 + i * 1.7) * 3;
    ctx.strokeStyle = 'rgba(20,12,44,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 9); ctx.stroke();
    ctx.save();
    ctx.shadowColor = cols[i % 4]; ctx.shadowBlur = awake ? 22 : 9;
    ctx.fillStyle = cols[i % 4];
    ctx.beginPath(); ctx.ellipse(x, y, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawDragonHead(ctx, G, cx, topY + 14, awake);
  ctx.restore();
}

function drawDragonHead(ctx, G, cx, cy, awake) {
  const bob = Math.sin(G.time * 2.1) * 4;
  ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(1.32, 1.32);
  // Horns + mane spikes.
  ctx.fillStyle = '#ffd166';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 26, -26); ctx.quadraticCurveTo(s * 52, -52, s * 40, -74);
    ctx.quadraticCurveTo(s * 30, -50, s * 14, -34); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = awake ? '#ef476f' : '#7a4a72';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 15 - 7, -34); ctx.lineTo(i * 15, -58 - (2 - Math.abs(i)) * 7); ctx.lineTo(i * 15 + 7, -34);
    ctx.closePath(); ctx.fill();
  }
  // Head + snout.
  const headGrad = ctx.createLinearGradient(0, -44, 0, 40);
  headGrad.addColorStop(0, awake ? '#12b886' : '#35917f');
  headGrad.addColorStop(1, awake ? '#0a7d5c' : '#22685c');
  ctx.fillStyle = headGrad;
  ctx.beginPath(); ctx.ellipse(0, -8, 46, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 22, 34, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.ellipse(0, 30, 24, 12, 0, 0, Math.PI); ctx.fill();
  // Teeth + nostrils.
  ctx.fillStyle = '#ffffff';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 20 - 5, 30); ctx.lineTo(s * 20 + 5, 30); ctx.lineTo(s * 20, 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(10,40,44,0.8)';
    ctx.beginPath(); ctx.arc(s * 13, 16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
  }
  // Eyes: shut slits asleep, glowing orbs awake.
  for (const s of [-1, 1]) {
    if (awake) {
      ctx.save(); ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath(); ctx.arc(s * 21, -16, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1b1040';
      ctx.beginPath(); ctx.ellipse(s * 21, -16, 3, 7, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#123f3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(s * 21, -20, 9, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    // Whiskers.
    ctx.strokeStyle = 'rgba(255,243,196,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 30, 18);
    ctx.quadraticCurveTo(s * 66, 10 + Math.sin(G.time * 3 + s) * 5, s * 84, 26);
    ctx.stroke();
  }
  // Fire breath when awake: twin jets curling from the nostrils.
  if (awake) {
    for (const s of [-1, 1]) {
      const fl = 44 + Math.sin(G.time * 17 + s * 2) * 12;
      const fg = ctx.createLinearGradient(s * 13, 18, s * (13 + fl), 44);
      fg.addColorStop(0, '#fff3c4'); fg.addColorStop(0.45, '#ff8c42'); fg.addColorStop(1, 'rgba(228,87,46,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(s * 8, 12); ctx.lineTo(s * 20, 20);
      ctx.lineTo(s * (16 + fl), 48); ctx.lineTo(s * 10, 28);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

// Speed streaks + vignette pulse while boosting (camera feel).
export function drawBoostFeel(ctx, G) {
  const p = G.player;
  const k = clamp((p.boost > 0 ? 1 : 0) + (p.surge > 0 ? 0.7 : 0), 0, 1);
  if (!k) return;
  ctx.save();
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
  vg.addColorStop(0, 'rgba(255,150,60,0)');
  vg.addColorStop(1, `rgba(255,110,40,${0.20 * k})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * k})`; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const y = (i * 83 + G.time * 1150) % H;
    const x = W / 2 + side * (330 + (i % 4) * 42);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + side * 58, y + 36); ctx.stroke();
  }
  ctx.restore();
}

// Cinematic grade: warm lantern glow at frame centre, gentle dark
// vignette at the edges — hero and parade pop, HUD panels stay crisp
// because they draw after this.
export function drawGrade(ctx, G) {
  ctx.save();
  const glow = ctx.createRadialGradient(W / 2, H * 0.58, H * 0.08, W / 2, H * 0.58, H * 0.72);
  glow.addColorStop(0, 'rgba(255,190,90,0.13)');
  glow.addColorStop(0.55, 'rgba(255,150,70,0.04)');
  glow.addColorStop(1, 'rgba(20,8,44,0.30)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
