// Neon Battlegrounds — the ascended movesets (Sovereign, Champion, Apex, Wraith, Tempest).
// Each style's ascension is unlocked by finishing its task; see ASCENSIONS in config.js.
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, GRAB_FOLLOW, grabAttempt, release, kbFrom, timeStopUlt, V, rand, clamp, UP } from "./combat.js";

const _a = V(), _c = V();
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to, out = V()) => { out.subVectors(to, from).setY(0); if (out.lengthSq() < 1e-4) out.set(0, 0, 1); return out.normalize(); };
const flat = (d) => { const v = d.clone().setY(0); if (v.lengthSq() < 1e-4) v.set(0, 0, 1); return v.normalize(); };
// hit test along the whole path covered this frame, so very fast moves can't skip past someone
function sweepHit(f, dir, dist, radius, spec, set) {
  let n = 0;
  for (let s = 0; s <= dist + 0.01; s += 2) { n += f.hitSphere(f.front(2.4).addScaledVector(dir, -s), radius, spec, set); if (n || f.grabbing) break; }
  return n;
}

// draw an afterimage of a fighter standing somewhere else (clones, afterimage strikes)
function ghostAt(f, p, yaw, color, dur, op = 0.45) {
  const r = f.av.root, op0 = r.position.clone(), or = r.rotation.clone();
  r.position.copy(p); r.rotation.set(0.35, yaw, 0, "YXZ");
  f.game.fx.ghost(f.av, color, dur, op);
  r.position.copy(op0); r.rotation.copy(or); r.updateMatrixWorld(true);
}

// ====================== SOVEREIGN (Powerhouse) ======================
function lariatCarry(f, dir) {
  const g = f.game, d = dir.clone(); if (d.y < -0.1) d.y = -0.1; d.normalize();
  f.act({ name: "lariat", dur: 1.05, noGrav: true, anim: (u, a) => (a.t < 0.8 ? ATK.grab(1) : ATK.throw((a.t - 0.8) / 0.25)), tick: (dt, a) => {
    if (a.t < 0.8) {
      f.vel.copy(d).multiplyScalar(115); f.yaw = Math.atan2(d.x, d.z);
      if (Math.random() < dt * 40) g.fx.burst({ pos: f.front(2, 1.5), n: 3, cell: "smoke", alpha: true, color: 0x8a86a0, speed: [4, 12], size: [2, 5], life: [0.4, 0.8], a0: 0.6 });
    } else f.vel.multiplyScalar(0.8);
  }, ev: [[0.8, (ff) => {
    const t2 = release(ff, flat(d).multiplyScalar(70).setY(-90), 11);
    if (t2) { t2.tumble = true; t2.slamDmg = true; g.fx.flip("bighit", t2.chestV(V()), { size: 11, tint: 0xff3046 }); g.fx.shake = Math.max(g.fx.shake, 0.9); }
    g.sfx3("heavy", ff.pos);
  }]], onEnd: () => { if (f.grabbing) release(f, V().set(0, -40, 0), 4); f.vel.multiplyScalar(0.3); } });
}
GRAB_FOLLOW.lariat = (ff) => lariatCarry(ff, ff.fwd(V()));

