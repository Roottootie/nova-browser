// Neon Battlegrounds — Liberty's revolver.
// Press E as Liberty (Deadeye Ascension III): the revolver comes out of its hip holster with a spin.
// Left click fires six-shot cylinders (aim with the crosshair; headshots ding and hit harder),
// the four moves become revolver moves (golden-gun versions when awakened), and the ult becomes Last Word.
// Model: "Pythonlike Revolver" by Obi-Wanya, CC BY 4.0 (see the Credits screen).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { asset } from "./config.js";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, A3, rand, clamp } from "./combat.js";
import { eagleMesh, fireworkFx, temp, kill, away } from "./asc3.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V();
const GOLD = 0xffd23b, RED = 0xff3050, BLUE = 0x3d6bff, WHITE = 0xffffff, TRACER = 0xfff0c0, USA = [RED, WHITE, BLUE];
const MAG = 6, RELOAD = 1.05, S = 0.38; // six shots, reload time, model scale
const FAN = new Set(["rv_fan", "rv_storm"]);
const ground = (g, p) => g.world.height(p.x, p.z);
export const isLiberty = (f) => !!(f && f.asc3 && f.style === "deadeye");

// ---------------------------------------------------------------- the model
let proto = null, loading = false;
function loadModel() {
  if (proto || loading) return; loading = true;
  new GLTFLoader().load(asset("assets/bg/props/revolver.glb"), (gl) => {
    proto = gl.scene; proto.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.side = THREE.FrontSide; } });
  }, undefined, () => { proto = fallbackModel(); });
}
// if the model can't load: a simple revolver in the same layout (barrel +z, sights +y, grip -y)
function fallbackModel() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.85, roughness: 0.35 }), wood = new THREE.MeshStandardMaterial({ color: 0x9a6a38, roughness: 0.6 });
  const add = (geo, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); };
  add(new THREE.CylinderGeometry(0.16, 0.16, 3.6, 12), steel, 0, 0.55, 2.7, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 12), steel, 0, 0.42, 0.95, Math.PI / 2);
  add(new THREE.BoxGeometry(0.4, 0.75, 1.5), steel, 0, 0.4, 0.4);
  add(new THREE.BoxGeometry(0.42, 1.2, 0.55), wood, 0, -0.35, -0.25, -0.35);
  return g;
}
// one revolver: holder (placed at the hand/hip) > spin (twirls around the trigger) > body (the model)
function gunParts(pouch) {
  const holder = new THREE.Group(), spin = new THREE.Group(); holder.add(spin);
  const body = proto.clone(true), mats = [];
  body.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); mats.push(o.material); } });
  body.scale.setScalar(S); body.rotation.x = Math.PI / 2; // barrel along the arm, sights on top
  body.position.set(0, -0.05 * S, 0.35 * S); // grip at the holder
  spin.add(body);
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.52, 4.6); body.add(muzzle);
  if (pouch) { // a leather holster around the barrel
    const lm = new THREE.MeshStandardMaterial({ color: 0x5a3414, roughness: 0.75 }); mats.push(lm);
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.5, 0.46), lm); h.position.set(0, -1.02, 0.3); holder.add(h);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.54), new THREE.MeshBasicMaterial({ color: RED, toneMapped: false })); st.position.set(0, -0.36, 0.3); holder.add(st); mats.push(st.material);
  }
  return { holder, spin, body, muzzle, mats };
}
function parts(f) {
  if (!proto) { loadModel(); return null; }
  if (!f._rv) { f._rv = { hand: gunParts(false), hip: gunParts(true) }; if (A3.gunSkin) A3.gunSkin(f, f._rv); } // revolver skin (cosmetics.js)
  const r = f._rv, av = f.av, AL = av.dims.AL, LW = av.dims.LW;
  // the avatar's armL / legL are on the fighter's real right side (the side on the right of your screen when you look forward)
  if (r.hand.holder.parent !== av.armL) { av.armL.add(r.hand.holder); r.hand.holder.position.set(0, 0.35 - AL + 0.16, 0); } // in the right hand
  if (r.hip.holder.parent !== av.legL) { av.legL.add(r.hip.holder); r.hip.holder.position.set(-(LW * 0.49 + 0.17), -0.2, 0.08); r.hip.holder.rotation.set(0.12, 0, -0.1); } // on the right hip
  return r;
}
A3.detach = (f) => { // before the avatar is disposed (the model's textures are shared)
  if (!f._rv) return;
  for (const p of [f._rv.hand, f._rv.hip]) { if (p.holder.parent) p.holder.parent.remove(p.holder); p.mats.forEach((m) => m.dispose()); }
  f._rv = null;
};

// ---------------------------------------------------------------- state + helpers
function st(f) { return f.revS || (f.revS = { ammo: MAG, reload: 0, fw: 0, aimT: 0, aim: V(0, 0, 1), recoil: 0, draw: 0, holster: 0, spinT: 0, cd: 0, was: false, hint: false, raise: 0 }); }
// point an arm (it hangs along its -y) in a world direction, keeping the gun's top (+z) as close to up as it can; k blends from "held low"
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _s = V(), _d = V();
const LOW = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.45, 0, 0.14));
function pointArm(arm, d, k) {
  const pq = arm.parent.getWorldQuaternion(_q).invert();
  const Y = _y.copy(d).applyQuaternion(pq).negate().normalize();
  const Z = _z.set(0, 1, 0).applyQuaternion(pq); Z.addScaledVector(Y, -Z.dot(Y)); if (Z.lengthSq() < 1e-5) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize();
  const X = _x.crossVectors(Y, Z);
  _m.makeBasis(X, Y, Z); _q2.setFromRotationMatrix(_m);
  arm.quaternion.copy(LOW).slerp(_q2, k);
}
function headPos(e) { const sc = e.av.root.scale.y; return e.av.head.getWorldPosition(V()).add(V(0, e.av.dims.HS * 0.5 * sc, 0)); }
function muzzlePos(f) {
  const r = f._rv;
  if (r && r.hand.holder.visible && f.av.root.visible) { r.hand.holder.updateWorldMatrix(true, true); return r.hand.muzzle.getWorldPosition(V()); }
  return f.chestV(V()).addScaledVector(f.fwd(V()), 1.8).addScaledVector(f.right(V()), -0.7);
}
// where you're looking: the camera for you, your facing for everyone else
function lookDir(f) { if (f.isPlayer && !f.remote) return f.game.camera.getWorldDirection(V()); return f.fwd(V()); }
function foesAhead(f, range, cos) {
  const d = lookDir(f).setY(0).normalize(), c = f.chestV(V());
  return f.enemies().filter((e) => { const v = V().subVectors(e.chestV(V()), c); const L = v.length(); return L < range && (L < 6 || v.setY(0).normalize().dot(d) > cos); })
    .sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos));
}
function face(f, p) { if (f.remote) return; f.yaw = Math.atan2(p.x - f.pos.x, p.z - f.pos.z); f.av.root.rotation.y = f.yaw; }

