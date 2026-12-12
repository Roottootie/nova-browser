// Neon Battlegrounds — Ascension III: four secret forms, each unlocked only by its own code.
//   Liberty (Deadeye, after Bullseye), Tachyon (Speedster, after Zenith),
//   Undisputed (Brawler, after Legend), Void Emperor (Shadow, after Nightlord).
// An Ascension III fighter is still asc 2 underneath (so it keeps every Ascension II perk) with f.asc3 = true.
import * as THREE from "three";
import { POSE, ATK } from "./avatar.js";
import { MOVES, ULT, A3, timeStopUlt, rand, clamp, UP } from "./combat.js";
import { T } from "./tiers.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _a = V(), _b = V();
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const RED = 0xff3050, WHITE = 0xffffff, BLUE = 0x3d6bff, GOLD = 0xffd23b;
const CYAN = 0x7af0ff, VOLT = 0xfff27a, VOID = 0x9a6bff, VOID2 = 0xd9c8ff, PINK = 0xff6ad5;
const USA = [RED, WHITE, BLUE];

// ---------------------------------------------------------------- small helpers
// a temporary mesh that animates with game time and cleans itself up
const temps = new Set();
function temp(g, obj, life, tick) {
  g.scene.add(obj); temps.add(obj); let t = 0;
  g.projectiles.push((dt) => {
    t += dt; if (!obj.parent) return false;
    if (tick) tick(t / life, t, dt);
    if (t >= life) { kill(g, obj); return false; }
    return true;
  });
  return obj;
}
function kill(g, obj) {
  g.scene.remove(obj); temps.delete(obj);
  obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
}
A3.clear = (g) => { for (const o of [...temps]) kill(g, o); const b = document.getElementById("a3blind"); if (b) b.style.opacity = 0; };
const glowMat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, toneMapped: false });
const fireworkFx = (g, p, big = 1) => {
  const c = USA[(Math.random() * 3) | 0];
  g.fx.burst({ pos: p, n: (14 * big) | 0, cell: "star", color: WHITE, color2: c, radius: 0.5, speed: [10 * big, 24 * big], size: [1.8, 0.3], life: [0.4, 0.8], bright: 2.4 });
  g.fx.burst({ pos: p, n: (8 * big) | 0, cell: "spark", color: c, speed: [6, 16 * big], size: [1.4, 0.2], life: [0.3, 0.6], bright: 2 });
  g.fx.ring(p, { color: c, r1: 5 * big, dur: 0.35 });
};
const shootFrom = (f) => f.chestV(V()).addScaledVector(f.fwd(V()), 1.4).addScaledVector(f.right(V()), -0.6);
const aimAt = (f, from, t, spread = 0) => {
  const d = t && !t.ko ? V().subVectors(t.chestV(V()), from).normalize() : (f.flying && f.in.aim && !f.remote ? f.in.aim.clone().normalize() : f.fwd(V()));
  if (spread) { d.applyAxisAngle(UP, rand(-spread, spread)); d.y += rand(-spread, spread) * 0.4; d.normalize(); }
  return d;
};
// a hitscan shot: first enemy along the line (stops at the ground)
function shot(f, from, dir, o) {
  const g = f.game, range = o.range || 120; let stop = range;
  for (let d = 2; d < range; d += 2.5) { _a.copy(from).addScaledVector(dir, d); if (_a.y < ground(g, _a)) { stop = d; break; } }
  let best = null, bd = stop;
  for (const e of f.enemies()) { const c = e.chestV(V()), al = _b.subVectors(c, from).dot(dir); if (al > 0 && al < bd && c.distanceTo(_a.copy(from).addScaledVector(dir, al)) < (o.width || 2)) { bd = al; best = e; } }
  const end = from.clone().addScaledVector(dir, best ? bd : stop);
  g.fx.bolt(from, end, { color: o.color, width: o.thick || 0.09, dur: 0.18, segs: 1 });
  g.fx.burst({ pos: from, n: 3, cell: "spark", color: WHITE, color2: o.color, speed: [6, 14], size: [1.2, 0.2], life: [0.08, 0.16], bright: 2.2 });
  if (best) f.applyHit(best, { dmg: o.dmg, stun: o.stun ?? 0.45, kb: V(dir.x, 0, dir.z).normalize().multiplyScalar(o.kb ?? 8).setY(o.up ?? 4), shot: true, heavy: !!o.heavy, color: o.color });
  else if (stop < range) fireworkFx(g, end, 0.6);
  return best;
}
// a little bald eagle made of boxes
function eagleMesh() {
  const g = new THREE.Group(), brown = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.7 }), white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), beak = new THREE.MeshStandardMaterial({ color: 0xffc020, emissive: 0x804000, roughness: 0.4 });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  box(1.6, 1.4, 4, brown, 0, 0, 0); box(1.3, 1.3, 1.4, white, 0, 0.5, 2.4); box(0.5, 0.45, 0.8, beak, 0, 0.35, 3.4); box(1.4, 0.3, 1.6, white, 0, 0, -2.6);
  const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(0.8, 0.3, 0); wr.position.set(-0.8, 0.3, 0);
  const wm = new THREE.Mesh(new THREE.BoxGeometry(5, 0.25, 2.2), brown); wm.position.x = 2.5; wl.add(wm); const wm2 = wm.clone(); wm2.position.x = -2.5; wr.add(wm2);
  g.add(wl, wr); g.userData.wings = [wl, wr];
  const glow = new THREE.Mesh(new THREE.SphereGeometry(3.4, 10, 8), glowMat(GOLD, 0.18)); g.add(glow);
  return g;
}
// a waving flag made from a canvas (stripes + a star field)
function flagMesh(w, h) {
  const cv = document.createElement("canvas"); cv.width = 380; cv.height = 200; const x = cv.getContext("2d");
  for (let i = 0; i < 13; i++) { x.fillStyle = i % 2 ? "#ffffff" : "#c8102e"; x.fillRect(0, (i * 200) / 13, 380, 200 / 13 + 1); }
  x.fillStyle = "#1d2f8a"; x.fillRect(0, 0, 152, (7 * 200) / 13);
  x.fillStyle = "#fff"; for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) { x.beginPath(); x.arc(13 + c * 25 + (r % 2 ? 12 : 0), 9 + r * 11.5, 3.2, 0, Math.PI * 2); x.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(w, h, 24, 8), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, toneMapped: false }));
  m.userData.base = geo.attributes.position.array.slice();
  return m;
}
function waveFlag(m, t) {
  const p = m.geometry.attributes.position, b = m.userData.base;
  for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; p.array[i * 3 + 2] = Math.sin(x * 0.12 + t * 4) * (x - b[0]) * 0.06 + Math.sin(y * 0.2 + t * 3) * 0.6; }
  p.needsUpdate = true;
}
let _dot = null; // a soft round dot so the galaxy's stars aren't squares
function dotTex() {
  if (_dot) { const t = _dot.clone(); t.needsUpdate = true; return t; }
  const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,.7)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  _dot = new THREE.CanvasTexture(c); const t = _dot.clone(); t.needsUpdate = true; return t;
}
const star = (g, p, col, n = 6) => g.fx.burst({ pos: p, n, cell: "star8", color: WHITE, color2: col, radius: 1, speed: [2, 8], size: [1.6, 0.3], life: [0.3, 0.6], bright: 2.2 });
function galaxyBurst(g, p, r = 6) {
  g.fx.burst({ pos: p, n: 18, cell: "star", color: WHITE, color2: VOID2, radius: r * 0.4, speed: [4, 14], size: [1.4, 0.2], life: [0.4, 0.9], bright: 2.2 });
  g.fx.burst({ pos: p, n: 10, cell: "smoke", alpha: true, color: 0x3a1a8a, radius: r * 0.3, speed: [2, 6], size: [3, 6], life: [0.5, 1], a0: 0.6 });
  g.fx.burst({ pos: p, n: 6, cell: "spark", color: PINK, color2: VOID, speed: [6, 14], size: [1.6, 0.3], life: [0.3, 0.6], bright: 2 });
}

