// Songs made in the game (Song Maker / Workshop): just notes, so they're tiny, original, and safe to share online.
// A song is 1-4 patterns of 16 steps: 4 drum lanes, a bass line, a lead melody and one chord per pattern.

export const TITLE_A = ["Neon", "Electric", "Midnight", "Thunder", "Cosmic", "Turbo", "Shadow", "Crystal", "Hyper", "Solar", "Frozen", "Blazing", "Galaxy", "Pixel", "Storm", "Lunar", "Atomic", "Velvet", "Iron", "Golden", "Ultra", "Wild", "Phantom", "Rapid", "Crimson", "Silent", "Final", "Rising", "Endless", "Retro", "Mega", "Starlight"];
export const TITLE_N = ["Rush", "Dream", "Fury", "Highway", "Pulse", "Overdrive", "Showdown", "Arena", "Comet", "Echo", "Drift", "Uprising", "Horizon", "Circuit", "Legend", "Clash", "Nightfall", "Sunrise", "Voltage", "Battle", "Engine", "Odyssey", "Storm", "Champion", "Run", "Groove", "Anthem", "Spiral", "Rumble", "Skyline", "Quest", "Boss Fight"];
export const PROD_A = ["DJ", "MC", "Lil", "Big", "Captain", "Doctor", "Agent", "Professor", "King", "Queen", "Sir", "Turbo", "Mighty", "Super", "Cosmic", "Sneaky"];
export const PROD_N = ["Fox", "Comet", "Pixel", "Tiger", "Rocket", "Waffle", "Panda", "Falcon", "Nova", "Glitch", "Shark", "Taco", "Bolt", "Cosmo", "Raccoon", "Dragon", "Moose", "Byte", "Penguin", "Rhino", "Noodle", "Otter", "Blaze", "Yeti"];
export const SCALES = [["Minor", [0, 2, 3, 5, 7, 8, 10]], ["Major", [0, 2, 4, 5, 7, 9, 11]], ["Minor pentatonic", [0, 3, 5, 7, 10]], ["Major pentatonic", [0, 2, 4, 7, 9]], ["Dark (harmonic minor)", [0, 2, 3, 5, 7, 8, 11]]];
export const KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const LEADS = ["Chiptune", "Saw synth", "Pluck", "Bell"];
export const BASSES = ["Saw bass", "Sub bass", "Wobble"];
export const PADS = ["No pad", "Soft pad", "Synth pad"];
export const DRUMS = ["Kick", "Snare", "Hi-hat", "Clap"];
export const CHORDS = ["—", "I", "II", "III", "IV", "V", "VI", "VII"];
export const STEPS = 16, ROWS = 15, REST = -1, TIE = -2;

export const songTitle = (s) => TITLE_A[s.t[0]] + " " + TITLE_N[s.t[1]];
export const songBy = (s) => PROD_A[s.p[0]] + " " + PROD_N[s.p[1]];