Object.assign(MOVES, {
  lariat(f) {
    const g = f.game, tgt = f.aimAtTarget(45);
    let dir = f.fwd(V());
    if (f.flying) dir = tgt ? V().subVectors(tgt.chestV(V()), f.chestV(V())).normalize() : (f.in.aim && !f.remote ? f.in.aim.clone().normalize() : dir);
    else if (tgt) { const d = V().subVectors(tgt.pos, f.pos); dir.set(d.x, clamp(d.y * 0.05, -0.2, 0.4), d.z).normalize(); }
    f.act({ name: "lariat", dur: 0.95, noGrav: true, anim: (u, a) => (a.t < 0.18 ? ATK.crouch(0) : ATK.meteor(0)), ev: [[0.18, () => {
      g.sfx3("whoosh", f.pos); g.fx.ring(f.chestV(V()), { color: 0xffc040, r1: 7, normal: dir, dur: 0.3 });
    }]], tick: (dt, a) => {
      if (a.t < 0.18) { f.vel.multiplyScalar(0.7); return; }
      f.yaw = Math.atan2(dir.x, dir.z); f.vel.copy(dir).multiplyScalar(135);
      if (Math.random() < dt * 60) g.fx.burst({ pos: f.chestV(_c), n: 2, cell: "flame", color: 0xff3040, color2: 0xffc040, speed: [0, 3], size: [3, 0.5], life: [0.15, 0.3], bright: 1.6 });
      if (f.remote) return;
      sweepHit(f, dir, 135 * dt, 3, { dmg: 6, grab: true, stun: 9, fx: (p) => { g.fx.flip("explosion2", p, { size: 9 }); g.fx.shake = Math.max(g.fx.shake, 0.6); } }, a.set || (a.set = new Set()));
      if (f.grabbing) { f.emit({ k: "gk", m: "lariat", t: f.grabbing.key }); lariatCarry(f, dir); }
    }, onEnd: () => { if (!f.grabbing) f.vel.multiplyScalar(0.25); } });
  },

  orbital(f) {
    const g = f.game;
    grabAttempt(f, "orbital", (ff) => {
      g.sfx3("whoosh", ff.pos);
      let phase = 0, p1 = 0;
      ff.act({ name: "orbital", dur: 5, noGrav: true, anim: (u, a) => (phase < 2 ? POSE.fly(a.t) : ATK.meteor(0)), tick: (dt, a) => {
        if (phase === 0) {
          ff.vel.set(0, 170, 0);
          if (Math.random() < dt * 50) g.fx.burst({ pos: ff.pos, n: 2, cell: "trace", color: 0xffc040, dir: V().set(0, -1, 0), spread: 0.1, speed: [10, 25], size: [3, 1], life: [0.2, 0.3], bright: 1.6 });
          if (a.t > 1.1) { phase = 1; p1 = a.t; }
        } else if (phase === 1) {
          ff.vel.multiplyScalar(0.7);
          if (a.t - p1 > 0.2) { phase = 2; g.sfx3("whoosh", ff.pos); g.fx.ring(ff.chestV(V()), { color: 0xffc040, r1: 12, dur: 0.4 }); }
        } else {
          ff.vel.set(0, -230, 0);
          if (Math.random() < dt * 70) g.fx.burst({ pos: ff.chestV(_c), n: 3, cell: "flame", color: 0xff3040, color2: 0xffc040, speed: [0, 4], size: [4, 0.8], life: [0.2, 0.35], bright: 1.8 });
          const gy = ground(g, ff.pos);
          if (ff.pos.y - gy < 4 || ff.grounded) {
            const p = ff.pos.clone().setY(gy);
            if (!ff.remote) g.fx.crater(p, 20, { color: 0xff3046 });
            g.fx.flip("explosion", p.clone().setY(p.y + 5), { size: 22 }); g.fx.kaboom(p.clone().setY(p.y + 8), 12);
            g.fx.shake = 1.4; g.fx.flash = 0.45; g.fx.flashColor = "#ffc0a0"; g.fx.distort = 1.1; g.sfx3("boom", p); g.sfx3("crater", p);
            const t2 = release(ff, kbFrom(ff, 20, 45), 18);
            for (const e of ff.enemies()) if (e !== t2 && e.pos.distanceTo(p) < 16) ff.applyHit(e, { dmg: 8, heavy: true, stun: 1, kb: away(p, e.pos).multiplyScalar(40).setY(25) });
            ff.vel.set(0, 20, 0); ff.endAction();
          }
        }
      }, onEnd: () => { if (ff.grabbing) release(ff, V().set(0, -60, 0), 6); } });
    });
  },

  gravity(f) {
    const g = f.game;
    let c = null;
    f.act({ name: "gravity", dur: 1.15, anim: (u, a) => (a.t < 0.35 ? ATK.crouch(0) : ATK.slamDown(Math.min(1, (a.t - 0.35) * 3))), tick: (dt, a) => {
      f.vel.x *= 0.7; f.vel.z *= 0.7;
      if (a.t < 0.35) g.fx.burst({ pos: f.chestV(_c), n: 2, cell: "magic", color: 0xff3046, radius: 4, speed: [-8, -3], size: [1.5, 0.2], life: [0.2, 0.3], bright: 2 });
    }, ev: [
      [0.42, (ff) => {
        c = ff.pos.clone().setY(ground(g, ff.pos));
        g.fx.crater(c, 16, { color: 0xffc040 }); g.fx.flip("explosion2", c.clone().setY(c.y + 2), { size: 16, tint: 0xffa040 });
        g.fx.shake = Math.max(g.fx.shake, 1.2); g.fx.distort = 1.2; g.sfx3("crater", c);
        for (let k = 0; k < 3; k++) g.fx.ring(c.clone().setY(c.y + 0.5 + k), { color: 0xffc040, r0: 30 - k * 5, r1: 1, dur: 0.4 }); // the pull
        for (const e of ff.enemies()) {
          const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z);
          if (d < 30 && Math.abs(e.pos.y - c.y) < 18) ff.applyHit(e, { dmg: 8, heavy: true, stun: 1.1, kb: away(e.pos, c).multiplyScalar(Math.min(40, d * 1.7)).setY(-10) });
        }
      }],
      [0.8, (ff) => {
        if (!c) return;
        for (let k = 0; k < 3; k++) g.fx.ring(c.clone().setY(c.y + 0.6 + k * 1.2), { color: k ? 0xffc040 : 0xffffff, r1: 18 + k * 6, dur: 0.5 });
        g.fx.burst({ pos: c.clone().setY(c.y + 1), n: 30, cell: "smoke", alpha: true, color: 0xa09080, ring: 0.3, speed: [15, 35], size: [3, 6], life: [0.5, 1], a0: 0.6 });
        g.fx.shake = Math.max(g.fx.shake, 0.9); g.sfx3("boom", c);
        if (g.destruct) g.destruct.blast(c.clone().setY(c.y + 3), 16, 50);
        for (const e of ff.enemies()) { const d = e.pos.distanceTo(c); if (d < 16) ff.applyHit(e, { dmg: 5, heavy: true, stun: 1, kb: away(c, e.pos).multiplyScalar(48).setY(28) }); }
      }],
    ] });
  },

  fists(f) {
    const g = f.game;
    f.aimAtTarget(16);
    const dir = f.fwd(V());
    if (f.flying && f.in.aim && !f.remote) dir.copy(f.in.aim).normalize();
    const ev = [];
    for (let k = 0; k < 14; k++) ev.push([0.05 + k * 0.06, (ff) => {
      ff.hitSphere(ff.front(2.9), 2.6, { dmg: 1.1, stun: 0.5, kb: flat(dir).multiplyScalar(6), magnet: true, sound: "hit" }, new Set());
      g.fx.burst({ pos: ff.front(2.6), n: 2, cell: "trace", color: 0xffc040, dir: flat(dir), spread: 0.35, speed: [6, 14], size: [2, 0.4], life: [0.1, 0.2], bright: 1.6 });
    }]);
    ev.push([0.95, (ff) => ff.hitSphere(ff.front(2.9), 2.9, { dmg: 8, heavy: true, stun: 1.1, kb: flat(dir).multiplyScalar(95).setY(18), fx: (p) => { g.fx.flip("explosion2", p, { size: 11, tint: 0xffa040 }); g.fx.ring(p, { color: 0xffffff, r1: 12, normal: flat(dir) }); g.fx.fovKick = 6; g.fx.shake = Math.max(g.fx.shake, 0.8); } }, new Set())]);
    g.sfx3("swing", f.pos);
    f.act({ name: "fists", dur: 1.15, noGrav: f.flying, anim: (u, a) => (a.t < 0.9 ? ATK.barrage(a.t * 1.3) : ATK.heavy((a.t - 0.9) / 0.25, 1)), tick: (dt, a) => {
      f.yaw = Math.atan2(dir.x, dir.z);
      if (a.t < 0.9) { f.vel.set(dir.x * 30, f.flying ? dir.y * 30 : f.vel.y, dir.z * 30); } else f.vel.multiplyScalar(0.7);
    }, ev });
  },
});

