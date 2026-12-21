// Synthesized WebAudio sound: no audio files, everything is oscillators and
// filtered noise. A low room hum, clock ticks, keypad beeps, lock clunks and
// a small escape arpeggio. Starts on first user gesture (browser policy).
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.humNodes = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    const comp = this.ctx.createDynamicsCompressor();
    this.master.connect(comp).connect(this.ctx.destination);
    this.startRoomHum();
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }
  tone(freq, dur = 0.12, type = 'sine', gain = 0.18, when = 0, slideTo = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise(dur = 0.08, gain = 0.12, freq = 1800, when = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(this.master);
    src.start(t0);
  }
  startRoomHum() {
    if (!this.ctx || this.humNodes) return;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = 58;
    g.gain.value = 0.016;
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 0.007;
    lfo.connect(lg).connect(g.gain);
    osc.connect(g).connect(this.master);
    osc.start(); lfo.start();
    this.humNodes = { osc, lfo };
  }
  click()    { this.tone(880, 0.05, 'triangle', 0.10); }
  hover()    { this.tone(1320, 0.03, 'sine', 0.03); }
  keyBeep(n) { this.tone(620 + n * 60, 0.09, 'square', 0.05); }
  dialTick() { this.noise(0.03, 0.07, 2600); this.tone(1900, 0.03, 'triangle', 0.04); }
  leverPull(){ this.noise(0.14, 0.14, 700); this.tone(180, 0.16, 'triangle', 0.12, 0, 90); }
  fuseSeat() { this.tone(440, 0.08, 'square', 0.06); this.tone(660, 0.1, 'square', 0.06, 0.07); }
  denied()   { this.tone(196, 0.18, 'sawtooth', 0.07); this.tone(185, 0.22, 'sawtooth', 0.07, 0.1); }
  lockClunk(){ this.noise(0.1, 0.2, 420); this.tone(120, 0.22, 'triangle', 0.2, 0, 60);
               this.tone(1560, 0.12, 'sine', 0.06, 0.05); }
  pickup()   { this.tone(784, 0.09, 'triangle', 0.12); this.tone(1175, 0.14, 'triangle', 0.12, 0.08); }
  clueFound(){ [659, 880, 1319].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.1, i * 0.09)); }
  uvBuzz()   { this.tone(120, 0.3, 'sawtooth', 0.03); this.tone(2400, 0.2, 'sine', 0.02, 0.02); }
  tick()     { this.noise(0.02, 0.035, 3200); }
  doorCreak(){ this.tone(90, 0.9, 'sawtooth', 0.05, 0, 160); this.noise(0.7, 0.05, 500); }
  escapeFanfare() {
    [523, 659, 784, 1047, 1319].forEach((f, i) =>
      this.tone(f, 0.34, 'triangle', 0.14, i * 0.13));
    this.noise(0.5, 0.04, 5000, 0.2);
  }
  timeOut()  { [392, 330, 262].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.12, i * 0.2)); }
}
