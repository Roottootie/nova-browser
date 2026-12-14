// Neon Battlegrounds — weather + day/night, ult skins, the combo counter + finishers, and the Tournament.
import * as THREE from "three";
import { ULT } from "./combat.js";
import { DIFFICULTY, STYLES, randomAvatar } from "./config.js";
import { SHOP, TRACK_TITLES } from "./progress.js";
const styleName = (id) => (STYLES[id] && STYLES[id].name) || id;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]);
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _hsl = {};

// ================================================================ WEATHER + DAY/NIGHT
// Both run off the real clock, so everyone online sees the same sky and the same weather.
const DAY_LEN = 600; // a full day: 10 minutes
const WEATHER_SLOT = 150; // the weather can change every 2.5 minutes
const PAL = {
  night: { top: 0x05040f, mid: 0x1a1240, low: 0x2a1a55, hs: 0x9a8cff, hg: 0x2a2245, hi: 2.4, sun: 0xd0dcff, si: 3.4, fog: 0x2a1a55, stars: 1, rim: 1.3 },
  dusk: { top: 0x1c1850, mid: 0xb0507a, low: 0xff9a5a, hs: 0xffb4a0, hg: 0x3a2840, hi: 2.3, sun: 0xffa060, si: 3.1, fog: 0x9a5a78, stars: 0.3, rim: 1.1 },
  day: { top: 0x2a6fd8, mid: 0x6aaaf5, low: 0xb8dcff, hs: 0xd8ecff, hg: 0x5a5870, hi: 2.7, sun: 0xfff0d8, si: 4.0, fog: 0x9cc4ec, stars: 0, rim: 0.45 },
  cloud: { top: 0x15161c, mid: 0x2a2c36, low: 0x3c3e4a, hs: 0x8a90a8, hg: 0x2a2a34, hi: 1.9, sun: 0xa0a8c0, si: 1.5, fog: 0x34363f, stars: 0, rim: 0.3 },
};
const KEYS = ["top", "mid", "low", "hs", "hg", "sun", "fog"], NUMS = ["hi", "si", "stars", "rim"];
function mixPal(a, b, k, out) { for (const n of KEYS) out[n] = _c1.setHex(a[n]).lerp(_c2.setHex(b[n]), k).getHex(); for (const n of NUMS) out[n] = lerp(a[n], b[n], k); return out; }
const WEATHERS = { clear: { cloud: 0, rain: 0, snow: 0, fog: 0, name: "Clear skies" }, rain: { cloud: 0.6, rain: 0.7, snow: 0, fog: 0.15, name: "🌧 Rain rolls in" }, storm: { cloud: 0.95, rain: 1, snow: 0, fog: 0.25, bolts: true, name: "⛈ A storm is coming" }, snow: { cloud: 0.5, rain: 0, snow: 1, fog: 0.3, name: "❄ It's snowing" }, fog: { cloud: 0.4, rain: 0, snow: 0, fog: 0.75, name: "🌫 Fog rolls in" } };
function autoWeather(slot) { const r = (Math.sin(slot * 127.1 + 311.7) * 43758.5453) % 1, x = Math.abs(r); return x < 0.4 ? "clear" : x < 0.62 ? "rain" : x < 0.75 ? "snow" : x < 0.88 ? "storm" : "fog"; }
function glowTex(inner, outer) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(0.22, inner); gr.addColorStop(0.32, outer); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

