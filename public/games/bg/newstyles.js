// Neon Battlegrounds — three more styles: Tectonic (rock & earth), Frostbite (ice) and Deadeye (long range).
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, rand, clamp, UP } from "./combat.js";
import { T } from "./tiers.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); // (combat.js's V() takes no arguments)

const _a = V(), _b = V();
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to, out = V()) => { out.subVectors(to, from).setY(0); if (out.lengthSq() < 1e-4) out.set(0, 0, 1); return out.normalize(); };
const flat = (d) => { const v = d.clone().setY(0); if (v.lengthSq() < 1e-4) v.set(0, 0, 1); return v.normalize(); };
const near = (f, r, from = f.pos) => f.enemies().filter((e) => !e.ko && e.pos.distanceTo(from) < r).sort((a, b) => a.pos.distanceTo(from) - b.pos.distanceTo(from));

const STONE = 0xc08850, SAND = 0xe0c08a, ICE = 0xbfe8ff, FROST = 0x7fd8ff, GOLD = 0xff8c3a;

// ---------------------------------------------------------------- shared meshes
const ROCK_GEO = (() => { // a lumpy boulder
  const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.78 + 0.32 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); }
  geo.computeVertexNormals(); return geo;
})();
const SPIKE_GEO = (() => { const g = new THREE.ConeGeometry(1, 1, 6); g.translate(0, 0.5, 0); return g; })();
const SHARD_GEO = (() => { const g = new THREE.OctahedronGeometry(1, 0); g.scale(0.35, 0.35, 1.4); return g; })();
const DISC_GEO = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
const rockMat = (c = 0x7d6a55) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true });
const iceMat = () => new THREE.MeshStandardMaterial({ color: ICE, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.8, emissive: 0x3fa8ff, emissiveIntensity: 0.35 });
function addMesh(g, geo, mat, size = 1) { const m = new THREE.Mesh(geo, mat); m.scale.setScalar(size); m.castShadow = true; g.scene.add(m); return m; }
function dropMesh(g, m) { g.scene.remove(m); m.material.dispose(); } // geometries are shared

// explosion that hurts everyone within r
function boom(g, f, p, r, dmg, up, color, o = {}) {
  g.fx.flip("explosion2", p, { size: r * 1.3, tint: color }); g.fx.ring(p, { color, r1: r * 1.6, dur: 0.4 });
  g.fx.shake = Math.max(g.fx.shake, Math.min(1.2, r / 14)); g.sfx3(r > 10 ? "boom" : "heavy", p);
  if (o.rocks) g.fx.rocksBurst(p, Math.round(r * 1.2), 18 + r);
  if (o.crater && !f.remote && p.y - ground(g, p) < 8) g.fx.crater(V(p.x, ground(g, p), p.z), o.crater, { color });
  if (g.destruct) g.destruct.blast(p, r, 30 + r);
  for (const e of f.enemies()) { const d = e.chestV(V()).distanceTo(p); if (d < r) f.applyHit(e, Object.assign({ dmg: dmg * (1 - (d / r) * 0.4), heavy: true, stun: 1, kb: away(p, e.pos).multiplyScalar(o.out ?? 22).setY(up) }, o.spec || {})); }
}

// a thrown boulder that arcs down onto a spot
function hurlRock(f, m, from, to, o) {
  const g = f.game, pos = from.clone(), d = V().subVectors(to, from), dist = Math.hypot(d.x, d.z), T0 = clamp(dist / (o.speed || 70), 0.35, 1.6);
  const vel = V(d.x / T0, (d.y + 0.5 * 40 * T0 * T0) / T0, d.z / T0); let t = 0;
  const spin = V(rand(-6, 6), rand(-6, 6), rand(-6, 6));
  g.projectiles.push((dt) => {
    t += dt; vel.y -= 40 * dt; pos.addScaledVector(vel, dt); m.position.copy(pos); m.rotation.x += spin.x * dt; m.rotation.y += spin.y * dt;
    if (Math.random() < 0.6) g.fx.burst({ pos, n: 1, cell: "smoke", alpha: true, color: 0x8a7a66, speed: [0, 2], size: [o.size * 0.8, o.size * 1.4], life: [0.3, 0.6], a0: 0.5 });
    const hitE = t > 0.08 && f.enemies().some((e) => e.chestV(_a).distanceTo(pos) < o.size + 1.6);
    if (hitE || pos.y < ground(g, pos) + o.size * 0.4 || t > 3) {
      const big = f.style === "tectonic" && f.asc === 2 ? 1.4 : 1; // Worldshaper: much bigger blasts
      boom(g, f, pos, o.r * big, o.dmg, o.up || 30, o.color || STONE, { rocks: true, crater: o.crater, out: o.out });
      if (o.crater && !f.remote && f.isPlayer) g.ascProgress("crater", 1, "tectonic");
      dropMesh(g, m); if (o.onLand) o.onLand(pos); return false;
    }
    return true;
  });
}

