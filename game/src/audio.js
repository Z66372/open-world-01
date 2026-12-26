// audio.js — every sound in the vale is synthesised: a plucked
// pentatonic wandering tune, beacon chimes, cart rumble, birdsong.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noteTimer = 0;
    this.step = 0;
    this.cartGain = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    // Cart rumble: filtered noise, gain follows speed.
    const len = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.94 + (Math.random() * 2 - 1) * 0.06; data[i] = last * 3; }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 240;
    this.cartGain = this.ctx.createGain(); this.cartGain.gain.value = 0;
    src.connect(filter).connect(this.cartGain).connect(this.master);
    src.start();
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  pluck(freq, vol = 0.11) {
    this.tone(freq, 1.15, 'triangle', vol);
    this.tone(freq * 2, 0.5, 'sine', vol * 0.32);
  }

  // A slow wandering melody over a soft drone; call every frame.
  update(dt, drivingSpeed) {
    if (!this.ctx) return;
    if (this.cartGain) {
      const target = Math.min(0.22, Math.abs(drivingSpeed) / 2200);
      this.cartGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }
    this.noteTimer -= dt;
    if (this.noteTimer > 0) return;
    const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 4, 6, 5, 4, 2];
    const idx = pattern[this.step % pattern.length];
    this.pluck(scale[idx], this.step % 4 === 0 ? 0.13 : 0.09);
    if (this.step % 8 === 0) this.tone(146.83, 3.4, 'sine', 0.05);
    if (this.step % 8 === 4) this.tone(220, 3.0, 'sine', 0.035);
    if (Math.random() < 0.16) { // a bird, somewhere in the pines
      const f = 2100 + Math.random() * 900;
      this.tone(f, 0.16, 'sine', 0.028, f * 1.35);
      this.tone(f * 1.12, 0.13, 'sine', 0.022, f * 0.9, 0.19);
    }
    this.step++;
    this.noteTimer = 0.62 + (this.step % 4 === 3 ? 0.34 : 0);
  }

  footstep() { this.tone(90 + Math.random() * 30, 0.07, 'sine', 0.025, 55); }
  talk() { this.tone(660, 0.12, 'triangle', 0.09); this.tone(880, 0.16, 'triangle', 0.08, null, 0.09); }
  petal() { this.tone(1174.66, 0.5, 'sine', 0.1); this.tone(1567.98, 0.65, 'sine', 0.08, null, 0.08); }
  board() { this.tone(196, 0.22, 'triangle', 0.14, 147); this.tone(392, 0.3, 'triangle', 0.08, null, 0.1); }
  beacon() {
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 1.6, 'sine', 0.13, null, i * 0.14));
    this.tone(293.66, 2.4, 'triangle', 0.1, null, 0.1);
  }
  fanfare() {
    [587.33, 739.99, 880, 1174.66, 880, 1174.66, 1479.98].forEach((f, i) =>
      this.tone(f, 1.1, 'triangle', 0.13, null, i * 0.17));
    this.tone(293.66, 3.2, 'sine', 0.09);
    this.tone(440, 3.2, 'sine', 0.06, null, 0.05);
  }
  ui() { this.tone(523.25, 0.14, 'triangle', 0.08); }
  bump() { this.tone(120, 0.14, 'sine', 0.12, 70); }
}
