// Neon Battlegrounds — fighting feel: parry, wall-run + wall-jump, arena hazards, throwable props,
// combo trials (Training) and the move customizer (universal moves you can swap into your loadout).
import * as THREE from "three";
import { ATK } from "./avatar.js";
import { MOVES, A3, rand } from "./combat.js";
import { T } from "./tiers.js";
import { ARENA } from "./world.js";
import { styleDef } from "./config.js";
import { temp } from "./asc3.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const esc = (s) => String(s).replace(/[<>&]/g, "");
const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };

// ============================================================ universal moves (any style can equip them)
export const UNIVERSAL = [
  { id: "gm_step", name: "Quick Step", cd: 5, desc: "Blink forward a short way. You can't be hit while blinking." },
  { id: "gm_slam", name: "Ground Pound", cd: 8, desc: "Hop up and slam the ground around you." },
  { id: "gm_blast", name: "Energy Blast", cd: 6, desc: "Fire a ball of energy." },
  { id: "gm_break", name: "Guard Breaker", cd: 7, desc: "A lunging hit that breaks blocks." },
  { id: "gm_hook", name: "Grapple Hook", cd: 9, desc: "Yank the nearest enemy over to you." },
  { id: "gm_heal", name: "Second Breath", cd: 20, desc: "Catch your breath and heal 15 health over 2 seconds." },
];
Object.assign(MOVES, {
  gm_step(f) {
    const g = f.game; f.aimAtTarget(20); const d = f.fwd(V()); g.fx.ghost(f.av, f.color.getHex(), 0.4, 0.5); g.sfx3("teleport", f.pos);
    const to = f.pos.clone().addScaledVector(d, 11); to.y = Math.max(f.pos.y, g.world.height(to.x, to.z)); f.pos.copy(to); f.invuln = Math.max(f.invuln, 0.3); f.vel.set(d.x * 10, 0, d.z * 10);
  },
  gm_slam(f) {
    const g = f.game; let landed = false;
    f.act({ name: "gm_slam", dur: 0.9, anim: (u, a) => (a.t < 0.3 ? ATK.uppercut(a.t / 0.3) : ATK.slamDown(1)), tick: (dt, a) => {
      if (landed) { f.vel.x *= 0.3; f.vel.z *= 0.3; return; }
      if (a.t < 0.28) { f.vel.y = 22; return; }
      f.vel.y = -70;
      if (f.grounded || a.t > 0.8) { landed = true; const c = f.pos.clone(); g.fx.ring(c.clone().setY(c.y + 0.3), { color: f.color.getHex(), r1: 7, dur: 0.4 }); g.fx.dust(c, 18, 2, 1); g.sfx3("crater", c); g.fx.shake = Math.max(g.fx.shake, 0.6);
        for (const e of f.enemies()) if (e.pos.distanceTo(c) < 6.5) f.applyHit(e, { dmg: 10, heavy: true, stun: 1, kb: away(c, e.pos).multiplyScalar(20).setY(18) }); }
    } });
  },
  gm_blast(f) { T.bolts(f, { n: 1, dmg: 11, r: 3.5, speed: 80, spread: 0, size: 1.3, color: f.color.getHex() }); },
  gm_break(f) {
    const g = f.game; f.aimAtTarget(12); const d = f.fwd(V());
    f.act({ name: "gm_break", dur: 0.5, anim: (u) => ATK.heavy(Math.min(1, u * 1.6)), tick: (dt, a) => { if (a.t < 0.2) { f.vel.x = d.x * 30; f.vel.z = d.z * 30; } else { f.vel.x *= 0.5; f.vel.z *= 0.5; } },
      ev: [[0.2, (ff) => ff.hitSphere(ff.front(2.6), 3.2, { dmg: 9, heavy: true, guardBreak: true, stun: 1.1, kb: d.clone().multiplyScalar(26).setY(10), sound: "guardbreak" }, new Set())]] });
  },
  gm_hook(f) {
    const g = f.game, t = f.aimAtTarget(25) || f.nearestEnemy(25);
    if (!t) { if (f.isPlayer) g.ui.toast("No one in range"); return false; }
    f.act({ name: "gm_hook", dur: 0.5, anim: () => ATK.point(1), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.15, (ff) => {
      g.fx.bolt(ff.chestV(V()), t.chestV(V()), { color: 0xd8d8e8, width: 0.25, dur: 0.3, segs: 6, jag: 0.15 }); g.sfx3("grab", t.pos);
      const pull = V().subVectors(ff.pos, t.pos).setY(0); const dist = pull.length(); pull.normalize().multiplyScalar(Math.min(60, dist * 3.2)).setY(10);
      ff.applyHit(t, { dmg: 5, stun: 1, kb: pull });
    }]] });
  },
  gm_heal(f) {
    const g = f.game; let healed = 0;
    f.act({ name: "gm_heal", dur: 0.6, anim: (u) => ATK.roar(u), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
    g.projectiles.push((dt) => { if (f.ko || healed >= 15 || !f.game.fighters.includes(f)) return false; const h = Math.min(15 - healed, dt * 7.5); healed += h; if (!f.remote) f.hp = Math.min(f.maxHp, f.hp + h); if (Math.random() < 0.3) g.fx.burst({ pos: f.chestV(V()), n: 1, cell: "star", color: 0xffffff, color2: 0x7bff9a, radius: 1.2, speed: [1, 3], size: [1.2, 0.2], life: [0.3, 0.5], up: 1, bright: 1.6 }); return true; });
    g.sfx3("ding", f.pos);
  },
});
A3.uniMove = (id) => UNIVERSAL.find((m) => m.id === id) || null;

