// Neon Battlegrounds — cutscenes, beam clashes, trails, and Free Roam's cars + guns (from Neon Arena).
import * as THREE from "three";
import { ARENA } from "./world.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V(), _c = V();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const UP = V(0, 1, 0);

// ---------------------------------------------------------------- guns (names + stats from Neon Arena)
export const GUNS = [
  { id: "viper",   name: "Viper",   kind: "pistol",  col: 0x00f3ff, dmg: 9,   rpm: 300, mag: 12, auto: false, spread: 0.004, range: 160 },
  { id: "flux",    name: "Flux",    kind: "ar",      col: 0xff5ab8, dmg: 5.5, rpm: 760, mag: 34, auto: true,  spread: 0.012, range: 170 },
  { id: "blink",   name: "Blink",   kind: "smg",     col: 0x4dd2ff, dmg: 3.6, rpm: 980, mag: 30, auto: true,  spread: 0.03,  range: 100 },
  { id: "scatter", name: "Scatter", kind: "shotgun", col: 0xffb800, dmg: 2.8, rpm: 72,  mag: 6,  auto: false, spread: 0.075, range: 50, pellets: 9 },
  { id: "railgun", name: "Railgun", kind: "sniper",  col: 0xff2bd6, dmg: 42,  rpm: 48,  mag: 4,  auto: false, spread: 0,     range: 450, pierce: true },
  { id: "reaper",  name: "Reaper",  kind: "lmg",     col: 0xa07bff, dmg: 6,   rpm: 560, mag: 64, auto: true,  spread: 0.02,  range: 170 },
  { id: "comet",   name: "Comet",   kind: "rocket",  col: 0xff6a3b, dmg: 28,  rpm: 50,  mag: 3,  auto: false, spread: 0,     range: 300, rocket: true },
];
const GUN_DIMS = { pistol: [0.55, 0.9, 0], ar: [0.5, 1.5, 0.7], smg: [0.5, 1.1, 0.5], shotgun: [0.6, 1.7, 0.8], sniper: [0.5, 2.3, 0.8], lmg: [0.7, 1.8, 0.8], rocket: [0.9, 2.2, 0.3] };
function gunMesh(gd) {
  const g = new THREE.Group(), [bw, bl, st] = GUN_DIMS[gd.kind];
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1f2a, roughness: 0.45, metalness: 0.6 });
  const acc = new THREE.MeshStandardMaterial({ color: gd.col, emissive: gd.col, emissiveIntensity: 1.2, roughness: 0.4 });
  const add = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  // built along -y (the arm's length) with the top of the gun facing +z
  if (gd.kind === "rocket") { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, bl, 12), dark); t.position.set(0, -0.6, 0.35); g.add(t); add(0.7, 0.12, 0.7, 0, -0.6 - bl / 2, 0.35, acc); add(0.2, 0.5, 0.35, 0, -0.1, 0.05, dark); }
  else {
    add(bw * 0.7, 0.9, 0.45, 0, -0.35, 0.3, dark);                       // receiver
    add(0.16, bl, 0.16, 0, -0.35 - bl / 2, 0.42, dark);                   // barrel
    add(bw * 0.72, 0.5, 0.06, 0, -0.45, 0.55, acc);                       // glowing top strip
    add(0.24, 0.35, 0.5, 0, 0.05, 0.05, dark);                            // grip
    if (st) add(0.3, st, 0.4, 0, 0.1 + st / 2, 0.35, dark);              // stock
    if (gd.kind !== "pistol") add(0.22, 0.45, 0.3, 0, -0.55, 0.02, acc); // magazine
    if (gd.kind === "sniper") { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 10), dark); sc.position.set(0, -0.5, 0.72); g.add(sc); }
  }
  g.userData.muzzle = V(0, -0.35 - bl - 0.1, gd.kind === "rocket" ? 0.35 : 0.42);
  return g;
}