// ---------------------------------------------------------------- the HUD (cylinder + crosshair + hitmarker)
let hudEl = null;
function hud() {
  if (hudEl) return hudEl;
  const css = document.createElement("style");
  css.textContent = `#revhud{position:fixed;left:50%;top:50%;width:0;height:0;pointer-events:none;z-index:15}
#revhud .pip{position:absolute;width:7px;height:12px;margin:-6px -3.5px;border-radius:3px 3px 2px 2px;background:linear-gradient(#ffe7a0,#d9a23a);box-shadow:0 0 5px rgba(255,200,80,.8),0 0 0 1px rgba(0,0,0,.5);transition:opacity .08s,background .2s}
#revhud .pip.e{opacity:.16;box-shadow:0 0 0 1px rgba(255,255,255,.5)}#revhud .pip.fw{background:linear-gradient(#ff5a6e,#fff 50%,#4a7bff);box-shadow:0 0 7px #ff5a6e}
#revhud .pip.gd{background:linear-gradient(#fff6c0,#ffc21a);box-shadow:0 0 9px #ffd23b}
#revhud .ring{position:absolute;left:0;top:0;transition:transform .12s}
#revhud .ch{position:absolute;background:#fff;box-shadow:0 0 3px #000}
#revhud .hm{position:absolute;left:0;top:0;opacity:0}#revhud .hm i{position:absolute;width:3px;height:11px;margin:-5.5px -1.5px;background:#fff;box-shadow:0 0 4px #000;border-radius:2px}
#revhud .hm.hd i{background:#ff3b4e;box-shadow:0 0 6px #ff3b4e}
#revhud .lbl{position:absolute;top:40px;left:-90px;width:180px;text-align:center;font:900 10px system-ui;letter-spacing:.24em;color:#fff;text-shadow:0 0 6px #000,0 1px 0 #000}
#revhud .hs{position:absolute;top:-62px;left:-80px;width:160px;text-align:center;font:900 15px system-ui;letter-spacing:.12em;color:#ff4058;text-shadow:0 0 10px #ff4058,0 2px 0 #000;opacity:0}
body.rev-on #hud .cross{display:none!important}`;
  document.head.appendChild(css);
  hudEl = document.createElement("div"); hudEl.id = "revhud"; hudEl.hidden = true;
  let h = `<div class="ring">`; for (let i = 0; i < MAG; i++) { const a = (i / MAG) * Math.PI * 2 - Math.PI / 2; h += `<div class="pip" style="left:${(Math.cos(a) * 27).toFixed(1)}px;top:${(Math.sin(a) * 27).toFixed(1)}px;transform:rotate(${(a * 180) / Math.PI + 90}deg)"></div>`; } h += `</div>`;
  for (const [x, y, w, hh] of [[-12, -1, 7, 2], [5, -1, 7, 2], [-1, -12, 2, 7], [-1, 5, 2, 7]]) h += `<div class="ch" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px"></div>`;
  h += `<div class="hm">${[45, 135, 225, 315].map((d) => `<i style="transform:rotate(${d}deg) translateY(-9px)"></i>`).join("")}</div><div class="hs">HEADSHOT</div><div class="lbl"></div>`;
  hudEl.innerHTML = h; document.body.appendChild(hudEl);
  hudEl._pips = [...hudEl.querySelectorAll(".pip")]; hudEl._ring = hudEl.querySelector(".ring"); hudEl._hm = hudEl.querySelector(".hm"); hudEl._hs = hudEl.querySelector(".hs"); hudEl._lbl = hudEl.querySelector(".lbl");
  return hudEl;
}
let hmT = 0, hsT = 0;
function hitmarker(head) { hmT = 0.16; if (head) hsT = 0.7; const el = hud(); el._hm.classList.toggle("hd", !!head); }
function updateHud(g, dt) {
  const P = g.player, show = !!(P && P.rev && g.state === "play" && !(g.extras && g.extras.cut));
  document.body.classList.toggle("rev-on", show);
  if (!show) { if (hudEl) hudEl.hidden = true; return; }
  const el = hud(), s = st(P); el.hidden = false;
  const loaded = s.reload > 0 ? Math.floor((1 - s.reload / RELOAD) * MAG) : s.ammo;
  el._pips.forEach((p, i) => { const full = i < loaded; p.classList.toggle("e", !full); p.classList.toggle("fw", full && i < s.fw && s.reload <= 0); p.classList.toggle("gd", full && P.awakened && !(i < s.fw)); });
  el._ring.style.transform = `rotate(${((MAG - s.ammo) * 60 + (s.reload > 0 ? (1 - s.reload / RELOAD) * 360 : 0)).toFixed(0)}deg)`; // the cylinder turns as you fire
  hmT = Math.max(0, hmT - dt); hsT = Math.max(0, hsT - dt);
  el._hm.style.opacity = hmT > 0 ? 1 : 0; el._hm.style.transform = `scale(${1 + hmT * 3})`;
  el._hs.style.opacity = Math.min(1, hsT * 3).toFixed(2); el._hs.style.transform = `translateY(${(-(0.7 - hsT) * 14).toFixed(1)}px)`;
  el._ring.style.display = P.snipe ? "none" : "";
  el.style.display = P.scoped ? "none" : "";
  el._lbl.textContent = P.snipe ? A3.snHud(g, false, 0) : s.reload > 0 ? "RELOADING" : s.fw > 0 ? `FIREWORK ROUNDS × ${s.fw}` : P.awakened ? "GOLDEN GUN" : "";
}

