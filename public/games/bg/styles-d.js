// Neon Battlegrounds — new styles, batch D: Inkblade, Comet Knight, Sandstorm, Plasma Ninja. All original.
import * as THREE from "three";
import { ATK } from "./avatar.js";
import { MOVES, ULT, STYLE_HOOKS, rand } from "./combat.js";
import { T } from "./tiers.js";
import { temp } from "./asc3.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const WHITE = 0xffffff;
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const LIVE = new Set(); // meshes owned by running jobs, removed if the match is cleared mid-move
const add = (g, m) => { g.scene.add(m); LIVE.add(m); return m; };
const rem = (g, m) => { if (m.parent) m.parent.remove(m); LIVE.delete(m); m.traverse((o) => o.geometry && o.geometry.dispose()); };
const flat = (v) => v.clone().setY(0).normalize();
const glow = (c, o = 0.6, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const flatMat = (c, o = 0.8) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
const cone = (f, r, dot) => f.enemies().filter((e) => { const v = V().subVectors(e.pos, f.pos), d = v.length(); return d < r && (d < 2 || v.setY(0).normalize().dot(flat(f.fwd(V()))) > dot); });
const disc = (g, p, r, color, o = 0.75, life = 1, add = false) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), add ? glow(color, o, THREE.DoubleSide) : flatMat(color, o)); m.rotation.x = -Math.PI / 2; m.position.copy(p).setY(ground(g, p) + 0.12); temp(g, m, life, (u) => { m.scale.setScalar(Math.min(1, u * 8) + 0.001); m.material.opacity = o * (u > 0.8 ? (1 - u) * 5 : 1); }); return m; };