// =============================================================== LIBERTY (Deadeye)
Object.assign(MOVES, {
  l_volley(f) { // five red, white and blue shots
    const g = f.game, tgt = f.aimAtTarget(140);
    const ev = []; for (let k = 0; k < 5; k++) ev.push([0.1 + k * 0.09, (ff) => { const from = shootFrom(ff); g.sfx3(k % 2 ? "zap" : "sonic", from); shot(ff, from, aimAt(ff, from, tgt, 0.025), { dmg: 2.5, color: USA[k % 3], range: 150 }); }]);
    f.act({ name: "l_volley", dur: 0.7, anim: () => ATK.point(), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; if (tgt && !tgt.ko) f.faceTo(tgt.pos, 0.4); }, ev });
  },
  l_eagle(f) { // a bald eagle dives out of the sky onto your target
    const g = f.game, tgt = f.aimAtTarget(160);
    f.act({ name: "l_eagle", dur: 0.45, anim: () => ATK.point(), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.15, (ff) => eagleDive(ff, tgt, 16)]] });
  },
  l_trick(f) { // one shot that ricochets between up to five enemies
    const g = f.game, tgt = f.aimAtTarget(120);
    f.act({ name: "l_trick", dur: 0.55, anim: () => ATK.point(), tick: () => { f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.15, (ff) => {
      const from = shootFrom(ff), first = shot(ff, from, aimAt(ff, from, tgt), { dmg: 7, color: WHITE, range: 140, thick: 0.12 });
      if (!first) return;
      const hit = new Set([first]); let cur = first;
      for (let b = 1; b < 5; b++) {
        const nxt = ff.enemies().filter((e) => !hit.has(e) && e.pos.distanceTo(cur.pos) < 45).sort((p, q) => p.pos.distanceTo(cur.pos) - q.pos.distanceTo(cur.pos))[0];
        if (!nxt) break; hit.add(nxt); const a = cur.chestV(V()), c = nxt.chestV(V()), n = nxt;
        setTimeout(() => { if (n.ko) return; g.fx.bolt(a, c, { color: USA[b % 3], width: 0.12, dur: 0.25, segs: 1 }); g.sfx3("zap", c); ff.applyHit(n, { dmg: 7 + b * 2, stun: 0.6, shot: true, kb: away(a, c).multiplyScalar(10).setY(6), color: USA[b % 3] }); }, b * 90);
        cur = nxt;
      }
    }]] });
  },
  l_rocket(f) { // a bundle of firework rockets that arc in and blow up
    const g = f.game, tgt = f.aimAtTarget(110);
    const to = tgt ? tgt.pos.clone() : f.front(50, 0);
    f.act({ name: "l_rocket", dur: 0.6, anim: (u) => ATK.roar(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; }, ev: [[0.2, (ff) => {
      for (let k = 0; k < 7; k++) rocket(ff, ff.chestV(V()).setY(ff.pos.y + 5), to.clone().add(V(rand(-7, 7), 0, rand(-7, 7))), k * 0.07, 7);
    }]] });
  },
});
function eagleDive(f, tgt, dmg) {
  const g = f.game, end = tgt && !tgt.ko ? tgt.chestV(V()) : f.front(50, 0).setY(f.pos.y + 2);
  const start = end.clone().add(V(rand(-30, 30), 70, rand(-30, 30))), m = eagleMesh(); m.scale.setScalar(1.3);
  g.sfx3("sonic", start);
  let done = false;
  temp(g, m, 1.0, (u, t) => {
    const k = Math.min(1, u * 1.15), p = start.clone().lerp(tgt && !tgt.ko ? tgt.chestV(V()) : end, k * k);
    m.position.copy(p); m.lookAt(p.clone().add(V().subVectors(end, start).normalize()));
    const fl = Math.sin(t * 30) * 0.6; m.userData.wings[0].rotation.z = fl; m.userData.wings[1].rotation.z = -fl;
    if (Math.random() < 0.6) g.fx.burst({ pos: p, n: 2, cell: "flame", color: WHITE, color2: GOLD, speed: [0, 2], size: [2.4, 0.3], life: [0.2, 0.4], bright: 1.8 });
    if (!done && k >= 1) {
      done = true; g.sfx3("boom", p); g.fx.flip("explosion2", p, { size: 12, tint: GOLD }); fireworkFx(g, p, 1.4); g.fx.shake = Math.max(g.fx.shake, 0.7);
      for (const e of f.enemies()) if (e.chestV(_a).distanceTo(p) < 7) f.applyHit(e, { dmg, heavy: true, stun: 1.1, kb: away(p, e.pos).multiplyScalar(20).setY(38), color: GOLD });
      m.visible = false;
    }
  });
}
function rocket(f, from, to, delay, dmg) {
  const g = f.game, col = USA[(Math.random() * 3) | 0];
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6), glowMat(col)); m.visible = false;
  const mid = from.clone().lerp(to, 0.5).setY(Math.max(from.y, to.y) + 25 + rand(0, 10)); let boom = false;
  temp(g, m, 1.1 + delay, (u, t) => {
    const k = clamp((t - delay) / 1.05, 0, 1); if (k <= 0) return; m.visible = true;
    const a = from.clone().lerp(mid, k), b = mid.clone().lerp(to, k), p = a.lerp(b, k);
    m.lookAt(p.clone().sub(m.position)); m.rotateX(Math.PI / 2); m.position.copy(p);
    g.fx.burst({ pos: p, n: 1, cell: "spark", color: WHITE, color2: col, speed: [0, 2], size: [1.4, 0.2], life: [0.2, 0.4], bright: 2 });
    if (!boom && (k >= 1 || p.y < ground(g, p) + 0.5)) {
      boom = true; m.visible = false; g.sfx3("boom", p); fireworkFx(g, p, 1.2);
      for (const e of f.enemies()) if (e.chestV(_a).distanceTo(p) < 6.5) f.applyHit(e, { dmg, heavy: true, stun: 0.8, kb: away(p, e.pos).multiplyScalar(16).setY(24), color: col, quiet: true });
    }
  });
}