// =============================================================== TECTONIC
function spikeLine(ff, start, fw, n, hit, dmg) {
  const g = ff.game, rt = V(fw.z, 0, -fw.x);
  for (let k = 0; k < n; k++) setTimeout(() => {
    const q = start.clone().addScaledVector(fw, 4.5 + k * 4).addScaledVector(rt, rand(-0.8, 0.8)); q.y = ground(g, q) - 0.5;
    const h = 6 + k * 0.6, m = addMesh(g, SPIKE_GEO, rockMat(0x8a7560)); m.position.copy(q); m.scale.set(1.7, 0.01, 1.7); m.rotation.set(rand(-0.15, 0.15), rand(0, 6), rand(-0.15, 0.15));
    g.fx.rocksBurst(q.clone().setY(q.y + 1), 4, 16); g.fx.burst({ pos: q, n: 5, cell: "smoke", alpha: true, color: 0x8a7a66, speed: [3, 8], size: [2, 4], life: [0.4, 0.8], a0: 0.6 });
    let t = 0;
    g.projectiles.push((dt) => {
      t += dt; m.scale.y = h * (t < 0.12 ? t / 0.12 : t < 1.3 ? 1 : Math.max(0.01, 1 - (t - 1.3) / 0.4));
      if (t > 1.7) { dropMesh(g, m); return false; } return true;
    });
    for (const e of ff.enemies()) if (!hit.has(e) && Math.hypot(e.pos.x - q.x, e.pos.z - q.z) < 3.4 && e.pos.y < q.y + h + 2) { hit.add(e); ff.applyHit(e, { dmg, heavy: true, stun: 1.1, kb: fw.clone().multiplyScalar(8).setY(46), color: STONE }); }
  }, k * 60);
}
// the slam of an earthquake: hurts and throws everyone standing on the ground within r
function quakeBlast(ff, c, r, dmg) {
  const g = ff.game;
  g.sfx3("boom", c); g.fx.shake = Math.max(g.fx.shake, Math.min(1.8, r / 17)); g.fx.distort = Math.max(g.fx.distort, 0.6);
  if (!ff.remote) { g.fx.crater(c, Math.min(26, r * 0.5), { color: STONE }); if (ff.isPlayer) g.ascProgress("crater", 1, "tectonic"); }
  for (let k = 0; k < 4; k++) setTimeout(() => g.fx.ring(c.clone().setY(c.y + 0.4), { color: k ? STONE : 0xffffff, r1: r * 0.4 + k * r * 0.37, dur: 0.6, normal: UP }), k * 110);
  for (let k = 0; k < 10; k++) { const a2 = (k / 10) * Math.PI * 2, q = c.clone().add(V(Math.sin(a2) * r * 0.5, 0, Math.cos(a2) * r * 0.5)); q.y = ground(g, q); g.fx.rocksBurst(q, 3, 18); }
  if (g.destruct) g.destruct.blast(c, r, 50);
  for (const e of ff.enemies()) {
    const d = e.pos.distanceTo(c), onGround = e.grounded || e.pos.y - ground(g, e.pos) < 4;
    if (d < r && onGround) ff.applyHit(e, { dmg: dmg * (1 - (d / r) * 0.4), heavy: true, stun: 1.4, kb: away(c, e.pos).multiplyScalar(14).setY(40), color: STONE });
  }
}
Object.assign(MOVES, {
  boulder(f) { // rip a boulder out of the ground and throw it
    const g = f.game, tgt = f.aimAtTarget(50), base = f.front(3.2, 0); base.y = ground(g, base);
    const m = addMesh(g, ROCK_GEO, rockMat(), 0.1); m.position.copy(base);
    g.sfx3("crumble", base); g.fx.rocksBurst(base, 8, 14);
    if (!f.remote) { g.fx.crater(base, 5, { color: STONE }); if (f.isPlayer) g.ascProgress("crater", 1, "tectonic"); }
    f.act({ name: "boulder", dur: 0.78, anim: (u, a) => (a.t < 0.42 ? ATK.slamDown(Math.min(1, a.t * 2.6)) : ATK.throw((a.t - 0.42) * 3)), tick: (dt, a) => {
      f.vel.x *= 0.6; f.vel.z *= 0.6;
      if (a.t < 0.42) { const k = a.t / 0.42; m.scale.setScalar(2.6 * k); m.position.lerpVectors(base, f.chestV(V()).setY(f.pos.y + 7.5), k); m.rotation.y += dt * 4; }
    }, ev: [[0.42, (ff) => {
      const t2 = tgt && !tgt.ko ? tgt : ff.nearestEnemy(50, 0.3);
      const to = t2 ? t2.chestV(V()).addScaledVector(t2.vel, 0.25) : ff.front(36, 0); if (!t2) to.y = ground(g, to);
      g.sfx3("whoosh", ff.pos);
      hurlRock(ff, m, m.position.clone(), to, { size: 2.6, r: 7, dmg: 13, up: 32, crater: 7, speed: 75 });
    }]], onEnd: () => { if (m.parent && f.action && f.action.t < 0.42) dropMesh(g, m); } });
  },

  spikes(f) { // a line of rock spikes bursts out of the ground
    const g = f.game; f.aimAtTarget(32);
    const fw = f.fwd(V()), start = f.pos.clone(), hit = new Set();
    f.act({ name: "spikes", dur: 0.85, anim: (u, a) => ATK.slamDown(Math.min(1, a.t * 2.5)), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.3, (ff) => {
      g.sfx3("crater", ff.pos); g.fx.shake = Math.max(g.fx.shake, 0.7);
      spikeLine(ff, start, fw, 8, hit, 11);
    }]] });
  },

  quake(f) { // jump and slam: an earthquake that only hits people standing on the ground
    const g = f.game;
    f.act({ name: "quake", dur: 1.0, anim: (u, a) => (a.t < 0.45 ? POSE.air(a.t) : ATK.slamDown(1)), tick: (dt, a) => {
      f.vel.x *= 0.7; f.vel.z *= 0.7;
      if (a.t < 0.2 && f.grounded) f.vel.y = 30;
      if (a.t > 0.3 && a.t < 0.45) f.vel.y = Math.min(f.vel.y, -90);
    }, ev: [[0.45, (ff) => { const c = ff.pos.clone(); c.y = ground(g, c); quakeBlast(ff, c, 24, 14); }]] });
  },

  rwall(f) { // raise a real wall of rock out of the terrain in front of you
    const g = f.game; f.aimAtTarget(20);
    const fw = f.fwd(V()), rt = f.right(V()), center = f.pos.clone().addScaledVector(fw, 9);
    f.act({ name: "rwall", dur: 0.7, anim: (u, a) => ATK.uppercut(Math.min(1, a.t * 2)), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.25, (ff) => {
      g.sfx3("crumble", center); g.fx.shake = Math.max(g.fx.shake, 0.8);
      if (ff.isPlayer) g.ascProgress("wall", 1, "tectonic");
      for (let i = -3; i <= 3; i++) {
        const q = center.clone().addScaledVector(rt, i * 4); q.y = ground(g, q);
        if (!ff.remote) g.world.deform(q.x, q.z, 4.6, -15, false); // negative depth raises the ground
        g.fx.rocksBurst(q.clone().setY(q.y + 2), 5, 20);
        g.fx.burst({ pos: q, n: 4, cell: "smoke", alpha: true, color: 0x8a7a66, speed: [3, 9], size: [2.5, 5], life: [0.5, 1], a0: 0.6 });
      }
      for (const e of ff.enemies()) { // anyone standing where it rises gets launched
        _a.subVectors(e.pos, center); const along = _a.dot(rt), across = _a.dot(fw);
        if (Math.abs(along) < 15 && Math.abs(across) < 5) ff.applyHit(e, { dmg: 9, heavy: true, stun: 1, kb: fw.clone().multiplyScalar(28).setY(36), color: STONE });
      }
    }]] });
  },
});

