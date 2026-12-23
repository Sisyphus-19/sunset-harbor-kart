// audio.js — tiny WebAudio bleeps: countdown, pickup, boost, finish fanfare.
let ctx = null;
export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'square', vol = 0.08, delay = 0, slide = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  count: (go) => tone(go ? 880 : 440, go ? 0.45 : 0.18, 'square', 0.1),
  pickup: () => { tone(880, 0.09, 'sine', 0.1); tone(1320, 0.14, 'sine', 0.1, 0.07); },
  boost: () => tone(220, 0.5, 'sawtooth', 0.07, 0, 700),
  bump: () => tone(120, 0.15, 'square', 0.1, 0, -60),
  slip: () => tone(700, 0.4, 'sine', 0.1, 0, -500),
  lap: () => { tone(660, 0.12, 'square', 0.09); tone(990, 0.2, 'square', 0.09, 0.11); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'square', 0.09, i * 0.16)),
};
