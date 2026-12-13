// Neon Battlegrounds — Umbra: a secret dark-energy style (code-only). An original style; no characters copied.
// Passive: Dark Energy — hits drain a bit of health back to you, and 1 in 5 hits fills them with Dread (blinded + slowed).
// E: Dark Barrier — a sphere of dark energy that blocks every hit for 2.5s and throws attackers back.
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, A3, rand } from "./combat.js";
import { T } from "./tiers.js";
import { temp } from "./asc3.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V();
const RED = 0xd0213f, DEEP = 0x8a0f2a, HOT = 0xff4a6a, WHITE = 0xffffff, SMOKE = 0x14040a;
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const dark = (g, p, n = 10, r = 1, size = [3, 6]) => g.fx.burst({ pos: p, n, cell: "smoke", alpha: true, color: SMOKE, color2: 0x000000, radius: r, speed: [2, 7], size, life: [0.4, 0.9], a0: 0.85 });
const glint = (g, p, n = 8) => g.fx.burst({ pos: p, n, cell: "spark4", color: WHITE, color2: RED, speed: [6, 16], size: [1.6, 0.2], life: [0.15, 0.35], bright: 2.2 });
const tendril = (g, from, to, w = 0.35) => { g.fx.bolt(from, to, { color: RED, width: w, dur: 0.45, segs: 10, jag: 1.1 }); g.fx.bolt(from, to, { color: HOT, width: w * 0.35, dur: 0.35, segs: 6, jag: 0.5 }); };

// ---------------------------------------------------------------- passive (runs where the hit is decided)
A3.umHit = (f, t, s, dmg) => {
  const g = f.game; if (s._um || t.ko) return;
  if (!f.remote) f.hp = Math.min(f.maxHp, f.hp + dmg * 0.1); // dark energy drains life back
  if (Math.random() < 0.2 || s.dread) { t.blindT = Math.max(t.blindT || 0, 0.6); t.slowT = Math.max(t.slowT || 0, 1.2); dark(g, t.chestV(V()), 8, 0.8, [2, 4]); }
};

// ---------------------------------------------------------------- E: Dark Barrier
const shields = new Map(); // fighter -> mesh
function shieldMesh(f) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 16), new THREE.MeshBasicMaterial({ color: 0x1a0008, transparent: true, opacity: 0.5, depthWrite: false }));
  const rim = new THREE.Mesh(new THREE.SphereGeometry(3.55, 24, 16), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.35, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.add(rim); m.layers.enable(1); rim.layers.enable(1); f.game.scene.add(m); return m;
}
function raise(f, dur = 2.5) {
  const g = f.game; f.umShield = dur;
  if (!shields.has(f)) shields.set(f, shieldMesh(f));
  g.fx.ring(f.chestV(V()), { color: RED, r1: 7, dur: 0.4 }); dark(g, f.chestV(V()), 14, 1.5); g.sfx3("teleport", f.pos);
}
export function darkBarrier(P) {
  raise(P); P.eCd = 10; P.emit({ k: "ub" });
  return true;
}
A3.umDefend = (t, src, s) => { // someone hits a raised barrier: nothing gets through, and they get thrown back
  if (!(t.umShield > 0)) return false;
  const g = t.game, p = t.chestV(V()).addScaledVector(away(t.pos, src.pos), 2.5);
  glint(g, p, 10); g.sfx3("block", p);
  const m = shields.get(t); if (m) m.scale.setScalar(1.15);
  if (!s._um && !src.ko && src.pos.distanceTo(t.pos) < 12) t.applyHit(src, { dmg: 5, stun: 0.6, _um: true, quiet: true, kb: away(t.pos, src.pos).multiplyScalar(26).setY(12), color: RED });
  return true;
};
A3.umNet = (f, d) => { if (d.k === "ub") raise(f); };
A3.umTick = (g, dt) => {
  for (const [f, m] of shields) {
    f.umShield = (f.umShield || 0) - dt;
    if (f.umShield <= 0 || f.ko || !g.fighters.includes(f)) { g.scene.remove(m); m.geometry.dispose(); shields.delete(f); f.umShield = 0; continue; }
    m.position.copy(f.chestV(_a)); m.scale.lerp(V(1, 1, 1), Math.min(1, dt * 8));
    m.material.opacity = 0.42 + Math.sin(g.time * 9) * 0.06 * (f.umShield < 0.6 ? 3 : 1);
    if (Math.random() < 0.3) dark(g, m.position.clone().add(V(rand(-3, 3), rand(-2, 3), rand(-3, 3))), 1, 0.5, [1.5, 3]);
  }
};
A3.umClear = (g) => { for (const m of shields.values()) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); } shields.clear(); };