class Atmos {
  constructor(g) {
    this.g = g; this.cur = Object.assign({}, PAL.night); this.wk = { cloud: 0, rain: 0, snow: 0, fog: 0 }; this.weather = null; this.boltT = 5;
    this.lightDir = V(-800, 1520, 960).normalize(); g.world.lightDir = this.lightDir;
    const mk = (inner, outer) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(inner, outer), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending })); s.renderOrder = -8; s.frustumCulled = false; g.scene.add(s); return s; };
    this.sun = mk("rgba(255,250,235,1)", "rgba(255,190,110,.35)"); this.moonDisc = mk("rgba(225,232,255,1)", "rgba(150,160,255,.18)");
    // rain: streaks around the camera
    const N = 2600; this.rainN = N; this.rainP = new Float32Array(N * 6); this.rainS = new Float32Array(N);
    for (let i = 0; i < N; i++) { this.rainS[i] = 70 + Math.random() * 30; this.seedDrop(i, Math.random() * 70); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.BufferAttribute(this.rainP, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c8ff, transparent: true, opacity: 0, depthWrite: false, fog: true })); this.rain.frustumCulled = false; this.rain.visible = false; g.scene.add(this.rain);
    // snow: soft flakes
    const M = 2200; this.snowN = M; this.snowP = new Float32Array(M * 3); this.snowPh = new Float32Array(M);
    for (let i = 0; i < M; i++) { this.snowP.set([(Math.random() - 0.5) * 120, Math.random() * 60, (Math.random() - 0.5) * 120], i * 3); this.snowPh[i] = Math.random() * 6.28; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(this.snowP, 3));
    this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.55, map: glowTex("rgba(255,255,255,1)", "rgba(255,255,255,.4)"), transparent: true, opacity: 0, depthWrite: false, color: 0xffffff }));
    this.snow.frustumCulled = false; this.snow.visible = false; g.scene.add(this.snow);
    this.anchor = V(); this.snowAnchor = V();
  }
  seedDrop(i, y) { const x = (Math.random() - 0.5) * 130, z = (Math.random() - 0.5) * 130; const p = this.rainP; p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x - 0.25; p[i * 6 + 4] = y - 1.8; p[i * 6 + 5] = z + 0.1; }
  phase() { const s = this.g.save.tod || "cycle"; if (s === "day") return 0.5; if (s === "sunset") return 0.735; if (s === "night") return 0; return ((Date.now() / 1000) % DAY_LEN) / DAY_LEN; }
  pickWeather() { const s = this.g.save.weather || "auto"; return s === "auto" ? autoWeather(Math.floor(Date.now() / 1000 / WEATHER_SLOT)) : WEATHERS[s] ? s : "clear"; }
  update(dt) {
    const g = this.g, w = g.world, cam = g.camera;
    // ---- time of day
    const ph = this.phase(), elev = -Math.cos(ph * Math.PI * 2), az = ph * Math.PI * 2 + 0.6;
    const dayW = smooth(-0.05, 0.35, elev), duskW = clamp(1 - Math.abs(elev - 0.03) / 0.3, 0, 1) * 0.85;
    const base = mixPal(PAL.night, PAL.day, dayW, {}); mixPal(base, PAL.dusk, duskW, base);
    // ---- weather (blends in over a few seconds)
    const want = this.pickWeather();
    if (want !== this.weather) { if (this.weather && g.state === "play") g.ui.toast(WEATHERS[want].name, "#cfe2ff", 2); this.weather = want; }
    const W = WEATHERS[this.weather], k = Math.min(1, dt * 0.35);
    for (const n of ["cloud", "rain", "snow", "fog"]) this.wk[n] += ((W[n] || 0) - this.wk[n]) * k;
    const P = mixPal(base, PAL.cloud, this.wk.cloud * (0.35 + 0.55 * dayW), this.cur);
    // ---- apply: sky, lights, fog colour, stars
    if (w.sky) { const u = w.sky.material.uniforms; u.top.value.setHex(P.top); u.mid.value.setHex(P.mid); u.low.value.setHex(P.low); }
    if (w.lights) { const [hemi, sun, rim] = w.lights; hemi.color.setHex(P.hs); hemi.groundColor.setHex(P.hg); hemi.intensity = P.hi; sun.color.setHex(P.sun); sun.intensity = P.si; if (rim) rim.intensity = P.rim; }
    w.fogBase = (w.fogBase || new THREE.Color()).setHex(P.fog);
    if (w.stars) { w.stars.material.transparent = true; w.stars.material.opacity = P.stars * (1 - this.wk.cloud * 0.9); w.stars.visible = w.stars.material.opacity > 0.02; }
    // the light comes from the sun by day and the moon by night (always from above, so shadows stay sensible)
    const sunDir = V(Math.cos(az) * Math.cos(elev * 1.3), Math.sin(elev * 1.3), Math.sin(az) * Math.cos(elev * 1.3)).normalize();
    const lit = elev > 0.02 ? sunDir.clone() : sunDir.clone().negate(); lit.y = Math.max(lit.y, 0.35); this.lightDir.copy(lit.normalize());
    const space = cam.position.y > 3000;
    this.sun.visible = elev > -0.12 && !space && this.wk.cloud < 0.85; this.sun.position.copy(cam.position).addScaledVector(sunDir, 4400); this.sun.scale.setScalar(lerp(900, 560, clamp(elev * 2, 0, 1)));
    this.sun.material.opacity = (1 - this.wk.cloud) * smooth(-0.12, 0.05, elev); this.sun.material.color.setHex(elev < 0.2 ? 0xffb070 : 0xffffff);
    this.moonDisc.visible = elev < 0.1 && !space; this.moonDisc.position.copy(cam.position).addScaledVector(sunDir.clone().negate().setY(Math.max(0.25, -sunDir.y)).normalize(), 4400); this.moonDisc.scale.setScalar(380);
    this.moonDisc.material.opacity = (1 - this.wk.cloud * 0.9) * smooth(0.1, -0.1, elev) * 0.9;
    // ---- rain + snow around the camera
    const ground = g.world.height(cam.position.x, cam.position.z), high = cam.position.y - ground > 400;
    const rk = this.wk.rain * (high ? 0 : 1), sk = this.wk.snow * (high ? 0 : 1);
    this.rain.visible = rk > 0.02; this.snow.visible = sk > 0.02;
    if (this.rain.visible) {
      this.rain.material.opacity = 0.45 * rk; const n = Math.floor(this.rainN * rk), p = this.rainP;
      this.rain.geometry.setDrawRange(0, n * 2); this.rain.position.set(cam.position.x, cam.position.y - 30, cam.position.z);
      for (let i = 0; i < n; i++) { const d = this.rainS[i] * dt; p[i * 6 + 1] -= d; p[i * 6 + 4] -= d; p[i * 6] -= d * 0.14; p[i * 6 + 3] -= d * 0.14; if (p[i * 6 + 1] < 0) this.seedDrop(i, 70); }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (this.snow.visible) {
      this.snow.material.opacity = 0.9 * sk; const n = Math.floor(this.snowN * sk), p = this.snowP, t = g.time;
      this.snow.geometry.setDrawRange(0, n); this.snow.position.set(cam.position.x, cam.position.y - 25, cam.position.z);
      for (let i = 0; i < n; i++) { p[i * 3 + 1] -= dt * (3 + (i % 5)); p[i * 3] += Math.sin(t + this.snowPh[i]) * dt * 1.2; if (p[i * 3 + 1] < 0) { p[i * 3 + 1] = 60; p[i * 3] = (Math.random() - 0.5) * 120; p[i * 3 + 2] = (Math.random() - 0.5) * 120; } }
      this.snow.geometry.attributes.position.needsUpdate = true;
    }
    // ---- lightning
    if (W.bolts && this.wk.rain > 0.6 && !high && g.state !== "loading") {
      this.boltT -= dt;
      if (this.boltT <= 0) {
        this.boltT = 4 + Math.random() * 7;
        const c = cam.position, a = Math.random() * 6.28, r = 60 + Math.random() * 260, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, y = g.world.height(x, z);
        g.fx.bolt(V(x + (Math.random() - 0.5) * 40, y + 320, z), V(x, y, z), { color: 0xe6eeff, width: 1.4, dur: 0.35, segs: 14, jag: 4 });
        g.fx.flash = Math.max(g.fx.flash, 0.35); g.fx.flashColor = "#e8f0ff";
        if (w.lights) w.lights[0].intensity += 4;
        setTimeout(() => g.sfx3("boom", V(x, y, z)), Math.min(2500, r * 6));
      }
    }
  }
  // fog distance (after the space module sets it for altitude)
  late() { const f = this.g.scene.fog; if (f && this.wk.fog > 0.01 && this.g.camera.position.y < 1500) { f.far = lerp(f.far, Math.min(f.far, 260), this.wk.fog); f.near = lerp(f.near, 20, this.wk.fog); } }
}

