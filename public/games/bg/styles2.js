// Neon Battlegrounds — two more styles:
//   Ordinary: looks like a regular person, hits like the end of the world.
//   Weaver: swings around on energy lines, snares people, climbs walls.
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, rand, clamp, UP } from "./combat.js";
import { T } from "./tiers.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V();
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const WHITE = 0xffffff, SILK = 0xe04dff, SILK2 = 0xf6d8ff;

// everyone inside a cone in front of f
function inCone(f, from, dir, len, cosMax) {
  return f.enemies().filter((e) => { const d = V().subVectors(e.chestV(V()), from); const L = d.length(); return L < len && d.normalize().dot(dir) > cosMax; });
}
// carve a groove through the terrain along a line (only the owner edits terrain; edits sync online)
function carveLine(f, from, dir, len, r, depth) {
  if (f.remote) return; const g = f.game;
  for (let s = 6; s < len; s += 5) { const p = from.clone().addScaledVector(dir, s); const h = ground(g, p); if (p.y < h + 30) g.world.carveTo(p.x, p.z, r, Math.min(h, p.y) - depth); }
}

// =============================================================== ORDINARY
Object.assign(MOVES, {
  jpunch(f) { // just a punch. that's it.
    const g = f.game, tgt = f.aimAtTarget(12);
    f.act({ name: "jpunch", dur: 0.75, anim: (u, a) => (a.t < 0.28 ? ATK.charge(a.t / 0.28) : ATK.jab(Math.min(1, (a.t - 0.28) * 4), 1)), tick: (dt, a) => {
      f.vel.x *= 0.5; f.vel.z *= 0.5; if (a.t < 0.28 && tgt && !tgt.ko) f.faceTo(tgt.pos, Math.min(1, dt * 10));
    }, ev: [[0.3, (ff) => {
      const fw = ff.fwd(V()), c = ff.front(2.8, 2.9);
      g.sfx3("heavy", c); g.fx.impactFrame(); g.fx.shake = Math.max(g.fx.shake, 1.2); g.fx.distort = Math.max(g.fx.distort, 0.8);
      g.fx.flip("explosion2", c, { size: 9, tint: WHITE }); g.fx.ring(c, { color: WHITE, r1: 12, dur: 0.35, normal: fw });
      for (let k = 0; k < 5; k++) setTimeout(() => g.fx.ring(c.clone().addScaledVector(fw, 6 + k * 6), { color: k ? 0xdde4ff : WHITE, r1: 5 + k * 2, dur: 0.3, normal: fw }), k * 40);
      for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 4.6) ff.applyHit(e, { dmg: 20, heavy: true, unblockable: true, stun: 1.2, kb: fw.clone().multiplyScalar(90).setY(24), color: WHITE });
      for (const e of inCone(ff, c, fw, 32, 0.86)) if (e.chestV(_a).distanceTo(c) >= 4.6) ff.applyHit(e, { dmg: 7, heavy: true, stun: 0.8, kb: fw.clone().multiplyScalar(45).setY(14), color: WHITE }); // the wind pressure behind it
      carveLine(ff, c, fw, 30, 3.2, 3);
      if (g.destruct) g.destruct.blast(c.clone().addScaledVector(fw, 10), 12, 80);
    }]] });
  },

  jabs(f) { // a flurry of punches so fast they leave afterimages
    const g = f.game, tgt = f.aimAtTarget(8);
    const ev = [];
    for (let k = 0; k < 14; k++) ev.push([0.08 + k * 0.055, (ff) => {
      const c = ff.front(2.7, 2.9 + rand(-0.6, 0.6)).addScaledVector(ff.right(V()), rand(-0.8, 0.8));
      g.fx.burst({ pos: c, n: 2, cell: "spark4", color: WHITE, color2: 0xcfd8ff, speed: [4, 10], size: [1.4, 0.2], life: [0.08, 0.15], bright: 2 });
      if (k % 3 === 0) g.sfx3("hit", c);
      for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 3.6) ff.applyHit(e, { dmg: 1.1, stun: 0.35, kb: ff.fwd(V()).multiplyScalar(4).setY(2), quiet: true, color: WHITE });
    }]);
    ev.push([0.92, (ff) => { const c = ff.front(2.8, 2.9); g.fx.flip("explosion", c, { size: 6, tint: WHITE }); g.sfx3("heavy", c); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 4) ff.applyHit(e, { dmg: 6, heavy: true, stun: 1, kb: ff.fwd(V()).multiplyScalar(48).setY(20), color: WHITE }); }]);
    f.act({ name: "jabs", dur: 1.05, anim: (u, a) => (Math.floor(a.t * 18) % 2 ? ATK.jab((a.t * 18) % 1, 1) : ATK.hook((a.t * 18) % 1, -1)), tick: (dt, a) => {
      if (tgt && !tgt.ko && tgt.pos.distanceTo(f.pos) < 9) { f.faceTo(tgt.pos, 0.5); const d = tgt.pos.distanceTo(f.pos); if (d > 3.2) { f.vel.x = f.fwd(_a).x * 18; f.vel.z = _a.z * 18; } else { f.vel.x *= 0.4; f.vel.z *= 0.4; } } else { f.vel.x *= 0.5; f.vel.z *= 0.5; }
      if (Math.random() < 0.5) g.fx.ghost(f.av, 0xffffff, 0.08);
    }, ev });
  },

  bjump(f) { // jump halfway across the map and land like a meteor
    const g = f.game, tgt = f.aimAtTarget(70);
    const to = tgt ? tgt.pos.clone() : f.front(45, 0); const d = V().subVectors(to, f.pos).setY(0); const dist = Math.min(80, d.length()); d.normalize();
    let landed = false, up = true;
    g.sfx3("whoosh", f.pos); if (!f.remote) g.fx.crater(f.pos.clone().setY(ground(g, f.pos)), 6, { color: 0xb8b0a0 });
    f.act({ name: "bjump", dur: 2.4, anim: (u, a) => (a.t < 0.15 ? ATK.crouch(0) : POSE.air(a.t)), tick: (dt, a) => {
      if (a.t < 0.15) { f.vel.set(0, 0, 0); return; }
      if (up) { up = false; const T0 = 1.1; f.vel.set(d.x * dist / T0, 62, d.z * dist / T0); f.grounded = false; }
      if (!landed && a.t > 0.4 && f.grounded) {
        landed = true; const c = f.pos.clone(); c.y = ground(g, c);
        g.sfx3("boom", c); g.fx.shake = Math.max(g.fx.shake, 1.3); g.fx.flip("explosion2", c, { size: 14, tint: 0xfff0d0 });
        if (!f.remote) g.fx.crater(c, 12, { color: 0xb8b0a0 }); g.fx.rocksBurst(c, 14, 26);
        for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(c.clone().setY(c.y + 0.5), { color: WHITE, r1: 10 + k * 6, dur: 0.5, normal: UP }), k * 90);
        for (const e of f.enemies()) { const dd = e.pos.distanceTo(c); if (dd < 13) f.applyHit(e, { dmg: 13 * (1 - (dd / 13) * 0.4), heavy: true, stun: 1.1, kb: away(c, e.pos).multiplyScalar(26).setY(38), color: WHITE }); }
        a.t = Math.max(a.t, 2.05); // short recovery
      }
    } });
  },

  swat(f) { T.counter(f, { dmg: 22, color: WHITE }); }, // catch whatever they throw, then flick them away
});

