// Neon Battlegrounds — new styles, batch B: Verdant, Chronomancer, Magma Golem, Prism. All original.
import * as THREE from "three";
import { ATK } from "./avatar.js";
import { MOVES, ULT, STYLE_HOOKS, timeStopUlt, rand } from "./combat.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); // (combat.js's V() takes no numbers)
import { T } from "./tiers.js";
import { temp } from "./asc3.js";

const WHITE = 0xffffff;
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const glow = (c, o = 0.6, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const solid = (c, o = 1) => new THREE.MeshLambertMaterial({ color: c, transparent: o < 1, opacity: o });
const spot = (f, d) => { const t = f.aimAtTarget(d); const p = (t && !t.ko && t.pos.distanceTo(f.pos) < d ? t.pos : f.front(d * 0.5, 0)).clone(); p.y = ground(f.game, p); return p; };
function lineHit(f, from, dir, len, w, spec, hit = new Set()) {
  for (const e of f.enemies()) { if (hit.has(e)) continue; const c = e.chestV(V()), al = V().subVectors(c, from).dot(dir); if (al > 0 && al < len && c.distanceTo(from.clone().addScaledVector(dir, al)) < w) { hit.add(e); f.applyHit(e, typeof spec === "function" ? spec(e) : spec); } }
  return hit;
}
// an area on the ground that does something to enemies every `every` seconds for `dur`
function zone(f, c, r, dur, every, fn, draw) {
  const g = f.game; let t = 0, k = every * 0.5;
  g.projectiles.push((dt) => {
    t += dt; if (t > dur || !g.fighters.includes(f)) return false;
    if (draw) draw(t / dur, dt);
    k -= dt; if (k <= 0) { k = every; if (!f.remote) for (const e of f.enemies()) if (e.pos.distanceTo(c) < r && Math.abs(e.pos.y - c.y) < 8) fn(e); }
    return true;
  });
}

// ======================================================================= VERDANT
const VD = 0x5be37d, VD2 = 0x1fa84a, BARK = 0x6b4426, PINK = 0xff9fd0;
const leaves = (g, p, n = 10, s = 1) => g.fx.burst({ pos: p, n, cell: "circle", color: VD, color2: 0xd8ff9a, radius: 0.8 * s, speed: [3 * s, 9 * s], size: [1.1 * s, 0.3], life: [0.5, 0.9], gravity: 3, bright: 1.4 });
const vine = (g, a, b, w = 0.3) => { g.fx.bolt(a, b, { color: VD2, width: w, dur: 0.4, segs: 8, jag: 0.6 }); g.fx.bolt(a, b, { color: VD, width: w * 0.4, dur: 0.3, segs: 6, jag: 0.4 }); };
STYLE_HOOKS.verdant = {
  tick(f, dt) { // Photosynthesis: heal slowly while on the ground and not fighting for a moment
    if (f.remote || f.ko || !f.grounded) return;
    if (f.game.time - (f.lastHurtT || -9) > 2 && f.hp < f.maxHp) f.hp = Math.min(f.maxHp, f.hp + dt * 1.5);
  },
  taken(f, dmg) { f.lastHurtT = f.game.time; return dmg; },
  hit(f, t) { if (Math.random() < 0.2 && !t.ko) { t.snare = Math.max(t.snare || 0, 0.8); vine(f.game, t.pos.clone().setY(t.pos.y + 0.2), t.chestV(V()), 0.25); } }, // vines sometimes root them
};
Object.assign(MOVES, {
  vd_whip(f) { // Vine Whip: lash them with a vine and yank them to you
    const g = f.game, t = f.aimAtTarget(32) || f.nearestEnemy(32);
    f.act({ name: "vd_whip", dur: 0.5, anim: (u, a) => (a.t < 0.15 ? ATK.charge(a.t / 0.15) : ATK.grab(1 - Math.min(1, (a.t - 0.15) * 3))), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.15, (ff) => {
      const end = t && !t.ko && t.pos.distanceTo(ff.pos) < 34 ? t.chestV(V()) : ff.front(28, 2.8);
      vine(g, ff.chestV(V()), end, 0.4); g.sfx3("swing", ff.pos);
      if (t && !t.ko && t.pos.distanceTo(ff.pos) < 34) { const pull = V().subVectors(ff.pos, t.pos).setY(0), d = pull.length(); ff.applyHit(t, { dmg: 9, stun: 1, kb: pull.normalize().multiplyScalar(Math.min(42, d * 1.6)).setY(10), color: VD }); leaves(g, t.chestV(V()), 8); }
    }]] });
  },
  vd_thorns(f) { // Thorn Wall: a wall of thorns bursts up in front of you
    const g = f.game, dir = f.fwd(V()).setY(0).normalize(), side = V(-dir.z, 0, dir.x), c = f.pos.clone().addScaledVector(dir, 6);
    const grp = new THREE.Group();
    for (let k = -6; k <= 6; k++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.6, rand(3, 5), 5), solid(k % 2 ? VD2 : 0x2c7a3c)); s.position.copy(side).multiplyScalar(k * 1.1); s.position.y = 0; s.rotation.set(rand(-0.3, 0.3), 0, rand(-0.3, 0.3)); grp.add(s); }
    grp.position.copy(c); grp.position.y = ground(g, c);
    temp(g, grp, 4, (u) => { grp.scale.y = Math.min(1, u * 16) * (u > 0.9 ? (1 - u) * 10 : 1); });
    g.sfx3("crumble", c); leaves(g, c.clone().setY(c.y + 1), 14, 1.3);
    f.act({ name: "vd_thorns", dur: 0.4, anim: (u) => ATK.slamDown(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; } });
    const near = (e) => { const r = V().subVectors(e.pos, c); return Math.abs(r.dot(side)) < 8 && Math.abs(r.dot(dir)) < 2.5; };
    if (!f.remote) for (const e of f.enemies()) if (near(e)) f.applyHit(e, { dmg: 10, stun: 0.8, kb: dir.clone().multiplyScalar(22).setY(16), color: VD });
    let k = 0.5; g.projectiles.push((dt) => { if (!grp.parent) return false; k -= dt; if (k <= 0 && !f.remote) { k = 0.5; for (const e of f.enemies()) if (near(e)) f.applyHit(e, { dmg: 4, stun: 0.3, quiet: true, kb: away(c, e.pos).multiplyScalar(18).setY(8), color: VD }); } return true; });
  },
  vd_spores(f) { // Spore Cloud: a cloud that slows and poisons
    const g = f.game, c = spot(f, 34);
    f.act({ name: "vd_spores", dur: 0.4, anim: (u) => ATK.point(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
    g.sfx3("whoosh", c);
    zone(f, c, 10, 3.2, 0.5, (e) => { e.slowT = Math.max(e.slowT || 0, 0.6); f.applyHit(e, { dmg: 2.5, stun: 0.2, quiet: true, kb: V(0, 0.01, 0), color: 0xb6e05a }); },
      () => { if (Math.random() < 0.8) g.fx.burst({ pos: c.clone().add(V(rand(-9, 9), rand(0.5, 4), rand(-9, 9))), n: 1, cell: "smoke", alpha: true, color: 0xb6e05a, color2: 0x5a8a2a, size: [3, 6], life: [0.6, 1], a0: 0.4 }); });
  },
  vd_bloom(f) { // Healing Bloom: a flower blooms at your feet, healing you and blasting enemies with petals
    const g = f.game, c = f.pos.clone(); c.y = ground(g, c);
    const fl = new THREE.Group(); for (let k = 0; k < 6; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 6), solid(PINK)); p.scale.set(1, 0.25, 0.55); const a = (k / 6) * Math.PI * 2; p.position.set(Math.cos(a) * 1.6, 0.3, Math.sin(a) * 1.6); p.rotation.y = -a; fl.add(p); }
    const mid = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), solid(0xffe066)); mid.position.y = 0.4; fl.add(mid); fl.position.copy(c);
    temp(g, fl, 2.2, (u) => fl.scale.setScalar(Math.min(1, u * 6) * (u > 0.85 ? (1 - u) * 6.6 : 1)));
    f.act({ name: "vd_bloom", dur: 0.45, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; } });
    g.fx.burst({ pos: c.clone().setY(c.y + 1), n: 24, cell: "circle", color: PINK, color2: WHITE, speed: [6, 16], size: [1.2, 0.3], life: [0.4, 0.8], bright: 1.6 }); g.sfx3("ding", c);
    if (!f.remote) for (const e of f.enemies()) if (e.pos.distanceTo(c) < 9) f.applyHit(e, { dmg: 9, stun: 0.7, kb: away(c, e.pos).multiplyScalar(22).setY(12), color: PINK });
    let left = 2, k = 0; g.projectiles.push((dt) => { left -= dt; if (left <= 0 || f.ko) return false; k -= dt; if (k <= 0) { k = 0.25; if (!f.remote && f.pos.distanceTo(c) < 9) { f.hp = Math.min(f.maxHp, f.hp + 3); g.fx.burst({ pos: f.chestV(V()), n: 2, cell: "plus", color: VD, speed: [1, 3], size: [1.4, 0.3], life: [0.4, 0.6], bright: 1.6 }); } } return true; });
  },
});
ULT.verdant = (f) => { // World Tree: a giant tree erupts, roots everyone, and its branches smash them
  const g = f.game, c = f.pos.clone(); c.y = ground(g, c); f.invuln = 3.8; f.superArmor = 3.8;
  if (f.isPlayer) g.ui.toast("WORLD TREE", f.S.color, 2);
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 4.2, 34, 10), solid(BARK)); trunk.position.y = 17;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(16, 14, 10), solid(0x2f9a48)); crown.position.y = 38; crown.scale.y = 0.7;
  const crown2 = new THREE.Mesh(new THREE.SphereGeometry(11, 12, 8), solid(0x4cc760)); crown2.position.set(6, 44, -3); crown2.scale.y = 0.7;
  tree.add(trunk, crown, crown2); tree.position.copy(c).addScaledVector(f.fwd(V()), 14); tree.position.y = ground(g, tree.position); // in front of you, where the camera can see it
  temp(g, tree, 4.2, (u) => { const s = Math.min(1, u * 6); tree.scale.set(s, s, s); if (u > 0.88) tree.scale.setScalar(Math.max(0.05, (1 - u) * 8)); });
  g.fx.shake = 1.2; g.sfx3("crumble", c); g.sfx3("roar", c);
  const foes = f.enemies().filter((e) => e.pos.distanceTo(c) < 55);
  if (!f.remote) for (const e of foes) { e.snare = Math.max(e.snare || 0, 3); f.applyHit(e, { dmg: 6, stun: 3, unblockable: true, kb: V(0, 0.01, 0), color: VD }); }
  for (const e of foes) for (let k = 0; k < 3; k++) vine(g, e.pos.clone().add(V(rand(-2, 2), 0, rand(-2, 2))), e.chestV(V()), 0.35);
  if (!f.remote) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.3);
  const ev = [0.9, 1.4, 1.9, 2.4, 2.9].map((t, k) => [t, (ff) => { for (const e of foes) { if (e.ko) continue; vine(g, tree.position.clone().setY(tree.position.y + 30), e.chestV(V()), 0.5); leaves(g, e.chestV(V()), 8); ff.applyHit(e, { dmg: 5, stun: 0.8, unblockable: true, quiet: k % 2 === 1, kb: V(0, 3, 0), color: VD }); } }]);
  ev.push([3.4, (ff) => { g.fx.flash = 0.5; g.fx.flashColor = "#b8ffb0"; g.sfx3("boom", c); leaves(g, c.clone().setY(c.y + 30), 60, 3); for (const e of foes) if (!e.ko) ff.applyHit(e, { dmg: 16, heavy: true, unblockable: true, stun: 1.2, kb: away(c, e.pos).multiplyScalar(34).setY(30), color: VD }); }]);
  f.act({ name: "world_tree", dur: 3.6, anim: (u, a) => ATK.roar(Math.min(1, a.t)), tick: () => { f.vel.x *= 0.2; f.vel.z *= 0.2; }, ev });
};