const ci = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
// clean up any song (from storage, another player or the Workshop) so it can only ever be notes in range
export function cleanSong(s) {
  if (!s || typeof s !== "object" || !Array.isArray(s.pats)) return null;
  const pair = (x, A, B) => (Array.isArray(x) ? [ci(x[0], 0, A.length - 1, 0), ci(x[1], 0, B.length - 1, 0)] : [0, 0]);
  const line = (x) => Array.from({ length: STEPS }, (_, i) => ci(Array.isArray(x) ? x[i] : REST, TIE, ROWS - 1, REST));
  const pats = s.pats.slice(0, 4).map((p) => ({
    d: Array.from({ length: 4 }, (_, i) => ci(p && Array.isArray(p.d) ? p.d[i] : 0, 0, 65535, 0)),
    b: line(p && p.b), l: line(p && p.l), c: ci(p && p.c, 0, 7, 0),
  }));
  if (!pats.length) return null;
  return { v: 1, t: pair(s.t, TITLE_A, TITLE_N), p: pair(s.p, PROD_A, PROD_N), bpm: ci(s.bpm, 70, 190, 120), key: ci(s.key, 0, 11, 0), sc: ci(s.sc, 0, SCALES.length - 1, 0), ld: ci(s.ld, 0, LEADS.length - 1, 0), bs: ci(s.bs, 0, BASSES.length - 1, 0), pd: ci(s.pd, 0, PADS.length - 1, 0), pats };
}
// the same song always gives the same id, so a song you already have isn't added twice
export function songId(s) { const j = JSON.stringify(cleanSong(s)); let h = 2166136261; for (let i = 0; i < j.length; i++) { h ^= j.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export function emptySong() { return cleanSong({ t: [0, 0], p: [0, 0], bpm: 128, pats: [{ d: [0x1111, 0x1010, 0x4444, 0], b: [], l: [], c: 1 }] }); }
export const hasStep = (bits, i) => (bits >> i) & 1;

// ---------- the original starter songs ----------
const D = (str) => { let v = 0; for (let i = 0; i < STEPS; i++) if (str[i] === "x") v |= 1 << i; return v; }; // "x...x..." → bits
const N = (str) => { const t = str.trim().split(/\s+/); return Array.from({ length: STEPS }, (_, i) => (t[i] === "-" ? TIE : t[i] === "." || t[i] === undefined ? REST : +t[i])); };
const pat = (k, s, h, c, b, l, ch) => ({ d: [D(k), D(s), D(h), D(c)], b: N(b), l: N(l), c: ch });
const oct = (r) => `${r} . ${r + 7} . ${r} . ${r + 7} . ${r} . ${r + 7} . ${r} . ${r + 7} ${r}`;
const FOUR = "x...x...x...x...", BACK = "....x.......x...", OFF = "..x...x...x...x.", SIX = "xxxxxxxxxxxxxxxx", EIGHT = "x.x.x.x.x.x.x.x.";
export const STARTERS = [
  { t: [0, 0], p: [0, 8], bpm: 150, key: 9, sc: 0, ld: 1, bs: 0, pd: 2, pats: [ // Neon Rush
    pat(FOUR, BACK, OFF, "", oct(0), "7 - 6 4 - . 2 4 - . 4 6 7 - . .", 1),
    pat(FOUR, BACK, OFF, "", oct(5), "9 - 7 5 - . 7 9 - . 11 - 9 - 7 .", 6),
    pat(FOUR, BACK, OFF, "", oct(2), "6 - 4 2 - . 4 6 - . 9 - 7 - 6 .", 3),
    pat(FOUR, "....x.......x.xx", OFF, "............x...", oct(6), "8 - 7 6 - . 4 6 - . 7 - 4 - . .", 7)] },
  { t: [2, 10], p: [3, 6], bpm: 92, key: 2, sc: 0, ld: 2, bs: 1, pd: 1, pats: [ // Midnight Drift
    pat("x.....x...x.....", BACK, EIGHT, "", "0 - - - . . 0 - 0 - - - . . 4 -", ". . 7 . 9 . 7 . 4 - - . 2 . 4 .", 1),
    pat("x.....x...x.....", BACK, EIGHT, "", "3 - - - . . 3 - 3 - - - . . 7 -", ". . 9 . 10 . 9 . 7 - - . 5 . 4 .", 4),
    pat("x.....x...x.....", BACK, EIGHT, "", "5 - - - . . 5 - 5 - - - . . 2 -", ". . 7 . 9 . 11 . 9 - - . 7 . 5 .", 6),
    pat("x.....x...x.x...", BACK, "x.x.x.x.x.x.xxxx", "", "4 - - - . . 4 - 4 - - - . . 6 -", "8 - 7 - 6 - 4 - 6 - - - . . . .", 5)] },
  { t: [18, 6], p: [7, 15], bpm: 128, key: 4, sc: 4, ld: 0, bs: 2, pd: 0, pats: [ // Iron Showdown
    pat(FOUR, "", SIX, BACK, "0 - 0 . 0 - 0 . 0 - 0 . 1 - 1 .", "7 . 7 8 7 . 6 . 7 . 4 . 3 . 4 .", 1),
    pat(FOUR, "", SIX, BACK, "0 - 0 . 0 - 0 . 0 - 0 . 1 - 1 .", "7 . 7 8 10 . 8 . 7 . 6 . 7 - - .", 1),
    pat(FOUR, "", SIX, BACK, "5 - 5 . 5 - 5 . 4 - 4 . 4 - 4 .", "12 . 11 . 10 . 8 . 11 . 10 . 8 . 7 .", 6),
    pat(FOUR, "..............xx", SIX, BACK, "6 - 6 . 6 - 6 . 6 - 6 . 6 - 6 .", "13 - 11 - 10 - 8 - 6 - 7 - - - . .", 7)] },
  { t: [19, 17], p: [12, 18], bpm: 118, key: 0, sc: 1, ld: 3, bs: 0, pd: 1, pats: [ // Golden Sunrise
    pat(FOUR, BACK, OFF, "", "0 . 0 7 . 0 . 0 0 . 0 7 . 0 . 7", "9 . 7 . 4 . 7 - 9 . 11 . 9 - . .", 1),
    pat(FOUR, BACK, OFF, "", "4 . 4 11 . 4 . 4 4 . 4 11 . 4 . 11", "8 . 6 . 4 . 6 - 8 . 9 . 8 - . .", 5),
    pat(FOUR, BACK, OFF, "", "5 . 5 12 . 5 . 5 5 . 5 12 . 5 . 12", "9 . 7 . 5 . 7 - 9 . 12 . 11 - . .", 6),
    pat(FOUR, BACK, OFF, "....x.......x...", "3 . 3 10 . 3 . 3 3 . 3 10 . 3 . 10", "10 . 9 . 7 . 5 . 7 - - - 4 - . .", 4)] },
  { t: [13, 23], p: [13, 2], bpm: 140, key: 7, sc: 3, ld: 0, bs: 1, pd: 0, pats: [ // Pixel Champion
    pat("x...x...x...x...", BACK, EIGHT, "", "0 . 5 . 0 . 5 . 0 . 5 . 0 . 5 .", "5 6 7 . 7 . 6 5 6 . 5 3 5 - . .", 1),
    pat("x...x...x...x...", BACK, EIGHT, "", "2 . 7 . 2 . 7 . 2 . 7 . 2 . 7 .", "7 8 9 . 9 . 8 7 8 . 7 5 7 - . .", 4),
    pat("x...x...x...x...", BACK, EIGHT, "", "3 . 8 . 3 . 8 . 3 . 8 . 3 . 8 .", "10 . 9 . 8 . 7 . 8 . 9 . 10 - - .", 5),
    pat("x...x...x.x.x.x.", "....x.......xxxx", EIGHT, "", "0 . 5 . 0 . 5 . 3 . 3 . 4 . 4 .", "10 9 8 7 6 5 4 3 5 - - - . . . .", 1)] },
].map((s) => Object.assign(cleanSong(s), { starter: true }));

// ---------- the synth ----------
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
export function degToMidi(song, deg, base) { const sc = SCALES[song.sc][1], L = sc.length; return base + song.key + sc[((deg % L) + L) % L] + 12 * Math.floor(deg / L); }

export class SongPlayer {
  constructor(ctx) {
    this.ctx = ctx; this.song = null; this.timer = 0; this.onStep = null;
    this.out = ctx.createGain(); this.out.gain.value = 0; this.out.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(this.out); this.bus = comp;
    this.delay = ctx.createDelay(1); this.fb = ctx.createGain(); this.fb.gain.value = 0.28; this.wet = ctx.createGain(); this.wet.gain.value = 0.22;
    this.delay.connect(this.fb).connect(this.delay); this.delay.connect(this.wet).connect(comp);
    const n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
  }
  setVolume(v) { const g = this.out.gain; g.cancelScheduledValues(this.ctx.currentTime); g.setTargetAtTime(Math.max(0, Math.min(1, v)), this.ctx.currentTime, 0.05); }
  get playing() { return !!this.timer; }
  play(song, from = 0) {
    this.stop(); const s = cleanSong(song); if (!s) return;
    this.song = s; this.step = from * STEPS; this.next = this.ctx.currentTime + 0.06;
    this.delay.delayTime.value = Math.min(0.9, (60 / s.bpm) * 0.75);
    this.timer = setInterval(() => this.sched(), 25); this.sched();
  }
  stop() { if (this.timer) clearInterval(this.timer); this.timer = 0; this.song = null; }
  sched() {
    const s = this.song, ctx = this.ctx; if (!s) return;
    const sd = 60 / s.bpm / 4, total = s.pats.length * STEPS;
    if (this.next < ctx.currentTime - 0.3) this.next = ctx.currentTime + 0.02; // tab was asleep: don't play a pile-up of notes
    while (this.next < ctx.currentTime + 0.12) {
      const pi = Math.floor(this.step / STEPS) % s.pats.length, i = this.step % STEPS, P = s.pats[pi], t = this.next;
      for (let k = 0; k < 4; k++) if (hasStep(P.d[k], i)) this.drum(k, t);
      const len = (line) => { let n = 1; while (i + n < STEPS && line[i + n] === TIE) n++; return n * sd; };
      if (P.b[i] >= 0) this.bass(degToMidi(s, P.b[i], 33), t, len(P.b) * 0.92);
      if (P.l[i] >= 0) this.lead(degToMidi(s, P.l[i], 60), t, len(P.l) * 0.9);
      if (i === 0 && P.c && s.pd) this.pad(P.c, t, sd * STEPS);
      if (this.onStep) { const st = this.step, d = Math.max(0, (t - ctx.currentTime) * 1000); setTimeout(() => this.onStep && this.onStep(Math.floor(st / STEPS) % s.pats.length, st % STEPS), d); }
      this.step = (this.step + 1) % total; this.next += sd;
    }
  }
  env(g, t, a, peak, dur, rel = 0.05) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0.0001, t + Math.max(a, dur), rel); }
  osc(type, f, t, dur, to) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + dur + 0.5); return o; }
  nz(t, dur, type, freq, q, to) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; s.connect(f).connect(to); s.start(t, Math.random() * 0.5); s.stop(t + dur); }
  drum(k, t) {
    const c = this.ctx, g = c.createGain(); g.connect(this.bus);
    if (k === 0) { const o = this.osc("sine", 150, t, 0.35, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); }
    else if (k === 1) { this.nz(t, 0.2, "bandpass", 1900, 0.8, g); const o = this.osc("triangle", 190, t, 0.1, g); o.frequency.exponentialRampToValueAtTime(120, t + 0.08); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.19); }
    else if (k === 2) { this.nz(t, 0.06, "highpass", 7500, 0.7, g); g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); }
    else { this.nz(t, 0.25, "bandpass", 1300, 1.4, g); g.gain.setValueAtTime(0.0001, t); [0, 0.012, 0.024].forEach((d) => { g.gain.setValueAtTime(0.5, t + d); g.gain.exponentialRampToValueAtTime(0.05, t + d + 0.01); }); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); }
  }
  bass(m, t, dur) {
    const c = this.ctx, s = this.song, g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.Q.value = s.bs === 2 ? 8 : 2; f.connect(g); g.connect(this.bus);
    this.env(g, t, 0.01, 0.5, dur, 0.04);
    if (s.bs === 1) { this.osc("square", mtof(m), t, dur, f); this.osc("sine", mtof(m - 12), t, dur, g); f.frequency.value = 700; }
    else { this.osc("sawtooth", mtof(m), t, dur, f); f.frequency.setValueAtTime(s.bs === 2 ? 300 : 1400, t); f.frequency.exponentialRampToValueAtTime(s.bs === 2 ? 300 : 380, t + Math.min(dur, 0.25)); }
    if (s.bs === 2) { const l = this.osc("sine", s.bpm / 60, t, dur, c.createGain()); const lg = c.createGain(); lg.gain.value = 900; l.disconnect(); l.connect(lg).connect(f.frequency); }
  }
  lead(m, t, dur) {
    const c = this.ctx, s = this.song, g = c.createGain(); g.connect(this.bus); g.connect(this.delay);
    if (s.ld === 0) { this.env(g, t, 0.005, 0.16, dur, 0.03); this.osc("square", mtof(m), t, dur, g); }
    else if (s.ld === 1) { this.env(g, t, 0.01, 0.13, dur, 0.06); const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 3200; f.connect(g); this.osc("sawtooth", mtof(m) * 1.004, t, dur, f); this.osc("sawtooth", mtof(m) * 0.996, t, dur, f); }
    else if (s.ld === 2) { g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.6, dur + 0.25)); this.osc("triangle", mtof(m), t, 0.7, g); }
    else { g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.1); this.osc("sine", mtof(m), t, 1.2, g); const g2 = c.createGain(); g2.gain.setValueAtTime(0.09, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.35); g2.connect(g); this.osc("sine", mtof(m) * 2.76, t, 0.4, g2); }
  }
  pad(deg, t, dur) {
    const c = this.ctx, s = this.song, g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = s.pd === 2 ? 1500 : 900; f.connect(g); g.connect(this.bus);
    const sc7 = s.sc === 2 ? 0 : s.sc === 3 ? 1 : s.sc, s2 = Object.assign({}, s, { sc: sc7 }); // pentatonic songs borrow chords from the full scale
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(s.pd === 2 ? 0.06 : 0.08, t + 0.25); g.gain.setTargetAtTime(0.0001, t + dur - 0.1, 0.12);
    for (const o of [0, 2, 4]) { const m = degToMidi(s2, deg - 1 + o, 48); if (s.pd === 2) { this.osc("sawtooth", mtof(m) * 1.005, t, dur, f); this.osc("sawtooth", mtof(m) * 0.995, t, dur, f); } else this.osc("triangle", mtof(m), t, dur, f); }
  }
}

