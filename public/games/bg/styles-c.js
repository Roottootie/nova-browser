// Neon Battlegrounds — new styles, batch C: Phantom Thief, Beastmaster, Soundwave, Glacier Knight. All original.
import * as THREE from "three";
import { ATK } from "./avatar.js";
import { MOVES, ULT, STYLE_HOOKS, rand } from "./combat.js";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); // (combat.js's V() takes no numbers)
import { T } from "./tiers.js";
import { temp } from "./asc3.js";

const WHITE = 0xffffff;
const ground = (g, p) => g.world.height(p.x, p.z);
const away = (from, to) => { const o = V().subVectors(to, from).setY(0); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); return o.normalize(); };
const glow = (c, o = 0.6, side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
function lineHit(f, from, dir, len, w, spec, hit = new Set()) {
  for (const e of f.enemies()) { if (hit.has(e)) continue; const c = e.chestV(V()), al = V().subVectors(c, from).dot(dir); if (al > 0 && al < len && c.distanceTo(from.clone().addScaledVector(dir, al)) < w) { hit.add(e); f.applyHit(e, typeof spec === "function" ? spec(e) : spec); } }
  return hit;
}

// ======================================================================= PHANTOM THIEF
const TH = 0x4ff0c8, TH2 = 0x18b890, GOLD = 0xffd23b;
const coins = (g, p, n = 10) => g.fx.burst({ pos: p, n, cell: "circle", color: GOLD, color2: 0xfff0a0, speed: [4, 10], size: [0.9, 0.3], life: [0.4, 0.7], gravity: 8, up: 1, bright: 1.8 });
STYLE_HOOKS.thief = { // Sticky Fingers: every hit steals a bit of their Awakening bar
  hit(f, t, s) { if (s._th || t.awakened) return; const take = Math.min(t.awaken || 0, 3); if (!t.remote) t.awaken = Math.max(0, (t.awaken || 0) - take); if (!f.awakened) f.awaken = Math.min(100, (f.awaken || 0) + 3); },
};
const STEAL_SKIP = /^(v_|u_|ch_echo|th_)/; // moves that only make sense for their owner
Object.assign(MOVES, {
  th_steal(f) { // Steal: swipe a move from them (press again within 10s to use it)
    const g = f.game;
    if (f.stolen && g.time < f.stolen.until) { const s = f.stolen; f.stolen = null; if (f.isPlayer) g.ui.toast("Using stolen " + s.name + "!", "#4ff0c8", 1.4); coins(g, f.chestV(V()), 8); try { MOVES[s.id](f); } catch (e) { /* that move didn't work for us */ } return; }
    const t = f.aimAtTarget(14) || f.nearestEnemy(14);
    if (t && t.pos.distanceTo(f.pos) > 4) { const d = away(f.pos, t.pos); f.vel.x = d.x * 60; f.vel.z = d.z * 60; }
    f.act({ name: "th_steal", dur: 0.4, anim: (u) => ATK.grab(u), tick: (dt, a) => { if (a.t > 0.18) { f.vel.x *= 0.5; f.vel.z *= 0.5; } }, ev: [[0.16, (ff) => {
      if (!t || t.ko || t.pos.distanceTo(ff.pos) > 5.5) return; g.sfx3("grab", ff.pos); coins(g, t.chestV(V()));
      ff.applyHit(t, { dmg: 7, stun: 0.7, _th: true, kb: ff.fwd(V()).multiplyScalar(8).setY(5), color: TH });
      const pool = (t.moveSet ? t.moveSet() : []).filter((m) => m && MOVES[m.id] && !STEAL_SKIP.test(m.id));
      const m = pool[(Math.random() * pool.length) | 0];
      if (m) { ff.stolen = { id: m.id, name: m.name, until: g.time + 10 }; if (ff.isPlayer) g.ui.toast(`Stole ${m.name}! Press again to use it`, "#4ff0c8", 2.2); }
    }]] });
  },
  th_smoke(f) { // Smoke Bomb: blind everyone close and slip away unseen
    const g = f.game, c = f.chestV(V());
    g.fx.burst({ pos: c, n: 40, cell: "smoke", alpha: true, color: 0x605a70, color2: 0x201c28, radius: 3, speed: [3, 10], size: [5, 9], life: [1, 1.6], a0: 0.85 }); g.sfx3("whoosh", c);
    if (!f.remote) for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 9) f.applyHit(e, { dmg: 4, stun: 0.6, blind: 1.6, _th: true, kb: V(0, 2, 0), color: TH });
    const back = f.pos.clone().addScaledVector(f.fwd(V()), -12); back.y = Math.max(back.y, ground(g, back)); f.pos.copy(back);
    f.av.root.visible = false; f.stealthT = 1.6; f.invuln = Math.max(f.invuln, 0.4);
  },
  th_decoy(f) { // Decoy: leave a fake you that explodes, while you dash ahead
    const g = f.game, p = f.pos.clone(), yaw = f.yaw;
    g.fx.ghost(f.av, TH, 1.3, 0.7); g.sfx3("teleport", f.pos);
    const d = f.fwd(V()); f.vel.x = d.x * 55; f.vel.z = d.z * 55;
    f.act({ name: "th_decoy", dur: 0.3, anim: () => ATK.charge(1), tick: (dt, a) => { if (a.t > 0.2) { f.vel.x *= 0.6; f.vel.z *= 0.6; } } });
    setTimeout(() => { if (!g.fighters.includes(f)) return; const c = p.clone().setY(p.y + 2.5); g.fx.flip("explosion2", c, { size: 9, tint: TH }); coins(g, c, 16); g.sfx3("boom", c); for (const e of f.enemies()) if (e.pos.distanceTo(p) < 7.5) f.applyHit(e, { dmg: 12, heavy: true, stun: 1, kb: away(p, e.pos).multiplyScalar(24).setY(16), color: TH }); }, 1200);
  },
  th_pick(f) { // Pickpocket Dash: dash through them, swiping their Awakening as you pass
    const g = f.game; f.aimAtTarget(35); const from = f.chestV(V()), dir = f.fwd(V()).setY(0).normalize(), hit = new Set();
    f.act({ name: "th_pick", dur: 0.45, anim: () => ATK.charge(1), tick: (dt, a) => {
      if (a.t < 0.3) { f.vel.x = dir.x * 110; f.vel.z = dir.z * 110; g.fx.ghost(f.av, TH, 0.15, 0.3); } else { f.vel.x *= 0.4; f.vel.z *= 0.4; }
      if (f.remote) return;
      for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(f.pos) < 3.6) { hit.add(e); coins(g, e.chestV(V()), 12); if (!e.remote && !e.awakened) e.awaken = Math.max(0, (e.awaken || 0) - 20); if (!f.awakened) f.awaken = Math.min(100, (f.awaken || 0) + 20); f.applyHit(e, { dmg: 9, stun: 0.8, _th: true, kb: dir.clone().multiplyScalar(12).setY(10), color: TH }); }
    } });
    g.sfx3("dash", from);
  },
});
STYLE_HOOKS.thief.tick = (f, dt) => { if (f.stealthT > 0) { f.stealthT -= dt; if (f.stealthT <= 0 || f.action || f.ko) { f.stealthT = 0; if (!f.ko) f.av.root.visible = true; } } };
ULT.thief = (f) => { // Grand Heist: steal their ultimate and use it on them
  const g = f.game, t = f.aimAtTarget(70) || f.nearestEnemy(70);
  const key = t && ULT[t.style] && !["thief", "shadow"].includes(t.style) ? t.style : null;
  coins(g, f.chestV(V()), 40); g.fx.flash = 0.35; g.fx.flashColor = "#4ff0c8"; g.sfx3("ding", f.pos);
  if (key) { if (f.isPlayer) g.ui.toast(`GRAND HEIST: stole ${t.S.awaken.ult}!`, f.S.color, 2.4); try { ULT[key](f); return; } catch (e) { /* fall through */ } }
  if (f.isPlayer) g.ui.toast("GRAND HEIST", f.S.color, 2); // no one to rob: a jackpot explosion instead
  f.act({ name: "jackpot", dur: 1.2, anim: (u) => ATK.roar(1), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.6, (ff) => { const c = ff.chestV(V()); g.fx.flip("explosion2", c, { size: 26, tint: GOLD }); coins(g, c, 80); g.sfx3("boom", c); for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 26) ff.applyHit(e, { dmg: 30, heavy: true, unblockable: true, stun: 1.3, kb: away(ff.pos, e.pos).multiplyScalar(36).setY(26), color: GOLD }); }]] });
};