ULT.powerhouseAsc = (f) => {
  const g = f.game; let target = null, aimP = null;
  f.invuln = 4.5; f.superArmor = 4.5;
  if (f.isPlayer) g.ui.toast("WORLDBREAKER", f.S.color, 1.6);
  g.sfx3("whoosh", f.pos);
  f.act({ name: "worldbreaker", dur: 5, noGrav: true, anim: (u, a) => (a.t < 1.4 ? POSE.fly(a.t) : a.t < 1.9 ? POSE.hover(a.t) : ATK.meteor(0)), tick: (dt, a) => {
    if (a.t < 1.4) { f.vel.set(0, 240, 0); g.fx.burst({ pos: f.pos, n: 3, cell: "flame", color: 0xff2030, color2: 0xffc040, speed: [0, 5], size: [5, 0.8], life: [0.2, 0.4], bright: 1.8 }); return; }
    if (a.t < 1.9) {
      f.vel.multiplyScalar(0.8);
      if (!aimP) { target = f.nearestEnemy(260); aimP = target ? target.pos.clone() : f.front(40, 0); aimP.y = ground(g, aimP); g.mood = -0.6; }
      f.faceTo(aimP);
      g.fx.burst({ pos: f.chestV(V()), n: 3, cell: "magic", color: 0xffc040, radius: 4, speed: [-10, -4], size: [2, 0.3], life: [0.2, 0.3], bright: 2 });
      return;
    }
    if (target && !target.ko) { aimP.x += (target.pos.x - aimP.x) * dt * 2; aimP.z += (target.pos.z - aimP.z) * dt * 2; aimP.y = ground(g, aimP); }
    _a.subVectors(aimP, f.pos).normalize(); f.vel.copy(_a).multiplyScalar(330); f.yaw = Math.atan2(_a.x, _a.z);
    if (Math.random() < dt * 90) g.fx.burst({ pos: f.chestV(_c), n: 3, cell: "flame", color: 0xff2030, color2: 0xffd040, speed: [0, 4], size: [6, 1], life: [0.2, 0.4], bright: 1.8 });
    if (f.pos.y - ground(g, f.pos) < 3 || f.pos.distanceTo(aimP) < 4) {
      const p = f.pos.clone(); p.y = ground(g, p);
      g.mood = 0;
      if (!f.remote) {
        g.fx.crater(p, 30, { color: 0xff3046, stay: 16 });
        for (let k = 0; k < 6; k++) { const an = (k / 6) * Math.PI * 2, q = V().set(p.x + Math.cos(an) * 24, 0, p.z + Math.sin(an) * 24); q.y = ground(g, q); setTimeout(() => g.fx.crater(q, 15, { color: 0xffc040 }), 80 + k * 60); }
      }
      g.fx.flip("explosion", p.clone().setY(p.y + 8), { size: 40, bright: 1.3 }); g.fx.flip("magma", p.clone().setY(p.y + 4), { size: 34, bright: 1.2 });
      g.fx.kaboom(p.clone().setY(p.y + 16), 22);
      for (let k = 0; k < 4; k++) setTimeout(() => g.fx.ring(p.clone().setY(p.y + 0.5), { color: k % 2 ? 0xffc040 : 0xff3046, r1: 40 + k * 15, dur: 0.9 }), k * 110);
      g.fx.shake = 2; g.fx.distort = 1.6; g.fx.flash = 0.8; g.fx.flashColor = "#ffd0a0"; g.fx.light(p.clone().setY(p.y + 6), 0xff5030, 320, 1.4, 160);
      g.sfx3("boom", p); g.sfx3("crater", p);
      if (g.destruct) g.destruct.blast(p.clone().setY(p.y + 4), 40, 90);
      for (const e of f.enemies()) { const d = e.pos.distanceTo(p); if (d < 50) f.applyHit(e, { dmg: 38 * (1 - d / 75), heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.6, kb: away(p, e.pos).multiplyScalar(90 * (1 - d / 70)).setY(45) }); }
      f.vel.set(0, 25, 0); f.endAction();
    }
  }, onEnd: () => { g.mood = 0; } });
};

// ====================== CHAMPION (Brawler) ======================
function parryCombo(f, att) {
  const g = f.game;
  g.sfx3("counter", f.pos); g.fx.flash = 0.45; g.fx.flashColor = "#bffff0"; g.fx.impactFrame();
  if (f.isPlayer) g.ui.toast("PERFECT PARRY", f.S.color, 1);
  if (!att.remote) { att.stun = 2.2; if (att.action) att.endAction(); att.vel.set(0, 0, 0); }
  f.invuln = 1.6;
  const ev = [];
  for (let k = 0; k < 6; k++) ev.push([0.08 + k * 0.14, (ff) => {
    if (att.ko) return;
    const ang = ff.yaw + (k % 2 ? 0.6 : -0.6);
    ff.pos.set(att.pos.x - Math.sin(ang) * 2.4, att.pos.y, att.pos.z - Math.cos(ang) * 2.4); ff.faceTo(att.pos);
    ff.applyHit(att, { dmg: 2.2, stun: 2, unblockable: true, kb: V().set(0, 0.5, 0), sound: k % 2 ? "hit" : "heavy" });
    g.fx.flip(k % 2 ? "impact" : "smallhit", att.chestV(V()), { size: 6, tint: 0x9ffff0 });
  }]);
  ev.push([1.0, (ff) => { if (!att.ko) { ff.faceTo(att.pos); ff.applyHit(att, { dmg: 9, heavy: true, unblockable: true, stun: 1, kb: kbFrom(ff, 30, 55), fx: (p) => { g.fx.flip("explosion2", p, { size: 11, tint: 0x3dffc8 }); g.fx.shake = Math.max(g.fx.shake, 1); } }); } }]);
  f.act({ name: "parryCombo", dur: 1.2, noGrav: true, anim: (u, a) => (a.fired % 2 ? ATK.jab((a.t * 7) % 1, 1) : ATK.hook((a.t * 7) % 1, -1)), tick: () => f.vel.set(0, 0, 0), ev });
}