// ======================================================================= CHRONOMANCER
const CH = 0xffe066, CH2 = 0xd4a000;
const clock = (g, p, r = 3, dur = 0.5) => { g.fx.ring(p, { color: CH, r1: r, dur }); g.fx.burst({ pos: p, n: 8, cell: "spark4", color: WHITE, color2: CH, speed: [3, 8], size: [1.4, 0.2], life: [0.2, 0.4], bright: 2 }); };
STYLE_HOOKS.chrono = { // Borrowed Time: your moves recharge 15% faster
  tick(f, dt) { if (f.remote || !f.cds) return; for (let i = 0; i < 4; i++) if (f.cds[i] > 0) f.cds[i] = Math.max(0, f.cds[i] - dt * 0.15); },
};
Object.assign(MOVES, {
  ch_slow(f) { // Slow Field: a dome where time crawls for everyone but you
    const g = f.game, c = f.pos.clone(); c.y = ground(g, c); const r = 14;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), glow(CH, 0.16, THREE.DoubleSide)); dome.position.copy(c);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 6, 60), glow(CH, 0.8)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.3; dome.add(rim);
    temp(g, dome, 3.5, (u, t, dt) => { rim.rotation.z += dt * 0.6; dome.scale.setScalar(Math.min(1, u * 10) * (u > 0.9 ? (1 - u) * 10 : 1) + 0.001); });
    g.sfx3("vortex", c); clock(g, c.clone().setY(c.y + 2), r);
    f.act({ name: "ch_slow", dur: 0.4, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; } });
    zone(f, c, r, 3.5, 0.3, (e) => { e.slowT = Math.max(e.slowT || 0, 0.45); });
  },
  ch_skip(f) { // Time Skip: you're just... further ahead. If someone's there, they get hit
    const g = f.game, t = f.aimAtTarget(30), from = f.chestV(V());
    const to = t && !t.ko && t.pos.distanceTo(f.pos) < 30 ? t.pos.clone().addScaledVector(away(f.pos, t.pos), -2.6) : f.front(24, 0);
    to.y = Math.max(to.y, ground(g, to)); g.fx.ghost(f.av, CH, 0.5, 0.45); clock(g, from); g.sfx3("teleport", f.pos);
    f.pos.copy(to); if (t && !t.ko) f.faceTo(t.pos); clock(g, f.chestV(V()));
    f.act({ name: "ch_skip", dur: 0.35, anim: (u) => ATK.hook(u, 1), tick: () => { f.vel.set(0, f.vel.y, 0); }, ev: [[0.08, (ff) => { if (t && !t.ko && t.pos.distanceTo(ff.pos) < 5) ff.applyHit(t, { dmg: 11, stun: 1, kb: ff.fwd(V()).multiplyScalar(24).setY(12), color: CH }); }]] });
  },
  ch_echo(f) { // Echo: do your last move again, right now
    const id = f.lastMove; const g = f.game;
    if (!id || !MOVES[id] || id === "ch_echo") { if (f.isPlayer) g.ui.toast("Nothing to echo yet: use another move first", "#ffe066", 1.6); return false; }
    g.fx.ghost(f.av, CH, 0.6, 0.5); clock(g, f.chestV(V()), 4); g.sfx3("ping", f.pos);
    MOVES[id](f);
  },
  ch_age(f) { // Age: a bolt of time that makes all their moves need longer to come back
    const g = f.game, t = f.aimAtTarget(55) || f.nearestEnemy(55);
    f.act({ name: "ch_age", dur: 0.4, anim: (u) => ATK.point(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.15, (ff) => {
      const end = t && !t.ko && t.pos.distanceTo(ff.pos) < 57 ? t.chestV(V()) : ff.front(40, 2.8);
      g.fx.bolt(ff.chestV(V()), end, { color: CH, width: 0.3, dur: 0.3, segs: 6, jag: 0.3 }); g.sfx3("zap", ff.pos);
      if (t && !t.ko && t.pos.distanceTo(ff.pos) < 57) { clock(g, end, 4); ff.applyHit(t, { dmg: 9, stun: 0.6, kb: ff.fwd(V()).multiplyScalar(12).setY(6), color: CH }); if (!t.remote && t.cds) t.cds = t.cds.map((c) => c + 4); if (t.isPlayer) g.ui.toast("Your moves got slower!", "#ffe066", 1.4); }
    }]] });
  },
});
ULT.chrono = (f) => timeStopUlt(f, { range: 80, T: 4, N: 30, title: "STOPWATCH", color: CH, ghost: 0xfff3b0, column: true });

