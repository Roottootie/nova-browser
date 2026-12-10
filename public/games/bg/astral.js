// Neon Battlegrounds — the Astral style: gravity, meteors, telekinesis, portals and a supernova.
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, GRAB_FOLLOW, release, kbFrom, V, rand, UP } from "./combat.js";

const _a = V();
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to, out = V()) => { out.subVectors(to, from).setY(0); if (out.lengthSq() < 1e-4) out.set(0, 0, 1); return out.normalize(); };
const VIOLET = 0x8f9bff, PALE = 0xbfc6ff;

// a glowing sphere we can grow and fade (the mini black hole's halo, the supernova star)
function orb(g, color, additive = true) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
  m.layers.set(1); g.scene.add(m);
  return m;
}
function dropOrb(g, m) { g.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }

// ---------------- Orbit Toss: swing them around you, then hurl ----------------
function orbitSwing(f) {
  const g = f.game; let ang = f.yaw;
  g.sfx3("vortex", f.pos);
  f.act({ name: "orbit", dur: 1.35, holdLow: true, hold: (t) => {
    const a = f.action, k = a ? Math.min(1, a.t / 1.05) : 1;
    t.pos.set(f.pos.x + Math.sin(ang) * 6, f.pos.y + 3 + Math.sin(k * Math.PI) * 4, f.pos.z + Math.cos(ang) * 6);
  }, anim: (u, a) => (a.t < 1.05 ? ATK.point() : ATK.throw((a.t - 1.05) / 0.3)), tick: (dt, a) => {
    f.vel.x *= 0.6; f.vel.z *= 0.6;
    if (a.t < 1.05) {
      ang += dt * (4 + a.t * 9); // speeds up
      const v = f.grabbing; if (v) g.fx.burst({ pos: v.chestV(V()), n: 2, cell: "star", color: 0xffffff, color2: VIOLET, speed: [0, 3], size: [1.4, 0.2], life: [0.2, 0.4], bright: 2 });
      f.yaw = ang;
    }
  }, ev: [[1.05, (ff) => {
    ff.yaw = ang; const dir = V().set(Math.sin(ang), 0, Math.cos(ang));
    const t2 = release(ff, dir.clone().multiplyScalar(85).setY(20), 9);
    if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 9, tint: VIOLET }); g.fx.ring(t2.chestV(V()), { color: PALE, r1: 10, normal: dir }); g.fx.shake = Math.max(g.fx.shake, 0.6); g.sfx3("heavy", ff.pos); }
  }]], onEnd: () => { if (f.grabbing) release(f, kbFrom(f, 30, 15), 3); } });
}
GRAB_FOLLOW.orbit = (ff) => orbitSwing(ff);