// ======================================================================= INKBLADE
const INK = 0x16131f, INK2 = 0x3a3060, SEAL = 0xff3b4e, PAPER = 0xf4efe4;
const splat = (g, p, n = 12, r = 0.6) => g.fx.burst({ pos: p, n, cell: "smoke", alpha: true, color: INK, color2: INK2, radius: r, speed: [3, 9], size: [1.6, 0.4], life: [0.35, 0.7], a0: 0.9, gravity: 6 });
const stroke = (g, a, b, w = 0.6) => { g.fx.bolt(a, b, { color: INK2, width: w * 1.6, dur: 0.5, segs: 3, jag: 0.08 }); g.fx.bolt(a, b, { color: SEAL, width: w * 0.35, dur: 0.35, segs: 2, jag: 0 }); };
STYLE_HOOKS.ink = { // Ink Marks: every hit marks them; the 5th mark bursts for bonus damage
  hit(f, t, s) {
    if (s._ink || t.ko) return; t.inkN = (t.inkN || 0) + 1; t.inkT = 5; splat(f.game, t.chestV(V()), 4, 0.3);
    if (t.inkN < 5) return; t.inkN = 0; const c = t.chestV(V()); splat(f.game, c, 26, 1); f.game.fx.flip("explosion2", c, { size: 6, tint: SEAL }); f.game.sfx3("crumble", c);
    f.applyHit(t, { dmg: 10, stun: 0.8, _ink: true, _sh: true, kb: V(0, 10, 0), color: SEAL });
  },
  tick(f, dt) { for (const e of f.enemies()) if (e.inkT > 0) { e.inkT -= dt; if (e.inkT <= 0) e.inkN = 0; else if (e.inkN && Math.random() < dt * 3 * e.inkN && f.game.isNear(e.pos, 90)) splat(f.game, e.chestV(V()).setY(e.pos.y + 1), 1, 0.4); } },
};
Object.assign(MOVES, {
  ik_stroke(f) { // Brush Stroke: one long, fast slash that paints a line of ink through them
    const g = f.game; f.aimAtTarget(30); const from = f.chestV(V()), dir = flat(f.fwd(V())), hit = new Set();
    f.invuln = Math.max(f.invuln, 0.3); g.sfx3("dash", from);
    f.act({ name: "ik_stroke", dur: 0.5, anim: (u, a) => (a.t < 0.3 ? ATK.charge(1) : ATK.hook(Math.min(1, (a.t - 0.3) * 5), 1)), tick: (dt, a) => {
      if (a.t < 0.3) { f.vel.x = dir.x * 90; f.vel.z = dir.z * 90; if (Math.random() < 0.6) splat(g, f.chestV(V()), 2, 0.2); } else { f.vel.x *= 0.4; f.vel.z *= 0.4; }
      if (f.remote) return;
      for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(f.pos) < 3.8) { hit.add(e); f.applyHit(e, { dmg: 11, heavy: true, stun: 1, kb: dir.clone().multiplyScalar(14).setY(12), color: SEAL, sound: "hit" }); }
    }, ev: [[0.32, (ff) => { stroke(g, from, ff.chestV(V()), 0.7); g.sfx3("swing", ff.pos); }]] });
  },
  ik_splash(f) { // Ink Splash: fling a wave of ink that blinds everyone in front of you
    const g = f.game; f.aimAtTarget(14);
    f.act({ name: "ik_splash", dur: 0.5, anim: (u) => ATK.throw(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.15, (ff) => {
      const c = ff.chestV(V()), d = flat(ff.fwd(V())); for (let k = 1; k <= 5; k++) splat(g, c.clone().addScaledVector(d, k * 2.4), 6, k * 0.5); g.sfx3("whoosh", c);
      for (const e of cone(ff, 13, 0.6)) ff.applyHit(e, { dmg: 7, stun: 0.9, blind: 1.5, kb: d.clone().multiplyScalar(16).setY(8), color: SEAL });
    }]] });
  },
  ik_seal(f) { // Ink Seal: paint a seal under them; a moment later it binds them in place
    const g = f.game, t = f.aimAtTarget(40) || f.nearestEnemy(40), p = t ? t.pos.clone() : f.front(15, 0);
    const ring = disc(g, p, 5.5, INK, 0.7, 1.3), dot = disc(g, p, 1.6, SEAL, 0.85, 1.4); dot.position.y += 0.02; ring.add(new THREE.Mesh(new THREE.RingGeometry(5.2, 5.6, 36), flatMat(SEAL, 0.9)));
    f.act({ name: "ik_seal", dur: 0.5, anim: () => ATK.point(1), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; } }); g.sfx3("click", p);
    setTimeout(() => { if (!g.fighters.includes(f)) return; const c = p.clone().setY(ground(g, p) + 1); splat(g, c, 24, 2); g.fx.ring(c, { color: SEAL, r1: 6, dur: 0.4 }); g.sfx3("clap", c);
      if (!f.remote) for (const e of f.enemies()) if (e.pos.distanceTo(p) < 5.8) f.applyHit(e, { dmg: 13, stun: 1, snare: 1.6, kb: V(0, 6, 0), color: SEAL }); }, 600);
  },
  ik_dragon(f) { // Ink Dragon: a serpent of ink chases them down
    const g = f.game; f.aimAtTarget(60);
    f.act({ name: "ik_dragon", dur: 0.55, anim: (u) => ATK.point(1), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.15, (ff) => {
      const head = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5), dir = ff.fwd(V()), segs = [], trail = [];
      for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9 - k * 0.07, 10, 8), new THREE.MeshBasicMaterial({ color: k ? INK : INK2 })); if (!k) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), glow(SEAL, 1)); eye.position.set(0, 0.35, 0.6); m.add(eye); } add(g, m); segs.push(m); }
      let T = 0; g.sfx3("whoosh", head);
      const done = () => segs.forEach((m) => rem(g, m));
      g.projectiles.push((dt) => {
        T += dt; const tgt = ff.nearestEnemy(70);
        if (tgt && T > 0.15) dir.lerp(V().subVectors(tgt.chestV(V()), head).normalize(), Math.min(1, dt * 3.5)).normalize();
        head.addScaledVector(dir, 48 * dt); head.y += Math.sin(T * 12) * 0.15; trail.unshift(head.clone()); if (trail.length > 40) trail.pop();
        segs.forEach((m, k) => { const p = trail[Math.min(trail.length - 1, k * 3)]; m.position.copy(p); });
        const hitE = ff.enemies().find((e) => e.chestV(V()).distanceTo(head) < 2.6);
        if (hitE || T > 2.4 || head.y < ground(g, head) - 1) { splat(g, head, 30, 1.5); g.sfx3("heavy", head); if (hitE && !ff.remote) ff.applyHit(hitE, { dmg: 15, heavy: true, stun: 1.1, kb: flat(dir).multiplyScalar(26).setY(14), color: SEAL }); done(); return false; }
        return true;
      });
    }]] });
  },
});
ULT.ink = (f) => { // Masterpiece: the world turns to paper and giant brush strokes cut through everyone
  const g = f.game; if (f.isPlayer) g.ui.toast("MASTERPIECE", f.S.color, 2); f.invuln = 3; f.superArmor = 3;
  const foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 70);
  g.fx.flash = 0.5; g.fx.flashColor = "#f4efe4"; g.sfx3("awaken", f.pos);
  const ev = [];
  for (let k = 0; k < 5; k++) ev.push([0.4 + k * 0.28, (ff) => { for (const e of foes) if (!e.ko) { const c = e.chestV(V()), a = rand(0, Math.PI * 2), d = V(Math.cos(a), rand(-0.4, 0.4), Math.sin(a)).normalize(); stroke(g, c.clone().addScaledVector(d, -7), c.clone().addScaledVector(d, 7), 1); splat(g, c, 8, 0.6); ff.applyHit(e, { dmg: 5, stun: 0.7, unblockable: true, quiet: true, _ink: true, kb: V(0, 2, 0), color: SEAL }); } g.sfx3("swing", ff.pos); }]);
  ev.push([2.2, (ff) => { g.fx.shake = 1.3; g.sfx3("boom", ff.pos); for (const e of foes) if (!e.ko) { const c = e.chestV(V()); g.fx.flip("explosion2", c, { size: 12, tint: SEAL }); splat(g, c, 36, 2); disc(g, e.pos, 3.5, SEAL, 0.9, 1.2); ff.applyHit(e, { dmg: 24, heavy: true, unblockable: true, _ink: true, stun: 1.3, kb: away(ff.pos, e.pos).multiplyScalar(30).setY(26), color: SEAL }); } }]);
  f.act({ name: "masterpiece", dur: 2.5, anim: (u, a) => (a.t < 2 ? ATK.spin((a.t * 2) % 1) : ATK.point(1)), tick: () => { f.vel.x *= 0.2; f.vel.z *= 0.2; }, ev });
};