// ======================================================================= MAGMA GOLEM
const MG = 0xff5a1f, MG2 = 0xd42a00, ROCK = 0x3a2a26;
function lava(f, p, r = 4, dur = 4) { // a burning pool of lava
  const g = f.game, c = p.clone(); c.y = ground(g, c) + 0.12;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: 0xe8400c, transparent: true, opacity: 0.92, depthWrite: false }));
  const core = new THREE.Mesh(new THREE.CircleGeometry(r * 0.6, 16), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.95, depthWrite: false })); core.position.z = 0.02; pool.add(core);
  pool.rotation.x = -Math.PI / 2; pool.position.copy(c);
  temp(g, pool, dur, (u) => { pool.material.opacity = 0.92 * (u > 0.8 ? (1 - u) * 5 : 1); core.material.opacity = pool.material.opacity; pool.scale.setScalar(Math.min(1, u * 12)); if (Math.random() < 0.1) g.fx.burst({ pos: c.clone().add(V(rand(-r, r) * 0.7, 0.3, rand(-r, r) * 0.7)), n: 1, cell: "flame", color: 0xffe0a0, color2: MG, speed: [1, 3], size: [1.4, 0.2], life: [0.3, 0.5], up: 1, bright: 2 }); });
  zone(f, c, r, dur, 0.5, (e) => f.applyHit(e, { dmg: 2.5, stun: 0.15, quiet: true, _sh: true, kb: V(0, 3, 0), color: MG }));
}
STYLE_HOOKS.magma = {
  taken(f, dmg) { return dmg * (f.armorT > 0 ? 0.55 : 0.85); }, // Molten Body (and Molten Armour)
  mult(f) { return f.volcanoT > 0 ? 1.3 : 1; },
  tick(f, dt) {
    const g = f.game;
    if (f._rolling && (!f.action || f.action.name !== "mg_boulder")) { f._rolling = false; if (!f.ko) f.av.root.visible = true; } // interrupted: show the golem again
    if (f._mgSpd !== true) { f.speedMul = (f.speedMul || 1) * 0.9; f._mgSpd = true; } // heavy: a little slower
    if (f.armorT > 0) { f.armorT -= dt; if (Math.random() < 0.5 && g.isNear(f.pos, 100)) g.fx.burst({ pos: f.chestV(V()).add(V(rand(-1.2, 1.2), rand(-2, 2), rand(-1.2, 1.2))), n: 1, cell: "flame", color: 0xffe0a0, color2: MG, speed: [0, 2], size: [1.8, 0.3], life: [0.25, 0.4], up: 1, bright: 2 }); }
    if (!f.remote && !f.ko && f.grounded && Math.hypot(f.vel.x, f.vel.z) > 10) { f._trail = (f._trail || 0) - dt; if (f._trail <= 0) { f._trail = f.volcanoT > 0 ? 0.4 : 1.6; lava(f, f.pos, f.volcanoT > 0 ? 4 : 2.6, 3); } } // lava footprints
    if (f.armorT > 0 && !f.remote) { f._burn = (f._burn || 0) - dt; if (f._burn <= 0) { f._burn = 0.5; for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 4) f.applyHit(e, { dmg: 3, stun: 0.2, quiet: true, _sh: true, kb: away(f.pos, e.pos).multiplyScalar(10).setY(5), color: MG }); } }
    if (f.volcanoT > 0) {
      f.volcanoT -= dt; const s = f._vBase || 1, want = f.volcanoT > 0.4 ? s * 1.6 : s, cur = f.av.root.scale.x; f.av.root.scale.setScalar(cur + (want - cur) * Math.min(1, dt * 5));
      if (g.isNear(f.pos, 140) && Math.random() < 0.6) g.fx.burst({ pos: f.pos.clone().setY(f.pos.y + 7), n: 2, cell: "smoke", alpha: true, color: 0x3a3030, size: [3, 6], speed: [2, 6], life: [0.6, 1], up: 2, a0: 0.5 });
      if (!f.remote && !f.ko) { f._ball = (f._ball || 0) - dt; if (f._ball <= 0) { f._ball = 0.28; const near = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 45), e = Math.random() < 0.55 && near[(Math.random() * near.length) | 0]; fireball(f, e ? e.pos.clone().add(V(rand(-3.5, 3.5), 0, rand(-3.5, 3.5))) : f.pos.clone().add(V(rand(-30, 30), 0, rand(-30, 30)))); } }
      if (f.volcanoT <= 0 || f.ko) { f.volcanoT = 0; f.av.root.scale.setScalar(f._vBase || 1); f._vBase = null; }
    }
  },
};
function fireball(f, at) {
  const g = f.game, p = at.clone(); p.y = ground(g, p);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), glow(0xffa040, 0.95)); const top = p.clone().setY(p.y + 45); ball.position.copy(top);
  temp(g, ball, 0.6, (u) => { ball.position.lerpVectors(top, p, u); if (Math.random() < 0.6) g.fx.burst({ pos: ball.position, n: 1, cell: "flame", color: 0xffffff, color2: MG, speed: [0, 2], size: [2.5, 0.4], life: [0.2, 0.3], bright: 2 }); });
  setTimeout(() => { if (!g.fighters.includes(f)) return; g.fx.flip("explosion2", p.clone().setY(p.y + 1), { size: 6, tint: MG }); if (g.isNear(p, 80)) g.sfx3("heavy", p); for (const e of f.enemies()) if (e.pos.distanceTo(p) < 5.5) f.applyHit(e, { dmg: 8, stun: 0.6, quiet: true, kb: away(p, e.pos).multiplyScalar(18).setY(16), color: MG }); }, 600);
}
Object.assign(MOVES, {
  mg_fist(f) { // Lava Fist: one huge molten punch; leaves a lava pool where they were
    const g = f.game; f.aimAtTarget(10);
    f.act({ name: "mg_fist", dur: 0.7, anim: (u, a) => (a.t < 0.3 ? ATK.charge(a.t / 0.3) : ATK.heavy(Math.min(1, (a.t - 0.3) * 3))), tick: (dt, a) => { const t = f.nearestEnemy(9); if (a.t > 0.2 && a.t < 0.36 && t && t.pos.distanceTo(f.pos) > 3.6) { const d = f.fwd(V()); f.vel.x = d.x * 24; f.vel.z = d.z * 24; } else { f.vel.x *= 0.5; f.vel.z *= 0.5; } }, ev: [[0.36, (ff) => {
      const c = ff.front(3.2, 2.6); g.fx.flip("explosion2", c, { size: 7, tint: MG }); g.sfx3("heavy", c);
      const hit = new Set(); ff.hitSphere(ff.front(2.6), 3.6, { dmg: 16, heavy: true, stun: 1, kb: ff.fwd(V()).multiplyScalar(36).setY(16), color: MG }, hit);
      lava(ff, ff.front(3.5, 0), 3.5, 4);
    }]] });
  },
  mg_erupt(f) { T.nova(f, { r: 13, dmg: 14, charge: 0.35, crater: 10, up: 32, color: MG }); const g = f.game; setTimeout(() => { if (!g.fighters.includes(f)) return; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; lava(f, f.pos.clone().add(V(Math.cos(a) * 7, 0, Math.sin(a) * 7)), 3, 3.5); } }, 380); },
  mg_armor(f) { // Molten Armour: 4 seconds of super armour, much less damage, and anyone touching you burns
    const g = f.game; f.armorT = 4; f.superArmor = Math.max(f.superArmor || 0, 4);
    g.fx.ring(f.chestV(V()), { color: MG, r1: 7, dur: 0.4 }); g.sfx3("roar", f.pos);
    f.act({ name: "mg_armor", dur: 0.45, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
  },
  mg_boulder(f) { // Boulder Roll: curl into a burning boulder and roll over everyone
    const g = f.game; f.aimAtTarget(30); const hit = new Set(), dir = f.fwd(V()).setY(0).normalize();
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), new THREE.MeshLambertMaterial({ color: ROCK, emissive: MG2, emissiveIntensity: 0.6, flatShading: true }));
    temp(g, rock, 1.3, (u, t, dt) => { rock.position.copy(f.chestV(V())).setY(f.pos.y + 2.2); rock.rotation.x += dt * 14; rock.rotation.y = f.yaw; });
    f.av.root.visible = false; f._rolling = true; f.superArmor = Math.max(f.superArmor || 0, 1.3); g.sfx3("crumble", f.pos);
    f.act({ name: "mg_boulder", dur: 1.25, anim: () => ATK.crouch ? ATK.crouch(1) : ATK.charge(1), tick: () => {
      f.vel.x = dir.x * 34; f.vel.z = dir.z * 34; if (Math.random() < 0.5) g.fx.burst({ pos: f.pos.clone().setY(f.pos.y + 0.5), n: 2, cell: "flame", color: 0xffe0a0, color2: MG, speed: [1, 4], size: [2, 0.3], life: [0.3, 0.5], up: 1, bright: 2 });
      if (!f.remote) for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(f.pos) < 4.2) { hit.add(e); g.sfx3("heavy", e.pos); f.applyHit(e, { dmg: 13, heavy: true, stun: 1, kb: dir.clone().multiplyScalar(30).setY(26), color: MG }); }
    }, onEnd: () => { f.av.root.visible = true; f._rolling = false; } });
  },
});
ULT.magma = (f) => { // Volcano: become a walking volcano for 8 seconds (bigger, harder hits, fireballs rain all around you)
  const g = f.game; if (f.isPlayer) g.ui.toast("VOLCANO", f.S.color, 2);
  if (!f.volcanoT) f._vBase = f.av.root.scale.x; f.volcanoT = 8; f.armorT = Math.max(f.armorT || 0, 2);
  g.fx.flash = 0.4; g.fx.flashColor = "#ffa060"; g.fx.shake = 1.2; g.sfx3("boom", f.pos);
  g.fx.flip("explosion2", f.pos.clone().setY(f.pos.y + 3), { size: 18, tint: MG }); lava(f, f.pos, 9, 5);
  if (!f.remote) for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 14) f.applyHit(e, { dmg: 12, heavy: true, stun: 1, kb: away(f.pos, e.pos).multiplyScalar(32).setY(24), color: MG });
  f.act({ name: "volcano_up", dur: 0.8, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
};

// ======================================================================= PRISM
const PR = 0xc8f6ff, PR2 = 0x7ad8ff;
const hue = (t) => new THREE.Color().setHSL(((t % 1) + 1) % 1, 1, 0.62).getHex();
const prismBolt = (g, a, b, h, w = 0.25) => { g.fx.bolt(a, b, { color: hue(h), width: w, dur: 0.3, segs: 3, jag: 0.05 }); g.fx.bolt(a, b, { color: WHITE, width: w * 0.35, dur: 0.25, segs: 2, jag: 0 }); };
STYLE_HOOKS.prism = { // Refraction: every 4th hit splits off a rainbow bolt at someone else nearby
  hit(f, t, s) {
    if (s._pr) return; f._prc = (f._prc || 0) + 1; if (f._prc < 4) return; f._prc = 0;
    const other = f.enemies().filter((e) => e !== t && !e.ko && e.pos.distanceTo(t.pos) < 25).sort((a, b) => a.pos.distanceTo(t.pos) - b.pos.distanceTo(t.pos))[0];
    if (!other) return; prismBolt(f.game, t.chestV(V()), other.chestV(V()), f.game.time * 0.5);
    if (!f.remote) f.applyHit(other, { dmg: 6, stun: 0.5, _pr: true, kb: away(t.pos, other.pos).multiplyScalar(10).setY(6), color: PR });
  },
};
Object.assign(MOVES, {
  pr_refract(f) { // Refract Beam: a beam that bounces from enemy to enemy
    const g = f.game, first = f.aimAtTarget(45) || f.nearestEnemy(45);
    f.act({ name: "pr_refract", dur: 0.5, anim: (u) => ATK.point(1), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.15, (ff) => {
      g.sfx3("zap", ff.pos); let from = ff.chestV(V()), cur = first && !first.ko && first.pos.distanceTo(ff.pos) < 47 ? first : null; const done = new Set();
      if (!cur) { prismBolt(g, from, ff.front(40, 2.8), 0); return; }
      for (let k = 0; k < 4 && cur; k++) {
        const to = cur.chestV(V()); prismBolt(g, from, to, k * 0.18, 0.3); g.fx.burst({ pos: to, n: 8, cell: "spark4", color: WHITE, color2: hue(k * 0.18), speed: [4, 10], size: [1.4, 0.2], life: [0.2, 0.3], bright: 2 });
        done.add(cur); ff.applyHit(cur, { dmg: 10, stun: 0.7, _pr: true, kb: away(from, cur.pos).multiplyScalar(14).setY(8), color: hue(k * 0.18) });
        from = to; cur = ff.enemies().filter((e) => !done.has(e) && !e.ko && e.pos.distanceTo(to) < 26).sort((a, b) => a.pos.distanceTo(to) - b.pos.distanceTo(to))[0];
      }
    }]] });
  },
  pr_mirror(f) { T.clones(f, { n: 3, dmg: 8, color: PR2 }); },
  pr_flash(f) { // Flash Blind: a burst of pure light; everyone close is blinded
    const g = f.game;
    f.act({ name: "pr_flash", dur: 0.55, anim: (u, a) => (a.t < 0.25 ? ATK.charge(a.t / 0.25) : ATK.roar(1)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.26, (ff) => {
      const c = ff.chestV(V()); g.fx.flip("explosion2", c, { size: 12, tint: WHITE }); g.fx.ring(c, { color: PR, r1: 18, dur: 0.4 }); g.sfx3("ping", c);
      if (ff.isPlayer || g.isNear(c, 25)) { g.fx.flash = Math.max(g.fx.flash, 0.35); g.fx.flashColor = "#ffffff"; }
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 18) ff.applyHit(e, { dmg: 7, stun: 1.1, blind: 2, kb: away(ff.pos, e.pos).multiplyScalar(14).setY(8), color: PR });
    }]] });
  },
  pr_lance(f) { // Rainbow Lance: a lance of light straight through everyone in a line
    const g = f.game; f.aimAtTarget(80);
    f.act({ name: "pr_lance", dur: 0.6, anim: (u, a) => (a.t < 0.25 ? ATK.charge(a.t / 0.25) : ATK.throw(Math.min(1, (a.t - 0.25) * 4))), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.26, (ff) => {
      const from = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5), dir = ff.fwd(V()), end = from.clone().addScaledVector(dir, 75);
      for (let k = 0; k < 5; k++) { const off = V(rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3)); g.fx.bolt(from.clone().add(off), end.clone().add(off), { color: hue(k / 5), width: 0.35, dur: 0.4, segs: 3, jag: 0.03 }); }
      g.fx.bolt(from, end, { color: WHITE, width: 0.2, dur: 0.35, segs: 2, jag: 0 }); g.sfx3("sonic", from);
      lineHit(ff, from, dir, 75, 2.6, { dmg: 15, heavy: true, stun: 1, _pr: true, kb: dir.clone().setY(0).normalize().multiplyScalar(22).setY(10), color: PR });
    }]] });
  },
});
ULT.prism = (f) => { // Supernova Prism: rise inside a giant crystal; six rainbow lasers sweep all around
  const g = f.game; if (f.isPlayer) g.ui.toast("SUPERNOVA PRISM", f.S.color, 2); f.invuln = 4; f.superArmor = 4;
  const cry = new THREE.Mesh(new THREE.OctahedronGeometry(4.5, 0), new THREE.MeshBasicMaterial({ color: PR, transparent: true, opacity: 0.35, depthWrite: false }));
  temp(g, cry, 3.9, (u, t, dt) => { cry.position.copy(f.chestV(V())); cry.rotation.y += dt * 2; cry.scale.setScalar(Math.min(1, u * 8) * (u > 0.9 ? (1 - u) * 10 : 1) + 0.001); });
  const hits = new Map(); let ang = 0;
  f.act({ name: "supernova_prism", dur: 3.8, noGrav: true, anim: (u) => ATK.roar(1), tick: (dt, a) => {
    f.vel.set(0, a.t < 0.6 ? 10 : 0, 0); if (a.t < 0.6) return;
    const prev = ang; ang += dt * 2.6; const c = f.chestV(V());
    for (let k = 0; k < 6; k++) {
      const yaw = ang + (k / 6) * Math.PI * 2, dir = V(Math.sin(yaw), -0.28, Math.cos(yaw)).normalize(), end = c.clone().addScaledVector(dir, 60);
      g.fx.bolt(c, end, { color: hue(k / 6 + a.t * 0.3), width: 0.5, dur: 0.05, segs: 2, jag: 0 });
      if (f.remote) continue;
      for (const e of f.enemies()) { // anyone the laser swept over since last frame
        const ec = e.chestV(V()), d = Math.hypot(ec.x - c.x, ec.z - c.z); if (d > 60 || g.time - (hits.get(e) || -9) < 0.35) continue;
        const ey = Math.atan2(ec.x - c.x, ec.z - c.z), pad = Math.atan2(2.5, Math.max(1, d)), lo = prev + (k / 6) * Math.PI * 2 - pad;
        let rel = ey - lo; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); if (rel < 0 || rel > ang - prev + pad * 2) continue;
        hits.set(e, g.time); f.applyHit(e, { dmg: 5, stun: 0.6, unblockable: true, _pr: true, kb: V(0, 6, 0), color: hue(k / 6) });
      }
    }
  }, ev: [[3.5, (ff) => {
    g.fx.flash = 0.6; g.fx.flashColor = "#ffffff"; g.fx.shake = 1.2; g.sfx3("boom", ff.pos);
    const c = ff.chestV(V()); g.fx.flip("explosion2", c, { size: 30, tint: PR }); for (let k = 0; k < 6; k++) g.fx.ring(c, { color: hue(k / 6), r1: 20 + k * 6, dur: 0.6 });
    for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 40) ff.applyHit(e, { dmg: 18, heavy: true, unblockable: true, stun: 1.2, blind: 1.5, _pr: true, kb: away(ff.pos, e.pos).multiplyScalar(36).setY(26), color: PR });
  }]] });
};

export const STYLE_B_RANGE = { vd_whip: [6, 32], vd_thorns: [0, 9], vd_spores: [6, 34], vd_bloom: [0, 8], ch_slow: [0, 12], ch_skip: [6, 30], ch_echo: [0, 20], ch_age: [8, 55], mg_fist: [0, 5], mg_erupt: [0, 12], mg_armor: [0, 10], mg_boulder: [4, 30], pr_refract: [6, 45], pr_mirror: [0, 30], pr_flash: [0, 16], pr_lance: [8, 75] };