ULT.deadeyeAsc3 = (f) => { // Grand Finale: a giant flag, a flight of eagles, then fireworks over everyone
  const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 170).slice(0, 8);
  if (f.isPlayer) g.ui.toast("GRAND FINALE", f.S.color, 2);
  f.invuln = 4; f.superArmor = 4; g.mood = -0.35;
  const fl = flagMesh(60, 32), base = f.pos.clone().addScaledVector(f.fwd(V()), -20).setY(f.pos.y + 34); fl.position.copy(base); fl.lookAt(f.pos.clone().setY(base.y));
  temp(g, fl, 5.2, (u, t) => { fl.scale.setScalar(Math.min(1, t * 2)); fl.material.opacity = u > 0.85 ? (1 - u) / 0.15 : 1; waveFlag(fl, t); });
  g.sfx3("roar", f.pos); g.fx.flash = 0.4; g.fx.flashColor = "#ffffff";
  f.act({ name: "finale", dur: 3.6, anim: (u, a) => (a.t < 1 ? ATK.roar(a.t) : POSE.victory ? POSE.victory(a.t) : ATK.point()), tick: () => f.vel.multiplyScalar(0.3), ev: [
    [0.6, (ff) => foes.forEach((e, i) => setTimeout(() => { if (!ff.ko && !e.ko) eagleDive(ff, e, 14); }, i * 110))],
    [1.9, (ff) => {
      for (let k = 0; k < 4; k++) setTimeout(() => {
        if (ff.ko) return;
        for (const e of foes) { if (e.ko) continue; const p = e.chestV(V()).add(V(rand(-3, 3), rand(2, 6), rand(-3, 3))); fireworkFx(g, p, 1.5); g.sfx3(k % 2 ? "boom" : "zap", p); ff.applyHit(e, { dmg: 4, stun: 0.6, kb: V(0, 6, 0), quiet: true, unblockable: true, color: USA[k % 3] }); }
        for (let s = 0; s < 6; s++) fireworkFx(g, ff.pos.clone().add(V(rand(-60, 60), rand(30, 60), rand(-60, 60))), 2.2);
      }, k * 260);
    }],
    [3.1, (ff) => {
      g.fx.flash = 0.6; g.fx.flashColor = "#ffffff"; g.fx.shake = 1.3; g.sfx3("boom", ff.pos);
      for (const e of foes) if (!e.ko) { const p = e.chestV(V()); g.fx.flip("explosion2", p, { size: 14, tint: RED }); fireworkFx(g, p, 2); ff.applyHit(e, { dmg: 12, heavy: true, unblockable: true, stun: 1.4, kb: away(ff.pos, e.pos).multiplyScalar(40).setY(42), color: BLUE }); }
    }],
  ], onEnd: () => { g.mood = 0; } });
};

