// All sound is synthesised with WebAudio — no audio files, nothing to load.
// A tiny step-sequenced bass pulse keeps the circuit's heartbeat under the
// play, and every game event has a short voice of its own. Browsers only let
// audio start after a gesture, so the context wakes on the first input.

let ctx = null;
let master = null;
let muted = false;
let beatTimer = 0;
let beatStep = 0;

// The Hollow Circuit hums in D minor: a low two-bar loop, root and fifth.
const BASS_LINE = [73.4, 0, 73.4, 110, 0, 73.4, 87.3, 0, 65.4, 0, 65.4, 98, 0, 82.4, 73.4, 0];

export function wakeAudio() {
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
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

// One enveloped oscillator blip; the workhorse under every effect.
function blip(freqFrom, freqTo, seconds, type, volume, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

// Filtered noise burst; the dash's whoosh and the death's crunch share it.
function noise(seconds, volume, freqFrom, freqTo) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freqFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqTo), t0 + seconds);
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  dash() { noise(0.16, 0.5, 500, 2600); },
  // The harvest voice climbs with the combo: chain three and you hear it.
  harvest(combo) { blip(340 + combo * 70, 660 + combo * 90, 0.11, 'square', 0.16); },
  crack() { blip(190, 90, 0.14, 'sawtooth', 0.22); noise(0.1, 0.25, 900, 300); },
  graze() { blip(1180, 1500, 0.06, 'sine', 0.07); },
  death() { noise(0.32, 0.6, 1400, 120); blip(220, 38, 0.4, 'sawtooth', 0.3); },
  wave() { blip(392, 392, 0.09, 'triangle', 0.2); blip(587, 587, 0.12, 'triangle', 0.2, 0.09); },
  extraLife() { [523, 659, 784, 1046].forEach((f, i) => blip(f, f, 0.12, 'triangle', 0.18, i * 0.08)); },
  over() { [440, 349, 293, 220].forEach((f, i) => blip(f, f * 0.94, 0.22, 'triangle', 0.2, i * 0.16)); },
};

// Called every frame from the loop; schedules the bass pulse while playing.
export function tickMusic(dt, playing) {
  if (!ctx || muted || !playing) return;
  beatTimer -= dt;
  if (beatTimer > 0) return;
  beatTimer = 0.145; // ~104 bpm sixteenths
  const freq = BASS_LINE[beatStep % BASS_LINE.length];
  beatStep += 1;
  if (freq > 0) blip(freq, freq, 0.13, 'triangle', 0.11);
}