ULT.tectonic = (f) => { // Continental Drift: rip a slab of the world out and hurl it
  const g = f.game; if (f.isPlayer) g.ui.toast("CONTINENTAL DRIFT", f.S.color, 1.6);
  f.invuln = 3; f.superArmor = 3;
  const base = f.pos.clone(); base.y = ground(g, base);
  if (!f.remote) { g.fx.crater(base.clone().addScaledVector(f.fwd(V()), 6), 20, { color: STONE }); }
  g.sfx3("crumble", base); g.fx.shake = Math.max(g.fx.shake, 1.2);
  const m = addMesh(g, ROCK_GEO, rockMat(0x6e5c4a), 0.5); m.position.copy(base);
  f.act({ name: "drift", dur: 2.1, noGrav: true, anim: (u, a) => (a.t < 1.3 ? POSE.hover(a.t) : ATK.throw((a.t - 1.3) * 2.5)), tick: (dt, a) => {
    if (a.t < 1.3) {
      f.vel.set(0, a.t < 0.8 ? 22 : 0, 0); const k = Math.min(1, a.t / 1.1);
      m.scale.setScalar(1 + 10 * k); m.position.lerpVectors(base, f.pos.clone().setY(f.pos.y + 16), k); m.rotation.y += dt * 1.5;
      if (Math.random() < 0.7) g.fx.rocksBurst(m.position.clone().setY(m.position.y - 8), 2, 12);
      const t = f.nearestEnemy(90); if (t) f.faceTo(t.pos, Math.min(1, dt * 6));
    } else f.vel.set(0, 0, 0);
  }, ev: [[1.3, (ff) => {
    const t = ff.nearestEnemy(90), to = t ? t.pos.clone() : ff.front(45, 0); to.y = ground(g, to);
    g.sfx3("whoosh", ff.pos);
    hurlRock(ff, m, m.position.clone(), to, { size: 11, r: 24, dmg: 30, up: 55, crater: 26, speed: 60, out: 34 });
  }]], onEnd: () => { if (m.parent && f.action && f.action.t < 1.3) dropMesh(g, m); } });
};

// =============================================================== FROSTBITE
// (chill / freeze / shatter are handled in combat.js: every Frostbite hit chills, frozen targets shatter for +50%)
function iceSpike(g, q, h, life = 1.4) {
  const m = addMesh(g, SPIKE_GEO, iceMat()); m.position.copy(q); m.scale.set(1.1, 0.01, 1.1); m.rotation.set(rand(-0.4, 0.4), rand(0, 6), rand(-0.4, 0.4));
  let t = 0;
  g.projectiles.push((dt) => { t += dt; m.scale.y = h * (t < 0.1 ? t / 0.1 : t < life ? 1 : Math.max(0.01, 1 - (t - life) / 0.3)); if (t > life + 0.3) { dropMesh(g, m); return false; } return true; });
}
const frostPuff = (g, p, n = 6, r = 2) => g.fx.burst({ pos: p, n, cell: "star", color: 0xffffff, color2: FROST, radius: r, speed: [1, 6], size: [1.4, 0.2], life: [0.3, 0.7], bright: 1.8 });

Object.assign(MOVES, {
  shards(f) { // a fan of ice shards that chill whoever they hit
    const g = f.game, tgt = f.aimAtTarget(50);
    f.act({ name: "shards", dur: 0.45, anim: (u) => ATK.throw(u * 1.3), ev: [[0.12, (ff) => {
      const start = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5);
      const base = tgt ? V().subVectors(tgt.chestV(V()), start).normalize() : (ff.flying && ff.in.aim && !ff.remote ? ff.in.aim.clone().normalize() : ff.fwd(V()));
      g.sfx3("glass", ff.pos);
      for (let k = 0; k < 5; k++) {
        const dir = base.clone().applyAxisAngle(UP, (k / 4 - 0.5) * 0.5); dir.y += rand(-0.03, 0.05); dir.normalize();
        const pos = start.clone(), m = addMesh(g, SHARD_GEO, iceMat(), 1); let t = 0;
        g.projectiles.push((dt) => {
          t += dt; pos.addScaledVector(dir, 95 * dt); m.position.copy(pos); m.lookAt(_a.copy(pos).add(dir));
          if (Math.random() < 0.5) frostPuff(g, pos, 1, 0.3);
          const e = ff.enemies().find((x) => x.chestV(_a).distanceTo(pos) < 2.2);
          if (e) ff.applyHit(e, { dmg: 4.5, stun: 0.45, chill: 2.5, kb: flat(dir).multiplyScalar(8).setY(4), sound: "glass", color: FROST });
          if (e || pos.y < ground(g, pos) + 0.3 || t > 0.8) { frostPuff(g, pos, 8, 1); dropMesh(g, m); return false; }
          return true;
        });
      }
    }]] });
  },

  fnova(f) { // freeze everyone close to you solid
    const g = f.game;
    f.act({ name: "fnova", dur: 0.8, anim: (u, a) => (a.t < 0.3 ? ATK.crouch(0) : ATK.roar(1)), tick: (dt, a) => {
      f.vel.x *= 0.6; f.vel.z *= 0.6;
      if (a.t < 0.3) frostPuff(g, f.chestV(V()), 3, 8);
    }, ev: [[0.3, (ff) => {
      const c = ff.chestV(V()), gp = ff.pos.clone(); gp.y = ground(g, gp);
      g.sfx3("glass", c); g.fx.flash = Math.max(g.fx.flash, 0.3); g.fx.flashColor = "#cfefff"; g.fx.shake = Math.max(g.fx.shake, 0.6);
      g.fx.flip("explosion", c, { size: 15, tint: ICE, bright: 1.1 });
      for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(gp.clone().setY(gp.y + 0.4), { color: k ? FROST : 0xffffff, r1: 12 + k * 5, dur: 0.5, normal: UP }), k * 80);
      for (let k = 0; k < 14; k++) { const a2 = (k / 14) * Math.PI * 2, q = gp.clone().add(V(Math.sin(a2) * rand(4, 12), 0, Math.cos(a2) * rand(4, 12))); q.y = ground(g, q) - 0.3; iceSpike(g, q, rand(2.5, 5), 1.2); }
      for (const e of ff.enemies()) { const d = e.chestV(V()).distanceTo(c); if (d < 13) ff.applyHit(e, { dmg: 9, stun: 0.6, freeze: 1.3, kb: V(), sound: "glass", color: ICE }); }
    }]] });
  },

  islide(f, p = {}) { // slide forward on a trail of ice; anyone you pass gets launched and chilled
    const g = f.game; f.aimAtTarget(40); const spd = p.speed || 90;
    const fw = f.fwd(V()), hit = new Set(), trail = [];
    f.invuln = Math.max(f.invuln, 0.2); g.sfx3("dash", f.pos);
    let drop = 0;
    f.act({ name: "islide", dur: p.dur || 0.55, anim: () => POSE.dash(0.5), tick: (dt, a) => {
      f.vel.x = fw.x * spd; f.vel.z = fw.z * spd;
      drop -= dt;
      if (drop <= 0) { drop = 0.04; const q = f.pos.clone(); q.y = ground(g, q) + 0.15;
        const m = new THREE.Mesh(DISC_GEO, new THREE.MeshStandardMaterial({ color: ICE, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.7, emissive: 0x3fa8ff, emissiveIntensity: 0.25 }));
        m.position.copy(q); m.scale.setScalar(3.2); g.scene.add(m); trail.push(m); frostPuff(g, q, 2, 1.5); }
      for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(f.pos) < 4) { hit.add(e); f.applyHit(e, { dmg: p.dmg || 8, heavy: true, stun: 0.9, chill: 3, freeze: p.freeze || 0, kb: f.right(V()).multiplyScalar(rand(-1, 1) < 0 ? -12 : 12).setY(32), color: FROST }); }
    }, onEnd: () => {
      // the trail lingers for a few seconds and chills anyone who walks on it
      let t = 0, tick = 0;
      g.projectiles.push((dt) => {
        t += dt; tick -= dt;
        if (tick <= 0 && !f.remote) { tick = 0.25; for (const e of f.enemies()) if (e.grounded && trail.some((m) => Math.hypot(e.pos.x - m.position.x, e.pos.z - m.position.z) < 3)) e.chill = Math.max(e.chill || 0, 1); }
        if (t > 3.6) for (const m of trail) m.material.opacity = Math.max(0, 0.7 * (1 - (t - 3.6) / 0.6));
        if (t > 4.2) { for (const m of trail) { g.scene.remove(m); m.material.dispose(); } return false; }
        return true;
      });
    } });
  },

  shatter(f) { // a heavy palm strike: shatters frozen enemies (+50%), freezes everyone else
    const g = f.game, tgt = f.aimAtTarget(8);
    f.act({ name: "shatter", dur: 0.62, anim: (u, a) => ATK.heavy(Math.min(1, a.t * 2.2)), tick: (dt, a) => { if (a.t < 0.2) { f.vel.x = f.fwd(_a).x * 20; f.vel.z = _a.z * 20; } else { f.vel.x *= 0.6; f.vel.z *= 0.6; } }, ev: [[0.22, (ff) => {
      const c = ff.front(2.6, 2.9);
      g.fx.flip("explosion", c, { size: 6, tint: ICE }); frostPuff(g, c, 10, 2);
      for (const e of ff.enemies()) {
        if (e.chestV(_a).distanceTo(c) > 4.2) continue;
        const iced = e.iceT > 0;
        ff.applyHit(e, { dmg: 14, heavy: true, stun: 1.1, freeze: iced ? 0 : 0.9, kb: iced ? ff.fwd(V()).multiplyScalar(50).setY(25) : V(0, 2, 0), sound: iced ? "glass" : "heavy", color: ICE });
      }
    }]] });
  },
});