// ---------------------------------------------------------------- shooting
function shotFx(g, f, from, end, o) {
  const col = o.color ?? (o.golden ? GOLD : o.fw ? USA[(Math.random() * 3) | 0] : TRACER);
  g.fx.bolt(from, end, { color: col, width: o.golden ? 0.12 : 0.075, dur: o.hang || (o.golden ? 0.18 : 0.12), segs: 1 });
  g.fx.flip("explosion", from, { size: o.golden ? 2.6 : 1.9, tint: o.golden ? GOLD : 0xffb050 }); // muzzle flash
  g.fx.burst({ pos: from, n: 5, cell: "spark", color: WHITE, color2: o.golden ? GOLD : 0xffc060, speed: [8, 18], size: [1.3, 0.2], life: [0.06, 0.14], bright: 2.4 });
  g.fx.burst({ pos: from, n: 2, cell: "smoke", alpha: true, color: 0xb0aab8, speed: [0.5, 2], size: [0.9, 2.4], life: [0.4, 0.8], a0: 0.35 });
  g.fx.burst({ pos: end, n: 4, cell: "spark4", color: WHITE, color2: col, speed: [4, 12], size: [1.3, 0.2], life: [0.08, 0.2], bright: 2.2 });
  if (o.fw) fireworkFx(g, end, 1.1);
  if (o.head) { g.fx.burst({ pos: end, n: 8, cell: "star", color: WHITE, color2: RED, speed: [4, 10], size: [1.5, 0.2], life: [0.2, 0.4], bright: 2.4 }); g.sfx3("ding", end); }
  g.sfx3("revolver", from);
  if (f.isPlayer) { g.fx.shake = Math.max(g.fx.shake, 0.18); g.fx.fovKick = Math.max(g.fx.fovKick || 0, 1.2); }
}
function hitWith(f, t, dir, o, head) {
  if (!t || t.ko) return;
  const dmg = o.dmg * (head ? 1.6 : 1) * (o.golden ? 1.2 : 1);
  const hit = f.applyHit(t, { dmg, stun: o.stun ?? 0.35, shot: true, snipe: !!o.snipe, heavy: !!o.heavy, unblockable: !!o.ub, ignoreInvuln: !!o.ii, kb: V(dir.x, 0, dir.z).normalize().multiplyScalar(o.kb ?? (o.heavy ? 18 : 5)).setY(o.up ?? (o.heavy ? 10 : 2)), quiet: !o.heavy, sound: "hit", color: o.golden ? GOLD : RED });
  if (f.isPlayer && !f.remote && (hit || t.remote)) hitmarker(head);
  if (o.fw) fwBoom(f, t.chestV(V()), 7, 5, t);
}
// a firework round / blast: hurts everyone near the spot
function fwBoom(f, p, r, dmg, skip) {
  const g = f.game; fireworkFx(g, p, 1.6); g.fx.flip("explosion2", p, { size: r * 1.3, tint: USA[(Math.random() * 3) | 0] }); g.sfx3("boom", p);
  for (const e of f.enemies()) if (e !== skip && e.chestV(_a).distanceTo(p) < r) f.applyHit(e, { dmg, stun: 0.6, quiet: true, kb: away(p, e.pos).multiplyScalar(14).setY(16), color: RED });
  if (skip && !skip.ko) f.applyHit(skip, { dmg: dmg * 0.6, stun: 0.5, quiet: true, kb: V(0, 8, 0), color: RED });
}
// fire one shot at a target (or straight ahead): used by every revolver move, on every screen
function fireAt(f, target, o = {}) {
  const g = f.game, s = st(f), from = muzzlePos(f);
  const head = !!(o.head && target);
  let end;
  if (target && !target.ko) end = head ? headPos(target) : target.chestV(V()).add(V(rand(-0.3, 0.3), rand(-0.5, 0.5), rand(-0.3, 0.3)));
  else { const d = (o.dir || lookDir(f)).clone().normalize(); if (o.spread) { d.x += rand(-o.spread, o.spread); d.y += rand(-o.spread, o.spread) * 0.5; d.z += rand(-o.spread, o.spread); d.normalize(); } end = from.clone().addScaledVector(d, 90); }
  const dir = V().subVectors(end, from).normalize();
  s.aim.copy(dir); s.aimT = Math.max(s.aimT, 0.7); s.recoil = 1; face(f, end);
  shotFx(g, f, from, end, { golden: o.golden, head, fw: o.fw, hang: o.hang, color: o.color });
  if (target) hitWith(f, target, dir, o, head);
  if (o.pierce) for (const e of f.enemies()) { // golden bullets keep going
    if (e === target) continue; const c = e.chestV(V()), al = _b.subVectors(c, from).dot(dir);
    if (al > 0 && al < 140 && c.distanceTo(_a.copy(from).addScaledVector(dir, al)) < 1.8) hitWith(f, e, dir, Object.assign({}, o, { fw: false }), false);
  }
  return end;
}
// what's under your crosshair (a little aim help; lock-on always wins)
function aimInfo(f, range) {
  const g = f.game, cam = g.camera, from = cam.position.clone(), d = cam.getWorldDirection(V());
  const lock = g.lockTarget && !g.lockTarget.ko && f.enemies().includes(g.lockTarget) ? g.lockTarget : null;
  let best = null, score = 1e9;
  for (const e of lock ? [lock] : f.enemies()) {
    const v = V().subVectors(e.chestV(V()), from), t = v.dot(d); if (t < 2 || t > range) continue;
    const perp = v.addScaledVector(d, -t).length(), tol = lock ? 1e9 : (2.2 + t * 0.03) * e.av.root.scale.y;
    if (perp < tol && perp / t < score) { score = perp / t; best = e; }
  }
  if (best) {
    const hp = headPos(best), v = V().subVectors(hp, from), t = v.dot(d);
    const head = v.addScaledVector(d, -t).length() < 0.8 * best.av.root.scale.y; // the crosshair is right on their head
    return { target: best, head, end: head ? hp : best.chestV(V()) };
  }
  let end = from.clone().addScaledVector(d, range);
  for (let k = 4; k < range; k += 3) { _a.copy(from).addScaledVector(d, k); if (_a.y < ground(g, _a)) { end = _a.clone(); break; } }
  return { target: null, head: false, end };
}

// left click with the revolver out (your fighter only; other screens see it through an event)
A3.revFire = (f) => {
  const g = f.game, s = st(f); if (!f.rev) return;
  if (f.snipe) return snipeFire(f); // the sniper rifle is out (X)
  f.m1T = 0;
  if (s.draw > 0.12 || s.reload > 0 || s.cd > 0 || f.action) return;
  if (s.ammo <= 0) { startReload(f); return; }
  s.ammo--; s.cd = 0.16;
  const golden = f.awakened, fw = s.fw > 0; if (fw) s.fw--;
  const A = aimInfo(f, 230), from = muzzlePos(f), dir = V().subVectors(A.end, from).normalize();
  s.aim.copy(dir); s.aimT = 0.9; s.recoil = 1; face(f, A.end);
  shotFx(g, f, from, A.end, { golden, head: A.head, fw });
  const o = { dmg: 3.2, golden, fw, pierce: golden };
  if (A.target) hitWith(f, A.target, dir, o, A.head);
  if (golden) for (const e of f.enemies()) { if (e === A.target) continue; const c = e.chestV(V()), al = _b.subVectors(c, from).dot(dir); if (al > 0 && al < 230 && c.distanceTo(_a.copy(from).addScaledVector(dir, al)) < 1.8) hitWith(f, e, dir, { dmg: 3.2, golden }, false); }
  if (!A.target && fw) fwBoom(f, A.end, 7, 5, null);
  if (!A.target) g.fx.dust(A.end, 3, 0.6, 0.3);
  const r2 = (v) => Math.round(v * 10) / 10;
  f.emit({ k: "rvs", e: [r2(A.end.x), r2(A.end.y), r2(A.end.z)], h: A.head ? 1 : 0, gd: golden ? 1 : 0, fw: fw ? 1 : 0 });
  if (s.ammo <= 0) s.autoR = 0.3; // reload by itself once the cylinder's empty
};
A3.revRemoteShot = (f, d) => { // another player's shot: just the look and sound (they deal the damage)
  if (!Array.isArray(d.e)) return; const s = st(f), end = V(+d.e[0] || 0, +d.e[1] || 0, +d.e[2] || 0), from = muzzlePos(f);
  if (end.distanceTo(from) > 400) return;
  s.aim.copy(V().subVectors(end, from).normalize()); s.aimT = 0.9; s.recoil = 1;
  if (d.sn) { sniperFx(f.game, f, from, end, { golden: !!d.gd, head: !!d.h }); return; }
  shotFx(f.game, f, from, end, { golden: !!d.gd, head: !!d.h, fw: !!d.fw });
};
function startReload(f) {
  const s = st(f); if (s.reload > 0 || s.ammo >= MAG) return;
  s.reload = RELOAD; s.fw = 0; f.game.sfx3("reload", f.pos);
}