// ---------------------------------------------------------------- moves
Object.assign(MOVES, {
  um_orbs(f) { // Dark Orbs: five orbs of dark energy that hunt down whoever you're facing
    const g = f.game; f.aimAtTarget(60); dark(g, f.front(1.5, 3), 8, 0.6, [2, 3.5]);
    T.bolts(f, { n: 5, dmg: 6, r: 3.5, speed: 75, homing: 1.3, spread: 0.45, size: 1.4, color: RED, dread: true });
  },
  um_grasp(f) { // Grasping Dark: tendrils burst out of the ground under them and drag them to you
    const g = f.game, tgt = f.aimAtTarget(45) || f.nearestEnemy(45);
    const spot = (tgt && !tgt.ko && tgt.pos.distanceTo(f.pos) < 45 ? tgt.pos : f.front(18, 0)).clone();
    spot.y = ground(g, spot); dark(g, spot.clone().setY(spot.y + 0.5), 14, 2.5, [3, 5]); g.fx.ring(spot.clone().setY(spot.y + 0.3), { color: RED, r1: 6, dur: 0.5, normal: V(0, 1, 0) });
    f.act({ name: "um_grasp", dur: 0.75, anim: (u, a) => (a.t < 0.3 ? ATK.charge(a.t / 0.3) : ATK.grab ? ATK.grab(1 - Math.min(1, (a.t - 0.3) * 2.5)) : ATK.point()), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.32, (ff) => {
      for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2, b = spot.clone().add(V(Math.cos(an) * 2.5, 0, Math.sin(an) * 2.5)); tendril(g, b, b.clone().add(V(rand(-1, 1), 7 + rand(0, 3), rand(-1, 1))), 0.4); }
      g.sfx3("boom", spot);
      for (const e of ff.enemies()) if (e.pos.distanceTo(spot) < 6.5) { const pull = V().subVectors(ff.pos, e.pos).setY(0); const d = pull.length(); pull.normalize().multiplyScalar(Math.min(38, d * 1.6)).setY(14); ff.applyHit(e, { dmg: 10, stun: 1.3, snare: 0.4, kb: pull, color: RED, dread: true }); }
    }]] });
  },
  um_spear(f) { // Umbral Spear: gather dark energy, then hurl a spear straight through everyone in a line
    const g = f.game; f.aimAtTarget(90);
    f.act({ name: "um_spear", dur: 0.75, anim: (u, a) => (a.t < 0.35 ? ATK.charge(a.t / 0.35) : ATK.throw ? ATK.throw(Math.min(1, (a.t - 0.35) * 4)) : ATK.point()), tick: (dt, a) => { f.vel.x *= 0.4; f.vel.z *= 0.4; if (a.t < 0.35 && Math.random() < 0.6) dark(g, f.front(1.2, 3.4), 2, 0.3, [1.5, 2.5]); }, ev: [[0.36, (ff) => {
      const from = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5), dir = ff.fwd(V()), end = from.clone().addScaledVector(dir, 85);
      g.fx.bolt(from, end, { color: RED, width: 1.0, dur: 0.45, segs: 8, jag: 0.25 }); g.fx.bolt(from, end, { color: WHITE, width: 0.25, dur: 0.35, segs: 4, jag: 0.1 });
      for (let k = 1; k <= 8; k++) dark(g, from.clone().lerp(end, k / 8), 3, 0.8, [2.5, 4]);
      g.sfx3("sonic", from); g.sfx3("boom", end);
      for (const e of ff.enemies()) { const c = e.chestV(V()), al = V().subVectors(c, from).dot(dir); if (al > 0 && al < 85 && c.distanceTo(from.clone().addScaledVector(dir, al)) < 2.6) { glint(g, c, 12); ff.applyHit(e, { dmg: 15, heavy: true, stun: 1.2, kb: dir.clone().setY(0).normalize().multiplyScalar(22).setY(12), color: RED }); } }
    }]] });
  },
  um_pulse(f) { // Night Pulse: dark energy gathers around you and bursts out, blinding everyone close
    const g = f.game;
    f.act({ name: "um_pulse", dur: 0.8, anim: (u, a) => (a.t < 0.4 ? ATK.crouch ? ATK.crouch(a.t / 0.4) : ATK.charge(a.t / 0.4) : ATK.roar(Math.min(1, (a.t - 0.4) * 3))), tick: (dt, a) => { f.vel.x *= 0.3; f.vel.z *= 0.3; if (a.t < 0.4) dark(g, f.chestV(V()).add(V(rand(-4, 4), rand(-2, 3), rand(-4, 4))), 2, 0.5, [2, 3.5]); }, ev: [[0.42, (ff) => {
      const c = ff.chestV(V()); g.fx.flip("explosion2", c, { size: 14, tint: RED }); dark(g, c, 30, 4, [5, 9]);
      g.fx.ring(ff.pos.clone().setY(ff.pos.y + 0.6), { color: RED, r1: 16, dur: 0.5, normal: V(0, 1, 0) }); g.fx.ring(c, { color: HOT, r1: 12, dur: 0.4 });
      g.sfx3("boom", c); if (ff.isPlayer) g.fx.shake = Math.max(g.fx.shake, 0.7);
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 14) ff.applyHit(e, { dmg: 14, heavy: true, stun: 1, blind: 1.2, kb: away(ff.pos, e.pos).multiplyScalar(26).setY(22), color: RED });
    }]] });
  },
});