Object.assign(MOVES, {
  gwell(f) {
    const g = f.game, tgt = f.aimAtTarget(26);
    const start = f.front(2, 3), aim = tgt ? tgt.chestV(V()) : f.front(18, 3);
    const dir = V().subVectors(aim, start); const dist = Math.min(22, dir.length()); dir.normalize();
    f.act({ name: "gwell", dur: 0.45, anim: (u) => ATK.throw(u * 1.2) });
    g.sfx3("vortex", f.pos);
    const p = start.clone(), core = orb(g, 0x000000, false), halo = orb(g, VIOLET);
    core.renderOrder = 2; halo.renderOrder = 1;
    const disk = g.fx.flip("vortex", p, { size: 3, tint: VIOLET, bright: 1.3, loop: true, dur: 0.8, life: 99 });
    let T = 0, travelled = 0, tick = 0, phase = 0;
    g.projectiles.push((dt) => {
      T += dt;
      if (phase === 0) { // fly out
        const step = 45 * dt; p.addScaledVector(dir, step); travelled += step;
        const hitE = f.enemies().some((e) => e.chestV(_a).distanceTo(p) < 2.5);
        if (travelled >= dist || hitE || p.y < ground(g, p) + 1) { phase = 1; T = 0; g.fx.ring(p, { color: PALE, r1: 8, dur: 0.4 }); g.fx.flash = Math.max(g.fx.flash, 0.15); g.fx.flashColor = "#d0d4ff"; }
      } else if (phase === 1) { // pull everyone in
        const grow = Math.min(1, T * 3);
        core.scale.setScalar(1.6 * grow); halo.scale.setScalar(2.6 * grow + Math.sin(T * 30) * 0.15); halo.material.opacity = 0.55;
        if (disk) disk.mat.uniforms.uScale.value.setScalar(3 + 7 * grow);
        g.fx.burst({ pos: p, n: 3, cell: "star", color: 0xffffff, color2: VIOLET, radius: 9, speed: [-14, -6], size: [1.4, 0.2], life: [0.3, 0.6], bright: 2 });
        if (Math.random() < dt * 20) g.fx.burst({ pos: p, n: 2, cell: "smoke", alpha: true, color: 0x2a2850, radius: 10, speed: [-10, -4], size: [3, 1], life: [0.5, 0.9], a0: 0.6 });
        tick -= dt;
        if (tick <= 0) {
          tick = 0.15;
          for (const e of f.enemies()) {
            _a.subVectors(p, e.chestV(V())); const d = _a.length();
            if (d < 16 && d > 0.5) { _a.normalize(); f.applyHit(e, { dmg: 0.9, stun: 0.45, kb: _a.clone().multiplyScalar(Math.min(20, d * 2.2)), sound: "hit", quiet: true, color: VIOLET }); }
          }
        }
        if (T > 1.6) { // collapse
          phase = 2;
          g.fx.flip("explosion2", p, { size: 12, tint: VIOLET }); g.fx.ring(p, { color: 0xffffff, r1: 14, dur: 0.45 }); g.fx.ring(p, { color: VIOLET, r1: 20, dur: 0.6 });
          g.fx.shake = Math.max(g.fx.shake, 0.7); g.fx.distort = Math.max(g.fx.distort, 0.8); g.sfx3("boom", p);
          for (const e of f.enemies()) { const d = e.chestV(V()).distanceTo(p); if (d < 7) f.applyHit(e, { dmg: 8, heavy: true, stun: 1, kb: away(p, e.pos).multiplyScalar(14).setY(42) }); }
        }
      }
      core.position.copy(p); halo.position.copy(p); if (disk) disk.mesh.position.copy(p);
      if (phase === 2 || T > 4 || f.ko) { dropOrb(g, core); dropOrb(g, halo); if (disk) disk.life = Math.max(0.001, disk.t); return false; } // the swirl fades out
      return true;
    });
  },

  starfall(f) {
    const g = f.game, tgt = f.aimAtTarget(45);
    const aim = tgt ? tgt.pos.clone() : f.front(22, 0); aim.y = ground(g, aim);
    f.act({ name: "starfall", dur: 0.7, anim: () => ATK.point(), ev: [[0.15, () => { g.fx.flip("constel", f.chestV(V()).setY(f.pos.y + 7), { size: 7, tint: VIOLET }); g.sfx3("vortex", f.pos); }]] });
    g.fx.ring(aim.clone().setY(aim.y + 0.3), { color: VIOLET, r0: 1, r1: 9, dur: 1.1 }); // warning circle
    for (let k = 0; k < 4; k++) {
      const spot = k === 0 ? aim.clone() : aim.clone().add(V().set(rand(-6, 6), 0, rand(-6, 6))); spot.y = ground(g, spot);
      const p = spot.clone().add(V().set(rand(-25, 25), 130, rand(-25, 25))), vel = V().subVectors(spot, p).normalize().multiplyScalar(190);
      const rock = orb(g, 0xfff0e0); rock.scale.setScalar(1.3);
      let T = -0.35 - k * 0.22;
      g.projectiles.push((dt) => {
        T += dt;
        if (T < 0) { rock.visible = false; return true; }
        rock.visible = true;
        p.addScaledVector(vel, dt); rock.position.copy(p);
        g.fx.burst({ pos: p, n: 3, cell: "flame", color: 0xffffff, color2: VIOLET, speed: [0, 3], size: [3.5, 0.5], life: [0.2, 0.4], bright: 1.8 });
        if (p.y <= ground(g, p) + 1 || T > 2) {
          const hp = p.clone(); hp.y = ground(g, hp);
          if (!f.remote) g.fx.crater(hp, 7, { color: VIOLET });
          g.fx.flip("explosion", hp.clone().setY(hp.y + 2), { size: 10, tint: PALE }); g.fx.light(hp.clone().setY(hp.y + 4), 0x9aa4ff, 120, 0.3, 50);
          g.fx.shake = Math.max(g.fx.shake, 0.5); g.sfx3("crater", hp);
          for (const e of f.enemies()) if (e.pos.distanceTo(hp) < 6.5) f.applyHit(e, { dmg: 6, heavy: true, stun: 0.9, kb: away(hp, e.pos).multiplyScalar(14).setY(32) });
          dropOrb(g, rock); return false;
        }
        return true;
      });
    }
  },

  orbit(f) {
    const g = f.game;
    // telekinesis: grab the nearest enemy in front of you from range
    const fw = f.fwd(V());
    const t = f.enemies().filter((e) => { _a.subVectors(e.pos, f.pos); const d = _a.length(); _a.y = 0; _a.normalize(); return d < 16 && fw.dot(_a) > 0.4 && !e.ko; }).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos))[0];
    f.act({ name: "orbit", dur: 0.35, anim: () => ATK.point(), ev: [[0.12, (ff) => {
      if (!t || ff.remote) return;
      g.fx.bolt(ff.chestV(V()), t.chestV(V()), { color: PALE, width: 0.08, dur: 0.2, segs: 6 });
      ff.applyHit(t, { dmg: 3, grab: true, stun: 9 });
      if (ff.grabbing) { ff.emit({ k: "gk", m: "orbit", t: ff.grabbing.key }); orbitSwing(ff); }
    }]] });
    if (!t && f.isPlayer) g.ui.toast("No one in front of you", "#9aa4ff", 0.8);
  },

  warp(f) {
    const g = f.game, tgt = f.aimAtTarget(34);
    const from = f.pos.clone(), dir = tgt ? away(f.pos, tgt.pos) : f.fwd(V());
    let dest = tgt ? tgt.pos.clone().addScaledVector(dir, -4) : f.pos.clone().addScaledVector(dir, 30);
    if (dest.distanceTo(from) > 32) dest = from.clone().addScaledVector(dir, 30);
    dest.y = f.flying ? f.pos.y : Math.max(ground(g, dest), f.grounded ? -Infinity : f.pos.y);
    const gate = (p) => { g.fx.ring(p.clone().setY(p.y + 3), { color: VIOLET, r0: 0.5, r1: 3.5, normal: dir, dur: 0.6, width: 0.2 }); g.fx.flip("vortex", p.clone().setY(p.y + 3), { size: 6, tint: VIOLET, bright: 1.2, dur: 0.6 }); };
    gate(from);
    f.invuln = Math.max(f.invuln, 0.4);
    f.act({ name: "warp", dur: 0.55, noGrav: true, anim: (u, a) => (a.t < 0.2 ? POSE.dash({ x: 0, z: 1 }) : ATK.slamDown(Math.min(1, (a.t - 0.2) * 3))), tick: () => f.vel.multiplyScalar(0.5), ev: [
      [0.15, (ff) => {
        g.fx.ghost(ff.av, VIOLET, 0.4);
        ff.pos.copy(dest); if (tgt) ff.faceTo(tgt.pos);
        gate(dest); g.sfx3("teleport", ff.pos);
      }],
      [0.3, (ff) => {
        const p = ff.pos.clone();
        g.fx.ring(p.clone().setY(p.y + 0.5), { color: PALE, r1: 12, dur: 0.4 }); g.fx.flip("explosion2", p.clone().setY(p.y + 2), { size: 9, tint: VIOLET });
        g.fx.burst({ pos: p.clone().setY(p.y + 1), n: 18, cell: "star", color: 0xffffff, color2: VIOLET, ring: 0.3, speed: [10, 24], size: [1.6, 0.2], life: [0.3, 0.6], bright: 2 });
        g.fx.shake = Math.max(g.fx.shake, 0.5); g.sfx3("boom", p);
        for (const e of ff.enemies()) { const d = e.pos.distanceTo(p); if (d < 8) ff.applyHit(e, { dmg: 5, heavy: true, stun: 0.8, kb: away(p, e.pos).multiplyScalar(36).setY(18) }); }
      }],
    ] });
  },
});

