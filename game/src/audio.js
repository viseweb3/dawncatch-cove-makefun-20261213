// Every sound is synthesized with WebAudio — no files, no network.
// Waves are filtered noise breathing in and out; the rest are small
// envelopes: a whoosh for the cast, a plop for the bobber, a rising
// blip for the bite, reel clicks, splashes, and a coin chime.

let ctx = null;
let master = null;
let muted = false;
let waveGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startWaves();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWaves() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waveGain = ctx.createGain();
  waveGain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(waveGain.gain);
  const lfo2 = ctx.createOscillator();
  lfo2.frequency.value = 0.045;
  const lfo2Gain = ctx.createGain();
  lfo2Gain.gain.value = 160;
  lfo2.connect(lfo2Gain).connect(filter.frequency);
  src.connect(filter).connect(waveGain).connect(master);
  src.start(); lfo.start(); lfo2.start();
}

function tone(freqA, freqB, dur, type = 'sine', vol = 0.2, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, vol, type = 'bandpass', delay = 0, sweepTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0); src.stop(t0 + dur + 0.05);
}

export const sfx = {
  cast()    { noiseBurst(0.45, 500, 0.16, 'bandpass', 0, 2400); },
  plop()    { tone(420, 90, 0.18, 'sine', 0.25); noiseBurst(0.12, 900, 0.1, 'lowpass'); },
  nibble()  { tone(700, 900, 0.07, 'sine', 0.08); },
  bite()    { tone(880, 1320, 0.16, 'triangle', 0.28); tone(1320, 1760, 0.14, 'triangle', 0.22, 0.09); },
  hook()    { noiseBurst(0.2, 1800, 0.14, 'highpass'); tone(300, 520, 0.12, 'triangle', 0.18); },
  splash(big = false) {
    noiseBurst(big ? 0.7 : 0.35, 700, big ? 0.3 : 0.18, 'lowpass', 0, 240);
    tone(big ? 200 : 260, 60, 0.3, 'sine', 0.16);
  },
  reelClick() { tone(1900, 1500, 0.03, 'square', 0.045); },
  strain()  { tone(140, 110, 0.2, 'sawtooth', 0.05); },
  snap()    { noiseBurst(0.08, 3200, 0.3, 'highpass'); tone(900, 200, 0.25, 'triangle', 0.2, 0.02); },
  escape()  { noiseBurst(0.4, 600, 0.16, 'lowpass', 0, 200); tone(500, 240, 0.35, 'sine', 0.12); },
  coin()    { tone(1320, 1320, 0.09, 'square', 0.1); tone(1760, 1760, 0.22, 'square', 0.1, 0.08); },
  fanfare(legendary = false) {
    const notes = legendary ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, n, 0.34, 'triangle', 0.2, i * 0.11));
  },
  buy()     { tone(990, 990, 0.08, 'square', 0.09); tone(1480, 1480, 0.18, 'square', 0.09, 0.07); },
  deny()    { tone(220, 180, 0.18, 'square', 0.08); },
  dayEnd()  { [392, 523, 659].forEach((n, i) => tone(n, n, 0.4, 'sine', 0.16, i * 0.16)); },
  ui()      { tone(840, 840, 0.05, 'sine', 0.07); },
};