Object.assign(MOVES, {
  jet(f) {
    const g = f.game;
    f.aimAtTarget(10);
    let victim = null;
    f.act({ name: "jet", dur: 1.25, noGrav: true, anim: (u, a) => (a.t < 0.4 ? ATK.uppercut(a.t * 2.5) : a.t < 0.8 ? POSE.air(30) : ATK.slamDown((a.t - 0.8) * 2.2)), tick: (dt, a) => {
      if (a.t < 0.2) { f.fwd(_a); f.vel.set(_a.x * 20, 0, _a.z * 20); }
      else if (a.t < 0.75) { if (victim) f.vel.y *= 0.96; else if (a.t > 0.35) f.endAction(); }
      else f.vel.set(0, Math.min(f.vel.y, 0), 0);
    }, ev: [
      [0.2, (ff) => {
        const set = new Set();
        const n = ff.hitSphere(ff.front(2.6), 2.6, { dmg: 8, heavy: true, stun: 1.4, kb: V().set(0, 72, 0), fx: (p) => { g.fx.flip("wheel", p, { size: 8, tint: 0x3dffc8 }); g.fx.ring(p, { color: 0x9ffff0, r1: 8 }); } }, set);
        if (n || ff.remote) { victim = [...set][0] || ff.nearestEnemy(8); if (victim) { ff.vel.set(0, 74, 0); g.sfx3("whoosh", ff.pos); } }
      }],
      [0.78, (ff) => {
        if (!victim || victim.ko) return;
        g.fx.ghost(ff.av, 0x3dffc8, 0.3);
        ff.pos.copy(victim.pos).setY(victim.pos.y + 3.2); ff.faceTo(victim.pos);
        ff.applyHit(victim, { dmg: 9, heavy: true, stun: 1, kb: V().set(0, -120, 0), fx: (p) => { g.fx.flip("explosion2", p, { size: 10, tint: 0x3dffc8 }); g.fx.shake = Math.max(g.fx.shake, 0.8); } });
        if (!victim.remote) victim.slamDmg = true;
      }],
    ] });
  },

  hurricane(f) {
    const g = f.game;
    f.aimAtTarget(14);
    const ev = [];
    for (let k = 0; k < 7; k++) ev.push([0.08 + k * 0.11, (ff) => ff.hitSphere(ff.front(1.8, 2.2), 3.6, { dmg: 1.6, stun: 0.5, kb: ff.fwd(V()).multiplyScalar(6).setY(3), magnet: true, sound: "hit" }, new Set())]);
    ev.push([0.95, (ff) => ff.hitSphere(ff.front(2.4, 2.4), 3.6, { dmg: 6, heavy: true, stun: 1, kb: kbFrom(ff, 52, 18), fx: (p) => g.fx.flip("explosion", p, { size: 8, tint: 0x3dffc8 }) }, new Set())]);
    g.fx.flip("wheel", f.pos.clone().setY(f.pos.y + 2.4), { size: 9, tint: 0x3dffc8, bright: 1.1, flat: f.fwd(V()), dur: 1.0, follow: f, off: V().set(0, 2.4, 0) });
    g.sfx3("whoosh", f.pos);
    f.act({ name: "hurricane", dur: 1.1, noGrav: !f.grounded, anim: (u) => ATK.spin(u), tick: (dt, a) => {
      if (a.t < 0.95) { f.fwd(_a); f.vel.x = _a.x * 26; f.vel.z = _a.z * 26; if (Math.random() < dt * 25) g.fx.ghost(f.av, 0x3dffc8, 0.2, 0.3); }
      else { f.vel.x *= 0.7; f.vel.z *= 0.7; }
    }, ev });
  },

  cross(f) {
    const g = f.game;
    f.aimAtTarget(20);
    f.act({ name: "cross", dur: 0.75, anim: (u, a) => ATK.heavy(Math.min(1, a.t * 1.6), 1), tick: (dt, a) => {
      if (a.t < 0.2) { f.fwd(_a); f.vel.x = _a.x * 30; f.vel.z = _a.z * 30; } else { f.vel.x *= 0.7; f.vel.z *= 0.7; }
    }, ev: [[0.3, (ff) => {
      const fw = ff.fwd(V()), p = ff.front(3, 2.9);
      g.sfx3("clap", p); g.fx.shake = Math.max(g.fx.shake, 0.9); g.fx.distort = 1; g.fx.fovKick = 6; g.fx.impactFrame();
      g.fx.ring(p, { color: 0xffffff, r1: 10, normal: fw, dur: 0.35 }); g.fx.ring(ff.front(9, 2.9), { color: 0x9ffff0, r1: 15, normal: fw, dur: 0.5 }); g.fx.ring(ff.front(16, 2.9), { color: 0x3dffc8, r1: 19, normal: fw, dur: 0.6 });
      g.fx.flip("chords", ff.front(8, 3), { size: 14, tint: 0xbfffee, rot: 0 });
      g.fx.burst({ pos: ff.front(4, 2), n: 30, cell: "smoke", alpha: true, color: 0xb0c8c0, dir: fw, spread: 0.35, speed: [20, 50], size: [3, 6], life: [0.4, 0.9], a0: 0.5 });
      if (g.destruct) g.destruct.blast(ff.front(12, 3), 10, 55, fw);
      for (const e of ff.enemies()) {
        _a.subVectors(e.pos, ff.pos); const d = _a.length(); _a.y = 0; _a.normalize();
        if (d < 24 && fw.dot(_a) > 0.55 && Math.abs(e.pos.y - ff.pos.y) < 10) ff.applyHit(e, { dmg: 12 * (1 - d / 48), heavy: true, guardBreak: true, stun: 1.2, kb: _a.clone().multiplyScalar(62 * (1 - d / 40)).setY(16) });
      }
    }]] });
  },

  parry(f) {
    const g = f.game;
    f.counterT = 0.5; f.counterFn = (att) => parryCombo(f, att);
    g.fx.flip("shield", f.chestV(V()), { size: 5, tint: 0x3dffc8, dur: 0.5, loop: true, life: 0.45, follow: f, off: V().set(0, 2.9, 0) });
    f.act({ name: "counterStance", dur: 0.5, anim: (t) => ATK.counter(t), onEnd: () => { f.counterT = 0; f.counterFn = null; } });
  },
});

ULT.brawlerAsc = (f) => {
  const g = f.game, t = f.nearestEnemy(16);
  if (!t) { f.ultUsed = false; if (f.isPlayer) g.ui.toast("Get closer to someone first"); return; }
  if (f.isPlayer) g.ui.toast("TITLE FIGHT", f.S.color, 1.5);
  f.invuln = 3.6; if (!f.remote && !t.remote) { t.stun = 3.6; t.action = null; t.blocking = false; }
  const c = t.pos.clone();
  for (let k = 0; k < 3; k++) g.fx.ring(c.clone().setY(c.y + 0.4 + k * 1.3), { color: 0x3dffc8, r0: 9, r1: 9.5, dur: 3, width: 0.06 }); // the ring
  const ev = [];
  for (let k = 0; k < 18; k++) ev.push([0.1 + k * 0.14, (ff) => {
    if (t.ko) return;
    const ang = k * 2.1 + rand(-0.4, 0.4);
    g.fx.ghost(ff.av, 0x3dffc8, 0.3);
    ff.pos.set(t.pos.x + Math.sin(ang) * 2.6, t.pos.y, t.pos.z + Math.cos(ang) * 2.6); ff.faceTo(t.pos);
    if (!t.remote && !ff.remote) { t.pos.y = Math.max(t.pos.y, ground(g, t.pos) + 1 + k * 0.2); t.vel.set(0, 0, 0); }
    ff.applyHit(t, { dmg: 1.4, stun: 3, unblockable: true, ignoreInvuln: true, kb: V().set(0, 0.5, 0), sound: k % 3 ? "hit" : "heavy" });
    g.fx.flip(k % 2 ? "impact" : "smallhit", t.chestV(V()), { size: 6, tint: 0x9ffff0 });
  }]);
  ev.push([2.75, (ff) => {
    if (t.ko) return;
    ff.faceTo(t.pos);
    ff.applyHit(t, { dmg: 11, heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.2, kb: kbFrom(ff, 6, 110), fx: (p) => { g.fx.flip("explosion2", p, { size: 15, tint: 0x3dffc8 }); g.fx.kaboom(p.clone().setY(p.y + 4), 11); g.fx.beam(t.pos.clone(), 0x3dffc8, { r: 5, height: 320, dur: 1.1, bright: 1.4 }); g.fx.shake = 1.4; g.fx.flash = 0.55; g.fx.flashColor = "#c0fff0"; g.fx.distort = 1; } });
  }]);
  f.act({ name: "titlefight", dur: 3.2, noGrav: true, anim: (u, a) => (a.t < 2.65 ? ((a.fired % 3 === 0) ? ATK.hook((a.t * 7) % 1, 1) : (a.fired % 3 === 1) ? ATK.kick((a.t * 7) % 1) : ATK.jab((a.t * 7) % 1, -1)) : ATK.uppercut((a.t - 2.65) / 0.45)), tick: () => { f.vel.set(0, 0, 0); if (!t.ko && !f.remote && !t.remote && f.action && f.action.t < 2.7) t.vel.set(0, 0, 0); }, ev });
};

// ====================== APEX (Berserker) ======================
function maul(f) {
  const g = f.game;
  const ev = [];
  for (let k = 0; k < 5; k++) ev.push([0.1 + k * 0.16, (ff) => { const t = ff.grabbing; if (!t) return; ff.applyHit(t, { dmg: 2.2, stun: 9, unblockable: true, sound: "heavy" }); t.grabbedBy = ff; g.fx.burst({ pos: t.pos.clone().setY(t.pos.y + 0.8), n: 4, cell: "slash", color: 0xff4060, speed: [0, 1], size: [4, 3], life: [0.12, 0.2], bright: 2, spin: 0 }); }]);
  ev.push([0.95, (ff) => { const t2 = release(ff, kbFrom(ff, 48, 22), 6); if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 9, tint: 0xff4060 }); g.fx.shake = Math.max(g.fx.shake, 0.7); } }]);
  f.act({ name: "maul", dur: 1.15, holdLow: true, anim: (u, a) => (a.t < 0.9 ? ATK.barrage(a.t) : ATK.kick((a.t - 0.9) / 0.25)), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev });
}
GRAB_FOLLOW.pounce = (ff) => maul(ff);

