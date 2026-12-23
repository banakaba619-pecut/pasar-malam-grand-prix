// Festival events per lap, live race commentary, and the best-lap
// ghost pace. The market changes every lap — on the published
// JADWAL PASAR schedule, never at random.

export function festivalForLap(lap) {
  if (lap <= 1) return { icon: '🎪', label: 'PASAR BUKA', hint: 'gate closed — learn the line' };
  if (lap === 2) return { icon: '🎆', label: 'KEMBANG API', hint: 'shortcut alley open, right lane' };
  return { icon: '🪁', label: 'ANGIN LAYANGAN', hint: 'crosswind pushes you — lantern boost gate' };
}

// Crosswind strength on the final lap (0 on laps 1-2).
export function crosswind(G) {
  if (G.player.lap < 3 || G.state !== 'race') return 0;
  return Math.sin(G.raceTime * 0.9) * 0.55;
}

// Ghost pace: your saved best lap (or a par lap) run as a rival.
// Returns metres ahead of the player (negative = behind).
export function ghostGap(G) {
  const par = G.save.bestLap[G.trackDef.id] || 19.5;
  const ghostDist = (G.raceTime / par) * G.track.length;
  return ghostDist - G.player.dist;
}

// Duel target: the named rival you must finish ahead of.
export function duelLine(G) {
  if (!G.rival) return null;
  const r = G.ais.find((a) => a.name === G.rival);
  if (!r) return null;
  const gap = (r.dist - G.player.dist) / 12400;
  return gap > 0
    ? `🎯 DUEL ${G.rival} +${gap.toFixed(1)}s — salip dia!`
    : `🎯 DUEL ${G.rival} ${gap.toFixed(1)}s — tahan posisi!`;
}

// Championship points by finishing position, P1..P12.
export const CUP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

export function commentary(G) {
  const p = G.player;
  const order = [...G.ais, p].sort((a, b) => b.dist - a.dist);
  const leader = order[0];
  const fest = festivalForLap(p.lap);
  if (p.lap >= 3) return `🎙 FINAL LAP! ${leader.isPlayer ? 'YOU lead' : leader.name + ' leads'} — kejar gerbang lentera!`;
  if (p.lap === 2) return `🎙 Kembang api! Shortcut kanan terbuka — P${p.pos} mengejar ${leader.isPlayer ? 'di depan' : leader.name}!`;
  return `🎙 Pasar dibuka! ${leader.isPlayer ? 'YOU memimpin' : leader.name + ' memimpin'} — shortcut buka lap 2!`;
}