ULT.ordinary = (f) => { // All-Out Punch: one punch that splits the sky and the mountains
  const g = f.game; if (f.isPlayer) g.ui.toast("ALL-OUT PUNCH", f.S.color, 1.8);
  f.invuln = 2.6; f.superArmor = 2.6; g.mood = -0.6;
  const tgt = f.nearestEnemy(140);
  f.act({ name: "allout", dur: 1.9, anim: (u, a) => (a.t < 0.95 ? ATK.charge(Math.min(1, a.t / 0.95)) : ATK.jab(Math.min(1, (a.t - 0.95) * 4), 1)), tick: (dt, a) => {
    f.vel.multiplyScalar(0.3);
    if (a.t < 0.95) { if (tgt && !tgt.ko) f.faceTo(tgt.pos, Math.min(1, dt * 6)); if (Math.random() < 0.6) g.fx.burst({ pos: f.chestV(V()).addScaledVector(f.right(V()), 0.8), n: 2, cell: "spark", color: WHITE, radius: 3, speed: [-10, -4], size: [1.6, 0.2], life: [0.2, 0.3], bright: 2 }); }
  }, ev: [[0.95, (ff) => {
    const fw = tgt && !tgt.ko ? V().subVectors(tgt.chestV(V()), ff.chestV(V())).normalize() : ff.fwd(V()), c = ff.front(2.8, 2.9);
    g.sfx3("boom", c); g.fx.impactFrame(); g.fx.flash = 1; g.fx.flashColor = "#ffffff"; g.fx.shake = 2; g.fx.distort = 1.4;
    for (let k = 0; k < 12; k++) setTimeout(() => { const p = c.clone().addScaledVector(fw, 8 + k * 11); g.fx.ring(p, { color: k % 2 ? 0xdde4ff : WHITE, r1: 10 + k * 2.2, dur: 0.5, normal: fw }); g.fx.flip("explosion", p, { size: 9 + k, tint: WHITE }); }, k * 35);
    // the clouds part: a huge ring high in the sky
    const sky = c.clone().addScaledVector(fw, 60).setY(c.y + 90); g.fx.ring(sky, { color: WHITE, r1: 120, dur: 1.4, normal: UP }); g.fx.ring(sky.setY(sky.y + 20), { color: 0xdde4ff, r1: 170, dur: 1.8, normal: UP });
    for (const e of inCone(ff, c, fw, 140, 0.9)) ff.applyHit(e, { dmg: 45, heavy: true, unblockable: true, stun: 1.6, kb: fw.clone().multiplyScalar(120).setY(34), color: WHITE });
    carveLine(ff, c, fw, 130, 8, 9); // a canyon through whatever's in the way
    if (g.destruct) for (let s = 10; s < 130; s += 20) g.destruct.blast(c.clone().addScaledVector(fw, s), 18, 120);
  }]], onEnd: () => { g.mood = 0; } });
};