ULT.frostbite = (f) => absZero(f, 48, "ABSOLUTE ZERO", 16);
function absZero(f, RR, title, dmg, after) { // a blizzard freezes everyone, then shatters them all
  const g = f.game; if (f.isPlayer) g.ui.toast(title, f.S.color, 1.6);
  f.invuln = 3.5; f.superArmor = 3.5;
  const c = f.pos.clone(), hit = new Set(); g.sfx3("vortex", c); g.mood = -0.5;
  f.act({ name: "zero", dur: 2.6, noGrav: true, anim: (u, a) => (a.t < 2 ? POSE.hover(a.t) : ATK.roar(1)), tick: (dt, a) => {
    f.vel.set(0, a.t < 0.5 ? 10 : 0, 0);
    const R = Math.min(RR, a.t * RR * 0.85);
    for (let k = 0; k < 6; k++) { const ang = rand(0, 6.28), rr = rand(0, R); g.fx.burst({ pos: V(c.x + Math.sin(ang) * rr, c.y + rand(1, 14), c.z + Math.cos(ang) * rr), n: 1, cell: "star", color: 0xffffff, color2: FROST, speed: [4, 10], size: [1.6, 0.3], life: [0.4, 0.8], bright: 1.6 }); }
    if (a.t < 1.25) for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(c) < R) { hit.add(e); f.applyHit(e, { dmg: 6, stun: 0.6, freeze: 2.3, kb: V(), sound: "glass", color: ICE, unblockable: true }); }
  }, ev: [[1.25, () => g.fx.ring(c.clone().setY(c.y + 1), { color: 0xffffff, r1: RR + 2, dur: 0.6, normal: UP })], [2.0, (ff) => {
    g.fx.flash = Math.max(g.fx.flash, 0.5); g.fx.flashColor = "#e0f6ff"; g.fx.shake = Math.max(g.fx.shake, 1.2); g.sfx3("boom", c);
    for (const e of hit) if (!e.ko) {
      const p = e.chestV(V()); g.fx.flip("explosion2", p, { size: 9, tint: ICE }); frostPuff(g, p, 16, 3);
      ff.applyHit(e, { dmg, heavy: true, stun: 1.2, kb: away(c, e.pos).multiplyScalar(30).setY(40), sound: "glass", color: ICE, unblockable: true });
    }
    if (after) after(ff, c, hit);
  }]], onEnd: () => { g.mood = 0; } });
}

// =============================================================== DEADEYE
// one shot: a straight line that stops at the first enemy (or everyone, if it pierces) or at the ground
function shoot(f, from, dir, o) {
  const g = f.game, range = o.range || 90, pierce = o.pierce || (f.awakened && f.style === "deadeye");
  let stop = range;
  for (let d = 2; d < range; d += 2.5) { _a.copy(from).addScaledVector(dir, d); if (_a.y < ground(g, _a)) { stop = d; break; } }
  const hits = [];
  for (const e of f.enemies()) {
    const c = e.chestV(V()), along = _b.subVectors(c, from).dot(dir);
    if (along < 0 || along > stop) continue;
    if (c.distanceTo(_a.copy(from).addScaledVector(dir, along)) < (o.width || 1.8)) hits.push([along, e]);
  }
  hits.sort((x, y) => x[0] - y[0]);
  const struck = pierce ? hits : hits.slice(0, 1);
  const end = from.clone().addScaledVector(dir, struck.length && !pierce ? struck[0][0] : stop);
  g.fx.bolt(from, end, { color: o.color || GOLD, width: o.thick || 0.07, dur: o.dur || 0.16, segs: 1 });
  g.fx.burst({ pos: from, n: 4, cell: "spark", color: 0xffffff, color2: o.color || GOLD, speed: [6, 14], size: [1.2, 0.2], life: [0.08, 0.16], bright: 2.2 });
  g.fx.burst({ pos: end, n: 5, cell: "spark4", color: 0xffffff, color2: o.color || GOLD, speed: [5, 12], size: [1.4, 0.2], life: [0.1, 0.25], bright: 2 });
  for (const [, e] of struck) f.applyHit(e, Object.assign({ dmg: o.dmg, stun: o.stun ?? 0.45, kb: flat(dir).multiplyScalar(o.kb ?? 8).setY(o.up ?? 4), shot: true, sound: o.heavy ? "heavy" : "hit", heavy: !!o.heavy, color: o.color || GOLD }, o.spec || {}));
  return struck.length;
}
const aimDir = (f, from, t, spread = 0) => {
  const d = t && !t.ko ? V().subVectors(t.chestV(V()), from).normalize() : (f.flying && f.in.aim && !f.remote ? f.in.aim.clone().normalize() : f.fwd(V()));
  if (spread) { d.applyAxisAngle(UP, rand(-spread, spread)); d.y += rand(-spread, spread) * 0.5; d.normalize(); }
  return d;
};
const muzzle = (f) => f.chestV(V()).addScaledVector(f.fwd(V()), 1.4).addScaledVector(f.right(V()), -0.6);