Object.assign(MOVES, {
  pounce(f) {
    const g = f.game, tgt = f.nearestEnemy(32, 0.2) || f.aimAtTarget(32);
    const T = 0.55; let vx, vz;
    if (tgt) { f.faceTo(tgt.pos); vx = (tgt.pos.x - f.pos.x) / T; vz = (tgt.pos.z - f.pos.z) / T; const s = Math.hypot(vx, vz); if (s > 65) { vx *= 65 / s; vz *= 65 / s; } }
    else { f.fwd(_a); vx = _a.x * 30; vz = _a.z * 30; }
    f.vel.set(vx, 26, vz); f.grounded = false; f.pos.y += 0.2;
    g.sfx3("roar", f.pos);
    f.act({ name: "pounce", dur: 1.4, lockMove: true, anim: () => POSE.air(f.vel.y), tick: (dt, a) => {
      if (f.remote || a.t < 0.08) return;
      const e = f.nearestEnemy(3.8);
      if (e) {
        f.hitSphere(e.chestV(V()), 2, { dmg: 3, grab: true, stun: 9, ignoreInvuln: false }, new Set());
        if (f.grabbing) { f.emit({ k: "gk", m: "pounce", t: f.grabbing.key }); g.sfx3("heavy", f.pos); maul(f); return; }
      }
      if (f.grounded) { g.fx.dust(f.pos, 10, 1.4, 0.5); g.fx.ring(f.pos.clone().setY(f.pos.y + 0.3), { color: 0xff4060, r1: 7, dur: 0.35 }); f.endAction(); }
    } });
  },

  split(f) {
    const g = f.game;
    f.aimAtTarget(30);
    const fw = f.fwd(V()), start = f.pos.clone(), hit = new Set();
    f.act({ name: "split", dur: 1.0, anim: (u, a) => ATK.slamDown(Math.min(1, a.t * 2.5)), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.32, (ff) => {
      g.sfx3("crater", ff.pos); g.fx.shake = Math.max(g.fx.shake, 1);
      for (let k = 0; k < 8; k++) setTimeout(() => {
        const p = start.clone().addScaledVector(fw, 5 + k * 5.5); p.y = ground(g, p);
        if (!ff.remote) g.fx.crater(p, 6.5 + k * 0.3, { color: 0xff2a55 });
        g.fx.flip("explosion", p.clone().setY(p.y + 2), { size: 7, tint: 0xff6080 }); g.fx.rocksBurst(p, 6, 22);
        for (const e of ff.enemies()) if (!hit.has(e) && e.pos.distanceTo(p) < 5.5) { hit.add(e); ff.applyHit(e, { dmg: 9, heavy: true, stun: 1.1, kb: fw.clone().multiplyScalar(10).setY(52) }); }
      }, k * 55);
    }]] });
  },

  whirl(f) {
    const g = f.game; let tick = 0;
    g.fx.flip("wheel", f.pos.clone().setY(f.pos.y + 2.6), { size: 15, tint: 0xff2a55, bright: 1.1, flat: UP, dur: 1.4, follow: f, off: V().set(0, 2.6, 0) });
    g.sfx3("whoosh", f.pos);
    f.act({ name: "whirl", dur: 1.45, lockMove: false, moveMul: 1.15, anim: (u) => ATK.spin(u * 1.4), tick: (dt, a) => {
      if (a.t > 1.25) return;
      if (Math.random() < dt * 30) g.fx.burst({ pos: f.chestV(_c), n: 2, cell: "twirl", color: 0xff2a55, radius: 5, speed: [0, 2], size: [3, 0.5], life: [0.2, 0.4], bright: 1.5 });
      tick -= dt;
      if (tick <= 0) {
        tick = 0.12;
        for (const e of f.enemies()) { _a.subVectors(f.pos, e.pos); const d = Math.hypot(_a.x, _a.z); if (d < 10 && Math.abs(e.pos.y - f.pos.y) < 6) { _a.y = 0; _a.normalize(); f.applyHit(e, { dmg: 1.6, stun: 0.45, kb: _a.clone().multiplyScalar(Math.min(18, d * 2.4)).setY(3), sound: "hit" }); } }
      }
    }, ev: [[1.3, (ff) => {
      g.fx.flip("explosion2", ff.chestV(V()), { size: 13, tint: 0xff4060 }); g.fx.shake = Math.max(g.fx.shake, 0.7); g.sfx3("boom", ff.pos);
      for (const e of ff.enemies()) { const d = e.pos.distanceTo(ff.pos); if (d < 7) ff.applyHit(e, { dmg: 7, heavy: true, stun: 0.9, kb: away(ff.pos, e.pos).multiplyScalar(46).setY(16) }); }
    }]] });
  },

  rend(f) {
    const g = f.game;
    grabAttempt(f, "rend", (ff) => {
      let side = 1;
      const ev = [];
      for (let k = 0; k < 3; k++) ev.push([0.2 + k * 0.3, (fx) => {
        const t = fx.grabbing; if (!t) return;
        side = k % 2 ? 1 : -1;
        const p = fx.pos.clone().addScaledVector(fx.right(V()), side * 3); p.y = ground(g, p);
        if (!fx.remote) g.fx.crater(p, 6, { color: 0xff2a55 });
        g.fx.flip("explosion", p.clone().setY(p.y + 1.5), { size: 7, tint: 0xff6080 }); g.sfx3("crater", p); g.fx.shake = Math.max(g.fx.shake, 0.7);
        fx.applyHit(t, { dmg: 4, stun: 9, unblockable: true, sound: "heavy" }); t.grabbedBy = fx;
      }]);
      ev.push([1.15, (fx) => { const t2 = release(fx, kbFrom(fx, 72, 26), 8); if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 10, tint: 0xff4060 }); g.fx.shake = Math.max(g.fx.shake, 0.8); g.sfx3("boom", fx.pos); } }]);
      ff.act({ name: "rend", dur: 1.4, holdLow: true, hold: (t) => { // smash them into the ground on alternating sides
        const a = ff.action, lift = a && a.t < 1.1 ? Math.max(0, 1 - (((a.t - 0.05) % 0.3) / 0.3) * 1.6) * 3.5 : 3;
        t.pos.copy(ff.pos).addScaledVector(ff.right(V()), side * 3); t.pos.y = ground(g, t.pos) + 0.3 + lift;
      }, anim: (u, a) => (a.t < 1.1 ? ATK.slamDown(((a.t - 0.05) % 0.3) / 0.3) : ATK.throw((a.t - 1.1) / 0.3)), tick: () => { ff.vel.x *= 0.7; ff.vel.z *= 0.7; }, ev });
    });
  },
});