// press E: draw / holster (cooldowns of each move set are kept separately)
A3.toggleRev = (f) => {
  if (!isLiberty(f) || f.ko || f.vehicle || f.grabbedBy || (f.action && /^rv_|lastword/.test(f.action.name))) return false;
  const g = f.game, s = st(f), now = g.time, bank = f._cdBank || (f._cdBank = {});
  bank[f.rev ? "r" : "n"] = { cds: f.cds.slice(), t: now };
  f.rev = !f.rev;
  const other = bank[f.rev ? "r" : "n"]; f.cds = other ? other.cds.map((c) => Math.max(0, c - (now - other.t))) : [0, 0, 0, 0];
  if (f.gun && g.extras) g.extras.unequip(f, true); // put down a Free Roam gun
  if (!f.rev) { s.ammo = MAG; s.fw = 0; s.reload = 0; f.snipe = false; f.scoped = false; }
  if (f.isPlayer && f.rev && !s.hint) { s.hint = true; g.ui.toast("Revolver out! Click to shoot · aim for the head · E to holster", "#ff4058", 2.6); }
  return true;
};

// ---------------------------------------------------------------- every frame: the gun in the hand, the pose, the HUD
A3.revTick = (g, dt) => {
  for (const f of g.fighters) {
    if (!isLiberty(f)) continue;
    const s = st(f);
    if (!f.remote && f.ko && f.rev) { f.rev = false; s.ammo = MAG; s.fw = 0; s.reload = 0; }
    const r = parts(f); if (!r) continue;
    // timers
    s.cd = Math.max(0, s.cd - dt); s.recoil = Math.max(0, s.recoil - dt * 7); s.aimT = Math.max(0, s.aimT - dt);
    s.draw = Math.max(0, s.draw - dt); s.holster = Math.max(0, s.holster - dt); s.spinT = Math.max(0, s.spinT - dt);
    if (s.reload > 0) { s.reload -= dt; if (s.reload <= 0) { s.reload = 0; s.ammo = MAG; } }
    if (s.autoR > 0) { s.autoR -= dt; if (s.autoR <= 0) startReload(f); }
    if (f.rev !== s.was) { // drawn or put away: a quick twirl
      s.was = f.rev;
      if (f.rev) { s.draw = 0.42; g.sfx3("spin", f.pos); setTimeout(() => g.sfx3("click", f.pos), 300); }
      else s.holster = 0.3;
    }
    const showHand = f.rev || s.holster > 0, rifle = rifleParts(f), sn = !!(f.rev && f.snipe);
    snTimers(f, s, dt);
    r.hand.holder.visible = showHand && !sn; r.hip.body.visible = !showHand;
    if (rifle) { rifle.holder.visible = sn && f.av.root.visible; rifle.glint.visible = sn && !!f.scoped && !(f.isPlayer && !f.remote); if (rifle.glint.visible) { const k = 0.7 + Math.sin(g.time * 9) * 0.3; rifle.glint.scale.setScalar(k * 1.4); } }
    // golden gun while awakened
    const gold = f.awakened && f.rev;
    if (r.hand._gold !== gold) { r.hand._gold = gold; for (const m of r.hand.mats) if (m.color) { m.color.set(gold ? 0xffd36a : 0xffffff); if (m.emissive) m.emissive.set(gold ? 0x4a3000 : 0x000000); } }
    if (!showHand || !f.av.root.visible) continue;
    // twirl (draw / holster / Showstopper) and recoil
    const tw = s.draw > 0 ? (s.draw / 0.42) * Math.PI * 4 : s.holster > 0 ? (1 - s.holster / 0.3) * Math.PI * 3 : s.spinT > 0 ? s.spinT * 22 : 0;
    r.hand.spin.rotation.set(-tw - s.recoil * 0.55, 0, s.reload > 0 ? Math.sin(Math.min(1, (RELOAD - s.reload) / RELOAD) * Math.PI) * 1.1 : 0);
    // the right arm: low and ready, or up and aiming where you shoot
    if (f.tumble || f.grabbedBy || f.ko || (f.action && f.action.name === "emote")) continue;
    // the gun arm points where you're looking (or at whoever you just shot)
    const gunArm = f.av.armL, sh = gunArm.getWorldPosition(_s);
    let dir;
    if (s.aimT > 0.35) dir = _d.copy(s.aim);
    else if (f.isPlayer && !f.remote) { const A = aimInfo(f, 230); dir = _d.subVectors(A.end, sh); if (dir.lengthSq() < 1) dir.copy(lookDir(f)); dir.normalize(); }
    else { const ly = clamp(f.remote ? f.lookY || 0 : 0, -0.95, 0.95); dir = f.fwd(_d).setY(0).normalize().multiplyScalar(Math.sqrt(1 - ly * ly)); dir.y = ly; }
    s.raise += ((s.reload > 0 ? 0 : 1) - s.raise) * Math.min(1, dt * 12);
    pointArm(gunArm, dir, s.raise);
    if (s.recoil > 0) gunArm.rotateX(-s.recoil * 0.32);
    if (sn) { pointArm(f.av.armR, dir, s.raise * 0.92); f.av.armR.rotateZ(-0.32); } // the other hand holds up the barrel
    if (f.action && FAN.has(f.action.name)) { const k = Math.sin(g.time * 42), elev = Math.asin(clamp(dir.y, -0.95, 0.95)); f.av.armR.rotation.set(-1.25 - elev, 0, 0.55 + k * 0.22); } // the other hand fans the hammer
  }
  updateHud(g, dt);
  const tb = document.querySelector('#touch [data-t="gun"]'); if (tb) tb.hidden = !isLiberty(g.player);
  const tsn = document.querySelector('#touch [data-t="snipe"]'); if (tsn) tsn.hidden = !isLiberty(g.player);
  const tsc = document.querySelector('#touch [data-t="scope"]'); if (tsc) tsc.hidden = !(g.player && g.player.snipe && g.player.rev);
};