// ================================================================ ULT SKINS
export const SKINS = [
  { id: "none", name: "Style colors", req: "" },
  { id: "crimson", name: "Crimson", hue: 0.99, s: 0.9, req: "Use 10 ultimates", test: (s) => s.ults >= 10, sw: "#ff2a3a" },
  { id: "gold", name: "Gold", hue: 0.125, s: 0.95, l: 0.05, req: "Win 3 matches", test: (s) => s.wins >= 3, sw: "#ffc21a" },
  { id: "frost", name: "Frost", hue: 0.54, s: 0.6, l: 0.15, req: "Get 50 KOs", test: (s) => s.kos >= 50, sw: "#9fe8ff" },
  { id: "void", name: "Void", hue: 0.76, s: 0.85, l: -0.05, req: "Beat the Boss Raid", test: (s) => s.raids >= 1, sw: "#8a4bff" },
  { id: "mono", name: "Mono", mono: true, req: "Land a 30-hit combo", test: (s) => s.maxCombo >= 30, sw: "#e8e8e8" },
  { id: "rainbow", name: "Rainbow", rainbow: true, req: "Win a Tournament", test: (s) => s.cups >= 1, sw: "linear-gradient(90deg,#ff3b4e,#ffd23b,#4dff7a,#2fd8ff,#a07bff)" },
];
export const SKIN_IDS = SKINS.map((s) => s.id);
const skinById = (id) => SKINS.find((s) => s.id === id) || SKINS[0];
function mapHex(hex, sk) {
  _c1.setHex(hex).getHSL(_hsl);
  if (_hsl.s < 0.12 && _hsl.l > 0.8) return hex; // keep white highlights
  if (sk.mono) return _c1.setHSL(0, 0, Math.max(0.6, _hsl.l)).getHex();
  const h = sk.rainbow ? ((performance.now() / 1000) * 0.45 + Math.random() * 0.25) % 1 : sk.hue;
  return _c1.setHSL(h, Math.max(sk.s ?? 0.8, _hsl.s * 0.5), clamp(_hsl.l + (sk.l || 0), 0.2, 0.82)).getHex();
}
const skinColor = (sk) => (sk.mono ? 0xdddddd : _c1.setHSL(sk.rainbow ? (performance.now() / 1000) % 1 : sk.hue, sk.s ?? 0.8, 0.6).getHex());