// Total Eclipse: rise up, a black sun forms overhead and drags everyone up into it, then it collapses in a huge blast
ULT.umbra = (f) => {
  const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 120).slice(0, 10);
  if (f.isPlayer) g.ui.toast("TOTAL ECLIPSE", f.S.color, 2.2);
  f.invuln = 4.8; f.superArmor = 4.8; g.mood = -1;
  const sky = f.pos.clone().setY(f.pos.y + 32);
  const core = new THREE.Mesh(new THREE.SphereGeometry(6, 28, 18), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  const corona = new THREE.Mesh(new THREE.SphereGeometry(7.4, 28, 18), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.55, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  core.add(corona); core.position.copy(sky);
  temp(g, core, 4.6, (u, t) => {
    const s = Math.min(1, t * 1.2) * (1 + Math.sin(t * 14) * 0.03) * (u > 0.82 ? Math.max(0.05, 1 - (u - 0.82) * 5) : 1); core.scale.setScalar(s);
    corona.material.opacity = 0.45 + Math.sin(t * 20) * 0.1;
    if (Math.random() < 0.5) dark(g, core.position.clone().add(V(rand(-9, 9), rand(-9, 9), rand(-9, 9))), 2, 2, [5, 9]);
  });
  f.act({ name: "eclipse", dur: 4.5, noGrav: true, anim: (u, a) => (a.t < 3.7 ? ATK.roar(Math.min(1, a.t)) : ATK.slamDown ? ATK.slamDown(Math.min(1, (a.t - 3.7) * 3)) : ATK.roar(1)), tick: (dt, a) => {
    f.vel.set(0, a.t < 0.7 ? 12 : 0, 0);
    if (a.t > 0.8 && a.t < 3.6 && !f.remote) for (const e of foes) { if (e.ko || e.remote) continue; const to = V().subVectors(sky, e.pos), d = to.length(); if (d > 7) e.vel.copy(to.normalize().multiplyScalar(Math.min(30, d * 1.4))); else e.vel.multiplyScalar(0.5); e.stun = Math.max(e.stun, 0.3); e.grounded = false; }
  }, ev: [
    ...[1.0, 1.4, 1.8, 2.2, 2.6, 3.0, 3.4].map((t, k) => [t, (ff) => { for (const e of foes) { if (e.ko) continue; tendril(g, sky, e.chestV(V()), 0.3); ff.applyHit(e, { dmg: 3.5, stun: 0.5, unblockable: true, quiet: k % 2 === 1, kb: V(0, 2, 0), color: RED, _um: k % 2 === 1 }); } }]),
    [3.8, (ff) => { // the black sun collapses
      g.fx.flash = 0.8; g.fx.flashColor = "#ff3050"; g.fx.shake = 2; g.sfx3("boom", sky); g.mood = 0;
      g.fx.flip("explosion2", sky, { size: 40, tint: RED }); dark(g, sky, 60, 14, [10, 18]);
      g.fx.ring(sky, { color: RED, r1: 50, dur: 0.8 }); g.fx.ring(ff.pos.clone().setY(ff.pos.y + 1), { color: HOT, r1: 45, dur: 0.8, normal: V(0, 1, 0) });
      if (!ff.remote) g.fx.crater(ff.pos.clone().setY(ground(g, ff.pos)), 16, { color: DEEP });
      for (const e of foes) if (!e.ko && e.pos.distanceTo(sky) < 60) ff.applyHit(e, { dmg: 22, heavy: true, unblockable: true, stun: 1.5, blind: 1.5, kb: away(sky, e.pos).multiplyScalar(45).setY(-30), color: RED });
    }],
  ], onEnd: () => { g.mood = 0; } });
};

export const UM_RANGE = { um_orbs: [5, 55], um_grasp: [8, 40], um_spear: [8, 80], um_pulse: [0, 12] };
