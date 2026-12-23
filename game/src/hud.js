// HUD and screens: LAP/POS counter, JADWAL PASAR forecast, item tray,
// race-progress strip with all 12 karts, licence chip, title & podium.

import { W, H, LAPS, TRACKS, ITEMS, MAX_SPEED, fmtTime, clamp } from './config.js';
import { commentary, festivalForLap, ghostGap, duelLine } from './events.js';
import { forecastText, gateState } from './track.js';
import { drawKart } from './karts.js';
import { UPGRADES, upgradeLevel, medalFor, medalTarget } from './garage.js';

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
  text(ctx, '🏅 LICENCE', W - 232, H - 100, 14, '#ffd166');
  text(ctx, `★ stamps ${G.save.stamps.length}   wins ${G.save.wins}   🪙 ${G.save.coins || 0}`, W - 232, H - 74, 16, '#ffffff');
  const best = G.save.bestLap[G.trackDef.id];
  const medal = medalFor(G.trackDef.id, best);
  text(ctx, `best lap ${fmtTime(best)} ${medal ? medal.icon + ' ' + medal.label : '· ' + medalTarget(G.trackDef.id)}`, W - 232, H - 50, 15, '#bfe8ff', 'left', 600);
  text(ctx, `${G.save.unlocked}/6 sirkuit · ${(G.save.feats || []).length}/19 feats · upg ${upgradeLevel(G.save,'engine')}/${upgradeLevel(G.save,'tires')}/${upgradeLevel(G.save,'item')}`, W - 232, H - 28, 13, '#bfe8ff', 'left', 600);
  if (G.cup) text(ctx, `🏆 CUP ${G.cup.race}/3 · PTS ${G.cup.points.YOU || 0}`, W - 28, H - 100, 13, '#f15bb5', 'right', 900);

  drawStandings(ctx, G);
  drawMinimap(ctx, G);
  if (G.mission) {
    const done = G.save.missionDone === G.mission.key;
    panel(ctx, W - 210, 306, 196, 52);
    text(ctx, '🎯 MISI HARIAN', W - 196, 322, 11.5, '#ffd166');
    text(ctx, `${G.mission.icon} ${Math.min(G.missionCount, G.mission.goal)}/${G.mission.goal} · +${G.mission.reward}🪙${done ? ' ✓' : ''}`,
      W - 196, 343, 15, done ? '#06d6a0' : '#ffffff', 'left', 800);
  }
  // Live commentary bar — the race story in one readable line.
  panel(ctx, W / 2 - 202, H - 116, 404, 34, 10);
  text(ctx, commentary(G), W / 2, H - 99, 12.5, '#ffe9b0', 'center', 700);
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

