import { useGame } from './store'
/** Everything you hear is synthesised here: street murmur, an original waltz for a wheezing barrel organ, and the bells. */
class Sound {
  ctx: AudioContext | null = null; master!: GainNode; bus!: GainNode; shaper!: WaveShaperNode; lp!: BiquadFilterNode; murmur!: GainNode; next = 0; beat = 0; stepT = 0; warp = 0
  start() {
    if (this.ctx) { void this.ctx.resume(); return }
    try { this.ctx = new AudioContext() } catch { return }
    const c = this.ctx; this.master = c.createGain(); this.master.gain.value = useGame.getState().muted ? 0 : 0.7; this.master.connect(c.destination)
    this.bus = c.createGain(); this.shaper = c.createWaveShaper(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.bus.connect(this.shaper).connect(this.lp).connect(this.master); this.distort(0)
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * 0.06) * 0.985; d[i] = b }
    const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = 0.4; this.murmur = c.createGain(); this.murmur.gain.value = 0.25; s.connect(f).connect(this.murmur).connect(this.bus); s.start(); this.next = c.currentTime + 0.3
  }
  mute(m: boolean) { if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05) }
  private distort(k: number) { const a = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; a[i] = Math.tanh(x * (1 + k * 9)) / Math.tanh(1 + k * 9) } this.shaper.curve = a }
  private tone(f: number, t: number, len: number, vol: number, type: OscillatorType = 'triangle', det = 0) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.setTargetAtTime(0, t + len * 0.6, len * 0.22); o.connect(g).connect(this.bus); o.start(t); o.stop(t + len * 2) }
  private noise(t: number, len: number, f: number, vol: number, type: BiquadFilterType = 'bandpass') { const c = this.ctx!, b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = type; q.frequency.value = f; g.gain.value = vol; s.connect(q).connect(g).connect(this.bus); s.start(t) }
  update(instability: number, speed: number, grounded: boolean, dt: number) {
    const c = this.ctx; if (!c || c.state !== 'running') return
    const w = Math.max(0, instability - 30) / 70; if (Math.abs(w - this.warp) > 0.05) { this.warp = w; this.distort(w); this.lp.frequency.setTargetAtTime(9000 - w * 6800, c.currentTime, 0.4); this.murmur.gain.setTargetAtTime(0.25 + w * 0.6, c.currentTime, 0.5) }
    // 16-bar waltz, composed for this game: a bass step, two chords, and a melody that leans on the sixth
    const M = [69, 72, 76, 74, 0, 71, 72, 0, 69, 64, 0, 66, 68, 71, 74, 72, 0, 0, 77, 76, 72, 74, 0, 69, 71, 0, 68, 69, 0, 0, 65, 69, 72, 71, 67, 64, 0, 62, 65, 64, 0, 0, 68, 71, 76, 74, 71, 68], B = [45, 40, 45, 40, 41, 43, 40, 45, 38, 36, 38, 40, 41, 40, 40, 45]
    while (this.next < c.currentTime + 0.25) { const i = this.beat++, bar = Math.floor(i / 3) % 16, hz = (m: number) => 440 * 2 ** ((m - 69) / 12), t = this.next, det = Math.sin(i * 1.7) * w * 90; if (i % 3 === 0) this.tone(hz(B[bar]), t, 0.5, 0.05, 'triangle', det); else for (const k of [12, 15, 19]) this.tone(hz(B[bar] + k), t, 0.2, 0.012, 'sawtooth', det); const n = M[i % 48]; if (n && Math.floor(i / 48) % 2 === 0) { this.tone(hz(n), t, 0.5, 0.022, 'sawtooth', det + 7); this.tone(hz(n), t, 0.5, 0.022, 'sawtooth', det - 7) } this.next += 0.4 * (1 + w * 0.5 * Math.sin(i * 0.4) + w * 0.25) }
    if (this.next < c.currentTime) this.next = c.currentTime
    if (grounded && speed > 0.6) { this.stepT -= dt * speed; if (this.stepT < 0) { this.stepT = 1.5; this.noise(c.currentTime, 0.06, 900 + Math.random() * 500, 0.14) } }
  }
  play(k: 'fold' | 'gravity' | 'mirror' | 'bell' | 'ui' | 'glass' | 'ticket' | 'land' | 'fail' | 'pen') {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime
    if (k === 'bell') for (const [r, v] of [[1, 0.2], [2.01, 0.1], [2.76, 0.08], [0.5, 0.14], [5.4, 0.02]]) this.tone(147 * r, t, 2.6, v, 'sine')
    if (k === 'fold') { this.noise(t, 4.2, 130, 1.2, 'lowpass'); for (let i = 0; i < 14; i++) this.noise(t + i * 0.27 + Math.random() * 0.1, 0.25, 1700 + Math.random() * 1500, 0.14); this.tone(37, t, 4, 0.35, 'sine') }
    if (k === 'gravity') { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.9); g.gain.setValueAtTime(0.25, t); g.gain.linearRampToValueAtTime(0, t + 1); o.connect(g).connect(this.bus); o.start(t); o.stop(t + 1) }
    if (k === 'mirror') for (let i = 0; i < 7; i++) this.tone(880 * 2 ** ([0, 3, 7, 10, 14, 15, 19][i] / 12), t + i * 0.07, 0.9, 0.035, 'sine')
    if (k === 'glass') for (let i = 0; i < 9; i++) this.noise(t + Math.random() * 0.4, 0.12, 4000 + Math.random() * 4000, 0.2, 'highpass')
    if (k === 'ticket') for (const [i, m] of [0, 4, 7, 11, 16].entries()) this.tone(392 * 2 ** (m / 12), t + i * 0.13, 1.8, 0.05, 'sine')
    if (k === 'ui') this.noise(t, 0.05, 2400, 0.09); if (k === 'pen') this.noise(t, 0.13, 3200, 0.06); if (k === 'land') this.noise(t, 0.14, 220, 0.4, 'lowpass'); if (k === 'fail') this.tone(55, t, 4, 0.4, 'sawtooth')
  }
}
export const sound = new Sound()
