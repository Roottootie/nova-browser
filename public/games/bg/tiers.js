// Neon Battlegrounds — the move engine for awakened move sets and Ascension II.
// Every move in TIER_DEFS (config.js) is one of these attack types with its own numbers and colour.
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { TIER_DEFS } from "./config.js";
import { MOVES, ULT, grabAttempt, release, kbFrom, timeStopUlt, V, rand, clamp, UP } from "./combat.js";

const _a = V();
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to, out = V()) => { out.subVectors(to, from).setY(0); if (out.lengthSq() < 1e-4) out.set(0, 0, 1); return out.normalize(); };
const flat = (d) => { const v = d.clone().setY(0); if (v.lengthSq() < 1e-4) v.set(0, 0, 1); return v.normalize(); };
const near = (f, r) => f.enemies().filter((e) => !e.ko && e.pos.distanceTo(f.pos) < r).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos));
function orb(g, color, size = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.scale.setScalar(size); m.layers.set(1); g.scene.add(m); return m;
}
const drop = (g, m) => { g.scene.remove(m); m.geometry.dispose(); m.material.dispose(); };
function ghostAt(f, p, yaw, color, dur, op = 0.45) {
  const r = f.av.root, p0 = r.position.clone(), r0 = r.rotation.clone();
  r.position.copy(p); r.rotation.set(0.35, yaw, 0, "YXZ"); f.game.fx.ghost(f.av, color, dur, op);
  r.position.copy(p0); r.rotation.copy(r0); r.updateMatrixWorld(true);
}
function boom(g, f, p, r, dmg, up, color, o = {}) { // explosion that hurts everyone within r
  g.fx.flip("explosion2", p, { size: r * 1.3, tint: color }); g.fx.ring(p, { color, r1: r * 1.6, dur: 0.4 });
  g.fx.shake = Math.max(g.fx.shake, Math.min(1.2, r / 14)); g.sfx3(r > 10 ? "boom" : "heavy", p);
  for (const e of f.enemies()) { if (o.skip && o.skip.has(e)) continue; const d = e.chestV(V()).distanceTo(p); if (d < r) { if (o.hit) o.hit.add(e); f.applyHit(e, { dmg: dmg * (1 - (d / r) * 0.4), heavy: true, stun: 1, kb: away(p, e.pos).multiplyScalar(o.out ?? 16).setY(up) }); } }
}

