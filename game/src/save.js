// Saved progress: racing licence with podium stamps, best laps, wins,
// and which of the 6 circuits are unlocked. localStorage, offline.

const KEY = 'pasar-malam-grand-prix-v1';
const blank = () => ({ stamps: [], bestLap: {}, wins: 0, podiums: 0, races: 0, unlocked: 1, feats: [], coins: 120, upgrades: {}, missionDone: '' });

// 19 licence feats — earned in play, shown on the licence chip.
export const FEATS = [
  ['drift', '💨 Drift Boost'], ['shortcut', '★ Market Alley'], ['lantern', '🐉 Dragon Boost'],
  ['item', '🎁 Item Hunter'], ['overtake', '⬆ Overtaker'], ['top3', '🎉 Podium'],
  ['win', '🏆 Grand Prix Win'], ['unlock', '🔓 New Circuit'], ['ghost', '👻 Ghost Beaten'],
  ['final', '🏁 Final Lap'], ['comeback', '◎ Gong Comeback'], ['clean', '✨ Clean Race'],
  ['pit', '🛠 Pit Pasar'], ['duel', '🎯 Rival Duel Won'], ['cup', '🏆 Championship'],
  ['medal', '🥇 Time-Trial Medal'], ['garage', '🔧 Bengkel Upgrade'], ['lanterns', '🏮 Lantern Collector'],
  ['parade', '🦁 Barongsai Boost'],
];
export function awardFeat(save, id) {
  if (!save.feats) save.feats = [];
  if (save.feats.includes(id)) return null;
  save.feats.push(id); storeSave(save);
  const f = FEATS.find(([k]) => k === id);
  return f ? f[1] : id;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...blank(), ...JSON.parse(raw) };
  } catch { /* private mode: play unsaved */ }
  return blank();
}

export function storeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

// Record a finished race. Returns the stamp earned, or null.
export const COIN_BY_POS = [70, 55, 45, 35, 30, 26, 22, 18, 15, 12, 10, 8];
export function recordRace(save, track, pos, bestLap) {
  save.races += 1;
  save.coins = (save.coins || 0) + (COIN_BY_POS[pos - 1] || 8);
  if (bestLap && (!save.bestLap[track.id] || bestLap < save.bestLap[track.id]))
    save.bestLap[track.id] = bestLap;
  let stamp = null;
  if (pos === 1) { save.wins += 1; awardFeat(save, 'win'); }
  if (pos <= 3) awardFeat(save, 'top3');
  if (pos <= 3) {
    save.podiums += 1;
    stamp = { track: track.name, pos, date: new Date().toISOString().slice(0, 10) };
    save.stamps.push(stamp);
    const idx = ['pasar', 'dermaga', 'kebun', 'bara', 'sawah', 'lentera'].indexOf(track.id);
    if (idx + 2 > save.unlocked) { save.unlocked = Math.min(6, idx + 2); awardFeat(save, 'unlock'); }
  }
  storeSave(save);
  return stamp;
}