// =============================================================== TACHYON (Speedster)
Object.assign(MOVES, {
  t_blitz(f) { // zip through up to six enemies in one flash
    const g = f.game, foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 80).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos)).slice(0, 6);
    if (!foes.length) return T.dashline(f, { dist: 70, dmg: 12, color: CYAN });
    const home = f.pos.clone(); f.invuln = Math.max(f.invuln, 0.2 + foes.length * 0.09);
    const ev = foes.map((e, i) => [0.05 + i * 0.08, (ff) => {
      if (e.ko) return; const from = ff.chestV(V()), ang = rand(0, Math.PI * 2);
      ff.pos.set(e.pos.x + Math.sin(ang) * 2.4, e.pos.y, e.pos.z + Math.cos(ang) * 2.4); ff.faceTo(e.pos);
      g.fx.bolt(from, ff.chestV(V()), { color: CYAN, width: 0.14, dur: 0.4, segs: 6, jag: 0.6 }); g.fx.ghost(ff.av, CYAN, 0.3, 0.3); g.sfx3("zap", ff.pos);
      ff.applyHit(e, { dmg: 8, stun: 0.9, heavy: i === foes.length - 1, kb: away(ff.pos, e.pos).multiplyScalar(14).setY(14), color: VOLT });
    }]);
    f.act({ name: "t_blitz", dur: 0.2 + foes.length * 0.08, noGrav: true, anim: (u, a) => ((a.t * 12) | 0) % 2 ? ATK.kick((a.t * 12) % 1) : ATK.hook((a.t * 12) % 1, 1), tick: () => f.vel.set(0, 0, 0), ev, onEnd: () => { if (!f.remote && f.pos.distanceTo(home) > 120) f.pos.copy(home); } });
  },
  t_slow(f) { // Time Dilation: everyone nearby slows to a crawl for 4 seconds
    const g = f.game, c = f.chestV(V());
    g.sfx3("teleport", c); g.fx.flash = 0.25; g.fx.flashColor = "#bff6ff";
    for (let k = 0; k < 4; k++) setTimeout(() => g.fx.ring(c, { color: k % 2 ? CYAN : VOLT, r1: 30 + k * 20, dur: 0.6 }), k * 90);
    f.act({ name: "t_slow", dur: 0.4, anim: (u) => ATK.clap ? ATK.clap(u) : ATK.charge(u), tick: () => f.vel.multiplyScalar(0.5), ev: [[0.15, (ff) => {
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 90) ff.applyHit(e, { dmg: 3, stun: 0.2, slow: 4, quiet: true, unblockable: true, kb: V(0, 1, 0), sound: "zap", color: CYAN });
    }]] });
  },
  t_echo(f) { T.clones(f, { n: 5, dmg: 7, color: CYAN }); }, // Echo Army: afterimages that rush in
  t_storm(f) { // Thunder Lap: run a lightning circle around the target, then the circle strikes
    const g = f.game, tgt = f.aimAtTarget(70); const c = (tgt ? tgt.pos : f.front(10, 0)).clone();
    const r = 9, a0 = Math.atan2(f.pos.x - c.x, f.pos.z - c.z); let last = f.chestV(V());
    f.invuln = Math.max(f.invuln, 0.8);
    f.act({ name: "t_storm", dur: 0.95, noGrav: true, anim: (u, a) => (a.t < 0.6 ? POSE.dash({ x: 0, z: 1 }) : ATK.slamDown ? ATK.slamDown(Math.min(1, (a.t - 0.6) * 3)) : ATK.charge(1)), tick: (dt, a) => {
      if (a.t < 0.6) {
        const ang = a0 + (a.t / 0.6) * Math.PI * 2; f.vel.set(0, 0, 0);
        f.pos.set(c.x + Math.sin(ang) * r, Math.max(ground(g, f.pos), c.y), c.z + Math.cos(ang) * r); f.faceTo(c);
        const q = f.chestV(V()); if (q.distanceTo(last) > 2.5) { g.fx.bolt(last, q, { color: CYAN, width: 0.14, dur: 0.7, segs: 3 }); last = q; }
        if (Math.random() < 0.5) g.fx.ghost(f.av, CYAN, 0.2, 0.25);
      } else f.vel.set(0, 0, 0);
    }, ev: [[0.62, (ff) => {
      g.sfx3("boom", c); g.fx.shake = Math.max(g.fx.shake, 0.9); g.fx.flash = 0.3; g.fx.flashColor = "#fffbd0";
      for (let k = 0; k < 8; k++) { const ang = (k / 8) * Math.PI * 2, p = c.clone().add(V(Math.sin(ang) * r, 0, Math.cos(ang) * r)); p.y = ground(g, p); g.fx.bolt(p.clone().setY(p.y + 45), p, { color: VOLT, width: 0.45, dur: 0.3, segs: 7 }); }
      g.fx.ring(c.clone().setY(c.y + 0.5), { color: VOLT, r1: r + 3, dur: 0.5, normal: UP });
      for (const e of ff.enemies()) if (e.pos.distanceTo(c) < r + 2) ff.applyHit(e, { dmg: 17, heavy: true, stun: 1.2, kb: V(0, 40, 0), sound: "zap", color: VOLT });
    }]] });
  },
});
ULT.speedsterAsc3 = (f) => { // Event Horizon Sprint: time nearly stops; you hit everyone, then afterimages finish the job
  timeStopUlt(f, { range: 450, T: 4.4, N: 56, title: "EVENT HORIZON SPRINT", color: CYAN, ghost: VOLT, column: true });
  if (!f.ultUsed) return;
  setTimeout(() => { if (!f.ko) T.clones(f, { n: 8, dmg: 6, color: CYAN }, { noAct: true }); }, 4500);
};