// ================================================================ TITLES & BADGES
export const TITLES = [
  { id: "rookie", name: "Rookie", b: "🌱", req: "Everyone starts here" },
  { id: "brawler", name: "Brawler", b: "👊", req: "Get 10 KOs", test: (s) => s.kos >= 10 },
  { id: "slayer", name: "Slayer", b: "⚔️", req: "Get 100 KOs", test: (s) => s.kos >= 100 },
  { id: "winner", name: "Winner", b: "🥇", req: "Win 5 matches", test: (s) => s.wins >= 5 },
  { id: "warlord", name: "Warlord", b: "👑", req: "Win 25 matches", test: (s) => s.wins >= 25 },
  { id: "untouchable", name: "Untouchable", b: "🛡️", req: "Win a match without getting KO'd", test: (s) => s.flawless >= 1 },
  { id: "combo", name: "Combo Master", b: "🔥", req: "Land a 30-hit combo", test: (s) => s.maxCombo >= 30 },
  { id: "godlike", name: "Godlike", b: "⚡", req: "Land a 50-hit combo", test: (s) => s.maxCombo >= 50 },
  { id: "ultimate", name: "Ultimate", b: "💥", req: "Use 50 ultimates", test: (s) => s.ults >= 50 },
  { id: "raider", name: "Raid Slayer", b: "👹", req: "Beat the Boss Raid", test: (s) => s.raids >= 1 },
  { id: "survivor", name: "Survivor", b: "🌊", req: "Reach wave 10 in Survival", test: (s) => s.bestWave >= 10 },
  { id: "champion", name: "Champion", b: "🏆", req: "Win a Tournament", test: (s) => s.cups >= 1 },
  { id: "lightbringer", name: "Lightbringer", b: "💡", req: "Finish Story Mode", test: (s, g) => !!(g.save.story && (g.save.story.done || []).length >= 8) },
  { id: "photographer", name: "Photographer", b: "📷", req: "Take a photo in Photo mode", test: (s) => s.photos >= 1 },
  { id: "veteran", name: "Veteran", b: "🎖️", req: "Reach level 10", test: (s, g) => g.levels && g.levels.best >= 10 },
  { id: "elite", name: "Elite", b: "💠", req: "Reach level 25", test: (s, g) => g.levels && g.levels.best >= 25 },
  { id: "master", name: "Master", b: "🏅", req: "Reach level 50", test: (s, g) => g.levels && g.levels.best >= 50 },
  { id: "legendary", name: "Legendary", b: "🌟", req: "Reach level 100", test: (s, g) => g.levels && g.levels.best >= 100 },
  ...SHOP.map((it) => ({ id: it.id, name: it.name, b: it.b, req: `Buy in the Shop (${it.price} coins)`, test: (s, g) => !!(g.progress && g.progress.owns(it.id)) })),
  ...TRACK_TITLES.map((t) => ({ id: t.id, name: t.name, b: t.b, req: `Reward Track tier ${t.tier}`, test: (s, g) => !!(g.progress && g.progress.tier >= t.tier) })),
  { id: "grandmaster", name: "Grandmaster", b: "🎓", req: "Reach max mastery with a style", test: (s, g) => !!(g.progress && g.progress.maxMastery >= 10) },
  { id: "emperor", name: "Void Emperor", b: "🌌", req: "Secret", test: (s, g) => !!(g.save.asc && g.save.asc.shadow && g.save.asc.shadow.done3), secret: true },
  { id: "stormbringer", name: "Stormbringer", b: "⛈️", req: "Secret", test: (s, g) => (g.save.secrets || []).includes("stormfire"), secret: true },
  { id: "umbral", name: "Umbral", b: "🌑", req: "Secret", test: (s, g) => (g.save.secrets || []).includes("umbra"), secret: true },
  { id: "sovereign", name: "Sovereign", b: "🌘", req: "Secret", test: (s, g) => !!(g.save.asc && g.save.asc.umbra && g.save.asc.umbra.done3), secret: true },
  { id: "maestro", name: "Maestro", b: "🎵", req: "Secret", test: (s, g) => (g.save.secrets || []).includes("music"), secret: true },
];
export const TITLE_IDS = TITLES.map((t) => t.id);
export const titleById = (id) => TITLES.find((t) => t.id === id) || null;

// ================================================================ FINISHERS
const FINISH = { powerhouse: "CRUSHED", brawler: "KNOCKOUT!", berserker: "RAMPAGE", shadow: "ERASED", speedster: "TOO SLOW", astral: "STARFALL", tectonic: "EARTHSHAKER", frostbite: "SHATTERED", deadeye: "SNIPED", ordinary: "ONE PUNCH.", weaver: "WEBBED UP", gravity: "CRUSHED BY GRAVITY", tide: "WASHED OUT", blade: "CUT CLEAN", mech: "SYSTEMS DOWN", verdant: "OVERGROWN", chrono: "OUT OF TIME", magma: "MELTED", prism: "REFRACTED", thief: "ROBBED", beast: "HUNTED DOWN", sound: "DROPPED", glacier: "FROZEN OUT", ink: "INKED", comet: "STARSTRUCK", sand: "BURIED", plasma: "SLICED" };