// ======================================================================= BEASTMASTER
const BM = 0xffae42, BM2 = 0xd47a00;
function beast(kind, color, s = 1) { // glowing spirit animals made of simple shapes
  const g = new THREE.Group(), m = glow(color, 0.75), box = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  if (kind === "wolf") { box(1.1, 1, 2.4, 0, 1.3, 0); box(0.8, 0.8, 1, 0, 1.8, 1.5); box(0.25, 0.4, 0.2, -0.25, 2.35, 1.4); box(0.25, 0.4, 0.2, 0.25, 2.35, 1.4); box(0.3, 0.3, 1, 0, 1.6, -1.6).rotation.x = 0.6; for (const [x, z] of [[-0.4, 0.8], [0.4, 0.8], [-0.4, -0.8], [0.4, -0.8]]) box(0.28, 0.9, 0.28, x, 0.45, z); }
  else if (kind === "bear") { box(2.6, 2.4, 3.6, 0, 2.2, 0); box(1.8, 1.6, 1.6, 0, 3.2, 2.3); box(0.5, 0.5, 0.3, -0.6, 4.1, 2.2); box(0.5, 0.5, 0.3, 0.6, 4.1, 2.2); for (const [x, z] of [[-0.9, 1.2], [0.9, 1.2], [-0.9, -1.2], [0.9, -1.2]]) box(0.8, 1.4, 0.8, x, 0.7, z); }
  else if (kind === "hawk") { box(0.6, 0.5, 1.6, 0, 0, 0); box(0.45, 0.45, 0.5, 0, 0.15, 0.9); box(2.6, 0.1, 0.9, -1.5, 0.1, 0).rotation.z = 0.25; box(2.6, 0.1, 0.9, 1.5, 0.1, 0).rotation.z = -0.25; box(0.7, 0.1, 0.6, 0, 0, -1); }
  else if (kind === "snake") { for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.45 - k * 0.03, 8, 6), m); b.position.set(Math.sin(k * 1.1) * 0.5, 0.4, -k * 0.6); g.add(b); } }
  else if (kind === "stag") { box(1.3, 1.4, 3, 0, 2, 0); box(0.8, 0.8, 1.1, 0, 2.9, 1.7); for (const sx of [-1, 1]) { const a = box(0.15, 1.4, 0.15, sx * 0.4, 3.9, 1.6); a.rotation.z = -sx * 0.5; box(0.12, 0.6, 0.12, sx * 0.8, 4.3, 1.6); } for (const [x, z] of [[-0.45, 1], [0.45, 1], [-0.45, -1], [0.45, -1]]) box(0.3, 1.4, 0.3, x, 0.7, z); }
  g.scale.setScalar(s); g.traverse((o) => o.layers && o.layers.enable(1)); return g;
}
const WOLVES = new Set(); // every companion wolf in the scene (removed when the match ends)
const furFx = (g, p, n = 8) => g.fx.burst({ pos: p, n, cell: "spark", color: BM, color2: WHITE, speed: [3, 8], size: [1.4, 0.2], life: [0.2, 0.4], bright: 1.8 });
// a spirit animal that runs from a to the first enemy it meets
function charge(f, kind, from, dir, len, speed, spec, s = 1, onHit) {
  const g = f.game, b = beast(kind, BM, s); b.position.copy(from); b.rotation.y = Math.atan2(dir.x, dir.z); let d = 0, done = false;
  temp(g, b, len / speed + 0.1, (u, t, dt) => {
    if (done) return; d += speed * dt; b.position.copy(from).addScaledVector(dir, d); b.position.y = ground(g, b.position) + (kind === "hawk" ? 2 : 0);
    b.children.forEach((c, i) => { if (i > 4) c.rotation.x = Math.sin(t * 20 + i) * 0.5; });
    if (f.remote) return;
    for (const e of f.enemies()) if (e.pos.distanceTo(b.position) < 3.2 * s) { done = true; b.visible = false; furFx(g, e.chestV(V())); g.sfx3("hit", e.pos); f.applyHit(e, typeof spec === "function" ? spec(e) : spec); if (onHit) onHit(e); break; }
  });
}
STYLE_HOOKS.beast = { // Pack Leader: a spirit wolf runs with you and bites whoever you're fighting
  tick(f, dt) {
    const g = f.game; if (f.ko) { if (f._wolf) f._wolf.visible = false; return; }
    if (!f._wolf || !f._wolf.parent) { f._wolf = beast("wolf", BM, 0.9); g.scene.add(f._wolf); WOLVES.add(f._wolf); f._wolf.position.copy(f.pos); f._wbT = 2; }
    const w = f._wolf; w.visible = true;
    if (w._lunge > 0) { w._lunge -= dt; w.position.lerp(w._to, Math.min(1, dt * 14)); }
    else { const want = f.pos.clone().addScaledVector(f.fwd(V()), -3).add(V(-Math.cos(f.yaw) * 2.5, 0, Math.sin(f.yaw) * 2.5)); want.y = ground(g, want); w.position.lerp(want, Math.min(1, dt * 6)); const dv = V().subVectors(want, w.position); if (dv.lengthSq() > 0.05) w.rotation.y = Math.atan2(dv.x, dv.z); else w.rotation.y = f.yaw; }
    w.position.y = Math.max(w.position.y, ground(g, w.position));
    f._wbT -= dt; if (f._wbT <= 0) {
      f._wbT = 3; const e = f.nearestEnemy(20);
      if (e) { w._lunge = 0.35; w._to = e.pos.clone(); w.rotation.y = Math.atan2(e.pos.x - w.position.x, e.pos.z - w.position.z); setTimeout(() => { if (f.ko || e.ko || !g.fighters.includes(f)) return; furFx(g, e.chestV(V()), 6); if (!f.remote) f.applyHit(e, { dmg: 4, stun: 0.4, kb: away(w.position, e.pos).multiplyScalar(8).setY(4), color: BM, sound: "hit" }); }, 220); }
    }
  },
  clear(g) { for (const w of WOLVES) { if (w.parent) w.parent.remove(w); w.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } WOLVES.clear(); },
};
Object.assign(MOVES, {
  bm_wolves(f) { // Wolf Pack: three spirit wolves sprint out and bite the first enemy they reach
    const g = f.game; f.aimAtTarget(45); const base = f.fwd(V()).setY(0).normalize(), from = f.pos.clone();
    for (const off of [-0.25, 0, 0.25]) charge(f, "wolf", from.clone(), base.clone().applyAxisAngle(V(0, 1, 0), off), 48, 55, (e) => ({ dmg: 7, stun: 0.8, kb: base.clone().multiplyScalar(16).setY(8), color: BM }));
    g.sfx3("roar", f.pos); f.act({ name: "bm_wolves", dur: 0.4, anim: (u) => ATK.point(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
  },
  bm_hawk(f) { // Hawk Dive: a hawk dives out of the sky onto them
    const g = f.game, t = f.aimAtTarget(60) || f.nearestEnemy(60); const at = t && !t.ko ? t.pos.clone() : f.front(25, 0);
    const h = beast("hawk", BM, 1.3), top = at.clone().add(V(-8, 30, -8)); h.position.copy(top); g.scene;
    g.sfx3("whoosh", f.pos); f.act({ name: "bm_hawk", dur: 0.35, anim: (u) => ATK.point(1), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
    temp(g, h, 0.6, (u) => { const p = t && !t.ko ? t.chestV(V()) : at; h.position.lerpVectors(top, p, u); h.lookAt(p); });
    setTimeout(() => { if (!g.fighters.includes(f)) return; const p = t && !t.ko ? t.chestV(V()) : at; furFx(g, p, 14); g.sfx3("heavy", p); for (const e of f.enemies()) if (e.chestV(V()).distanceTo(p) < 4.5) f.applyHit(e, { dmg: 12, stun: 1, blind: 1, kb: V(0, -6, 0).add(away(f.pos, e.pos).multiplyScalar(10)), color: BM }); }, 600);
  },
  bm_bear(f) { // Bear Slam: a giant spirit bear rears up behind you and slams the ground in front
    const g = f.game, b = beast("bear", BM, 1.4), base = f.pos.clone().addScaledVector(f.fwd(V()), -1); b.position.copy(base); b.rotation.y = f.yaw;
    temp(g, b, 0.9, (u) => { b.rotation.x = u < 0.5 ? -u * 1.4 : -0.7 + (u - 0.5) * 3.2; b.position.copy(f.pos).addScaledVector(f.fwd(V()), u < 0.5 ? -1 : 1.5); b.position.y = ground(g, b.position); });
    f.act({ name: "bm_bear", dur: 0.8, anim: (u, a) => (a.t < 0.45 ? ATK.charge(a.t / 0.45) : ATK.slamDown(Math.min(1, (a.t - 0.45) * 3))), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.5, (ff) => {
      const c = ff.front(6, 0.5); g.fx.flip("explosion2", c, { size: 12, tint: BM }); g.fx.ring(c, { color: BM, r1: 12, dur: 0.4, normal: V(0, 1, 0) }); g.sfx3("crater", c); g.fx.shake = Math.max(g.fx.shake, 0.8);
      if (!ff.remote) g.fx.crater(c.clone().setY(ground(g, c)), 7, { color: BM2 });
      for (const e of ff.enemies()) if (e.pos.distanceTo(c) < 9) ff.applyHit(e, { dmg: 16, heavy: true, stun: 1.2, kb: away(ff.pos, e.pos).multiplyScalar(22).setY(20), color: BM });
    }]] });
  },
  bm_snake(f) { // Snake Bind: a spirit snake that coils around the first enemy it reaches
    const g = f.game; f.aimAtTarget(40); const dir = f.fwd(V()).setY(0).normalize();
    charge(f, "snake", f.pos.clone().addScaledVector(dir, 1.5), dir, 40, 40, { dmg: 8, stun: 1.3, snare: 2, kb: V(0, 0.01, 0), color: BM }, 1.2, (e) => {
      let n = 0; const iv = setInterval(() => { if (++n > 3 || e.ko || !g.fighters.includes(f)) return clearInterval(iv); g.fx.burst({ pos: e.chestV(V()), n: 4, cell: "circle", color: 0x9cff4a, speed: [1, 3], size: [1, 0.2], life: [0.3, 0.5], bright: 1.6 }); f.applyHit(e, { dmg: 2.5, stun: 0.2, quiet: true, kb: V(0, 0.01, 0), color: 0x9cff4a }); }, 500);
    });
    f.act({ name: "bm_snake", dur: 0.35, anim: (u) => ATK.point(u), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
  },
});
ULT.beast = (f) => { // Stampede: a herd of spirit beasts charges across the arena
  const g = f.game; if (f.isPlayer) g.ui.toast("STAMPEDE", f.S.color, 2); f.invuln = 3; f.superArmor = 3;
  const dir = f.fwd(V()).setY(0).normalize(), side = V(-dir.z, 0, dir.x), start = f.pos.clone().addScaledVector(dir, -20), hits = new Map();
  g.sfx3("roar", f.pos); g.fx.shake = Math.max(g.fx.shake, 1);
  const kinds = ["wolf", "bear", "stag", "wolf", "stag", "bear"];
  const lanes = f.enemies().map((e) => V().subVectors(e.pos, start)).filter((v) => v.dot(dir) > 0 && v.dot(dir) < 110 && Math.abs(v.dot(side)) < 30).map((v) => v.dot(side)); // run straight at whoever's in front first
  for (let k = 0; k < 14; k++) setTimeout(() => {
    if (!g.fighters.includes(f)) return;
    const from = start.clone().addScaledVector(side, k < lanes.length * 2 ? lanes[k % lanes.length] + rand(-1.5, 1.5) : rand(-28, 28)); from.y = ground(g, from);
    const kind = kinds[k % kinds.length], s = kind === "bear" ? 1.1 : 1.3, b = beast(kind, BM, s); b.position.copy(from); b.rotation.y = Math.atan2(dir.x, dir.z); let d = 0;
    temp(g, b, 2, (u, t, dt) => {
      d += 60 * dt; b.position.copy(from).addScaledVector(dir, d); b.position.y = ground(g, b.position) + Math.abs(Math.sin(t * 14)) * 0.6;
      if (Math.random() < 0.3) g.fx.dust ? g.fx.dust(b.position, 1, 1, 0.3) : 0;
      if (f.remote) return;
      for (const e of f.enemies()) if (e.pos.distanceTo(b.position) < 4 && g.time - (hits.get(e) || -9) > 0.35) { hits.set(e, g.time); furFx(g, e.chestV(V())); f.applyHit(e, { dmg: 8, stun: 0.7, unblockable: true, kb: dir.clone().multiplyScalar(12).setY(14), color: BM }); }
    });
  }, k * 110);
  f.act({ name: "stampede", dur: 1.6, anim: (u) => ATK.roar(Math.min(1, u * 3)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
};

// ======================================================================= SOUNDWAVE
const SW = 0xd6ff3b, SW2 = 0x8acc00, MAG = 0xff4ad6;
const beatLen = (g) => { const c = g.music && g.music.cur; return c && c.kind === "made" && c.song && g.music.want ? 60 / c.song.bpm : 0.5; }; // on the beat of your made song, or 120 BPM
const onBeat = (g) => { const L = beatLen(g), ph = g.time % L; return ph < 0.13 || L - ph < 0.09; };
const notes = (g, p, n = 6) => g.fx.burst({ pos: p, n, cell: "star", color: SW, color2: MAG, speed: [3, 8], size: [1.4, 0.2], life: [0.3, 0.6], up: 1, bright: 2 });
STYLE_HOOKS.sound = { // Rhythm: hits that land on the beat deal 30% more
  mult(f) { return onBeat(f.game) ? 1.3 : 1; },
  hit(f, t) { if (onBeat(f.game)) { notes(f.game, t.chestV(V()).setY(t.pos.y + 5), 4); if (f.isPlayer) { f._beatN = (f._beatN || 0) + 1; if (f._beatN % 3 === 0) f.game.ui.toast("♪ ON BEAT!", "#d6ff3b", 0.7); } } },
  tick(f, dt) { const g = f.game; if (!f.isPlayer || f.ko) return; const L = beatLen(g), b = Math.floor(g.time / L); if (b !== f._lastBeat) { f._lastBeat = b; g.fx.ring(f.pos.clone().setY(f.pos.y + 0.3), { color: SW, r1: 2.6, dur: 0.18, normal: V(0, 1, 0) }); } }, // you can see the beat at your feet
};
function pulseRing(g, c, r, col = SW) { g.fx.ring(c, { color: col, r1: r, dur: 0.35, normal: V(0, 1, 0) }); g.fx.ring(c.clone().setY(c.y + 2), { color: MAG, r1: r * 0.8, dur: 0.3, normal: V(0, 1, 0) }); }
Object.assign(MOVES, {
  sw_drop(f) { // Bass Drop: hop up and slam down a wall of bass
    const g = f.game;
    f.act({ name: "sw_drop", dur: 0.75, noGrav: false, anim: (u, a) => (a.t < 0.35 ? ATK.charge(a.t / 0.35) : ATK.slamDown(Math.min(1, (a.t - 0.35) * 3))), tick: (dt, a) => { if (a.t < 0.05) f.vel.y = 18; if (a.t > 0.3 && a.t < 0.36) f.vel.y = -60; f.vel.x *= 0.6; f.vel.z *= 0.6; }, ev: [[0.42, (ff) => {
      const c = ff.pos.clone().setY(ff.pos.y + 0.4); for (let k = 0; k < 3; k++) setTimeout(() => pulseRing(g, c, 8 + k * 6), k * 90); g.sfx3("boom", c); g.fx.shake = Math.max(g.fx.shake, 0.9);
      for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 15) ff.applyHit(e, { dmg: 13, heavy: true, stun: 1, kb: away(ff.pos, e.pos).multiplyScalar(30).setY(18), color: SW });
    }]] });
  },
  sw_echo(f) { // Echo Pulse: a ring of sound flies out and comes back, hitting on both passes
    const g = f.game; f.aimAtTarget(50); const dir = f.fwd(V()).setY(0).normalize();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.3, 6, 24), glow(SW, 0.9)); const hitA = new Set(), hitB = new Set();
    temp(g, ring, 1.6, (u, t) => {
      const out = u < 0.5 ? u * 2 : 2 - u * 2, p = f.chestV(V()).addScaledVector(dir, 2 + out * 46); ring.position.copy(p); ring.lookAt(p.clone().add(dir)); ring.scale.setScalar(1 + Math.sin(t * 25) * 0.15);
      if (f.remote) return; const set = u < 0.5 ? hitA : hitB;
      for (const e of f.enemies()) if (!set.has(e) && e.chestV(V()).distanceTo(p) < 3.2) { set.add(e); notes(g, p, 4); f.applyHit(e, { dmg: 7, stun: 0.6, kb: dir.clone().multiplyScalar(u < 0.5 ? 10 : -14).setY(5), color: SW, sound: "ping" }); }
    });
    g.sfx3("sonic", f.pos); f.act({ name: "sw_echo", dur: 0.35, anim: (u) => ATK.jab(u, 1), tick: () => { f.vel.x *= 0.5; f.vel.z *= 0.5; } });
  },
  sw_scream(f) { // Sonic Scream: a cone of sound that blasts everyone in front of you away
    const g = f.game; f.aimAtTarget(30);
    f.act({ name: "sw_scream", dur: 0.6, anim: (u, a) => ATK.roar(Math.min(1, a.t * 3)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev: [[0.15, (ff) => {
      const c = ff.chestV(V()), d = ff.fwd(V()); for (let k = 1; k <= 4; k++) g.fx.ring(c.clone().addScaledVector(d, k * 6), { color: k % 2 ? SW : MAG, r1: 2 + k * 2.2, dur: 0.35, normal: d }); g.sfx3("sonic", c);
      for (const e of ff.enemies()) { const v = V().subVectors(e.pos, ff.pos), dist = v.length(); if (dist < 30 && v.setY(0).normalize().dot(d.clone().setY(0).normalize()) > 0.8) ff.applyHit(e, { dmg: 12, stun: 1.2, kb: d.clone().setY(0).normalize().multiplyScalar(40).setY(14), color: SW }); }
    }]] });
  },
  sw_combo(f) { // Rhythm Combo: four hits that land right on the beat
    const g = f.game; f.aimAtTarget(10); const L = beatLen(g), wait = L - (g.time % L), step = L / 2, ev = [];
    for (let k = 0; k < 4; k++) ev.push([wait + k * step, (ff) => { const last = k === 3; notes(g, ff.front(2.6), 5); ff.hitSphere(ff.front(2.8), 2.8, { dmg: last ? 9 : 4, heavy: last, stun: last ? 1 : 0.6, kb: ff.fwd(V()).multiplyScalar(last ? 28 : 6).setY(last ? 14 : 3), color: SW, sound: last ? "heavy" : "hit" }, new Set()); }]);
    f.act({ name: "sw_combo", dur: wait + 3 * step + 0.3, anim: (u, a) => (a.fired % 2 ? ATK.jab(((a.t - wait) / step) % 1, 1) : ATK.hook(((a.t - wait) / step) % 1, 1)), tick: () => { const e = f.nearestEnemy(5); const s = e && e.pos.distanceTo(f.pos) < 3 ? 0 : 6; const d = f.fwd(V()); f.vel.x = d.x * s; f.vel.z = d.z * s; }, ev });
  },
});
ULT.sound = (f) => { // Encore: giant speakers rise behind you and the whole arena shakes to the beat
  const g = f.game; if (f.isPlayer) g.ui.toast("ENCORE", f.S.color, 2); f.invuln = 4.8; f.superArmor = 4.8;
  const L = beatLen(g), grp = new THREE.Group(), side = V(-Math.cos(f.yaw), 0, Math.sin(f.yaw)), back = f.fwd(V()).multiplyScalar(1.5); // flanking you, out of the camera's way
  for (const sx of [-1, 1]) { const box = new THREE.Mesh(new THREE.BoxGeometry(4, 7, 3), new THREE.MeshLambertMaterial({ color: 0x1a1820 })); const cone = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), glow(SW, 0.9)); cone.position.set(0, 1.2, 1.55); const cone2 = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), glow(MAG, 0.9)); cone2.position.set(0, -1.8, 1.55); box.add(cone, cone2); box.position.copy(side).multiplyScalar(sx * 8).add(back).setY(3.5); box.rotation.y = f.yaw; grp.add(box); }
  grp.position.copy(f.pos); grp.position.y = ground(g, f.pos);
  temp(g, grp, 4.6, (u, t) => { const k = 1 + Math.max(0, 1 - ((t % L) / L) * 4) * 0.12; grp.children.forEach((b) => b.scale.setScalar(Math.min(1, t * 4) * k)); });
  const ev = [];
  for (let k = 0; k < 8; k++) ev.push([0.4 + k * L, (ff) => { const c = ff.pos.clone().setY(ff.pos.y + 0.4), r = 16 + k * 4; pulseRing(g, c, r, k % 2 ? MAG : SW); notes(g, ff.chestV(V()).setY(ff.pos.y + 8), 8); g.sfx3(k % 2 ? "clap" : "heavy", c); g.fx.shake = Math.max(g.fx.shake, 0.4); for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < r) ff.applyHit(e, { dmg: 4, stun: 0.6, unblockable: true, quiet: true, kb: away(ff.pos, e.pos).multiplyScalar(6).setY(10), color: SW }); }]);
  ev.push([0.6 + 8 * L, (ff) => { const c = ff.chestV(V()); g.fx.flash = 0.6; g.fx.flashColor = "#d6ff3b"; g.fx.shake = 1.5; g.sfx3("boom", c); g.fx.flip("explosion2", c, { size: 30, tint: SW }); for (let k = 0; k < 4; k++) pulseRing(g, ff.pos.clone().setY(ff.pos.y + 0.4), 20 + k * 10, k % 2 ? MAG : SW); for (const e of ff.enemies()) if (e.pos.distanceTo(ff.pos) < 48) ff.applyHit(e, { dmg: 18, heavy: true, unblockable: true, stun: 1.3, kb: away(ff.pos, e.pos).multiplyScalar(42).setY(28), color: SW }); }]);
  f.act({ name: "encore", dur: 0.9 + 8 * L, anim: (u, a) => ATK.roar(Math.abs(Math.sin(a.t * Math.PI / L))), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; }, ev });
};