// =============================================================== UNDISPUTED (Brawler)
Object.assign(MOVES, {
  u_combo(f) { // Hand Speed: 1-2-3-4 and a liver shot
    const g = f.game, tgt = f.aimAtTarget(9);
    const hits = [[0.08, 4, "jab", 1], [0.2, 4, "hook", -1], [0.32, 5, "jab", 1], [0.44, 5, "hook", 1]];
    const ev = hits.map(([t, d, kind, side]) => [t, (ff) => { const c = ff.front(2.7, 2.9); g.sfx3("hit", c); g.fx.burst({ pos: c, n: 3, cell: "spark4", color: WHITE, color2: GOLD, speed: [4, 10], size: [1.3, 0.2], life: [0.08, 0.15], bright: 2 }); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 3.8) ff.applyHit(e, { dmg: d, stun: 0.5, magnet: true, kb: ff.fwd(V()).multiplyScalar(3).setY(1), color: GOLD }); }]);
    ev.push([0.62, (ff) => { const c = ff.front(2.6, 2.2); g.sfx3("heavy", c); g.fx.flip("explosion2", c, { size: 7, tint: GOLD }); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 4.2) ff.applyHit(e, { dmg: 11, heavy: true, stun: 1.3, kb: ff.fwd(V()).multiplyScalar(36).setY(16), color: GOLD }); }]);
    f.act({ name: "u_combo", dur: 0.85, anim: (u, a) => { const k = (a.t * 8.3) % 1, i = (a.t * 8.3) | 0; return a.t > 0.55 ? ATK.uppercut(Math.min(1, (a.t - 0.55) * 4), 1) : i % 2 ? ATK.hook(k, -1) : ATK.jab(k, 1); }, tick: () => {
      if (tgt && !tgt.ko && tgt.pos.distanceTo(f.pos) < 9) { f.faceTo(tgt.pos, 0.5); const d = tgt.pos.distanceTo(f.pos); if (d > 3.2) { f.vel.x = f.fwd(_a).x * 20; f.vel.z = _a.z * 20; } else { f.vel.x *= 0.3; f.vel.z *= 0.3; } } else { f.vel.x *= 0.5; f.vel.z *= 0.5; }
    }, ev });
  },
  u_slip(f) { // Slip & Rip: weave out of the way, then come back with an uppercut
    const g = f.game, tgt = f.aimAtTarget(14), side = Math.random() < 0.5 ? 1 : -1;
    f.invuln = Math.max(f.invuln, 0.4); g.sfx3("whoosh", f.pos);
    f.act({ name: "u_slip", dur: 0.75, anim: (u, a) => (a.t < 0.25 ? POSE.dash({ x: side, z: 0 }) : ATK.uppercut(Math.min(1, (a.t - 0.25) * 3), 1)), tick: (dt, a) => {
      if (a.t < 0.18) { const r = f.right(V()).multiplyScalar(side * 34); f.vel.x = r.x; f.vel.z = r.z; if (Math.random() < 0.6) g.fx.ghost(f.av, GOLD, 0.15, 0.25); }
      else if (a.t < 0.32) { if (tgt && !tgt.ko) { f.faceTo(tgt.pos, 1); const d = tgt.pos.distanceTo(f.pos); f.vel.copy(f.fwd(V()).multiplyScalar(d > 3 ? 46 : 0)).setY(0); } }
      else { f.vel.x *= 0.3; f.vel.z *= 0.3; }
    }, ev: [[0.36, (ff) => { const c = ff.front(2.6, 2.6); g.sfx3("heavy", c); g.fx.flip("explosion2", c, { size: 8, tint: GOLD }); g.fx.ring(c, { color: GOLD, r1: 6, dur: 0.3, normal: UP }); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 4.4) ff.applyHit(e, { dmg: 15, heavy: true, stun: 1.2, kb: ff.fwd(V()).multiplyScalar(6).setY(46), color: GOLD }); }]] });
  },
  u_cross(f) { T.counter(f, { dmg: 30, color: 0xff3b4e }); }, // Counter Cross: wait for it, then the right hand
  u_bell(f) { // Ding Ding: ring the bell; everyone close gets dragged into the ring with you
    const g = f.game, c = f.pos.clone(); g.sfx3("block", c); g.sfx3("boom", c); g.fx.shake = Math.max(g.fx.shake, 0.6);
    for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(c.clone().setY(c.y + 1 + k), { color: k % 2 ? 0xff3b4e : GOLD, r1: 16 + k * 3, dur: 0.6, normal: UP }), k * 120);
    ringMesh(g, c, 15, 3.2);
    f.act({ name: "u_bell", dur: 0.55, anim: (u) => ATK.roar(u), tick: () => f.vel.multiplyScalar(0.3), ev: [[0.15, (ff) => {
      for (const e of ff.enemies()) if (e.pos.distanceTo(c) < 22) ff.applyHit(e, { dmg: 8, stun: 0.9, snare: 1.2, magnet: true, unblockable: true, kb: away(e.pos, c).multiplyScalar(18).setY(8), color: GOLD });
    }]] });
  },
});
// a boxing ring (posts + ropes) that drops in for a few seconds
function ringMesh(g, c, half, life) {
  const grp = new THREE.Group(), post = new THREE.MeshStandardMaterial({ color: 0xd0d4e0, metalness: 0.6, roughness: 0.3 });
  const ropeCols = [0xff3b4e, 0xffffff, 0x3b6bff];
  const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  for (const [x, z] of corners) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 6, 8), post); p.position.set(x * half, 3, z * half); grp.add(p); }
  for (let i = 0; i < 4; i++) {
    const [x1, z1] = corners[i], [x2, z2] = corners[(i + 1) % 4];
    for (let r = 0; r < 3; r++) { const len = Math.hypot((x2 - x1) * half, (z2 - z1) * half), rope = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, len), glowMat(ropeCols[r])); rope.position.set(((x1 + x2) / 2) * half, 2 + r * 1.4, ((z1 + z2) / 2) * half); rope.lookAt(rope.position.clone().add(V(x2 - x1, 0, z2 - z1))); grp.add(rope); }
  }
  grp.position.copy(c).setY(ground(g, c) + 30);
  return temp(g, grp, life, (u, t) => { grp.position.y = ground(g, c) + Math.max(0, 30 - t * 120); if (u > 0.85) grp.scale.setScalar(Math.max(0.01, (1 - u) / 0.15)); });
}
ULT.brawlerAsc3 = (f) => { // Title Defense: the ring drops, Final Bell, then the belt goes up for a stadium-sized shockwave
  const g = f.game; ringMesh(g, f.pos.clone(), 22, 6.5);
  ULT.brawlerAsc2(f);
  if (!f.ultUsed) return;
  const c0 = f.pos.clone();
  setTimeout(() => {
    if (f.ko) return; const c = f.pos.clone(); if (f.isPlayer) g.ui.toast("AND STILL... UNDISPUTED!", f.S.color, 2.2);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.5, 8, 24), new THREE.MeshStandardMaterial({ color: GOLD, emissive: 0xa07000, metalness: 0.9, roughness: 0.2 }));
    belt.position.copy(f.chestV(V())).setY(f.pos.y + 9); temp(g, belt, 1.8, (u, t) => { belt.rotation.y = t * 4; belt.position.y = f.pos.y + 8 + Math.sin(t * 3); });
    g.fx.flash = 0.6; g.fx.flashColor = "#fff2b0"; g.fx.shake = 1.5; g.sfx3("boom", c);
    for (let k = 0; k < 5; k++) setTimeout(() => g.fx.ring(c.clone().setY(c.y + 0.5), { color: k % 2 ? 0xff3b4e : GOLD, r1: 30 + k * 18, dur: 0.7, normal: UP }), k * 80);
    for (const e of f.enemies()) if (e.pos.distanceTo(c) < 90) f.applyHit(e, { dmg: 14, heavy: true, unblockable: true, stun: 1.4, kb: away(c, e.pos).multiplyScalar(50).setY(40), color: GOLD });
    if (!f.remote) g.fx.crater(c.setY(ground(g, c0)), 16, { color: GOLD });
  }, 5200);
};