Object.assign(MOVES, {
  qdraw(f) { // three quick shots
    const g = f.game, tgt = f.aimAtTarget(80);
    const shot = (ff) => { g.sfx3("zap", ff.pos); const t = tgt && !tgt.ko ? tgt : ff.nearestEnemy(80, 0.3); if (t) ff.faceTo(t.pos); const m = muzzle(ff); shoot(ff, m, aimDir(ff, m, t, 0.02), { dmg: 4.5, range: 90 }); };
    f.act({ name: "qdraw", dur: 0.55, anim: () => ATK.point(), tick: () => { f.vel.x *= 0.7; f.vel.z *= 0.7; }, ev: [[0.08, shot], [0.2, shot], [0.32, shot]] });
  },

  snipe(f) { // aim, charge, then one huge shot that goes through everyone in a line
    const g = f.game, tgt = f.aimAtTarget(140), ch = 0.85;
    f.act({ name: "snipe", dur: ch + 0.4, noGrav: f.flying, anim: (u, a) => (a.t < ch ? ATK.point() : ATK.throw(0.3)), tick: (dt, a) => {
      f.vel.multiplyScalar(0.55);
      if (a.t < ch) {
        const t = tgt && !tgt.ko ? tgt : f.nearestEnemy(140, 0.4); if (t) f.faceTo(t.pos, Math.min(1, dt * 8));
        const m = muzzle(f), d = aimDir(f, m, t);
        if (Math.random() < 0.5) g.fx.bolt(m, m.clone().addScaledVector(d, 60), { color: 0xff3030, width: 0.03, dur: 0.05, segs: 1 }); // laser sight
        g.fx.burst({ pos: m, n: 1, cell: "magic", color: GOLD, radius: 1.5, speed: [-4, -1], size: [1, 0.2], life: [0.1, 0.2], bright: 2 });
      }
    }, ev: [[ch, (ff) => {
      const t = tgt && !tgt.ko ? tgt : ff.nearestEnemy(140, 0.4), m = muzzle(ff), d = aimDir(ff, m, t);
      g.sfx3("sonic", ff.pos); g.fx.shake = Math.max(g.fx.shake, 0.5); g.fx.fovKick = ff.isPlayer ? 6 : g.fx.fovKick;
      shoot(ff, m, d, { dmg: 20, range: 150, pierce: true, heavy: true, stun: 1.1, kb: 45, up: 14, thick: 0.18, dur: 0.35, width: 2.2, spec: { guardBreak: true } });
      ff.vel.addScaledVector(flat(d), -22);
    }]] });
  },

  roll(f) { // dodge roll away from danger, then pop off a shot
    const g = f.game, threat = f.nearestEnemy(30);
    const dir = threat ? away(threat.pos, f.pos) : f.fwd(V()).multiplyScalar(-1);
    if (f.in.mx || f.in.mz) { const want = V(f.in.mx || 0, 0, f.in.mz || 0); if (want.lengthSq() > 0.1 && !f.remote) dir.copy(want.normalize()); }
    f.invuln = Math.max(f.invuln, 0.4); g.sfx3("dash", f.pos);
    f.act({ name: "roll", dur: 0.5, anim: (u) => POSE.tumble(u * 2), tick: (dt, a) => { if (a.t < 0.32) { f.vel.x = dir.x * 55; f.vel.z = dir.z * 55; } else { f.vel.x *= 0.5; f.vel.z *= 0.5; } }, ev: [[0.36, (ff) => {
      const t = ff.nearestEnemy(70); if (t) ff.faceTo(t.pos); const m = muzzle(ff); g.sfx3("zap", ff.pos);
      shoot(ff, m, aimDir(ff, m, t), { dmg: 6, range: 80 });
    }]] });
  },

  smoke(f) { // smoke bomb: vanish (your next hit crits)
    const g = f.game, c = f.pos.clone();
    f.act({ name: "smoke", dur: 0.35, anim: (u) => ATK.throw(u * 1.5), ev: [[0.12, (ff) => {
      g.sfx3("teleport", c); g.fx.flip("puff", ff.chestV(V()), { size: 12, tint: 0x6a6470 });
      ff.invisible = 3.5; ff.critNext = true; ff.av.root.visible = false;
      let t = 0;
      g.projectiles.push((dt) => { t += dt; if (Math.random() < 0.8) g.fx.burst({ pos: V(c.x + rand(-6, 6), c.y + rand(0, 5), c.z + rand(-6, 6)), n: 1, cell: "smoke", alpha: true, color: 0x5a5660, color2: 0x2a2830, speed: [0.5, 2], size: [5, 9], life: [0.8, 1.4], a0: 0.55 }); return t < 3; });
    }]] });
  },
});

ULT.deadeye = (f) => showdown(f, 1, "FINAL SHOWDOWN");
function showdown(f, shots, title, after) { // lock onto everyone in sight, then shoot them all
  const g = f.game, targets = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 130).slice(0, 12);
  if (!targets.length) { f.ultUsed = false; if (f.isPlayer) g.ui.toast("No targets in sight", f.S.color, 1.2); return; }
  if (f.isPlayer) g.ui.toast(title, f.S.color, 1.6);
  f.invuln = 2.8; f.superArmor = 2.8; g.mood = -0.4; g.sfx3("counter", f.pos);
  let tick = 0;
  f.act({ name: "showdown", dur: 2.4 + (shots - 1) * 0.36, noGrav: f.flying, anim: () => ATK.point(), tick: (dt, a) => {
    f.vel.multiplyScalar(0.5);
    if (a.t > 1.6) return;
    tick -= dt;
    if (tick <= 0) { tick = 0.3; for (const e of targets) if (!e.ko) g.fx.ring(e.chestV(V()), { color: 0xff3030, r1: 3 + (1.6 - a.t) * 3, dur: 0.3 }); }
    const e = targets[Math.floor(a.t * 6) % targets.length]; if (e && !e.ko) f.faceTo(e.pos, Math.min(1, dt * 10));
  }, ev: [].concat(...Array.from({ length: shots }, (_, k) => targets.map((e, i) => [1.6 + k * 0.32 + i * 0.05, (ff) => {
    if (e.ko) return; ff.faceTo(e.pos); const m = muzzle(ff);
    g.sfx3("sonic", ff.pos); g.fx.flip("explosion2", e.chestV(V()), { size: 6, tint: GOLD });
    shoot(ff, m, aimDir(ff, m, e), { dmg: shots === 3 ? 9 : shots === 2 ? 13 : 22, range: 140, pierce: true, heavy: true, stun: 1.2, kb: k === shots - 1 ? 45 : 6, up: k === shots - 1 ? 22 : 3, thick: 0.14, dur: 0.3, spec: { unblockable: true } });
  }])), [1.65 + shots * 0.32, (ff) => { if (after) after(ff, targets); }]), onEnd: () => { g.mood = 0; } });
}

