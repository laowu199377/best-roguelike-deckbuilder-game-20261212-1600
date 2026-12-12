"use strict";
/* EMBERDEEP sound: every effect is synthesized with WebAudio oscillators
   and filtered noise. No audio files, nothing fetched. The context is
   created on the first user gesture, as browsers require. */

const Sound = {
  ctx: null,
  enabled: true,

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },

  tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  noise(dur, freq = 900, gain = 0.14, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  },

  click() { this.tone(660, 0.07, "triangle", 0.08); },
  warn() { this.tone(185, 0.16, "square", 0.07); this.tone(147, 0.2, "square", 0.07, null, 0.1); },
  draw() { this.noise(0.12, 1800, 0.06); },
  card() { this.noise(0.16, 1200, 0.1); this.tone(420, 0.12, "triangle", 0.07, 640); },
  hit(big = false) {
    this.noise(0.18, 420, big ? 0.26 : 0.18);
    this.tone(big ? 110 : 150, 0.22, "sine", 0.24, 55);
  },
  block() { this.tone(880, 0.16, "square", 0.05, 620); this.noise(0.08, 2600, 0.05); },
  hurt() { this.tone(220, 0.25, "sawtooth", 0.12, 110); },
  poison() { this.tone(520, 0.3, "sine", 0.1, 240); this.noise(0.25, 700, 0.06); },
  heal() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.28, "sine", 0.1, null, i * 0.09)); },
  coin() { this.tone(1320, 0.1, "square", 0.06); this.tone(1760, 0.18, "square", 0.06, null, 0.07); },
  power() { this.tone(196, 0.5, "triangle", 0.16, 392); this.tone(392, 0.5, "sine", 0.1, 587, 0.08); },
  death() { this.tone(330, 0.6, "sawtooth", 0.12, 60); this.noise(0.5, 300, 0.12); },
  victory() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.5, "triangle", 0.14, null, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.55, "triangle", 0.13, null, i * 0.2)); },
  turn() { this.tone(494, 0.14, "triangle", 0.09); this.tone(740, 0.16, "triangle", 0.09, null, 0.09); },
};