// =============================================================== VOID EMPEROR (Shadow)
Object.assign(MOVES, {
  v_eclipse(f) { // a black moon blots out the sun around you
    const g = f.game, c = f.chestV(V()).setY(f.pos.y + 16);
    const moon = new THREE.Group(); const ball = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({ color: 0x05030c })); moon.add(ball);
    const corona = new THREE.Mesh(new THREE.RingGeometry(6.1, 9, 48), glowMat(VOID, 0.75)); corona.material.side = THREE.DoubleSide; moon.add(corona);
    moon.position.copy(c); temp(g, moon, 2.2, (u, t) => { corona.lookAt(g.camera.position); corona.material.opacity = 0.75 * (u > 0.8 ? (1 - u) / 0.2 : 1); moon.scale.setScalar(Math.min(1, t * 3)); });
    g.mood = -0.7; setTimeout(() => { if (g.mood === -0.7) g.mood = 0; }, 2200);
    g.sfx3("vortex", c);
    f.act({ name: "v_eclipse", dur: 0.7, anim: (u) => ATK.roar(u), tick: () => f.vel.multiplyScalar(0.4), ev: [[0.3, (ff) => {
      galaxyBurst(g, ff.chestV(V()), 12); g.fx.ring(ff.chestV(V()), { color: VOID, r1: 24, dur: 0.6, normal: UP });
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 24) ff.applyHit(e, { dmg: 14, stun: 0.9, blind: 2.5, kb: away(ff.pos, e.pos).multiplyScalar(14).setY(14), color: VOID });
    }]] });
  },
  v_army(f) { T.clones(f, { n: 6, dmg: 7, color: 0xb48cff }); }, // Shadow Legion
  v_comet(f) { // Starfall Step: through a portal behind them, strike, then a meteor follows
    const g = f.game, tgt = f.aimAtTarget(70);
    if (!tgt) return T.dashline(f, { dist: 60, dmg: 14, color: VOID });
    const from = f.chestV(V()); galaxyBurst(g, from, 5); g.sfx3("teleport", from);
    f.act({ name: "v_comet", dur: 0.7, noGrav: true, anim: (u, a) => (a.t < 0.15 ? ATK.charge(a.t / 0.15) : ATK.heavy ? ATK.heavy(Math.min(1, (a.t - 0.15) * 3)) : ATK.hook(Math.min(1, (a.t - 0.15) * 3), 1)), tick: () => f.vel.set(0, 0, 0), ev: [
      [0.12, (ff) => { if (tgt.ko) return; const b = tgt.fwd(V()).multiplyScalar(-2.6); ff.pos.set(tgt.pos.x + b.x, tgt.pos.y, tgt.pos.z + b.z); ff.faceTo(tgt.pos); galaxyBurst(g, ff.chestV(V()), 5); }],
      [0.22, (ff) => { const c = ff.front(2.6, 2.9); g.sfx3("heavy", c); g.fx.flip("constel", c, { size: 7, tint: VOID2 }); for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(c) < 4.4) ff.applyHit(e, { dmg: 15, heavy: true, stun: 1.2, blind: 1.5, kb: ff.fwd(V()).multiplyScalar(14).setY(18), color: VOID }); }],
      [0.25, (ff) => meteor(ff, tgt, 9)],
    ] });
  },
  v_nebula(f) { // Nebula Grasp: a swirling galaxy pulls everyone in and crushes them
    T.vortex(f, { r: 22, dur: 1.5, dmg: 16, color: VOID });
    const g = f.game, c = f.chestV(V()); for (let k = 0; k < 6; k++) setTimeout(() => galaxyBurst(g, c.clone().add(V(rand(-8, 8), rand(-2, 4), rand(-8, 8))), 6), k * 200);
  },
});
function meteor(f, tgt, dmg) {
  const g = f.game; let p0 = (tgt && !tgt.ko ? tgt.pos : f.front(20, 0)).clone();
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), glowMat(VOID2)); const start = p0.clone().add(V(14, 60, 6)); let hit = false;
  temp(g, m, 0.75, (u) => {
    if (tgt && !tgt.ko) p0 = tgt.pos.clone();
    const p = start.clone().lerp(p0, Math.min(1, u * 1.2)); m.position.copy(p); m.rotation.x += 0.3;
    g.fx.burst({ pos: p, n: 2, cell: "star", color: WHITE, color2: PINK, speed: [0, 3], size: [2.4, 0.3], life: [0.3, 0.5], bright: 2 });
    if (!hit && u * 1.2 >= 1) {
      hit = true; m.visible = false; g.sfx3("boom", p); g.fx.flip("explosion2", p, { size: 12, tint: VOID }); galaxyBurst(g, p, 8); g.fx.shake = Math.max(g.fx.shake, 0.6);
      for (const e of f.enemies()) if (e.pos.distanceTo(p) < 7) f.applyHit(e, { dmg, heavy: true, stun: 1, kb: away(p, e.pos).multiplyScalar(16).setY(30), color: VOID2 });
      if (!f.remote) g.fx.crater(p.clone().setY(ground(g, p)), 6, { color: VOID });
    }
  });
}
ULT.shadowAsc3 = (f) => { // Big Crunch: Abyssal Night, stars rain down, then the galaxy collapses on everyone
  const g = f.game;
  ULT.shadowAsc2(f);
  if (f.ultUsed === false) return;
  if (f.isPlayer) g.ui.toast("BIG CRUNCH", f.S.color, 2.4);
  g.mood = -1;
  const near = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 160), mid = near.length ? near.reduce((a, e) => a.add(e.pos), V()).multiplyScalar(1 / near.length) : f.front(40, 0);
  const ahead = V().subVectors(mid, f.pos).setY(0); if (ahead.lengthSq() < 1) ahead.copy(f.fwd(V())); ahead.normalize();
  const sky = mid.clone().addScaledVector(ahead, 110).setY(Math.max(f.pos.y, mid.y) + 50); // far up past your enemies, where the camera can see it
  // the galaxy: a spinning disc of stars high above
  const pts = new THREE.BufferGeometry(), N = 1400, arr = new Float32Array(N * 3), col = new Float32Array(N * 3), cA = new THREE.Color(VOID2), cB = new THREE.Color(PINK), cC = new THREE.Color(0x6ad0ff);
  for (let i = 0; i < N; i++) { const arm = i % 3, r = Math.pow(Math.random(), 0.6) * 60, a = arm * 2.09 + r * 0.09 + rand(-0.3, 0.3); arr[i * 3] = Math.cos(a) * r; arr[i * 3 + 1] = rand(-1.5, 1.5) * (1 - r / 60); arr[i * 3 + 2] = Math.sin(a) * r; const c = [cA, cB, cC][arm].clone().lerp(new THREE.Color(WHITE), Math.random() * 0.5); col.set([c.r, c.g, c.b], i * 3); }
  pts.setAttribute("position", new THREE.BufferAttribute(arr, 3)); pts.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const gal = new THREE.Points(pts, new THREE.PointsMaterial({ size: 3.2, map: dotTex(), alphaTest: 0.05, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  gal.position.copy(sky);
  gal.rotation.x = -0.5; gal.scale.setScalar(0.01);
  temp(g, gal, 6.5, (u, t) => { gal.rotation.y = t * 0.8; const s = u < 0.75 ? Math.min(1, t * 1.5) : Math.max(0.02, 1 - (u - 0.75) / 0.25); gal.scale.setScalar(s); });
  // stars rain down
  for (let k = 0; k < 14; k++) setTimeout(() => { if (f.ko) return; const foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 160); const e = foes[k % Math.max(1, foes.length)]; if (e) meteor(f, e, 5); }, 900 + k * 220);
  // the collapse
  setTimeout(() => {
    if (f.ko) { g.mood = 0; return; }
    g.fx.flash = 0.8; g.fx.flashColor = "#e6d8ff"; g.fx.shake = 1.8; g.fx.distort = 1.4; g.sfx3("vortex", sky); g.sfx3("boom", f.pos);
    for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 160) {
      const p = e.chestV(V()); galaxyBurst(g, p, 10); g.fx.flip("explosion2", p, { size: 16, tint: VOID });
      f.applyHit(e, { dmg: 22, heavy: true, unblockable: true, stun: 1.6, blind: 3, kb: V().subVectors(sky, e.pos).normalize().multiplyScalar(30).setY(50), color: VOID });
    }
    setTimeout(() => { g.mood = 0; }, 900);
  }, 4800);
};