// ---------------------------------------------------------------- revolver moves
const coinMesh = () => new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.95, roughness: 0.2, emissive: 0x6a4a00 }));
// a coin tossed up in front of you; returns a getter for where it is
function tossCoin(g, f, side, dist, life) {
  const fw = lookDir(f).setY(0).normalize().applyAxisAngle(V(0, 1, 0), side), start = f.chestV(V()).addScaledVector(fw, 1.4), coin = coinMesh();
  const st0 = { stop: false, pos: start.clone() };
  temp(g, coin, life, (u, t) => {
    if (st0.stop) { coin.visible = false; return; }
    const k = Math.min(1.2, t / 0.45); coin.position.copy(start).addScaledVector(fw, dist * k); coin.position.y = start.y + 11 * k - 5.5 * k * k;
    coin.rotation.x += 0.55; coin.rotation.z += 0.2; st0.pos.copy(coin.position);
    if (Math.random() < 0.3) g.fx.burst({ pos: coin.position, n: 1, cell: "star", color: WHITE, color2: GOLD, speed: [0, 1], size: [1, 0.2], life: [0.2, 0.3], bright: 2 });
  });
  return st0;
}
// ping! the bullet bounces off a coin into everyone near it
function coinSplit(f, coin, from, o) {
  const g = f.game, cp = coin.pos.clone(); coin.stop = true;
  g.fx.bolt(from, cp, { color: o.golden ? GOLD : TRACER, width: 0.09, dur: 0.18, segs: 1 }); g.sfx3("ping", cp);
  g.fx.burst({ pos: cp, n: 14, cell: "star", color: WHITE, color2: GOLD, speed: [6, 16], size: [1.5, 0.2], life: [0.2, 0.45], bright: 2.6 }); g.fx.ring(cp, { color: GOLD, r1: 4, dur: 0.3 });
  const foes = f.enemies().filter((e) => e.pos.distanceTo(cp) < o.range && !(o.hits && (o.hits.get(e) || 0) >= 2)).sort((a, b) => a.pos.distanceTo(cp) - b.pos.distanceTo(cp)).slice(0, o.max);
  for (const e of foes) {
    const c = e.chestV(V()), dir = V().subVectors(c, cp).normalize();
    g.fx.bolt(cp, c, { color: GOLD, width: 0.09, dur: 0.22, segs: 1 }); g.fx.burst({ pos: c, n: 5, cell: "spark4", color: WHITE, color2: GOLD, speed: [4, 12], size: [1.4, 0.2], life: [0.1, 0.25], bright: 2.2 });
    if (o.hits) o.hits.set(e, (o.hits.get(e) || 0) + 1);
    hitWith(f, e, dir, { dmg: o.dmg, golden: o.golden, stun: 0.7, heavy: true, kb: 10, up: 8 }, false);
  }
  return foes.length;
}

Object.assign(MOVES, {
  rv_fan(f) { // Fan the Hammer: six shots in half a second
    const foes = foesAhead(f, 85, 0.45).slice(0, 3), golden = f.awakened, ev = [];
    for (let k = 0; k < 6; k++) ev.push([0.05 + k * 0.065, (ff) => fireAt(ff, foes.length ? foes[k % foes.length] : null, { dmg: 2.6, golden, stun: 0.45, heavy: k === 5, spread: 0.06 })]);
    f.act({ name: "rv_fan", dur: 0.62, anim: () => POSE.fight(0), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev });
  },
  rv_coin(f) { // Lucky Coin: flip it, shoot it, the bullet splits into everyone near it
    const g = f.game, coin = tossCoin(g, f, 0, 7, 0.9); g.sfx3("click", f.pos);
    f.act({ name: "rv_coin", dur: 0.7, anim: (u, a) => (a.t < 0.3 ? ATK.throw ? ATK.throw(a.t / 0.3) : ATK.point() : ATK.point()), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.45, (ff) => {
      const from = muzzlePos(ff), s = st(ff); s.aim.copy(V().subVectors(coin.pos, from).normalize()); s.aimT = 0.8; s.recoil = 1;
      g.fx.flip("explosion", from, { size: 2, tint: 0xffb050 }); g.sfx3("revolver", from);
      coinSplit(ff, coin, from, { range: 70, max: 6, dmg: 7, golden: ff.awakened });
    }]] });
  },
  rv_mark(f) { return markShoot(f, { max: 6, shots: 1, dmg: 8, golden: f.awakened, name: "rv_mark" }); }, // Sheriff's Mark
  rv_show(f) { // Showstopper: backflip, spin-reload, Firework Rounds
    const g = f.game, s = st(f), back = lookDir(f).setY(0).normalize().multiplyScalar(-1);
    f.invuln = Math.max(f.invuln, 0.6); g.sfx3("whoosh", f.pos); s.spinT = 0.7; s.reload = 0;
    f.act({ name: "rv_show", dur: 0.8, anim: (u, a) => { const p = Object.assign({}, POSE.air(a.t)); p.bx = -Math.min(1, a.t / 0.6) * Math.PI * 2; return p; }, tick: (dt, a) => { if (a.t < 0.14) { f.vel.set(back.x * 30, 27, back.z * 30); f.grounded = false; } }, ev: [[0.55, (ff) => {
      const ss = st(ff); ss.ammo = MAG; ss.fw = MAG; ss.reload = 0; ss.autoR = 0; g.sfx3("reload", ff.pos); fireworkFx(g, ff.chestV(V()), 1);
      if (ff.isPlayer) g.ui.toast("Firework Rounds loaded!", "#ff4058", 1.4);
    }]], onEnd: () => { f.av.pose.bx = 0; } });
  },
  // ---- awakened: the golden gun
  rv_storm(f) { // Hammer Storm: twelve golden shots that go through people
    const foes = foesAhead(f, 100, 0.35).slice(0, 5), ev = [];
    for (let k = 0; k < 12; k++) ev.push([0.04 + k * 0.058, (ff) => fireAt(ff, foes.length ? foes[k % foes.length] : null, { dmg: 3.2, golden: true, pierce: true, stun: 0.45, heavy: k === 11, spread: 0.08 })]);
    f.act({ name: "rv_storm", dur: 0.8, anim: () => POSE.fight(0), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev });
  },
  rv_royale(f) { // Ricochet Royale: three coins, one bullet
    const g = f.game, coins = [-0.55, 0, 0.55].map((a, i) => tossCoin(g, f, a, 6 + i * 1.5, 1.0)); g.sfx3("click", f.pos);
    f.act({ name: "rv_royale", dur: 0.85, anim: () => POSE.fight(0), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.48, (ff) => {
      let from = muzzlePos(ff); const s = st(ff); s.aim.copy(V().subVectors(coins[0].pos, from).normalize()); s.aimT = 0.9; s.recoil = 1;
      g.fx.flip("explosion", from, { size: 2.6, tint: GOLD }); g.sfx3("revolver", from);
      const hits = new Map();
      coins.forEach((c, i) => setTimeout(() => { const p = c.pos.clone(); coinSplit(ff, c, from, { range: 55, max: 4, dmg: 7, golden: true, hits }); from = p; }, i * 70));
    }]] });
  },
  rv_stars(f) { return markShoot(f, { max: 8, shots: 2, dmg: 7, golden: true, boom: true, name: "rv_stars" }); }, // Six Stars
  rv_eagle(f) { // Eagle Ride: carried into the sky, golden shots rain down, then a fireworks landing
    const g = f.game, eagle = eagleMesh(); eagle.scale.setScalar(1.05);
    eagle.traverse((o) => { if (o.material && o.material.transparent) o.visible = false; }); // no glow ball: it would cover your screen
    const start = f.pos.clone().add(V(rand(-30, 30), 50, rand(-30, 30))); let landed = false, dove = false;
    f.superArmor = Math.max(f.superArmor, 3.4); f.invuln = Math.max(f.invuln, 1.3); g.sfx3("sonic", start);
    temp(g, eagle, 3.8, (u, t) => {
      const fl = Math.sin(t * (t < 2.4 ? 16 : 30)) * 0.7; eagle.userData.wings[0].rotation.z = fl; eagle.userData.wings[1].rotation.z = -fl;
      const above = f.chestV(V()).add(V(0, 4.6, 0));
      if (t < 0.45) { eagle.position.lerpVectors(start, above, t / 0.45); eagle.lookAt(above); }
      else if (t < 2.4 && !f.ko) { eagle.position.copy(above); eagle.rotation.set(0, f.yaw, 0); }
      else { eagle.position.y += 40 * (1 / 60); eagle.position.addScaledVector(f.fwd(V()), 0.8); }
    });
    const ev = [];
    for (let k = 0; k < 8; k++) ev.push([1.1 + k * 0.13, (ff) => { const foes = ff.enemies().filter((e) => e.pos.distanceTo(ff.pos) < 110).sort((a, b) => a.pos.distanceTo(ff.pos) - b.pos.distanceTo(ff.pos)); fireAt(ff, foes.length ? foes[k % Math.min(foes.length, 4)] : null, { dmg: 4.5, golden: true, pierce: true, stun: 0.5, dir: V(0, -1, 0).addScaledVector(ff.fwd(V()), 0.6), spread: 0.15 }); }]);
    f.act({ name: "rv_eagle", dur: 3.6, noGrav: true, anim: (u, a) => (a.t < 2.35 ? POSE.air(a.t) : ATK.meteor ? ATK.meteor(Math.min(1, (a.t - 2.35) * 2)) : POSE.air(a.t)), tick: (dt, a) => {
      if (a.t < 0.45) f.vel.set(0, 0, 0);
      else if (a.t < 1.0) { f.vel.set(0, 48, 0); f.grounded = false; }
      else if (a.t < 2.35) { f.vel.set(0, Math.sin(a.t * 3) * 2, 0); }
      else if (!landed) {
        if (!dove) { dove = true; g.sfx3("whoosh", f.pos); }
        const tgt = f.nearestEnemy(120), d = tgt ? V().subVectors(tgt.pos, f.pos).normalize() : V(0, -1, 0); if (d.y > -0.4) { d.y = -0.4; d.normalize(); }
        f.vel.copy(d).multiplyScalar(95);
        if (f.pos.y <= ground(g, f.pos) + 1 || f.grounded) {
          landed = true; f.vel.set(0, 0, 0); const c = f.pos.clone().setY(ground(g, f.pos));
          g.fx.shake = Math.max(g.fx.shake, 1.3); g.fx.flash = 0.35; g.fx.flashColor = "#ffffff"; g.sfx3("boom", c);
          for (let i = 0; i < 6; i++) fireworkFx(g, c.clone().add(V(rand(-8, 8), rand(2, 9), rand(-8, 8))), 1.6);
          if (!f.remote) g.fx.crater(c, 11, { color: RED });
          for (const e of f.enemies()) { const dd = e.pos.distanceTo(c); if (dd < 14) f.applyHit(e, { dmg: 14 * (1 - (dd / 14) * 0.4), heavy: true, stun: 1.2, kb: away(c, e.pos).multiplyScalar(30).setY(38), color: GOLD }); }
          a.t = Math.max(a.t, 3.25);
        }
      } else f.vel.set(0, 0, 0);
    }, ev, onEnd: () => { if (!landed) f.vel.set(0, -20, 0); } });
  },
});