// ---------------------------------------------------------------- vehicles (look + handling from Neon Arena)
const CARS = {
  racer: { name: "Neon Racer", max: 120, acc: 70, turn: 2.1, hover: false, r: 5.5 },
  truck: { name: "Hauler",     max: 82,  acc: 40, turn: 1.45, hover: false, r: 7 },
  bike:  { name: "Hover Bike", max: 150, acc: 90, turn: 2.5, hover: true, r: 4.5 },
};
function carMesh(type, col) {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171f, roughness: 0.6 }), glass = new THREE.MeshStandardMaterial({ color: 0x1a2a3a, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.75 });
  const glow = new THREE.MeshBasicMaterial({ color: col }), head = new THREE.MeshBasicMaterial({ color: 0xfff2c8 }), tail = new THREE.MeshBasicMaterial({ color: 0xff2040 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const wheels = [];
  const wheel = (x, z, r = 1.2) => { const w = add(new THREE.CylinderGeometry(r, r, 0.9, 14), dark, x, r, z); w.rotation.z = Math.PI / 2; wheels.push(w); };
  if (type === "racer") {
    add(new THREE.BoxGeometry(5.2, 1.5, 12), body, 0, 1.9, 0); add(new THREE.BoxGeometry(4.4, 1.4, 5), glass, 0, 3.3, -0.6);
    add(new THREE.BoxGeometry(5.4, 0.25, 1.4), body, 0, 3.1, -5.6); // spoiler
    [-2.6, 2.6].forEach((x) => { wheel(x, 3.8); wheel(x, -3.8); });
    add(new THREE.BoxGeometry(1.2, 0.4, 0.1), head, -1.7, 2.1, 6.02); add(new THREE.BoxGeometry(1.2, 0.4, 0.1), head, 1.7, 2.1, 6.02);
    add(new THREE.BoxGeometry(1.3, 0.35, 0.1), tail, -1.7, 2.2, -6.02); add(new THREE.BoxGeometry(1.3, 0.35, 0.1), tail, 1.7, 2.2, -6.02);
    add(new THREE.BoxGeometry(4.8, 0.08, 11.2), glow, 0, 0.6, 0); // underglow
  } else if (type === "truck") {
    add(new THREE.BoxGeometry(6, 3.2, 5), body, 0, 3.2, 4.6); add(new THREE.BoxGeometry(5.4, 1.5, 0.1), glass, 0, 4.1, 7.12);
    add(new THREE.BoxGeometry(6.2, 1.2, 16), dark, 0, 1.6, 0); add(new THREE.BoxGeometry(6, 1.6, 9), body, 0, 2.9, -3.2);
    add(new THREE.BoxGeometry(5.6, 1.4, 8.6), dark, 0, 3.2, -3.2);
    [-3, 3].forEach((x) => { wheel(x, 5.2, 1.5); wheel(x, -2.2, 1.5); wheel(x, -5.6, 1.5); });
    add(new THREE.BoxGeometry(1.3, 0.6, 0.1), head, -2, 2.6, 7.12); add(new THREE.BoxGeometry(1.3, 0.6, 0.1), head, 2, 2.6, 7.12);
    add(new THREE.BoxGeometry(6, 0.08, 15), glow, 0, 0.7, 0);
  } else { // hover bike
    add(new THREE.BoxGeometry(1.8, 1.2, 8), body, 0, 2.2, 0); add(new THREE.BoxGeometry(1.4, 0.8, 2.6), dark, 0, 3.0, -1); add(new THREE.BoxGeometry(1.5, 1, 1.6), glass, 0, 3.0, 2.4);
    [3.2, -3.2].forEach((z) => { const r = add(new THREE.TorusGeometry(1.1, 0.22, 8, 20), glow, 0, 1.4, z); r.rotation.x = Math.PI / 2; });
    add(new THREE.BoxGeometry(0.6, 0.3, 0.1), head, 0, 2.4, 4.02); add(new THREE.BoxGeometry(1.2, 0.3, 0.1), tail, 0, 2.4, -4.02);
  }
  g.userData.wheels = wheels;
  return g;
}

export class Extras {
  constructor(game) {
    this.g = game; this.cut = null; this.clashes = []; this.cars = []; this.pickups = []; this.mash = 0; this.carN = 0;
    // HUD bits
    const mk = (cls, css) => { const d = document.createElement("div"); d.className = cls; d.style.cssText = css; d.hidden = true; return d; };
    this.bars = mk("cutbars", "position:fixed;inset:0;pointer-events:none;z-index:40;");
    this.bars.innerHTML = `<div style="position:absolute;left:0;right:0;top:0;height:11vh;background:#000;transition:transform .35s;transform:translateY(-100%)"></div><div style="position:absolute;left:0;right:0;bottom:0;height:11vh;background:#000;transition:transform .35s;transform:translateY(100%)"></div><div class="ct" style="position:absolute;left:0;right:0;bottom:12.5vh;text-align:center;font:900 clamp(22px,4.6vw,54px)/1.05 system-ui;letter-spacing:.06em;color:#fff;text-transform:uppercase;text-shadow:0 0 24px var(--c,#fff),0 3px 0 #000;opacity:0;transition:opacity .3s"></div><div class="cs" style="position:absolute;left:0;right:0;bottom:8vh;text-align:center;font:700 13px/1 system-ui;letter-spacing:.35em;color:#cfd3e6;text-transform:uppercase;opacity:0;transition:opacity .3s"></div>`;
    document.body.appendChild(this.bars);
    this.clashUI = mk("clashui", "position:fixed;left:50%;top:22vh;transform:translateX(-50%);width:min(520px,80vw);text-align:center;pointer-events:none;z-index:41;font:900 22px system-ui;color:#fff;text-shadow:0 0 14px #fff,0 2px 0 #000;");
    this.clashUI.innerHTML = `<div>BEAM CLASH!</div><div style="font:700 13px system-ui;letter-spacing:.2em;margin:4px 0 8px;color:#dfe3ff">MASH CLICK / SPACE</div><div style="height:16px;border-radius:9px;background:rgba(0,0,0,.6);overflow:hidden;border:1px solid rgba(255,255,255,.4)"><i style="display:block;height:100%;width:50%;background:linear-gradient(90deg,#2fd8ff,#fff);transition:width .08s"></i></div>`;
    document.body.appendChild(this.clashUI);
    this.prompt = mk("vprompt", "position:fixed;left:50%;bottom:30vh;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:rgba(10,12,24,.8);border:1px solid rgba(255,255,255,.2);font:700 14px system-ui;color:#fff;pointer-events:none;z-index:30;");
    document.body.appendChild(this.prompt);
    this.info = mk("vinfo", "position:fixed;right:18px;bottom:110px;text-align:right;font:900 26px ui-monospace,monospace;color:#fff;text-shadow:0 0 12px #2fd8ff,0 2px 0 #000;pointer-events:none;z-index:30;");
    document.body.appendChild(this.info);
    // mashing during a clash: count real presses
    const press = () => { if (this.clashes.some((c) => c.mine)) this.mash++; };
    addEventListener("keydown", (e) => { if (!e.repeat && (e.code === "Space" || e.code === "KeyF")) press(); });
    addEventListener("pointerdown", press);
  }

  // ================================================================ CUTSCENES
  get on() { return this.g.save.cutscenes !== false; }
  play(o) {
    if ((!this.on || this.g.state !== "play") && !o.force) return;
    if (this.g.mode.online) { o.slow = 1; o.freeze = false; }
    this.cut = Object.assign({ t: 0, dur: 1.5, slow: 1 }, o);
    const b = this.bars; b.hidden = false; document.body.classList.add("cutscene"); b.style.setProperty("--c", o.color || "#fff");
    requestAnimationFrame(() => { b.children[0].style.transform = "translateY(0)"; b.children[1].style.transform = "translateY(0)"; });
    b.querySelector(".ct").textContent = o.title || ""; b.querySelector(".cs").textContent = o.sub || "";
    setTimeout(() => { b.querySelector(".ct").style.opacity = 1; b.querySelector(".cs").style.opacity = 1; }, 150);
  }
  endCut() {
    this.cut = null; const b = this.bars; document.body.classList.remove("cutscene");
    b.children[0].style.transform = "translateY(-100%)"; b.children[1].style.transform = "translateY(100%)"; b.querySelector(".ct").style.opacity = 0; b.querySelector(".cs").style.opacity = 0;
    setTimeout(() => { if (!this.cut) b.hidden = true; }, 380);
  }
  timeScale() { return this.cut ? this.cut.slow : 1; }
  frozen() { return !!(this.cut && this.cut.freeze); }
  // returns true when a cutscene (or a beam clash) is steering the camera
  cameraOverride(dt) {
    const cam = this.g.camera;
    const mine = this.clashes.find((c) => c.mine);
    if (mine && this.on) {
      const mid = mine.point, d = _a.subVectors(mine.b.start, mine.a.start), side = _b.crossVectors(d, UP).normalize(), L = d.length();
      _c.copy(mid).addScaledVector(side, L * 0.55 + 10).addScaledVector(UP, 5);
      cam.position.lerp(_c, Math.min(1, dt * 4)); cam.lookAt(mid); return true;
    }
    if (!this.cut) return false;
    const c = this.cut; c.t += dt;
    if (c.t >= c.dur || (c.f && c.f.ko && !c.keepOnKo)) { this.endCut(); return false; }
    const k = c.t / c.dur, r = c.cam(k, _a, _b); // fills position (_a) and look-at (_b)
    cam.position.copy(_a); cam.lookAt(_b);
    const fov = c.fov || 55; if (Math.abs(cam.fov - fov) > 0.1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
    return true;
  }
  // a camera that circles a fighter
  orbit(f, a0, a1, r0, r1, h0, h1) {
    return (k, pos, look) => { const a = f.yaw + a0 + (a1 - a0) * k, r = r0 + (r1 - r0) * k, h = h0 + (h1 - h0) * k; look.copy(f.chestV(_c)); pos.set(look.x + Math.sin(a) * r, look.y + h, look.z + Math.cos(a) * r); };
  }
  onAwaken(f) { if (!f.isPlayer) return; this.play({ f, dur: 1.3, slow: 0.35, title: f.S.awaken.name, sub: f.S.name, color: f.S.color, cam: this.orbit(f, 0.3, -0.3, 11, 6.5, 0.5, 1.2), fov: 50 }); }
  onUlt(f) {
    if (!(f.isPlayer || (f.boss && this.g.isNear(f.pos, 120)))) return;
    this.play({ f, dur: 1.6, slow: 0.3, title: f.S.awaken.ult, sub: f.name, color: f.S.color, cam: this.orbit(f, Math.PI * 0.75, Math.PI * 1.35, 14, 9, 2, 5), fov: 52 });
  }
  bossIntro(b) {
    const P = this.g.player; if (!P) return;
    const start = P.chestV(V()).add(V(0, 6, 0));
    this.play({ f: b, dur: 3.4, slow: 1, freeze: true, title: b.name, sub: "Boss raid", color: "#ff5a6e", keepOnKo: true, cam: (k, pos, look) => {
      const e = k * k * (3 - 2 * k), bc = b.chestV(_c), dir = V().subVectors(start, bc).setY(0).normalize();
      const end = bc.clone().addScaledVector(dir, 16).setY(bc.y - 1.5);
      pos.lerpVectors(start, end, Math.min(1, e * 1.2)); look.copy(bc).setY(bc.y + 2 + (1 - e) * 2);
    }, fov: 58 });
    setTimeout(() => { if (b.canAct && b.canAct()) b.emote(3, true); }, 1500);
  }
  bossEnrage(b) { this.play({ f: b, dur: 1.6, slow: 0.25, title: "Enraged!", sub: b.name, color: "#ff3b4e", cam: this.orbit(b, 0.2, 0.6, 15, 11, -1, 1) }); }
  bossDown(b) { this.play({ f: b, dur: 2.3, slow: 0.22, keepOnKo: true, title: "Boss defeated", sub: b.name, color: "#ffd23b", cam: this.orbit(b, 0, 1.4, 20, 15, 6, 3) }); }

  // ================================================================ BEAM CLASHES
  clashTick(dt) {
    const g = this.g, B = (g.beams || []).filter((r) => !r.dead && !r.f.ko && !r.f.remote && r.f.action && r.f.action.name === "tpl_beam");
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j];
      if (!a.on && !b.on) continue; // one of them has to be firing already
      if (a.f === b.f || a.clash || b.clash || (a.f.team && a.f.team === b.f.team)) continue;
      if (a.dir.dot(b.dir) > -0.5) continue;
      const D = _a.subVectors(b.start, a.start), L = D.length(); if (L < 6 || L > a.len + b.len - 2) continue;
      D.normalize(); if (a.dir.dot(D) < 0.8 || -b.dir.dot(D) < 0.8) continue;
      const c = { a, b, k: 0.5, t: 0, point: V(), mine: a.f.isPlayer || b.f.isPlayer, sparkT: 0 };
      a.clash = b.clash = c; this.clashes.push(c); this.mash = 0;
      g.sfx3("boom", a.start); g.fx.shake = Math.max(g.fx.shake, 0.8);
      if (c.mine) this.clashUI.hidden = false;
    }
    for (const c of [...this.clashes]) {
      const { a, b } = c; c.t += dt;
      if (a.dead || b.dead || a.f.ko || b.f.ko) { this.endClash(c, null); continue; }
      const rate = (f) => (f.isPlayer ? 0 : f.boss ? 9 : f.bot && f.bot.dmg > 1 ? 8.5 : 7) * (f.awakened ? 1.15 : 1);
      let pa = Math.random() < rate(a.f) * dt ? 1 : 0, pb = Math.random() < rate(b.f) * dt ? 1 : 0;
      if (a.f.isPlayer) pa += this.mash; if (b.f.isPlayer) pb += this.mash; this.mash = 0;
      c.k = clamp(c.k + (pa - pb) * 0.028, 0, 1);
      c.point.lerpVectors(a.start, b.start, c.k); a.clashLen = a.start.distanceTo(c.point); b.clashLen = b.start.distanceTo(c.point);
      c.sparkT -= dt;
      if (c.sparkT <= 0) {
        c.sparkT = 0.05;
        this.g.fx.burst({ pos: c.point, n: 4, cell: "spark", color: a.color, color2: b.color, radius: 2, speed: [10, 30], size: [2.4, 0.3], life: [0.2, 0.4], bright: 2.4 });
        if (Math.random() < 0.25) this.g.fx.flip("explosion", c.point, { size: 8 + Math.random() * 4, tint: Math.random() < 0.5 ? a.color : b.color });
      }
      this.g.fx.shake = Math.max(this.g.fx.shake, 0.35); this.g.fx.distort = Math.max(this.g.fx.distort, 0.4);
      if (c.mine) { const me = a.f.isPlayer ? c.k : 1 - c.k; this.clashUI.querySelector("i").style.width = (me * 100).toFixed(0) + "%"; }
      if (c.k >= 0.92) this.endClash(c, a); else if (c.k <= 0.08) this.endClash(c, b); else if (c.t > 4) this.endClash(c, c.k >= 0.5 ? a : b);
    }
  }
  endClash(c, W) {
    const g = this.g; this.clashes.splice(this.clashes.indexOf(c), 1);
    c.a.clash = c.b.clash = null; if (c.mine) this.clashUI.hidden = true;
    if (!W) return;
    const Lr = W === c.a ? c.b : c.a, loser = Lr.f, winner = W.f;
    if (loser.action) loser.endAction();
    const p = loser.chestV(V()); g.fx.flip("explosion2", p, { size: 14, tint: W.color }); g.sfx3("boom", p); g.fx.shake = 1.4; g.fx.flash = 0.5; g.fx.flashColor = "#ffffff";
    winner.applyHit(loser, { dmg: W.dmg * 1.2 + 10, heavy: true, unblockable: true, stun: 1.5, kb: W.dir.clone().setY(0).normalize().multiplyScalar(55).setY(25), color: W.color });
    if (winner.isPlayer) g.ui.toast("CLASH WON!", "#ffd23b", 1.4); else if (loser.isPlayer) g.ui.toast("CLASH LOST", "#ff5a6e", 1.4);
  }

  // ================================================================ TRAILS
  trailTick(dt) {
    const g = this.g, k = g.gfx ? g.gfx.particles || 1 : 1;
    for (const f of g.fighters) {
      const d = f.av && f.av.desc; if (!d || !d.trail || d.trail === "none" || f.ko || !f.av.root.visible || f.vehicle || (f.isPlayer && g.fp)) continue;
      const sp = f.vel.length(); if (sp < (f.flying ? 40 : 34) && !(f.action && /dash|swing|slide|rush|bjump|charge/.test(f.action.name))) { f._tp = null; continue; }
      const col = new THREE.Color(d.trailColor || "#2fd8ff").getHex(), p = f.chestV(_a).addScaledVector(f.vel, -0.015);
      if (d.trail === "lightning") { f._tT = (f._tT || 0) - dt; if (f._tT <= 0) { f._tT = 0.045; if (f._tp) g.fx.bolt(f._tp, p.clone(), { color: col, width: 0.12, dur: 0.18, segs: 4 }); f._tp = p.clone(); } continue; }
      if (d.trail === "storm") { f._tT = (f._tT || 0) - dt; if (f._tT <= 0) { f._tT = 0.04; if (f._tp) { for (const o of [-0.7, 0.7]) g.fx.bolt(f._tp.clone().setY(f._tp.y + o), p.clone().setY(p.y + o), { color: col, width: 0.16, dur: 0.22, segs: 5, jag: 0.6 }); g.fx.burst({ pos: p, n: 2, cell: "spark4", color: 0xffffff, color2: col, size: [1.6, 0.2], speed: [2, 6], life: [0.15, 0.3], bright: 2 }); } f._tp = p.clone(); } continue; }
      if (Math.random() > dt * 45 * k) continue;
      const o = { pos: p, n: 1, radius: 0.6, speed: [0, 1.2], life: [0.3, 0.5], bright: 1.8 };
      switch (d.trail) {
        case "neon": Object.assign(o, { cell: "spark", color: col, size: [2, 0.3] }); break;
        case "fire": Object.assign(o, { cell: "flame", color: 0xffffff, color2: col, size: [2.6, 0.4], up: 0.6 }); break;
        case "rainbow": Object.assign(o, { cell: "spark", color: new THREE.Color().setHSL((g.time * 0.6 + f.idx * 0.13) % 1, 1, 0.6).getHex(), size: [2.2, 0.3] }); break;
        case "sparkle": Object.assign(o, { cell: "star", color: 0xffffff, color2: col, size: [1.8, 0.2], radius: 1.4 }); break;
        case "smoke": Object.assign(o, { cell: "smoke", alpha: true, color: col, size: [2, 4], life: [0.5, 0.9], a0: 0.5, bright: 1 }); break;
        case "bubbles": Object.assign(o, { cell: "circle", color: col, size: [0.8, 1.4], radius: 1.2, life: [0.4, 0.8], bright: 1.4 }); break;
        case "stars": Object.assign(o, { cell: "star8", color: 0xffffff, color2: col, size: [2.2, 0.4], radius: 1, bright: 2 }); break;
        case "ghost": if (Math.random() < 0.3) g.fx.ghost(f.av, col, 0.12); continue;
        // level rewards
        case "comet": g.fx.burst({ pos: p, n: 1, cell: "circle", color: 0xffffff, color2: col, size: [3.2, 0.4], life: [0.25, 0.4], bright: 2.4 }); Object.assign(o, { cell: "spark", color: col, size: [2.4, 0.2], life: [0.4, 0.6] }); break;
        case "embers": Object.assign(o, { cell: Math.random() < 0.6 ? "flame" : "spark4", color: 0xffe0a0, color2: col, size: [1.3, 0.2], up: 1.4, speed: [1, 3.5], radius: 1.1, life: [0.5, 0.9] }); break;
        case "aurora": Object.assign(o, { cell: "smoke", color: new THREE.Color().setHSL(0.36 + 0.42 * (0.5 + 0.5 * Math.sin(g.time * 1.3 + f.idx)), 1, 0.55).getHex(), size: [3, 5.5], life: [0.6, 1], bright: 0.7, radius: 1 }); break;
        case "galaxy": if (Math.random() < 0.5) Object.assign(o, { cell: "star8", color: 0xffffff, color2: 0xb48cff, size: [1.8, 0.2], radius: 1.6, bright: 2.2 }); else Object.assign(o, { cell: "circle", color: Math.random() < 0.5 ? col : 0x5a3cff, size: [1.4, 0.2], radius: 1.4, life: [0.5, 0.8], bright: 1.6 }); break;
        case "dragon": Object.assign(o, { cell: "flame", color: 0xffffff, color2: col, size: [3.6, 0.5], up: 0.8, radius: 0.9, bright: 2 }); if (Math.random() < 0.3) g.fx.burst({ pos: p, n: 1, cell: "smoke", alpha: true, color: 0x302830, size: [2.5, 4.5], life: [0.5, 0.9], a0: 0.45 }); break;
        case "legend": Object.assign(o, { cell: Math.random() < 0.5 ? "star8" : "spark", color: 0xffffff, color2: 0xffd23b, size: [2.4, 0.3], radius: 1.2, bright: 2.4 }); if (Math.random() < 0.08) g.fx.ring(p.clone(), { color: 0xffd23b, r1: 3, dur: 0.35 }); break;
        default: continue;
      }
      g.fx.burst(o);
    }
  }

  // ================================================================ FREE ROAM: cars + guns
  setupFreeRoam() {
    const g = this.g, base = g.player.pos.clone();
    const spot = (dx, dz) => g.world.flatSpot(base.x + dx, base.z + dz, 8);
    this.spawnCar("racer", 0xff2bd6, spot(-26, 18), 0.4); this.spawnCar("racer", 0x00f3ff, spot(-30, 4), 0.4);
    this.spawnCar("truck", 0xffb800, spot(-34, -14), 0.2); this.spawnCar("bike", 0xa07bff, spot(-22, -26), 0.6);
    GUNS.forEach((gd, i) => this.spawnPickup(gd, spot(18 + (i % 4) * 9, -18 + Math.floor(i / 4) * 10)));
  }
  clear() {
    const g = this.g;
    for (const c of this.cars) g.scene.remove(c.mesh); for (const p of this.pickups) g.scene.remove(p.mesh);
    this.cars = []; this.pickups = []; this.clashes = []; this.clashUI.hidden = true; this.prompt.hidden = true; this.info.hidden = true;
    if (this.cut) this.endCut(); g.beams = [];
  }
  spawnCar(type, col, pos, yaw = 0) {
    const mesh = carMesh(type, col); this.g.scene.add(mesh);
    const c = Object.assign({ type, mesh, pos: pos.clone(), yaw, spd: 0, vy: 0, steer: 0, boost: 1, driver: null, air: false, pitch: 0, roll: 0, hitCd: new Map() }, CARS[type]);
    c.pos.y = this.g.world.height(c.pos.x, c.pos.z); this.cars.push(c); this.placeCar(c);
    if (this.cars.length > 8) { const old = this.cars.find((x) => !x.driver); if (old) { this.g.scene.remove(old.mesh); this.cars.splice(this.cars.indexOf(old), 1); } }
    return c;
  }
  spawnPickup(gd, pos) {
    const g = this.g, m = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 1.2, 16), new THREE.MeshStandardMaterial({ color: 0x1c1f2a, roughness: 0.5, metalness: 0.4 })); ped.position.y = 0.6; m.add(ped);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: gd.col })); ring.rotation.x = Math.PI / 2; ring.position.y = 1.25; m.add(ring);
    const gun = gunMesh(gd); gun.rotation.z = Math.PI / 2; gun.scale.setScalar(1.6); gun.position.y = 3.2; m.add(gun);
    m.position.copy(pos); m.position.y = g.world.height(pos.x, pos.z); g.scene.add(m);
    this.pickups.push({ gd, mesh: m, gun });
  }
  placeCar(c) { c.mesh.position.copy(c.pos).setY(c.pos.y + (c.hover ? 1.2 + Math.sin(this.g.time * 3) * 0.15 : 0)); c.mesh.rotation.set(c.pitch, c.yaw, c.roll, "YXZ"); }

  // keys handled while reading player input (E = enter/exit/pick up, X = put the gun away, V = call a car)
  input(pr) {
    const g = this.g, P = g.player; if (!P || !g.mode.freeRoam) return false;
    let used = false; // true when E did something here (so it doesn't also draw Liberty's revolver)
    if (pr.has("KeyE")) {
      if (P.vehicle) { this.exitCar(P); return true; }
      const car = this.nearCar(P), pick = this.nearPickup(P);
      if (car && (!pick || car.pos.distanceTo(P.pos) < pick.mesh.position.distanceTo(P.pos))) { this.enterCar(P, car); used = true; }
      else if (pick) { this.equip(P, pick.gd); used = true; }
    }
    if (pr.has("KeyX") && P.gun) this.unequip(P);
    if (pr.has("KeyV") && !P.vehicle) {
      const types = ["racer", "truck", "bike"], t = types[this.carN++ % 3], cols = [0xff2bd6, 0x00f3ff, 0xffb800, 0x7bff9a, 0xff4d4d, 0xa07bff];
      const p = P.pos.clone().addScaledVector(V(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), 9);
      this.spawnCar(t, cols[(Math.random() * cols.length) | 0], p, P.yaw); g.ui.toast(CARS[t].name + " delivered · E to drive", "#9fd8ff", 1.6);
    }
    return used;
  }
  nearCar(P) { let best = null, bd = 9; for (const c of this.cars) { const d = c.pos.distanceTo(P.pos); if (!c.driver && d < bd + c.r * 0.5) { bd = d; best = c; } } return best; }
  nearPickup(P) { let best = null, bd = 6; for (const p of this.pickups) { const d = p.mesh.position.distanceTo(P.pos); if (d < bd) { bd = d; best = p; } } return best; }
  enterCar(P, c) {
    if (P.gun) this.unequip(P, true);
    P.rev = false; // holster Liberty's revolver
    P.vehicle = c; c.driver = P; P.flying = false; P.av.root.visible = false; P.action = null;
    this.g.ui.toast(c.name + " · W/S drive · A/D steer · Shift boost · Space brake · E get out", "#9fd8ff", 2.6); this.g.sfx3("dash", c.pos);
  }
  exitCar(P) {
    const c = P.vehicle; if (!c) return; P.vehicle = null; c.driver = null; P.av.root.visible = true;
    P.pos.copy(c.pos).add(V(Math.cos(c.yaw) * (c.r + 1.5), 0, -Math.sin(c.yaw) * (c.r + 1.5))); P.pos.y = this.g.world.height(P.pos.x, P.pos.z) + 0.5;
    P.vel.set(Math.sin(c.yaw) * c.spd * 0.3, 6, Math.cos(c.yaw) * c.spd * 0.3); this.info.hidden = true;
  }
  // the fighter's update hands over to this while they're driving
  ride(P, dt) {
    const c = P.vehicle; P.pos.copy(c.pos).setY(c.pos.y + 2.5); P.vel.set(Math.sin(c.yaw) * c.spd, c.vy, Math.cos(c.yaw) * c.spd);
    P.grounded = true; P.stun = 0; P.tumble = false;
    if (P.cds) for (let i = 0; i < P.cds.length; i++) P.cds[i] = Math.max(0, P.cds[i] - dt);
  }
  driveTick(dt) {
    const g = this.g, K = g.ctl.keys;
    for (const c of this.cars) {
      const me = c.driver && c.driver.isPlayer && g.state === "play" && !this.frozen();
      const fw = me && K.has("KeyW"), bk = me && K.has("KeyS"), lf = me && K.has("KeyA"), rt = me && K.has("KeyD"), br = me && K.has("Space"), boost = me && (K.has("ShiftLeft") || K.has("ShiftRight")) && c.boost > 0.05;
      c.boost = clamp(c.boost + (boost ? -dt * 0.35 : dt * 0.15), 0, 1);
      const top = c.max * (boost ? 1.35 : 1);
      if (fw) c.spd += c.acc * (boost ? 1.6 : 1) * dt; else if (bk) c.spd -= c.acc * 1.4 * dt; else c.spd -= c.spd * 0.6 * dt;
      if (br) c.spd -= c.spd * 2.5 * dt;
      if (c.air) c.spd -= c.spd * 0.05 * dt;
      c.spd = clamp(c.spd, -30, top);
      const st = (lf ? 1 : 0) - (rt ? 1 : 0); c.steer += (st - c.steer) * Math.min(1, dt * 7);
      if (!c.air || c.hover) c.yaw += c.steer * c.turn * dt * clamp(Math.abs(c.spd) / 25, 0, 1) * Math.sign(c.spd || 1) * (br ? 1.6 : 1);
      const dx = Math.sin(c.yaw), dz = Math.cos(c.yaw);
      let nx = c.pos.x + dx * c.spd * dt, nz = c.pos.z + dz * c.spd * dt;
      const h0 = g.world.height(c.pos.x, c.pos.z), h1 = g.world.height(nx, nz), step = Math.hypot(nx - c.pos.x, nz - c.pos.z);
      if (!c.hover && !c.air && h1 - h0 > step * 1.6 + 0.4) { // hit a cliff
        if (Math.abs(c.spd) > 35) { g.fx.burst({ pos: c.pos.clone().setY(c.pos.y + 2), n: 14, cell: "spark", color: 0xffd27a, speed: [6, 16], size: [1.6, 0.2], life: [0.2, 0.4], bright: 2 }); g.sfx3("heavy", c.pos); g.fx.shake = Math.max(g.fx.shake, me ? 0.8 : 0.2); }
        c.spd *= -0.3; nx = c.pos.x; nz = c.pos.z;
      }
      c.pos.x = nx; c.pos.z = nz;
      const gh = g.world.height(c.pos.x, c.pos.z), want = c.hover ? Math.max(gh, c.pos.y - 200) : gh;
      if (c.air) { c.vy -= 70 * dt; c.pos.y += c.vy * dt; if (c.pos.y <= want) { if (c.vy < -40) { g.sfx3("heavy", c.pos); g.fx.shake = Math.max(g.fx.shake, me ? 0.6 : 0); } c.pos.y = want; c.air = false; c.vy = 0; } }
      else if (want < c.pos.y - 1.6 && Math.abs(c.spd) > 30) { c.air = true; c.vy = (c.pos.y - c.prevY) / Math.max(dt, 1e-3); } // flew off a crest
      else { c.pos.y += (want - c.pos.y) * Math.min(1, dt * (c.hover ? 6 : 20)); }
      c.prevY = c.pos.y;
      // tilt to the ground
      if (!c.air) {
        const L = 4, hf = g.world.height(c.pos.x + dx * L, c.pos.z + dz * L), hb = g.world.height(c.pos.x - dx * L, c.pos.z - dz * L);
        const hl = g.world.height(c.pos.x + dz * 2.5, c.pos.z - dx * 2.5), hr = g.world.height(c.pos.x - dz * 2.5, c.pos.z + dx * 2.5);
        c.pitch += (clamp(-Math.atan2(hf - hb, L * 2), -0.45, 0.45) - c.pitch) * Math.min(1, dt * 8); c.roll += (clamp(Math.atan2(hl - hr, 5), -0.35, 0.35) - c.roll - c.steer * Math.min(0.12, Math.abs(c.spd) / 900)) * Math.min(1, dt * 8);
      }
      for (const w of c.mesh.userData.wheels) w.rotation.x += c.spd * dt / 1.2;
      this.placeCar(c);
      // ram anyone in the way
      if (Math.abs(c.spd) > 20 && c.driver) for (const f of g.fighters) {
        if (f === c.driver || f.ko || f.vehicle) continue;
        if (f.pos.distanceTo(c.pos) < c.r + 1.2 && (c.hitCd.get(f) || 0) < g.time) {
          c.hitCd.set(f, g.time + 0.8);
          c.driver.applyHit(f, { dmg: Math.abs(c.spd) * 0.22, heavy: true, unblockable: true, stun: 1.2, kb: V(dx, 0, dz).multiplyScalar(c.spd * 0.9).setY(22 + Math.abs(c.spd) * 0.15), color: 0xffd27a });
          c.spd *= 0.85; g.sfx3("heavy", f.pos);
        }
      }
      if (me) { // camera swings behind the car; speedometer
        let d = c.yaw - g.ctl.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.ctl.yaw += d * Math.min(1, dt * 2.2);
        this.info.hidden = false; this.info.innerHTML = `${Math.round(Math.abs(c.spd) * 0.9)}<small style="font-size:12px"> km/h</small><div style="font:700 11px system-ui;letter-spacing:.2em;color:#cfd3e6">${c.name.toUpperCase()} · BOOST ${Math.round(c.boost * 100)}%</div>`;
      }
    }
  }
  // ---- guns
  equip(P, gd) {
    if (P.gun) this.unequip(P, true);
    P.rev = false; // holster Liberty's revolver
    const m = gunMesh(gd), arm = P.av.armR; const AL = (P.av.dims && P.av.dims.AL) || 2;
    m.position.set(0, 0.35 - AL - 0.05, 0.25); arm.add(m);
    P.gun = { gd, mesh: m, ammo: gd.mag, cd: 0, reload: 0 };
    this.g.ui.toast(gd.name + " · click to shoot · X to put away", "#" + new THREE.Color(gd.col).getHexString(), 2); this.g.sfx3("grab", P.pos);
  }
  unequip(P, quiet) { if (!P.gun) return; P.gun.mesh.parent && P.gun.mesh.parent.remove(P.gun.mesh); P.gun = null; this.info.hidden = true; if (!quiet) this.g.ui.toast("Gun put away", "#9fd8ff", 1); }
  gunTick(dt) {
    const g = this.g, P = g.player; if (!P || !P.gun || P.vehicle || P.ko) { if (P && !P.vehicle && !P.gun) this.info.hidden = true; return; }
    const G = P.gun, gd = G.gd; G.cd -= dt;
    if (G.reload > 0) { G.reload -= dt; if (G.reload <= 0) G.ammo = gd.mag; }
    // face where the camera looks and raise the gun arm
    const cam = g.camera, dir = cam.getWorldDirection(V());
    if (!P.action) { P.yaw = Math.atan2(dir.x, dir.z); P.av.root.rotation.y = P.yaw; }
    const elev = Math.asin(clamp(dir.y, -0.9, 0.9));
    P.av.armR.rotation.set(-Math.PI / 2 - elev, 0, 0);
    this.info.hidden = false; this.info.innerHTML = `${G.reload > 0 ? "…" : G.ammo}<small style="font-size:12px"> / ${gd.mag}</small><div style="font:700 11px system-ui;letter-spacing:.2em;color:#cfd3e6">${gd.name.toUpperCase()}${G.reload > 0 ? " · RELOADING" : ""}</div>`;
    const held = g.ctl.keys.has("M1") || g.ctl.m1Held;
    const want = gd.auto ? held : G.m1P;
    G.m1P = false;
    if (!want || G.cd > 0 || G.reload > 0 || g.state !== "play") return;
    if (G.ammo <= 0) { G.reload = 1.6; g.sfx3("block", P.pos); return; }
    G.ammo--; G.cd = 60 / gd.rpm; if (G.ammo <= 0) G.reload = 1.6;
    const muzzle = G.mesh.localToWorld(G.mesh.userData.muzzle.clone());
    // aim: whatever's under the crosshair
    const from = cam.position.clone(); let aim = from.clone().addScaledVector(dir, gd.range);
    for (let s = 3; s < gd.range; s += 3) { _a.copy(from).addScaledVector(dir, s); if (_a.y < g.world.height(_a.x, _a.z)) { aim.copy(_a); break; } }
    let best = Infinity; for (const e of P.enemies()) { const ch = e.chestV(V()), t = _b.subVectors(ch, from).dot(dir); if (t > 0 && t < best && ch.distanceTo(_c.copy(from).addScaledVector(dir, t)) < 2) { best = t; aim.copy(ch); } }
    g.fx.flip("explosion", muzzle, { size: gd.kind === "sniper" || gd.rocket ? 2.4 : 1.4, tint: gd.col });
    g.sfx3(gd.kind === "sniper" ? "sonic" : gd.rocket ? "whoosh" : gd.kind === "shotgun" ? "heavy" : "zap", P.pos);
    if (gd.rocket) return this.rocket(P, muzzle, aim, gd);
    for (let k = 0; k < (gd.pellets || 1); k++) {
      const d = V().subVectors(aim, muzzle).normalize(); if (gd.spread) { d.x += rand(-gd.spread, gd.spread); d.y += rand(-gd.spread, gd.spread); d.z += rand(-gd.spread, gd.spread); d.normalize(); }
      this.hitscan(P, muzzle, d, gd);
    }
  }
  hitscan(P, from, dir, gd) {
    const g = this.g; let stop = gd.range;
    for (let s = 2; s < gd.range; s += 2.5) { _a.copy(from).addScaledVector(dir, s); if (_a.y < g.world.height(_a.x, _a.z)) { stop = s; break; } }
    const hits = [];
    for (const e of P.enemies()) { const ch = e.chestV(V()), t = _b.subVectors(ch, from).dot(dir); if (t > 0 && t < stop && ch.distanceTo(_c.copy(from).addScaledVector(dir, t)) < 1.9) hits.push([t, e]); }
    hits.sort((x, y) => x[0] - y[0]); const struck = gd.pierce ? hits : hits.slice(0, 1);
    const end = from.clone().addScaledVector(dir, struck.length && !gd.pierce ? struck[0][0] : stop);
    g.fx.bolt(from, end, { color: gd.col, width: gd.kind === "sniper" ? 0.16 : 0.06, dur: gd.kind === "sniper" ? 0.3 : 0.08, segs: 1 });
    g.fx.burst({ pos: end, n: 3, cell: "spark4", color: 0xffffff, color2: gd.col, speed: [4, 10], size: [1.2, 0.2], life: [0.08, 0.2], bright: 2 });
    for (const [, e] of struck) P.applyHit(e, { dmg: gd.dmg, stun: gd.kind === "sniper" ? 1 : 0.25, heavy: gd.kind === "sniper", kb: dir.clone().setY(0).normalize().multiplyScalar(gd.kind === "sniper" ? 40 : gd.kind === "shotgun" ? 6 : 3).setY(gd.kind === "sniper" ? 12 : 1), quiet: gd.auto, sound: "hit", color: gd.col });
  }
  rocket(P, from, aim, gd) {
    const g = this.g, pos = from.clone(), dir = V().subVectors(aim, from).normalize(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.4, 8), new THREE.MeshBasicMaterial({ color: gd.col }));
    m.rotation.x = Math.PI / 2; const holder = new THREE.Group(); holder.add(m); g.scene.add(holder); let t = 0;
    g.projectiles.push((dt) => {
      t += dt; pos.addScaledVector(dir, 110 * dt); holder.position.copy(pos); holder.lookAt(_a.copy(pos).add(dir));
      g.fx.burst({ pos, n: 2, cell: "smoke", alpha: true, color: 0x8a8590, speed: [0, 2], size: [1.4, 3], life: [0.3, 0.6], a0: 0.5 });
      const hitE = P.enemies().some((e) => e.chestV(_b).distanceTo(pos) < 2.4);
      if (hitE || pos.y < g.world.height(pos.x, pos.z) + 0.3 || t > 3) {
        g.scene.remove(holder); m.geometry.dispose(); m.material.dispose();
        g.fx.flip("explosion2", pos, { size: 14, tint: gd.col }); g.sfx3("boom", pos); g.fx.shake = Math.max(g.fx.shake, 0.8);
        if (pos.y - g.world.height(pos.x, pos.z) < 6) g.fx.crater(pos.clone().setY(g.world.height(pos.x, pos.z)), 7, { color: gd.col });
        for (const e of P.enemies()) { const d = e.chestV(_b).distanceTo(pos); if (d < 9) P.applyHit(e, { dmg: gd.dmg * (1 - (d / 9) * 0.5), heavy: true, stun: 1, kb: V().subVectors(e.pos, pos).setY(0).normalize().multiplyScalar(30).setY(30), color: gd.col }); }
        return false;
      }
      return true;
    });
  }
  promptTick() {
    const P = this.g.player; if (!P || !this.g.mode.freeRoam || this.g.state !== "play") { this.prompt.hidden = true; return; }
    let txt = "";
    if (!P.vehicle) { const c = this.nearCar(P), p = this.nearPickup(P); if (c && (!p || c.pos.distanceTo(P.pos) < p.mesh.position.distanceTo(P.pos))) txt = `<b>E</b> drive the ${c.name}`; else if (p) txt = `<b>E</b> pick up ${p.gd.name} <span style="opacity:.6">(${p.gd.kind})</span>`; }
    this.prompt.hidden = !txt; if (txt && this.prompt.innerHTML !== txt) this.prompt.innerHTML = txt;
  }

  // ================================================================ per frame
  update(dt) {
    const g = this.g;
    if (g.state === "play" || g.state === "attract") { this.clashTick(dt); this.trailTick(dt); }
    if (g.mode.freeRoam && this.cars.length) this.driveTick(dt);
    if (g.mode.freeRoam) { this.gunTick(dt); this.promptTick(); for (const p of this.pickups) { p.gun.rotation.y += dt * 1.5; p.gun.position.y = 3.2 + Math.sin(g.time * 2 + p.mesh.position.x) * 0.25; } }
  }
}
