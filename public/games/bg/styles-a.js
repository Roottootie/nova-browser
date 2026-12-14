// Neon Battlegrounds — new styles, batch A: Gravity Warden, Tidecaller, Blade Dancer, Mech Pilot. All original.
import * as THREE from "three";
import { ATK, POSE } from "./avatar.js";
import { MOVES, ULT, STYLE_HOOKS, grabAttempt, release, rand } from "./combat.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); // (combat.js's V() takes no numbers)
import { T } from "./tiers.js";
import { temp } from "./asc3.js";

const WHITE = 0xffffff;
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const glow = (c, o = 0.6, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const spot = (f, d) => { const t = f.aimAtTarget(d); const p = (t && !t.ko && t.pos.distanceTo(f.pos) < d ? t.pos : f.front(d * 0.5, 0)).clone(); p.y = ground(f.game, p); return p; };
const every = (g, fn) => g.projectiles.push(fn); // a per-frame job; return false to stop
// hit everyone in a line (owner side only does damage; replicas just draw)
function lineHit(f, from, dir, len, w, spec, hit = new Set()) {
  for (const e of f.enemies()) { if (hit.has(e)) continue; const c = e.chestV(V()), al = V().subVectors(c, from).dot(dir); if (al > 0 && al < len && c.distanceTo(from.clone().addScaledVector(dir, al)) < w) { hit.add(e); f.applyHit(e, typeof spec === "function" ? spec(e) : spec); } }
  return hit;
}

// ======================================================================= GRAVITY WARDEN
const GV = 0x8f7bff, GV2 = 0x5a3cff;
STYLE_HOOKS.gravity = { // Heavy Hand: your hits drag people toward you
  hit(f, t, s) { if (f.remote || t.ko || s.grab || t.remote) return; const d = V().subVectors(f.pos, t.pos).setY(0); if (d.length() > 3) t.vel.addScaledVector(d.normalize(), 6); },
};
function well(f, c, o) { // a gravity well: pulls in, ticks, then implodes
  const g = f.game, r = o.r;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.45, 0.5, 8, 40), glow(GV, 0.6)); ring.rotation.x = Math.PI / 2;
  const core = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 12), new THREE.MeshBasicMaterial({ color: 0x05030c }));
  const grp = new THREE.Group(); grp.add(ring, core); grp.position.copy(c).setY(c.y + 2.5); grp.layers.enable(1);
  let tick = 0.25;
  temp(g, grp, o.dur, (u, t, dt) => {
    ring.rotation.z += dt * 5; ring.scale.setScalar(1 - u * 0.6); core.scale.setScalar(0.6 + u * 0.8);
    if (Math.random() < 0.7) g.fx.burst({ pos: grp.position.clone().add(V(rand(-r, r), rand(-1, 3), rand(-r, r))), n: 1, cell: "spark", color: GV, color2: WHITE, speed: [0, 1], size: [1.4, 0.2], life: [0.2, 0.35], bright: 1.8 });
    if (f.remote) return;
    for (const e of f.enemies()) { const d = V().subVectors(grp.position, e.pos); const dist = d.length(); if (dist < r && !e.remote) { e.vel.x = d.x / dist * Math.min(28, dist * 4); e.vel.z = d.z / dist * Math.min(28, dist * 4); } }
    tick -= dt; if (tick <= 0) { tick = 0.35; for (const e of f.enemies()) if (e.pos.distanceTo(grp.position) < r) f.applyHit(e, { dmg: o.tick, stun: 0.4, quiet: true, kb: V().subVectors(grp.position, e.pos).setY(0).normalize().multiplyScalar(8), color: GV }); }
  });
  setTimeout(() => {
    if (!g.fighters.includes(f)) return;
    g.fx.flip("explosion2", grp.position, { size: r * 1.2, tint: GV }); g.fx.ring(grp.position, { color: GV, r1: r * 1.4, dur: 0.4 }); g.sfx3("boom", grp.position);
    for (const e of f.enemies()) if (e.pos.distanceTo(grp.position) < r * 0.8) f.applyHit(e, { dmg: o.end, heavy: true, stun: 1, kb: V(0, 22, 0), color: GV });
  }, o.dur * 1000);
}
Object.assign(MOVES, {
  gw_well(f) { const c = spot(f, 36); f.act({ name: "gw_well", dur: 0.45, anim: (u) => ATK.point(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } }); f.game.sfx3("vortex", c); well(f, c, { r: 14, dur: 1.6, tick: 2.5, end: 8 }); },
  gw_orbit(f) { // Orbit Throw: grab them, swing them around you, fling them
    const g = f.game;
    grabAttempt(f, "gw_orbit", (ff) => {
      ff.act({ name: "gw_orbit", dur: 1.0, anim: (u, a) => (a.t < 0.65 ? ATK.spin(a.t * 0.8) : ATK.throw((a.t - 0.65) / 0.35)), tick: (dt, a) => { ff.vel.x *= 0.6; ff.vel.z *= 0.6; if (a.t < 0.65) { ff.yaw += dt * 20; if (Math.random() < 0.6) g.fx.burst({ pos: ff.front(4, 3), n: 2, cell: "spark", color: GV, speed: [2, 6], size: [1.6, 0.2], life: [0.2, 0.3], bright: 1.8 }); } }, ev: [[0.65, (fx) => {
        fx.aimAtTarget(40); const t2 = release(fx, fx.fwd(V()).multiplyScalar(120).setY(30), 15);
        if (t2) { g.fx.ring(t2.chestV(V()), { color: GV, r1: 10, normal: fx.fwd(V()) }); g.sfx3("boom", fx.pos); g.fx.shake = Math.max(g.fx.shake, 0.6); }
      }]] });
    });
  },
  gw_float(f) { // Weightless: everyone close floats up, helpless
    const g = f.game;
    f.act({ name: "gw_float", dur: 0.6, anim: (u, a) => ATK.roar(Math.min(1, a.t * 3)), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.2, (ff) => {
      g.fx.ring(ff.pos.clone().setY(ff.pos.y + 0.5), { color: GV, r1: 16, dur: 0.5, normal: V(0, 1, 0) }); g.sfx3("vortex", ff.pos);
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 16) { ff.applyHit(e, { dmg: 7, stun: 1.6, kb: V(0, 26, 0), color: GV }); g.fx.burst({ pos: e.chestV(V()), n: 10, cell: "circle", color: GV, speed: [2, 6], size: [1.2, 0.2], life: [0.4, 0.7], bright: 1.6 }); }
    }]] });
  },
  gw_crush(f) { // Crush: slam everyone nearby into the ground (twice as hard if they're in the air)
    const g = f.game;
    f.act({ name: "gw_crush", dur: 0.7, anim: (u, a) => (a.t < 0.3 ? ATK.charge(a.t / 0.3) : ATK.slamDown(Math.min(1, (a.t - 0.3) * 3))), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.32, (ff) => {
      g.fx.flip("explosion2", ff.pos.clone().setY(ff.pos.y + 1), { size: 14, tint: GV }); g.fx.ring(ff.pos.clone().setY(ff.pos.y + 0.4), { color: GV, r1: 15, dur: 0.45, normal: V(0, 1, 0) }); g.sfx3("crater", ff.pos);
      if (!ff.remote) g.fx.crater(ff.pos.clone().setY(ground(g, ff.pos)), 9, { color: GV2 }); g.fx.shake = Math.max(g.fx.shake, 0.8);
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 14) { const air = !e.grounded; ff.applyHit(e, { dmg: air ? 18 : 12, heavy: true, stun: 1.1, kb: V(0, air ? -45 : 8, 0).add(away(ff.pos, e.pos).multiplyScalar(6)), color: GV }); }
    }]] });
  },
});
ULT.gravity = (f) => { // Event Horizon: a black hole opens ahead and everything spirals into it
  const g = f.game, c = f.front(22, 0); c.y = ground(g, c) + 9; f.invuln = 4.4; f.superArmor = 4.4;
  if (f.isPlayer) g.ui.toast("EVENT HORIZON", f.S.color, 2);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  const disk = new THREE.Mesh(new THREE.RingGeometry(5, 14, 48), glow(GV, 0.7, THREE.DoubleSide)); disk.rotation.x = Math.PI / 2 - 0.3;
  const disk2 = new THREE.Mesh(new THREE.RingGeometry(4.2, 6, 48), glow(WHITE, 0.5, THREE.DoubleSide)); disk2.rotation.x = Math.PI / 2 - 0.3;
  const grp = new THREE.Group(); grp.add(hole, disk, disk2); grp.position.copy(c); g.mood = -0.6;
  const foes = f.enemies().filter((e) => e.pos.distanceTo(c) < 90); let tick = 0.4;
  temp(g, grp, 4, (u, t, dt) => {
    disk.rotation.z += dt * 3; disk2.rotation.z -= dt * 5; grp.scale.setScalar(Math.min(1, t * 2) * (u > 0.85 ? Math.max(0.05, 1 - (u - 0.85) * 6) : 1));
    if (Math.random() < 0.8) g.fx.burst({ pos: c.clone().add(V(rand(-20, 20), rand(-6, 8), rand(-20, 20))), n: 1, cell: "spark", color: GV, color2: WHITE, speed: [0, 1], size: [2, 0.3], life: [0.3, 0.5], bright: 2 });
    if (f.remote || t > 3.3) return;
    for (const e of foes) { if (e.ko || e.remote) continue; const d = V().subVectors(c, e.pos), dist = d.length(); if (dist > 4) { const tan = V(-d.z, 0, d.x).normalize(); e.vel.copy(d.normalize().multiplyScalar(Math.min(35, dist * 1.5))).addScaledVector(tan, 18); } else e.vel.multiplyScalar(0.3); e.stun = Math.max(e.stun, 0.3); e.grounded = false; }
    tick -= dt; if (tick <= 0) { tick = 0.4; for (const e of foes) if (!e.ko) f.applyHit(e, { dmg: 3.5, stun: 0.5, unblockable: true, quiet: true, kb: V(0, 1, 0), color: GV }); }
  });
  f.act({ name: "event_horizon", dur: 3.9, anim: (u, a) => (a.t < 3.3 ? ATK.point(1) : ATK.clap(Math.min(1, (a.t - 3.3) * 3))), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[3.4, (ff) => {
    g.mood = 0; g.fx.flash = 0.7; g.fx.flashColor = "#b9a8ff"; g.fx.shake = 1.6; g.sfx3("boom", c);
    g.fx.flip("explosion2", c, { size: 40, tint: GV }); g.fx.ring(c, { color: GV, r1: 50, dur: 0.7 });
    for (const e of foes) if (!e.ko && e.pos.distanceTo(c) < 40) ff.applyHit(e, { dmg: 24, heavy: true, unblockable: true, stun: 1.5, kb: away(c, e.pos).multiplyScalar(40).setY(45), color: GV });
  }]], onEnd: () => { g.mood = 0; } });
};

