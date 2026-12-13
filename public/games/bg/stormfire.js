// Neon Battlegrounds — Stormfire: a secret fire + lightning style (code-only).
// Passive: hits can set people on fire (burns for 3s) or arc lightning into someone nearby.
// E: Storm Step — blink forward in a flash of lightning, leaving a trail of fire.
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, A3, rand } from "./combat.js";
import { T } from "./tiers.js";
import { temp } from "./asc3.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V();
const FIRE = 0xff6a10, FIRE2 = 0xffb020, VOLT = 0xfff27a, BOLT = 0x9fd8ff, WHITE = 0xffffff;
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const fireFx = (g, p, n = 10, r = 1) => g.fx.burst({ pos: p, n, cell: "flame", color: WHITE, color2: FIRE, radius: r, speed: [3, 10], size: [2.4, 0.4], life: [0.3, 0.6], bright: 2, up: 0.8 });
const sparkFx = (g, p, n = 8) => g.fx.burst({ pos: p, n, cell: "spark", color: WHITE, color2: VOLT, speed: [8, 20], size: [1.4, 0.2], life: [0.1, 0.25], bright: 2.4 });
const strike = (g, p, w = 0.5) => { const y = ground(g, p); g.fx.bolt(V(p.x + rand(-3, 3), y + 55, p.z + rand(-3, 3)), V(p.x, y, p.z), { color: VOLT, width: w, dur: 0.3, segs: 9, jag: 1.6 }); sparkFx(g, V(p.x, y + 0.5, p.z), 10); };

// ---------------------------------------------------------------- passive: burns + arcing lightning (on the attacker's screen)
const burns = [];
A3.sfHit = (f, t, s, dmg) => {
  const g = f.game; if (s._sf || t.ko) return;
  if (Math.random() < 0.25 || s.burn) { const b = burns.find((x) => x.t === t && x.f === f); if (b) b.left = 3; else burns.push({ f, t, left: 3, tick: 0.5 }); fireFx(g, t.chestV(V()), 8); }
  if (Math.random() < 0.2) {
    const n = f.enemies().filter((e) => e !== t && e.pos.distanceTo(t.pos) < 18).sort((a, b) => a.pos.distanceTo(t.pos) - b.pos.distanceTo(t.pos))[0];
    if (n) { g.fx.bolt(t.chestV(V()), n.chestV(V()), { color: VOLT, width: 0.18, dur: 0.25, segs: 7, jag: 0.9 }); g.sfx3("zap", n.pos); f.applyHit(n, { dmg: Math.max(3, dmg * 0.5), stun: 0.5, quiet: true, _sf: true, kb: away(t.pos, n.pos).multiplyScalar(6).setY(4), color: VOLT }); }
  }
};
A3.sfTick = (g, dt) => {
  for (let i = burns.length - 1; i >= 0; i--) {
    const b = burns[i]; b.left -= dt; b.tick -= dt;
    if (b.left <= 0 || b.t.ko || b.f.ko || !g.fighters.includes(b.t)) { burns.splice(i, 1); continue; }
    if (Math.random() < 0.5 && b.t.av.root.visible) g.fx.burst({ pos: b.t.chestV(V()).add(V(rand(-0.8, 0.8), rand(-1, 1.5), rand(-0.8, 0.8))), n: 1, cell: "flame", color: WHITE, color2: FIRE, speed: [1, 3], size: [1.8, 0.3], life: [0.3, 0.5], bright: 1.8, up: 1 });
    if (b.tick <= 0) { b.tick = 0.5; b.f.applyHit(b.t, { dmg: 1.6, stun: 0, quiet: true, raw: false, _sf: true, kb: V(0, 0.01, 0), color: FIRE }); }
  }
};
A3.sfClear = () => { burns.length = 0; };

