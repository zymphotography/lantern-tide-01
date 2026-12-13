// Lantern Tide — every sound is synthesized; the lake ships no audio files.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.1, freq = 900, q = 0.8, delay = 0, slide = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + slide), t0 + dur);
  filter.Q.value = q;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

// One entry per game event; engine pushes these names onto its event queue.
export const SOUNDS = {
  cast() { noise(0.35, { gain: 0.07, freq: 1600, slide: -1100, q: 2 }); },
  plip() { tone(620, 0.14, { gain: 0.1, slide: -340 }); noise(0.12, { gain: 0.05, freq: 700 }); },
  nibble() { tone(880, 0.07, { gain: 0.045 }); },
  bite() { tone(1180, 0.16, { type: 'triangle', gain: 0.16 }); tone(1560, 0.2, { type: 'triangle', gain: 0.12, delay: 0.07 }); },
  hook() { noise(0.2, { gain: 0.12, freq: 500, slide: 500 }); tone(300, 0.18, { type: 'triangle', gain: 0.12, slide: 220 }); },
  splash() { noise(0.4, { gain: 0.13, freq: 650, slide: -350 }); },
  surge() { noise(0.5, { gain: 0.1, freq: 420, slide: 300 }); },
  reel() { tone(1900 + Math.random() * 500, 0.03, { type: 'square', gain: 0.018 }); },
  creak() { tone(140, 0.22, { type: 'sawtooth', gain: 0.035, slide: 60 }); },
  snap() { noise(0.16, { gain: 0.2, freq: 2600, q: 3 }); tone(220, 0.3, { gain: 0.1, slide: -140 }); },
  slip() { tone(520, 0.3, { gain: 0.09, slide: -260 }); },
  coin() { tone(1320, 0.1, { type: 'triangle', gain: 0.1 }); tone(1760, 0.16, { type: 'triangle', gain: 0.1, delay: 0.06 }); },
  catch() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.11, delay: i * 0.09 }));
    noise(0.5, { gain: 0.08, freq: 800, slide: -400 });
  },
  rare() {
    [784, 988, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.5, { type: 'sine', gain: 0.1, delay: i * 0.1 }));
  },
  buy() { SOUNDS.coin(); tone(880, 0.2, { type: 'triangle', gain: 0.08, delay: 0.12 }); },
  deny() { tone(196, 0.22, { type: 'square', gain: 0.05 }); },
  dusk() { [392, 330, 262].forEach((f, i) => tone(f, 0.7, { type: 'sine', gain: 0.09, delay: i * 0.28 })); },
  ui() { tone(740, 0.06, { gain: 0.05 }); },
};

export function playEvent(name) {
  if (SOUNDS[name]) SOUNDS[name]();
}