// ======================================================================= TIDECALLER
const TD = 0x2fb8ff, TD2 = 0x0a6aff, FOAM = 0xd8f6ff;
const splash = (g, p, n = 14, s = 1) => { g.fx.burst({ pos: p, n, cell: "circle", color: FOAM, color2: TD, radius: 0.6 * s, speed: [5 * s, 14 * s], size: [1.4 * s, 0.3], life: [0.3, 0.6], up: 1, gravity: 2, bright: 1.6 }); };
STYLE_HOOKS.tide = { // Soaked: hits leave them wet (slower, and your hits on wet fighters land harder)
  hit(f, t, s, dmg) {
    if (t.ko) return; const wet = t.wetT > 0; t.wetT = 3;
    if (wet && !f.remote) f.applyHit(t, { dmg: dmg * 0.15, stun: 0, quiet: true, raw: true, _sh: true, kb: V(0, 0.01, 0) });
  },
  tick(f, dt) { // the wet ones drip and slow down (handled on whoever is wet: any style)
  },
};
// wet fighters drip and are a little slower — runs for everyone, so it lives on a global frame job
let wetJob = false;
function ensureWetJob(g) {
  if (wetJob) return; wetJob = true;
  g.projectiles.push((dt) => {
    for (const e of g.fighters) {
      if (!(e.wetT > 0)) { if (e._wetSlow) { e.speedMul = (e.speedMul || 1) / 0.85; e._wetSlow = false; } continue; }
      e.wetT -= dt; if (!e._wetSlow) { e.speedMul = (e.speedMul || 1) * 0.85; e._wetSlow = true; }
      if (Math.random() < 0.15 && g.isNear(e.pos, 100)) g.fx.burst({ pos: e.chestV(V()), n: 1, cell: "circle", color: TD, speed: [0, 1], size: [0.6, 0.2], life: [0.4, 0.6], gravity: 6, bright: 1.4 });
    }
    return true;
  });
}
STYLE_HOOKS.tide.clear = () => { wetJob = false; };
Object.assign(MOVES, {
  td_riptide(f) { ensureWetJob(f.game); T.dashline(f, { dist: 42, dmg: 11, color: TD }); const g = f.game; for (let k = 0; k < 6; k++) setTimeout(() => splash(g, f.pos.clone().setY(f.pos.y + 1), 6), k * 50); },
  td_bubble(f) { // Bubble Prison: a bubble that traps whoever it hits, then pops
    const g = f.game; ensureWetJob(g); f.aimAtTarget(60);
    const p = f.chestV(V()).addScaledVector(f.fwd(V()), 1.5), dir = f.fwd(V());
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 18, 12), glow(TD, 0.45)); b.position.copy(p);
    let done = false;
    f.act({ name: "td_bubble", dur: 0.35, anim: (u) => ATK.jab(u, 1), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
    g.sfx3("whoosh", p);
    temp(g, b, 1.4, (u, t, dt) => {
      if (done) return; b.position.addScaledVector(dir, 55 * dt);
      for (const e of f.enemies()) if (e.chestV(V()).distanceTo(b.position) < 3) { done = true; trap(f, e); b.visible = false; break; }
    });
  },
  td_geyser(f) { ensureWetJob(f.game); T.pillar(f, { n: 3, dmg: 12, r: 5, color: TD }); },
  td_whirl(f) { ensureWetJob(f.game); T.vortex(f, { r: 12, dur: 1.3, dmg: 11, color: TD }); },
});
function trap(f, e) {
  const g = f.game, sh = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), glow(TD, 0.35)); sh.position.copy(e.chestV(V()));
  f.applyHit(e, { dmg: 4, stun: 1.9, kb: V(0, 3, 0), color: TD }); e.wetT = 3; g.sfx3("ping", sh.position);
  temp(g, sh, 1.8, (u) => { sh.position.copy(e.chestV(V())); sh.scale.setScalar(1 + Math.sin(u * 30) * 0.04); if (!e.remote && !e.ko) e.vel.set(0, 2.5, 0); });
  setTimeout(() => { if (!g.fighters.includes(f) || e.ko) return; splash(g, e.chestV(V()), 24, 1.4); g.sfx3("boom", e.pos); f.applyHit(e, { dmg: 9, heavy: true, stun: 0.8, kb: V(0, 18, 0), color: TD }); }, 1800);
}
ULT.tide = (f) => { // Leviathan Wave: a wall of water sweeps across the arena and carries everyone with it
  const g = f.game; ensureWetJob(g); f.invuln = 3.6; f.superArmor = 3.6;
  if (f.isPlayer) g.ui.toast("LEVIATHAN WAVE", f.S.color, 2);
  const dir = f.fwd(V()).setY(0).normalize(), side = V(-dir.z, 0, dir.x), start = f.pos.clone().addScaledVector(dir, -14);
  const W = 70, H = 22;
  const wave = new THREE.Mesh(new THREE.BoxGeometry(W, H, 6), new THREE.MeshBasicMaterial({ color: TD2, transparent: true, opacity: 0.55, depthWrite: false }));
  const crest = new THREE.Mesh(new THREE.BoxGeometry(W, 2.5, 7), glow(FOAM, 0.8)); crest.position.y = H / 2; wave.add(crest);
  wave.lookAt(V().copy(dir)); wave.position.copy(start).setY(ground(g, start) + H / 2 - 1);
  const yaw = Math.atan2(dir.x, dir.z); wave.rotation.set(0, yaw, 0);
  const caught = new Set(); let d = 0; const len = 120;
  f.act({ name: "leviathan", dur: 0.8, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
  g.sfx3("roar", f.pos); g.fx.shake = Math.max(g.fx.shake, 0.6);
  let tick = 0;
  temp(g, wave, 3.2, (u, t, dt) => {
    d = Math.min(len, d + dt * 50); const c = start.clone().addScaledVector(dir, d); c.y = Math.max(ground(g, c), ground(g, start)) + H / 2 - 1; wave.position.copy(c);
    if (u > 0.85) wave.scale.y = Math.max(0.05, 1 - (u - 0.85) * 6);
    if (Math.random() < 0.9) splash(g, c.clone().addScaledVector(side, rand(-W / 2, W / 2)).setY(c.y + H / 2), 3, 1.5);
    if (f.remote) return; tick -= dt;
    for (const e of f.enemies()) {
      const rel = V().subVectors(e.pos, c), along = rel.dot(dir), across = Math.abs(rel.dot(side));
      if (across < W / 2 && along > -5 && along < 6) { if (!caught.has(e)) { caught.add(e); e.wetT = 3; } if (!e.remote) { e.vel.copy(dir).multiplyScalar(52).setY(6); e.grounded = false; } }
    }
    if (tick <= 0) { tick = 0.3; for (const e of caught) if (!e.ko) f.applyHit(e, { dmg: 3, stun: 0.5, quiet: true, unblockable: true, kb: dir.clone().multiplyScalar(40).setY(4), color: TD }); }
  });
  setTimeout(() => { if (!g.fighters.includes(f)) return; for (const e of caught) if (!e.ko) { splash(g, e.chestV(V()), 20, 1.6); f.applyHit(e, { dmg: 16, heavy: true, unblockable: true, stun: 1.3, kb: dir.clone().multiplyScalar(30).setY(30), color: TD }); } g.sfx3("boom", f.pos); }, 3000);
};

// ======================================================================= BLADE DANCER
const BD = 0xff6ad5, BD2 = 0xff2a9d;
const slashFx = (g, c, dir, r = 4, col = BD) => { const side = V(-dir.z, 0, dir.x); const a = c.clone().addScaledVector(side, -r).addScaledVector(dir, -1), m = c.clone().addScaledVector(dir, r * 0.4).setY(c.y + 0.6), b = c.clone().addScaledVector(side, r).addScaledVector(dir, -1); g.fx.bolt(a, m, { color: col, width: 0.35, dur: 0.22, segs: 3, jag: 0.05 }); g.fx.bolt(m, b, { color: col, width: 0.35, dur: 0.22, segs: 3, jag: 0.05 }); g.fx.bolt(a, b, { color: WHITE, width: 0.12, dur: 0.18, segs: 4, jag: 0.1 }); };
STYLE_HOOKS.blade = { // Flow: keep hitting to build Flow (up to 5): each stack = +6% damage and +4% speed
  hit(f) { const now = f.game.time; f.flow = now - (f.flowT || 0) < 1.6 ? Math.min(5, (f.flow || 0) + 1) : 1; f.flowT = now; },
  tick(f, dt) {
    if (f.flow && f.game.time - (f.flowT || 0) > 1.6) f.flow = 0;
    const want = 1 + (f.flow || 0) * 0.04; if (f._flowSpd !== want) { f.speedMul = (f.speedMul || 1) / (f._flowSpd || 1) * want; f._flowSpd = want; }
    if (f.flow >= 3 && Math.random() < 0.2 && f.game.isNear(f.pos, 100)) f.game.fx.burst({ pos: f.chestV(V()), n: 1, cell: "star", color: BD, speed: [0, 2], size: [1, 0.2], life: [0.3, 0.5], bright: 1.8 });
  },
  mult(f) { return 1 + (f.flow || 0) * 0.06; },
};
Object.assign(MOVES, {
  bd_crescent(f) { // Crescent Slash: a wide slash in front of you
    const g = f.game; f.aimAtTarget(10);
    f.act({ name: "bd_crescent", dur: 0.45, anim: (u, a) => ATK.spin(Math.min(1, a.t * 2.5)), tick: (dt, a) => { f.fwd(V()); if (a.t < 0.15) { const d = f.fwd(V()); f.vel.x = d.x * 20; f.vel.z = d.z * 20; } else { f.vel.x *= 0.6; f.vel.z *= 0.6; } }, ev: [[0.15, (ff) => {
      const c = ff.front(3, 2.8), d = ff.fwd(V()); slashFx(g, c, d, 5); g.sfx3("swing", c);
      ff.hitSphere(ff.front(3.5), 4.8, { dmg: 11, stun: 0.8, kb: d.clone().multiplyScalar(22).setY(8), color: BD, sound: "hit" }, new Set());
    }]] });
  },
  bd_thousand(f) { T.rush(f, { hits: 12, dmg: 1.4, fin: 9, fwd: 50, up: 18, range: 14, orbit: true, color: BD }); },
  bd_tornado(f) { // Blade Tornado: spin forward, cutting everything around you
    const g = f.game; f.aimAtTarget(20); const ev = [];
    for (let k = 0; k < 8; k++) ev.push([0.1 + k * 0.13, (ff) => { const c = ff.chestV(V()); for (let j = 0; j < 2; j++) { const a = Math.random() * Math.PI * 2; slashFx(g, c, V(Math.sin(a), 0, Math.cos(a)), 3.5, j ? WHITE : BD); } ff.hitSphere(c, 4.6, { dmg: 2.6, stun: 0.5, kb: ff.fwd(V()).multiplyScalar(10).setY(4), color: BD, sound: "hit" }, new Set()); }]);
    f.act({ name: "bd_tornado", dur: 1.25, anim: (u, a) => ATK.spin((a.t * 3) % 1), tick: (dt) => { f.yaw += dt * 22; const d = V(Math.sin(f.aimYaw ?? f.yaw), 0, Math.cos(f.aimYaw ?? f.yaw)); f.vel.x = d.x * 20; f.vel.z = d.z * 20; }, ev });
    f.aimYaw = f.yaw; g.sfx3("spin", f.pos);
  },
  bd_after(f) { // Afterimage Step: blink behind them and strike; your afterimage bursts a moment later
    const g = f.game, t = f.aimAtTarget(32) || f.nearestEnemy(32); if (!t) return MOVES.bd_crescent(f);
    const old = f.chestV(V()), behind = t.pos.clone().addScaledVector(t.fwd(V()), -3); behind.y = Math.max(t.pos.y, ground(g, behind));
    g.fx.ghost(f.av, BD, 0.6, 0.5); g.sfx3("teleport", f.pos);
    f.pos.copy(behind); f.faceTo(t.pos); g.fx.bolt(old, f.chestV(V()), { color: BD, width: 0.15, dur: 0.2, segs: 6 });
    f.act({ name: "bd_after", dur: 0.4, anim: (u) => ATK.hook(u, 1), tick: () => { f.vel.set(0, f.vel.y, 0); }, ev: [[0.08, (ff) => { slashFx(g, ff.front(2.5, 2.8), ff.fwd(V()), 3.5); ff.applyHit(t, { dmg: 12, stun: 1, kb: ff.fwd(V()).multiplyScalar(26).setY(10), color: BD }); }]] });
    setTimeout(() => { if (!g.fighters.includes(f)) return; g.fx.flip("explosion2", old, { size: 7, tint: BD }); g.sfx3("heavy", old); for (const e of f.enemies()) if (e.chestV(V()).distanceTo(old) < 5) f.applyHit(e, { dmg: 6, stun: 0.6, kb: away(old, e.pos).multiplyScalar(14).setY(10), color: BD }); }, 500);
  },
});
ULT.blade = (f) => { // Final Flourish: dash through everyone, leave slash marks hanging in the air... then they all land at once
  const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 70).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 6);
  if (f.isPlayer) g.ui.toast("FINAL FLOURISH", f.S.color, 2);
  f.invuln = 3; f.superArmor = 3; const marks = [];
  const ev = foes.map((e, k) => [0.15 + k * 0.22, (ff) => {
    if (e.ko) return; const from = ff.chestV(V());
    ff.pos.copy(e.pos).addScaledVector(away(e.pos, from), -3.5); ff.pos.y = Math.max(e.pos.y, ground(g, ff.pos)); ff.faceTo(e.pos);
    g.fx.bolt(from, ff.chestV(V()), { color: BD, width: 0.2, dur: 0.3, segs: 5 }); g.fx.ghost(ff.av, BD, 0.4, 0.4); g.sfx3("swing", ff.pos);
    for (let j = 0; j < 3; j++) { const a = Math.random() * Math.PI * 2, d = V(Math.sin(a), rand(-0.4, 0.4), Math.cos(a)).normalize(); const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.35), glow(j ? WHITE : BD, 0.9, THREE.DoubleSide)); m.position.copy(e.chestV(V())); m.lookAt(m.position.clone().add(d)); m.rotateZ(rand(0, Math.PI)); marks.push(temp(g, m, 2.2, (u) => { m.material.opacity = 0.9 * (1 - u * 0.4); })); }
    if (!e.remote) { e.stun = Math.max(e.stun, 2); e.vel.set(0, 0, 0); }
    ff.applyHit(e, { dmg: 3, stun: 2.2, quiet: true, kb: V(0, 0.01, 0), color: BD });
  }]);
  const end = 0.3 + foes.length * 0.22 + 0.45;
  ev.push([end, (ff) => { // sheathe: every slash lands at once
    g.fx.flash = 0.5; g.fx.flashColor = "#ffb3e8"; g.fx.shake = 1.2; g.sfx3("boom", ff.pos);
    for (const e of foes) if (!e.ko) { g.fx.flip("explosion2", e.chestV(V()), { size: 10, tint: BD }); ff.applyHit(e, { dmg: 26, heavy: true, unblockable: true, stun: 1.4, kb: away(ff.pos, e.pos).multiplyScalar(30).setY(28), color: BD }); }
  }]);
  f.act({ name: "final_flourish", dur: end + 0.5, anim: (u, a) => (a.t < end - 0.1 ? ATK.hook((a.t * 4) % 1, 1) : POSE.victory ? ATK.point(1) : ATK.point(1)), tick: () => { f.vel.set(0, 0, 0); }, noGrav: true, ev });
};