// ======================================================================= COMET KNIGHT
const CK = 0x7ab8ff, CK2 = 0x2a5cff, STAR = 0xfff3b0;
const sparks = (g, p, n = 10) => g.fx.burst({ pos: p, n, cell: "star8", color: WHITE, color2: CK, radius: 0.6, speed: [4, 12], size: [1.4, 0.2], life: [0.3, 0.6], bright: 2 });
STYLE_HOOKS.comet = { // Momentum: the faster you're moving, the harder you hit (up to +25%)
  mult(f) { return 1 + Math.min(0.25, Math.hypot(f.vel.x, f.vel.z) / 160); },
  tick(f, dt) { if (Math.hypot(f.vel.x, f.vel.z) > 25 && Math.random() < dt * 30 && f.game.isNear(f.pos, 100)) f.game.fx.burst({ pos: f.chestV(V()), n: 1, cell: "flame", color: WHITE, color2: CK, speed: [0, 2], size: [1.6, 0.2], life: [0.15, 0.3], bright: 2 }); },
};
Object.assign(MOVES, {
  ck_dive(f) { // Comet Dive: leap up and crash down on them like a falling star
    const g = f.game, t = f.aimAtTarget(40) || f.nearestEnemy(40), aim = t ? t.pos.clone() : f.front(14, 0);
    const d = V().subVectors(aim, f.pos).setY(0), dist = d.length(); d.normalize(); let landed = false; g.sfx3("jump", f.pos);
    const land = (ff) => { landed = true; const c = ff.pos.clone(); c.y = ground(g, c); g.fx.flip("explosion2", c.clone().setY(c.y + 1.5), { size: 12, tint: CK }); g.fx.ring(c.clone().setY(c.y + 0.3), { color: CK, r1: 8, dur: 0.4 }); sparks(g, c.clone().setY(c.y + 1), 24); g.fx.crater(c, 6, { color: CK }); g.fx.shake = Math.max(g.fx.shake, 0.8); g.sfx3("crater", c);
      for (const e of ff.enemies()) if (e.pos.distanceTo(c) < 7) ff.applyHit(e, { dmg: 15, heavy: true, stun: 1.1, kb: away(c, e.pos).multiplyScalar(22).setY(20), color: CK }); };
    f.act({ name: "ck_dive", dur: 1.3, noGrav: true, anim: (u, a) => (landed ? ATK.slamDown(1) : a.t < 0.35 ? ATK.uppercut(a.t / 0.35) : ATK.slamDown(0.3)), tick: (dt, a) => {
      if (landed) { f.vel.set(0, 0, 0); return; }
      if (a.t < 0.35) { f.vel.set(d.x * dist / 0.6, 38, d.z * dist / 0.6); return; }
      f.vel.set(d.x * dist / 0.6, -95, d.z * dist / 0.6); g.fx.ghost(f.av, CK, 0.15, 0.4);
      if (f.pos.y <= ground(g, f.pos) + 0.4 || a.t > 1) { f.pos.y = ground(g, f.pos); land(f); }
    } });
  },
  ck_lance(f) { // Starlance Charge: charge forward behind a lance of light
    const g = f.game; f.aimAtTarget(40); const d = flat(f.fwd(V())), hit = new Set();
    const lance = new THREE.Mesh(new THREE.ConeGeometry(0.5, 5, 8), glow(CK, 0.9)); lance.rotation.x = Math.PI / 2;
    const holder = new THREE.Group(); holder.add(lance); lance.position.z = 2.5;
    temp(g, holder, 0.55, () => { holder.position.copy(f.chestV(V())); holder.rotation.y = f.yaw; });
    g.sfx3("dash", f.pos);
    f.act({ name: "ck_lance", dur: 0.6, anim: () => ATK.charge(1), tick: (dt, a) => {
      if (a.t < 0.42) { f.vel.x = d.x * 75; f.vel.z = d.z * 75; } else { f.vel.x *= 0.4; f.vel.z *= 0.4; }
      if (f.remote) return; for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(f.pos) < 4) { hit.add(e); sparks(g, e.chestV(V()), 16); f.applyHit(e, { dmg: 13, heavy: true, stun: 1.1, kb: d.clone().multiplyScalar(34).setY(14), color: CK }); }
    } });
  },
  ck_orbit(f) { // Orbiting Stars: three stars circle you and hit anyone who gets close
    const g = f.game, stars = [], last = new Map(); let T = 0;
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), glow(STAR, 1)); add(g, m); stars.push(m); }
    g.sfx3("ping", f.pos); f.act({ name: "ck_orbit", dur: 0.35, anim: (u) => ATK.roar(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
    g.projectiles.push((dt) => {
      T += dt; const c = f.chestV(V()); const end = T > 5 || f.ko || !g.fighters.includes(f);
      stars.forEach((m, k) => { const a = T * 5 + (k / 3) * Math.PI * 2; m.position.set(c.x + Math.cos(a) * 3.2, c.y + Math.sin(T * 3 + k) * 0.6, c.z + Math.sin(a) * 3.2); m.rotation.y += dt * 8;
        if (Math.random() < 0.5) g.fx.burst({ pos: m.position, n: 1, cell: "spark", color: WHITE, color2: STAR, speed: [0, 1], size: [1, 0.1], life: [0.1, 0.25], bright: 2 });
        if (!f.remote && !end) for (const e of f.enemies()) if (e.chestV(V()).distanceTo(m.position) < 2.3 && T - (last.get(e) || -9) > 0.5) { last.set(e, T); sparks(g, m.position, 6); f.applyHit(e, { dmg: 5, stun: 0.6, kb: away(f.pos, e.pos).multiplyScalar(14).setY(6), color: CK, sound: "hit" }); } });
      if (end) { stars.forEach((m) => rem(g, m)); return false; }
      return true;
    });
  },
  ck_tail(f) { // Comet Tail: dash and leave a trail of starfire that burns anyone standing in it
    const g = f.game; f.aimAtTarget(30); const d = flat(f.fwd(V())), pts = [], last = new Map(); let T = 0;
    f.invuln = Math.max(f.invuln, 0.35); g.sfx3("dash", f.pos);
    f.act({ name: "ck_tail", dur: 0.5, anim: () => ATK.charge(1), tick: (dt, a) => { if (a.t < 0.35) { f.vel.x = d.x * 85; f.vel.z = d.z * 85; const p = f.pos.clone(); if (!pts.length || pts[pts.length - 1].distanceTo(p) > 2) pts.push(p); } else { f.vel.x *= 0.4; f.vel.z *= 0.4; } } });
    g.projectiles.push((dt) => {
      T += dt; if (T > 3.4) return false;
      for (const p of pts) if (Math.random() < dt * 6 && g.isNear(p, 100)) g.fx.burst({ pos: p.clone().setY(ground(g, p) + 0.4), n: 1, cell: "flame", color: STAR, color2: CK, speed: [1, 4], size: [2, 0.3], life: [0.3, 0.5], up: 1, bright: 1.6 });
      if (!f.remote && T > 0.1) for (const e of f.enemies()) { if (T - (last.get(e) ?? -9) < 0.5) continue; if (pts.some((p) => Math.hypot(p.x - e.pos.x, p.z - e.pos.z) < 2.6 && Math.abs(p.y - e.pos.y) < 4)) { last.set(e, T); f.applyHit(e, { dmg: 3, stun: 0.4, quiet: true, kb: V(0, 4, 0), color: CK, sound: "hit" }); } }
      return true;
    });
  },
});
ULT.comet = (f) => { // Falling Star: rise into the sky, rain stars on them, then crash down as a giant comet
  const g = f.game; if (f.isPlayer) g.ui.toast("FALLING STAR", f.S.color, 2); f.invuln = 3.4; f.superArmor = 3.4;
  const foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 80), start = f.pos.clone(); let landed = false, aim = null;
  const ev = [];
  for (let k = 0; k < 6; k++) ev.push([0.8 + k * 0.18, (ff) => { for (const e of foes) if (!e.ko) { const c = e.chestV(V()), top = c.clone().add(V(rand(-6, 6), 40, rand(-6, 6))); g.fx.bolt(top, c, { color: STAR, width: 0.5, dur: 0.25, segs: 2, jag: 0 }); sparks(g, c, 6); ff.applyHit(e, { dmg: 3, stun: 0.6, unblockable: true, quiet: true, kb: V(0, 3, 0), color: CK }); } g.sfx3("zap", ff.pos); }]);
  f.act({ name: "falling_star", dur: 3, noGrav: true, anim: (u, a) => (a.t < 0.8 ? ATK.uppercut(Math.min(1, a.t * 2)) : landed ? ATK.slamDown(1) : ATK.point(1)), tick: (dt, a) => {
    if (landed) { f.vel.set(0, 0, 0); return; }
    if (a.t < 0.7) { f.vel.set(0, 55, 0); g.fx.ghost(f.av, CK, 0.15, 0.4); return; }
    if (a.t < 1.9) { f.vel.set(0, 0, 0); return; }
    if (!aim) { const e = foes.filter((x) => !x.ko).sort((p, q) => p.pos.distanceTo(start) - q.pos.distanceTo(start))[0]; aim = e ? e.pos.clone() : start.clone(); }
    const to = V().subVectors(aim, f.pos); f.vel.copy(to.normalize().multiplyScalar(140)); g.fx.burst({ pos: f.chestV(V()), n: 4, cell: "flame", color: WHITE, color2: CK, radius: 1.5, speed: [0, 3], size: [4, 0.5], life: [0.2, 0.4], bright: 2 });
    if (f.pos.y <= ground(g, f.pos) + 0.6 || a.t > 2.6) {
      landed = true; f.pos.y = ground(g, f.pos); const c = f.pos.clone();
      g.fx.flash = 0.6; g.fx.flashColor = "#7ab8ff"; g.fx.shake = 1.8; g.sfx3("boom", c); g.fx.flip("explosion2", c.clone().setY(c.y + 3), { size: 28, tint: CK }); g.fx.crater(c, 16, { color: CK }); for (let k = 0; k < 3; k++) g.fx.ring(c.clone().setY(c.y + 0.4), { color: k ? CK : WHITE, r1: 14 + k * 8, dur: 0.5 + k * 0.15 }); sparks(g, c.clone().setY(c.y + 2), 50);
      for (const e of f.enemies()) if (e.pos.distanceTo(c) < 20) f.applyHit(e, { dmg: 30 * (1 - e.pos.distanceTo(c) / 40), heavy: true, unblockable: true, stun: 1.4, kb: away(c, e.pos).multiplyScalar(40).setY(34), color: CK });
    }
  }, ev });
};

