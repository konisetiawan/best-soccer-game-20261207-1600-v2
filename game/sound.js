export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.murmurStarted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
    } catch {
      this.ctx = null;
      this.master = null;
    }
  }

  unlock() {
    this.ensure();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, dur, type = 'sine', gain = 0.1, slideTo = null) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    }
    const peak = Math.max(0.0002, gain);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(env);
    env.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  _noise(dur, filterFreq, gain, type) {
    const rate = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(rate * dur));
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    const peak = Math.max(0.0001, gain);
    if (dur > 0.5) {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + dur * 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } else {
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + dur);
  }

  whistle() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this._tone(2350, 0.16, 'square', 0.12);
    setTimeout(() => {
      if (!this.ctx || this.muted) return;
      this._tone(1950, 0.3, 'square', 0.12);
    }, 160);
  }

  kick(power) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    const p = Math.max(0, Math.min(1, power));
    this._tone(130, 0.12, 'sine', 0.25 + 0.3 * p, 48);
    this._noise(0.08, 900, 0.2, 'lowpass');
  }

  passTick() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this._tone(760, 0.05, 'triangle', 0.12);
  }

  postClang() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this._tone(620, 0.2, 'square', 0.14);
    this._tone(932, 0.16, 'square', 0.08);
  }

  cheer() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this._noise(1.5, 1100, 0.5, 'bandpass');
  }

  horn() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this._tone(175, 0.85, 'sawtooth', 0.22, 150);
  }

  startMurmur() {
    if (this.murmurStarted) return;
    this.ensure();
    if (!this.ctx || this.muted) return;
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 2);
    const buf = this.ctx.createBuffer(1, len, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    const g = this.ctx.createGain();
    g.gain.value = 0.018;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
    this.murmurStarted = true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  }
}