// ================================================================ the whole thing
export class Fun {
  constructor(g) {
    this.g = g; this.atmos = new Atmos(g); this.finCd = 0; this.lastCombo = 0;
    g.save.stats = Object.assign({ ults: 0, wins: 0, kos: 0, raids: 0, cups: 0, maxCombo: 0, bestWave: 0, photos: 0, flawless: 0 }, g.save.stats || {});
    this.wrapUlts(); this.wrapFx(); this.buildComboHud();
  }
  // ---- per frame
  update(dt) {
    const g = this.g; this.atmos.update(dt);
    this.finCd = Math.max(0, this.finCd - dt);
    for (const f of g.fighters) if (f.ultSkinT > 0) f.ultSkinT -= dt;
    this.comboHud(dt);
  }
  late() { this.atmos.late(); }

  // ---- stats + unlocks
  stat(k, v, max) {
    const s = this.g.save.stats, before = SKINS.filter((x) => x.test && x.test(s)).map((x) => x.id), tBefore = TITLES.filter((t) => this.hasTitle(t.id)).map((t) => t.id);
    if (max) s[k] = Math.max(s[k] || 0, v); else s[k] = (s[k] || 0) + v;
    const now = SKINS.filter((x) => x.test && x.test(s));
    for (const x of now) if (!before.includes(x.id)) setTimeout(() => this.g.ui.toast(`Ult skin unlocked: ${x.name}! (Fighting Styles page)`, "#ffd23b", 3), 600);
    for (const t of TITLES) if (!tBefore.includes(t.id) && this.hasTitle(t.id)) setTimeout(() => this.g.ui.toast(`New title: ${t.b} ${t.name}!`, "#ffd23b", 3), 1400);
    this.g.persist();
  }
  unlocked(id) { const sk = skinById(id); return !sk.test || sk.test(this.g.save.stats); }
  titleOf(id) { return id ? titleById(id) : null; }
  hasTitle(id) { const t = titleById(id); return !!t && (!t.test || t.test(this.g.save.stats, this.g)); }
  renderTitles(el) {
    if (!el) return; const g = this.g, cur = (g.save.avatar && g.save.avatar.title) || "rookie", got = TITLES.filter((t) => this.hasTitle(t.id));
    el.innerHTML = `<div class="lbl" style="margin:12px 0 6px">Title <small style="opacity:.7;font-weight:500">— shows under your name (other players see it) · badges ${got.length}/${TITLES.length}</small></div>
      <div style="font-size:22px;letter-spacing:4px;margin-bottom:8px">${TITLES.map((t) => `<span title="${esc(t.name)}: ${esc(t.req)}" style="${this.hasTitle(t.id) ? "" : "filter:grayscale(1);opacity:.25"}">${t.b}</span>`).join("")}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">${TITLES.filter((t) => !t.secret || this.hasTitle(t.id)).map((t) => { const ok = this.hasTitle(t.id); return `<button class="btn" data-title="${t.id}" ${ok ? "" : "disabled"} style="padding:8px 12px;${cur === t.id ? "outline:2px solid #ffd23b;" : ""}${ok ? "" : "opacity:.5;cursor:default"}">${t.b} ${esc(t.name)}${ok ? "" : `<br><small style="opacity:.8">🔒 ${esc(t.req)}</small>`}</button>`; }).join("")}</div>`;
    el.querySelectorAll("[data-title]").forEach((b) => b.addEventListener("click", () => { if (!this.hasTitle(b.dataset.title)) return; g.save.avatar.title = b.dataset.title; g.persist(); g.sfx.play("ui"); this.renderTitles(el); }));
  }