// ======================================================================= SANDSTORM
const SD = 0xe8b860, SD2 = 0xb07a28, DUST = 0xd8b88a;
const dust = (g, p, n = 10, r = 1, spd = 8) => g.fx.burst({ pos: p, n, cell: "smoke", alpha: true, color: DUST, color2: SD2, radius: r, speed: [2, spd], size: [3, 6], life: [0.6, 1.1], a0: 0.6 });
STYLE_HOOKS.sand = { // Sandveil: while you keep moving, hits only do 75% damage
  taken(f, dmg, src) { if (src && src !== f && Math.hypot(f.vel.x, f.vel.z) > 8) { if (f.game.isNear(f.pos, 80)) dust(f.game, f.chestV(V()), 4, 0.6, 5); return dmg * 0.75; } return dmg; },
};
Object.assign(MOVES, {
  ss_blast(f) { // Sand Blast: a cone of sand that blinds and pushes back
    const g = f.game; f.aimAtTarget(16);
    f.act({ name: "ss_blast", dur: 0.5, anim: (u) => ATK.clap(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.15, (ff) => {
      const c = ff.chestV(V()), d = flat(ff.fwd(V())); for (let k = 1; k <= 5; k++) dust(g, c.clone().addScaledVector(d, k * 3), 5, k * 0.7, 10); g.sfx3("whoosh", c);
      for (const e of cone(ff, 16, 0.6)) ff.applyHit(e, { dmg: 9, stun: 0.9, blind: 1.3, kb: d.clone().multiplyScalar(24).setY(8), color: SD });
    }]] });
  },
  ss_quick(f) { // Quicksand: a pit of sand under them that sinks and drags them in
    const g = f.game, t = f.aimAtTarget(40) || f.nearestEnemy(40), p = t ? t.pos.clone() : f.front(14, 0), last = new Map(); let T = 0; p.y = ground(g, p);
    const pit = disc(g, p, 5.5, SD2, 0.85, 3.6); pit.add(new THREE.Mesh(new THREE.RingGeometry(1.5, 2.2, 28), flatMat(SD, 0.8)));
    temp(g, new THREE.Group(), 3.6, () => { pit.rotation.z += 0.03; });
    f.act({ name: "ss_quick", dur: 0.5, anim: () => ATK.point(1), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; } }); g.sfx3("crumble", p);
    g.projectiles.push((dt) => {
      T += dt; if (T > 3.5) return false; if (Math.random() < dt * 8) dust(g, p.clone().add(V(rand(-4, 4), 0.5, rand(-4, 4))), 1, 0.3, 3);
      if (!f.remote) for (const e of f.enemies()) { const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (d < 5.5 && Math.abs(e.pos.y - p.y) < 3 && T - (last.get(e) ?? -9) > 0.5) { last.set(e, T); f.applyHit(e, { dmg: 2.5, stun: 0.5, snare: 0.7, quiet: true, kb: V().subVectors(p, e.pos).setY(0).multiplyScalar(2).setY(-2), color: SD, sound: "hit" }); } }
      return true;
    });
  },
  ss_devil(f) { // Dust Devil: a spinning tornado of sand drifts toward them, pulling them in
    const g = f.game; f.aimAtTarget(40); const p = f.front(3, 0), dir = flat(f.fwd(V())), last = new Map(); let T = 0; p.y = ground(g, p);
    const tw = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6 - k * 0.5, 9, 14, 1, true), flatMat(k % 2 ? SD : DUST, 0.45 - k * 0.08)); c.rotation.x = Math.PI; c.position.y = 4.5; tw.add(c); } add(g, tw);
    f.act({ name: "ss_devil", dur: 0.5, anim: (u) => ATK.spin(u), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; } }); g.sfx3("vortex", p);
    g.projectiles.push((dt) => {
      T += dt; const e0 = f.nearestEnemy(30); if (e0) dir.lerp(flat(V().subVectors(e0.pos, p)), Math.min(1, dt * 1.5)).normalize();
      p.addScaledVector(dir, 16 * dt); p.y = ground(g, p); tw.position.copy(p); tw.children.forEach((c, k) => (c.rotation.y += dt * (8 + k * 4)));
      if (Math.random() < dt * 14 && g.isNear(p, 100)) dust(g, p.clone().setY(p.y + rand(0, 6)), 1, 1.5, 6);
      if (!f.remote) for (const e of f.enemies()) { const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (d < 4.5 && T - (last.get(e) ?? -9) > 0.35) { last.set(e, T); f.applyHit(e, { dmg: 2.6, stun: 0.5, quiet: true, kb: V().subVectors(p, e.pos).setY(0).multiplyScalar(3).setY(7), color: SD, sound: "hit" }); } }
      if (T > 3) { rem(g, tw); dust(g, p.clone().setY(p.y + 3), 16, 2, 10); return false; }
      return true;
    });
  },
  ss_tomb(f) { // Sand Tomb: sand wraps around them, then bursts
    const g = f.game, t = f.aimAtTarget(35) || f.nearestEnemy(35);
    if (!t) { if (f.isPlayer) g.ui.toast("No one in range"); return false; }
    f.act({ name: "ss_tomb", dur: 0.6, anim: () => ATK.point(1), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 5, 12, 1, true), flatMat(SD, 0.7)); temp(g, shell, 1.2, (u) => { shell.position.copy(t.pos).setY(t.pos.y + 2.5); shell.scale.set(1, Math.min(1, u * 5) + 0.001, 1); shell.rotation.y += 0.1; });
    dust(g, t.chestV(V()), 18, 1.5, 6); g.sfx3("crumble", t.pos);
    if (!f.remote) f.applyHit(t, { dmg: 6, stun: 1.3, snare: 1.2, kb: V(0, 0.01, 0), color: SD });
    setTimeout(() => { if (!g.fighters.includes(f) || t.ko) return; const c = t.chestV(V()); dust(g, c, 30, 2, 14); g.fx.flip("explosion2", c, { size: 9, tint: SD }); g.sfx3("boom", c); if (!f.remote) f.applyHit(t, { dmg: 10, heavy: true, stun: 1, kb: V(0, 26, 0).add(away(f.pos, t.pos).multiplyScalar(8)), color: SD }); }, 1100);
  },
});
ULT.sand = (f) => { // Desert Storm: a huge sandstorm swallows the arena, then pillars of sand erupt under everyone
  const g = f.game; if (f.isPlayer) g.ui.toast("DESERT STORM", f.S.color, 2); f.invuln = 4.4; f.superArmor = 4.4;
  const foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 60); g.sfx3("vortex", f.pos); g.sfx3("roar", f.pos);
  const ev = [];
  for (let k = 0; k < 9; k++) ev.push([0.3 + k * 0.4, (ff) => { for (let j = 0; j < 8; j++) { const a = rand(0, Math.PI * 2), r = rand(6, 45); dust(g, ff.pos.clone().add(V(Math.cos(a) * r, rand(1, 8), Math.sin(a) * r)), 3, 3, 14); } for (const e of foes) if (!e.ko) ff.applyHit(e, { dmg: 2.5, stun: 0.6, blind: 0.8, unblockable: true, quiet: true, kb: V(rand(-4, 4), 3, rand(-4, 4)), color: SD }); }]);
  ev.push([4, (ff) => { g.fx.shake = 1.5; g.sfx3("crater", ff.pos); for (const e of foes) if (!e.ko) { const c = e.pos.clone(); c.y = ground(g, c); const col = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 14, 10), new THREE.MeshLambertMaterial({ color: SD })); temp(g, col, 0.9, (u) => { col.position.copy(c).setY(c.y + 7 * Math.min(1, u * 6) - 7 * (u > 0.7 ? (u - 0.7) * 3.3 : 0)); }); dust(g, c.clone().setY(c.y + 2), 20, 2, 12); ff.applyHit(e, { dmg: 20, heavy: true, unblockable: true, stun: 1.3, kb: V(0, 40, 0).add(away(ff.pos, e.pos).multiplyScalar(10)), color: SD }); } }]);
  f.act({ name: "desert_storm", dur: 4.3, anim: (u, a) => ATK.roar(Math.abs(Math.sin(a.t * 3))), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; if (Math.random() < 0.6) dust(g, f.chestV(V()), 2, 3, 10); }, ev });
};

