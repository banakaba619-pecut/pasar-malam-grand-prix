// Procedural WebAudio: engine hum, pentatonic market music, item jingles.
// No audio files, no network. M toggles mute.

let ctx = null, master = null, engine = null, engineGain = null;
let muted = false, noteTimer = 0, noteIdx = 0;
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659]; // C major pentatonic-ish
const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1];

export function initAudio() {
  if (ctx) { ctx.resume?.(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    engine = ctx.createOscillator(); engine.type = 'sawtooth';
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 700;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filt).connect(engineGain).connect(master);
    engine.start();
  } catch { ctx = null; }
}

function tone(freq, dur = 0.15, type = 'triangle', vol = 0.2, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + dur);
}

export const sfx = {
  count: (go) => tone(go ? 880 : 440, go ? 0.5 : 0.2, 'square', 0.18),
  pickup: () => { tone(659, 0.12); setTimeout(() => tone(988, 0.18), 70); },
  boost: () => tone(220, 0.45, 'sawtooth', 0.16, 880),
  hit: () => tone(160, 0.3, 'square', 0.2, 60),
  gate: () => { tone(523, 0.15); setTimeout(() => tone(784, 0.2), 90); setTimeout(() => tone(1047, 0.3), 180); },
  lap: () => { tone(784, 0.15); setTimeout(() => tone(1047, 0.25), 110); },
  finish: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35), i * 140)),
  gong: () => tone(98, 1.2, 'sine', 0.4, 82),
};

export function updateAudio(dt, speedRatio, racing) {
  if (!ctx) return;
  if (engineGain) {
    engine.frequency.value = 55 + speedRatio * 165;
    engineGain.gain.value = muted || !racing ? 0 : 0.03 + speedRatio * 0.05;
  }
  if (!racing || muted) return;
  noteTimer -= dt;
  if (noteTimer <= 0) {
    noteTimer = 0.24;
    tone(SCALE[MELODY[noteIdx % MELODY.length]], 0.22, 'triangle', 0.07);
    if (noteIdx % 4 === 0) tone(SCALE[0] / 2, 0.4, 'sine', 0.1); // gong-ish bass
    noteIdx += 1;
  }
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;