// ---------------------------------------------------------------- attack types
const T = {
  rush(f, p) {
    const g = f.game, range = p.range || 12, t = f.nearestEnemy(range); f.aimAtTarget(range);
    const N = p.hits, step = Math.min(0.07, 1 / N), ev = [], end = 0.12 + N * step;
    let ang = t ? Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z) : 0;
    const orbit = p.orbit && t;
    if (orbit) f.invuln = Math.max(f.invuln, 0.3);
    for (let k = 0; k < N; k++) ev.push([0.12 + k * step, (ff) => {
      if (orbit) {
        if (t.ko) return;
        ang += 2.2 + rand(-0.4, 0.4); const from = ff.chestV(V());
        if (k % 2 === 0) g.fx.ghost(ff.av, p.color, 0.2, 0.3);
        ff.pos.set(t.pos.x + Math.sin(ang) * 2.5, 0, t.pos.z + Math.cos(ang) * 2.5); ff.pos.y = Math.max(t.pos.y, ground(g, ff.pos)); ff.faceTo(t.pos);
        g.fx.bolt(from, ff.chestV(V()), { color: p.color, width: 0.07, dur: 0.12, segs: 4 });
        if (!t.remote && !ff.remote) t.vel.set(0, t.grounded ? 0 : 2, 0);
        ff.applyHit(t, { dmg: p.dmg, stun: 0.7, kb: V().set(0, t.grounded ? 0 : 3, 0), sound: k % 3 ? "hit" : "heavy", color: p.color });
      } else {
        ff.hitSphere(ff.front(2.8), 2.6, { dmg: p.dmg, stun: 0.6, kb: ff.fwd(V()).multiplyScalar(6), magnet: true, color: p.color, sound: "hit" }, new Set());
        g.fx.burst({ pos: ff.front(2.6), n: 2, cell: "trace", color: p.color, dir: ff.fwd(V()), spread: 0.35, speed: [6, 14], size: [2, 0.4], life: [0.1, 0.2], bright: 1.6 });
      }
    }]);
    ev.push([end + 0.08, (ff) => {
      const spec = { dmg: p.fin, heavy: true, stun: 1, kb: kbFrom(ff, p.fwd, p.up), fx: (q) => { g.fx.flip("explosion2", q, { size: 10, tint: p.color }); g.fx.ring(q, { color: p.color, r1: 10, normal: ff.fwd(V()) }); g.fx.shake = Math.max(g.fx.shake, 0.8); } };
      if (orbit) { if (!t.ko) { ff.faceTo(t.pos); ff.applyHit(t, spec); } } else ff.hitSphere(ff.front(2.9), 3, spec, new Set());
    }]);
    g.sfx3("whoosh", f.pos);
    f.act({ name: "tpl_rush", dur: end + 0.3, noGrav: orbit || f.flying, anim: (u, a) => (a.fired % 2 ? ATK.jab((a.t / step) % 1, 1) : ATK.kick((a.t / step) % 1)), tick: (dt, a) => {
      if (orbit) { f.vel.set(0, 0, 0); return; }
      if (a.t < 0.15 && t && f.pos.distanceTo(t.pos) > 3.5) { _a.subVectors(t.pos, f.pos).normalize(); f.vel.set(_a.x * 55, f.flying ? _a.y * 55 : f.vel.y, _a.z * 55); }
      else { f.fwd(_a); f.vel.x = _a.x * 8; f.vel.z = _a.z * 8; }
    }, ev });
  },

  nova(f, p, o = {}) {
    const g = f.game, ch = p.charge || 0.4; let tick = 0;
    const go = (ff) => {
      const c = ff.chestV(V());
      g.fx.flip("explosion", c, { size: p.r * 1.1, tint: p.color, bright: 1.2 }); g.fx.kaboom(c, Math.min(16, p.r * 0.5));
      for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(c, { color: k ? p.color : 0xffffff, r1: p.r * (1.2 + k * 0.5), dur: 0.5 + k * 0.15 }), k * 90);
      g.fx.shake = Math.max(g.fx.shake, Math.min(1.6, p.r / 18)); g.fx.distort = Math.max(g.fx.distort, 0.8); g.fx.flash = Math.max(g.fx.flash, 0.25); g.fx.flashColor = "#" + new THREE.Color(p.color).getHexString();
      g.sfx3("boom", c);
      const gp = c.clone(); gp.y = ground(g, gp);
      if (p.crater && !ff.remote && c.y - gp.y < 12) g.fx.crater(gp, Math.min(30, p.crater), { color: p.color });
      if (g.destruct) g.destruct.blast(c, p.r, 40 + p.r);
      for (const e of ff.enemies()) { const d = e.chestV(V()).distanceTo(c); if (d < p.r) ff.applyHit(e, { dmg: p.dmg * (1 - (d / p.r) * 0.45), heavy: true, stun: 1.1, kb: away(c, e.pos).multiplyScalar(30).setY(p.up || 30) }); }
    };
    if (o.noAct) return go(f);
    f.act({ name: "tpl_nova", dur: ch + 0.55, anim: (u, a) => (a.t < ch ? ATK.crouch(0) : ATK.roar(1)), tick: (dt, a) => {
      f.vel.x *= 0.7; f.vel.z *= 0.7;
      if (a.t >= ch) return;
      g.fx.burst({ pos: f.chestV(V()), n: 3, cell: "magic", color: p.color, radius: p.pull ? p.r : 5, speed: [-14, -5], size: [1.6, 0.2], life: [0.2, 0.4], bright: 2 });
      if (!p.pull) return;
      tick -= dt;
      if (tick <= 0) { tick = 0.12; const c = f.chestV(V()); for (const e of f.enemies()) { _a.subVectors(c, e.chestV(V())); const d = _a.length(); if (d < p.r * 1.4 && d > 2) { _a.normalize(); f.applyHit(e, { dmg: 0.6, stun: 0.5, kb: _a.clone().multiplyScalar(Math.min(22, d * 1.6)), quiet: true, sound: "hit", color: p.color }); } } }
    }, ev: [[ch, go]] });
  },

  bolts(f, p) {
    const g = f.game, tgt = f.aimAtTarget(55);
    f.act({ name: "tpl_bolts", dur: 0.45, anim: (u) => ATK.throw(u * 1.2), ev: [[0.12, (ff) => {
      const start = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5);
      const base = tgt ? V().subVectors(tgt.chestV(V()), start).normalize() : (ff.flying && ff.in.aim && !ff.remote ? ff.in.aim.clone().normalize() : ff.fwd(V()));
      g.sfx3("zap", ff.pos);
      for (let k = 0; k < p.n; k++) {
        const off = p.n > 1 ? (k / (p.n - 1) - 0.5) * 2 * (p.spread || 0.3) : 0;
        const dir = base.clone().applyAxisAngle(UP, off); dir.y += rand(-0.04, 0.08); dir.normalize();
        const pos = start.clone(), m = orb(g, p.color, p.size || 1); let T = 0;
        g.projectiles.push((dt) => {
          T += dt;
          if (p.homing && T > 0.1) { const e = near(ff, 60).find((x) => x.chestV(_a).sub(pos).normalize().dot(dir) > 0.2); if (e) dir.lerp(e.chestV(V()).sub(pos).normalize(), Math.min(1, dt * 6 * p.homing)).normalize(); }
          pos.addScaledVector(dir, (p.speed || 80) * dt); m.position.copy(pos);
          g.fx.burst({ pos, n: 1, cell: "flame", color: 0xffffff, color2: p.color, speed: [0, 2], size: [2.2 * (p.size || 1), 0.3], life: [0.12, 0.25], bright: 1.8 });
          const hitE = ff.enemies().some((e) => e.chestV(_a).distanceTo(pos) < 2 + (p.size || 1));
          if (hitE || pos.y < ground(g, pos) + 0.5 || T > 1.8) { boom(g, ff, pos, p.r || 4, p.dmg, 14, p.color, { out: 14 }); drop(g, m); return false; }
          return true;
        });
      }
    }]] });
  },

  beam(f, p) {
    const g = f.game, tgt = f.aimAtTarget(p.len); const ch = 0.35; let tick = 0, mesh = null, core = null;
    const geo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5);
    const make = (c, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.layers.set(1); m.frustumCulled = false; g.scene.add(m); return m; };
    let rec = null;
    const cleanup = () => { if (rec) { rec.dead = true; rec.on = false; const B = g.beams || []; const i = B.indexOf(rec); if (i >= 0) B.splice(i, 1); if (f._beam === rec) f._beam = null; rec = null; } if (mesh) { g.scene.remove(mesh); g.scene.remove(core); mesh.material.dispose(); core.material.dispose(); geo.dispose(); mesh = null; } };
    const dir = f.fwd(V());
    f.act({ name: "tpl_beam", dur: ch + p.dur + 0.2, noGrav: f.flying, anim: (u, a) => (a.t < ch ? ATK.crouch(0) : ATK.point()), tick: (dt, a) => {
      f.vel.multiplyScalar(0.6);
      const start = f.chestV(V()).addScaledVector(f.fwd(V()), 1.2);
      if (tgt && !tgt.ko) dir.lerp(tgt.chestV(V()).sub(start).normalize(), Math.min(1, dt * 3)).normalize();
      else if (f.flying && f.in.aim && !f.remote) dir.copy(f.in.aim).normalize();
      f.yaw = Math.atan2(dir.x, dir.z);
      if (!rec) { rec = { f, start: V(), dir, len: p.len, color: p.color, dmg: p.dmg, on: false, clash: null }; (g.beams = g.beams || []).push(rec); f._beam = rec; } // beams can clash (extras.js)
      rec.start.copy(start);
      if (rec.clash && a.t < ch) a.t = ch; // pulled into a clash mid-charge: fire now
      if (a.t < ch) { g.fx.burst({ pos: start, n: 3, cell: "magic", color: p.color, radius: 3, speed: [-8, -3], size: [1.4, 0.2], life: [0.15, 0.3], bright: 2 }); return; }
      if (a.t > ch + p.dur) { cleanup(); return; }
      if (!mesh) { mesh = make(p.color, 0.55); core = make(0xffffff, 0.9); g.sfx3("zap", f.pos); g.fx.fovKick = f.isPlayer ? 5 : g.fx.fovKick; }
      rec.on = true;
      const L = rec.clash ? Math.max(1, rec.clashLen) : p.len;
      const end = start.clone().addScaledVector(dir, L), w = (p.width || 2.5) * (rec.clash ? 1.35 : 1) * (0.85 + Math.sin(a.t * 50) * 0.15);
      mesh.position.copy(start); mesh.lookAt(end); mesh.scale.set(w * 0.5, w * 0.5, L);
      core.position.copy(start); core.lookAt(end); core.scale.set(w * 0.2, w * 0.2, L);
      if (rec.clash) { a.t = Math.min(a.t, ch + p.dur - 0.05); return; } // locked in a clash: hold the beam, no damage
      g.fx.burst({ pos: end, n: 2, cell: "spark", color: 0xffffff, color2: p.color, speed: [6, 16], size: [1.6, 0.2], life: [0.15, 0.3], bright: 2 });
      g.fx.shake = Math.max(g.fx.shake, 0.25);
      tick -= dt;
      if (tick <= 0) {
        tick = 0.1; const per = p.dmg / Math.max(1, p.dur / 0.1);
        for (const e of f.enemies()) {
          const c = e.chestV(V()), tt = clamp(V().subVectors(c, start).dot(dir), 0, p.len);
          if (e._beam && !e._beam.dead && e._beam.dir.dot(dir) < -0.5) continue; // they're answering with a beam: that's a clash, not a hit
          if (c.distanceTo(start.clone().addScaledVector(dir, tt)) < (p.width || 2.5) + 1) f.applyHit(e, { dmg: per, stun: 0.5, kb: flat(dir).multiplyScalar(10).setY(2), quiet: true, sound: "hit", color: p.color });
        }
      }
    }, onEnd: cleanup });
  },

  rain(f, p) {
    const g = f.game, tgt = f.aimAtTarget(50);
    const aim = tgt ? tgt.pos.clone() : f.front(22, 0); aim.y = ground(g, aim);
    f.act({ name: "tpl_rain", dur: 0.6, anim: () => ATK.point() });
    g.fx.ring(aim.clone().setY(aim.y + 0.3), { color: p.color, r0: 1, r1: p.spread || 9, dur: 1.1 });
    for (let k = 0; k < p.n; k++) {
      const spot = k === 0 ? aim.clone() : aim.clone().add(V().set(rand(-1, 1) * (p.spread || 8), 0, rand(-1, 1) * (p.spread || 8))); spot.y = ground(g, spot);
      const pos = spot.clone().add(V().set(rand(-25, 25), 130, rand(-25, 25))), vel = V().subVectors(spot, pos).normalize().multiplyScalar(200);
      const m = orb(g, 0xffffff, 1.3); m.visible = false; let T = -0.3 - k * 0.16;
      g.projectiles.push((dt) => {
        T += dt; if (T < 0) return true;
        m.visible = true; pos.addScaledVector(vel, dt); m.position.copy(pos);
        g.fx.burst({ pos, n: 2, cell: "flame", color: 0xffffff, color2: p.color, speed: [0, 3], size: [3.5, 0.5], life: [0.2, 0.4], bright: 1.8 });
        if (pos.y <= ground(g, pos) + 1 || T > 2) {
          const hp = pos.clone(); hp.y = ground(g, hp);
          if (!f.remote) g.fx.crater(hp, Math.min(12, (p.r || 6) * 0.9), { color: p.color });
          boom(g, f, hp.clone().setY(hp.y + 1.5), p.r || 6, p.dmg, 32, p.color, { out: 12 });
          drop(g, m); return false;
        }
        return true;
      });
    }
  },

  grab(f, p, o = {}) {
    const g = f.game;
    grabAttempt(f, o.id || "tplgrab", (ff) => {
      if (p.mode === "sky") {
        let phase = 0, p1 = 0;
        ff.act({ name: "tpl_grabsky", dur: 4, noGrav: true, anim: (u, a) => (phase < 2 ? POSE.fly(a.t) : ATK.meteor(0)), tick: (dt, a) => {
          if (phase === 0) { ff.vel.set(0, 120, 0); g.fx.burst({ pos: ff.pos, n: 2, cell: "trace", color: p.color, dir: V().set(0, -1, 0), spread: 0.1, speed: [10, 25], size: [3, 1], life: [0.2, 0.3], bright: 1.6 }); if (a.t > 0.8) { phase = 1; p1 = a.t; } }
          else if (phase === 1) { ff.vel.multiplyScalar(0.7); if (a.t - p1 > 0.15) phase = 2; }
          else {
            ff.vel.set(0, -200, 0); g.fx.burst({ pos: ff.chestV(V()), n: 2, cell: "flame", color: 0xffffff, color2: p.color, speed: [0, 3], size: [4, 0.6], life: [0.2, 0.35], bright: 1.8 });
            const gy = ground(g, ff.pos);
            if (ff.pos.y - gy < 4 || ff.grounded) {
              const q = ff.pos.clone().setY(gy);
              if (!ff.remote) g.fx.crater(q, 14, { color: p.color });
              g.fx.flip("explosion", q.clone().setY(q.y + 3), { size: 16, tint: p.color }); g.fx.shake = 1.2; g.sfx3("boom", q);
              release(ff, kbFrom(ff, 18, 40), p.dmg); ff.vel.set(0, 18, 0); ff.endAction();
            }
          }
        }, onEnd: () => { if (ff.grabbing) release(ff, V().set(0, -50, 0), p.dmg * 0.4); } });
      } else if (p.mode === "spin") {
        let ang = ff.yaw;
        ff.act({ name: "tpl_grabspin", dur: 1.3, holdLow: true, hold: (t) => { t.pos.set(ff.pos.x + Math.sin(ang) * 6, ff.pos.y + 3, ff.pos.z + Math.cos(ang) * 6); }, anim: (u, a) => (a.t < 1 ? ATK.spin(a.t) : ATK.throw((a.t - 1) / 0.3)), tick: (dt, a) => { ff.vel.x *= 0.5; ff.vel.z *= 0.5; if (a.t < 1) { ang += dt * (5 + a.t * 9); ff.yaw = ang; } }, ev: [[1, (fx) => {
          fx.yaw = ang; const t2 = release(fx, V().set(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(90).setY(22), p.dmg);
          if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 10, tint: p.color }); g.fx.shake = Math.max(g.fx.shake, 0.7); g.sfx3("heavy", fx.pos); }
        }]], onEnd: () => { if (ff.grabbing) release(ff, kbFrom(ff, 30, 15), 3); } });
      } else { // slam
        let side = 1; const ev = [];
        for (let k = 0; k < 3; k++) ev.push([0.2 + k * 0.28, (fx) => {
          const t = fx.grabbing; if (!t) return; side = k % 2 ? 1 : -1;
          const q = fx.pos.clone().addScaledVector(fx.right(V()), side * 3); q.y = ground(g, q);
          if (!fx.remote) g.fx.crater(q, 6, { color: p.color });
          g.fx.flip("explosion", q.clone().setY(q.y + 1.5), { size: 7, tint: p.color }); g.sfx3("crater", q); g.fx.shake = Math.max(g.fx.shake, 0.7);
          fx.applyHit(t, { dmg: p.dmg * 0.17, stun: 9, unblockable: true, sound: "heavy" }); t.grabbedBy = fx;
        }]);
        ev.push([1.08, (fx) => { const t2 = release(fx, kbFrom(fx, 75, 28), p.dmg * 0.5); if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 10, tint: p.color }); g.sfx3("boom", fx.pos); } }]);
        ff.act({ name: "tpl_grabslam", dur: 1.35, holdLow: true, hold: (t) => { const a = ff.action, lift = a && a.t < 1.05 ? Math.max(0, 1 - (((a.t - 0.06) % 0.28) / 0.28) * 1.6) * 3.5 : 3; t.pos.copy(ff.pos).addScaledVector(ff.right(V()), side * 3); t.pos.y = ground(g, t.pos) + 0.3 + lift; }, anim: (u, a) => (a.t < 1.05 ? ATK.slamDown(((a.t - 0.06) % 0.28) / 0.28) : ATK.throw((a.t - 1.05) / 0.3)), tick: () => { ff.vel.x *= 0.7; ff.vel.z *= 0.7; }, ev });
      }
    });
  },

  chain(f, p) {
    const g = f.game, list = near(f, p.range || 34).slice(0, p.n);
    if (!list.length) { if (f.isPlayer) g.ui.toast("No one in range"); return false; }
    const seq = Array.from({ length: Math.max(3, Math.min(p.n, list.length)) }, (_, i) => list[i % list.length]);
    f.invuln = Math.max(f.invuln, 0.3 + seq.length * 0.18);
    const ev = seq.map((t, k) => [0.05 + k * 0.18, (ff) => {
      if (t.ko) return; const from = ff.chestV(V());
      g.fx.flip("puff", from, { size: 4.5, tint: p.color, normal: true });
      t.fwd(_a); ff.pos.copy(t.pos).addScaledVector(_a, -2.6); ff.pos.y = Math.max(ground(g, ff.pos), t.pos.y); ff.faceTo(t.pos);
      g.fx.bolt(from, ff.chestV(V()), { color: p.color, width: 0.1, dur: 0.22 }); g.sfx3("teleport", ff.pos);
      const last = k === seq.length - 1;
      ff.applyHit(t, { dmg: last ? p.dmg * 1.4 : p.dmg, heavy: last, stun: 1, kb: last ? kbFrom(ff, 40, 18) : kbFrom(ff, 4, 3), fx: (q) => g.fx.flip("smallhit", q, { size: 7, tint: p.color }) });
    }]);
    f.act({ name: "tpl_chain", dur: 0.2 + seq.length * 0.18, noGrav: true, anim: (u, a) => ATK.kick(Math.max(0, (a.t - 0.05) / 0.18) % 1), tick: () => f.vel.set(0, 0, 0), ev });
  },

  vortex(f, p) {
    const g = f.game, tgt = f.aimAtTarget(28);
    const c = tgt ? tgt.chestV(V()) : f.front(14, 3);
    f.act({ name: "tpl_vortex", dur: 0.45, anim: (u) => ATK.throw(u * 1.2) });
    g.sfx3("vortex", c);
    const swirl = g.fx.flip("vortex", c, { size: p.r * 0.9, tint: p.color, bright: 1.3, loop: true, dur: 0.7, life: p.dur });
    const core = orb(g, p.color, 2); let T = 0, tick = 0;
    g.projectiles.push((dt) => {
      T += dt; core.scale.setScalar(1.5 + Math.sin(T * 30) * 0.3);
      g.fx.burst({ pos: c, n: 3, cell: "magic", color: 0xffffff, color2: p.color, radius: p.r * 0.7, speed: [-14, -6], size: [1.4, 0.2], life: [0.3, 0.5], bright: 2 });
      tick -= dt;
      if (tick <= 0 && T < p.dur) { tick = 0.15; for (const e of f.enemies()) { _a.subVectors(c, e.chestV(V())); const d = _a.length(); if (d < p.r && d > 0.8) { _a.normalize(); f.applyHit(e, { dmg: 0.8, stun: 0.45, kb: _a.clone().multiplyScalar(Math.min(20, d * 2.2)), quiet: true, sound: "hit", color: p.color }); } } }
      core.position.copy(c);
      if (T >= p.dur || f.ko) { drop(g, core); if (swirl) swirl.life = Math.max(0.001, swirl.t); boom(g, f, c, 8, p.dmg, 42, p.color, { out: 14 }); return false; }
      return true;
    });
  },

  fissure(f, p, o = {}) {
    const g = f.game; if (!o.noAct) f.aimAtTarget(30);
    const fw = o.dir ? o.dir.clone() : f.fwd(V()), start = o.from ? o.from.clone() : f.pos.clone(), hit = new Set();
    const go = (ff) => {
      g.sfx3("crater", ff.pos); g.fx.shake = Math.max(g.fx.shake, 0.9);
      for (let k = 0; k < p.n; k++) setTimeout(() => {
        const q = start.clone().addScaledVector(fw, 5 + k * 5.5); q.y = ground(g, q);
        if (!ff.remote) g.fx.crater(q, Math.min(14, p.size || 7), { color: p.color });
        g.fx.flip("explosion", q.clone().setY(q.y + 2), { size: (p.size || 7) * 1.1, tint: p.color }); g.fx.rocksBurst(q, 5, 22);
        for (const e of ff.enemies()) if (!hit.has(e) && e.pos.distanceTo(q) < (p.size || 7) * 0.8) { hit.add(e); ff.applyHit(e, { dmg: p.dmg, heavy: true, stun: 1.1, kb: fw.clone().multiplyScalar(10).setY(50) }); }
      }, k * 55);
    };
    if (o.noAct) return go(f);
    f.act({ name: "tpl_fissure", dur: 0.95, anim: (u, a) => ATK.slamDown(Math.min(1, a.t * 2.5)), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.32, go]] });
  },

  juggle(f, p) {
    const g = f.game; f.aimAtTarget(10); let victim = null;
    f.act({ name: "tpl_juggle", dur: 1.25, noGrav: true, anim: (u, a) => (a.t < 0.4 ? ATK.uppercut(a.t * 2.5) : a.t < 0.8 ? POSE.air(30) : ATK.slamDown((a.t - 0.8) * 2.2)), tick: (dt, a) => {
      if (a.t < 0.2) { f.fwd(_a); f.vel.set(_a.x * 20, 0, _a.z * 20); }
      else if (a.t < 0.75) { if (victim) f.vel.y *= 0.96; else if (a.t > 0.35) f.endAction(); }
      else f.vel.set(0, Math.min(f.vel.y, 0), 0);
    }, ev: [
      [0.2, (ff) => { const set = new Set(); const n = ff.hitSphere(ff.front(2.6), 2.8, { dmg: p.dmg * 0.4, heavy: true, stun: 1.4, kb: V().set(0, 72, 0), fx: (q) => { g.fx.flip("wheel", q, { size: 8, tint: p.color }); g.fx.ring(q, { color: p.color, r1: 8 }); } }, set);
        if (n || ff.remote) { victim = [...set][0] || ff.nearestEnemy(8); if (victim) { ff.vel.set(0, 74, 0); g.sfx3("whoosh", ff.pos); } } }],
      [0.78, (ff) => { if (!victim || victim.ko) return; g.fx.ghost(ff.av, p.color, 0.3); ff.pos.copy(victim.pos).setY(victim.pos.y + 3.2); ff.faceTo(victim.pos);
        ff.applyHit(victim, { dmg: p.dmg * 0.6, heavy: true, stun: 1, kb: V().set(0, -120, 0), fx: (q) => { g.fx.flip("explosion2", q, { size: 11, tint: p.color }); g.fx.shake = Math.max(g.fx.shake, 0.9); } });
        if (!victim.remote) victim.slamDmg = true; }],
    ] });
  },

  clones(f, p, o = {}) {
    const g = f.game, targets = near(f, 45).slice(0, p.n);
    const share = targets.length ? Math.min(1, 0.35 + (0.65 * targets.length) / p.n) : 1; // clones piling onto one target hit softer
    if (!o.noAct) { g.sfx3("vortex", f.pos); f.act({ name: "tpl_clones", dur: 0.55, anim: (u) => ATK.roar(u) }); }
    const base = f.pos.clone(), y0 = f.yaw;
    for (let k = 0; k < p.n; k++) {
      const t = targets.length ? targets[k % targets.length] : null, ang = y0 + (k - (p.n - 1) / 2) * 0.6;
      const c = { p: base.clone().add(V().set(Math.sin(ang) * 3, 0, Math.cos(ang) * 3)), yaw: ang, t: 0, gT: 0, dir: V().set(Math.sin(ang), 0, Math.cos(ang)) };
      g.fx.flip("puff", c.p.clone().setY(c.p.y + 2.5), { size: 5, tint: p.color, normal: true });
      g.projectiles.push((dt) => {
        c.t += dt; let done = false;
        if (c.t > 0.25 + k * 0.05) {
          if (t && !t.ko) { _a.subVectors(t.pos, c.p); _a.y = 0; if (_a.lengthSq() > 1e-4) c.dir.copy(_a).normalize(); c.yaw = Math.atan2(c.dir.x, c.dir.z); }
          c.p.addScaledVector(c.dir, 75 * dt); c.p.y = Math.max(ground(g, c.p), t ? t.pos.y : c.p.y);
          for (const e of f.enemies()) if (e.pos.distanceTo(c.p) < 2.8) { f.applyHit(e, { dmg: p.dmg * share, heavy: true, stun: 0.9, kb: c.dir.clone().multiplyScalar(28).setY(14), keepHidden: true, fx: (q) => g.fx.flip("smallhit", q, { size: 7, tint: p.color }) }); done = true; break; }
        }
        c.gT -= dt; if (c.gT <= 0) { c.gT = 0.05; ghostAt(f, c.p, c.yaw, p.color, 0.18); }
        if (done || c.t > 1.5 || f.ko) { g.fx.flip("puff", c.p.clone().setY(c.p.y + 2.9), { size: 5, tint: p.color, normal: true }); return false; }
        return true;
      });
    }
  },

  counter(f, p) {
    const g = f.game;
    f.counterT = 0.55;
    f.counterFn = (att) => {
      g.sfx3("counter", f.pos); g.fx.flash = 0.4; g.fx.flashColor = "#" + new THREE.Color(p.color).getHexString(); g.fx.impactFrame();
      if (f.isPlayer) g.ui.toast("COUNTER", "#" + new THREE.Color(p.color).getHexString(), 0.8);
      if (!att.remote) { att.stun = 2; if (att.action) att.endAction(); att.vel.set(0, 0, 0); }
      f.invuln = 1.4; const ev = [];
      for (let k = 0; k < 5; k++) ev.push([0.08 + k * 0.13, (ff) => { if (att.ko) return; const ang = ff.yaw + (k % 2 ? 0.6 : -0.6); ff.pos.set(att.pos.x - Math.sin(ang) * 2.4, att.pos.y, att.pos.z - Math.cos(ang) * 2.4); ff.faceTo(att.pos); ff.applyHit(att, { dmg: p.dmg * 0.1, stun: 2, unblockable: true, kb: V().set(0, 0.5, 0), sound: k % 2 ? "hit" : "heavy", color: p.color }); }]);
      ev.push([0.85, (ff) => { if (!att.ko) { ff.faceTo(att.pos); ff.applyHit(att, { dmg: p.dmg * 0.5, heavy: true, unblockable: true, stun: 1, kb: kbFrom(ff, 30, 55), fx: (q) => { g.fx.flip("explosion2", q, { size: 11, tint: p.color }); g.fx.shake = Math.max(g.fx.shake, 1); } }); } }]);
      f.act({ name: "parryCombo", dur: 1.05, noGrav: true, anim: (u, a) => (a.fired % 2 ? ATK.jab((a.t * 7.5) % 1, 1) : ATK.hook((a.t * 7.5) % 1, -1)), tick: () => f.vel.set(0, 0, 0), ev });
    };
    g.fx.flip("shield", f.chestV(V()), { size: 5, tint: p.color, dur: 0.5, loop: true, life: 0.5, follow: f, off: V().set(0, 2.9, 0) });
    f.act({ name: "counterStance", dur: 0.55, anim: (t) => ATK.counter(t), onEnd: () => { f.counterT = 0; f.counterFn = null; } });
  },

  dashline(f, p) {
    const g = f.game; f.aimAtTarget(p.dist);
    const dir = f.fwd(V()); if (f.flying && f.in.aim && !f.remote) dir.copy(f.in.aim).normalize();
    const pts = [f.chestV(V())], crossed = new Set(), T = Math.min(0.5, p.dist / 160), sp = p.dist / T;
    f.invuln = Math.max(f.invuln, T + 0.1); g.sfx3("dash", f.pos);
    f.act({ name: "tpl_dash", dur: T + 0.55, noGrav: true, anim: (u, a) => (a.t < T ? POSE.dash({ x: 0, z: 1 }) : ATK.point()), tick: (dt, a) => {
      if (a.t < T) {
        f.vel.copy(dir).multiplyScalar(sp); f.yaw = Math.atan2(dir.x, dir.z);
        const q = f.chestV(V()), last = pts[pts.length - 1];
        if (q.distanceTo(last) > 3) { g.fx.bolt(last, q, { color: p.color, width: 0.14, dur: 0.6, segs: 4, jag: 0.5 }); pts.push(q); }
        if (Math.random() < dt * 40) g.fx.ghost(f.av, p.color, 0.3, 0.3);
        for (const e of f.enemies()) { const c = e.chestV(_a), tt = clamp(-V().subVectors(c, q).dot(dir), 0, sp * dt); if (c.distanceTo(V().copy(q).addScaledVector(dir, -tt)) < 4) crossed.add(e); }
      } else f.vel.multiplyScalar(0.7);
    }, ev: [[T + 0.2, (ff) => {
      for (let i = 1; i < pts.length; i++) g.fx.bolt(pts[i - 1], pts[i], { color: 0xffffff, width: 0.3, dur: 0.3, segs: 5, jag: 0.9 });
      g.sfx3("zap", ff.pos);
      for (const e of crossed) { if (e.ko) continue; const q = e.chestV(V()); g.fx.flip("explosion2", q, { size: 8, tint: p.color }); ff.applyHit(e, { dmg: p.dmg, heavy: true, stun: 1.1, guardBreak: true, kb: flat(dir).multiplyScalar(14).setY(34) }); }
    }]] });
  },

  pillar(f, p, o = {}) {
    const g = f.game, list = near(f, p.range || 60).slice(0, p.n);
    if (!list.length && !o.noAct) { if (f.isPlayer) g.ui.toast("No one in range"); return false; }
    if (!o.noAct) f.act({ name: "tpl_pillar", dur: 0.7, anim: () => ATK.point(), ev: [[0.1, () => g.sfx3("vortex", f.pos)]] });
    list.forEach((t, k) => {
      let T = -k * 0.12;
      g.projectiles.push((dt) => {
        T += dt; if (T < 0) return true;
        const q = t.pos.clone(); q.y = ground(g, q);
        if (T < 0.6) { if (Math.random() < dt * 20) g.fx.ring(q.clone().setY(q.y + 0.3), { color: p.color, r0: p.r * 1.4, r1: p.r * 0.3, dur: 0.3 }); return !t.ko; }
        g.fx.beam(q, p.color, { r: p.r, height: 320, dur: 0.7, bright: 1.5 }); g.fx.light(q.clone().setY(q.y + 6), p.color, 160, 0.4, 60);
        if (!f.remote) g.fx.crater(q, Math.min(12, p.r * 1.2), { color: p.color });
        boom(g, f, q.clone().setY(q.y + 2), p.r + 1.5, p.dmg, 46, p.color, { out: 8 });
        return false;
      });
    });
  },
};