// ---------- compact form for sending online and the Workshop (~300 characters for a full song) ----------
const LC = "~.0123456789abcde"; // TIE, REST, then degrees 0..14
export function packSong(song) {
  const s = cleanSong(song); if (!s) return null;
  const head = [1, s.t[0], s.t[1], s.p[0], s.p[1], s.bpm, s.key, s.sc, s.ld, s.bs, s.pd].join(",");
  return head + "|" + s.pats.map((p) => p.d.join(",") + "," + p.c + "," + p.b.map((v) => LC[v + 2]).join("") + "," + p.l.map((v) => LC[v + 2]).join("")).join("|");
}
export function unpackSong(str) {
  if (typeof str !== "string" || str.length > 2000) return null;
  const parts = str.split("|"), h = parts[0].split(",").map(Number); if (h[0] !== 1 || parts.length < 2) return null;
  const line = (t) => Array.from({ length: STEPS }, (_, i) => { const k = LC.indexOf((t || "")[i]); return k < 0 ? REST : k - 2; });
  const pats = parts.slice(1, 5).map((p) => { const a = p.split(","); return { d: a.slice(0, 4).map(Number), c: +a[4], b: line(a[5]), l: line(a[6]) }; });
  return cleanSong({ t: [h[1], h[2]], p: [h[3], h[4]], bpm: h[5], key: h[6], sc: h[7], ld: h[8], bs: h[9], pd: h[10], pats });
}
