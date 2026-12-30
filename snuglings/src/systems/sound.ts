/** Small synth. Nothing plays before the first tap, and nothing plays while muted. */
export type SoundId = 'tap' | 'success' | 'catch' | 'levelup' | 'hurt' | 'coin' | 'thud' | 'swing' | 'perfect' | 'parry' | 'dodge' | 'gather' | 'boom' | 'down';

let ctx: AudioContext | null = null;
let awake = false;
let muted = false;

export const setMuted = (m: boolean): void => { muted = m; };
/** Called from the first real tap. */
export function wakeSound(): void {
  awake = true;
  if (ctx?.state === 'suspended') void ctx.resume();
}

interface Note { at: number; f: number; to?: number; ms: number; type?: OscillatorType; gain?: number }
const NOTES: Record<SoundId, Note[]> = {
  tap: [{ at: 0, f: 600, ms: 50 }],
  success: [523, 659, 784].map((f, i) => ({ at: i * 0.08, f, ms: 140 })),
  catch: [...[0, 0.18, 0.36].map((at) => ({ at, f: 150, to: 90, ms: 110, gain: 0.16 })), ...[784, 988, 1319].map((f, i) => ({ at: 0.56 + i * 0.09, f, ms: 220 }))],
  levelup: [523, 659, 784, 1047].map((f, i) => ({ at: i * 0.1, f, ms: 170 })),
  hurt: [{ at: 0, f: 200, to: 110, ms: 170, type: 'triangle', gain: 0.16 }],
  coin: [{ at: 0, f: 988, ms: 70 }, { at: 0.07, f: 1319, ms: 190 }],
  thud: [{ at: 0, f: 150, to: 90, ms: 110, gain: 0.16 }],
  swing: [{ at: 0, f: 320, to: 760, ms: 110, gain: 0.05 }],
  perfect: [{ at: 0, f: 160, to: 70, ms: 160, type: 'triangle', gain: 0.2 }, { at: 0.02, f: 1175, ms: 90 }, { at: 0.09, f: 1568, ms: 200 }],
  parry: [{ at: 0, f: 1760, to: 1320, ms: 90, type: 'triangle', gain: 0.1 }, { at: 0.05, f: 220, to: 120, ms: 150, type: 'triangle', gain: 0.16 }],
  dodge: [{ at: 0, f: 900, to: 300, ms: 170, gain: 0.06 }],
  gather: [{ at: 0, f: 90, to: 420, ms: 1100, type: 'triangle', gain: 0.1 }, { at: 0.2, f: 180, to: 840, ms: 900, gain: 0.05 }],
  boom: [{ at: 0, f: 130, to: 38, ms: 620, type: 'triangle', gain: 0.24 }, { at: 0, f: 240, to: 60, ms: 340, gain: 0.14 }],
  down: [{ at: 0, f: 392, to: 196, ms: 240 }, { at: 0.2, f: 110, to: 50, ms: 320, type: 'triangle', gain: 0.2 }],
};

/** A short buzz on phones that can. Off with the sound. */
export function buzz(ms: number | number[]): void { if (!muted && awake && 'vibrate' in navigator) navigator.vibrate(ms); }

export function sound(id: SoundId): void {
  if (muted || !awake || typeof AudioContext === 'undefined') return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    for (const n of NOTES[id]) {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const start = now + n.at;
      const end = start + n.ms / 1000;
      osc.type = n.type ?? 'sine';
      osc.frequency.setValueAtTime(n.f, start);
      if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, end);
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(n.gain ?? 0.09, start + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, end + 0.05);
      osc.connect(amp).connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.06);
    }
  } catch { /* sound is a nicety; the game goes on without it */ }
}
