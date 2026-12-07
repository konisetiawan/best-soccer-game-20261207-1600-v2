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
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      const context = new AudioCtor();
      const master = context.createGain();
      master.gain.value = 0.9;
      master.connect(context.destination);
      this.ctx = context;
      this.master = master;
    } catch (_) {
      this.ctx = null;
      this.master = null;
    }
  }

  unlock() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        const pending = this.ctx.resume();
        if (pending && pending.catch) pending.catch(() => {});
      } catch (_) {}
    }
  }

  #tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const oscillator = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      oscillator.frequency.linearRampToValueAtTime(slideTo, now + dur);
    }
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    oscillator.connect(envelope);
    envelope.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + dur + 0.01);
  }

  #noise(dur, filterFreq, gain, type, swell = false) {
    if (!this.ctx || !this.master) return;
    const size = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;

    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const envelope = this.ctx.createGain();
    const now = this.ctx.currentTime;
    source.buffer = buffer;
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, now);
    if (swell) {
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.linearRampToValueAtTime(gain, now + dur * 0.4);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    } else {
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), now + 0.01);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.master);
    source.start(now);
    source.stop(now + dur + 0.01);
  }

  whistle() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this.#tone(2350, 0.16, 'square', 0.12);
    setTimeout(() => this.#tone(1950, 0.3, 'square', 0.12), 160);
  }

  kick(power) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    const strength = Math.max(0, Math.min(1, power));
    this.#tone(130, 0.12, 'sine', 0.25 + 0.3 * strength, 48);
    this.#noise(0.08, 900, 0.2, 'lowpass');
  }

  passTick() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this.#tone(760, 0.05, 'triangle', 0.12);
  }

  postClang() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this.#tone(620, 0.2, 'square', 0.14);
    this.#tone(932, 0.16, 'square', 0.08);
  }

  cheer() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this.#noise(1.5, 1100, 0.5, 'bandpass', true);
  }

  horn() {
    this.ensure();
    if (!this.ctx || this.muted) return;
    this.#tone(175, 0.85, 'sawtooth', 0.22, 150);
  }

  startMurmur() {
    this.ensure();
    if (!this.ctx || this.muted || this.murmurStarted) return;
    const size = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const bed = this.ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    bed.gain.value = 0.018;
    source.connect(filter);
    filter.connect(bed);
    bed.connect(this.master);
    source.start();
    this.murmurStarted = true;
  }

  toggleMute() {
    this.ensure();
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  }
}