// ======================================================================= PLASMA NINJA
const PN = 0xc86bff, PN2 = 0x7a1fff, CYAN = 0x5ef0ff;
const zap = (g, p, n = 8) => g.fx.burst({ pos: p, n, cell: "spark4", color: WHITE, color2: PN, radius: 0.5, speed: [4, 12], size: [1.3, 0.2], life: [0.2, 0.4], bright: 2.2 });
const slash = (g, c, d, len = 3.5, col = PN) => { const s = V().crossVectors(d, V(0, 1, 0)).normalize().multiplyScalar(len).add(V(0, rand(-1.2, 1.2), 0)); g.fx.bolt(c.clone().sub(s), c.clone().add(s), { color: col, width: 0.35, dur: 0.18, segs: 2, jag: 0 }); };
STYLE_HOOKS.plasma = { // Afterimage: using a move makes you 20% faster for 1.5s
  tick(f, dt) {
    const cds = f.cds || []; f._pnPrev = f._pnPrev || []; let used = false;
    for (let i = 0; i < cds.length; i++) { if (cds[i] > (f._pnPrev[i] || 0) + 0.5) used = true; f._pnPrev[i] = cds[i]; }
    if (used) { f.pnT = 1.5; if (!f._pnSpd) { f.speedMul = (f.speedMul || 1) * 1.2; f._pnSpd = true; } }
    if (f.pnT > 0) { f.pnT -= dt; if (Math.random() < dt * 12 && f.game.isNear(f.pos, 80)) f.game.fx.ghost(f.av, PN, 0.25, 0.25); if (f.pnT <= 0 && f._pnSpd) { f.speedMul = (f.speedMul || 1) / 1.2; f._pnSpd = false; } }
  },
  clear(g) { for (const m of [...LIVE]) rem(g, m); },
};
Object.assign(MOVES, {
  pn_star(f) { T.bolts(f, { n: 3, dmg: 6, r: 2.4, speed: 105, spread: 0.16, size: 0.7, color: PN }); },
  pn_blink(f) { // Blink Strike: teleport behind them and cut
    const g = f.game, t = f.aimAtTarget(30) || f.nearestEnemy(30);
    g.fx.ghost(f.av, PN, 0.5, 0.6); zap(g, f.chestV(V()), 10); g.sfx3("teleport", f.pos);
    if (t) { const b = t.pos.clone().addScaledVector(flat(t.fwd ? t.fwd(V()) : away(f.pos, t.pos)), -2.6); b.y = Math.max(t.pos.y, ground(g, b)); f.pos.copy(b); f.yaw = Math.atan2(t.pos.x - b.x, t.pos.z - b.z); }
    else { const b = f.front(12, 0); b.y = Math.max(f.pos.y, ground(g, b)); f.pos.copy(b); }
    f.vel.set(0, 0, 0); f.invuln = Math.max(f.invuln, 0.25);
    f.act({ name: "pn_blink", dur: 0.45, anim: (u) => ATK.hook(Math.min(1, u * 2.5), 1), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.1, (ff) => { const c = ff.front(2, 2); slash(g, c, ff.fwd(V()), 3.5, WHITE); slash(g, c, ff.fwd(V()), 3, PN); zap(g, c, 12); ff.hitSphere(ff.front(2.4), 3.4, { dmg: 12, heavy: true, stun: 1.1, kb: ff.fwd(V()).multiplyScalar(22).setY(12), color: PN, sound: "hit" }, new Set()); }]] });
  },
  pn_blade(f) { // Plasma Katana: a fast three-cut combo
    const g = f.game; f.aimAtTarget(8); const ev = [];
    [[0.08, 4, false], [0.26, 4, false], [0.5, 8, true]].forEach(([t, dmg, last]) => ev.push([t, (ff) => { const c = ff.front(2.4, 2.2); slash(g, c, ff.fwd(V()), last ? 4.5 : 3, last ? CYAN : PN); zap(g, c, 5); g.sfx3("swing", c); ff.hitSphere(ff.front(2.6), 3.2, { dmg, heavy: last, stun: last ? 1 : 0.6, kb: ff.fwd(V()).multiplyScalar(last ? 28 : 5).setY(last ? 14 : 3), color: PN, sound: "hit" }, new Set()); }]));
    f.act({ name: "pn_blade", dur: 0.75, anim: (u, a) => (a.t < 0.26 ? ATK.jab((a.t / 0.18) % 1, 1) : a.t < 0.5 ? ATK.hook(((a.t - 0.26) / 0.24) % 1, 1) : ATK.uppercut(Math.min(1, (a.t - 0.5) * 5))), tick: () => { const e = f.nearestEnemy(5); const s = e && e.pos.distanceTo(f.pos) < 2.6 ? 0 : 9; const d = f.fwd(V()); f.vel.x = d.x * s; f.vel.z = d.z * s; }, ev });
  },
  pn_clone(f) { T.clones(f, { n: 4, dmg: 7, color: PN }); },
});
ULT.plasma = (f) => { // Thousand Cuts: flash between every enemy nearby, cutting them over and over
  const g = f.game; if (f.isPlayer) g.ui.toast("THOUSAND CUTS", f.S.color, 2); f.invuln = 3.2; f.superArmor = 3.2;
  const foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 60).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 6), home = f.pos.clone();
  g.fx.flash = 0.4; g.fx.flashColor = "#c86bff"; g.sfx3("teleport", f.pos);
  const ev = [];
  for (let k = 0; k < 12; k++) ev.push([0.25 + k * 0.17, (ff) => {
    const live = foes.filter((e) => !e.ko); if (!live.length) return; const e = live[k % live.length], a = rand(0, Math.PI * 2);
    g.fx.ghost(ff.av, PN, 0.4, 0.5); const p = e.pos.clone().add(V(Math.cos(a) * 3, 0, Math.sin(a) * 3)); p.y = Math.max(e.pos.y, ground(g, p)); ff.pos.copy(p); ff.yaw = Math.atan2(e.pos.x - p.x, e.pos.z - p.z);
    const c = e.chestV(V()); slash(g, c, V(Math.cos(a), rand(-0.5, 0.5), Math.sin(a)).normalize(), 4, k % 2 ? CYAN : PN); zap(g, c, 8); g.sfx3("swing", c);
    ff.applyHit(e, { dmg: 3.5, stun: 0.7, unblockable: true, quiet: true, kb: V(0, 3, 0), color: PN });
  }]);
  ev.push([2.5, (ff) => { ff.pos.copy(home); g.fx.shake = 1.4; g.sfx3("boom", ff.pos); for (const e of foes) if (!e.ko) { const c = e.chestV(V()); for (let j = 0; j < 4; j++) slash(g, c, V(Math.cos(j * 0.8), 0, Math.sin(j * 0.8)), 6, j % 2 ? CYAN : WHITE); g.fx.flip("explosion2", c, { size: 11, tint: PN }); ff.applyHit(e, { dmg: 20, heavy: true, unblockable: true, stun: 1.3, kb: away(ff.pos, e.pos).multiplyScalar(30).setY(26), color: PN }); } }]);
  f.act({ name: "thousand_cuts", dur: 2.8, anim: (u, a) => ATK.hook((a.t * 6) % 1, 1), tick: () => { f.vel.set(0, 0, 0); }, noGrav: true, ev });
};

export const STYLE_D_RANGE = { ik_stroke: [0, 26], ik_splash: [0, 12], ik_seal: [6, 40], ik_dragon: [8, 60], ck_dive: [6, 40], ck_lance: [0, 30], ck_orbit: [0, 6], ck_tail: [0, 24], ss_blast: [0, 15], ss_quick: [6, 40], ss_devil: [6, 35], ss_tomb: [6, 35], pn_star: [8, 60], pn_blink: [4, 30], pn_blade: [0, 5], pn_clone: [8, 45] };
