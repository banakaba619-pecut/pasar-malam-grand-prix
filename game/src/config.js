// Pasar Malam Grand Prix — shared constants: circuits, racers, items.
// 12 karts, 3 laps, 9 power-ups, 6 circuits. Every number in the
// title is in the game.

export const W = 960, H = 600;
export const SEG_LEN = 200;          // world units per road segment
export const RUMBLE = 3;             // segments per rumble-strip band
export const ROAD_W = 2100;          // half-width of the road
export const CAM_H = 1150;           // camera height
export const CAM_DEPTH = 0.84;       // 1 / tan(fov/2)
export const DRAW_DIST = 110;        // segments drawn ahead
export const LAPS = 3;
export const RACERS = 12;
export const MAX_SPEED = SEG_LEN * 62;      // units per second
export const GATE_AT = 0.62;                // shortcut gate, fraction of a lap
export const PIT_AT = 0.30;                 // pit-pasar lane, fraction of a lap
export const PARADE_AT = 0.595;             // barongsai parade, left verge before the gate

export const KARTS = [
  { name: 'YOU · DAMAR', color: '#ffcf3f', trim: '#e4572e', helmet: '#29335c' },
  { name: 'Sinta',  color: '#ef476f', trim: '#ffffff', helmet: '#ffd166' },
  { name: 'Bimo',   color: '#118ab2', trim: '#ffd166', helmet: '#073b4c' },
  { name: 'Rara',   color: '#06d6a0', trim: '#073b4c', helmet: '#ffffff' },
  { name: 'Joko',   color: '#9b5de5', trim: '#f15bb5', helmet: '#fee440' },
  { name: 'Ayu',    color: '#f15bb5', trim: '#ffffff', helmet: '#9b5de5' },
  { name: 'Bagas',  color: '#00bbf9', trim: '#fee440', helmet: '#ef476f' },
  { name: 'Dewi',   color: '#ff8c42', trim: '#29335c', helmet: '#06d6a0' },
  { name: 'Rian',   color: '#8ac926', trim: '#ffffff', helmet: '#ff595e' },
  { name: 'Tari',   color: '#ff595e', trim: '#ffd166', helmet: '#118ab2' },
  { name: 'Eko',    color: '#6a4c93', trim: '#8ac926', helmet: '#ffd166' },
  { name: 'Laras',  color: '#1982c4', trim: '#ff8c42', helmet: '#ffffff' },
];

// The 9 power-ups. `from`/`to` = race positions that can draw the item,
// so the back of the field gets the comeback tools (gong only at 9-12).
export const ITEMS = [
  { id: 'sambal',  icon: '🌶', label: 'SAMBAL BOOST',   from: 1, to: 12, hint: 'fire boost 2.5s' },
  { id: 'payung',  icon: '☂',  label: 'PAYUNG SHIELD',  from: 1, to: 10, hint: 'blocks one hit' },
  { id: 'pisang',  icon: '🍌', label: 'PISANG SLIP',    from: 1, to: 8,  hint: 'drop a banana' },
  { id: 'ketupat', icon: '◆',  label: 'KETUPAT MAGNET', from: 3, to: 12, hint: 'pulls item boxes' },
  { id: 'esteh',   icon: '🧋', label: 'ES TEH FIELD',   from: 2, to: 9,  hint: 'slow field behind' },
  { id: 'petasan', icon: '✦',  label: 'PETASAN STUN',   from: 4, to: 12, hint: 'spins kart ahead' },
  { id: 'layangan',icon: '🪁', label: 'LAYANGAN DRAFT', from: 2, to: 12, hint: 'kite tailwind' },
  { id: 'batik',   icon: '◐',  label: 'BATIK GHOST',    from: 5, to: 12, hint: 'invisible 4s' },
  { id: 'gong',    icon: '◎',  label: 'GONG COMEBACK',  from: 9, to: 12, hint: 'huge surge' },
];

