// 10. Audio: fully synthesised with WebAudio (no files needed). Creaking wood, steam hiss,
// hearth crackle, leg thuds synced to the gait, a wind bed, and a chime-and-whoosh for era jumps.
// Started on the same click that locks the pointer (browsers require a user gesture).
export class Audio {
  constructor() { this.ctx = null; this.muted = false; this.crackleLevel = 0; }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(ctx.destination);
    const len = ctx.sampleRate * 2; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;

    // wind bed
    const wind = this.noise(true); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    const wg = ctx.createGain(); wg.gain.value = 0.07;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lfoG = ctx.createGain(); lfoG.gain.value = 160;
    lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
    wind.connect(lp); lp.connect(wg); wg.connect(this.master); wind.start();

    // hearth crackle bus
    this.crackleBus = ctx.createGain(); this.crackleBus.gain.value = 0; this.crackleBus.connect(this.master);
    const rumble = this.noise(true); const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 220;
    const rg = ctx.createGain(); rg.gain.value = 0.35; rumble.connect(rl); rl.connect(rg); rg.connect(this.crackleBus); rumble.start();
    this.nextCrackle = 0;
  }

  noise(loop = false) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = loop;
    if (!loop) s.playbackRate.value = 0.8 + Math.random() * 0.4;
    return s;
  }

  env(node, t, a, peak, dcy) {
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
    node.connect(g); g.connect(this.master); return g;
  }

  thud(strength = 1) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.5);
    this.env(o, t, 0.01, 0.55 * strength, 0.7); o.start(t); o.stop(t + 0.8);
    const n = this.noise(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    n.connect(f); this.env(f, t, 0.005, 0.35 * strength, 0.35); n.start(t, Math.random()); n.stop(t + 0.5);
    // metallic clank of the foot shroud
    const m = ctx.createOscillator(); m.type = 'square'; m.frequency.value = 140 + Math.random() * 40;
    const mf = ctx.createBiquadFilter(); mf.type = 'bandpass'; mf.frequency.value = 900; mf.Q.value = 6;
    m.connect(mf); this.env(mf, t + 0.02, 0.003, 0.04 * strength, 0.25); m.start(t); m.stop(t + 0.4);
  }

  hiss(strength = 1, delay = 0) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime + delay;
    const n = this.noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4200; f.Q.value = 0.7;
    n.connect(f); this.env(f, t, 0.06, 0.12 * strength, 1.3); n.start(t, Math.random()); n.stop(t + 1.6);
  }

  creak(strength = 1) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const base = 70 + Math.random() * 90; o.frequency.setValueAtTime(base, t);
    o.frequency.linearRampToValueAtTime(base * (0.8 + Math.random() * 0.5), t + 0.5);
    const am = ctx.createOscillator(); am.frequency.value = 18 + Math.random() * 25; const amg = ctx.createGain(); amg.gain.value = 0.5;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600 + Math.random() * 500; f.Q.value = 9;
    const g = ctx.createGain(); g.gain.value = 0.5; am.connect(amg); amg.connect(g.gain);
    o.connect(f); f.connect(g); this.env(g, t, 0.08, 0.05 * strength, 0.55);
    o.start(t); am.start(t); o.stop(t + 0.75); am.stop(t + 0.75);
  }

  eraWhoosh(dur = 6.5) {
    if (!this.ctx) return; const ctx = this.ctx, t = ctx.currentTime;
    const n = this.noise(true); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(200, t); f.frequency.exponentialRampToValueAtTime(2400, t + dur / 2); f.frequency.exponentialRampToValueAtTime(220, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + dur / 2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + dur + 0.1);
    [523.25, 783.99, 1046.5, 1318.5].forEach((fr, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
      this.env(o, t + i * 0.18, 0.01, 0.08, 2.4); o.start(t + i * 0.18); o.stop(t + i * 0.18 + 2.6);
    });
  }

  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.8; return this.muted; }

  /** Per-frame: hearth crackle density follows how close you stand to Wick. */
  update(hearthNear) {
    if (!this.ctx) return; const ctx = this.ctx;
    this.crackleBus.gain.setTargetAtTime(0.05 + hearthNear * 0.5, ctx.currentTime, 0.3);
    while (this.nextCrackle < ctx.currentTime + 0.1) {
      const t = Math.max(this.nextCrackle, ctx.currentTime);
      const n = this.noise(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1500 + Math.random() * 3000;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15 + Math.random() * 0.35, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.01 + Math.random() * 0.04);
      n.connect(f); f.connect(g); g.connect(this.crackleBus); n.start(t, Math.random() * 1.5); n.stop(t + 0.08);
      this.nextCrackle = t + 0.02 + Math.random() * Math.random() * 0.25;
    }
  }
}
