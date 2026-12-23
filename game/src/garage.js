// Bengkel kart + time-trial medals + daily festival mission.
// Coins are earned by racing (finish position, lantern pickups,
// mission) and spent here — every price and effect is shown before
// you buy, and every effect changes real physics in main.js.

export const UPGRADES = [
  { id: 'engine', icon: '🔥', name: 'MESIN SAMBAL', prices: [80, 160, 280],
    effect: (lv) => `top speed +${lv * 3}%` },
  { id: 'tires', icon: '🛞', name: 'BAN KARET ALAM', prices: [70, 140, 240],
    effect: (lv) => `steer +${lv * 8}% · drift +${lv * 15}%` },
  { id: 'item', icon: '🎁', name: 'TAS BELANJA', prices: [60, 130, 220],
    effect: (lv) => `boost +${lv * 20}% · lampion +${lv}🪙` },
];

export const upgradeLevel = (save, id) => (save.upgrades && save.upgrades[id]) || 0;

// Buy the next level. Returns a message for the banner, or null.
export function buyUpgrade(save, idx, storeSave) {
  const up = UPGRADES[idx];
  if (!up) return null;
  if (!save.upgrades) save.upgrades = {};
  const lv = upgradeLevel(save, up.id);
  if (lv >= 3) return `${up.icon} ${up.name} MAX Lv3`;
  const price = up.prices[lv];
  if ((save.coins || 0) < price) return `🪙 BUTUH ${price} KOIN — balapan dulu!`;
  save.coins -= price;
  save.upgrades[up.id] = lv + 1;
  storeSave(save);
  return `${up.icon} ${up.name} Lv${lv + 1} — ${up.effect(lv + 1)}`;
}

// Time-trial medals: beat the par lap on each circuit.
// Par = a strong lap; gold is 6% under par, silver 2% under.
const PAR = { pasar: 19.5, dermaga: 20.4, kebun: 21.2, bara: 20.8, sawah: 21.6, lentera: 20.1 };
export function medalFor(trackId, bestLap) {
  if (!bestLap) return null;
  const par = PAR[trackId] || 20;
  if (bestLap <= par * 0.94) return { icon: '🥇', label: 'GOLD' };
  if (bestLap <= par * 0.98) return { icon: '🥈', label: 'SILVER' };
  if (bestLap <= par * 1.04) return { icon: '🥉', label: 'BRONZE' };
  return null;
}
export const medalTarget = (trackId) => `🥇 ≤${((PAR[trackId] || 20) * 0.94).toFixed(1)}s`;

// Daily festival mission, deterministic from the calendar date so
// everyone races the same mission today. Progress is per-race,
// reward paid once per day.
const MISSIONS = [
  { id: 'lantern', icon: '🏮', label: 'Kumpulkan lampion', goal: 6, reward: 90 },
  { id: 'drift', icon: '💨', label: 'Drift boost', goal: 4, reward: 80 },
  { id: 'overtake', icon: '⬆', label: 'Salip kart lawan', goal: 8, reward: 80 },
  { id: 'item', icon: '🎁', label: 'Ambil item box', goal: 5, reward: 70 },
];
export function dailyMission(date = new Date()) {
  const key = date.toISOString().slice(0, 10);
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) | 0;
  return { ...MISSIONS[Math.abs(h) % MISSIONS.length], key };
}