// =============================================================== WEAVER
const lineTo = (g, a, b, w = 0.07) => g.fx.bolt(a, b, { color: SILK2, width: w, dur: 0.05, segs: 1 });
const hand = (f) => f.chestV(V()).addScaledVector(f.fwd(V()), 0.8).addScaledVector(f.right(V()), 0.7).setY(f.pos.y + 3.8);
function webPuff(g, p, n = 6) { g.fx.burst({ pos: p, n, cell: "twirl", color: WHITE, color2: SILK, radius: 1.2, speed: [2, 6], size: [1.6, 0.4], life: [0.3, 0.6], bright: 1.4 }); }

Object.assign(MOVES, {
  swing(f) { // shoot a line up ahead and swing through the air
    const g = f.game, tgt = f.aimAtTarget(60);
    const fw = tgt ? away(f.pos, tgt.pos) : (f.flying && f.in.aim && !f.remote ? V(f.in.aim.x, 0, f.in.aim.z).normalize() : f.fwd(V()).setY(0).normalize());
    const anchor = f.pos.clone().addScaledVector(fw, 30); anchor.y = Math.max(f.pos.y, ground(g, anchor)) + 34;
    const hit = new Set(); g.sfx3("whoosh", f.pos); f.flying = false;
    f.act({ name: "swing", dur: 0.9, noGrav: true, anim: (u) => (u < 0.5 ? POSE.air(u) : ATK.kick(Math.min(1, (u - 0.5) * 3))), tick: (dt, a) => {
      const k = a.t / 0.9;
      f.vel.x = fw.x * (60 + 30 * Math.sin(Math.PI * k)); f.vel.z = fw.z * (60 + 30 * Math.sin(Math.PI * k)); f.vel.y = 34 * Math.cos(Math.PI * Math.min(1, k * 1.05)) * -1 + 8;
      if (f.pos.y < ground(g, f.pos) + 1.5) f.vel.y = Math.max(f.vel.y, 10);
      if (k < 0.85) lineTo(g, hand(f), anchor);
      for (const e of f.enemies()) if (!hit.has(e) && e.chestV(_a).distanceTo(f.chestV(V())) < 4.2) { hit.add(e); f.applyHit(e, { dmg: 8, heavy: true, stun: 0.9, kb: fw.clone().multiplyScalar(42).setY(18), color: SILK }); }
    }, onEnd: () => { f.vel.y = Math.max(f.vel.y, 18); } }); // fling up out of the swing
  },

  snare(f) { // three sticky shots that pin people in place
    const g = f.game, tgt = f.aimAtTarget(50);
    const one = (ff, k) => {
      const start = hand(ff), t0 = tgt && !tgt.ko ? tgt : ff.nearestEnemy(50, 0.2);
      const dir = (t0 ? V().subVectors(t0.chestV(V()), start).normalize() : ff.fwd(V())).applyAxisAngle(UP, (k - 1) * 0.12), pos = start.clone(); let t = 0;
      g.sfx3("swing", ff.pos);
      g.projectiles.push((dt) => {
        t += dt; pos.addScaledVector(dir, 85 * dt); webPuff(g, pos, 1);
        const e = ff.enemies().find((x) => x.chestV(_a).distanceTo(pos) < 2.4);
        if (e) ff.applyHit(e, { dmg: 4, stun: 0.5, snare: 2.2, kb: V(), color: SILK, sound: "hit" });
        if (e || pos.y < ground(g, pos) + 0.3 || t > 0.8) { webPuff(g, pos, 10); return false; }
        return true;
      });
    };
    f.act({ name: "snare", dur: 0.5, anim: (u) => ATK.point(), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.08, (ff) => one(ff, 0)], [0.2, (ff) => one(ff, 1)], [0.32, (ff) => one(ff, 2)]] });
  },

  yank(f) { // line onto someone, pull them in, kick them away
    const g = f.game, tgt = f.aimAtTarget(48) || f.nearestEnemy(48, 0.3);
    if (!tgt || tgt.ko || tgt.pos.distanceTo(f.pos) > 48) { // nobody there: zip forward on a line instead
      const d = f.fwd(V()), anchor = f.pos.clone().addScaledVector(d, 34).setY(f.pos.y + 6);
      f.act({ name: "yank", dur: 0.5, noGrav: true, anim: () => POSE.dash(0.5), tick: (dt, a) => { lineTo(g, hand(f), anchor); if (a.t < 0.38) f.vel.copy(V().subVectors(anchor, f.pos).normalize().multiplyScalar(85)); else f.vel.multiplyScalar(0.6); } });
      return;
    }
    g.sfx3("grab", f.pos);
    f.act({ name: "yank", dur: 0.8, anim: (u, a) => (a.t < 0.45 ? ATK.grab(Math.min(1, a.t * 3)) : ATK.kick(Math.min(1, (a.t - 0.45) * 3))), tick: (dt, a) => {
      f.vel.x *= 0.5; f.vel.z *= 0.5; if (a.t < 0.45 && !tgt.ko) { lineTo(g, hand(f), tgt.chestV(V()), 0.09); f.faceTo(tgt.pos); }
    }, ev: [[0.06, (ff) => {
      const pull = V().subVectors(ff.front(3, 0), tgt.pos), dist = pull.length(); pull.normalize();
      ff.applyHit(tgt, { dmg: 3, stun: 1.2, kb: pull.multiplyScalar(Math.min(140, dist * 5)).setY(6), magnet: true, color: SILK, sound: "grab" });
    }], [0.5, (ff) => {
      if (tgt.ko || tgt.pos.distanceTo(ff.pos) > 12) return;
      g.fx.flip("explosion2", tgt.chestV(V()), { size: 6, tint: SILK });
      ff.applyHit(tgt, { dmg: 11, heavy: true, stun: 1, kb: ff.fwd(V()).multiplyScalar(44).setY(30), color: SILK });
    }]] });
  },

  wburst(f) { // a burst of web all around you
    const g = f.game;
    f.act({ name: "wburst", dur: 0.6, anim: (u, a) => (a.t < 0.22 ? ATK.crouch(0) : ATK.roar(1)), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.22, (ff) => {
      const c = ff.chestV(V()); g.sfx3("swing", c);
      g.fx.flip("explosion", c, { size: 14, tint: SILK2 }); g.fx.ring(ff.pos.clone().setY(ff.pos.y + 0.5), { color: SILK, r1: 12, dur: 0.45, normal: UP });
      for (let k = 0; k < 12; k++) { const a2 = (k / 12) * Math.PI * 2; lineTo(g, c, c.clone().add(V(Math.sin(a2) * 11, rand(-2, 3), Math.cos(a2) * 11)), 0.06); }
      webPuff(g, c, 24);
      for (const e of ff.enemies()) { const d = e.chestV(_a).distanceTo(c); if (d < 11.5) ff.applyHit(e, { dmg: 7, stun: 0.6, snare: 1.8, kb: away(c, e.pos).multiplyScalar(10).setY(10), color: SILK }); }
    }]] });
  },
});