ULT.berserkerAsc = (f) => {
  const g = f.game;
  if (f.isPlayer) g.ui.toast("EXTINCTION", f.S.color, 1.5);
  f.superArmor = 3.5; f.invuln = 0.6;
  g.sfx3("roar", f.pos);
  const tgt = f.nearestEnemy(60), T = 1.3; let vx = 0, vz = 0;
  if (tgt) { vx = (tgt.pos.x - f.pos.x) / T; vz = (tgt.pos.z - f.pos.z) / T; const s = Math.hypot(vx, vz); if (s > 50) { vx *= 50 / s; vz *= 50 / s; } f.faceTo(tgt.pos); }
  f.act({ name: "extinction", dur: 0.5, noGrav: true, anim: (t) => ATK.roar(t), ev: [[0.45, (ff) => {
    ff.vel.set(vx, 75, vz); ff.grounded = false; ff.pos.y += 0.3;
    ff.act({ name: "extinction", dur: 4, anim: () => (ff.vel.y > 0 ? POSE.air(ff.vel.y) : ATK.slamDown(0.45)), tick: (dt, a) => {
      if (ff.vel.y < 0) ff.vel.y -= 90 * dt;
      if (a.t > 0.15 && ff.grounded) {
        const p = ff.pos.clone();
        if (!ff.remote) {
          g.fx.crater(p, 26, { color: 0xff2a55, stay: 14 });
          for (let k = 0; k < 8; k++) { const an = (k / 8) * Math.PI * 2, q = V().set(p.x + Math.cos(an) * 22, 0, p.z + Math.sin(an) * 22); q.y = ground(g, q); setTimeout(() => g.fx.crater(q, 10, { color: 0xff4060 }), 60 + k * 30); }
        }
        g.fx.kaboom(p.clone().setY(p.y + 12), 18); g.fx.flip("explosion", p.clone().setY(p.y + 4), { size: 30, tint: 0xff6080 }); g.fx.flip("magma", p.clone().setY(p.y + 3), { size: 28, tint: 0xff80a0 });
        for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(p.clone().setY(p.y + 0.5), { color: 0xff2a55, r1: 34 + k * 12, dur: 0.8 }), k * 110);
        g.fx.shake = 1.7; g.fx.flash = 0.6; g.fx.flashColor = "#ffb0c0"; g.fx.distort = 1.3; g.sfx3("boom", p); g.sfx3("crater", p);
        if (!ff.remote) ff.hp = Math.min(ff.maxHp, ff.hp + 25);
        for (const e of ff.enemies()) { const d = e.pos.distanceTo(p); if (d < 44) ff.applyHit(e, { dmg: 30 * (1 - d / 60), heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.4, kb: away(p, e.pos).multiplyScalar(60 * (1 - d / 55)).setY(40) }); }
        ff.endAction();
      }
    } });
  }]] });
};

// ====================== WRAITH (Shadow) ======================
Object.assign(MOVES, {
  chain(f) {
    const g = f.game;
    const list = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 36).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 3);
    if (!list.length) { f.blink(); return; }
    const seq = [0, 1, 2].map((i) => list[i % list.length]);
    f.invuln = Math.max(f.invuln, 0.9);
    const ev = seq.map((t, k) => [0.05 + k * 0.24, (ff) => {
      if (t.ko) return;
      const from = ff.chestV(V());
      g.fx.flip("puff", from, { size: 4.5, tint: 0x5dffa8, normal: true });
      t.fwd(_a); ff.pos.copy(t.pos).addScaledVector(_a, -2.6); ff.pos.y = Math.max(ground(g, ff.pos), t.pos.y); ff.faceTo(t.pos);
      g.fx.bolt(from, ff.chestV(V()), { color: 0x5dffa8, width: 0.12, dur: 0.25 }); g.sfx3("teleport", ff.pos);
      ff.applyHit(t, { dmg: k === 2 ? 8 : 6, heavy: k === 2, stun: 1, kb: k === 2 ? kbFrom(ff, 40, 16) : kbFrom(ff, 4, 3), fx: (p) => g.fx.flip("smallhit", p, { size: 7, tint: 0x5dffa8 }) });
    }]);
    f.act({ name: "chain", dur: 0.85, noGrav: true, anim: (u, a) => ATK.kick(Math.max(0, (a.t - 0.05) / 0.24) % 1), tick: () => f.vel.set(0, 0, 0), ev });
  },

  legion(f) {
    const g = f.game;
    const targets = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 40).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 4);
    g.sfx3("vortex", f.pos);
    f.act({ name: "legion", dur: 0.6, anim: (u) => ATK.roar(u) });
    const base = f.pos.clone(), y0 = f.yaw;
    for (let k = 0; k < 4; k++) {
      const t = targets.length ? targets[k % targets.length] : null, ang = y0 + (k - 1.5) * 0.7;
      const c = { p: base.clone().add(V().set(Math.sin(ang) * 3, 0, Math.cos(ang) * 3)), yaw: ang, t: 0, done: false, gT: 0, dir: V().set(Math.sin(ang), 0, Math.cos(ang)) };
      g.fx.flip("puff", c.p.clone().setY(c.p.y + 2.5), { size: 5, tint: 0x5dffa8, normal: true });
      g.projectiles.push((dt) => {
        c.t += dt;
        if (c.t > 0.3) {
          if (t && !t.ko) { _a.subVectors(t.pos, c.p); _a.y = 0; if (_a.lengthSq() > 1e-4) c.dir.copy(_a).normalize(); c.yaw = Math.atan2(c.dir.x, c.dir.z); }
          c.p.addScaledVector(c.dir, 70 * dt); c.p.y = Math.max(ground(g, c.p), t ? t.pos.y : c.p.y);
          for (const e of f.enemies()) if (e.pos.distanceTo(c.p) < 2.8) { f.applyHit(e, { dmg: 5, heavy: true, stun: 0.9, kb: c.dir.clone().multiplyScalar(30).setY(14), keepHidden: true, fx: (p) => g.fx.flip("smallhit", p, { size: 7, tint: 0x5dffa8 }) }); c.done = true; break; }
        }
        c.gT -= dt; if (c.gT <= 0) { c.gT = 0.05; ghostAt(f, c.p, c.yaw, 0x3dff90, 0.18); }
        if (c.done || c.t > 1.4 || f.ko) { g.fx.flip("puff", c.p.clone().setY(c.p.y + 2.9), { size: 5, tint: 0x5dffa8, normal: true }); return false; }
        return true;
      });
    }
  },

  abyss(f) {
    const g = f.game;
    f.act({ name: "abyss", dur: 0.5, anim: (u) => ATK.throw(u * 1.2), ev: [[0.22, (ff) => {
      const c = ff.front(10, 0); c.y = ground(g, c);
      g.sfx3("vortex", c);
      g.fx.flip("vortex", c.clone().setY(c.y + 0.4), { size: 24, tint: 0x1a8a50, bright: 1.1, flat: UP, loop: true, dur: 1.2, life: 3.5 });
      const R = 12; let T = 0, tick = 0;
      g.projectiles.push((dt) => {
        T += dt;
        if (Math.random() < dt * 25) g.fx.burst({ pos: V().set(c.x + rand(-R, R) * 0.7, c.y + 0.5, c.z + rand(-R, R) * 0.7), n: 1, cell: "smoke", alpha: true, color: 0x0a2a18, speed: [0, 2], up: 1.5, size: [3, 6], life: [0.8, 1.4], a0: 0.7 });
        if (!ff.ko && !ff.remote && ff.pos.distanceTo(c) < R) { ff.invisible = Math.max(ff.invisible, 0.25); ff.av.root.visible = false; }
        tick -= dt;
        if (tick <= 0) { tick = 0.3; for (const e of ff.enemies()) if (Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R && Math.abs(e.pos.y - c.y) < 8) ff.applyHit(e, { dmg: 1.5, stun: 0.4, kb: away(e.pos, c).multiplyScalar(6), sound: "hit", quiet: true, keepHidden: true, color: 0x5dffa8 }); }
        return T < 3.5;
      });
    }]] });
  },

  mark(f) {
    const g = f.game, t = f.nearestEnemy(40);
    if (!t) { if (f.isPlayer) g.ui.toast("No one to mark"); return false; }
    f.act({ name: "mark", dur: 0.4, anim: () => ATK.point(), ev: [[0.12, (ff) => { g.fx.bolt(ff.chestV(V()), t.chestV(V()), { color: 0x5dffa8, width: 0.08, dur: 0.25 }); g.sfx3("zap", t.pos); }]] });
    const hp0 = t.hp; let T = 0;
    g.fx.flip("constel", t.chestV(V()), { size: 5, tint: 0x5dffa8, loop: true, dur: 0.8, life: 2.4, follow: t, off: V().set(0, 6, 0) });
    g.projectiles.push((dt) => {
      T += dt; if (t.ko) return false;
      if (T < 2.5) return true;
      const extra = clamp((hp0 - t.hp) * 0.4, 0, 20), p = t.chestV(V());
      g.fx.flip("explosion2", p, { size: 10 + extra * 0.4, tint: 0x5dffa8 }); g.fx.ring(p, { color: 0x5dffa8, r1: 10 }); g.sfx3("boom", p); g.fx.shake = Math.max(g.fx.shake, 0.6);
      f.applyHit(t, { dmg: 8 + extra, heavy: true, unblockable: true, ignoreInvuln: true, stun: 1, kb: V().set(0, 42, 0), keepHidden: true });
      return false;
    });
  },
});

