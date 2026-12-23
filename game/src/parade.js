// Parade barongsai: a lion-dance troupe performs on the left verge
// just before the JADWAL PASAR gate, every lap, on the published
// schedule. Sweep past close on the left and the drumbeat boosts you —
// a real route decision against the right-lane shortcut/dragon gate.

import { W, ROAD_W } from './config.js';

// Screen-space proximity troupe (like the dragon gate): grows as you
// approach the parade point, so the lion reads big in the frame.
export function drawParade(ctx, G) {
  if (!G.player || !G.track) return;
  const len = G.track.length;
  let dz = G.track.paradeZ - G.player.z;
  if (dz > len / 2) dz -= len;
  if (dz < -len / 2) dz += len;
  if (dz > 11000 || dz < -2200) return;
  const t = dz >= 0 ? 1 - dz / 11000 : 1 + dz / 2200 * 0.25;
  const u = 56 + 116 * t;
  const cx = 252 - G.player.x * 26;
  const baseY = 318 + 132 * t;
  const bounce = Math.abs(Math.sin(G.time * 7)) * u * 0.09;
  const sway = Math.sin(G.time * 3.5) * u * 0.05;
  ctx.save();
  ctx.translate(cx + sway, baseY - bounce);

  // Ground shadow + confetti carpet under the troupe.
  ctx.fillStyle = 'rgba(10,6,30,0.35)';
  ctx.beginPath(); ctx.ellipse(0, bounce + u * 0.02, u * 0.78, u * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  const cols = ['#ffd166', '#ef476f', '#06d6a0', '#00bbf9', '#ff8c42'];
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = cols[i % cols.length];
    const fx = -u * 0.72 + (i % 7) * u * 0.24;
    const fy = -u * (0.55 + ((i * 37) % 40) / 55) + Math.sin(G.time * 5 + i * 2.1) * u * 0.05;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(G.time * 3 + i);
    ctx.fillRect(-u * 0.035, -u * 0.014, u * 0.07, u * 0.028); ctx.restore();
  }

  // Drummers behind the lion: big red drum, raised sticks, cymbals.
  for (const s of [-1, 1]) {
    const dx = s * u * 0.62;
    ctx.fillStyle = '#c1121f';
    ctx.beginPath(); ctx.roundRect(dx - u * 0.11, -u * 0.3, u * 0.22, u * 0.3, u * 0.04); ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath(); ctx.arc(dx, -u * 0.42, u * 0.085, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(dx, -u * 0.5, u * 0.09, Math.PI, Math.PI * 2); ctx.fill();
    const hit = Math.sin(G.time * 14 + (s > 0 ? Math.PI : 0)) * u * 0.07;
    ctx.strokeStyle = '#f2c49b'; ctx.lineWidth = Math.max(2, u * 0.035);
    ctx.beginPath(); ctx.moveTo(dx, -u * 0.28);
    ctx.lineTo(dx - s * u * 0.16, -u * 0.52 + hit); ctx.stroke();
  }
  ctx.fillStyle = '#8a2b12';
  ctx.beginPath(); ctx.ellipse(0, -u * 0.16, u * 0.3, u * 0.17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.ellipse(0, -u * 0.24, u * 0.3, u * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.font = `900 ${u * 0.16}px system-ui`; ctx.textAlign = 'center';
  ctx.fillStyle = '#c1121f'; ctx.fillText('福', 0, -u * 0.17);

  // Lion body: layered scalloped skirt, red/gold/green, tail up.
  const bodyCols = ['#c1121f', '#ffd166', '#06d6a0', '#ef476f'];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 6; i++) {
      const bx = -u * 0.52 + i * u * 0.2 + (row % 2) * u * 0.09;
      const by = -u * (0.34 + row * 0.17) + Math.sin(G.time * 7 + i) * u * 0.02;
      ctx.fillStyle = bodyCols[(i + row) % bodyCols.length];
      ctx.beginPath(); ctx.arc(bx, by, u * 0.13, 0, Math.PI); ctx.fill();
    }
  }
  // Performers' legs under the skirt, stepping in rhythm.
  for (const s of [-0.34, 0.3]) {
    const step = Math.sin(G.time * 14 + (s > 0 ? Math.PI : 0)) * u * 0.06;
    ctx.strokeStyle = '#29335c'; ctx.lineWidth = Math.max(2.5, u * 0.07);
    ctx.beginPath(); ctx.moveTo(u * s, -u * 0.3);
    ctx.lineTo(u * s + step, -u * 0.02); ctx.stroke();
  }

  // The head — huge, gold-fringed, blinking eyes, open jaw.
  const hy = -u * 0.92 + Math.sin(G.time * 7 + 1) * u * 0.04;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, hy, u * 0.34, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) { // fringe mane
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = bodyCols[i % bodyCols.length];
    ctx.beginPath();
    ctx.arc(Math.cos(a) * u * 0.35, hy + Math.sin(a) * u * 0.35, u * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c1121f';
  ctx.beginPath(); ctx.arc(0, hy - u * 0.3, u * 0.13, 0, Math.PI * 2); ctx.fill(); // horn ball
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, hy - u * 0.3, u * 0.06, 0, Math.PI * 2); ctx.fill();
  const blink = (G.time % 2.6) > 2.42 ? 0.15 : 1;
  for (const s of [-1, 1]) { // eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(s * u * 0.15, hy - u * 0.08, u * 0.1, u * 0.1 * blink, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#14141f'; ctx.lineWidth = Math.max(1.5, u * 0.02); ctx.stroke();
    if (blink > 0.5) {
      ctx.fillStyle = '#14141f';
      ctx.beginPath(); ctx.arc(s * u * 0.15, hy - u * 0.08, u * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#c1121f'; ctx.lineWidth = Math.max(2, u * 0.04); // brow
    ctx.beginPath(); ctx.arc(s * u * 0.15, hy - u * 0.14, u * 0.11, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  ctx.fillStyle = '#06d6a0'; // nose
  ctx.beginPath(); ctx.ellipse(0, hy + u * 0.05, u * 0.09, u * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  const jaw = 0.5 + Math.abs(Math.sin(G.time * 7)) * 0.5; // chomping jaw
  ctx.fillStyle = '#7a0c16';
  ctx.beginPath(); ctx.ellipse(0, hy + u * 0.2, u * 0.19, u * 0.1 * jaw + u * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i++) ctx.fillRect(-u * 0.15 + i * u * 0.07, hy + u * 0.13, u * 0.045, u * 0.07);

  // Label banner — the mechanic, readable in the screenshot.
  if (u > 46) {
    const label = '🦁 BARONGSAI BOOST!';
    ctx.font = `900 ${Math.max(11, u * 0.115)}px system-ui`;
    const tw = ctx.measureText(label).width + u * 0.16;
    ctx.fillStyle = 'rgba(122,12,22,0.92)';
    ctx.beginPath(); ctx.roundRect(-tw / 2 - u * 0.34, u * 0.06, tw, u * 0.2, u * 0.06); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = Math.max(1.5, u * 0.018); ctx.stroke();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, -u * 0.34, u * 0.165);
  }
  ctx.restore();
}