// a big red star over someone's head
let starTex = null;
function starTexture() {
  if (!starTex) {
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
    x.translate(32, 32); x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = (i / 10) * Math.PI * 2 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath();
    x.shadowColor = "#ff2040"; x.shadowBlur = 8; x.fillStyle = "#ff3050"; x.fill(); x.lineWidth = 4; x.strokeStyle = "#fff"; x.stroke();
    starTex = new THREE.CanvasTexture(c);
  }
  const t = starTex.clone(); t.needsUpdate = true; return t;
}
function starMarker(g, e) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTexture(), depthTest: false, transparent: true, toneMapped: false })); sp.renderOrder = 999; sp.visible = false;
  let shown = -1;
  temp(g, sp, 9, (u, t) => {
    if (e.ko) { sp.visible = false; return; }
    sp.position.copy(headPos(e)).add(V(0, 2.2 * e.av.root.scale.y, 0));
    if (shown >= 0) { const k = Math.min(1, (t - shown) * 6); sp.scale.setScalar(2.4 * (k < 1 ? 1.5 - 0.5 * k : 1) * e.av.root.scale.y); sp.material.rotation = Math.sin(t * 5) * 0.2; }
  });
  let tNow = 0; g.projectiles.push((dt) => { tNow += dt; return !!sp.parent; });
  return {
    show() { sp.visible = true; shown = tNow; },
    pop() { if (!sp.parent) return; g.fx.burst({ pos: sp.position, n: 10, cell: "star", color: WHITE, color2: RED, speed: [4, 10], size: [1.4, 0.2], life: [0.2, 0.4], bright: 2.4 }); kill(g, sp); },
    kill() { if (sp.parent) kill(g, sp); },
  };
}
// mark everyone, then shoot every mark
function markShoot(f, o) {
  const g = f.game, foes = foesAhead(f, 150, 0.15).slice(0, o.max);
  if (!foes.length) { if (f.isPlayer) g.ui.toast("No one to mark"); return false; }
  const marks = foes.map((e) => starMarker(g, e)), ev = [];
  foes.forEach((e, i) => ev.push([0.08 + i * 0.11, () => { marks[i].show(); g.sfx3("click", e.pos); }]));
  const t0 = 0.2 + foes.length * 0.11; let k = 0;
  foes.forEach((e, i) => { for (let n = 0; n < o.shots; n++) { const last = n === o.shots - 1; ev.push([t0 + k * 0.085, (ff) => { if (e.ko) { marks[i].kill(); return; } fireAt(ff, e, { dmg: o.dmg, golden: o.golden, head: true, heavy: last, stun: 0.9, ub: true }); if (last) { marks[i].pop(); if (o.boom && !e.ko) fwBoom(ff, e.chestV(V()), 7, 6, e); } }]); k++; } });
  const dur = t0 + k * 0.085 + 0.25;
  f.superArmor = Math.max(f.superArmor, dur);
  f.act({ name: o.name, dur, anim: () => POSE.fight(0), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev, onEnd: () => marks.forEach((m) => m.kill()) });
}