// ---------------------------------------------------------------- moves
Object.assign(MOVES, {
  sf_flare(f) { // Flare Combo: four burning punches and an exploding palm
    const g = f.game, tgt = f.aimAtTarget(9);
    const ev = [0.08, 0.2, 0.32, 0.44].map((t, i) => [t, (ff) => { const c = ff.front(2.7, 2.9); fireFx(g, c, 6, 0.6); g.sfx3("hit", c); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 3.9) ff.applyHit(e, { dmg: 4, stun: 0.5, magnet: true, kb: ff.fwd(V()).multiplyScalar(3).setY(1), color: FIRE }); }]);
    ev.push([0.62, (ff) => { const c = ff.front(2.8, 2.6); g.sfx3("boom", c); g.fx.flip("explosion2", c, { size: 9, tint: FIRE }); fireFx(g, c, 22, 1.5); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 4.6) ff.applyHit(e, { dmg: 12, heavy: true, burn: true, stun: 1.2, kb: ff.fwd(V()).multiplyScalar(34).setY(14), color: FIRE }); }]);
    f.act({ name: "sf_flare", dur: 0.82, anim: (u, a) => { const k = (a.t * 8.3) % 1, i = (a.t * 8.3) | 0; return a.t > 0.55 ? ATK.jab(Math.min(1, (a.t - 0.55) * 4), 1) : i % 2 ? ATK.hook(k, -1) : ATK.jab(k, 1); }, tick: () => {
      if (tgt && !tgt.ko && tgt.pos.distanceTo(f.pos) < 9) { f.faceTo(tgt.pos, 0.5); const d = tgt.pos.distanceTo(f.pos); if (d > 3.2) { f.vel.x = f.fwd(_a).x * 20; f.vel.z = _a.z * 20; } else { f.vel.x *= 0.3; f.vel.z *= 0.3; } } else { f.vel.x *= 0.5; f.vel.z *= 0.5; }
    }, ev });
  },
  sf_lance(f) { // Bolt Lance: a lightning spear straight through everyone in a line
    const g = f.game; f.aimAtTarget(80);
    f.act({ name: "sf_lance", dur: 0.55, anim: (u, a) => (a.t < 0.2 ? ATK.charge(a.t / 0.2) : ATK.throw ? ATK.throw(Math.min(1, (a.t - 0.2) * 4)) : ATK.point()), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.22, (ff) => {
      const from = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5), dir = ff.fwd(V()), end = from.clone().addScaledVector(dir, 75);
      g.fx.bolt(from, end, { color: VOLT, width: 0.6, dur: 0.35, segs: 14, jag: 0.8 }); g.fx.bolt(from, end, { color: WHITE, width: 0.2, dur: 0.3, segs: 6, jag: 0.4 }); g.sfx3("zap", from); g.sfx3("sonic", from);
      for (const e of ff.enemies()) { const c = e.chestV(V()), al = V().subVectors(c, from).dot(dir); if (al > 0 && al < 75 && c.distanceTo(from.clone().addScaledVector(dir, al)) < 2.4) { sparkFx(g, c, 12); ff.applyHit(e, { dmg: 13, heavy: true, stun: 1.1, kb: dir.clone().setY(0).normalize().multiplyScalar(16).setY(10), color: VOLT }); } }
    }]] });
  },
  sf_spin(f) { // Firestorm: a spinning tornado of fire that drags people in
    T.vortex(f, { r: 18, dur: 1.4, dmg: 15, color: FIRE });
    const g = f.game; for (let k = 0; k < 7; k++) setTimeout(() => { if (f.ko) return; const a = k * 0.9, c = f.pos.clone().add(V(Math.cos(a) * 5, 2 + k * 0.6, Math.sin(a) * 5)); fireFx(g, c, 12, 1.2); }, k * 150);
  },
  sf_clap(f) { // Thunderclap: leap up, slam down, lightning strikes all around you
    const g = f.game; let landed = false;
    f.act({ name: "sf_clap", dur: 1.1, noGrav: true, anim: (u, a) => (a.t < 0.3 ? POSE.air(a.t) : ATK.slamDown ? ATK.slamDown(Math.min(1, (a.t - 0.3) * 3)) : POSE.air(a.t)), tick: (dt, a) => {
      if (a.t < 0.3) { f.vel.set(f.vel.x * 0.9, 32, f.vel.z * 0.9); f.grounded = false; }
      else if (!landed) {
        f.vel.set(0, -70, 0);
        if (f.pos.y <= ground(g, f.pos) + 0.8 || f.grounded || a.t > 0.95) {
          landed = true; f.vel.set(0, 0, 0); const c = f.pos.clone();
          g.fx.shake = Math.max(g.fx.shake, 1.1); g.sfx3("boom", c); g.fx.flash = Math.max(g.fx.flash, 0.25); g.fx.flashColor = "#fff6c0";
          for (let k = 0; k < 8; k++) { const ang = (k / 8) * Math.PI * 2; strike(g, c.clone().add(V(Math.cos(ang) * 9, 0, Math.sin(ang) * 9)), 0.45); }
          g.fx.ring(c.clone().setY(c.y + 0.5), { color: VOLT, r1: 14, dur: 0.45, normal: V(0, 1, 0) });
          if (!f.remote) g.fx.crater(c, 8, { color: FIRE });
          for (const e of f.enemies()) if (e.pos.distanceTo(c) < 13) f.applyHit(e, { dmg: 16, heavy: true, stun: 1.2, kb: away(c, e.pos).multiplyScalar(22).setY(30), color: VOLT });
          a.t = Math.max(a.t, 0.85);
        }
      } else f.vel.set(0, 0, 0);
    } });
  },
});