// ---------------- Supernova ----------------
ULT.astral = (f) => {
  const g = f.game;
  if (f.isPlayer) g.ui.toast("SUPERNOVA", f.S.color, 1.6);
  f.invuln = 3; f.superArmor = 3;
  g.sfx3("vortex", f.pos); g.mood = -0.7;
  const star = orb(g, 0xdfe2ff), corona = orb(g, VIOLET);
  let tick = 0, done = false;
  const cleanup = () => { if (!done) { done = true; dropOrb(g, star); dropOrb(g, corona); g.mood = 0; } };
  f.act({ name: "supernova", dur: 2.4, noGrav: true, anim: (u, a) => (a.t < 1.9 ? POSE.hover(a.t) : ATK.roar(1)), tick: (dt, a) => {
    if (a.t < 0.5) f.vel.set(0, 40, 0); else f.vel.multiplyScalar(0.8);
    const c = f.chestV(V()); c.y += 7; // the star swells above your head
    if (a.t < 1.9) {
      const k = Math.min(1, a.t / 1.8);
      star.scale.setScalar(0.8 + k * 2.6); corona.scale.setScalar(1.6 + k * 4.4 + Math.sin(a.t * 40) * 0.2); corona.material.opacity = 0.18 + k * 0.22; star.material.opacity = 0.75;
      star.position.copy(c); corona.position.copy(c);
      g.fx.burst({ pos: c, n: 4, cell: "star", color: 0xffffff, color2: VIOLET, radius: 30, speed: [-40, -18], size: [2, 0.3], life: [0.4, 0.8], bright: 2 });
      if (a.t > 0.5) {
        tick -= dt;
        if (tick <= 0) { // drag everyone toward the star
          tick = 0.15;
          for (const e of f.enemies()) { _a.subVectors(c, e.chestV(V())); const d = _a.length(); if (d < 45 && d > 3) { _a.normalize(); f.applyHit(e, { dmg: 0.8, stun: 0.5, kb: _a.clone().multiplyScalar(Math.min(26, d * 1.2)), sound: "hit", quiet: true, unblockable: true, ignoreInvuln: true, color: VIOLET }); } }
        }
      }
    } else if (!done) {
      cleanup();
      g.fx.flip("explosion", c, { size: 44, tint: 0xd8dcff, bright: 1.4 }); g.fx.kaboom(c, 20);
      for (let k = 0; k < 4; k++) setTimeout(() => g.fx.ring(c, { color: k % 2 ? VIOLET : 0xffffff, r1: 40 + k * 16, dur: 0.9 }), k * 100);
      g.fx.flash = 0.85; g.fx.flashColor = "#e8eaff"; g.fx.shake = 1.8; g.fx.distort = 1.5; g.fx.light(c, 0xb0b8ff, 320, 1.2, 160);
      g.sfx3("boom", c);
      const gp = c.clone(); gp.y = ground(g, gp);
      if (!f.remote && c.y - gp.y < 40) g.fx.crater(gp, 22, { color: VIOLET });
      if (g.destruct) g.destruct.blast(c, 36, 80);
      for (const e of f.enemies()) { const d = e.chestV(V()).distanceTo(c); if (d < 50) f.applyHit(e, { dmg: 32 * (1 - d / 65), heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.4, kb: away(c, e.pos).multiplyScalar(70 * (1 - d / 60)).setY(40) }); }
    }
  }, onEnd: cleanup });
};