// ---------------------------------------------------------------- Last Word (the ult with the revolver out)
const grandFinale = ULT.deadeyeAsc3;
ULT.deadeyeAsc3 = (f) => (f.rev ? lastWord(f) : grandFinale(f));
function lastWord(f) {
  const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 220 + (f.remote ? 60 : 0)).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 10);
  if (!foes.length) { f.ultUsed = false; if (f.isPlayer) g.ui.toast("No one in range"); return; }
  if (f.isPlayer) g.ui.toast("LAST WORD", f.S.color, 2.2);
  const T = 3.4; g.timeStop = T; f.invuln = T + 0.5; f.superArmor = T + 0.5; g.mood = -0.45;
  for (const e of foes) { if (e.remote) f.applyHit(e, { dmg: 0.5, stun: T, unblockable: true, ignoreInvuln: true, quiet: true, kb: V(0, 0.01, 0) }); else { e.frozen = T; e.action = null; e.blocking = false; } }
  g.sfx3("teleport", f.pos); g.fx.flash = 0.4; g.fx.flashColor = "#fff2c0"; g.fx.ring(f.chestV(V()), { color: GOLD, r1: 40, dur: 0.7 });
  const marks = foes.map((e) => starMarker(g, e)), count = new Map(), ev = [];
  foes.forEach((e, i) => ev.push([0.15 + i * 0.07, () => { marks[i].show(); g.sfx3("click", e.pos); }]));
  const t0 = 0.3 + foes.length * 0.07; let k = 0;
  for (let r = 0; r < 3; r++) foes.forEach((e) => { const at = t0 + k * 0.06; k++; ev.push([at, (ff) => {
    if (e.ko) return; const from = muzzlePos(ff), end = r === 2 ? headPos(e) : e.chestV(V()).add(V(rand(-0.4, 0.4), rand(-0.6, 0.6), rand(-0.4, 0.4)));
    const s = st(ff); s.aim.copy(V().subVectors(end, from).normalize()); s.aimT = 0.9; s.recoil = 1; face(ff, end);
    shotFx(g, ff, from, end, { golden: true, hang: Math.max(0.3, T - at + 0.15) }); // the bullets hang in the frozen air
    count.set(e, (count.get(e) || 0) + 1);
  }]); });
  const resume = () => { if (g.timeStop > 0) g.timeStop = 0; for (const e of foes) if (!e.remote) e.frozen = 0; g.mood = 0; };
  ev.push([T - 0.15, (ff) => { // time starts again: every shot lands at once
    resume(); g.fx.flash = 0.7; g.fx.flashColor = "#ffffff"; g.fx.shake = 1.6; g.sfx3("boom", ff.pos);
    foes.forEach((e, i) => { marks[i].pop(); if (e.ko) return; const n = count.get(e) || 0, p = e.chestV(V());
      fireworkFx(g, p, 2); g.fx.flip("explosion2", p, { size: 12, tint: GOLD }); g.sfx3("ding", p);
      ff.applyHit(e, { dmg: 7 * n, heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.5, kb: away(ff.pos, e.pos).multiplyScalar(45).setY(35), color: GOLD }); });
  }]);
  f.act({ name: "lastword", dur: T + 0.3, anim: () => POSE.fight(0), tick: () => f.vel.set(0, 0, 0), ev, onEnd: () => { resume(); marks.forEach((m) => m.kill()); } });
}

loadModel();