// ============================================================ parry
A3.parry = (t, att, s) => {
  const g = t.game, c = t.chestV(V()), col = t.color.getHex();
  g.fx.ring(c, { color: 0xffffff, r1: 5, dur: 0.3 }); g.fx.ring(c, { color: col, r1: 8, dur: 0.45 });
  g.fx.burst({ pos: c, n: 22, cell: "spark4", color: 0xffffff, color2: col, radius: 0.6, speed: [8, 22], size: [1.8, 0.2], life: [0.2, 0.4], bright: 2.6 });
  g.sfx3("counter", c); if (g.fx.impactFrame) g.fx.impactFrame();
  t.blockHP = 100; t.blocking = true; if (!t.awakened) t.awaken = Math.min(100, (t.awaken || 0) + 6);
  if (!att.remote) { att.stun = Math.max(att.stun, s.heavy ? 1.1 : 0.85); att.vel.addScaledVector(away(t.pos, att.pos), 14); if (att.action && !att.boss) att.action = null; }
  t.parries = (t.parries || 0) + 1;
  if (t.isPlayer) { g.ui.dmgNumber && g.ui.dmgNumber(c.clone().setY(c.y + 3), "PARRY!", "#ffffff"); g.fun && g.fun.stat && g.fun.stat("parries", 1); }
};

// ============================================================ wall-run + wall-jump
A3.wallJump = (f) => {
  const g = f.game; f.wallJumps = (f.wallJumps || 0) + 1; if (f.wallJumps > 3) return;
  const n = V(f.wallNx || 0, 0, f.wallNz || 0); f.vel.set(n.x * 26, 32, n.z * 26); f.yaw = Math.atan2(n.x, n.z); f.wallT = 0; f.wallRun = 0; f.wallKick = 0.45;
  g.sfx3("jump", f.pos); g.fx.dust(f.pos.clone().addScaledVector(n, -1), 8, 1, 0.6); g.fx.ghost(f.av, f.color.getHex(), 0.2, 0.3);
};
A3.feelTick = (f, dt) => {
  const W = f.game.feel && f.game.feel.walls;
  if (W && W.length && !f.grabbedBy) for (const w of W) { // the arena's neon walls: solid, and you can run up them
    const dx = f.pos.x - w.c.x, dz = f.pos.z - w.c.z, lx = dx * w.cos - dz * w.sin, lz = dx * w.sin + dz * w.cos;
    if (Math.abs(lx) > w.L / 2 + 0.9 || Math.abs(lz) > w.T / 2 + 0.9 || f.pos.y > w.c.y + w.H - 0.3 || f.pos.y + 4 < w.c.y) continue;
    const s = lz >= 0 ? 1 : -1, nx = w.sin * s, nz = w.cos * s, push = w.T / 2 + 0.9 - Math.abs(lz);
    f.pos.x += nx * push; f.pos.z += nz * push;
    const vn = f.vel.x * nx + f.vel.z * nz; if (vn < 0) { f.vel.x -= vn * nx; f.vel.z -= vn * nz; }
    if (!f.grounded && !f.flying && !f.tumble) { f.wallT = 0.22; f.wallNx = nx; f.wallNz = nz; }
  }
  if (f.wallKick > 0) f.wallKick -= dt;
  if (f.grounded) { f.wallRun = 0.7; f.wallJumps = 0; }
  if (f.wallT > 0) {
    f.wallT -= dt; const I = f.in, into = -((I.mx || 0) * (f.wallNx || 0) + (I.mz || 0) * (f.wallNz || 0));
    if (!f.grounded && !f.flying && into > 0.3 && (f.wallRun ?? 0.7) > 0 && f.canAct()) { // run up the wall
      f.wallRun -= dt; f.vel.y = Math.max(f.vel.y, 15); if (Math.random() < dt * 20) f.game.fx.dust(f.pos.clone().setY(f.pos.y + 1), 1, 0.5, 0.3);
    }
  }
  if (f.held) { const p = f.held; if (f.ko) f.game.feel.drop(f); else { p.mesh.position.set(f.pos.x, f.pos.y + 6.3, f.pos.z); p.mesh.rotation.y = f.yaw; } }
};