// register every move from the data
for (const id in TIER_DEFS) { const d = TIER_DEFS[id]; MOVES[id] = (f) => T[d.t](f, d.p, { id }); }
// AI ranges for these moves
export { T }; // reused by newstyles.js
export const TIER_RANGE = {};
for (const id in TIER_DEFS) {
  const { t, p } = TIER_DEFS[id];
  TIER_RANGE[id] = { rush: [0, p.range || 12], nova: [0, p.r * 0.8], bolts: [6, 50], beam: [4, p.len * 0.8], rain: [8, 45], grab: [0, 4], chain: [3, p.range || 34], vortex: [5, 26], fissure: [5, p.n * 5.5], juggle: [0, 4], clones: [6, 40], counter: [0, 5], dashline: [6, p.dist], pillar: [6, p.range || 55] }[t];
}

// ---------------------------------------------------------------- Ascension II ultimates
ULT.powerhouseAsc2 = (f) => { // Planet Breaker: pillars pin everyone, then Worldbreaker
  const g = f.game; if (f.isPlayer) g.ui.toast("PLANET BREAKER", f.S.color, 1.6);
  f.invuln = 6; f.superArmor = 6;
  T.pillar(f, { n: 8, dmg: 10, r: 7, range: 140, color: 0xffd890 }, { noAct: true });
  f.act({ name: "tpl_charge", dur: 0.9, noGrav: true, anim: () => ATK.roar(1), tick: () => f.vel.set(0, 0, 0), onEnd: () => { if (!f.ko) ULT.powerhouseAsc(f); } });
};
ULT.brawlerAsc2 = (f) => { // Final Bell: Title Fight + a stadium-sized shockwave
  ULT.brawlerAsc(f);
  if (!f.ultUsed) return; // nobody close: refunded
  setTimeout(() => { if (!f.ko) T.nova(f, { r: 32, dmg: 9, up: 55, crater: 16, color: 0x9cff4a }, { noAct: true }); }, 3250);
};
ULT.berserkerAsc2 = (f) => { // End of Days: Extinction, then the ground cracks in eight directions
  ULT.berserkerAsc(f);
  const g = f.game; let fired = false;
  g.projectiles.push((dt) => {
    if (fired || f.ko) return false;
    if (f.action && f.action.name === "extinction") return true;
    if (!f.grounded) return true;
    fired = true;
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; T.fissure(f, { n: 7, dmg: 12, size: 8, color: 0xff7a1a }, { noAct: true, dir: V().set(Math.sin(a), 0, Math.cos(a)), from: f.pos }); }
    return false;
  });
};
ULT.shadowAsc2 = (f) => { // Abyssal Night: Eternal Night + a shadow army that keeps hunting
  ULT.shadowAsc(f);
  for (let k = 0; k < 4; k++) setTimeout(() => { if (!f.ko) T.clones(f, { n: 3, dmg: 3, color: 0xc8b6ff }, { noAct: true }); }, 600 + k * 1300);
};
ULT.speedsterAsc2 = (f) => { // Stillness: time stops for the whole map, then lightning falls on everyone
  timeStopUlt(f, { range: 400, T: 3.6, N: 36, title: "STILLNESS", color: 0xeef4ff, ghost: 0xe0ecff, column: true });
  if (!f.ultUsed) return;
  setTimeout(() => { if (!f.ko) T.pillar(f, { n: 8, dmg: 10, r: 6, range: 400, color: 0xeef4ff }, { noAct: true }); }, 3500);
};