// ---------------------------------------------------------------- the sniper rifle: press X with Liberty (Deadeye Ascension III)
// Hold right-click to look down the scope (scroll for 4x / 8x). Big hits, bolt-action, five rounds.
const SN_MAG = 5, SN_RELOAD = 2.1, SN_BOLT = 1.05, SN_DMG = 12, SN_RANGE = 420;
function snTimers(f, s, dt) {
  if (s.snAmmo == null) s.snAmmo = SN_MAG;
  s.snCd = Math.max(0, (s.snCd || 0) - dt);
  if (s.snReload > 0) { s.snReload -= dt; if (s.snReload <= 0) { s.snReload = 0; s.snAmmo = SN_MAG; } }
  if (s.snAuto > 0) { s.snAuto -= dt; if (s.snAuto <= 0) snReload(f); }
  if (s.bolt > 0) { const b0 = s.bolt; s.bolt -= dt; if (b0 > 0.55 && s.bolt <= 0.55) f.game.sfx3("click", f.pos); }
}
function snReload(f) { const s = st(f); if (s.snReload > 0 || s.snAmmo >= SN_MAG) return; s.snReload = SN_RELOAD; f.game.sfx3("reload", f.pos); }
// a rifle made of simple shapes (no model to load): stock, receiver, long barrel, scope, and a stars-and-stripes stock wrap
function rifleParts(f) {
  if (f._snr) { if (f._snr.holder.parent !== f.av.armL) { f.av.armL.add(f._snr.holder); f._snr.holder.position.set(0, 0.35 - f.av.dims.AL + 0.16, 0); } return f._snr; }
  if (!f.av) return null;
  const holder = new THREE.Group(), body = new THREE.Group(); holder.add(body); const mats = [];
  const M = (c, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.6 }, o)); mats.push(m); return m; };
  const metal = M(0x23262e), wood = M(0x4a2f1c, { roughness: 0.7, metalness: 0.1 }), dark = M(0x111216, { roughness: 0.3, metalness: 0.8 });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); body.add(b); return b; };
  const cyl = (r, h, m, x, y, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), m); c.position.set(x, y, z); body.add(c); return c; };
  box(0.26, 1.35, 0.52, wood, 0, 1.05, -0.08); box(0.24, 0.5, 0.22, wood, 0, 0.3, -0.34).rotation.x = -0.35; // stock + grip
  box(0.3, 1.25, 0.36, metal, 0, -0.15, 0); box(0.18, 0.42, 0.26, dark, 0, -0.35, -0.3); // receiver + magazine
  cyl(0.065, 2.7, dark, 0, -2.05, 0.05); cyl(0.11, 0.3, metal, 0, -3.45, 0.05); // barrel + muzzle brake
  cyl(0.15, 1.35, dark, 0, -0.2, 0.36); cyl(0.19, 0.22, dark, 0, -0.92, 0.36); cyl(0.17, 0.2, dark, 0, 0.5, 0.36); // scope
  box(0.06, 0.16, 0.2, metal, 0, -0.55, 0.22); box(0.06, 0.16, 0.2, metal, 0, 0.15, 0.22); // scope rings
  const bh = cyl(0.04, 0.36, metal, 0.2, 0.2, 0.05); bh.rotation.z = Math.PI / 2; // bolt handle
  const stripes = [RED, WHITE, RED, WHITE, BLUE]; stripes.forEach((c, i) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); mats.push(m); box(0.27, 0.07, 0.53, m, 0, 1.45 - i * 0.075, -0.08); });
  const lensM = new THREE.MeshBasicMaterial({ color: 0x6ad8ff, toneMapped: false }); mats.push(lensM);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), lensM); lens.rotation.x = Math.PI / 2; lens.position.set(0, -1.04, 0.36); body.add(lens);
  const gm = new THREE.SpriteMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }); mats.push(gm);
  const glint = new THREE.Sprite(gm); glint.position.set(0, -1.1, 0.36); glint.visible = false; body.add(glint); // the scope glints when someone is aiming at you
  const muzzle = new THREE.Object3D(); muzzle.position.set(0, -3.62, 0.05); body.add(muzzle);
  holder.visible = false;
  f._snr = { holder, body, muzzle, glint, mats };
  if (A3.gunSkin) A3.gunSkin(f, { hand: { body } }); // revolver skins work on the rifle too
  f.av.armL.add(holder); holder.position.set(0, 0.35 - f.av.dims.AL + 0.16, 0);
  return f._snr;
}
const _detach0 = A3.detach;
A3.detach = (f) => { if (f._snr) { if (f._snr.holder.parent) f._snr.holder.parent.remove(f._snr.holder); f._snr.mats.forEach((m) => m.dispose()); f._snr = null; } return _detach0(f); };
function snMuzzle(f) { const r = f._snr; if (r && r.holder.visible && f.av.root.visible) { r.holder.updateWorldMatrix(true, true); return r.muzzle.getWorldPosition(V()); } return muzzlePos(f); }
function sniperFx(g, f, from, end, o) {
  g.fx.bolt(from, end, { color: o.golden ? GOLD : 0xcff4ff, width: o.golden ? 0.2 : 0.14, dur: 0.32, segs: 1 });
  g.fx.bolt(from, end, { color: WHITE, width: 0.05, dur: 0.18, segs: 1 });
  g.fx.flip("explosion", from, { size: 2.8, tint: o.golden ? GOLD : 0xffc070 });
  g.fx.burst({ pos: from, n: 4, cell: "smoke", alpha: true, color: 0xb8b2c0, speed: [1, 4], size: [1.2, 3.2], life: [0.5, 1], a0: 0.4 });
  g.fx.burst({ pos: end, n: 10, cell: "spark4", color: WHITE, color2: o.golden ? GOLD : 0x9fe0ff, speed: [6, 18], size: [1.6, 0.2], life: [0.1, 0.3], bright: 2.6 });
  if (o.head) { g.fx.burst({ pos: end, n: 14, cell: "star", color: WHITE, color2: RED, speed: [5, 14], size: [1.8, 0.2], life: [0.25, 0.5], bright: 2.6 }); g.sfx3("ding", end); }
  else g.fx.dust(end, 3, 0.6, 0.3);
  g.sfx3("revolver", from); g.sfx3("boom", from);
  if (f.isPlayer && !f.remote) { g.fx.shake = Math.max(g.fx.shake, 0.35); g.fx.fovKick = Math.max(g.fx.fovKick || 0, f.scoped ? 0.4 : 2); }
}
// what the bullet hits: scoped shots go exactly where the crosshair is; hip-fire wobbles
function snAim(f) {
  const g = f.game, cam = g.camera, from = cam.position.clone(), d = cam.getWorldDirection(V());
  if (!f.scoped) { const sp = 0.075; d.x += rand(-sp, sp); d.y += rand(-sp, sp) * 0.6; d.z += rand(-sp, sp); d.normalize(); }
  let best = null, bt = 1e9, head = false;
  for (const e of f.enemies()) {
    const sc = e.av.root.scale.y, hp = headPos(e), c = e.chestV(V());
    for (const [p, r, isHead] of [[hp, 0.75 * sc, true], [c, 1.25 * sc, false], [V().lerpVectors(c, e.pos, 0.6), 1.1 * sc, false]]) {
      const v = V().subVectors(p, from), t = v.dot(d); if (t < 2 || t > SN_RANGE || t > bt + 0.5) continue;
      if (v.addScaledVector(d, -t).length() < r && (t < bt || isHead)) { if (t < bt || (isHead && best === e)) { best = e; bt = t; head = isHead; } }
    }
  }
  if (best) return { target: best, head, end: from.clone().addScaledVector(d, bt) };
  let end = from.clone().addScaledVector(d, SN_RANGE);
  for (let k = 4; k < SN_RANGE; k += 3) { _a.copy(from).addScaledVector(d, k); if (_a.y < ground(g, _a)) { end = _a.clone(); break; } }
  return { target: null, head: false, end };
}
function snipeFire(f) {
  const g = f.game, s = st(f); f.m1T = 0;
  if (s.draw > 0.12 || s.snReload > 0 || s.snCd > 0 || f.action) return;
  if (s.snAmmo <= 0) { snReload(f); return; }
  s.snAmmo--; s.snCd = SN_BOLT; s.bolt = SN_BOLT;
  const golden = f.awakened, A = snAim(f), from = snMuzzle(f), dir = V().subVectors(A.end, from).normalize();
  s.aim.copy(dir); s.aimT = 1.1; s.recoil = 1.4; face(f, A.end);
  sniperFx(g, f, from, A.end, { golden, head: A.head });
  if (A.target) hitWith(f, A.target, dir, { dmg: SN_DMG, golden, heavy: true, kb: 22, up: 8, stun: 0.6, snipe: true }, A.head);
  if (golden) for (const e of f.enemies()) { if (e === A.target) continue; const c = e.chestV(V()), al = _b.subVectors(c, from).dot(dir); if (al > 0 && al < SN_RANGE && c.distanceTo(_a.copy(from).addScaledVector(dir, al)) < 1.8) hitWith(f, e, dir, { dmg: SN_DMG * 0.6, golden, heavy: true, snipe: true }, false); }
  if (f.isPlayer && !f.remote && f.scoped) g.ctl.pitch = clamp(g.ctl.pitch - 0.035, -1.45, 1.45); // kick
  const r2 = (v) => Math.round(v * 10) / 10;
  f.emit({ k: "rvs", sn: 1, e: [r2(A.end.x), r2(A.end.y), r2(A.end.z)], h: A.head ? 1 : 0, gd: golden ? 1 : 0 });
  if (s.snAmmo <= 0) s.snAuto = 0.6;
}
// X: swap between revolver and sniper (draws the gun first if it's holstered)
A3.toggleSniper = (f) => {
  if (!isLiberty(f) || f.ko || f.vehicle || f.grabbedBy) return false;
  if (!f.rev && !A3.toggleRev(f)) return false;
  f.snipe = !f.snipe; f.scoped = false;
  const g = f.game, s = st(f); s.draw = 0.3; g.sfx3(f.snipe ? "reload" : "spin", f.pos);
  f.emit({ k: "snp", w: f.snipe ? 1 : 0, sc: 0 });
  if (f.isPlayer && f.snipe && !s.snHint) { s.snHint = true; g.ui.toast("Sniper out! Hold right-click to scope in · scroll to zoom · X for the revolver", "#9fe0ff", 3.2); }
  return true;
};
A3.snipeRemote = (f, d) => { f.snipe = !!d.w; f.scoped = !!d.sc; }; // another player's rifle / scope (for the glint)
A3.snHud = (g, scoped, zoom) => { // ammo + bolt for the HUD label
  const P = g.player, s = st(P);
  return s.snReload > 0 ? "RELOADING" : `SNIPER · ${s.snAmmo ?? SN_MAG}/${SN_MAG}${s.snCd > 0 ? " · BOLT" : ""}${scoped ? ` · ${zoom}x` : " · RIGHT-CLICK TO SCOPE"}`;
};