// ======================================================================= MECH PILOT
const MC = 0xffb020, MC2 = 0xff7a00;
STYLE_HOOKS.mech = {
  taken(f, dmg) { return dmg * (f.titanT > 0 ? 0.5 : 0.88); }, // Plated armour (and the Titan suit)
  mult(f) { return f.titanT > 0 ? 1.6 : 1; },
  tick(f, dt) {
    const g = f.game;
    if (f.overT > 0) { f.overT -= dt; if (Math.random() < 0.4 && g.isNear(f.pos, 100)) g.fx.burst({ pos: f.chestV(V()).add(V(rand(-1, 1), rand(-1, 1), rand(-1, 1))), n: 1, cell: "spark4", color: MC, color2: WHITE, speed: [2, 5], size: [1.2, 0.2], life: [0.15, 0.3], bright: 2 }); if (f.overT <= 0 && f._overSpd) { f.speedMul = (f.speedMul || 1) / 1.25; f._overSpd = false; } }
    if (f.titanT > 0) {
      f.titanT -= dt; const s = f._titanBase || 1, want = f.titanT > 0.4 ? s * 2.1 : s; const cur = f.av.root.scale.x; f.av.root.scale.setScalar(cur + (want - cur) * Math.min(1, dt * 6));
      if (Math.random() < 0.3 && g.isNear(f.pos, 120)) g.fx.burst({ pos: f.pos.clone().setY(f.pos.y + 1), n: 1, cell: "flame", color: WHITE, color2: MC2, speed: [0, 3], size: [2, 0.3], life: [0.2, 0.4], bright: 2 });
      if (!f.remote && !f.ko) { f._can = (f._can || 0) - dt; if (f._can <= 0) { const e = f.nearestEnemy(60); if (e) { f._can = 1.1; const from = f.chestV(V()).add(V(0, 3, 0)); g.fx.bolt(from, e.chestV(V()), { color: MC, width: 0.4, dur: 0.18, segs: 3, jag: 0.05 }); g.fx.flip("explosion2", e.chestV(V()), { size: 5, tint: MC }); g.sfx3("heavy", e.pos); f.applyHit(e, { dmg: 6, stun: 0.6, kb: away(f.pos, e.pos).multiplyScalar(16).setY(10), color: MC }); } } } // shoulder cannon
      if (f.titanT <= 0 || f.ko) { f.titanT = 0; f.av.root.scale.setScalar(f._titanBase || 1); f._titanBase = null; }
    }
  },
};
// E: Overclock — five seconds of double-speed cooldowns and 25% faster running
export function overclock(P) {
  const g = P.game; P.overT = 5; if (!P._overSpd) { P.speedMul = (P.speedMul || 1) * 1.25; P._overSpd = true; }
  P.eCd = 16; P.emit({ k: "oc" }); g.sfx3("zap", P.pos); g.fx.ring(P.chestV(V()), { color: MC, r1: 6, dur: 0.35 });
  if (P.isPlayer) g.ui.toast("OVERCLOCK", "#ffb020", 1.4);
  return true;
}
Object.assign(MOVES, {
  mc_rocket(f) { T.bolts(f, { n: 1, dmg: 15, r: 5.5, speed: 85, spread: 0, size: 2.2, color: MC }); f.game.sfx3("whoosh", f.pos); },
  mc_laser(f) { // Laser Sweep: a laser from your hand sweeps across the front
    const g = f.game; f.aimAtTarget(45); const base = f.yaw, hits = new Map();
    f.act({ name: "mc_laser", dur: 0.9, anim: (u) => ATK.point(1), tick: (dt, a) => {
      f.vel.x *= 0.3; f.vel.z *= 0.3; if (a.t < 0.15 || a.t > 0.8) return;
      const k = (a.t - 0.15) / 0.65, yaw = base + 0.9 - k * 1.8, dir = V(Math.sin(yaw), 0, Math.cos(yaw)), from = f.chestV(V()).addScaledVector(dir, 1.2);
      g.fx.bolt(from, from.clone().addScaledVector(dir, 48), { color: MC, width: 0.45, dur: 0.06, segs: 2, jag: 0 });
      const prev = a._ly ?? yaw + 0.05; a._ly = yaw; if (f.remote) return;
      for (const e of f.enemies()) { // everyone the beam swept across since last frame (so fast sweeps can't skip anyone)
        const c = e.chestV(V()), d = Math.hypot(c.x - from.x, c.z - from.z); if (d > 48 || Math.abs(c.y - from.y) > 4 || hits.has(e)) continue;
        const ey = Math.atan2(c.x - from.x, c.z - from.z), pad = Math.atan2(2.4, Math.max(1, d)), lo = Math.min(prev, yaw) - pad, hi = Math.max(prev, yaw) + pad;
        let rel = ey - lo; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); if (rel < 0 || rel > hi - lo) continue;
        hits.set(e, 1); g.fx.flip("explosion2", c, { size: 4, tint: MC }); f.applyHit(e, { dmg: 13, stun: 0.9, kb: dir.clone().multiplyScalar(14).setY(6), color: MC, sound: "zap" });
      }
    } });
    g.sfx3("zap", f.pos);
  },
  mc_missiles(f) { T.bolts(f, { n: 8, dmg: 4, r: 3.5, speed: 62, homing: 1.5, spread: 1.3, size: 0.9, color: MC2 }); f.game.sfx3("whoosh", f.pos); },
  mc_thruster(f) { T.dashline(f, { dist: 52, dmg: 12, color: MC }); const g = f.game; for (let k = 0; k < 6; k++) setTimeout(() => g.fx.burst({ pos: f.chestV(V()).addScaledVector(f.fwd(V()), -1.5), n: 3, cell: "flame", color: WHITE, color2: MC2, speed: [2, 6], size: [2.5, 0.4], life: [0.15, 0.3], bright: 2 }), k * 40); },
});
ULT.mech = (f) => { // Titan Mode: suit up into a giant mech for 10 seconds (shoulder cannon fires on its own)
  const g = f.game; if (f.isPlayer) g.ui.toast("TITAN MODE", f.S.color, 2);
  if (!f.titanT) f._titanBase = f.av.root.scale.x; f.titanT = 10;
  g.fx.flash = 0.4; g.fx.flashColor = "#ffd480"; g.fx.shake = 1; g.sfx3("roar", f.pos);
  g.fx.flip("explosion2", f.chestV(V()), { size: 14, tint: MC }); g.fx.ring(f.pos.clone().setY(f.pos.y + 0.5), { color: MC, r1: 16, dur: 0.5, normal: V(0, 1, 0) });
  for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 12) f.applyHit(e, { dmg: 10, heavy: true, stun: 0.8, kb: away(f.pos, e.pos).multiplyScalar(30).setY(16), color: MC });
  f.act({ name: "titan_up", dur: 0.8, anim: (u) => ATK.roar(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
};
STYLE_HOOKS.mech.clear = () => {};

// AI ranges for these moves (min, max)
export const STYLE_A_RANGE = { gw_well: [8, 36], gw_orbit: [0, 4.5], gw_float: [0, 15], gw_crush: [0, 13], td_riptide: [8, 40], td_bubble: [6, 55], td_geyser: [8, 50], td_whirl: [0, 11], bd_crescent: [0, 7], bd_thousand: [0, 13], bd_tornado: [0, 14], bd_after: [6, 30], mc_rocket: [8, 70], mc_laser: [5, 44], mc_missiles: [10, 60], mc_thruster: [10, 50] };
