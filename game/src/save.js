// Saved progress: racing licence with podium stamps, best laps, wins,
// and which of the 3 circuits are unlocked. localStorage, offline.

const KEY = 'pasar-malam-grand-prix-v1';
const blank = () => ({ stamps: [], bestLap: {}, wins: 0, podiums: 0, races: 0, unlocked: 1 });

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
export function recordRace(save, track, pos, bestLap) {
  save.races += 1;
  if (bestLap && (!save.bestLap[track.id] || bestLap < save.bestLap[track.id]))
    save.bestLap[track.id] = bestLap;
  let stamp = null;
  if (pos === 1) save.wins += 1;
  if (pos <= 3) {
    save.podiums += 1;
    stamp = { track: track.name, pos, date: new Date().toISOString().slice(0, 10) };
    save.stamps.push(stamp);
    const idx = ['pasar', 'dermaga', 'kebun'].indexOf(track.id);
    if (idx + 2 > save.unlocked) save.unlocked = Math.min(3, idx + 2);
  }
  storeSave(save);
  return stamp;
}