// ============================================================ the rest needs the game object
export class Feel {
  constructor(g) {
    this.g = g; this.objs = []; this.props = []; this.hz = []; this.seq = []; this.trial = 0;
    g.feel = this;
    A3.rec = (f, k) => this.rec(f, k);
    A3.loadout = (f) => this.loadoutFor(f);
  }
  add(o) { this.g.scene.add(o); this.objs.push(o); return o; }
  clear() {
    for (const o of this.objs) { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }
    this.objs = []; this.props = []; this.hz = []; this.seq = []; this.laser = null; this.walls = []; this.wells = [];
    if (this.trialEl) this.trialEl.hidden = true;
  }
  matchStart(kind) {
    const G = this.g, s = G.save, M = G.mode; if (M.online) return;
    if (s.hazards !== false && ["ffa", "chaos", "koth", "lfs", "mirror"].includes(kind) && !M.teams) this.setupHazards();
    if (s.props !== false && ["ffa", "chaos", "koth", "lfs", "mirror", "training", "ctf"].includes(kind)) this.setupProps();
    if (kind === "training") this.showTrials();
  }
  tick(dt) {
    const G = this.g; if (G.state !== "play") return;
    if (this.hz.length) this.hazardTick(dt);
    if (this.props.length) this.propTick(dt);
    if (this.trialEl && !this.trialEl.hidden) this.trialTick(dt);
  }