// ======================================================================= GLACIER KNIGHT
const GK = 0x9fe8ff, GK2 = 0x3aa8e0;
const frost = (g, p, n = 10) => g.fx.burst({ pos: p, n, cell: "star", color: WHITE, color2: GK, radius: 0.8, speed: [3, 9], size: [1.3, 0.2], life: [0.3, 0.6], bright: 1.8 });
STYLE_HOOKS.glacier = {
  taken(f, dmg, src) { // Permafrost Plate: 10% less damage, much less inside your fortress; hitting your block chills the attacker
    if (f.blocking && src && src !== f && !src.remote && src.pos.distanceTo(f.pos) < 8) { src.chill = Math.max(src.chill || 0, 1.5); frost(f.game, src.chestV(V()), 4); }
    return dmg * (f.fortT > 0 && f.fortC && f.pos.distanceTo(f.fortC) < 8 ? 0.4 : 0.9);
  },
  tick(f, dt) { if (f.fortT > 0) { f.fortT -= dt; if (!f.remote && f.fortC && f.pos.distanceTo(f.fortC) < 8 && !f.ko) f.hp = Math.min(f.maxHp, f.hp + dt * 2); } },
};
Object.assign(MOVES, {
  gk_bash(f) { // Ice Shield Bash: charge behind a shield of ice and smash through their guard
    const g = f.game; f.aimAtTarget(14); const d = f.fwd(V()).setY(0).normalize(), hit = new Set();
    const sh = new THREE.Mesh(new THREE.BoxGeometry(3, 4, 0.5), new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: GK2, emissiveIntensity: 0.4, transparent: true, opacity: 0.8, roughness: 0.1 }));
    temp(g, sh, 0.55, () => { sh.position.copy(f.front(1.8, 2.6)); sh.rotation.y = f.yaw; });
    f.act({ name: "gk_bash", dur: 0.55, anim: () => ATK.charge(1), tick: (dt, a) => {
      if (a.t < 0.35) { f.vel.x = d.x * 38; f.vel.z = d.z * 38; } else { f.vel.x *= 0.5; f.vel.z *= 0.5; }
      if (f.remote) return; for (const e of f.enemies()) if (!hit.has(e) && e.pos.distanceTo(f.pos) < 3.6) { hit.add(e); frost(g, e.chestV(V())); g.sfx3("guardbreak", e.pos); f.applyHit(e, { dmg: 12, heavy: true, stun: 1.2, guardBreak: true, chill: 1.5, kb: d.clone().multiplyScalar(30).setY(12), color: GK }); }
    } });
  },
  gk_lance(f) { // Frozen Lance: hurl a lance of ice straight through them
    const g = f.game; f.aimAtTarget(70);
    f.act({ name: "gk_lance", dur: 0.6, anim: (u, a) => (a.t < 0.25 ? ATK.charge(a.t / 0.25) : ATK.throw(Math.min(1, (a.t - 0.25) * 4))), tick: () => { f.vel.x *= 0.4; f.vel.z *= 0.4; }, ev: [[0.26, (ff) => {
      const from = ff.chestV(V()).addScaledVector(ff.fwd(V()), 1.5), dir = ff.fwd(V()), end = from.clone().addScaledVector(dir, 65);
      g.fx.bolt(from, end, { color: GK, width: 0.7, dur: 0.4, segs: 3, jag: 0.05 }); g.fx.bolt(from, end, { color: WHITE, width: 0.22, dur: 0.35, segs: 2, jag: 0 }); for (let k = 1; k <= 6; k++) frost(g, from.clone().lerp(end, k / 6), 3); g.sfx3("glass", from);
      lineHit(ff, from, dir, 65, 2.5, { dmg: 14, heavy: true, stun: 1, chill: 2, kb: dir.clone().setY(0).normalize().multiplyScalar(22).setY(10), color: GK });
    }]] });
  },
  gk_avalanche(f) { T.fissure(f, { n: 9, dmg: 11, size: 8, color: GK }); },
  gk_fortress(f) { // Crystal Fortress: a ring of ice walls; inside it you take much less damage and slowly heal
    const g = f.game, c = f.pos.clone(); c.y = ground(g, c); f.fortT = 4.5; f.fortC = c;
    const grp = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: GK2, emissiveIntensity: 0.35, transparent: true, opacity: 0.6, roughness: 0.05, depthWrite: false });
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, s = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), mat); s.scale.set(1, rand(2.2, 3.2), 1); s.position.set(Math.cos(a) * 7, 2.2, Math.sin(a) * 7); grp.add(s); }
    grp.position.copy(c); temp(g, grp, 4.5, (u) => grp.scale.set(1, Math.min(1, u * 10) * (u > 0.9 ? (1 - u) * 10 : 1) + 0.001, 1));
    g.sfx3("glass", c); frost(g, c.clone().setY(c.y + 2), 30);
    if (!f.remote) for (const e of f.enemies()) if (e.pos.distanceTo(c) < 9) f.applyHit(e, { dmg: 8, stun: 0.8, chill: 2, kb: away(c, e.pos).multiplyScalar(26).setY(12), color: GK });
    f.act({ name: "gk_fortress", dur: 0.45, anim: (u) => ATK.slamDown(Math.min(1, u * 2)), tick: () => { f.vel.x *= 0.3; f.vel.z *= 0.3; } });
  },
});
ULT.glacier = (f) => { // Ice Age: the whole area freezes solid, then shatters
  const g = f.game; if (f.isPlayer) g.ui.toast("ICE AGE", f.S.color, 2); f.invuln = 3.6; f.superArmor = 3.6;
  const foes = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 80), c = f.pos.clone(); c.y = ground(g, c);
  const sheet = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshBasicMaterial({ color: 0xcff2ff, transparent: true, opacity: 0.45, depthWrite: false })); sheet.rotation.x = -Math.PI / 2; sheet.position.copy(c).setY(c.y + 0.15);
  temp(g, sheet, 3.4, (u) => { sheet.scale.setScalar(Math.min(1, u * 5) + 0.001); sheet.material.opacity = 0.45 * (u > 0.85 ? (1 - u) * 6.6 : 1); });
  g.mood = -0.3; g.fx.flash = 0.4; g.fx.flashColor = "#dff6ff"; g.sfx3("glass", c);
  f.act({ name: "ice_age", dur: 3.2, anim: (u, a) => (a.t < 2.6 ? ATK.roar(1) : ATK.slamDown(Math.min(1, (a.t - 2.6) * 3))), tick: () => { f.vel.x *= 0.2; f.vel.z *= 0.2; }, ev: [
    [0.5, (ff) => { for (const e of foes) if (!e.ko) { frost(g, e.chestV(V()), 14); ff.applyHit(e, { dmg: 6, stun: 2.4, freeze: 2.2, unblockable: true, kb: V(0, 0.01, 0), color: GK }); } }],
    [2.7, (ff) => { g.mood = 0; g.fx.shake = 1.5; g.sfx3("glass", c); g.sfx3("boom", c); for (const e of foes) if (!e.ko) { g.fx.flip("explosion2", e.chestV(V()), { size: 10, tint: GK }); frost(g, e.chestV(V()), 24); ff.applyHit(e, { dmg: 26, heavy: true, unblockable: true, shatter: true, stun: 1.3, kb: away(ff.pos, e.pos).multiplyScalar(30).setY(32), color: GK }); } }],
  ], onEnd: () => { g.mood = 0; } });
};

export const STYLE_C_RANGE = { th_steal: [0, 14], th_smoke: [0, 8], th_decoy: [0, 10], th_pick: [6, 35], bm_wolves: [8, 45], bm_hawk: [8, 60], bm_bear: [0, 9], bm_snake: [6, 40], sw_drop: [0, 14], sw_echo: [6, 48], sw_scream: [0, 28], sw_combo: [0, 5], gk_bash: [0, 14], gk_lance: [8, 65], gk_avalanche: [6, 40], gk_fortress: [0, 8] };
