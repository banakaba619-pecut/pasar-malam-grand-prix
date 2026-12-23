// The 9 power-ups: position-weighted draw (comeback tools for the back
// of the field) and their effects on the race state.

import { ITEMS } from './config.js';
import { sfx } from './audio.js';
import { upgradeLevel } from './garage.js';

export function drawItem(pos, rand) {
  const pool = ITEMS.filter((i) => pos >= i.from && pos <= i.to);
  // Weight the strong comeback items up when deep in the field.
  const bag = [];
  for (const item of pool) {
    let w = 2;
    if (item.id === 'gong') w = 5;
    if (item.id === 'petasan' || item.id === 'batik') w = 3;
    if (item.id === 'pisang' && pos <= 2) w = 1;
    for (let k = 0; k < w; k++) bag.push(item);
  }
  return bag[Math.floor(rand() * bag.length)];
}

// Apply the player's held item. G is the race state from main.js.
export function useItem(G) {
  const item = G.held;
  if (!item || G.state !== 'race') return false;
  G.held = null;
  const p = G.player;
  const bag = 1 + upgradeLevel(G.save, 'item') * 0.2; // TAS BELANJA: longer item boosts
  const ahead = G.ais.filter((a) => a.dist > p.dist).sort((a, b) => a.dist - b.dist)[0];

  switch (item.id) {
    case 'sambal':
      p.boost = Math.max(p.boost, 2.5 * bag); G.banner('🌶 SAMBAL BOOST!', '#ff8c42'); sfx.boost(); break;
    case 'payung':
      p.shield = 8; G.banner('☂ PAYUNG SHIELD UP', '#7ec8e3'); sfx.pickup(); break;
    case 'pisang':
      G.hazards.push({ kind: 'banana', z: p.z - 900, lap: p.lap, x: p.x, ttl: 25 });
      G.banner('🍌 PISANG DROPPED', '#ffd166'); sfx.pickup(); break;
    case 'ketupat':
      p.magnet = 6; G.banner('◆ KETUPAT MAGNET — BOXES PULL IN', '#06d6a0'); sfx.pickup(); break;
    case 'esteh':
      G.hazards.push({ kind: 'esteh', z: p.z - 1400, lap: p.lap, x: p.x, ttl: 18 });
      G.banner('🧋 ES TEH SLOW FIELD', '#8ac926'); sfx.pickup(); break;
    case 'petasan':
      if (ahead && ahead.dist - p.dist < 9000) {
        if (ahead.shield > 0) { ahead.shield = 0; G.banner(`✦ ${ahead.name} BLOCKED IT!`, '#ffffff'); }
        else { ahead.spin = 1.6; G.banner(`✦ PETASAN! ${ahead.name} SPINS`, '#f15bb5'); }
      } else G.banner('✦ PETASAN — NO TARGET IN RANGE', '#cccccc');
      sfx.hit(); break;
    case 'layangan':
      p.draft = 5 * bag; G.banner('🪁 LAYANGAN DRAFT — TAILWIND', '#00bbf9'); sfx.boost(); break;
    case 'batik':
      p.ghost = 4; p.boost = Math.max(p.boost, 1.2);
      G.banner('◐ BATIK GHOST — INVISIBLE', '#c9a7eb'); sfx.pickup(); break;
    case 'gong':
      p.boost = Math.max(p.boost, 4.5 * bag); p.surge = 4.5 * bag;
      for (const a of G.ais) if (Math.abs(a.dist - p.dist) < 6000) a.slow = Math.max(a.slow, 1.2);
      G.banner('◎ GONG COMEBACK!!!', '#ffd166'); sfx.gong(); break;
  }
  G.itemFlash = 0.6;
  return true;
}

// AI racers use simple items too: shields, boosts and the odd banana.
export function aiUseItem(G, ai, rand) {
  const r = rand();
  if (r < 0.4) { ai.boost = 2; }
  else if (r < 0.65) { ai.shield = 7; }
  else if (r < 0.85) {
    G.hazards.push({ kind: 'banana', z: ai.z - 900, lap: ai.lap, x: ai.x, ttl: 25 });
  } else if (ai.pos >= 9) { ai.boost = 3.5; }
  else { ai.boost = 1.6; }
}
