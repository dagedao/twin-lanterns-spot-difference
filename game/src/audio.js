// Twin Lanterns — all sound is synthesized with WebAudio; no audio files.
// A soft pentatonic chime rises with the combo, so a hot streak literally
// sounds brighter. Everything degrades silently if audio is unavailable.

let ctx = null;
let master = null;
let muted = false;

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

function ensureContext() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  // A gentle feedback delay gives the chimes a lantern-hall glow.
  const delay = ctx.createDelay(0.6);
  delay.delayTime.value = 0.16;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.24;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  master.connect(ctx.destination);
  master.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(ctx.destination);
  return ctx;
}

function tone(freq, { at = 0, dur = 0.35, type = "sine", vol = 0.32, slide = 0 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ at = 0, dur = 0.18, vol = 0.12, freq = 900 } = {}) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + at;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 1.1;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  unlock() { ensureContext(); },
  get muted() { return muted; },
  toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  },
  click() { tone(740, { dur: 0.09, type: "triangle", vol: 0.18 }); },
  found(combo = 1) {
    const step = Math.min(SCALE.length - 2, Math.max(0, combo - 1));
    tone(SCALE[step], { dur: 0.5, vol: 0.34 });
    tone(SCALE[step] * 2, { at: 0.05, dur: 0.42, vol: 0.16 });
    tone(SCALE[step + 1], { at: 0.1, dur: 0.55, vol: 0.26 });
    noiseBurst({ dur: 0.22, vol: 0.07, freq: 3200 });
  },
  wrong() {
    tone(196, { dur: 0.28, type: "sawtooth", vol: 0.13, slide: -70 });
    tone(147, { at: 0.05, dur: 0.32, type: "triangle", vol: 0.2, slide: -40 });
  },
  hint() {
    tone(1318.51, { dur: 0.6, vol: 0.2 });
    tone(1760, { at: 0.14, dur: 0.7, vol: 0.16 });
    tone(2349.32, { at: 0.3, dur: 0.8, vol: 0.1 });
  },
  tick() { tone(1180, { dur: 0.06, type: "square", vol: 0.07 }); },
  heartLost() { tone(392, { dur: 0.4, type: "triangle", vol: 0.24, slide: -160 }); },
  win() {
    [0, 2, 4, 5, 7].forEach((s, i) => tone(SCALE[s], { at: i * 0.13, dur: 0.85, vol: 0.3 }));
    tone(261.63, { at: 0.05, dur: 1.5, type: "triangle", vol: 0.2 });
    tone(392, { at: 0.05, dur: 1.5, type: "triangle", vol: 0.14 });
    noiseBurst({ at: 0.55, dur: 0.5, vol: 0.06, freq: 4200 });
  },
  lose() {
    [4, 3, 2, 0].forEach((s, i) => tone(SCALE[s] / 2, { at: i * 0.2, dur: 0.7, type: "triangle", vol: 0.26 }));
  },
  unlockLevel() {
    tone(783.99, { dur: 0.4, vol: 0.26 });
    tone(1046.5, { at: 0.12, dur: 0.6, vol: 0.26 });
  },
};