ULT.shadowAsc = (f) => {
  const g = f.game;
  if (f.isPlayer) g.ui.toast("ETERNAL NIGHT", f.S.color, 1.6);
  g.mood = -1; f.nightT = 6; f.invisible = 6; f.av.root.visible = false; f.invuln = 0.8;
  g.sfx3("vortex", f.pos); g.fx.flash = 0.4; g.fx.flashColor = "#021008";
  g.fx.flip("constel", f.chestV(V()), { size: 9, tint: 0x5dffa8 });
  let T = 0, tick = 0.6;
  g.projectiles.push((dt) => {
    T += dt;
    if (f.ko || T > 6) { g.mood = 0; f.nightT = 0; if (f.invisible > 0 && !f.remote) f.unveil(); return false; }
    if (!f.remote && f.invisible < 0.3) f.invisible = 0.3;
    tick -= dt;
    if (tick <= 0) {
      tick = 1;
      for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 30) { const p = e.chestV(V()); g.fx.burst({ pos: p, n: 3, cell: "slash", color: 0x9dffc8, speed: [0, 1], size: [6, 5], life: [0.12, 0.2], bright: 2, spin: 0 }); f.applyHit(e, { dmg: 1.8, stun: 0.4, kb: V().set(0, 4, 0), sound: "zap", keepHidden: true, quiet: true, color: 0x5dffa8 }); }
    }
    return true;
  });
};

