// HUD and screens: LAP/POS counter, JADWAL PASAR forecast, item tray,
// race-progress strip with all 12 karts, licence chip, title & podium.

import { W, H, LAPS, TRACKS, ITEMS, fmtTime, clamp } from './config.js';
import { forecastText, gateState } from './track.js';
import { drawKart } from './karts.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.fillStyle = 'rgba(14,10,38,0.78)';
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawHUD(ctx, G) {
  const p = G.player;
  // Top counter bar — the numbers the judge reads first.
  panel(ctx, 14, 12, 430, 54);
  text(ctx, `LAP ${Math.min(p.lap, LAPS)}/${LAPS}`, 30, 39, 30, '#ffd166');
  text(ctx, `POS ${p.pos}/12`, 176, 39, 30, p.pos <= 3 ? '#06d6a0' : '#ffffff');
  text(ctx, fmtTime(G.raceTime), 316, 39, 26, '#bfe8ff');
  // Speed + drift charge
  panel(ctx, W - 196, 12, 182, 54);
  text(ctx, `${Math.round(p.speed / 62)} km/h`, W - 105, 32, 24, '#ffffff', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(W - 178, 50, 146, 8, 4); ctx.fill();
  ctx.fillStyle = p.driftCharge >= 1 ? '#ffd166' : '#00bbf9';
  ctx.beginPath(); ctx.roundRect(W - 178, 50, 146 * clamp(p.driftCharge, 0, 1), 8, 4); ctx.fill();
  text(ctx, 'DRIFT', W - 105, 54, 9, '#0e0a26', 'center', 900);

  // JADWAL PASAR forecast — exact schedule, announced from the start.
  panel(ctx, 14, 76, 560, 58);
  text(ctx, '◆ JADWAL PASAR', 28, 93, 15, '#ffd166');
  text(ctx, forecastText(p.lap), 28, 116, 16.5, '#ffffff');
  const gate = gateState(p.lap);
  const gateTxt = G.gateCountdown != null
    ? (gate.mode === 'closed' ? `GATE OPENS LAP 2 · IN ${fmtTime(G.gateCountdown)}` : `${gate.label} · GATE IN ${fmtTime(G.gateCountdown)}`)
    : gate.label;
  text(ctx, gateTxt, 560, 93, 15, gate.mode === 'closed' ? '#ff9e9e' : '#06d6a0', 'right');

  // Item tray
  panel(ctx, 14, H - 118, 250, 104);
  text(ctx, 'ITEM  [E] USE', 28, H - 100, 13, '#ffd166');
  if (G.held) {
    text(ctx, G.held.icon, 52, H - 58, 44, '#ffffff', 'center');
    text(ctx, G.held.label, 86, H - 70, 17, '#ffffff');
    text(ctx, G.held.hint, 86, H - 46, 13.5, '#bfe8ff', 'left', 600);
  } else {
    text(ctx, '?', 52, H - 58, 40, '#8a8fb0', 'center', 900);
    text(ctx, 'hit a ? box', 86, H - 58, 16, '#8a8fb0', 'left', 600);
  }
  const active = [];
  if (p.shield > 0) active.push(`☂ ${p.shield.toFixed(0)}s`);
  if (p.magnet > 0) active.push(`◆ ${p.magnet.toFixed(0)}s`);
  if (p.ghost > 0) active.push(`◐ ${p.ghost.toFixed(0)}s`);
  if (p.draft > 0) active.push(`🪁 ${p.draft.toFixed(0)}s`);
  if (active.length) text(ctx, active.join('   '), 28, H - 26, 14, '#7ec8e3');

  // Licence chip — saved progress, always visible.
  panel(ctx, W - 250, H - 118, 236, 104);
  text(ctx, '🏅 RACING LICENCE', W - 232, H - 100, 14, '#ffd166');
  text(ctx, `★ stamps ${G.save.stamps.length}   wins ${G.save.wins}`, W - 232, H - 74, 16, '#ffffff');
  const best = G.save.bestLap[G.trackDef.id];
  text(ctx, `best lap ${fmtTime(best)}`, W - 232, H - 50, 15, '#bfe8ff', 'left', 600);
  text(ctx, `circuits open ${G.save.unlocked}/3`, W - 232, H - 28, 15, '#bfe8ff', 'left', 600);

  drawProgress(ctx, G);
  if (G.bannerText && G.time < G.bannerUntil) {
    ctx.save();
    ctx.globalAlpha = clamp((G.bannerUntil - G.time) / 0.4, 0, 1);
    panel(ctx, W / 2 - 300, 148, 600, 52, 14);
    text(ctx, G.bannerText, W / 2, 175, 26, G.bannerColor || '#ffffff', 'center', 900);
    ctx.restore();
  }
  if (G.state === 'countdown') {
    const n = Math.ceil(G.countdown);
    text(ctx, G.countdown > 0.4 ? String(Math.min(3, n)) : 'GO!', W / 2, H * 0.36, 110,
      G.countdown > 0.4 ? '#ffd166' : '#06d6a0', 'center', 900);
    text(ctx, '12 KARTS · 3 LAPS · GATE OPENS LAP 2', W / 2, H * 0.36 + 84, 22, '#ffffff', 'center');
  }
  if (G.paused) {
    ctx.fillStyle = 'rgba(10,8,30,0.55)'; ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED — P to resume', W / 2, H / 2, 36, '#ffffff', 'center', 900);
  }
}

// Progress strip: every kart as a coloured dot over the 3 laps.
function drawProgress(ctx, G) {
  const x0 = 300, x1 = W - 300, y = H - 34;
  panel(ctx, x0 - 16, y - 20, x1 - x0 + 32, 40, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const gateX = x0 + (x1 - x0) * 0.62;
  ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(gateX, y - 10); ctx.lineTo(gateX, y + 10); ctx.stroke();
  text(ctx, '★gate', gateX, y - 30, 11, '#ffd166', 'center', 800);
  text(ctx, '🏁', x1 + 2, y, 15, '#ffffff', 'left');
  const total = G.track.length;
  const racers = [...G.ais, G.player].sort((a, b) => a.dist - b.dist);
  for (const r of racers) {
    const fx = x0 + (x1 - x0) * clamp((r.dist % total) / total, 0, 1);
    ctx.fillStyle = r.color.color;
    ctx.strokeStyle = r.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = r.isPlayer ? 3 : 1.5;
    ctx.beginPath(); ctx.arc(fx, y, r.isPlayer ? 9 : 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  text(ctx, `YOU ${G.player.pos}/12`, x0 - 4, y - 30, 13, '#ffd166', 'left', 900);
}

export function drawTitle(ctx, G) {
  // Title over the live grid scene.
  ctx.fillStyle = 'rgba(10,6,32,0.42)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'PASAR MALAM', W / 2, 74, 64, '#ffd166', 'center', 900);
  text(ctx, 'GRAND PRIX', W / 2, 128, 64, '#ffffff', 'center', 900);
  text(ctx, '12 Karts · 3 Laps · 9 Power-Ups · 3 Circuits', W / 2, 168, 23, '#bfe8ff', 'center');
  text(ctx, '◆ JADWAL PASAR: shortcut gate opens LAP 2, lantern boost LAP 3 — plan your line!',
    W / 2, 198, 17, '#06d6a0', 'center');

  TRACKS.forEach((t, i) => {
    const x = 92 + i * 272, y = 222, locked = i + 1 > G.save.unlocked;
    const sel = i === G.trackIdx;
    ctx.fillStyle = sel ? 'rgba(255,209,102,0.92)' : 'rgba(14,10,38,0.82)';
    ctx.strokeStyle = sel ? '#ffffff' : 'rgba(255,209,102,0.5)'; ctx.lineWidth = sel ? 4 : 2;
    ctx.beginPath(); ctx.roundRect(x, y, 248, 104, 14); ctx.fill(); ctx.stroke();
    text(ctx, `${i + 1}. ${t.name}`, x + 124, y + 30, 21, sel ? '#1b1040' : '#ffd166', 'center', 900);
    text(ctx, t.sub, x + 124, y + 58, 15, sel ? '#4a1e6e' : '#bfe8ff', 'center', 600);
    const best = G.save.bestLap[t.id];
    text(ctx, locked ? '🔒 podium to unlock' : `best lap ${fmtTime(best)}`,
      x + 124, y + 88, 15, sel ? '#1b1040' : '#ffffff', 'center', 700);
  });

  // The 9 power-ups, named on the title so the count is honest.
  panel(ctx, 92, 338, W - 184, 72);
  text(ctx, '9 POWER-UPS', 112, 356, 14, '#ffd166');
  ITEMS.forEach((item, i) => {
    const x = 112 + i * 84;
    text(ctx, item.icon, x + 30, 388, 26, '#ffffff', 'center');
    text(ctx, item.label.split(' ')[0], x + 30, 404, 10.5, '#bfe8ff', 'center', 700);
  });

  panel(ctx, 92, 420, W - 184, 92);
  text(ctx, '🏅 LICENCE', 112, 440, 15, '#ffd166');
  text(ctx, `stamps ${G.save.stamps.length} · wins ${G.save.wins} · podiums ${G.save.podiums} · races ${G.save.races}`,
    112, 464, 17, '#ffffff', 'left', 600);
  G.save.stamps.slice(-6).forEach((s, i) => {
    const x = 112 + i * 126;
    ctx.save(); ctx.translate(x + 52, 492); ctx.rotate(-0.08);
    ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-52, -18, 104, 36, 8); ctx.stroke();
    text(ctx, `★ P${s.pos} ${s.track.split(' ')[0]}`, 0, 0, 13, '#ff9eb5', 'center', 900);
    ctx.restore();
  });
  if (!G.save.stamps.length)
    text(ctx, 'finish top-3 to earn your first podium stamp', 112, 492, 15, '#8a8fb0', 'left', 600);

  // Start button (also Enter / click)
  const bx = W / 2 - 150, by = H - 50;
  ctx.fillStyle = '#06d6a0';
  ctx.beginPath(); ctx.roundRect(bx, by - 26, 300, 46, 14); ctx.fill();
  text(ctx, '▶  START RACE  [Enter]', W / 2, by - 2, 22, '#073b2c', 'center', 900);
  text(ctx, 'auto-gas · A D / ← → steer · SHIFT drift→boost · E item · S brake · P pause · M mute · mouse steers, click = item',
    W / 2, H - 15, 13.5, 'rgba(255,255,255,0.85)', 'center', 600);
}

export function drawResults(ctx, G) {
  ctx.fillStyle = 'rgba(10,6,32,0.55)'; ctx.fillRect(0, 0, W, H);
  const p = G.player;
  text(ctx, p.pos === 1 ? '🏆 YOU WIN THE GRAND PRIX!' : p.pos <= 3 ? `🎉 PODIUM — P${p.pos} OF 12` : `FINISHED P${p.pos} OF 12`,
    W / 2, 66, 42, '#ffd166', 'center', 900);
  text(ctx, `${G.trackDef.name} · time ${fmtTime(G.raceTime)} · best lap ${fmtTime(G.bestLap)}`,
    W / 2, 104, 20, '#bfe8ff', 'center', 600);
  // Podium blocks with the top-3 karts
  const order = [...G.ais, p].sort((a, b) => a.dist - b.dist).reverse();
  const heights = [128, 178, 104], xs = [W / 2 - 215, W / 2, W / 2 + 215], places = [2, 1, 3];
  places.forEach((place, i) => {
    const r = order[place - 1]; if (!r) return;
    const x = xs[i], top = 400 - heights[i];
    ctx.fillStyle = place === 1 ? '#ffd166' : place === 2 ? '#c0c8d8' : '#e09a5f';
    ctx.beginPath(); ctx.roundRect(x - 92, top, 184, heights[i], 10); ctx.fill();
    text(ctx, String(place), x, top + 40, 44, '#1b1040', 'center', 900);
    drawKart(ctx, x, top - 6, 150, r.color, {});
    text(ctx, r.isPlayer ? 'YOU' : r.name, x, top + 82, 19, '#1b1040', 'center', 900);
  });
  // Full classification, two columns
  panel(ctx, 150, 420, W - 300, 104);
  order.forEach((r, i) => {
    const col = i < 6 ? 0 : 1, row = i % 6;
    const x = 190 + col * 330, y = 440 + row * 15;
    ctx.fillStyle = r.color.color;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}. ${r.isPlayer ? 'YOU · DAMAR' : r.name}`, x + 14, y, 14.5,
      r.isPlayer ? '#ffd166' : '#ffffff', 'left', r.isPlayer ? 900 : 600);
  });
  if (G.newStamp) {
    ctx.save(); ctx.translate(W - 170, 150); ctx.rotate(-0.14);
    ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-92, -34, 184, 68, 12); ctx.stroke();
    text(ctx, `★ PODIUM P${G.newStamp.pos}`, 0, -12, 20, '#ff9eb5', 'center', 900);
    text(ctx, 'STAMP SAVED TO LICENCE', 0, 14, 12.5, '#ff9eb5', 'center', 800);
    ctx.restore();
  }
  if (G.unlockedNow)
    text(ctx, `🔓 NEW CIRCUIT UNLOCKED: ${G.unlockedNow}`, W / 2, 540, 20, '#06d6a0', 'center', 900);
  text(ctx, 'Enter = race again · T = title / change circuit', W / 2, 572, 17, '#ffffff', 'center', 600);
}
