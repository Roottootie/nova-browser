// Neon Battlegrounds: Serpent Siege, a co-op boss fight. You and two allies take on Cindercoil, an original giant
// ember-scaled serpent that burrows through the arena. Built from code, no model files.
// Phase 1: Tail Sweep + Bite Lunge. Phase 2 (below 66%): adds Ember Breath + Burrow Strike. Phase 3 (below 33%): enraged, faster, ember rain.
// After every couple of attacks its head drops low and it's EXPOSED: that's your window to hit it hard.
import * as THREE from "three";
import { DIFFICULTY, randomAvatar } from "./config.js";
import { ARENA } from "./world.js";
import { temp } from "./asc3.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
const SEGS = 30;

export class Serpent {
  constructor(g) { this.g = g; }
  mode() {
    const K = { easy: 0.75, normal: 1, hard: 1.35 }[this.g.save.diff] || 1;
    return { name: "Serpent Siege", more: "siege", siege: true, respawn: true, timeLeft: 300, K, tick: (dt) => this.tick(dt), onKO: (f) => this.onKO(f),
      endTitle: () => (this.g.mode.won ? "Cindercoil is defeated! 🐍" : "Cindercoil wins… try again!") };
  }
  setup() {
    const G = this.g, M = G.mode, P = G.player; P.team = "heroes";
    for (let i = 0; i < 2; i++) { // two allies
      const a = G.addFighter({ name: ["Rook", "Ivy"][i], style: G.pickStyles()[(Math.random() * 6) | 0], avatar: randomAvatar((Math.random() * 1e9) | 0), bot: DIFFICULTY.normal, diff: "normal", team: "heroes" }, i + 1, 3);
      a.pos.copy(G.world.flatSpot(P.pos.x + (i ? 6 : -6), P.pos.z - 4, 4));
    }
    // the boss's hitbox is a hidden fighter that follows the head (so every move and projectile can hit it)
    const b = G.addFighter({ name: "Cindercoil", style: "brawler", avatar: randomAvatar(7), team: "boss", boss: true, noRespawn: true }, 0, 1);
    b.brain = null; b.maxHp = b.hp = Math.round(1700 * M.K); b.av.root.visible = false; b.flying = true; b.bossDmg = 0;
    M.boss = b; M.phase = 1; M.state = "rise"; M.st = 0; M.attacks = 0; M.enraged = false;
    this.build(); this.hole = G.world.flatSpot(ARENA.x, ARENA.z + 26, 8); this.placeHole(this.hole); this.headY = -12;
    this.head = this.hole.clone().add(V(0, -12, 0)); this.look = V(0, 0, -1);
    setTimeout(() => G.state === "play" && G.ui.toast("SERPENT SIEGE: hit Cindercoil when its head drops low!", "#ff6a1f", 3.2), 1200);
    G.sfx.play("roar");
  }
  build() {
    const G = this.g, grp = this.grp = new THREE.Group(); G.scene.add(grp); G.modes2.objs.push(grp);
    const scale = new THREE.MeshStandardMaterial({ color: 0x24100c, emissive: 0xff3a0a, emissiveIntensity: 0.35, roughness: 0.55, metalness: 0.2, flatShading: true });
    const plate = new THREE.MeshStandardMaterial({ color: 0xff7a1f, emissive: 0xff5a10, emissiveIntensity: 0.9, roughness: 0.4 });
    this.mats = { scale, plate };
    const segGeo = new THREE.IcosahedronGeometry(1, 1), spikeGeo = new THREE.ConeGeometry(0.35, 1.4, 5); spikeGeo.translate(0, 0.7, 0);
    this.segs = [];
    for (let i = 0; i < SEGS; i++) {
      const s = new THREE.Group(), body = new THREE.Mesh(segGeo, scale); s.add(body);
      if (i % 2 === 0) { const sp = new THREE.Mesh(spikeGeo, plate); sp.position.y = 0.8; s.add(sp); }
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 6, 20), plate); band.rotation.y = Math.PI / 2; s.add(band);
      grp.add(s); this.segs.push(s);
    }
    // the head: wedge skull, crest of horns, glowing jaw and eyes
    const head = this.headObj = new THREE.Group(); grp.add(head);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 5), scale); skull.position.z = 1; head.add(skull);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 2.8), scale); snout.position.set(0, -0.2, 4.4); head.add(snout);
    const jaw = this.jaw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 4.4), plate); jaw.position.set(0, -1.3, 2.6); head.add(jaw);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 4), glow(0xffd23b, 0.9)); mouth.position.set(0, -0.95, 2.8); head.add(mouth);
    const eyeM = this.eyeM = new THREE.MeshBasicMaterial({ color: 0xffe24a, toneMapped: false });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), eyeM); eye.position.set(s * 1.25, 0.45, 3); head.add(eye);
      for (let k = 0; k < 3; k++) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2 - k * 0.4, 6), plate); h.position.set(s * (0.7 + k * 0.35), 1.3, 0.6 - k * 1.1); h.rotation.set(-0.9, 0, s * -0.35); head.add(h); }
    }
    const lt = new THREE.PointLight(0xff6a1f, 3, 40, 1.5); lt.position.set(0, -1, 3); head.add(lt);
    // the burrow hole
    const hole = this.holeObj = new THREE.Group(); grp.add(hole);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshBasicMaterial({ color: 0x0a0405 })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.06; hole.add(pit);
    const rim = new THREE.Mesh(new THREE.RingGeometry(4.3, 5.6, 32), glow(0xff5a10, 0.8)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.08; hole.add(rim);
  }
  placeHole(p) { this.hole = p.clone(); this.holeObj.position.copy(p); }

  // ---------------------------------------------------------------- the body follows a curve from the hole up to the head
  pose(t) {
    const h = this.hole, H = this.head, f = this.look, side = V(-f.z, 0, f.x);
    const pts = [h.clone().add(V(0, -8, 0)), h.clone().add(V(0, 1, 0)), h.clone().lerp(H, 0.35).add(V(0, 3, 0)).addScaledVector(side, Math.sin(t * 1.3) * 4), h.clone().lerp(H, 0.7).addScaledVector(side, -Math.sin(t * 1.3) * 3).add(V(0, 2, 0)), H.clone().addScaledVector(f, -3), H.clone()];
    const c = new THREE.CatmullRomCurve3(pts);
    for (let i = 0; i < SEGS; i++) {
      const u = i / (SEGS - 1), p = c.getPointAt(u), s = this.segs[i]; s.position.copy(p);
      const tan = c.getTangentAt(Math.min(0.999, u + 0.001)); s.quaternion.setFromUnitVectors(V(1, 0, 0), tan);
      const r = 1.3 + Math.sin(u * Math.PI) * 1.2 - u * 0.3; s.scale.setScalar(r * (this.g.mode.enraged ? 1.08 : 1));
      s.visible = p.y > this.hole.y - 1.5; // hidden under the ground
    }
    const ho = this.headObj; ho.position.copy(H); ho.lookAt(H.clone().add(f)); ho.visible = H.y > this.hole.y - 1;
  }
  heroes() { return this.g.fighters.filter((f) => f.team === "heroes" && !f.ko); }
  nearestHero(p) { let best = null, bd = 1e9; for (const f of this.heroes()) { const d = f.pos.distanceTo(p); if (d < bd) { bd = d; best = f; } } return best; }
  hurt(f, dmg, kb) { const M = this.g.mode; if (f.remote || f.ko) return; f.takeRaw(dmg * M.K * (M.enraged ? 1.2 : 1), M.boss); if (kb) { f.vel.copy(kb); f.stun = Math.max(f.stun, 0.6); f.grounded = false; } }

  // ---------------------------------------------------------------- the fight
  tick(dt) {
    const G = this.g, M = G.mode, b = M.boss; if (!b || G.state !== "play") return;
    M.timeLeft -= dt; if (M.timeLeft <= 0) { G.ui.toast("Time's up!", "#ff5a6e", 2); M.won = false; return G.endMatch(b); }
    const k = b.hp / b.maxHp, t = G.time;
    if (M.phase === 1 && k < 0.66) { M.phase = 2; G.ui.toast("Cindercoil is heating up: Ember Breath and Burrow Strike!", "#ff9f3b", 2.8); G.sfx.play("roar"); G.fx.shake = 0.8; }
    if (M.phase === 2 && k < 0.33) { M.phase = 3; M.enraged = true; G.ui.toast("CINDERCOIL IS ENRAGED!", "#ff3b1f", 2.8); G.sfx.play("roar"); G.fx.shake = 1.2; G.fx.flash = 0.5; G.fx.flashColor = "#ff3b1f"; }
    const spd = M.enraged ? 1.35 : 1;
    M.st += dt * spd; const H = this.head, h = this.hole, tgt = this.nearestHero(H) || G.player;
    const idle = () => { const want = h.clone().add(V(0, 15 + Math.sin(t * 1.7), 0)).addScaledVector(this.look, 5); H.lerp(want, 1 - Math.exp(-dt * 3)); if (tgt) { const d = V().subVectors(tgt.pos, h).setY(0); if (d.lengthSq() > 1) this.look.lerp(d.normalize(), 1 - Math.exp(-dt * 2.5)).normalize(); } };
    switch (M.state) {
      case "rise": { H.y = THREE.MathUtils.lerp(h.y - 12, h.y + 15, Math.min(1, M.st / 1.4)); if (M.st > 0.1 && !M.rumbled) { M.rumbled = true; G.fx.shake = Math.max(G.fx.shake, 0.6); G.sfx3("crumble", h); G.fx.rocksBurst && G.fx.rocksBurst(h.clone().setY(h.y + 1), 14, 18); } if (M.st > 1.6) this.next(); break; }
      case "idle": idle(); if (M.st > (M.enraged ? 0.9 : 1.6)) this.next(); break;
      case "sweep": { // Tail Sweep: a ring warns, then a shockwave rolls out from the hole
        idle(); if (!M.warned) { M.warned = true; this.warnRing(h, 17, 1.1); }
        if (M.st > 1.1 && !M.hit) { M.hit = true; G.fx.ring(h.clone().setY(h.y + 0.5), { color: 0xff6a1f, r1: 18, dur: 0.45 }); G.sfx3("heavy", h); G.fx.shake = Math.max(G.fx.shake, 0.5);
          for (const f of this.heroes()) { const d = Math.hypot(f.pos.x - h.x, f.pos.z - h.z); if (d < 17 && f.pos.y < G.world.height(f.pos.x, f.pos.z) + 2.5) { const o = V(f.pos.x - h.x, 0, f.pos.z - h.z).normalize(); this.hurt(f, 12, o.multiplyScalar(26).setY(18)); } } }
        if (M.st > 1.7) this.next(); break; }
      case "bite": { // Bite Lunge: a line warns, then the head snaps down at a hero
        if (!M.aim) { M.aim = (tgt ? tgt.pos.clone() : h.clone()).setY(0); M.aim.y = G.world.height(M.aim.x, M.aim.z); this.warnLine(H, M.aim, 0.8); }
        if (M.st < 0.8) { idle(); this.jaw.rotation.x = 0.4 * (M.st / 0.8); }
        else if (M.st < 1.05) { H.lerp(M.aim.clone().add(V(0, 2.4, 0)), 1 - Math.exp(-dt * 22)); this.jaw.rotation.x = 0;
          if (!M.hit && H.distanceTo(M.aim) < 4.5) { M.hit = true; G.sfx3("heavy", H); G.fx.shake = Math.max(G.fx.shake, 0.45); for (const f of this.heroes()) if (f.chestV(V()).distanceTo(H) < 4.6) this.hurt(f, 18, V().subVectors(f.pos, h).setY(0).normalize().multiplyScalar(22).setY(16)); } }
        else { this.exposed(1.4); return; }
        break; }
      case "breath": { // Ember Breath: a fire beam sweeps across the arena
        idle(); H.y = Math.max(H.y, h.y + 11);
        if (!M.b0) { M.b0 = Math.atan2(this.look.x, this.look.z) - 0.7; M.beam = this.makeBeam(); G.ui.toast("Ember Breath!", "#ff9f3b", 1); G.sfx3("vortex", H); }
        const a = M.b0 + Math.min(1.4, Math.max(0, (M.st - 0.6) / 2) * 1.4), dir = V(Math.sin(a), -0.32, Math.cos(a)).normalize();
        M.beam.position.copy(H); M.beam.quaternion.setFromUnitVectors(V(0, 0, 1), dir); M.beam.visible = M.st > 0.6; M.beam.material.opacity = M.st > 0.6 ? 0.75 : 0;
        if (M.st > 0.6 && (M.tickT = (M.tickT || 0) - dt) <= 0) { M.tickT = 0.25;
          for (const f of this.heroes()) { const d = V().subVectors(f.chestV(V()), H), L = d.length(); if (L < 34 && d.normalize().dot(dir) > 0.975) this.hurt(f, 3, null); } }
        if (M.st > 2.8) { if (M.beam.parent) M.beam.parent.remove(M.beam); this.next(); }
        break; }
      case "burrow": { // Burrow Strike: dive, a circle marks a hero, then burst up under them
        if (M.st < 1) H.lerp(h.clone().add(V(0, -14, 0)), 1 - Math.exp(-dt * 4));
        else if (!M.aim) { M.aim = (tgt ? tgt.pos.clone() : h.clone()); M.aim = G.world.flatSpot(M.aim.x, M.aim.z, 6); this.warnRing(M.aim, 6, 1.1); }
        if (M.aim && M.st > 2.1 && !M.hit) { M.hit = true; this.placeHole(M.aim); H.copy(M.aim).add(V(0, -6, 0)); G.sfx3("crater", M.aim); G.fx.shake = Math.max(G.fx.shake, 0.8); G.fx.rocksBurst && G.fx.rocksBurst(M.aim.clone().setY(M.aim.y + 1), 20, 26);
          for (const f of this.heroes()) if (Math.hypot(f.pos.x - M.aim.x, f.pos.z - M.aim.z) < 6) this.hurt(f, 20, V(0, 42, 0)); }
        if (M.hit) H.lerp(h.clone().add(V(0, 15, 0)), 1 - Math.exp(-dt * 6));
        if (M.st > 3.3) this.next(); break; }
      case "exposed": { // head down on the ground, open to attack
        const want = h.clone().addScaledVector(this.look, 9); want.y = G.world.height(want.x, want.z) + 2.2; H.lerp(want, 1 - Math.exp(-dt * 6));
        this.eyeM.color.setHex(Math.sin(t * 10) > 0 ? 0x7bd8ff : 0xffe24a);
        if (M.st > M.exT) { this.eyeM.color.setHex(0xffe24a); this.next(); }
        break; }
    }
    if (M.enraged && (M.rainT = (M.rainT || 0) - dt) <= 0) { M.rainT = 0.9; this.ember(); }
    this.pose(t);
    // keep the hidden hitbox on the head
    b.pos.copy(H).add(V(0, -4, 0)); b.vel.set(0, 0, 0); b.flying = true; b.stun = 0; b.av.root.visible = false;
    for (const s of [this.mats.scale]) s.emissiveIntensity = 0.3 + (M.enraged ? 0.35 : 0) + 0.1 * Math.sin(t * 5);
    M.name = `Serpent Siege · Phase ${M.phase}${M.state === "exposed" ? " · EXPOSED! Hit it now!" : ""}`;
  }
  next() {
    const M = this.g.mode; M.st = 0; M.hit = false; M.warned = false; M.aim = null; M.b0 = null; M.tickT = 0;
    if (M.state !== "idle" && M.state !== "rise" && M.state !== "exposed") { M.attacks++; if (M.attacks % 2 === 0) return this.exposed(M.enraged ? 2.2 : 3); }
    if (M.state !== "idle") { M.state = "idle"; return; }
    const list = ["sweep", "bite"].concat(M.phase >= 2 ? ["breath", "burrow"] : []).filter((x) => x !== M.last);
    M.state = M.last = list[(Math.random() * list.length) | 0];
  }
  exposed(dur) { const G = this.g, M = G.mode; M.state = "exposed"; M.st = 0; M.exT = dur; if (!M.toldExposed) { M.toldExposed = true; G.ui.toast("Its head is down: HIT IT NOW!", "#7bd8ff", 2); } }
  onKO(f) {
    const G = this.g, M = G.mode;
    if (f === M.boss && G.state === "play") { M.won = true; G.ui.toast("CINDERCOIL IS DOWN!", "#ffd23b", 2.4); G.fx.flash = 0.7; G.fx.flashColor = "#ff9f3b"; G.sfx.play("roar");
      M.state = "dead"; this.headObj.visible = true; temp(G, new THREE.Object3D(), 2, (u) => { this.head.y -= 0.4; this.pose(G.time); });
      if (G.progress) { G.progress.addCoins(Math.round(200 * M.K)); G.persist(); }
      setTimeout(() => G.state === "play" && G.endMatch(G.player), 2200); }
  }
  // ---------------------------------------------------------------- effects
  warnRing(p, r, dur) {
    const G = this.g, m = new THREE.Mesh(new THREE.RingGeometry(r - 0.6, r, 48), glow(0xff3b1f, 0.8)); m.rotation.x = -Math.PI / 2; m.position.copy(p).setY(G.world.height(p.x, p.z) + 0.2);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(r - 0.6, 48), glow(0xff3b1f, 0.15)); m.add(fill);
    temp(G, m, dur, (u) => { fill.scale.setScalar(Math.max(0.01, u)); m.material.opacity = 0.5 + 0.4 * Math.sin(u * 20); });
  }
  warnLine(a, b, dur) {
    const G = this.g, d = V().subVectors(b, a), L = d.length(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, L, 6, 1, true), glow(0xff3b1f, 0.7));
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); temp(G, m, dur, (u) => { m.material.opacity = 0.3 + 0.5 * u; });
    this.warnRing(b, 4.5, dur);
  }
  makeBeam() { const geo = new THREE.CylinderGeometry(2.4, 0.6, 34, 14, 1, true); geo.rotateX(Math.PI / 2); geo.translate(0, 0, 17); const m = new THREE.Mesh(geo, glow(0xff8a2a, 0.75)); this.g.scene.add(m); this.g.modes2.objs.push(m); return m; }
  ember() {
    const G = this.g, hs = this.heroes(); if (!hs.length) return; const t = hs[(Math.random() * hs.length) | 0], p = t.pos.clone().add(V((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14)); p.y = G.world.height(p.x, p.z);
    this.warnRing(p, 3.6, 0.8);
    setTimeout(() => { if (G.state !== "play" || !G.mode.siege) return; const c = p.clone().setY(p.y + 1); G.fx.flip("explosion2", c, { size: 7, tint: 0xff6a1f }); G.sfx3("boom", c);
      for (const f of this.heroes()) if (f.pos.distanceTo(p) < 3.8) this.hurt(f, 7, V(f.pos.x - p.x, 0, f.pos.z - p.z).normalize().multiplyScalar(14).setY(16)); }, 800);
  }
}