ULT.weaver = (f) => { // Cocoon Barrage: wrap everyone in silk, then reel them in and slam them down
  const g = f.game; if (f.isPlayer) g.ui.toast("COCOON BARRAGE", f.S.color, 1.8);
  f.invuln = 3.2; f.superArmor = 3.2;
  const caught = new Set(), list = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 75);
  f.act({ name: "cocoon", dur: 2.5, noGrav: true, anim: (u, a) => (a.t < 1.8 ? POSE.hover(a.t) : ATK.slamDown(Math.min(1, (a.t - 1.8) * 3))), tick: (dt, a) => {
    f.vel.set(0, a.t < 0.4 ? 30 : 0, 0);
    if (a.t > 0.4 && a.t < 1.8) for (const e of list) {
      if (e.ko) continue; if (Math.random() < dt * 9) lineTo(g, hand(f), e.chestV(V()), 0.06);
      if (!caught.has(e) && a.t > 0.5 + list.indexOf(e) * 0.08) { caught.add(e); webPuff(g, e.chestV(V()), 16); f.applyHit(e, { dmg: 6, stun: 1.4, snare: 3, kb: V(), color: SILK, unblockable: true }); }
    }
  }, ev: [[1.85, (ff) => {
    g.sfx3("boom", ff.pos); g.fx.shake = Math.max(g.fx.shake, 1.2);
    for (const e of caught) if (!e.ko) {
      lineTo(g, hand(ff), e.chestV(V()), 0.12);
      const p = e.pos.clone(); g.fx.flip("explosion2", e.chestV(V()), { size: 9, tint: SILK });
      ff.applyHit(e, { dmg: 18, heavy: true, stun: 1.3, kb: V(0, -60, 0).addScaledVector(away(p, ff.pos), 20), color: SILK, unblockable: true });
      setTimeout(() => { if (!ff.remote) g.fx.crater(p.setY(ground(g, p)), 7, { color: SILK }); }, 250);
    }
  }]] });
};

export const STYLE2_RANGE = { jpunch: [0, 9], jabs: [0, 6], bjump: [15, 70], swat: [0, 5], swing: [12, 60], snare: [6, 45], yank: [8, 45], wburst: [0, 10] };