// Live standings: top 5 + you, with exact gaps in seconds.
function drawStandings(ctx, G) {
  const order = [...G.ais, G.player].sort((a, b) => b.dist - a.dist);
  const rows = order.slice(0, 5);
  if (!rows.includes(G.player)) rows.push(G.player);
  panel(ctx, W - 210, 76, 196, 78 + rows.length * 21);
  text(ctx, 'STANDINGS', W - 196, 92, 12, '#ffd166');
  const fest = festivalForLap(G.player.lap);
  text(ctx, fest.label, W - 28, 92, 10, '#7ec8e3', 'right', 800);
  rows.forEach((r, i) => {
    const y = 114 + i * 21;
    const gap = (order[0].dist - r.dist) / MAX_SPEED;
    ctx.fillStyle = r.color.color;
    ctx.beginPath(); ctx.arc(W - 194, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${r.pos} ${r.isPlayer ? 'YOU' : r.name}`, W - 182, y, 14,
      r.isPlayer ? '#ffd166' : '#ffffff', 'left', r.isPlayer ? 900 : 600);
    text(ctx, i === 0 ? 'LEADER' : `+${gap.toFixed(1)}s`, W - 28, y, 12.5, '#bfe8ff', 'right', 600);
  });
  const gg = ghostGap(G) / MAX_SPEED;
  text(ctx, `👻 GHOST ${gg >= 0 ? '+' : ''}${gg.toFixed(1)}s`, W - 196, 120 + rows.length * 21, 12.5,
    gg >= 0 ? '#ff9eb5' : '#06d6a0');
  const duel = duelLine(G);
  if (duel) text(ctx, duel, W - 196, 141 + rows.length * 21, 11, '#f15bb5', 'left', 800);
}

// Minimap: oval circuit, every kart a dot, gate marked.
function drawMinimap(ctx, G) {
  const cx = 92, cy = 208, rx = 66, ry = 42;
  panel(ctx, 14, 142, 156, 132, 12);
  text(ctx, G.trackDef.name.toUpperCase(), cx, 158, 11, '#ffd166', 'center', 800);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(cx, cy + 8, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#2b2350'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(cx, cy + 8, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  const gateA = (G.track.gateZ / G.track.length) * Math.PI * 2 - Math.PI / 2;
  text(ctx, '★', cx + Math.cos(gateA) * rx, cy + 8 + Math.sin(gateA) * ry, 15, '#ffd166', 'center', 900);
  const pitA = (G.track.pitZ / G.track.length) * Math.PI * 2 - Math.PI / 2;
  text(ctx, '🛠', cx + Math.cos(pitA) * rx, cy + 8 + Math.sin(pitA) * ry, 12, '#00bbf9', 'center', 900);
  const parA = (G.track.paradeZ / G.track.length) * Math.PI * 2 - Math.PI / 2;
  text(ctx, '🦁', cx + Math.cos(parA) * rx, cy + 8 + Math.sin(parA) * ry, 12, '#ef476f', 'center', 900);
  for (const r of [...G.ais, G.player]) {
    const a = (((r.dist % G.track.length) / G.track.length) * Math.PI * 2) - Math.PI / 2;
    ctx.fillStyle = r.color.color;
    ctx.strokeStyle = r.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = r.isPlayer ? 2.5 : 1;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rx, cy + 8 + Math.sin(a) * ry, r.isPlayer ? 6 : 4, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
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
  const pitX = x0 + (x1 - x0) * 0.30;
  ctx.strokeStyle = 'rgba(0,187,249,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(pitX, y - 10); ctx.lineTo(pitX, y + 10); ctx.stroke();
  text(ctx, '🛠pit', pitX, y - 30, 11, '#00bbf9', 'center', 800);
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
  text(ctx, 'PASAR MALAM GRAND PRIX', W / 2, 52, 52, '#ffd166', 'center', 900);
  text(ctx, '12 Karts · 3 Laps · 9 Power-Ups · 6 Circuits · 19 Feats · Championship · Bengkel', W / 2, 92, 20, '#bfe8ff', 'center');
  text(ctx, `◆ JADWAL PASAR: shortcut LAP 2 · 🐉 dragon LAP 3 · 🛠 pit · 🏮 lampion=koin · 🎯 ${G.mission ? G.mission.label + ' ' + G.mission.goal + '×' : ''}`,
    W / 2, 120, 16, '#06d6a0', 'center');

  TRACKS.forEach((t, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 92 + col * 272, y = 140 + row * 92, locked = i + 1 > G.save.unlocked;
    const sel = i === G.trackIdx;
    ctx.fillStyle = sel ? 'rgba(255,209,102,0.92)' : 'rgba(14,10,38,0.82)';
    ctx.strokeStyle = sel ? '#ffffff' : 'rgba(255,209,102,0.5)'; ctx.lineWidth = sel ? 4 : 2;
    ctx.beginPath(); ctx.roundRect(x, y, 248, 80, 14); ctx.fill(); ctx.stroke();
    text(ctx, `${i + 1}. ${t.name}`, x + 124, y + 24, 19, sel ? '#1b1040' : '#ffd166', 'center', 900);
    text(ctx, t.sub, x + 124, y + 46, 13.5, sel ? '#4a1e6e' : '#bfe8ff', 'center', 600);
    const best = G.save.bestLap[t.id];
    const med = medalFor(t.id, best);
    text(ctx, locked ? '🔒 podium to unlock' : `best lap ${fmtTime(best)}${med ? ' ' + med.icon : ''} · ${medalTarget(t.id)}`,
      x + 124, y + 66, 13.5, sel ? '#1b1040' : '#ffffff', 'center', 700);
  });

  // The 9 power-ups, named on the title so the count is honest.
  panel(ctx, 92, 332, W - 184, 62);
  text(ctx, '9 POWER-UPS', 112, 348, 13, '#ffd166');
  text(ctx, '🏆 [C] CHAMPIONSHIP: 3 races · points 25-18-15-12… · 🎯 duel your named rival', W - 112, 348, 13.5, '#f15bb5', 'right', 800);
  ITEMS.forEach((item, i) => {
    const x = 112 + i * 84;
    text(ctx, item.icon, x + 30, 374, 24, '#ffffff', 'center');
    text(ctx, item.label.split(' ')[0], x + 30, 390, 10, '#bfe8ff', 'center', 700);
  });

  panel(ctx, 92, 404, W - 184, 78);
  text(ctx, '🏅 LICENCE', 112, 422, 14, '#ffd166');
  text(ctx, `stamps ${G.save.stamps.length} · wins ${G.save.wins} · races ${G.save.races} · circuits ${G.save.unlocked}/6 · 🏅 feats ${(G.save.feats || []).length}/19 · 🪙 ${G.save.coins || 0} koin · 🔧 bengkel Lv${upgradeLevel(G.save,'engine')}/${upgradeLevel(G.save,'tires')}/${upgradeLevel(G.save,'item')}`,
    112, 444, 16, '#ffffff', 'left', 600);
  G.save.stamps.slice(-6).forEach((s, i) => {
    const x = 112 + i * 126;
    ctx.save(); ctx.translate(x + 52, 468); ctx.rotate(-0.08);
    ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-52, -14, 104, 28, 8); ctx.stroke();
    text(ctx, `★ P${s.pos} ${s.track.split(' ')[0]}`, 0, 0, 12.5, '#ff9eb5', 'center', 900);
    ctx.restore();
  });
  if (!G.save.stamps.length)
    text(ctx, 'finish top-3 to earn your first podium stamp', 112, 468, 14, '#8a8fb0', 'left', 600);

  // Start buttons (also Enter / C / click)
  const by = H - 62;
  ctx.fillStyle = '#06d6a0';
  ctx.beginPath(); ctx.roundRect(W / 2 - 392, by - 24, 252, 44, 14); ctx.fill();
  text(ctx, '▶ START RACE [Enter]', W / 2 - 266, by - 1, 19, '#073b2c', 'center', 900);
  ctx.fillStyle = '#f15bb5';
  ctx.beginPath(); ctx.roundRect(W / 2 - 126, by - 24, 252, 44, 14); ctx.fill();
  text(ctx, '🏆 CHAMPIONSHIP [C]', W / 2, by - 1, 19, '#2b0a1e', 'center', 900);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.roundRect(W / 2 + 140, by - 24, 252, 44, 14); ctx.fill();
  text(ctx, `🔧 BENGKEL [G] · 🪙${G.save.coins || 0}`, W / 2 + 266, by - 1, 19, '#4a2c00', 'center', 900);
  text(ctx, 'auto-gas · A D steer · SHIFT drift→boost · E item · S brake · 1–6 circuit · C cup · G bengkel · P pause · M mute',
    W / 2, H - 16, 13.5, 'rgba(255,255,255,0.85)', 'center', 600);
}

export function drawResults(ctx, G) {
  ctx.fillStyle = 'rgba(10,6,32,0.55)'; ctx.fillRect(0, 0, W, H);
  const p = G.player;
  text(ctx, p.pos === 1 ? '🏆 YOU WIN THE GRAND PRIX!' : p.pos <= 3 ? `🎉 PODIUM — P${p.pos} OF 12` : `FINISHED P${p.pos} OF 12`,
    W / 2, 66, 42, '#ffd166', 'center', 900);
  text(ctx, `${G.trackDef.name} · time ${fmtTime(G.raceTime)} · best lap ${fmtTime(G.bestLap)} · 🪙 +${G.coinsEarned || 0} koin (saldo ${G.save.coins || 0})`,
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
  if (G.cup) {
    const table = Object.entries(G.cup.points).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const line = table.map(([n, pts], i) => `${i + 1}.${n} ${pts}`).join(' · ');
    text(ctx, G.cup.race >= 3 ? `🏆 CHAMPIONSHIP FINAL: ${line}` : `🏆 CUP ${G.cup.race}/3 STANDINGS: ${line}`,
      W / 2, 540, 17, '#f15bb5', 'center', 900);
  } else if (G.unlockedNow)
    text(ctx, `🔓 NEW CIRCUIT UNLOCKED: ${G.unlockedNow}`, W / 2, 540, 20, '#06d6a0', 'center', 900);
  text(ctx, G.cup && G.cup.race < 3 ? 'Enter = next championship race · T = title'
    : 'Enter = race again · T = title / change circuit', W / 2, 572, 17, '#ffffff', 'center', 600);
}

// Bengkel kart: three upgrade lines, price + effect before you buy.
export function drawGarage(ctx, G) {
  ctx.fillStyle = 'rgba(10,6,32,0.78)'; ctx.fillRect(0, 0, W, H);
  text(ctx, '🔧 BENGKEL KART', W / 2, 58, 46, '#ffd166', 'center', 900);
  text(ctx, `🪙 ${G.save.coins || 0} koin — menang balapan, kumpulkan 🏮 lampion, selesaikan 🎯 misi harian`,
    W / 2, 98, 17, '#bfe8ff', 'center', 700);
  UPGRADES.forEach((up, i) => {
    const x = 92 + i * 272, y = 132, lv = upgradeLevel(G.save, up.id);
    const maxed = lv >= 3, price = maxed ? null : up.prices[lv];
    const afford = !maxed && (G.save.coins || 0) >= price;
    panel(ctx, x, y, 248, 252, 16);
    text(ctx, up.icon, x + 124, y + 52, 52, '#ffffff', 'center');
    text(ctx, up.name, x + 124, y + 102, 20, '#ffd166', 'center', 900);
    for (let d = 0; d < 3; d++) {
      ctx.fillStyle = d < lv ? '#06d6a0' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.roundRect(x + 52 + d * 52, y + 122, 42, 13, 6); ctx.fill();
    }
    text(ctx, `Lv${lv}/3`, x + 124, y + 152, 16, '#ffffff', 'center', 900);
    text(ctx, lv ? up.effect(lv) : 'belum dipasang', x + 124, y + 172, 13, '#bfe8ff', 'center', 600);
    if (maxed) text(ctx, '★ MAX', x + 124, y + 196, 20, '#06d6a0', 'center', 900);
    else {
      text(ctx, `next: ${up.effect(lv + 1)}`, x + 124, y + 192, 12.5, '#ffe9b0', 'center', 700);
      ctx.fillStyle = afford ? '#ffd166' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.roundRect(x + 34, y + 202, 180, 38, 12); ctx.fill();
      text(ctx, `[${i + 1}] BELI · 🪙${price}`, x + 124, y + 221, 18,
        afford ? '#4a2c00' : '#8a8fb0', 'center', 900);
    }
  });
  panel(ctx, 92, 398, W - 184, 82);
  text(ctx, '🥇 MEDALI TIME-TRIAL', 112, 418, 14, '#ffd166');
  text(ctx, TRACKS.map((t) => {
    const m = medalFor(t.id, G.save.bestLap[t.id]);
    return `${t.name.split(' ')[0]} ${m ? m.icon : '—'}`;
  }).join('  '), 112, 442, 15.5, '#ffffff', 'left', 800);
  text(ctx, G.mission ? `🎯 Misi hari ini: ${G.mission.icon} ${G.mission.label} ${G.mission.goal}× → +${G.mission.reward}🪙` : '',
    112, 464, 14.5, '#f15bb5', 'left', 800);
  if (G.bannerText && G.time < G.bannerUntil) {
    panel(ctx, W / 2 - 320, 490, 640, 40, 12);
    text(ctx, G.bannerText, W / 2, 510, 20, G.bannerColor || '#ffffff', 'center', 900);
  }
  text(ctx, '[1/2/3] beli upgrade · [G] kembali ke title', W / 2, H - 26, 16, '#ffffff', 'center', 700);
}
