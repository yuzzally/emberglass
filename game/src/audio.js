// Tiny WebAudio synth: card snaps, hits, chimes. No files, no network.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  card: () => tone(660, 0.09, "triangle", 0.06, 240),
  hit: () => tone(150, 0.16, "square", 0.07, -80),
  block: () => tone(320, 0.12, "sine", 0.07, 60),
  burn: () => tone(220, 0.25, "sawtooth", 0.04, 300),
  hurt: () => tone(110, 0.22, "square", 0.08, -50),
  coin: () => { tone(990, 0.08, "sine", 0.06); setTimeout(() => tone(1320, 0.12, "sine", 0.06), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.08), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.08), i * 160)),
  turn: () => tone(440, 0.1, "triangle", 0.05, 110),
};