// ====================== TEMPEST (Speedster) ======================
Object.assign(MOVES, {
  lance(f) {
    const g = f.game, tgt = f.aimAtTarget(70);
    f.act({ name: "lance", dur: 0.55, anim: (u) => ATK.throw(u * 1.3), ev: [[0.22, (ff) => {
      const from = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1);
      const dir = tgt && !tgt.ko ? V().subVectors(tgt.chestV(V()), from).normalize() : (ff.flying && ff.in.aim && !ff.remote ? ff.in.aim.clone().normalize() : ff.fwd(V()));
      const L = 75, to = from.clone().addScaledVector(dir, L);
      g.fx.bolt(from, to, { color: 0xbfeaff, width: 0.45, dur: 0.3, segs: 16, jag: 1.2 }); g.fx.bolt(from, to, { color: 0x6ad0ff, width: 0.2, dur: 0.45, segs: 12, jag: 2 });
      g.fx.light(from.clone().addScaledVector(dir, 20), 0x6ad0ff, 100, 0.3, 60); g.sfx3("zap", ff.pos); if (ff.isPlayer) g.fx.fovKick = 4;
      for (const e of ff.enemies()) {
        const c = e.chestV(V()), t = clamp(V().subVectors(c, from).dot(dir), 0, L);
        if (c.distanceTo(from.clone().addScaledVector(dir, t)) > 3.2) continue;
        for (let k = 0; k < 3; k++) g.fx.bolt(c, c.clone().add(V().set(rand(-4, 4), rand(-3, 4), rand(-4, 4))), { color: 0xbfeaff, width: 0.08, dur: 0.2, segs: 4 });
        ff.applyHit(e, { dmg: 9, heavy: true, stun: 1.1, kb: flat(dir).multiplyScalar(32).setY(14), sound: "zap", fx: (p) => g.fx.flip("smallhit", p, { size: 7, tint: 0x6ad0ff }) });
      }
      if (g.destruct) g.destruct.blast(to, 6, 30, dir);
    }]] });
  },

  swarm(f) {
    const g = f.game, t = f.nearestEnemy(28);
    if (!t) { if (f.isPlayer) g.ui.toast("No one in range"); return false; }
    f.faceTo(t.pos);
    const ev = [];
    for (let k = 0; k < 6; k++) ev.push([0.1 + k * 0.13, (ff) => {
      if (t.ko) return;
      const ang = rand(0, Math.PI * 2), p = V().set(t.pos.x + Math.sin(ang) * 3, t.pos.y, t.pos.z + Math.cos(ang) * 3);
      ghostAt(ff, p, Math.atan2(t.pos.x - p.x, t.pos.z - p.z), 0x6ad0ff, 0.35);
      g.fx.bolt(ff.chestV(V()), p.clone().setY(p.y + 2.9), { color: 0x6ad0ff, width: 0.06, dur: 0.15, segs: 6 });
      if (!t.remote && !ff.remote) t.vel.set(0, t.grounded ? 0 : 2, 0);
      ff.applyHit(t, { dmg: 2.2, stun: 0.8, unblockable: true, kb: V().set(0, t.grounded ? 0 : 3, 0), sound: k % 2 ? "hit" : "zap", color: 0x6ad0ff });
    }]);
    ev.push([0.95, (ff) => {
      if (t.ko) return;
      const p = t.chestV(V()); g.fx.bolt(p.clone().setY(p.y + 30), p, { color: 0xbfeaff, width: 0.5, dur: 0.3 });
      ff.applyHit(t, { dmg: 7, heavy: true, stun: 1, kb: away(ff.pos, t.pos).multiplyScalar(40).setY(26), fx: (q) => g.fx.flip("explosion2", q, { size: 9, tint: 0x6ad0ff }) });
    }]);
    f.act({ name: "swarm", dur: 1.1, anim: () => ATK.point(), tick: () => { f.vel.x *= 0.7; f.vel.z *= 0.7; }, ev });
  },

  storm(f) {
    const g = f.game, c = f.pos.clone(), R = 12, T = 1.1, laps = 2.5, a0 = f.yaw + Math.PI, hit = new Set();
    g.sfx3("whoosh", f.pos);
    g.fx.flip("wheel", c.clone().setY(c.y + 2), { size: 30, tint: 0x6ad0ff, bright: 1.1, flat: UP, dur: T + 0.3 });
    f.invuln = Math.max(f.invuln, 0.3);
    const ev = [];
    for (let k = 0; k < 7; k++) ev.push([T + k * 0.1, (ff) => {
      const inside = ff.enemies().filter((e) => !hit.has(e) && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R + 3);
      const p = inside[0] ? inside[0].pos.clone() : V().set(c.x + rand(-R, R) * 0.8, 0, c.z + rand(-R, R) * 0.8);
      p.y = ground(g, p);
      g.fx.bolt(p.clone().setY(p.y + 90), p, { color: 0xbfeaff, width: 0.6, dur: 0.3, segs: 14, jag: 3 });
      g.fx.flip("explosion", p.clone().setY(p.y + 1.5), { size: 7, tint: 0x6ad0ff }); g.fx.ring(p.clone().setY(p.y + 0.3), { color: 0xbfeaff, r1: 7, dur: 0.35 });
      g.fx.light(p.clone().setY(p.y + 4), 0x9ad8ff, 140, 0.25, 50); g.sfx3("zap", p); g.fx.shake = Math.max(g.fx.shake, 0.5);
      for (const e of ff.enemies()) if (!hit.has(e) && e.pos.distanceTo(p) < 4.8) { hit.add(e); ff.applyHit(e, { dmg: 7, heavy: true, stun: 1.1, kb: V().set(0, 55, 0), sound: "zap" }); }
    }]);
    f.act({ name: "storm", dur: T + 0.85, anim: (u, a) => (a.t < T ? POSE.run(a.t * 3, 2.4) : ATK.point()), tick: (dt, a) => {
      if (a.t >= T) { f.vel.multiplyScalar(0.6); return; }
      const ang = a0 + (a.t / T) * laps * Math.PI * 2, tx = c.x + Math.sin(ang) * R, tz = c.z + Math.cos(ang) * R, d = Math.max(dt, 1e-3);
      f.vel.x = (tx - f.pos.x) / d; f.vel.z = (tz - f.pos.z) / d; f.yaw = Math.atan2(Math.cos(ang), -Math.sin(ang));
      if (Math.random() < dt * 25) g.fx.ghost(f.av, 0x4ac0ff, 0.25, 0.3);
      if (Math.random() < dt * 20) { const b0 = ang - rand(0.3, 0.9), b1 = ang - rand(1.2, 2); g.fx.bolt(V().set(c.x + Math.sin(b0) * R, c.y + rand(1, 5), c.z + Math.cos(b0) * R), V().set(c.x + Math.sin(b1) * R, c.y + rand(1, 7), c.z + Math.cos(b1) * R), { color: 0x9ad8ff, width: 0.1, dur: 0.2, segs: 5 }); }
    }, ev });
  },

  lightpunch(f) {
    const g = f.game, tgt = f.aimAtTarget(60);
    const dir = tgt ? away(f.pos, tgt.pos) : f.fwd(V());
    if (f.flying && f.in.aim && !f.remote && !tgt) dir.copy(f.in.aim).normalize();
    const set = new Set();
    f.invuln = Math.max(f.invuln, 0.7);
    g.sfx3("dash", f.pos);
    f.act({ name: "lightpunch", dur: 1.15, noGrav: true, anim: (u, a) => (a.t < 0.15 ? POSE.dash({ x: 0, z: -1 }) : a.t < 0.45 ? ATK.crouch(0) : ATK.meteor(0)), tick: (dt, a) => {
      f.yaw = Math.atan2(dir.x, dir.z);
      if (a.t < 0.15) { f.vel.copy(dir).multiplyScalar(-110); if (Math.random() < dt * 40) g.fx.ghost(f.av, 0x6ad0ff, 0.25, 0.3); }
      else if (a.t < 0.45) {
        f.vel.multiplyScalar(0.5);
        g.fx.burst({ pos: f.chestV(_c), n: 2, cell: "spark", color: 0xffffff, color2: 0x6ad0ff, radius: 3, speed: [-10, -4], size: [1.4, 0.2], life: [0.15, 0.25], bright: 2 });
        if (Math.random() < dt * 20) g.fx.bolt(f.chestV(V()), f.chestV(V()).add(V().set(rand(-3, 3), rand(-2, 3), rand(-3, 3))), { color: 0xbfeaff, width: 0.06, dur: 0.12, segs: 4 });
      } else if (a.t < 0.85 && !a.hit) {
        if (!a.go) { a.go = true; g.sfx3("sonic", f.pos); g.fx.ring(f.chestV(V()), { color: 0xbfeaff, r1: 10, normal: dir, dur: 0.3 }); if (f.isPlayer) g.fx.fovKick = 10; }
        f.vel.copy(dir).multiplyScalar(260);
        if (Math.random() < dt * 60) g.fx.ghost(f.av, 0x6ad0ff, 0.2, 0.25);
        const n = sweepHit(f, dir, 260 * dt, 3, { dmg: 18, heavy: true, guardBreak: true, stun: 1.3, kb: flat(dir).multiplyScalar(150).setY(34), fx: (p) => { g.fx.flip("explosion2", p, { size: 14, tint: 0x6ad0ff }); g.fx.ring(p, { color: 0xffffff, r1: 14, normal: dir }); g.fx.kaboom(p, 8); g.fx.shake = 1.3; g.fx.distort = 1.2; g.fx.flash = 0.35; g.fx.flashColor = "#cfeeff"; } }, set);
        if (n) { a.hit = true; f.vel.multiplyScalar(0.05); }
      } else f.vel.multiplyScalar(0.7);
    }, onEnd: () => f.vel.multiplyScalar(0.2) });
  },
});

ULT.speedsterAsc = (f) => timeStopUlt(f, { range: 250, T: 3.4, N: 40, title: "ZERO SECOND", color: 0x6ad0ff, ghost: 0x4ac0ff, column: true });
