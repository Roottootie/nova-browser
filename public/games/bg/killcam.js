// Neon Battlegrounds — Kill cam: when you're KO'd, watch the last few seconds again from your killer's side.
// It records everyone's body pose 20 times a second plus every effect, then replays them with copies of the fighters.
import * as THREE from "three";
import { Avatar } from "./avatar.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KEEP = 20, STEP = 0.05, LEN = 3.6; // keeps the last 20s: the kill cam shows the end of it, replays show all of it
const PARTS = ["body", "torso", "head", "armL", "armR", "legL", "legR"];
const FX = ["burst", "flip", "ring", "bolt", "crater", "ghost"];
const cloneArg = (a) => (a && a.isVector3 ? a.clone() : a && a.isColor ? a.clone() : a && typeof a === "object" && !a.isObject3D && !Array.isArray(a) && !(a.root && a.desc) ? Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v && v.isVector3 ? v.clone() : v])) : a);

export class KillCam {
  constructor(g) {
    this.g = g; this.buf = []; this.fxLog = []; this.acc = 0; this.on = false; this.orig = {};
    const fx = g.fx;
    for (const n of FX) {
      const o = fx[n].bind(fx); this.orig[n] = o;
      fx[n] = (...args) => { if (!this.on && this.g.state === "play") { if (n === "ghost") { /* ghosts need the live avatar: keep a pose snapshot */ } else this.fxLog.push({ t: this.g.time, n, a: args.map(cloneArg) }); } return o(...args); };
    }
    const el = document.createElement("div"); el.id = "killcam"; el.hidden = true;
    el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:41";
    el.innerHTML = `<div style="position:absolute;left:0;right:0;top:0;height:9vh;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:9vh;background:#000"></div>
      <div style="position:absolute;left:24px;top:calc(9vh + 14px);font:900 22px system-ui;letter-spacing:.16em;color:#ff4058;text-shadow:0 0 12px #ff4058,0 2px 0 #000">● KILL CAM</div>
      <div class="kn" style="position:absolute;left:24px;top:calc(9vh + 44px);font:700 14px system-ui;color:#fff;text-shadow:0 2px 0 #000"></div>
      <div style="position:absolute;left:0;right:0;bottom:calc(9vh + 14px);text-align:center;font:700 12px system-ui;letter-spacing:.2em;color:#cfd3e6;text-shadow:0 2px 0 #000">SPACE / CLICK TO SKIP</div>
      <div style="position:absolute;left:24px;right:24px;bottom:calc(9vh + 4px);height:3px;background:rgba(255,255,255,.2)"><i style="display:block;height:100%;width:0;background:#ff4058"></i></div>`;
    document.body.appendChild(el); this.el = el;
    const skip = () => { if (this.on && !this.replayMode) this.stop(); };
    addEventListener("keydown", (e) => {
      if (this.on && this.replayMode) { if (this.replayKey(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); } return; }
      if (this.on && (e.code === "Space" || e.code === "Escape" || e.code === "Enter")) { e.preventDefault(); skip(); }
    }, true);
    addEventListener("pointerdown", () => skip());
    // the replay viewer (results screen → Watch replay)
    const rp = document.createElement("div"); rp.id = "replayUI"; rp.hidden = true;
    rp.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:41";
    rp.innerHTML = `<div style="position:absolute;left:24px;top:18px;font:900 20px system-ui;letter-spacing:.16em;color:#4ff0c8;text-shadow:0 0 12px #4ff0c8,0 2px 0 #000">🎬 REPLAY</div>
      <div class="rn" style="position:absolute;left:24px;top:46px;font:700 14px system-ui;color:#fff;text-shadow:0 2px 0 #000"></div>
      <div class="rbar" style="position:absolute;left:24px;right:24px;bottom:58px;height:8px;border-radius:4px;background:rgba(255,255,255,.18);pointer-events:auto;cursor:pointer"><i style="display:block;height:100%;width:0;border-radius:4px;background:#4ff0c8"></i></div>
      <div class="rh" style="position:absolute;left:0;right:0;bottom:18px;text-align:center;font:700 12px system-ui;letter-spacing:.08em;color:#cfd3e6;text-shadow:0 2px 0 #000;pointer-events:auto"></div>`;
    document.body.appendChild(rp); this.rp = rp;
    rp.querySelector(".rbar").addEventListener("pointerdown", (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); this.seek(this.t0 + ((e.clientX - r.left) / r.width) * (this.t1 - this.t0)); });
  }
  clear() { this.buf = []; this.fxLog = []; if (this.on) this.stop(); this.saved = null; }
  // the results screen keeps the last 20 seconds of the match to watch again
  snapshot() { this.saved = this.buf.length > 10 ? { buf: this.buf.slice(), fx: this.fxLog.slice() } : null; return !!this.saved; }
  replay() {
    const g = this.g, S = this.saved; if (this.on || !S) return false;
    this.frames = S.buf; this.fx = S.fx; this.fxI = 0; this.t0 = S.buf[0].t; this.t1 = S.buf[S.buf.length - 1].t; this.rt = this.t0;
    this.copies = new Map(); this.descs = new Map();
    for (const fr of this.frames) for (const s of fr.fs) if (!this.copies.has(s.f) && s.d) { const c = new Avatar(s.d, { shadows: false }); g.scene.add(c.root); this.copies.set(s.f, c); this.descs.set(s.f, s.f.name); }
    this.replayMode = true; this.paused = false; this.rspeed = 1; this.cine = false; this.on = true; this.prevState = g.state; g.state = "replay";
    this.targets = [...this.copies.keys()]; this.ti = Math.max(0, this.targets.indexOf(g.player));
    document.getElementById("hud").hidden = true; g.ui.hideAll(); this.rp.hidden = false; this.camPos = null; this.hint();
    return true;
  }
  hint() {
    const T = this.targets[this.ti]; this.rp.querySelector(".rn").textContent = T ? "Following " + T.name : "";
    this.rp.querySelector(".rh").textContent = `${this.paused ? "▶ SPACE play" : "⏸ SPACE pause"} · ◀ ▶ switch fighter · 1/2/3 speed (${this.rspeed}x) · C ${this.cine ? "chase cam" : "cinematic cam"} · ESC back`;
  }
  replayKey(c) {
    if (c === "Escape" || c === "Backspace") { this.stop(); return true; }
    if (c === "Space") { this.paused = !this.paused; this.hint(); return true; }
    if (c === "ArrowLeft" || c === "KeyA" || c === "ArrowRight" || c === "KeyD") { const n = this.targets.length; this.ti = (this.ti + (c === "ArrowLeft" || c === "KeyA" ? -1 : 1) + n) % n; this.camPos = null; this.hint(); return true; }
    if (c === "Digit1" || c === "Digit2" || c === "Digit3") { this.rspeed = { Digit1: 0.5, Digit2: 1, Digit3: 2 }[c]; this.hint(); return true; }
    if (c === "KeyC") { this.cine = !this.cine; this.hint(); return true; }
    if (c === "KeyR") { this.seek(this.t0); return true; }
    return false;
  }
  seek(t) { this.rt = Math.max(this.t0, Math.min(this.t1, t)); this.fxI = this.fx.findIndex((e) => e.t >= this.rt); if (this.fxI < 0) this.fxI = this.fx.length; }
  // ---- recording (while you play)
  record(dt) {
    const g = this.g; if (this.on || g.state !== "play") return;
    this.acc += dt; if (this.acc < STEP) return; this.acc = 0;
    const fs = [];
    for (const f of g.fighters) {
      const av = f.av; if (!av || !av.root) continue;
      fs.push({ f, d: av.desc, vis: av.root.visible, p: av.root.position.clone(), q: av.root.quaternion.clone(), s: av.root.scale.x, parts: PARTS.map((k) => (av[k] ? [av[k].position.clone(), av[k].quaternion.clone()] : null)) });
    }
    this.buf.push({ t: g.time, fs });
    while (this.buf.length && g.time - this.buf[0].t > KEEP) this.buf.shift();
    while (this.fxLog.length && g.time - this.fxLog[0].t > KEEP) this.fxLog.shift();
  }
  // ---- playback
  start(killer, victim) {
    const g = this.g; if (this.on || this.buf.length < 10 || g.save.killcam === false) return false;
    const end = this.buf[this.buf.length - 1].t, start = Math.max(this.buf[0].t, end - LEN);
    this.frames = this.buf.filter((b) => b.t >= start); this.fx = this.fxLog.filter((e) => e.t >= start); this.fxI = 0;
    this.t0 = start; this.t1 = end; this.rt = start; this.killer = killer; this.victim = victim;
    // copies of everyone who was there
    this.copies = new Map();
    for (const fr of this.frames) for (const s of fr.fs) if (!this.copies.has(s.f) && s.d) { const c = new Avatar(s.d, { shadows: false }); g.scene.add(c.root); this.copies.set(s.f, c); }
    this.prevState = g.state; this.on = true; if (!g.mode.online) g.state = "killcam"; // offline the real fight waits
    document.getElementById("hud").hidden = true; this.el.hidden = false;
    this.el.querySelector(".kn").textContent = `${killer.name} → ${victim.name}`;
    this.camPos = null;
    return true;
  }
  stop() {
    const g = this.g; if (!this.on) return; this.on = false;
    for (const c of this.copies.values()) { g.scene.remove(c.root); c.dispose && c.dispose(); }
    this.copies.clear(); this.el.hidden = true;
    if (this.replayMode) { this.replayMode = false; this.rp.hidden = true; for (const f of g.fighters) if (f.av && !f.ko) f.av.root.visible = true; g.state = "ended"; g.ui.show("end"); g.last = performance.now(); return; }
    if (g.state === "killcam") g.state = "play";
    if (this.victim && this.victim.ko && this.victim.koT < 3.4) this.victim.koT = 3.4; // you already waited through the replay
    if (g.state === "play") document.getElementById("hud").hidden = false;
    for (const f of g.fighters) if (f.av && !f.invisible && !f.vehicle && !(f.ko && f.koT > 4 && (f.boss || f.noRespawn))) f.av.root.visible = true;
    g.last = performance.now();
  }
  // called every frame while playing back
  tick(dt) {
    const g = this.g; if (!this.on) return;
    const slowZone = this.t1 - 0.7, speed = this.replayMode ? (this.paused ? 0 : this.rspeed) : this.rt > slowZone ? 0.3 : 1;
    this.rt += dt * speed;
    if (this.replayMode) { this.rp.querySelector("i").style.width = (Math.min(1, (this.rt - this.t0) / (this.t1 - this.t0)) * 100).toFixed(1) + "%"; if (this.rt >= this.t1) { this.rt = this.t1; this.paused = true; this.hint(); } }
    else this.el.querySelector("i").style.width = (Math.min(1, (this.rt - this.t0) / (this.t1 - this.t0)) * 100).toFixed(0) + "%";
    if (!this.replayMode && this.rt >= this.t1 + 0.6) { this.stop(); return; }
    // hide the real fighters, pose the copies
    for (const f of g.fighters) if (f.av) f.av.root.visible = false;
    const fr = this.frames; let i = 0; while (i < fr.length - 2 && fr[i + 1].t < this.rt) i++;
    const A = fr[i], B = fr[Math.min(i + 1, fr.length - 1)], k = B.t > A.t ? Math.min(1, Math.max(0, (this.rt - A.t) / (B.t - A.t))) : 0;
    for (const [f, c] of this.copies) {
      const a = A.fs.find((x) => x.f === f), b = B.fs.find((x) => x.f === f) || a;
      if (!a) { c.root.visible = false; continue; }
      c.root.visible = a.vis; c.root.position.lerpVectors(a.p, b.p, k); c.root.quaternion.slerpQuaternions(a.q, b.q, k); c.root.scale.setScalar(a.s);
      PARTS.forEach((n, j) => { const pa = a.parts[j], pb = (b.parts && b.parts[j]) || pa; if (!pa || !c[n]) return; c[n].position.lerpVectors(pa[0], pb[0], k); c[n].quaternion.slerpQuaternions(pa[1], pb[1], k); });
    }
    // replay the effects at the right moments
    while (this.fxI < this.fx.length && this.fx[this.fxI].t <= this.rt) { const e = this.fx[this.fxI++]; try { this.orig[e.n](...e.a); } catch (err) { /* skip */ } }
    if (g.state === "killcam" || g.state === "replay") g.fx.update(dt * speed); // the real fight is paused (or over), so move the effects here
  }
  // the camera: over the killer's shoulder, looking at the victim
  camera(dt) {
    if (this.replayMode) return this.replayCam(dt);
    const g = this.g, cam = g.camera, K = this.copies.get(this.killer), Vc = this.copies.get(this.victim);
    if (!K || !Vc) return;
    const kp = K.root.position.clone().setY(K.root.position.y + 4), vp = Vc.root.position.clone().setY(Vc.root.position.y + 3);
    const d = V().subVectors(vp, kp); d.y = 0; if (d.lengthSq() < 1) d.set(0, 0, 1); d.normalize();
    const side = V(-d.z, 0, d.x), dist = kp.distanceTo(vp), near = Math.min(dist, 14);
    const want = kp.clone().addScaledVector(d, -7 - near * 0.2).addScaledVector(side, 3.2).setY(kp.y + 2.5 + near * 0.12);
    const gy = g.world.height(want.x, want.z) + 2; if (want.y < gy) want.y = gy;
    if (!this.camPos || this.camPos.distanceTo(want) > 30) this.camPos = want.clone(); else this.camPos.lerp(want, Math.min(1, dt * 6));
    cam.position.copy(this.camPos);
    cam.lookAt(dist < 18 ? kp.clone().lerp(vp, 0.55) : kp.clone().addScaledVector(V().subVectors(vp, kp).normalize(), 7));
    if (Math.abs(cam.fov - 55) > 0.1) { cam.fov += (55 - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
  }
  // replay camera: chase the fighter you picked, or a slow cinematic orbit around them
  replayCam(dt) {
    const g = this.g, cam = g.camera, T = this.copies.get(this.targets[this.ti]); if (!T) return;
    const p = T.root.position.clone().setY(T.root.position.y + 3);
    this.orb = (this.orb || 0) + dt * (this.paused ? 0.15 : 0.35);
    let want;
    if (this.cine) want = p.clone().add(V(Math.sin(this.orb) * 16, 6, Math.cos(this.orb) * 16));
    else { const f = V(0, 0, 1).applyQuaternion(T.root.quaternion).setY(0).normalize(); want = p.clone().addScaledVector(f, -13).setY(p.y + 5.5); }
    const gy = g.world.height(want.x, want.z) + 2; if (want.y < gy) want.y = gy;
    if (!this.camPos || this.camPos.distanceTo(want) > 60) this.camPos = want.clone(); else this.camPos.lerp(want, Math.min(1, dt * 3));
    cam.position.copy(this.camPos); cam.lookAt(p);
    if (Math.abs(cam.fov - 60) > 0.1) { cam.fov += (60 - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
  }
}