// =============================================================== ASCENSION I MOVES
Object.assign(MOVES, {
  // ---- Colossus (Tectonic I)
  boulder3(f) { // three boulders, one after another
    const g = f.game; f.aimAtTarget(50);
    const pull = (ff) => {
      const base = ff.front(3, 0).addScaledVector(ff.right(V()), rand(-3, 3)); base.y = ground(g, base);
      if (!ff.remote) { g.fx.crater(base, 4, { color: STONE }); if (ff.isPlayer) g.ascProgress("crater", 1, "tectonic"); }
      g.sfx3("crumble", base); g.fx.rocksBurst(base, 6, 14);
      const m = addMesh(g, ROCK_GEO, rockMat(), 2.2), top = ff.pos.clone().setY(ff.pos.y + 8); let t = 0;
      g.projectiles.push((dt) => {
        t += dt; m.position.lerpVectors(base, top.copy(ff.pos).setY(ff.pos.y + 8), Math.min(1, t / 0.18)); m.rotation.y += dt * 5;
        if (t < 0.2) return true;
        const tg = ff.nearestEnemy(55, 0.2), to = tg ? tg.chestV(V()).addScaledVector(tg.vel, 0.2) : ff.front(34, 0); if (!tg) to.y = ground(g, to);
        g.sfx3("whoosh", ff.pos); hurlRock(ff, m, m.position.clone(), to, { size: 2.2, r: 6.5, dmg: 10, up: 28, crater: 6, speed: 80 }); return false;
      });
    };
    f.act({ name: "boulder3", dur: 1.15, anim: (u, a) => ATK.throw(((a.t * 3.4) % 1)), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; const t = f.nearestEnemy(55, 0.2); if (t) f.faceTo(t.pos, 0.3); }, ev: [[0.1, pull], [0.4, pull], [0.7, pull]] });
  },
  spikefield(f) { // spikes burst out in six lines all around you
    const g = f.game, start = f.pos.clone(), hit = new Set();
    f.act({ name: "spikefield", dur: 0.95, anim: (u, a) => ATK.slamDown(Math.min(1, a.t * 2.5)), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.32, (ff) => {
      g.sfx3("crater", ff.pos); g.fx.shake = Math.max(g.fx.shake, 1);
      for (let k = 0; k < 6; k++) { const a2 = ff.yaw + (k / 6) * Math.PI * 2; spikeLine(ff, start, V(Math.sin(a2), 0, Math.cos(a2)), 6, hit, 11); }
    }]] });
  },
  quake2(f) { // Earthquake, then a bigger second slam
    const g = f.game;
    f.act({ name: "quake2", dur: 1.75, anim: (u, a) => ((a.t < 0.45 || (a.t > 0.8 && a.t < 1.25)) ? POSE.air(a.t) : ATK.slamDown(1)), tick: (dt, a) => {
      f.vel.x *= 0.7; f.vel.z *= 0.7;
      if ((a.t < 0.2 || (a.t > 0.8 && a.t < 1.0)) && (f.grounded || a.t > 0.8 && a.t < 0.85)) f.vel.y = a.t > 0.8 ? 42 : 30;
      if ((a.t > 0.3 && a.t < 0.45) || (a.t > 1.1 && a.t < 1.25)) f.vel.y = Math.min(f.vel.y, -100);
    }, ev: [[0.45, (ff) => { const c = ff.pos.clone(); c.y = ground(g, c); quakeBlast(ff, c, 24, 12); }], [1.25, (ff) => { const c = ff.pos.clone(); c.y = ground(g, c); quakeBlast(ff, c, 34, 16); g.fx.impactFrame(); }]] });
  },
  fortress(f) { // a full ring of rock walls around you
    const g = f.game, c = f.pos.clone();
    f.superArmor = Math.max(f.superArmor, 1);
    f.act({ name: "fortress", dur: 0.85, anim: (u, a) => ATK.roar(Math.min(1, a.t * 2)), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.3, (ff) => {
      g.sfx3("crumble", c); g.fx.shake = Math.max(g.fx.shake, 1);
      if (ff.isPlayer) g.ascProgress("wall", 1, "tectonic");
      for (let k = 0; k < 14; k++) {
        const a2 = (k / 14) * Math.PI * 2, q = c.clone().add(V(Math.sin(a2) * 12, 0, Math.cos(a2) * 12)); q.y = ground(g, q);
        if (!ff.remote) g.world.deform(q.x, q.z, 4.4, -14, false);
        g.fx.rocksBurst(q.clone().setY(q.y + 2), 4, 18);
      }
      for (const e of ff.enemies()) { const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z); if (Math.abs(d - 12) < 4) ff.applyHit(e, { dmg: 10, heavy: true, stun: 1.1, kb: away(c, e.pos).multiplyScalar(26).setY(38), color: STONE }); }
    }]] });
  },

  // ---- Permafrost (Frostbite I)
  spears(f) { // three big homing ice spears that freeze
    const g = f.game, tgt = f.aimAtTarget(55);
    const throwOne = (ff, side) => {
      const start = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5).addScaledVector(ff.right(V()), side * 1.5).setY(ff.pos.y + 4.5);
      const t0 = tgt && !tgt.ko ? tgt : ff.nearestEnemy(55, 0.2);
      const dir = t0 ? V().subVectors(t0.chestV(V()), start).normalize() : ff.fwd(V()), pos = start.clone(), m = addMesh(g, SHARD_GEO, iceMat(), 2.2); let t = 0;
      g.sfx3("glass", ff.pos);
      g.projectiles.push((dt) => {
        t += dt;
        const e0 = t > 0.08 ? ff.nearestEnemy(70, -2, pos) : null; if (e0) dir.lerp(V().subVectors(e0.chestV(V()), pos).normalize(), Math.min(1, dt * 4)).normalize();
        pos.addScaledVector(dir, 80 * dt); m.position.copy(pos); m.lookAt(_a.copy(pos).add(dir)); frostPuff(g, pos, 1, 0.5);
        const e = ff.enemies().find((x) => x.chestV(_a).distanceTo(pos) < 2.8);
        if (e) ff.applyHit(e, { dmg: 7, stun: 0.6, freeze: 0.9, kb: V(), sound: "glass", color: ICE });
        if (e || pos.y < ground(g, pos) + 0.3 || t > 1.4) { frostPuff(g, pos, 12, 1.5); g.fx.flip("explosion", pos, { size: 5, tint: ICE }); dropMesh(g, m); return false; }
        return true;
      });
    };
    f.act({ name: "spears", dur: 0.75, anim: (u, a) => ATK.throw(((a.t * 4) % 1)), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.1, (ff) => throwOne(ff, -1)], [0.3, (ff) => throwOne(ff, 0)], [0.5, (ff) => throwOne(ff, 1)]] });
  },
  bfield(f) { // a snowstorm that chills and chips, then freezes everyone still inside
    const g = f.game, tgt = f.aimAtTarget(45), c = (tgt ? tgt.pos.clone() : f.front(20, 0)); c.y = ground(g, c);
    f.act({ name: "bfield", dur: 0.5, anim: (u) => ATK.throw(u * 1.3) });
    g.sfx3("vortex", c);
    let t = 0, tick = 0;
    g.projectiles.push((dt) => {
      t += dt; tick -= dt;
      for (let k = 0; k < 5; k++) { const a2 = rand(0, 6.28), rr = rand(0, 14); g.fx.burst({ pos: V(c.x + Math.sin(a2) * rr, c.y + rand(0, 12), c.z + Math.cos(a2) * rr), n: 1, cell: "star", color: 0xffffff, color2: FROST, speed: [6, 14], size: [1.4, 0.3], life: [0.3, 0.6], bright: 1.4 }); }
      if (tick <= 0) { tick = 0.35; g.fx.ring(c.clone().setY(c.y + 0.5), { color: FROST, r1: 14, dur: 0.35, normal: UP }); for (const e of f.enemies()) if (e.pos.distanceTo(c) < 14) f.applyHit(e, { dmg: 1.4, stun: 0.25, chill: 1.5, kb: V(), quiet: true, sound: "hit", color: FROST }); }
      if (t > 3) { g.fx.flip("explosion", c.clone().setY(c.y + 3), { size: 16, tint: ICE }); g.sfx3("glass", c); for (const e of f.enemies()) if (e.pos.distanceTo(c) < 14) f.applyHit(e, { dmg: 6, stun: 0.6, freeze: 1.4, kb: V(), sound: "glass", color: ICE }); return false; }
      return true;
    });
  },
  aslide(f) { MOVES.islide(f, { dur: 0.8, speed: 110, freeze: 0.8, dmg: 9 }); },
  coffin(f) { // seal someone close in ice, then shatter it
    const g = f.game, tgt = f.aimAtTarget(10);
    f.act({ name: "coffin", dur: 0.6, anim: (u, a) => ATK.heavy(Math.min(1, a.t * 2.2)), tick: (dt, a) => { if (a.t < 0.18) { f.vel.x = f.fwd(_a).x * 24; f.vel.z = _a.z * 24; } else { f.vel.x *= 0.6; f.vel.z *= 0.6; } }, ev: [[0.2, (ff) => {
      const c = ff.front(2.8, 2.9), victims = ff.enemies().filter((e) => e.chestV(_a).distanceTo(c) < 5);
      g.sfx3("glass", c); frostPuff(g, c, 12, 2);
      for (const e of victims) ff.applyHit(e, { dmg: 6, stun: 0.8, freeze: 2.2, kb: V(), sound: "glass", color: ICE });
      setTimeout(() => { // the coffin explodes in ice spikes
        for (const e of victims) {
          if (e.ko) continue; const q = e.pos.clone(); q.y = ground(g, q) - 0.3;
          for (let k = 0; k < 7; k++) { const a2 = (k / 7) * 6.28; iceSpike(g, q.clone().add(V(Math.sin(a2) * 1.8, 0, Math.cos(a2) * 1.8)), rand(4, 7), 0.8); }
          g.fx.flip("explosion2", e.chestV(V()), { size: 9, tint: ICE });
          ff.applyHit(e, { dmg: 15, heavy: true, stun: 1.2, kb: V(0, 55, 0).addScaledVector(away(ff.pos, e.pos), 12), sound: "glass", color: ICE, unblockable: true });
        }
      }, 1000);
    }]] });
  },

  // ---- Marksman (Deadeye I)
  fan(f) { // six rapid shots spread across everyone in front
    const g = f.game; f.aimAtTarget(70); let n = 0;
    const shot = (ff) => {
      const list = ff.enemies().filter((e) => e.pos.distanceTo(ff.pos) < 70 && ff.fwd(_a).dot(away(ff.pos, e.pos, _b)) > 0.2);
      const t = list.length ? list[n++ % list.length] : null; if (t) ff.faceTo(t.pos, 0.6);
      const m = muzzle(ff); g.sfx3("zap", ff.pos); shoot(ff, m, aimDir(ff, m, t, t ? 0.015 : 0.12), { dmg: 3.6, range: 85 });
    };
    f.act({ name: "fan", dur: 0.8, anim: () => ATK.point(), tick: () => { f.vel.x *= 0.7; f.vel.z *= 0.7; }, ev: [0.08, 0.17, 0.26, 0.35, 0.44, 0.53].map((t) => [t, shot]) });
  },
  rail(f) { // quick-charge piercing shot
    const g = f.game, tgt = f.aimAtTarget(170), ch = 0.38;
    f.act({ name: "rail", dur: ch + 0.3, noGrav: f.flying, anim: () => ATK.point(), tick: (dt, a) => {
      f.vel.multiplyScalar(0.6);
      if (a.t < ch) { const t = tgt && !tgt.ko ? tgt : f.nearestEnemy(170, 0.4); if (t) f.faceTo(t.pos, Math.min(1, dt * 10)); g.fx.burst({ pos: muzzle(f), n: 2, cell: "magic", color: 0xfff0c0, radius: 1.5, speed: [-5, -1], size: [1.2, 0.2], life: [0.1, 0.2], bright: 2 }); }
    }, ev: [[ch, (ff) => {
      const t = tgt && !tgt.ko ? tgt : ff.nearestEnemy(170, 0.4), m = muzzle(ff);
      g.sfx3("sonic", ff.pos); g.fx.shake = Math.max(g.fx.shake, 0.4);
      shoot(ff, m, aimDir(ff, m, t), { dmg: 18, range: 175, pierce: true, heavy: true, stun: 1, kb: 38, up: 12, thick: 0.15, dur: 0.3, width: 2.2, color: 0xfff0c0 });
    }]] });
  },
  grapple(f) { // hook someone and yank them in for a kick, or zip forward
    const g = f.game, tgt = f.aimAtTarget(50) || f.nearestEnemy(50, 0.3), m = muzzle(f);
    const d = aimDir(f, m, tgt), hook = tgt && !tgt.ko && tgt.pos.distanceTo(f.pos) < 50;
    const end = hook ? tgt.chestV(V()) : m.clone().addScaledVector(d, 30);
    g.sfx3("whoosh", f.pos); g.fx.bolt(m, end, { color: 0xc0c0c8, width: 0.06, dur: 0.35, segs: 1 });
    if (hook) {
      f.act({ name: "grapple", dur: 0.75, anim: (u, a) => (a.t < 0.45 ? ATK.point() : ATK.kick(Math.min(1, (a.t - 0.45) * 3))), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.05, (ff) => {
        const pull = V().subVectors(ff.front(3, 0), tgt.pos); const dist = pull.length(); pull.normalize();
        ff.applyHit(tgt, { dmg: 3, stun: 1.2, kb: pull.multiplyScalar(Math.min(140, dist * 5)).setY(6), magnet: true, shot: true, color: GOLD, sound: "grab" });
      }], [0.5, (ff) => {
        if (tgt.ko || tgt.pos.distanceTo(ff.pos) > 12) return;
        g.fx.flip("explosion2", tgt.chestV(V()), { size: 6, tint: GOLD });
        ff.applyHit(tgt, { dmg: 10, heavy: true, stun: 1, kb: ff.fwd(V()).multiplyScalar(40).setY(30), color: GOLD });
      }]] });
    } else {
      f.act({ name: "grapple", dur: 0.45, anim: () => POSE.dash(0.5), tick: (dt, a) => { if (a.t < 0.32) { f.vel.copy(d).multiplyScalar(95); } else f.vel.multiplyScalar(0.6); } });
    }
  },
  flash(f) { // a flashbang that stuns everyone near it; you slip away invisible
    const g = f.game, tgt = f.aimAtTarget(40), to = tgt ? tgt.pos.clone() : f.front(18, 0); to.y = ground(g, to) + 1;
    f.act({ name: "flash", dur: 0.4, anim: (u) => ATK.throw(u * 1.4), ev: [[0.14, (ff) => {
      const from = ff.chestV(V()), pos = from.clone(), d = V().subVectors(to, from), T0 = 0.55, vel = V(d.x / T0, (d.y + 0.5 * 40 * T0 * T0) / T0, d.z / T0);
      const m = addMesh(g, SHARD_GEO, new THREE.MeshStandardMaterial({ color: 0x3a3a44, roughness: 0.6 }), 0.6); let t = 0;
      g.projectiles.push((dt) => {
        t += dt; vel.y -= 40 * dt; pos.addScaledVector(vel, dt); m.position.copy(pos); m.rotation.x += dt * 12;
        if (t < T0 + 0.05) return true;
        dropMesh(g, m); g.sfx3("clap", pos); g.fx.flip("explosion", pos, { size: 12, tint: 0xffffff, bright: 2 }); g.fx.ring(pos, { color: 0xffffff, r1: 16, dur: 0.35 });
        const me = g.player; if (me && me !== ff && me.pos.distanceTo(pos) < 16) { g.fx.flash = Math.max(g.fx.flash, 0.9); g.fx.flashColor = "#ffffff"; }
        for (const e of ff.enemies()) if (e.pos.distanceTo(pos) < 15) ff.applyHit(e, { dmg: 4, stun: 1.6, kb: V(), quiet: true, color: 0xffffff, keepHidden: true });
        return false;
      });
      ff.invisible = 2; ff.av.root.visible = false;
    }]] });
  },
});

