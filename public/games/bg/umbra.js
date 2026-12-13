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
  if (!f.remote) f.hp = Math.min(f.maxHp, f.hp + dmg * (f.asc3 ? 0.2 : 0.1)); // dark energy drains life back (Dread Sovereign: 20%)
  if (Math.random() < (f.asc3 ? 0.35 : 0.2) || s.dread) { t.blindT = Math.max(t.blindT || 0, 0.6); t.slowT = Math.max(t.slowT || 0, 1.2); dark(g, t.chestV(V()), 8, 0.8, [2, 4]); }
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
  raise(P, P.asc3 ? 3.5 : 2.5); P.eCd = P.asc3 ? 7 : 10; P.emit({ k: "ub", d: P.asc3 ? 3.5 : 2.5 });
  return true;
}
A3.umDefend = (t, src, s) => { // someone hits a raised barrier: nothing gets through, and they get thrown back
  if (!(t.umShield > 0)) return false;
  const g = t.game, p = t.chestV(V()).addScaledVector(away(t.pos, src.pos), 2.5);
  glint(g, p, 10); g.sfx3("block", p);
  const m = shields.get(t); if (m) m.scale.setScalar(1.15);
  if (!s._um && !src.ko && src.pos.distanceTo(t.pos) < 12) t.applyHit(src, { dmg: t.asc3 ? 10 : 5, stun: t.asc3 ? 0.9 : 0.6, _um: true, quiet: true, kb: away(t.pos, src.pos).multiplyScalar(26).setY(12), color: RED });
  return true;
};
A3.umNet = (f, d) => { if (d.k === "ub") raise(f, Math.min(4, +d.d || 2.5)); };
const domains = [];
A3.umTick = (g, dt) => {
  for (const f of g.fighters) { // Dread Sovereign: an aura of dark energy drains everyone close
    if (!f.asc3 || f.style !== "umbra" || f.ko || f.remote) continue;
    f._umAura = (f._umAura || 0) - dt; if (f._umAura > 0) continue; f._umAura = 0.5;
    let n = 0; for (const e of f.enemies()) if (!e.ko && e.pos.distanceTo(f.pos) < 9) { n++; f.applyHit(e, { dmg: 1.5, stun: 0.1, quiet: true, _um: true, kb: V(0, 0.01, 0), color: RED }); }
    if (n) f.hp = Math.min(f.maxHp, f.hp + n * 0.8);
    if (g.isNear(f.pos, 120)) dark(g, f.pos.clone().add(V(rand(-6, 6), 0.5, rand(-6, 6))), 2, 1.5, [2, 4]);
  }
  for (let i = domains.length - 1; i >= 0; i--) {
    const d = domains[i]; d.t += dt;
    if (d.t > d.dur || !g.fighters.includes(d.f)) { g.scene.remove(d.mesh); d.mesh.geometry.dispose(); domains.splice(i, 1); continue; }
    const u = d.t / d.dur; d.mesh.scale.setScalar(Math.min(1, d.t * 4) * (u > 0.9 ? 1 - (u - 0.9) * 10 : 1) + 0.001);
    if (Math.random() < 0.5) dark(g, d.c.clone().add(V(rand(-d.r, d.r), rand(0, 6), rand(-d.r, d.r))), 2, 1, [3, 5]);
    d.tick -= dt; if (d.tick > 0 || d.f.ko) continue; d.tick = 0.5;
    let n = 0; for (const e of d.f.enemies()) if (!e.ko && e.pos.distanceTo(d.c) < d.r) { n++; e.slowT = Math.max(e.slowT || 0, 0.8); d.f.applyHit(e, { dmg: 3.5, stun: 0.25, quiet: n > 1, _um: true, kb: V().subVectors(d.c, e.pos).setY(0).normalize().multiplyScalar(4).setY(2), color: RED }); }
    if (n && !d.f.remote) d.f.hp = Math.min(d.f.maxHp, d.f.hp + 2 * n);
  }
  for (const [f, m] of shields) {
    f.umShield = (f.umShield || 0) - dt;
    if (f.umShield <= 0 || f.ko || !g.fighters.includes(f)) { g.scene.remove(m); m.geometry.dispose(); shields.delete(f); f.umShield = 0; continue; }
    m.position.copy(f.chestV(_a)); m.scale.lerp(V(1, 1, 1), Math.min(1, dt * 8));
    m.material.opacity = 0.42 + Math.sin(g.time * 9) * 0.06 * (f.umShield < 0.6 ? 3 : 1);
    if (Math.random() < 0.3) dark(g, m.position.clone().add(V(rand(-3, 3), rand(-2, 3), rand(-3, 3))), 1, 0.5, [1.5, 3]);
  }
};
A3.umClear = (g) => { for (const m of shields.values()) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); } shields.clear(); for (const d of domains) { if (d.mesh.parent) d.mesh.parent.remove(d.mesh); d.mesh.geometry.dispose(); } domains.length = 0; };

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