  // ------------------------------------------------ arena hazards
  setupHazards() {
    const G = this.g;
    const spot = (r0, r1) => { const a = Math.random() * Math.PI * 2, r = rand(r0, r1); return G.world.flatSpot(ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r, 5); };
    for (let k = 0; k < 3; k++) { // Shock Pads: charge up, then zap everyone standing on them
      const c = spot(10, 34), R = 4.2, grp = new THREE.Group(), disc = new THREE.Mesh(new THREE.CircleGeometry(R, 32), glow(0x3bd8ff, 0.18)), ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.35, R, 32), glow(0x3bd8ff, 0.8));
      disc.rotation.x = ring.rotation.x = -Math.PI / 2; disc.position.y = 0.1; ring.position.y = 0.12; grp.add(disc, ring); grp.position.copy(c); this.add(grp);
      this.hz.push({ kind: "shock", c, R, disc, ring, t: rand(0, 4) });
    }
    for (let k = 0; k < 2; k++) { // Flame Vents: erupt a column of fire now and then
      const c = spot(12, 38), R = 2.6, grp = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.4, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x2a2228, metalness: 0.6, roughness: 0.5 })), core = new THREE.Mesh(new THREE.CircleGeometry(R * 0.7, 16), glow(0xff6a1f, 0.5));
      core.rotation.x = -Math.PI / 2; core.position.y = 0.3; base.position.y = 0.25; grp.add(base, core); grp.position.copy(c); this.add(grp);
      this.hz.push({ kind: "vent", c, R, core, t: rand(0, 5) });
    }
    { // Laser Sweep: a low beam that spins around the middle of the arena now and then. Jump over it!
      const c = G.world.flatSpot(ARENA.x, ARENA.z, 5), L = 34, beam = new THREE.Mesh(new THREE.BoxGeometry(L, 0.35, 0.35), glow(0xff3b6a, 0.95)), post = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 2.4, 12), new THREE.MeshStandardMaterial({ color: 0x24202c, emissive: 0xff3b6a, emissiveIntensity: 0.4 }));
      beam.geometry.translate(L / 2, 0, 0); beam.position.set(c.x, c.y + 1.3, c.z); post.position.set(c.x, c.y + 1.2, c.z); beam.visible = false; this.add(beam); this.add(post);
      this.hz.push({ kind: "laser", c, L, beam, t: 8, on: 0, ang: 0, hit: new Map() });
    }
    setTimeout(() => G.state === "play" && G.ui.toast("Watch out for arena hazards! (You can turn them off in Play vs Bots)", "#3bd8ff", 2.6), 1600);
  }
  hurt(f, dmg, kb, stun = 0.6) { if (f.ko || f.remote || f.invuln > 0) return; f.takeRaw(dmg, null); f.vel.copy(kb); f.stun = Math.max(f.stun, stun); }
  hazardTick(dt) {
    const G = this.g, live = G.fighters.filter((f) => !f.ko);
    for (const h of this.hz) {
      h.t += dt;
      if (h.kind === "shock") { // 3.5s idle, 1.2s warning, 0.4s zap
        const ph = h.t % 5.1, warn = ph > 3.5 && ph < 4.7, zap = ph >= 4.7;
        h.ring.material.color.setHex(zap ? 0xffffff : warn ? (Math.sin(G.time * 30) > 0 ? 0xffd23b : 0x3bd8ff) : 0x3bd8ff); h.disc.material.opacity = zap ? 0.7 : warn ? 0.35 : 0.15;
        if (zap && !h.zapped) { h.zapped = true; G.sfx3("zap", h.c); for (let k = 0; k < 4; k++) G.fx.bolt(h.c.clone().add(V(rand(-h.R, h.R), 0.3, rand(-h.R, h.R))), h.c.clone().add(V(rand(-1, 1), 6, rand(-1, 1))), { color: 0x9fefff, width: 0.25, dur: 0.25, segs: 6, jag: 0.6 });
          for (const f of live) if (Math.hypot(f.pos.x - h.c.x, f.pos.z - h.c.z) < h.R && f.pos.y - h.c.y < 2.5) this.hurt(f, 10, V(0, 18, 0), 0.8); }
        if (!zap) h.zapped = false;
      } else if (h.kind === "vent") { // 4.5s quiet (glowing at the end), 1.6s of fire
        const ph = h.t % 6.1, fire = ph > 4.5;
        h.core.material.opacity = fire ? 0.9 : ph > 3.6 ? 0.5 + Math.sin(G.time * 20) * 0.3 : 0.25;
        if (fire) {
          if (G.isNear(h.c, 120) && Math.random() < 0.8) G.fx.burst({ pos: h.c.clone().setY(h.c.y + 1), n: 3, cell: "flame", color: 0xffe08a, color2: 0xff4a1a, radius: 1.4, speed: [8, 16], size: [4, 1], life: [0.4, 0.7], up: 1, bright: 1.8 });
          h.tick = (h.tick || 0) - dt; if (h.tick <= 0) { h.tick = 0.25; for (const f of live) if (Math.hypot(f.pos.x - h.c.x, f.pos.z - h.c.z) < h.R + 0.6 && f.pos.y - h.c.y < 9) this.hurt(f, 3, V(f.vel.x, 14, f.vel.z), 0.3); }
          if (!h.roared) { h.roared = true; G.sfx3("whoosh", h.c); }
        } else h.roared = false;
      } else if (h.kind === "laser") { // every 12s: a warning, then a 5s sweep
        h.t2 = (h.t2 ?? 0) + dt;
        if (!h.on && h.t2 > 12) { h.on = 1; h.t2 = 0; h.ang = Math.random() * Math.PI * 2; h.hit.clear(); h.beam.visible = true; G.sfx3("zap", h.c); if (G.player && G.player.pos.distanceTo(h.c) < 45) G.ui.toast("LASER SWEEP: jump over it!", "#ff3b6a", 1.4); }
        if (h.on) {
          const prev = h.ang; h.ang += dt * (h.t2 < 0.8 ? 0 : 1.6); h.beam.rotation.y = -h.ang; h.beam.material.opacity = h.t2 < 0.8 ? 0.35 + Math.sin(G.time * 30) * 0.3 : 0.95;
          if (h.t2 >= 0.8) for (const f of live) {
            const dx = f.pos.x - h.c.x, dz = f.pos.z - h.c.z, d = Math.hypot(dx, dz); if (d > h.L || d < 1 || f.pos.y - h.c.y > 2.2 || G.time - (h.hit.get(f) || -9) < 1) continue;
            let a = Math.atan2(dz, dx) - prev; a = Math.atan2(Math.sin(a), Math.cos(a)); if (a < -0.05 || a > h.ang - prev + 0.05) continue;
            h.hit.set(f, G.time); G.fx.burst({ pos: f.chestV(V()), n: 10, cell: "spark4", color: 0xffffff, color2: 0xff3b6a, speed: [6, 14], size: [1.4, 0.2], life: [0.2, 0.4], bright: 2 });
            this.hurt(f, 8, V(-Math.sin(h.ang) * 14, 14, Math.cos(h.ang) * 14), 0.7);
          }
          if (h.t2 > 5) { h.on = 0; h.t2 = 0; h.beam.visible = false; }
        }
      }
    }
  }

  // ------------------------------------------------ throwable props
  setupWalls() { // four neon walls around the arena to wall-run on
    const G = this.g; this.walls = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2, r = 27, c = G.world.flatSpot(ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r, 8), L = 13, H = 10, T = 1.2, yaw = -a + Math.PI / 2;
      const grp = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(L, H, T), new THREE.MeshStandardMaterial({ color: 0x1a1d2c, roughness: 0.6, metalness: 0.4 }));
      body.position.y = H / 2; grp.add(body);
      for (const y of [0.4, H - 0.3]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(L + 0.05, 0.22, T + 0.05), glow(0x4ff0c8, 0.95)); strip.position.y = y; grp.add(strip); }
      for (const x of [-L / 2, L / 2]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, T + 0.05), glow(0xff3bd6, 0.9)); strip.position.set(x, H / 2, 0); grp.add(strip); }
      grp.position.copy(c); grp.rotation.y = yaw; this.add(grp);
      this.walls.push({ c, L, H, T, cos: Math.cos(yaw), sin: Math.sin(yaw) });
    }
  }
  setupProps() {
    const G = this.g; this.setupWalls();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + rand(-0.3, 0.3), r = rand(12, 32), home = G.world.flatSpot(ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r, 3), barrel = k % 3 === 2;
      let mesh;
      if (barrel) { mesh = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2, 14), new THREE.MeshStandardMaterial({ color: 0xb0222e, roughness: 0.5, metalness: 0.3 })), st = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.3, 14), glow(0xffb03b, 0.9)); b.position.y = 1; st.position.y = 1.1; mesh.add(b, st); }
      else { mesh = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.8 })), e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.82, 1.82, 1.82)), new THREE.LineBasicMaterial({ color: 0x4ff0c8 })); b.position.y = 0.9; e.position.y = 0.9; mesh.add(b, e); }
      mesh.position.copy(home); this.add(mesh);
      this.props.push({ barrel, home, mesh, state: "ground", respawn: 0 });
    }
    for (let k = 0; k < 2; k++) { // gravity grenades: throw one and it pulls everyone nearby into a swirling well
      const a = k * Math.PI + rand(0.4, 1.2), home = G.world.flatSpot(ARENA.x + Math.cos(a) * 20, ARENA.z + Math.sin(a) * 20, 3);
      const mesh = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 12), glow(0xb45bff, 0.95)), shell = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 8, 28), glow(0xe0b0ff, 0.9));
      core.position.y = 1.1; shell.position.y = 1.1; mesh.add(core, shell); mesh.userData.shell = shell; mesh.position.copy(home); this.add(mesh);
      this.props.push({ grav: true, home, mesh, state: "ground", respawn: 0 });
    }
    this.wells = [];
    if (G.player && !G.save.seenProps) { G.save.seenProps = true; G.persist(); setTimeout(() => G.state === "play" && G.ui.toast(G.touch ? "Tip: tap Grab near a crate or barrel to pick it up, tap again to throw" : "Tip: press V near a crate or barrel to pick it up, then V or click to throw", "#ffd23b", 3.2), 2400); }
  }
  nearProp(f, r = 3.6) { let best = null, bd = r; for (const p of this.props) if (p.state === "ground") { const d = Math.hypot(p.mesh.position.x - f.pos.x, p.mesh.position.z - f.pos.z); if (d < bd && Math.abs(p.mesh.position.y - f.pos.y) < 4) { bd = d; best = p; } } return best; }
  grabOrThrow(f) {
    if (f.held) return this.throwProp(f);
    const p = this.nearProp(f); if (!p || f.ko || f.grabbedBy || f.stun > 0 || f.tumble) return false;
    p.state = "held"; p.by = f; f.held = p; this.g.sfx3("grab", f.pos); return true;
  }
  drop(f) { const p = f.held; if (!p) return; f.held = null; p.state = "ground"; p.by = null; p.mesh.position.set(f.pos.x, this.g.world.height(f.pos.x, f.pos.z), f.pos.z); p.mesh.rotation.set(0, 0, 0); }
  throwProp(f) {
    const G = this.g, p = f.held; if (!p) return false; f.held = null;
    let dir; const t = !f.isPlayer && f.brain && f.brain.target;
    if (t) dir = V().subVectors(t.chestV(V()), p.mesh.position).normalize(); else { dir = f.isPlayer ? f.in.aim.clone().normalize() : f.fwd(V()); dir.y = Math.max(dir.y, -0.1) + 0.08; dir.normalize(); }
    f.yaw = Math.atan2(dir.x, dir.z);
    p.state = "flying"; p.by = f; p.vel = dir.multiplyScalar(58); p.spin = V(rand(-8, 8), rand(-8, 8), rand(-8, 8)); p.life = 0;
    f.act({ name: "throw", dur: 0.35, anim: (u) => ATK.throw(u) }); G.sfx3("whoosh", f.pos);
    return true;
  }
  smash(p, at) {
    const G = this.g, f = p.by, c = at.clone();
    if (p.grav) { this.gravWell(c, f); p.state = "gone"; p.mesh.visible = false; p.respawn = 16; p.by = null; return; }
    if (p.barrel) { G.fx.flip("explosion2", c, { size: 10, tint: 0xff6a1f }); G.sfx3("boom", c); G.fx.shake = Math.max(G.fx.shake, 0.5); if (f && !f.remote) for (const e of f.enemies()) if (e.chestV(V()).distanceTo(c) < 5.5) f.applyHit(e, { dmg: 15, heavy: true, stun: 1.1, kb: away(c, e.pos).multiplyScalar(26).setY(22), color: 0xff6a1f }); }
    else { G.fx.burst({ pos: c, n: 18, cell: "spark4", color: 0xffe0b0, color2: 0x8a5a32, radius: 0.8, speed: [6, 14], size: [1.6, 0.3], life: [0.3, 0.6], gravity: 20, bright: 1.4 }); G.sfx3("crumble", c); }
    p.state = "gone"; p.mesh.visible = false; p.respawn = 10; p.by = null;
  }
  gravWell(c, by) {
    const G = this.g; c.y = Math.max(c.y, G.world.height(c.x, c.z) + 1.5);
    const vis = new THREE.Group(), ringA = new THREE.Mesh(new THREE.TorusGeometry(6, 0.25, 8, 48), glow(0xb45bff, 0.8)), ringB = new THREE.Mesh(new THREE.TorusGeometry(10, 0.18, 8, 48), glow(0xe0b0ff, 0.5)), ball = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 12), glow(0x2a0a4a, 0.95));
    ringA.rotation.x = ringB.rotation.x = Math.PI / 2; vis.add(ringA, ringB, ball); vis.position.copy(c); this.add(vis);
    this.wells.push({ c, by, t: 0, vis, ringA, ringB });
    G.sfx3("vortex", c); G.fx.ring(c.clone(), { color: 0xb45bff, r1: 12, dur: 0.5 });
  }
  wellTick(dt) {
    const G = this.g;
    for (let i = this.wells.length - 1; i >= 0; i--) {
      const w = this.wells[i]; w.t += dt; const u = w.t / 2.4;
      w.ringA.rotation.z += dt * 6; w.ringB.rotation.z -= dt * 3; w.ringA.scale.setScalar(1 - u * 0.6); w.ringB.scale.setScalar(1 - u * 0.7);
      if (Math.random() < dt * 30) G.fx.burst({ pos: w.c.clone().add(V(rand(-9, 9), rand(-1, 4), rand(-9, 9))), n: 1, cell: "spark", color: 0xe0b0ff, speed: [0, 1], size: [1, 0.2], life: [0.2, 0.4], bright: 1.6 });
      for (const f of G.fighters) { // pull everyone except the thrower toward the middle
        if (f.ko || f.remote || f === w.by || (w.by && w.by.team && f.team === w.by.team)) continue;
        const d = V().subVectors(w.c, f.chestV(V())), L = d.length(); if (L > 14 || L < 0.6) continue;
        d.normalize(); f.vel.multiplyScalar(1 - Math.min(1, dt * 6)).addScaledVector(d, 70 * dt * 6 * (1 - L / 16)); f.stun = Math.max(f.stun, 0.15);
      }
      if (w.t >= 2.4) { // it pops: a small burst that throws everyone back out
        G.fx.flip("explosion2", w.c, { size: 8, tint: 0xb45bff }); G.sfx3("boom", w.c); G.fx.shake = Math.max(G.fx.shake, 0.35);
        for (const f of G.fighters) { if (f.ko || f.remote || f === w.by || (w.by && w.by.team && f.team === w.by.team)) continue; const L = f.chestV(V()).distanceTo(w.c); if (L > 6) continue;
          const kb = away(w.c, f.pos).multiplyScalar(26).setY(20); if (w.by && !w.by.remote) w.by.applyHit(f, { dmg: 8, heavy: true, stun: 0.6, kb }); else { f.takeRaw(8, null); f.vel.copy(kb); } }
        if (w.vis.parent) w.vis.parent.remove(w.vis); this.wells.splice(i, 1);
      }
    }
  }
  propTick(dt) {
    const G = this.g;
    if (this.wells && this.wells.length) this.wellTick(dt);
    for (const p of this.props) {
      if (p.state === "gone") { p.respawn -= dt; if (p.respawn <= 0) { p.state = "ground"; p.mesh.visible = true; p.mesh.position.copy(p.home); p.mesh.rotation.set(0, 0, 0); G.fx.ring(p.home.clone().setY(p.home.y + 0.3), { color: 0x4ff0c8, r1: 2.5, dur: 0.4 }); } continue; }
      if (p.grav && p.state === "ground") { p.mesh.userData.shell.rotation.x += dt * 2; p.mesh.userData.shell.rotation.y += dt * 3; }
      if (p.state !== "flying") continue;
      p.life += dt; p.vel.y -= 30 * dt; p.mesh.position.addScaledVector(p.vel, dt); p.mesh.rotation.x += p.spin.x * dt; p.mesh.rotation.z += p.spin.z * dt;
      const pos = p.mesh.position, f = p.by, hitE = f && f.enemies().find((e) => e.chestV(V()).distanceTo(pos) < 2.6);
      if (hitE && p.grav) { this.smash(p, pos); continue; }
      if (hitE) { if (!p.barrel && f && !f.remote) f.applyHit(hitE, { dmg: 12, heavy: true, stun: 1, kb: p.vel.clone().setY(0).normalize().multiplyScalar(24).setY(14) }); this.smash(p, pos); continue; }
      if (pos.y < G.world.height(pos.x, pos.z) + 0.3 || p.life > 3) this.smash(p, pos);
    }
    // bots grab and throw too
    for (const f of G.fighters) {
      if (!f.brain || f.ko || f.remote) continue;
      const t = f.brain.target, d = t ? t.pos.distanceTo(f.pos) : 99;
      if (f.held) { f.heldT = (f.heldT || 0) + dt; if ((f.heldT > 0.6 && d < 34) || f.heldT > 4) { f.heldT = 0; this.throwProp(f); } }
      else if (t && d > 7 && d < 30 && Math.random() < dt * 0.5) { const p = this.nearProp(f, 3); if (p) { f.heldT = 0; this.grabOrThrow(f); } }
    }
  }

  // ------------------------------------------------ combo trials (Training)
  get TRIALS() {
    return [
      { name: "Basic string", steps: ["M1", "M1", "M1", "M1"], tip: "Four M1s in a row" },
      { name: "Into a move", steps: ["M1", "M1", "M1", "S1"], tip: "Three M1s, then move 1" },
      { name: "Double move", steps: ["M1", "M1", "S2", "S1"], tip: "Two M1s, move 2, then move 1" },
      { name: "Dash in", steps: ["DASH", "M1", "M1", "M1", "S3"], tip: "Dash in, three M1s, then move 3" },
      { name: "Full kit", steps: ["S1", "S2", "S3", "S4"], tip: "All four moves in one combo" },
      { name: "Marathon", steps: ["M1", "M1", "M1", "M1", "S1", "M1", "M1", "S2"], tip: "A long combo. Keep the hits going!" },
      { name: "Combo legend", combo: 15, tip: "Land a 15-hit combo" },
    ];
  }
  showTrials() {
    const G = this.g;
    if (!this.trialEl) {
      const el = document.createElement("div"); el.id = "trials";
      el.style.cssText = "position:fixed;left:14px;top:50%;transform:translateY(-50%);z-index:30;width:230px;background:rgba(10,12,24,.86);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:10px 12px;font-size:13px;color:#eef2ff;pointer-events:none";
      document.body.appendChild(el); this.trialEl = el;
    }
    this.trialEl.hidden = false; this.trial = Math.min(this.trial, this.TRIALS.length - 1); this.seq = []; this.trialDone = false; this.renderTrial();
  }
  renderTrial() {
    const tr = this.TRIALS[this.trial], best = (this.g.save.trials || []), lab = { M1: "M1", DASH: "Dash", S1: "Move 1", S2: "Move 2", S3: "Move 3", S4: "Move 4" }, P = this.g.player;
    const nm = (k) => (k[0] === "S" && P ? (P.moveSet()[+k[1] - 1] || {}).name || lab[k] : lab[k]);
    const prog = this.matchLen || 0;
    this.trialEl.innerHTML = `<div style="opacity:.7;font-size:11px;letter-spacing:.08em">COMBO TRIAL ${this.trial + 1}/${this.TRIALS.length} ${best.includes(this.trial) ? "· ✓" : ""}</div>
      <div style="font-weight:800;font-size:15px;margin:2px 0 6px">${esc(tr.name)}</div>
      ${tr.combo ? `<div>Hit combo: <b>${Math.min(tr.combo, (P && P.combo) || 0)}</b> / ${tr.combo}</div>` : tr.steps.map((k, i) => `<div style="padding:2px 0;${i < prog ? "color:#7bff9a" : ""}">${i < prog ? "✓" : "•"} ${esc(nm(k))}</div>`).join("")}
      <div style="opacity:.65;font-size:11.5px;margin-top:6px">${this.trialDone ? '<b style="color:#7bff9a">CLEARED!</b> ' : ""}${esc(tr.tip)}. Hit a dummy. N = next trial</div>`;
  }
  rec(f, k) {
    if (!this.trialEl || this.trialEl.hidden || !f.isPlayer) return;
    const G = this.g; if (!f.combo && G.time - (this.lastRec || -9) > 1.6) this.seq = [];
    this.lastRec = G.time; this.seq.push({ k, combo: f.combo || 0, t: G.time }); if (this.seq.length > 12) this.seq.shift();
  }
  trialTick() {
    const G = this.g, P = G.player; if (!P) return;
    if (G.ctl && G.ctl.keys && G.ctl.keys.has("KeyN")) { if (!this.nHeld) { this.nHeld = true; this.trial = (this.trial + 1) % this.TRIALS.length; this.seq = []; this.trialDone = false; this.matchLen = 0; G.sfx.play("ui"); } } else this.nHeld = false;
    const tr = this.TRIALS[this.trial];
    if (!P.combo && G.time - (this.lastRec || -9) > 1.6) { this.seq = []; }
    let ok = false;
    if (tr.combo) ok = (P.combo || 0) >= tr.combo;
    else {
      // how much of the trial matches the end of what you've done (with the combo still going)
      const s = this.seq.map((x) => x.k); let best = 0;
      for (let n = Math.min(tr.steps.length, s.length); n > 0; n--) { const tail = s.slice(-n); if (tail.every((k, i) => k === tr.steps[i])) { best = n; break; } }
      this.matchLen = best;
      ok = best === tr.steps.length && (P.combo || 0) >= tr.steps.length - 1 && G.time - this.lastRec < 1.5 && P.combo > 0;
    }
    if (ok && !this.trialDone) {
      this.trialDone = true; const s = G.save; s.trials = s.trials || []; if (!s.trials.includes(this.trial)) { s.trials.push(this.trial); G.persist(); }
      G.ui.toast(`Trial cleared: ${tr.name}!`, "#7bff9a", 2); G.sfx.play("awaken");
      setTimeout(() => { if (this.trialDone) { this.trial = (this.trial + 1) % this.TRIALS.length; this.trialDone = false; this.seq = []; this.matchLen = 0; } }, 2200);
    }
    if ((this._rT = (this._rT || 0) - 1 / 60) <= 0) { this._rT = 0.1; this.renderTrial(); }
  }

  // ------------------------------------------------ move customizer
  loadoutFor(f) {
    const L = this.g.save.loadout && this.g.save.loadout[f.style]; if (!L || f.awakened || f.rev) return null;
    const key = f.style + ":" + L.join(","); if (this._lk === key) return this._lv;
    const pool = f.S.moves.concat(UNIVERSAL), out = L.map((id, i) => pool.find((m) => m.id === id) || f.S.moves[i]).filter(Boolean);
    this._lk = key; this._lv = out.length === 4 ? out : null; return this._lv;
  }
  renderLoadout(el) {
    if (!el) return; const G = this.g, s = G.save, st = s.style, S = styleDef(st, G.ascOn(st)), base = (S || {}).moves || [];
    if (!base.length) { el.innerHTML = ""; return; }
    s.loadout = s.loadout || {}; const cur = s.loadout[st] || base.map((m) => m.id), pool = base.concat(UNIVERSAL);
    el.innerHTML = `<div class="lbl" style="margin:14px 0 6px">Move Loadout <small style="opacity:.7;font-weight:500">for ${esc(S.name)}. Swap in universal moves, or change which key each move is on (awakened moves don't change).</small></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px">${cur.map((id, i) => `<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;opacity:.9">Key ${i + 1}<select data-slot="${i}" style="padding:8px;border-radius:8px;background:#141828;color:#eef2ff;border:1px solid rgba(255,255,255,.15)">${pool.map((m) => `<option value="${m.id}" ${m.id === id ? "selected" : ""}>${esc(m.name)}${UNIVERSAL.includes(m) ? " ✦" : ""}</option>`).join("")}</select><small style="opacity:.65">${esc((pool.find((m) => m.id === id) || {}).desc || "")}</small></label>`).join("")}</div>
      <button class="btn" data-lreset style="margin-top:8px">Reset to default</button>`;
    el.onchange = (e) => { const sel = e.target.closest("[data-slot]"); if (!sel) return; const i = +sel.dataset.slot, arr = [...cur], j = arr.indexOf(sel.value); if (j >= 0 && j !== i) arr[j] = arr[i]; arr[i] = sel.value; s.loadout[st] = arr; G.persist(); this.renderLoadout(el); };
    el.onclick = (e) => { if (e.target.closest("[data-lreset]")) { delete s.loadout[st]; G.persist(); this.renderLoadout(el); } };
  }
}
