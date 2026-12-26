import { app } from './app.svelte.ts';

let ctx: AudioContext | undefined;
function note(type: OscillatorType, at: number, length: number, volume: number, bend: (f: AudioParam) => void, through?: AudioNode) {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type; bend(o.frequency);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + 0.02); g.gain.exponentialRampToValueAtTime(0.001, at + length);
  o.connect(g); (through ? (g.connect(through), through) : g).connect(ctx!.destination); o.start(at); o.stop(at + length);
}
/** A honk is a sad sawtooth. */
export function noise(kind: 'honk' | 'coin') {
  if (app.me && !app.me.prefs.sound) return;
  try {
    ctx ??= new AudioContext(); void ctx.resume();
    const t = ctx.currentTime;
    if (kind === 'coin') { [0, 0.07, 0.14].forEach((d, i) => note('triangle', t + d, 0.2, 0.09, (f) => f.setValueAtTime(1100 + i * 330, t + d))); return; }
    const nose = ctx.createBiquadFilter(), low = 120 + Math.random() * 90; nose.type = 'bandpass'; nose.frequency.value = 620; nose.Q.value = 2.5;
    note('sawtooth', t, 0.5, 0.3, (f) => { f.setValueAtTime(low, t); f.linearRampToValueAtTime(low * 1.7, t + 0.09); f.linearRampToValueAtTime(low * 0.8, t + 0.45); }, nose);
  } catch { /* No sound, no problem. */ }
}