  // ---- ult skins: every ultimate marks its user for a few seconds; effects near them take the skin's colours
  wrapUlts() {
    for (const k of Object.keys(ULT)) {
      const orig = ULT[k]; if (orig._wrapped) continue;
      const w = (f) => { f.ultSkinT = 9; if (f.isPlayer && !f.remote) this.stat("ults", 1); return orig(f); };
      w._wrapped = true; ULT[k] = w;
    }
  }
  skinNear(pos) {
    if (!pos) return null;
    for (const f of this.g.fighters) {
      if (!(f.ultSkinT > 0)) continue; const id = f.av && f.av.desc && f.av.desc.ultSkin; if (!id || id === "none") continue;
      if (f.pos.distanceToSquared(pos) < 110 * 110) return skinById(id);
    }
    return null;
  }
  wrapFx() {
    const fx = this.g.fx, self = this;
    const recolor = (o, sk, tintAlways) => {
      if (!o) return o; const r = Object.assign({}, o);
      for (const k of ["color", "color2", "tint"]) if (typeof r[k] === "number") r[k] = mapHex(r[k], sk); else if (r[k] && r[k].isColor) r[k] = mapHex(r[k].getHex(), sk);
      if (tintAlways && r.tint == null) r.tint = skinColor(sk);
      return r;
    };
    const ob = fx.burst.bind(fx), of = fx.flip.bind(fx), orr = fx.ring.bind(fx), obo = fx.bolt.bind(fx), oc = fx.crater.bind(fx), oa = fx.aura.bind(fx);
    fx.burst = (o) => { const sk = self.skinNear(o && o.pos); return ob(sk ? recolor(o, sk) : o); };
    fx.flip = (key, pos, o = {}) => { const sk = self.skinNear(pos); return of(key, pos, sk ? recolor(o, sk, true) : o); };
    fx.ring = (pos, o = {}) => { const sk = self.skinNear(pos); return orr(pos, sk ? recolor(o, sk) : o); };
    fx.bolt = (a, b, o = {}) => { const sk = self.skinNear(a); return obo(a, b, sk ? recolor(o, sk) : o); };
    fx.crater = (pos, size, o = {}) => { const sk = self.skinNear(pos); return oc(pos, size, sk ? recolor(o, sk) : o); };
    const auraC = new THREE.Color();
    fx.aura = (f, color, power, dt) => {
      const sk = f && f.ultSkinT > 0 ? self.skinNear(f.pos) : null; if (!sk) return oa(f, color, power, dt);
      const hex = mapHex(typeof color === "number" ? color : color && color.isColor ? color.getHex() : 0xffffff, sk);
      return oa(f, typeof color === "number" ? hex : auraC.setHex(hex), power, dt);
    };
  }
  renderSkins(el) {
    if (!el) return; const g = this.g, cur = (g.save.avatar && g.save.avatar.ultSkin) || "none", s = g.save.stats;
    el.innerHTML = `<div class="lbl" style="margin:0 0 6px">Ult skin <small style="opacity:.7;font-weight:500">— recolors your ultimates (other players see it too)</small></div><div style="display:flex;flex-wrap:wrap;gap:8px">${SKINS.map((k) => {
      const ok = this.unlocked(k.id), on = cur === k.id;
      return `<button class="btn" data-skin="${k.id}" ${ok ? "" : "disabled"} style="display:flex;align-items:center;gap:8px;padding:8px 12px;${on ? "outline:2px solid #ffd23b;" : ""}${ok ? "" : "opacity:.55;cursor:default"}"><i style="width:16px;height:16px;border-radius:50%;background:${k.sw || "conic-gradient(#ff3b4e,#2fd8ff,#ffd23b,#ff3b4e)"};display:inline-block"></i><span style="text-align:left">${esc(k.name)}${ok ? "" : `<br><small style="opacity:.8">🔒 ${esc(k.req)}</small>`}</span></button>`;
    }).join("")}</div><div style="margin-top:6px;font-size:12px;opacity:.7">Ultimates ${s.ults} · Wins ${s.wins} · KOs ${s.kos} · Raids beaten ${s.raids} · Best combo ${s.maxCombo} · Tournaments won ${s.cups}</div>`;
    el.querySelectorAll("[data-skin]").forEach((b) => b.addEventListener("click", () => { if (!this.unlocked(b.dataset.skin)) return; g.save.avatar.ultSkin = b.dataset.skin; g.persist(); g.sfx.play("ui"); this.renderSkins(el); }));
  }

  // ---- combo counter
  buildComboHud() {
    const css = document.createElement("style");
    css.textContent = `#hud .combo{display:none!important}
