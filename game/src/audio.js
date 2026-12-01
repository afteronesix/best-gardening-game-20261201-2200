// WebAudio synth: every sound is generated, no audio files. A lazy AudioContext starts on
// the first user gesture; a gentle pentatonic pluck loop plays underneath, re-voiced per
// season. Mute with M.

let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let musicTimer = 0;
let noteIndex = 0;

const SCALES = [
  [261.6, 293.7, 329.6, 392.0, 440.0, 523.3], // spring: C major pentatonic
  [293.7, 329.6, 370.0, 440.0, 493.9, 587.3], // summer: D
  [220.0, 261.6, 293.7, 329.6, 392.0, 440.0], // autumn: A minor-ish
  [196.0, 220.0, 261.6, 293.7, 329.6, 392.0], // winter: G, sparse
];
let scale = SCALES[0];

export function setSeasonMusic(seasonIndex) {
  scale = SCALES[seasonIndex % SCALES.length];
}

export function audioReady() {
  return !!ctx;
}

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.16;
  musicGain.connect(master);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slideTo = null, dest = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(dest || master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq, when = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  plant() { tone(320, 0.09, 'triangle', 0.25, 0, 180); noiseBurst(0.05, 0.08, 900); },
  water() { noiseBurst(0.35, 0.16, 1400); tone(520, 0.12, 'sine', 0.05, 0.05, 380); },
  harvest() { [523.3, 659.3, 784.0].forEach((f, i) => tone(f, 0.14, 'triangle', 0.22, i * 0.05)); },
  coin() { tone(988, 0.08, 'square', 0.08); tone(1319, 0.16, 'square', 0.08, 0.06); },
  buy() { tone(660, 0.07, 'triangle', 0.18); tone(880, 0.1, 'triangle', 0.14, 0.05); },
  error() { tone(150, 0.16, 'sawtooth', 0.1, 0, 110); },
  clear() { noiseBurst(0.12, 0.12, 700); tone(200, 0.1, 'triangle', 0.15, 0, 130); },
  bell() { tone(784, 0.7, 'sine', 0.2); tone(1568, 0.4, 'sine', 0.06); },
  season() { [392, 523.3, 659.3, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.09)); },
  order() { [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, i * 0.07)); },
  click() { tone(740, 0.05, 'triangle', 0.12); },
};

// Called every frame; schedules sparse plucks so the loop never feels mechanical.
export function updateMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  musicTimer -= dt;
  if (musicTimer > 0) return;
  musicTimer = 0.55 + Math.random() * 0.5;
  const step = [0, 2, 1, 3, 2, 4, 3, 2, 5, 4, 3, 1][noteIndex % 12];
  noteIndex++;
  if (Math.random() < 0.82) tone(scale[step % scale.length], 0.5, 'triangle', 0.5, 0, null, musicGain);
  if (noteIndex % 8 === 0) tone(scale[0] / 2, 1.6, 'sine', 0.35, 0, null, musicGain);
}