// Total Eclipse (and the ascended Endless Night): rise up, a black sun forms overhead and drags everyone up into it,
// then it collapses in a huge blast
function eclipse(f, o) {
  const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < o.range).slice(0, 12);
  if (f.isPlayer) g.ui.toast(o.name, f.S.color, 2.2);
  f.invuln = o.dur + 0.3; f.superArmor = o.dur + 0.3; g.mood = -1;
  const sky = f.pos.clone().setY(f.pos.y + o.height);
  const core = new THREE.Mesh(new THREE.SphereGeometry(o.size, 28, 18), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  const corona = new THREE.Mesh(new THREE.SphereGeometry(o.size * 1.23, 28, 18), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.55, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  core.add(corona); core.position.copy(sky);
  const end = o.ticks[o.ticks.length - 1] + 0.4;
  temp(g, core, o.dur + 0.1, (u, t) => {
    const s = Math.min(1, t * 1.2) * (1 + Math.sin(t * 14) * 0.03) * (t > end ? Math.max(0.05, 1 - (t - end) * 4) : 1); core.scale.setScalar(s);
    corona.material.opacity = 0.45 + Math.sin(t * 20) * 0.1;
    if (Math.random() < 0.5) dark(g, core.position.clone().add(V(rand(-1.5, 1.5) * o.size, rand(-1.5, 1.5) * o.size, rand(-1.5, 1.5) * o.size)), 2, 2, [5, 9]);
  });
  const pullEnd = end - 0.2;
  f.act({ name: "eclipse", dur: o.dur, noGrav: true, anim: (u, a) => (a.t < end ? ATK.roar(Math.min(1, a.t)) : ATK.slamDown ? ATK.slamDown(Math.min(1, (a.t - end) * 3)) : ATK.roar(1)), tick: (dt, a) => {
    f.vel.set(0, a.t < 0.7 ? 12 : 0, 0);
    if (a.t > 0.8 && a.t < pullEnd && !f.remote) for (const e of foes) { if (e.ko || e.remote) continue; const to = V().subVectors(sky, e.pos), d = to.length(); if (d > o.size + 1) e.vel.copy(to.normalize().multiplyScalar(Math.min(o.pull, d * 1.4))); else e.vel.multiplyScalar(0.5); e.stun = Math.max(e.stun, 0.3); e.grounded = false; }
  }, ev: [
    ...o.ticks.map((t, k) => [t, (ff) => { for (const e of foes) { if (e.ko) continue; tendril(g, sky, e.chestV(V()), 0.3); ff.applyHit(e, { dmg: o.tickDmg, stun: 0.5, unblockable: true, quiet: k % 2 === 1, kb: V(0, 2, 0), color: RED, _um: k % 2 === 1 }); } }]),
    [end, (ff) => { // the black sun collapses
      g.fx.flash = 0.8; g.fx.flashColor = "#ff3050"; g.fx.shake = 2; g.sfx3("boom", sky); g.mood = 0;
      g.fx.flip("explosion2", sky, { size: o.size * 6.5, tint: RED }); dark(g, sky, 60, o.size * 2.3, [10, 18]);
      g.fx.ring(sky, { color: RED, r1: o.size * 8, dur: 0.8 }); g.fx.ring(ff.pos.clone().setY(ff.pos.y + 1), { color: HOT, r1: o.size * 7.5, dur: 0.8, normal: V(0, 1, 0) });
      if (!ff.remote) g.fx.crater(ff.pos.clone().setY(ground(g, ff.pos)), o.size * 2.6, { color: DEEP });
      for (const e of foes) if (!e.ko && e.pos.distanceTo(sky) < o.range * 0.5) ff.applyHit(e, { dmg: o.final, heavy: true, unblockable: true, stun: 1.5, blind: o.blind, kb: away(sky, e.pos).multiplyScalar(45).setY(-30), color: RED });
    }],
  ], onEnd: () => { g.mood = 0; } });
}
ULT.umbra = (f) => eclipse(f, { name: "TOTAL ECLIPSE", range: 120, height: 32, size: 6, pull: 30, dur: 4.5, ticks: [1.0, 1.4, 1.8, 2.2, 2.6, 3.0, 3.4], tickDmg: 3.5, final: 22, blind: 1.5 });
// Dread Sovereign's ult: a black sun twice the size, a longer pull, and a much bigger collapse
ULT.umbraAsc3 = (f) => eclipse(f, { name: "ENDLESS NIGHT", range: 170, height: 42, size: 10, pull: 45, dur: 5.2, ticks: [0.9, 1.25, 1.6, 1.95, 2.3, 2.65, 3.0, 3.35, 3.7, 4.05], tickDmg: 4.5, final: 32, blind: 2.5 });

// ---------------------------------------------------------------- Dread Sovereign (Ascension, code-only) moves
Object.assign(MOVES, {
  us_orbs(f) { // Abyss Orbs: nine big orbs that hunt
    const g = f.game; f.aimAtTarget(70); dark(g, f.front(1.5, 3), 12, 1, [2.5, 4]);
    T.bolts(f, { n: 9, dmg: 6.5, r: 4.5, speed: 85, homing: 1.6, spread: 0.7, size: 1.7, color: RED });
  },
  us_hands(f) { // Hands of the Abyss: tendrils grab up to four people at once and drag them all to you
    const g = f.game; f.aimAtTarget(50);
    const foes = f.enemies().filter((e) => !e.ko && e.pos.distanceTo(f.pos) < 50).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 4);
    const spots = foes.map((e) => e.pos.clone().setY(ground(g, e.pos))); if (!spots.length) spots.push(f.front(18, 0).setY(ground(g, f.front(18, 0))));
    for (const sp of spots) { dark(g, sp.clone().setY(sp.y + 0.5), 12, 2.5, [3, 5]); g.fx.ring(sp.clone().setY(sp.y + 0.3), { color: RED, r1: 7, dur: 0.5, normal: V(0, 1, 0) }); }
    f.act({ name: "us_hands", dur: 0.8, anim: (u, a) => (a.t < 0.3 ? ATK.charge(a.t / 0.3) : ATK.grab(1 - Math.min(1, (a.t - 0.3) * 2.5))), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.3, (ff) => {
      g.sfx3("boom", ff.pos);
      for (const sp of spots) for (let k = 0; k < 7; k++) { const an = (k / 7) * Math.PI * 2, b = sp.clone().add(V(Math.cos(an) * 3, 0, Math.sin(an) * 3)); tendril(g, b, b.clone().add(V(rand(-1, 1), 9 + rand(0, 4), rand(-1, 1))), 0.5); }
      for (const e of ff.enemies()) if (spots.some((sp) => e.pos.distanceTo(sp) < 7.5)) { const pull = V().subVectors(ff.pos, e.pos).setY(0), d = pull.length(); pull.normalize().multiplyScalar(Math.min(45, d * 1.7)).setY(15); ff.applyHit(e, { dmg: 13, stun: 1.5, snare: 0.5, kb: pull, color: RED, dread: true }); }
    }]] });
  },
  us_spears(f) { // Sovereign Spears: three spears of dark energy in a fan, through everyone
    const g = f.game; f.aimAtTarget(100);
    f.act({ name: "us_spears", dur: 0.75, anim: (u, a) => (a.t < 0.3 ? ATK.charge(a.t / 0.3) : ATK.throw(Math.min(1, (a.t - 0.3) * 4))), tick: (dt, a) => { f.vel.x *= 0.4; f.vel.z *= 0.4; if (a.t < 0.3 && Math.random() < 0.7) dark(g, f.front(1.2, 3.4), 2, 0.4, [1.5, 2.5]); }, ev: [[0.31, (ff) => {
      const from = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5), hit = new Set(); g.sfx3("sonic", from);
      for (const off of [-0.2, 0, 0.2]) {
        const dir = ff.fwd(V()).applyAxisAngle(V(0, 1, 0), off), end = from.clone().addScaledVector(dir, 95);
        g.fx.bolt(from, end, { color: RED, width: 1.0, dur: 0.45, segs: 8, jag: 0.25 }); g.fx.bolt(from, end, { color: WHITE, width: 0.25, dur: 0.35, segs: 4, jag: 0.1 });
        for (let k = 2; k <= 8; k += 2) dark(g, from.clone().lerp(end, k / 8), 3, 0.8, [2.5, 4]);
        for (const e of ff.enemies()) { if (hit.has(e)) continue; const c = e.chestV(V()), al = V().subVectors(c, from).dot(dir); if (al > 0 && al < 95 && c.distanceTo(from.clone().addScaledVector(dir, al)) < 2.8) { hit.add(e); glint(g, c, 12); ff.applyHit(e, { dmg: 17, heavy: true, stun: 1.3, kb: dir.clone().setY(0).normalize().multiplyScalar(24).setY(12), color: RED }); } }
      }
    }]] });
  },
  us_domain(f) { // Dark Dominion: a dome of dark energy; everyone inside is slowed and drained, and you heal
    const g = f.game, c = f.pos.clone(); c.y = ground(g, c); const r = 22;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a0008, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    const rim = new THREE.Mesh(new THREE.SphereGeometry(r * 1.01, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.3, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    mesh.add(rim); mesh.position.copy(c); mesh.scale.setScalar(0.001); g.scene.add(mesh);
    domains.push({ f, c, r, mesh, t: 0, dur: 4.5, tick: 0.3 });
    g.fx.ring(c.clone().setY(c.y + 0.4), { color: RED, r1: r, dur: 0.6, normal: V(0, 1, 0) }); g.sfx3("boom", c); dark(g, c.clone().setY(c.y + 2), 30, 8, [5, 9]);
    f.act({ name: "us_domain", dur: 0.5, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
  },
});

export const UM_RANGE = { um_orbs: [5, 55], um_grasp: [8, 40], um_spear: [8, 80], um_pulse: [0, 12], us_orbs: [5, 65], us_hands: [6, 45], us_spears: [8, 90], us_domain: [0, 18] };
