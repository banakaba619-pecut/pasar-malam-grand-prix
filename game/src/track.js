// Circuit building: road segments with curves and hills, roadside
// decoration, item-box rows, boost pads and the JADWAL PASAR gate.
// Signature mechanic: the shortcut gate opens on a fixed schedule —
// lap 1 closed, lap 2 shortcut open, lap 3 dragon boost — and the
// forecast is shown from the start so the player plans the racing line.

import { SEG_LEN, RUMBLE, GATE_AT, PIT_AT, PARADE_AT } from './config.js';

function lastY(segs) { return segs.length ? segs[segs.length - 1].p2.world.y : 0; }

function addSegment(segs, curve, y) {
  const n = segs.length;
  segs.push({
    index: n, curve,
    p1: { world: { x: 0, y: lastY(segs), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [], boxes: [], pads: [], color: Math.floor(n / RUMBLE) % 2,
    fog: 0, clip: 0, looped: false,
  });
}

function addRoad(segs, enter, hold, leave, curve, dy) {
  const startY = lastY(segs), endY = startY + dy * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segs, curve * (n / enter), startY + (endY - startY) * (n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segs, curve, startY + (endY - startY) * ((enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segs, curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
}

export function buildTrack(track, rand) {
  const segs = [];
  for (const [len0, curve, dy] of track.layout) {
    const len = len0 * 3; // ~65s laps at full speed
    addRoad(segs, Math.floor(len / 3), Math.floor(len / 3), len - 2 * Math.floor(len / 3), curve, dy);
  }
  // Flatten back to the start height so the loop joins cleanly.
  const drop = lastY(segs);
  addRoad(segs, 8, 8, 8, 0, -drop / SEG_LEN);
  const total = segs.length;
  const gateIndex = Math.floor(total * GATE_AT);
  const pitIndex = Math.floor(total * PIT_AT);
  const paradeIndex = Math.floor(total * PARADE_AT);

  for (let n = 0; n < total; n++) {
    const seg = segs[n];
    // Roadside decoration on both sides, denser near the start straight.
    if (n % 3 === 0) {
      const kind = track.deco[Math.floor(rand() * track.deco.length)];
      seg.sprites.push({ kind, offset: -(1.6 + rand() * 2.6), s: 0.8 + rand() * 0.7 });
      const kind2 = track.deco[Math.floor(rand() * track.deco.length)];
      seg.sprites.push({ kind: kind2, offset: 1.6 + rand() * 2.6, s: 0.8 + rand() * 0.7 });
    }
    if (n % 14 === 0) seg.sprites.push({ kind: 'lights', offset: 0, s: 1 }); // string lights over road
    if (n % 55 === 27) seg.boxes = [-0.55, 0, 0.55].map((x) => ({ x, taken: 0 }));
    if (n % 90 === 45) seg.pads = [{ x: -0.4 }, { x: 0.4 }];
  }
  // Start gantry + the scheduled shortcut gate (right-hand lane).
  segs[2].sprites.push({ kind: 'gantry', offset: 0, s: 1 });
  segs[gateIndex].sprites.push({ kind: 'gate', offset: 0.72, s: 1 });
  segs[gateIndex].isGate = true;
  // Pit Pasar: left-lane service arch — swap your item, leave boosted.
  segs[pitIndex].sprites.push({ kind: 'pit', offset: -0.72, s: 1 });
  segs[pitIndex].isPit = true;

  return { segments: segs, length: total * SEG_LEN, gateIndex, gateZ: gateIndex * SEG_LEN,
    pitIndex, pitZ: pitIndex * SEG_LEN, paradeIndex, paradeZ: paradeIndex * SEG_LEN };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  return track.segments[Math.floor(z / SEG_LEN) % n];
}

// What the gate does on a given lap — the published JADWAL PASAR.
export function gateState(lap) {
  if (lap <= 1) return { mode: 'closed', label: 'GATE CLOSED' };
  if (lap === 2) return { mode: 'shortcut', label: 'SHORTCUT OPEN' };
  return { mode: 'boost', label: '🐉 DRAGON BOOST' };
}

export function forecastText(lap) {
  if (lap <= 1) return 'NEXT: SHORTCUT LAP 2 → 🐉 DRAGON LAP 3 · 🦁 BARONGSAI KIRI';
  if (lap === 2) return 'NOW: SHORTCUT OPEN (RIGHT) · 🦁 BARONGSAI BOOST (LEFT)';
  return 'NOW: 🐉 DRAGON BOOST (RIGHT) · 🦁 BARONGSAI BOOST (LEFT)';
}