export const TRACKS = [
  {
    id: 'pasar', name: 'PASAR MALAM', sub: 'Night Market Circuit',
    sky: ['#1b1040', '#4a1e6e', '#c94f7c'], sun: '#ffd9a0', hill: '#2c1850',
    grass: ['#2e7d5b', '#27704f'], road: ['#4b4e6d', '#454868'],
    rumble: ['#ffcf3f', '#e4572e'], lane: '#ffe9b0', fog: 'rgba(74,30,110,',
    deco: ['tent', 'stall', 'lantern', 'crowd', 'vendor', 'lantern', 'stall', 'crowd'],
    layout: [[25,0,0],[30,2,10],[25,0,-6],[35,-3,14],[25,0,0],[30,4,-10],
             [25,-2,6],[35,0,16],[30,-4,-12],[25,2,0],[30,0,-8],[35,3,10]],
  },
  {
    id: 'dermaga', name: 'DERMAGA FAJAR', sub: 'Dawn Harbour Circuit',
    sky: ['#0d3b5c', '#2a7f9e', '#ffb36b'], sun: '#fff3c4', hill: '#14425e',
    grass: ['#1f7a8c', '#1a6b7a'], road: ['#5b5f77', '#535670'],
    rumble: ['#ffffff', '#118ab2'], lane: '#d8f4ff', fog: 'rgba(42,127,158,',
    deco: ['boat', 'lantern', 'vendor', 'boat', 'palm', 'crowd', 'lantern'],
    layout: [[30,0,4],[25,-3,12],[35,0,-8],[25,3,0],[30,0,18],[25,-4,-14],
             [35,2,6],[25,0,-4],[30,-2,12],[25,4,-10],[35,0,0],[25,-3,8]],
  },
  {
    id: 'kebun', name: 'KEBUN TEH', sub: 'Tea Garden Circuit',
    sky: ['#7ec8e3', '#bfe8d8', '#fff2c9'], sun: '#ffffff', hill: '#3e7d4e',
    grass: ['#57a75a', '#4c9950'], road: ['#6b6f7d', '#626674'],
    rumble: ['#ffffff', '#e4572e'], lane: '#ffffff', fog: 'rgba(160,215,190,',
    deco: ['tea', 'palm', 'vendor', 'tea', 'crowd', 'tea'],
    layout: [[25,2,8],[30,0,-10],[25,-4,14],[35,3,-6],[25,0,0],[30,-2,18],
             [25,4,-12],[35,0,8],[25,-3,-4],[30,2,12],[25,0,-8],[35,-4,6]],
  },
  {
    id: 'bara', name: 'GUNUNG BARA', sub: 'Volcano Dusk Circuit',
    sky: ['#2b0a1e', '#7a1f3d', '#ff8c42'], sun: '#ffd9a0', hill: '#3d1226',
    grass: ['#5c3a3a', '#4e3030'], road: ['#4a3b47', '#423442'],
    rumble: ['#ffd166', '#c1121f'], lane: '#ffe9b0', fog: 'rgba(122,31,61,',
    deco: ['lantern', 'crowd', 'tent', 'vendor', 'lantern', 'stall'],
    layout: [[30,3,16],[25,0,-12],[35,-4,20],[25,2,-8],[30,0,10],[25,-3,-16],
             [35,4,14],[25,0,-6],[30,-2,18],[25,3,-10],[35,0,8],[25,-4,-4]],
  },
  {
    id: 'sawah', name: 'SAWAH EMAS', sub: 'Golden Rice Terrace Circuit',
    sky: ['#f7b267', '#f4845f', '#ffe8c9'], sun: '#ffffff', hill: '#7a6a2f',
    grass: ['#c9a227', '#b8921f'], road: ['#6b5d4f', '#605245'],
    rumble: ['#ffffff', '#2e7d5b'], lane: '#ffffff', fog: 'rgba(244,132,95,',
    deco: ['palm', 'vendor', 'crowd', 'stall', 'palm', 'lantern'],
    layout: [[35,0,6],[25,4,-8],[30,-2,12],[25,0,-14],[35,-4,10],[25,3,0],
             [30,0,-10],[25,-3,16],[35,2,-6],[25,0,8],[30,4,-12],[25,-2,4]],
  },
  {
    id: 'lentera', name: 'KOTA LENTERA', sub: 'Lantern City Grand Final',
    sky: ['#0a1030', '#1d2a6e', '#7b2d8b'], sun: '#e8f6ff', hill: '#141c4a',
    grass: ['#274156', '#20384b'], road: ['#3d4266', '#363b5c'],
    rumble: ['#f15bb5', '#ffd166'], lane: '#bfe8ff', fog: 'rgba(29,42,110,',
    deco: ['lantern', 'stall', 'crowd', 'vendor', 'tent', 'lantern', 'crowd'],
    layout: [[25,-3,10],[35,2,-14],[25,0,18],[30,4,-8],[25,-4,6],[35,0,-18],
             [25,3,12],[30,-2,-6],[25,0,16],[35,-4,-10],[25,2,4],[30,0,-8]],
  },
];

export const fmtTime = (t) => {
  if (!isFinite(t) || t == null) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2) => Math.abs(x1 - x2) < (w1 + w2) / 2;