// =============================================================== passives (hooked from combat.js)
// before a hit lands on an Ascension III fighter: return true to cancel it
A3.defend = (t, src, s) => {
  if (s.unblockable || s.grab || s.retaliate || t.ko || t.frozen > 0 || t.stun > 0.3) return false;
  const g = t.game;
  if (t.style === "speedster" && (t._dodgeCd || 0) < g.time && Math.random() < 0.25) { // afterimage dodge
    t._dodgeCd = g.time + 0.6; g.fx.ghost(t.av, CYAN, 0.6, 0.4); const r = t.right(V()).multiplyScalar(Math.random() < 0.5 ? 5 : -5); t.pos.x += r.x; t.pos.z += r.z;
    g.fx.burst({ pos: t.chestV(V()), n: 6, cell: "spark", color: WHITE, color2: CYAN, speed: [6, 12], size: [1.4, 0.2], life: [0.1, 0.2], bright: 2 }); g.sfx3("whoosh", t.pos);
    return true;
  }
  if (t.style === "brawler" && !t.action && (t._slipCd || 0) < g.time && Math.random() < 0.3) { // slip and counter-punch
    t._slipCd = g.time + 0.9; g.fx.ghost(t.av, GOLD, 0.4, 0.3); g.sfx3("counter", t.pos);
    t.faceTo(src.pos);
    if (src.pos.distanceTo(t.pos) < 7 && !src.ko) t.applyHit(src, { dmg: 9, heavy: true, stun: 0.9, retaliate: true, kb: away(t.pos, src.pos).multiplyScalar(26).setY(12), color: GOLD });
    return true;
  }
  return false;
};
// after an Ascension III fighter lands a hit
A3.onHit = (f, t, s, dmg) => {
  const g = f.game;
  if (f.style === "deadeye" && s.shot && !s._fw) { // shots burst into fireworks that splash anyone nearby
    const p = t.chestV(V()); fireworkFx(g, p, 1);
    for (const e of f.enemies()) if (e !== t && e.chestV(_a).distanceTo(p) < 7) f.applyHit(e, { dmg: 4, stun: 0.4, quiet: true, _fw: true, kb: away(p, e.pos).multiplyScalar(8).setY(8), color: USA[(Math.random() * 3) | 0] });
  }
  if (f.style === "shadow" && !f.remote) f.hp = Math.min(f.maxHp, f.hp + dmg * 0.15); // the void feeds you
};
// darkness on your screen when you're blinded
A3.tick = (g, dt) => {
  const P = g.player; let el = document.getElementById("a3blind");
  const v = P && P.blindT > 0 && g.state === "play" ? Math.min(1, P.blindT / 2.2) : 0; // a normal hit darkens the edges; Eclipse blacks it out
  if (!el) { if (!v) return; el = document.createElement("div"); el.id = "a3blind"; el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:20;background:radial-gradient(circle at 50% 52%,rgba(10,4,30,0) 8%,rgba(10,4,30,.92) 38%,#05020e 70%);opacity:0;transition:opacity .15s"; document.body.appendChild(el); }
  el.style.opacity = (v * 0.95).toFixed(2);
};

export const ASC3_RANGE = { l_volley: [6, 120], l_eagle: [10, 140], l_trick: [6, 110], l_rocket: [15, 100], t_blitz: [4, 70], t_slow: [0, 60], t_echo: [6, 40], t_storm: [4, 60], u_combo: [0, 7], u_slip: [0, 10], u_cross: [0, 5], u_bell: [0, 16], v_eclipse: [0, 20], v_army: [6, 40], v_comet: [6, 60], v_nebula: [0, 18] };

export { eagleMesh, fireworkFx, temp, kill, glowMat, away };