#cbx{position:fixed;right:max(22px,4vw);top:36vh;text-align:right;pointer-events:none;z-index:14;font-family:system-ui;transform-origin:right center}
#cbx .n{font:italic 900 64px/0.9 system-ui;letter-spacing:-.02em;color:#fff;text-shadow:0 0 18px var(--c),0 4px 0 rgba(0,0,0,.55)}
#cbx .h{font:900 14px system-ui;letter-spacing:.35em;color:var(--c);text-shadow:0 2px 0 #000}
#cbx .r{font:italic 900 22px system-ui;letter-spacing:.08em;color:var(--c);text-shadow:0 0 12px var(--c),0 2px 0 #000;min-height:26px}
#cbx .d{font:700 12px system-ui;color:#dfe3f5;opacity:.85;margin-top:2px;text-shadow:0 1px 0 #000}
#cbx .t{height:4px;width:140px;margin:6px 0 0 auto;border-radius:3px;background:rgba(0,0,0,.45);overflow:hidden}#cbx .t i{display:block;height:100%;background:var(--c)}
#cbx.pop{animation:cbpop .18s ease-out}@keyframes cbpop{0%{transform:scale(1.3)}100%{transform:scale(1)}}`;
    document.head.appendChild(css);
    const el = document.createElement("div"); el.id = "cbx"; el.hidden = true; el.innerHTML = `<div class="n"></div><div class="h">HITS</div><div class="r"></div><div class="d"></div><div class="t"><i></i></div>`; document.body.appendChild(el); this.cbx = el;
  }
  comboHud() {
    const g = this.g, P = g.player, el = this.cbx;
    const n = P && g.state === "play" ? P.combo : 0;
    if (n >= 2 && !(g.extras && g.extras.cut)) {
      const tier = n >= 50 ? ["GODLIKE", "#ff3bd0"] : n >= 35 ? ["INSANE", "#ff3b4e"] : n >= 20 ? ["AWESOME", "#ffb020"] : n >= 10 ? ["GREAT", "#7bff9a"] : n >= 5 ? ["NICE", "#2fd8ff"] : ["", "#9fd8ff"];
      el.hidden = false; el.style.setProperty("--c", tier[1]);
      if (n !== this.lastCombo) { el.querySelector(".n").textContent = n; el.querySelector(".r").textContent = tier[0]; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
      el.querySelector(".d").textContent = `${Math.round(P.comboDmg || 0)} damage`;
      el.querySelector(".t i").style.width = (clamp(P.comboT / 1.6, 0, 1) * 100).toFixed(0) + "%";
      if (n > (P.matchCombo || 0)) P.matchCombo = n; // for challenges
      if (n > (g.save.stats.maxCombo || 0) && n >= 5) this.stat("maxCombo", n, true);
    } else el.hidden = true;
    this.lastCombo = n;
  }

  // ---- finishers: your KOs get a cinematic finishing blow
  onKO(f, killer) {
    const g = this.g; if (g.state !== "play") return;
    if (killer && killer.isPlayer && !killer.remote) this.stat("kos", 1);
    if (!killer || !killer.isPlayer || killer.remote || f === killer) return;
    const last = g.mode.goal && (g.mode.teams ? g.modes.teamScore(killer.team) : killer.kills) >= g.mode.goal;
    if (this.finCd > 0 && !last) return;
    this.finCd = 5;
    const c = killer.S.color, hex = new THREE.Color(c).getHex(), p = f.chestV(V());
    g.fx.impactFrame(); g.fx.shake = Math.max(g.fx.shake, 1.4); g.sfx3("boom", p);
    for (let k = 0; k < 4; k++) setTimeout(() => g.fx.ring(p, { color: k % 2 ? 0xffffff : hex, r1: 8 + k * 6, dur: 0.5, normal: V(0, 1, 0) }), k * 70);
    g.fx.flip("explosion2", p, { size: 16, tint: hex }); g.fx.burst({ pos: p, n: 40, cell: "star", color: 0xffffff, color2: hex, radius: 1.5, speed: [10, 30], size: [2, 0.3], life: [0.4, 0.9], bright: 2.6 });
    if (!f.remote) { const a = new THREE.Vector3().subVectors(f.pos, killer.pos).setY(0).normalize(); f.vel.set(a.x * 45, 55, a.z * 45); }
    const title = last ? "GAME!" : FINISH[killer.style] || "K.O.!";
    if (g.extras) g.extras.play({ f, dur: last ? 2.4 : 1.25, slow: last ? 0.15 : 0.22, keepOnKo: true, title, sub: `${killer.name} → ${f.name}`, color: c, cam: g.extras.orbit(f, 0.6, -0.6, 13, 9, 3, 1.5), fov: 50 });
  }
  onEnd(winner) {
    const g = this.g, m = g.mode;
    if (m.raid && winner && !winner.boss) this.stat("raids", 1);
    else if (!m.raid && !m.tourney && !m.survival && winner && (winner.isPlayer || (m.teams && g.player && winner.team === g.player.team))) { this.stat("wins", 1); if (g.player && g.player.deaths === 0 && !m.training) this.stat("flawless", 1); }
  }

  // ================================================================ TOURNAMENT
  newTourney() {
    const g = this.g, names = ["Rex", "Nova", "Vex", "Kai", "Lumi", "Mika", "Zed", "Juno", "Pax", "Ryu", "Skye", "Bolt", "Ember", "Onyx"].sort(() => Math.random() - 0.5);
    const pool = g.pickStyles(), ent = [{ name: g.playerName(), style: g.save.style, isPlayer: true, power: 0 }];
    for (let i = 0; i < 7; i++) { const asc = Math.random() < 0.3 ? 2 : Math.random() < 0.5 ? 1 : 0; ent.push({ name: names[i], style: pool[(Math.random() * pool.length) | 0], asc, avatar: randomAvatar((Math.random() * 1e9) | 0), power: 1 + asc * 0.45 + Math.random() * 0.8 }); }
    const order = [0, ...[1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5)].map((i) => ent[i]);
    this.t = { rounds: [order, [], [], []], round: 0, out: -1, done: false };
  }
  tourneyOpponent() { const t = this.t, r = t.rounds[t.round], i = r.findIndex((e) => e.isPlayer); return r[i ^ 1]; }
  openTourney() {
    if (!this.t || this.t.done && this._seen) this.newTourney();
    if (this.t.done) this._seen = true;
    this.renderTourney();
  }
  renderTourney() {
    const g = this.g, t = this.t, el = document.querySelector("#tourney .bracket"), info = document.querySelector("#tourney .tinfo"), btn = document.querySelector("#tourney [data-tgo]");
    const RN = ["Quarterfinals", "Semifinals", "Final", "Champion"];
    const slot = (e, i, r) => {
      if (!e) return `<div class="ts empty">—</div>`;
      const st = styleName(e.style), next = t.rounds[r + 1] || [], won = next.includes(e), lost = r < 3 && next.length > Math.floor(i / 2) && next[Math.floor(i / 2)] && !won;
      return `<div class="ts${e.isPlayer ? " me" : ""}${won ? " won" : ""}${lost ? " lost" : ""}"><b>${esc(e.name)}</b><small>${esc(st)}${e.asc ? " ✦".repeat(e.asc) : ""}</small></div>`;
    };
    el.innerHTML = t.rounds.map((r, ri) => `<div class="tcol"><div class="th">${RN[ri]}</div>${ri < 3 ? [...Array(8 >> ri)].map((_, i) => (i % 2 === 0 ? `<div class="tm">` : "") + slot(r[i], i, ri) + (i % 2 === 1 ? `</div>` : "")).join("") : `<div class="tm"><div class="ts champ${r[0] && r[0].isPlayer ? " me" : ""}">${r[0] ? `🏆 <b>${esc(r[0].name)}</b>` : "🏆 ?"}</div></div>`}</div>`).join("");
    if (t.done) {
      const champ = t.rounds[3][0];
      info.innerHTML = champ.isPlayer ? `<div class="big">🏆 YOU WON THE TOURNAMENT! 🏆</div>The Rainbow ult skin is yours.` : `You were knocked out in the ${RN[t.out]}. ${esc(champ.name)} won it all.`;
      btn.textContent = "New tournament"; btn.dataset.tgo = "new";
    } else {
      const o = this.tourneyOpponent(), diff = ["normal", "hard", "hard"][t.round];
      info.innerHTML = `<b>${RN[t.round]}:</b> you vs <b>${esc(o.name)}</b> (${esc(styleName(o.style))}${o.asc ? " · Ascension " + "I".repeat(o.asc) : ""}) · first to 2 KOs · ${diff === "hard" ? (t.round === 2 ? "champion-level bot" : "hard bot") : "normal bot"}<br><small>Fighting as ${esc(styleName(g.save.style))} — change your style on the Fighting Styles page.</small>`;
      btn.textContent = `▶ Fight the ${RN[t.round].replace(/s$/, "")}`; btn.dataset.tgo = "fight";
    }
  }
  tourneyMode() { const RN = ["Quarterfinal", "Semifinal", "Final"]; return { name: "Tournament · " + RN[this.t.round], respawn: true, goal: 2, tourney: true }; }
  setupTourneyMatch() {
    const g = this.g, t = this.t, o = this.tourneyOpponent();
    const diff = t.round === 2 ? { react: 0.1, block: 0.68, aggro: 0.95, moves: 0.95, dmg: 1.05, dash: 0.5 } : DIFFICULTY[["normal", "hard"][t.round]];
    const f = g.addFighter({ name: o.name, style: o.style, asc: Math.max(o.asc || 0, t.round === 2 ? 2 : 0), avatar: o.avatar, bot: diff }, 1, 2);
    f.pos.copy(g.world.flatSpot(g.player.pos.x + 22, g.player.pos.z, 6)); f.faceTo(g.player.pos); g.player.faceTo(f.pos);
    setTimeout(() => g.state === "play" && g.ui.toast(`${this.tourneyMode().name.split("· ")[1].toUpperCase()}: ${o.name}`, "#ffd23b", 2), 400);
  }
  // after your match: advance the whole bracket
  tourneyEnd(winner) {
    const t = this.t, r = t.round, cur = t.rounds[r], next = [];
    for (let i = 0; i < cur.length; i += 2) {
      const a = cur[i], b = cur[i + 1];
      if (a.isPlayer || b.isPlayer) next.push(winner && winner.isPlayer ? (a.isPlayer ? a : b) : (a.isPlayer ? b : a));
      else next.push(Math.random() * (a.power + b.power) < a.power ? a : b);
    }
    t.rounds[r + 1] = next; t.round++;
    if (!(winner && winner.isPlayer)) { t.out = r; while (t.round < 3) { const c = t.rounds[t.round], n = []; for (let i = 0; i < c.length; i += 2) n.push(Math.random() * (c[i].power + c[i + 1].power) < c[i].power ? c[i] : c[i + 1]); t.rounds[t.round + 1] = n; t.round++; } t.done = true; }
    else if (t.round === 3) { t.done = true; this.stat("cups", 1); }
    const RN = ["Semifinal", "Final"], e = document.querySelector("#end");
    e.querySelector(".t").textContent = t.done ? (t.rounds[3][0].isPlayer ? "🏆 TOURNAMENT CHAMPION! 🏆" : "Knocked out of the tournament") : `You win! On to the ${RN[t.round - 1]}`;
    const again = e.querySelector('[data-a="again"]'); if (again) again.textContent = "Bracket";
  }
}