// =============================================================== ASCENSION ULTIMATES
ULT.tectonicAsc = (f) => { // Tectonic Shift: the ground splits in every direction, then Continental Drift
  const g = f.game;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; T.fissure(f, { n: 7, dmg: 11, size: 8, color: 0xffa040 }, { noAct: true, dir: V(Math.sin(a), 0, Math.cos(a)), from: f.pos }); }
  setTimeout(() => { if (!f.ko) ULT.tectonic(f); if (f.isPlayer) g.ui.toast("TECTONIC SHIFT", f.S.color, 1.6); }, 450);
};
ULT.tectonicAsc2 = (f) => { // World Splitter: stone pillars pin everyone, then Tectonic Shift
  const g = f.game; if (f.isPlayer) g.ui.toast("WORLD SPLITTER", f.S.color, 1.6);
  f.invuln = 5; f.superArmor = 5;
  T.pillar(f, { n: 8, dmg: 10, r: 7, range: 140, color: 0xffe0a0 }, { noAct: true });
  setTimeout(() => { if (!f.ko) ULT.tectonicAsc(f); }, 700);
};
ULT.frostbiteAsc = (f) => absZero(f, 62, "GLACIAL AGE", 14, (ff, c) => { // then a forest of ice spikes
  const g = ff.game;
  for (let k = 0; k < 40; k++) { const a2 = rand(0, 6.28), rr = rand(4, 50), q = c.clone().add(V(Math.sin(a2) * rr, 0, Math.cos(a2) * rr)); q.y = ground(g, q) - 0.3; setTimeout(() => iceSpike(g, q, rand(5, 10), 1.6), rr * 8); }
  for (const e of ff.enemies()) if (e.pos.distanceTo(c) < 55) setTimeout(() => { if (!e.ko) ff.applyHit(e, { dmg: 8, heavy: true, stun: 1, kb: V(0, 45, 0), sound: "glass", color: ICE }); }, e.pos.distanceTo(c) * 8);
});
ULT.frostbiteAsc2 = (f) => absZero(f, 72, "FROZEN WORLD", 12, (ff) => { // then frozen pillars crash down on everyone
  for (let k = 0; k < 2; k++) setTimeout(() => { if (!ff.ko) T.pillar(ff, { n: 8, dmg: 8, r: 6, range: 140, color: 0xeaf8ff }, { noAct: true }); }, 250 + k * 700);
});
ULT.deadeyeAsc = (f) => showdown(f, 2, "BULLET TIME");
ULT.deadeyeAsc2 = (f) => showdown(f, 3, "JUDGEMENT", (ff) => { if (!ff.ko) T.pillar(ff, { n: 8, dmg: 10, r: 6, range: 140, color: 0xff8060 }, { noAct: true }); });

export const NEW_STYLE_RANGE = {
  boulder: [8, 50], spikes: [4, 34], quake: [0, 20], rwall: [3, 14],
  shards: [5, 45], fnova: [0, 11], islide: [4, 40], shatter: [0, 6],
  qdraw: [8, 75], snipe: [18, 120], roll: [0, 10], smoke: [0, 8],
  boulder3: [8, 50], spikefield: [0, 22], quake2: [0, 26], fortress: [0, 13],
  spears: [6, 50], bfield: [8, 42], aslide: [4, 50], coffin: [0, 6],
  fan: [6, 60], rail: [20, 150], grapple: [8, 45], flash: [6, 35],
};
