// Neon Battlegrounds — synthesized sound effects (no audio files needed).
export class Sfx {
  constructor() { this.ctx = null; this.vol = 0.7; this.noiseBuf = null; this.last = {}; }
  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = this.ctx.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.ratio.value = 6;
      this.master = this.ctx.createGain(); this.master.gain.value = this.vol;
      this.out.connect(this.master).connect(this.ctx.destination);
      const n = this.ctx.sampleRate * 1.5, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
    } catch (e) { this.ctx = null; }
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }

  // pan/attenuate by distance from the listener
  _bus(pos, listener) {
    const g = this.ctx.createGain();
    let vol = 1;
    if (pos && listener) { const d = Math.hypot(pos.x - listener.x, pos.y - listener.y, pos.z - listener.z); vol = Math.max(0, 1 - d / 160); }
    g.gain.value = vol; g.connect(this.out); return vol > 0.02 ? g : null;
  }
  _noise(bus, t, dur, f0, f1, q, gain, type = "bandpass") {
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  _tone(bus, t, dur, f0, f1, gain, type = "sine") {
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }

  play(name, pos, listener) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (this.last[name] && now - this.last[name] < 0.03) return;
    this.last[name] = now;
    const bus = this._bus(pos, listener); if (!bus) return;
    const t = now, r = 0.92 + Math.random() * 0.16;
    switch (name) {
      case "swing": this._noise(bus, t, 0.14, 2400 * r, 700, 1.2, 0.25); break;
      case "hit": this._noise(bus, t, 0.12, 1800 * r, 300, 0.9, 0.7); this._tone(bus, t, 0.12, 180 * r, 60, 0.8); break;
      case "heavy": this._noise(bus, t, 0.35, 1400 * r, 90, 0.7, 1); this._tone(bus, t, 0.4, 120 * r, 35, 1.2); this._noise(bus, t + 0.02, 0.5, 400, 60, 0.5, 0.5, "lowpass"); break;
      case "block": this._tone(bus, t, 0.18, 1200 * r, 900, 0.25, "square"); this._tone(bus, t, 0.25, 1850 * r, 1500, 0.18, "triangle"); this._noise(bus, t, 0.06, 4000, 2000, 2, 0.3); break;
      case "guardbreak": this._tone(bus, t, 0.35, 700, 120, 0.5, "sawtooth"); this._noise(bus, t, 0.3, 3000, 400, 1, 0.6); break;
      case "dash": this._noise(bus, t, 0.22, 600 * r, 3200, 1.4, 0.35); break;
      case "jump": this._noise(bus, t, 0.12, 500, 1400, 1.2, 0.2); break;
      case "land": this._noise(bus, t, 0.15, 500, 80, 0.8, 0.35, "lowpass"); break;
      case "boom": this._noise(bus, t, 1.2, 900, 40, 0.6, 1.2, "lowpass"); this._tone(bus, t, 0.9, 80 * r, 25, 1.4); this._noise(bus, t, 0.25, 3000, 600, 0.8, 0.5); break;
      case "crater": this._noise(bus, t, 0.8, 600, 40, 0.6, 1.1, "lowpass"); this._tone(bus, t, 0.6, 70 * r, 28, 1.2); break;
      case "whoosh": this._noise(bus, t, 0.5, 300 * r, 2600, 1, 0.45); break;
      case "fly": this._noise(bus, t, 0.6, 2000, 400, 0.6, 0.3); break;
      case "clap": this._noise(bus, t, 0.08, 3000, 1500, 0.8, 1); this._noise(bus, t, 0.9, 1200, 60, 0.4, 0.9, "lowpass"); this._tone(bus, t, 0.6, 140, 30, 1); break;
      case "zap": for (let i = 0; i < 3; i++) this._tone(bus, t + i * 0.04, 0.08, 2600 - i * 500, 400, 0.18, "sawtooth"); break;
      case "teleport": this._tone(bus, t, 0.25, 300, 1800, 0.3, "sine"); this._noise(bus, t, 0.2, 5000, 800, 2, 0.3); break;
      case "vortex": this._tone(bus, t, 0.9, 90, 260, 0.4, "sawtooth"); this._noise(bus, t, 0.9, 200, 1600, 3, 0.35); break;
      case "roar": this._tone(bus, t, 0.9, 110 * r, 70, 0.6, "sawtooth"); this._tone(bus, t, 0.9, 165 * r, 100, 0.35, "square"); this._noise(bus, t, 0.9, 700, 200, 0.8, 0.6); break;
      case "awaken": this._tone(bus, t, 1.6, 60, 240, 0.7, "sawtooth"); this._tone(bus, t + 0.2, 1.4, 120, 480, 0.4, "sine"); this._noise(bus, t, 1.6, 200, 4000, 0.7, 0.5); break;
      case "ko": this._tone(bus, t, 0.8, 400, 50, 0.5, "triangle"); this._noise(bus, t, 0.6, 900, 80, 0.6, 0.5, "lowpass"); break;
      case "grab": this._noise(bus, t, 0.1, 900, 400, 1, 0.5); this._tone(bus, t, 0.1, 220, 160, 0.4); break;
      case "ui": this._tone(bus, t, 0.07, 880, 1320, 0.15, "triangle"); break;
      case "uiback": this._tone(bus, t, 0.07, 660, 440, 0.15, "triangle"); break;
      case "crumble": this._noise(bus, t, 0.6, 900 * r, 120, 0.7, 0.9, "lowpass"); for (let i = 0; i < 5; i++) this._noise(bus, t + 0.04 + Math.random() * 0.35, 0.07, 1500 + Math.random() * 1500, 500, 2, 0.35); this._tone(bus, t, 0.3, 90, 40, 0.6); break;
      case "glass": for (let i = 0; i < 7; i++) this._tone(bus, t + Math.random() * 0.25, 0.25, 2600 + Math.random() * 3000, 1800, 0.07, "triangle"); this._noise(bus, t, 0.25, 7000, 3000, 1.5, 0.4, "highpass"); break;
      case "revolver": this._noise(bus, t, 0.04, 7000, 3000, 0.7, 1.3, "highpass"); this._noise(bus, t, 0.09, 2600 * r, 900, 0.6, 1.1); this._noise(bus, t, 0.45, 1500 * r, 70, 0.6, 0.9, "lowpass"); this._tone(bus, t, 0.22, 150 * r, 40, 1); break; // a big revolver crack
      case "click": this._tone(bus, t, 0.025, 2800 * r, 2500, 0.28, "square"); this._noise(bus, t, 0.02, 6000, 4000, 2, 0.3); break;
      case "reload": for (let i = 0; i < 3; i++) { this._tone(bus, t + i * 0.13, 0.025, 2400 + i * 200, 2200, 0.25, "square"); this._noise(bus, t + i * 0.13, 0.02, 6000, 4000, 2, 0.25); } this._noise(bus, t + 0.45, 0.06, 3000, 1500, 1, 0.5); this._tone(bus, t + 0.45, 0.05, 900, 700, 0.3, "square"); break;
      case "ding": this._tone(bus, t, 0.55, 1760, 1760, 0.32); this._tone(bus, t, 0.45, 2640, 2640, 0.16); this._tone(bus, t, 0.3, 3520, 3520, 0.08, "triangle"); break; // headshot
      case "ping": this._tone(bus, t, 0.45, 3400 * r, 3200, 0.3); this._tone(bus, t, 0.3, 5100 * r, 4800, 0.14, "triangle"); break; // a bullet off a coin
      case "spin": this._noise(bus, t, 0.45, 900, 3600, 3, 0.25); break;
      case "sonic": this._noise(bus, t, 0.08, 2500, 900, 0.7, 0.9); this._noise(bus, t, 0.7, 700, 50, 0.5, 0.8, "lowpass"); this._tone(bus, t, 0.5, 110, 35, 0.8); break;
      case "counter": this._tone(bus, t, 0.3, 1600, 1600, 0.25, "triangle"); this._tone(bus, t, 0.3, 2400, 2400, 0.15, "sine"); break;
    }
  }
}