// Supernova Storm: a storm cloud and a burning sun overhead; lightning hits everyone again and again, then the sun comes down
ULT.stormfire = (f) => {
  const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 130).slice(0, 10);
  if (f.isPlayer) g.ui.toast("SUPERNOVA STORM", f.S.color, 2.2);
  f.invuln = 4.5; f.superArmor = 4.5; g.mood = -0.6;
  const sky = f.pos.clone().setY(f.pos.y + 45);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(11, 20, 14), new THREE.MeshBasicMaterial({ color: FIRE, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); sun.add(glow);
  sun.position.copy(sky);
  temp(g, sun, 4.4, (u, t) => { const s = Math.min(1, t * 1.5) * (1 + Math.sin(t * 12) * 0.04); sun.scale.setScalar(u > 0.85 ? s * 1.4 : s); if (u > 0.85) sun.position.lerp(f.pos, 0.18); if (Math.random() < 0.6) fireFx(g, sun.position.clone().add(V(rand(-8, 8), rand(-8, 8), rand(-8, 8))), 3, 2); });
  const cloud = () => g.fx.burst({ pos: sky.clone().add(V(rand(-30, 30), rand(4, 10), rand(-30, 30))), n: 4, cell: "smoke", alpha: true, color: 0x2a2c3a, radius: 6, speed: [1, 3], size: [10, 18], life: [1.5, 2.5], a0: 0.7 });
  for (let k = 0; k < 14; k++) setTimeout(cloud, k * 120);
  f.act({ name: "supernova", dur: 4.2, noGrav: true, anim: (u, a) => (a.t < 3.5 ? ATK.roar(Math.min(1, a.t)) : ATK.slamDown ? ATK.slamDown(Math.min(1, (a.t - 3.5) * 3)) : ATK.roar(1)), tick: (dt, a) => { f.vel.set(0, a.t < 0.6 ? 14 : 0, 0); }, ev: [
    ...[0.7, 1.1, 1.5, 1.9, 2.3, 2.7, 3.1].map((t, k) => [t, (ff) => { for (const e of foes) { if (e.ko) continue; strike(g, e.pos, 0.6); g.sfx3("zap", e.pos); ff.applyHit(e, { dmg: 4, stun: 0.6, unblockable: true, quiet: k % 2 === 1, kb: V(0, 6, 0), color: VOLT }); } g.fx.flash = Math.max(g.fx.flash, 0.15); g.fx.flashColor = "#fff6c0"; }]),
    [3.7, (ff) => { // the sun comes down
      g.fx.flash = 0.7; g.fx.flashColor = "#ffd080"; g.fx.shake = 1.8; g.sfx3("boom", ff.pos); g.mood = 0;
      for (let k = 0; k < 10; k++) fireFx(g, ff.pos.clone().add(V(rand(-14, 14), rand(1, 8), rand(-14, 14))), 18, 3);
      g.fx.ring(ff.pos.clone().setY(ff.pos.y + 1), { color: FIRE, r1: 40, dur: 0.7, normal: V(0, 1, 0) });
      if (!ff.remote) g.fx.crater(ff.pos.clone().setY(ground(g, ff.pos)), 18, { color: FIRE });
      for (const e of foes) if (!e.ko && e.pos.distanceTo(ff.pos) < 130) ff.applyHit(e, { dmg: 20, heavy: true, unblockable: true, burn: true, stun: 1.5, kb: away(ff.pos, e.pos).multiplyScalar(40).setY(40), color: FIRE });
    }],
  ], onEnd: () => { g.mood = 0; } });
};

// E: Storm Step — blink forward in a lightning flash, leaving fire behind
export function stormStep(P) {
  const g = P.game, from = P.pos.clone(), dir = (P.isPlayer ? g.camera.getWorldDirection(V()) : P.fwd(V())).setY(0).normalize();
  let to = from.clone().addScaledVector(dir, 30); to.y = Math.max(ground(g, to), P.flying ? P.pos.y : -1e9);
  P.eCd = 7; P.invuln = Math.max(P.invuln, 0.35);
  const a = from.clone().setY(from.y + 3), b = to.clone().setY(to.y + 3);
  g.fx.bolt(a, b, { color: VOLT, width: 0.5, dur: 0.4, segs: 12, jag: 1.2 }); g.fx.bolt(a, b, { color: WHITE, width: 0.15, dur: 0.3, segs: 5 });
  g.fx.ghost(P.av, VOLT, 0.5, 0.4); g.sfx3("zap", from); g.sfx3("teleport", to);
  for (let k = 0; k <= 6; k++) fireFx(g, from.clone().lerp(to, k / 6).setY(ground(g, from.clone().lerp(to, k / 6)) + 0.8), 6, 1);
  P.pos.copy(to); P.vel.set(dir.x * 20, 0, dir.z * 20); if (!P.flying) P.pos.y = ground(g, to);
  for (const e of P.enemies()) { const c = e.pos, al = V().subVectors(c, from).dot(dir); if (al > 0 && al < 32 && c.distanceTo(from.clone().addScaledVector(dir, al)) < 3.5) P.applyHit(e, { dmg: 7, stun: 0.6, burn: true, kb: V(0, 14, 0), color: VOLT }); }
  P.emit({ k: "rw", f: [Math.round(from.x * 10) / 10, Math.round(from.y * 10) / 10, Math.round(from.z * 10) / 10] });
  return true;
}

export const SF_RANGE = { sf_flare: [0, 7], sf_lance: [5, 70], sf_spin: [0, 15], sf_clap: [0, 12] };
