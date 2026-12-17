// Neon Battlegrounds: more things to do in space. All original, all built from code.
//  · Jade Coil events: the dragon wakes up and roars, you can ride its back, and the Pearl challenge
//  · Orrin (a ringed planet you can land on, ring included), The Shards (an asteroid belt to hop across),
//    Nova Station (a space station deck with artificial gravity), a comet you can grab and ride,
//    warp gates (a hub above the battlefield that links every place in space) and a space radar.
import * as THREE from "three";
import { JADE, nearJade } from "./jade.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v = V(), _v2 = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
// a fixed random sequence, so every player sees the same asteroid belt
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const sphereTop = (c, r, x, z, y) => { const dx = x - c.x, dz = z - c.z, h2 = r * r - dx * dx - dz * dz; if (h2 <= 0 || y < c.y) return -Infinity; const top = c.y + Math.sqrt(h2); return y < top + 80 ? top : -Infinity; };

export const ORRIN = { c: V(62000, 26000, 38000), r: 2600, r0: 4300, r1: 8200 };
export const SHARDS = { c: V(-52000, 14000, -34000), R: 9000 };
export const STATION = { c: V(9000, 9500, 27000), deck: 900 };
export const HUB = V(0, 3500, 0);
const COMET = { a: 70000, b: 42000, y: 15000, period: 480, r: 130 };

function glowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
function label(text, color) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const x = c.getContext("2d");
  x.font = "800 64px Inter, system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.shadowColor = color; x.shadowBlur = 18; x.fillStyle = "#fff"; x.fillText(text.toUpperCase(), 256, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(120, 30, 1); return s;
}
const VS = "varying vec3 vN, vW; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";
const BANDS_FS = `uniform vec3 uSun; varying vec3 vN; void main(){ vec3 N = normalize(vN); float b = N.y * 9.0 + sin(N.x * 6.0 + N.z * 4.0) * 0.6;
  vec3 col = mix(vec3(0.85, 0.45, 0.35), vec3(0.98, 0.78, 0.5), 0.5 + 0.5 * sin(b)); col = mix(col, vec3(0.5, 0.25, 0.4), smoothstep(0.6, 1.0, sin(b * 0.37 + 1.0)) * 0.5);
  gl_FragColor = vec4(col * (0.22 + 0.9 * max(dot(N, normalize(uSun)), 0.0)), 1.0); }`;
const RING_FS = `varying vec2 vUv; varying vec3 vW; uniform vec3 uC; uniform float uR0, uR1;
  void main(){ float r = (length(vW.xz - uC.xz) - uR0) / (uR1 - uR0); float s = 0.55 + 0.45 * sin(r * 70.0) * sin(r * 23.0 + 1.0);
  float gap = smoothstep(0.0, 0.02, abs(r - 0.62)); vec3 col = mix(vec3(0.95, 0.8, 0.6), vec3(0.75, 0.55, 0.7), r) * (0.6 + 0.4 * s);
  gl_FragColor = vec4(col, (0.55 + 0.4 * s) * gap); }`;
const SWIRL_FS = `uniform float uT; uniform vec3 uCol; varying vec2 vUv; void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
  float a = atan(p.y, p.x); float s = 0.5 + 0.5 * sin(a * 5.0 + r * 14.0 - uT * 5.0); gl_FragColor = vec4(uCol * (0.4 + s * 0.8), (1.0 - r) * 0.85); }`;

export class Cosmos {
  get g() { return this.s.g; }
  constructor(space) { this.s = space; this.built = false; this.wakeT = 70 + Math.random() * 60; this.waking = -1; this.pearl = { holder: null, loose: 0, held: 0 }; }

  build() {
    if (this.built) return; this.built = true;
    const g = this.g, grp = this.group = new THREE.Group(); this.s.group.add(grp);
    const sunU = { uSun: { value: V(1, 0.6, 0.4).normalize() } }; this.sunU = sunU;
    // ---- Orrin, the ringed planet
    const orrin = this.orrin = new THREE.Group(); grp.add(orrin);
    orrin.add(new THREE.Mesh(new THREE.SphereGeometry(ORRIN.r, 64, 32), new THREE.ShaderMaterial({ uniforms: sunU, vertexShader: VS, fragmentShader: BANDS_FS })));
    const ringU = { uC: { value: ORRIN.c.clone() }, uR0: { value: ORRIN.r0 }, uR1: { value: ORRIN.r1 } };
    const ringGeo = new THREE.RingGeometry(ORRIN.r0, ORRIN.r1, 160, 2); ringGeo.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({ uniforms: ringU, vertexShader: VS, fragmentShader: RING_FS, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    orrin.add(this.ring); this.ringU = ringU;
    // ---- The Shards: an asteroid belt of big floating rocks
    const R = rng(77), rocks = this.rocks = [];
    const rockGeo = new THREE.IcosahedronGeometry(1, 2), pa = rockGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) { _v.fromBufferAttribute(pa, i); const k = 0.82 + 0.18 * Math.sin(_v.x * 5.1 + _v.y * 3.7) * Math.cos(_v.z * 4.3); pa.setXYZ(i, _v.x * k, _v.y * k * 0.85, _v.z * k); }
    rockGeo.computeVertexNormals();
    const N = 70, rockMesh = this.rockMesh = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: 0x8a7fa0, roughness: 0.95, flatShading: true }), N);
    const crystals = new THREE.Group(), cryM = new THREE.MeshBasicMaterial({ color: 0x8affff, toneMapped: false }), cryG = new THREE.ConeGeometry(1, 3.5, 5);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 + R() * 0.06, rr = SHARDS.R + (R() - 0.5) * 5000, s = 70 + Math.pow(R(), 2.2) * 460;
      const p = V(Math.cos(a) * rr, (R() - 0.5) * 900, Math.sin(a) * rr); rocks.push({ p: p.clone().add(SHARDS.c), s, local: p });
      _q.setFromEuler(new THREE.Euler(R() * 0.4, R() * 6.28, R() * 0.4)); rockMesh.setMatrixAt(i, _m.compose(p, _q, V(s, s, s)));
      if (s > 220) for (let k = 0; k < 4; k++) { // glowing crystals on the big ones
        const c = new THREE.Mesh(cryG, cryM), d = V(R() - 0.5, 0.6 + R(), R() - 0.5).normalize();
        c.position.copy(p).addScaledVector(d, s * 0.8); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); c.scale.setScalar(s * 0.08); crystals.add(c);
      }
    }
    rockMesh.instanceMatrix.needsUpdate = true;
    this.shards = new THREE.Group(); this.shards.add(rockMesh, crystals); grp.add(this.shards);
    this.bigRock = rocks.reduce((a, b) => (b.s > a.s ? b : a));
    // ---- Nova Station
    const st = this.station = new THREE.Group(); grp.add(st);
    const hull = new THREE.MeshStandardMaterial({ color: 0xcfd6e6, metalness: 0.6, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x2a3044, metalness: 0.5, roughness: 0.5 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x55e0ff, toneMapped: false });
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(STATION.deck, STATION.deck * 0.92, 40, 64), hull); deck.position.y = -20; st.add(deck);
    const under = new THREE.Mesh(new THREE.ConeGeometry(STATION.deck * 0.9, 500, 32), dark); under.position.y = -290; under.rotation.x = Math.PI; st.add(under);
    const grid = new THREE.Mesh(new THREE.RingGeometry(320, STATION.deck - 20, 64, 6), new THREE.MeshBasicMaterial({ color: 0x2b6f88, wireframe: true, transparent: true, opacity: 0.35 })); grid.rotation.x = -Math.PI / 2; grid.position.y = 0.6; st.add(grid);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(STATION.deck - 4, 4, 8, 96), glow); edge.rotation.x = Math.PI / 2; edge.position.y = 6; st.add(edge);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.18, metalness: 0.2, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); st.add(dome);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(40, 60, 160, 16), glow); core.position.y = 80; st.add(core); this.stCore = core;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1500, 70, 16, 96), hull); ring.rotation.x = Math.PI / 2; ring.position.y = -60; st.add(ring); this.stRing = ring;
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(620, 30, 50), dark); const a = i * Math.PI / 2; sp.position.set(Math.cos(a) * 1200, -60, Math.sin(a) * 1200); sp.rotation.y = -a; st.add(sp); }
    for (const s of [-1, 1]) { const pan = new THREE.Mesh(new THREE.BoxGeometry(900, 6, 340), new THREE.MeshStandardMaterial({ color: 0x1f3a8a, emissive: 0x0a1844, metalness: 0.7, roughness: 0.3 })); pan.position.set(s * 2200, -60, 0); st.add(pan); }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(6, 10, 700, 8), hull); ant.position.y = 650; st.add(ant);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4060, toneMapped: false })); beacon.position.y = 1010; st.add(beacon); this.beacon = beacon;
    const stLight = new THREE.PointLight(0x9fe8ff, 2, 3000, 1.2); stLight.position.y = 400; st.add(stLight);
    // ---- the comet
    const comet = this.comet = new THREE.Group(); grp.add(comet);
    comet.add(new THREE.Mesh(new THREE.IcosahedronGeometry(COMET.r, 2), new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: 0x3a8cff, emissiveIntensity: 0.5, roughness: 0.4, flatShading: true })));
    const gt = glowTex(); this.tail = [];
    const coma = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: 0x9fd8ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); coma.scale.setScalar(COMET.r * 6); comet.add(coma);
    for (let i = 0; i < 36; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: i % 3 ? 0x7fc8ff : 0xe8f4ff, transparent: true, opacity: 0.55 * (1 - i / 36), blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(COMET.r * (4 + i * 0.35)); grp.add(s); this.tail.push(s); }
    this.trail = [];
    // ---- warp gates
    this.gateU = []; this.gates = [];
    const dest = this.dests();
    dest.forEach((d, i) => {
      const a = (i / dest.length) * Math.PI * 2, p = HUB.clone().add(V(Math.cos(a) * 520, 0, Math.sin(a) * 520));
      this.addGate(p, a, d.name, d.color, d.exit);
      // the way home, next to where you arrive
      const back = d.exit().clone().add(V(0, 50, 0)).add(d.homeOff || V(260, 0, 0));
      this.addGate(back, 0, "Home", "#9fe8ff", () => HUB.clone().add(V(0, 10, 0)));
    });
    const hubLight = new THREE.PointLight(0xc8a0ff, 2, 1500, 1.2); hubLight.position.copy(HUB); grp.add(hubLight);
  }
  dests() {
    return [
      { name: "Moon", color: "#e6e6f2", exit: () => this.s.MOON.c.clone().add(V(0, this.s.MOON.r + 140, 0)) },
      { name: "City Planet", color: "#ffd27a", exit: () => this.s.CITY.c.clone().add(V(0, this.s.CITY.r + 700, 0)), homeOff: V(500, 0, 0) },
      { name: "Jade Coil", color: "#7dffc8", exit: () => JADE.c.clone().add(V(0, JADE.r + 120, 0)), homeOff: V(0, 0, 300) },
      { name: "Orrin", color: "#ffb08a", exit: () => ORRIN.c.clone().add(V(6200, 30, 0)), homeOff: V(0, 0, 260) },
      { name: "The Shards", color: "#c6a8ff", exit: () => this.bigRock.p.clone().add(V(0, this.bigRock.s + 60, 0)) },
      { name: "Nova Station", color: "#55e0ff", exit: () => STATION.c.clone().add(V(560, 30, 0)), homeOff: V(0, 0, 400) },
    ];
  }
  addGate(p, a, name, color, to) {
    const col = new THREE.Color(color), gate = new THREE.Group(); gate.position.copy(p); gate.rotation.y = -a + Math.PI / 2;
    gate.add(new THREE.Mesh(new THREE.TorusGeometry(70, 7, 12, 48), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })));
    const u = { uT: { value: 0 }, uCol: { value: col } }; this.gateU.push(u);
    gate.add(new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: SWIRL_FS, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })));
    const l = label(name, color); l.position.y = 105; gate.add(l);
    this.group.add(gate); this.gates.push({ p, to, name, color });
  }

  // ---------------------------------------------------------------- ground + gravity for the new places
  ground(x, z, y) {
    let h = -Infinity;
    h = Math.max(h, sphereTop(ORRIN.c, ORRIN.r, x, z, y));
    const dx = x - ORRIN.c.x, dz = z - ORRIN.c.z, rr = Math.hypot(dx, dz);
    if (rr > ORRIN.r0 && rr < ORRIN.r1 && y > ORRIN.c.y - 8 && y < ORRIN.c.y + 200) h = Math.max(h, ORRIN.c.y);
    const sx = x - STATION.c.x, sz = z - STATION.c.z;
    if (sx * sx + sz * sz < STATION.deck * STATION.deck && y > STATION.c.y - 12 && y < STATION.c.y + 900) h = Math.max(h, STATION.c.y);
    if (this.rocks) { const bx = x - SHARDS.c.x, bz = z - SHARDS.c.z, br = Math.hypot(bx, bz); if (br > SHARDS.R - 3200 && br < SHARDS.R + 3200) for (const r of this.rocks) if (Math.abs(r.p.x - x) < r.s && Math.abs(r.p.z - z) < r.s) h = Math.max(h, sphereTop(r.p, r.s * 0.84, x, z, y)); }
    return h;
  }
  near(p) {
    if (p.distanceTo(ORRIN.c) < ORRIN.r * 1.4 && p.y > ORRIN.c.y) return true;
    const dx = p.x - ORRIN.c.x, dz = p.z - ORRIN.c.z, rr = Math.hypot(dx, dz);
    if (rr > ORRIN.r0 - 200 && rr < ORRIN.r1 + 200 && p.y > ORRIN.c.y - 20 && p.y < ORRIN.c.y + 600) return true;
    const sx = p.x - STATION.c.x, sz = p.z - STATION.c.z; if (sx * sx + sz * sz < (STATION.deck + 80) ** 2 && p.y > STATION.c.y - 20 && p.y < STATION.c.y + 1200) return true;
    if (this.rocks) { const bx = p.x - SHARDS.c.x, bz = p.z - SHARDS.c.z, br = Math.hypot(bx, bz); if (br > SHARDS.R - 3500 && br < SHARDS.R + 3500) for (const r of this.rocks) if (p.distanceTo(r.p) < r.s * 1.5 && p.y > r.p.y) return true; }
    return false;
  }
  // bump off the sides of rocks and Orrin
  collide(f) {
    if (!this.built || f.remote) return;
    const push = (c, r) => { _v.copy(f.pos).setY(f.pos.y + 2.6).sub(c); const d = _v.length(); if (d < r + 2 && f.pos.y < c.y + r * 0.7) { _v.normalize(); f.pos.copy(c).addScaledVector(_v, r + 2); f.pos.y -= 2.6; const vn = f.vel.dot(_v); if (vn < 0) f.vel.addScaledVector(_v, -vn * 1.2); } };
    push(ORRIN.c, ORRIN.r);
    const bx = f.pos.x - SHARDS.c.x, bz = f.pos.z - SHARDS.c.z, br = Math.hypot(bx, bz);
    if (br > SHARDS.R - 3200 && br < SHARDS.R + 3200) for (const r of this.rocks) if (f.pos.distanceTo(r.p) < r.s + 10) push(r.p, r.s * 0.84);
  }
  cometPos(t, out) { const w = (t / COMET.period) * Math.PI * 2; return out.set(Math.cos(w) * COMET.a, COMET.y + Math.sin(w * 2) * 6000, Math.sin(w) * COMET.b); }

  // ---------------------------------------------------------------- every frame
  update(dt, cp, show) {
    if (!this.built) return; const g = this.g, S = this.s, t = Date.now() / 1000; // the shared clock keeps the comet in the same place for everyone online
    this.group.visible = show; if (!show) return;
    if (S.sunDir) this.sunU.uSun.value.copy(S.sunDir);
    S.place(this.orrin, ORRIN.c, 1, cp); S.place(this.shards, SHARDS.c, 1, cp); S.place(this.station, STATION.c, 1, cp);
    this.ringU.uC.value.copy(this.orrin.position);
    this.stRing.rotation.z += dt * 0.05; this.stCore.material.color.setHSL(0.53, 1, 0.5 + 0.12 * Math.sin(t * 3)); this.beacon.visible = Math.sin(t * 4) > 0;
    for (const u of this.gateU) u.uT.value = t;
    // comet + tail (always drawn at its real spot: it's only big when you're close)
    const cpos = this.cometPos(t, _v2), cv = this.cometPos(t + 0.1, V()).sub(cpos).multiplyScalar(10);
    this.cometV = cv; S.place(this.comet, cpos, 1, cp); this.cometAt = cpos.clone();
    this.trail.unshift(this.comet.position.clone()); if (this.trail.length > 72) this.trail.length = 72;
    this.tail.forEach((s, i) => { const q = this.trail[Math.min(this.trail.length - 1, i * 2)]; s.position.copy(q); s.scale.setScalar(this.comet.scale.x * COMET.r * (4 + i * 0.35)); });
    // fighters: comet rides, warp gates, dragon rides, the pearl
    for (const f of g.fighters) if (!f.remote && !f.ko) this.fighter(f, dt, cpos, cv);
    this.jadeTick(dt, t);
  }
  fighter(f, dt, cpos, cv) {
    const g = this.g, I = f.in || {};
    // ride the comet: touch it to hang on, jump to let go
    if (f.cometRide) {
      f.pos.copy(cpos).add(f.cometRide); f.vel.copy(cv); f.flying = true; f._zeroG = true;
      if (I.jumpP || f.tumble) { f.cometRide = null; f.vel.multiplyScalar(0.25); f._cometCd = 2; if (f.isPlayer) g.ui.toast("Let go of the comet", "#9fd8ff", 1.2); }
    } else if ((f._cometCd = (f._cometCd || 0) - dt) <= 0 && f.pos.distanceTo(cpos) < COMET.r + 110) {
      f.cometRide = _v.subVectors(f.pos, cpos).setLength(COMET.r + 6).clone();
      if (f.isPlayer) { g.ui.toast("Riding the comet! Jump to let go", "#9fd8ff", 2.2); g.sfx3("whoosh", f.pos); g.fx.shake = Math.max(g.fx.shake, 0.4); }
    }
    // warp gates
    if ((f._warpCd = (f._warpCd || 0) - dt) <= 0 && f.pos.y > 3000) for (const gt of this.gates) {
      if (f.pos.distanceTo(gt.p) > 75) continue;
      const to = gt.to(); f.pos.copy(to); f.vel.set(0, 0, 0); f._warpCd = 2.5; f.cometRide = null; f.dragonRide = null;
      if (f.isPlayer) { g.fx.flash = 0.6; g.fx.flashColor = gt.color; g.ui.toast(gt.name === "Home" ? "Warped back to the hub" : "Warped to " + gt.name, gt.color, 2); g.sfx3("teleport", f.pos); }
      break;
    }
    // ride the dragon: land on its back and it carries you along the coil (jump to hop off)
    this.dragonRideTick(f, dt);
    // the pearl
    this.pearlTouch(f);
  }

  // ---------------------------------------------------------------- Jade Coil events
  jadeData() { const j = this.s.jade; return j && j.userData && j.userData.curve ? j.userData : null; }
  coilPoint(t, out, up) { const U = this.jadeData(), F = U.frame(Math.min(0.995, Math.max(0.005, t))); out.copy(F.p).add(JADE.c); if (up) up.copy(F.up); return F; }
  dragonRideTick(f, dt) {
    const U = this.jadeData(); if (!U) return; const g = this.g, I = f.in || {};
    if (f.dragonRide) {
      const R = f.dragonRide; R.t += R.dir * dt / 70; if (R.t > 0.93 || R.t < 0.03) R.dir *= -1; // back and forth from tail to neck, about a minute each way
      const up = V(), F = this.coilPoint(R.t, f.pos, up); f.pos.addScaledVector(up, U.radiusAt(R.t) + 0.5); f.vel.copy(F.T).multiplyScalar(R.dir * 6); f.grounded = true; f.flying = false; f._zeroG = false;
      f.yaw = Math.atan2(F.T.x * R.dir, F.T.z * R.dir); R.time += dt;
      if ((I.jumpP && R.time > 0.4) || f.tumble || f.ko || this.waking > 1.1 && this.waking < 1.3) { f.dragonRide = null; f._rideCd = 1.5; f.vel.addScaledVector(up, 45); if (f.isPlayer) g.ui.toast("Hopped off the dragon", "#7dffc8", 1.2); }
      return;
    }
    if ((f._rideCd = (f._rideCd || 0) - dt) > 0 || f.pos.distanceTo(JADE.c) > JADE.r * 1.6) return;
    // find the closest bit of the body (a coarse pass, then a fine one)
    let best = 1e9, bt = 0; const up = V();
    for (let i = 0; i <= 120; i++) { const t = i / 120; this.coilPoint(t, _v); const d = _v.distanceToSquared(f.pos); if (d < best) { best = d; bt = t; } }
    for (let i = -6; i <= 6; i++) { const t = bt + i / 1440; this.coilPoint(t, _v); const d = _v.distanceToSquared(f.pos); if (d < best) { best = d; bt = t; } }
    const F = this.coilPoint(bt, _v, up), r = U.radiusAt(bt), rel = _v2.subVectors(f.pos, _v);
    if (rel.length() < r + 8 && rel.dot(up) > r * 0.4 && f.vel.dot(up) <= 5) {
      f.dragonRide = { t: Math.min(0.93, Math.max(0.03, bt)), dir: f.vel.dot(F.T) >= 0 ? 1 : -1, time: 0 };
      if (f.isPlayer) { g.ui.toast("You're riding Jade Coil! Jump to hop off", "#7dffc8", 2.6); g.sfx3("land", f.pos); }
    }
  }
  jadeTick(dt, t) {
    const U = this.jadeData(); if (!U) return; const g = this.g, P = g.player;
    // wake-ups: every couple of minutes while someone is close
    const close = P && P.pos.distanceTo(JADE.c) < 25000;
    if (this.waking < 0) { if (close) this.wakeT -= dt; if (this.wakeT <= 0) { this.waking = 0; this.wakeT = 100 + Math.random() * 70; } }
    if (this.waking >= 0) {
      const w = this.waking += dt, rear = Math.sin(Math.min(1, w / 3.6) * Math.PI);
      U.head.quaternion.copy(U.head.userData.q0); U.head.rotateX(-0.55 * rear);
      U.eyeM.color.setRGB(1, 0.85 - rear * 0.55, 0.4 - rear * 0.35);
      if (w > 1.1 && !this._roared) {
        this._roared = true; const hp = U.head.getWorldPosition(V());
        g.sfx3("roar", P ? P.pos.clone().lerp(hp, 0.3) : hp); g.sfx3("crater", P ? P.pos : hp);
        if (P && P.pos.distanceTo(JADE.c) < 15000) { g.fx.shake = Math.max(g.fx.shake, 1.2); g.ui.toast("JADE COIL WAKES UP!", "#7dffc8", 2.6); }
        for (const f of g.fighters) if (!f.remote && nearJade(f.pos) && (f.grounded || f.dragonRide)) { f.dragonRide = null; f._rideCd = 2; f.vel.y += 85; f.vel.x += (Math.random() - 0.5) * 40; f.vel.z += (Math.random() - 0.5) * 40; f.grounded = false; }
      }
      if (w > 3.6) { this.waking = -1; this._roared = false; U.head.quaternion.copy(U.head.userData.q0); U.eyeM.color.setHex(0xffe066); }
    }
    this.pearlTick(dt);
  }
  // the Pearl challenge: grab the dragon's pearl and keep it for 30 seconds. Get hit and you drop it.
  pearlWorld(out) { const U = this.jadeData(), pl = this.pearl; if (pl.holder || pl.loose > 0) return out.copy(pl.pos); return out.copy(U.pearlHome).add(JADE.c); }
  pearlTouch(f) {
    const U = this.jadeData(), pl = this.pearl; if (!U || pl.holder || f.ko || (f._pearlCd || 0) > this.g.time) return;
    const p = this.pearlWorld(_v), r = pl.loose > 0 ? 6 : U.pearlR;
    if (f.pos.distanceTo(p) > r + 10 && f.chestV(_v2).distanceTo(p) > r + 8) return;
    pl.holder = f; pl.held = 0; pl.hp = f.hp; pl.loose = 0; pl.pos = p.clone(); pl.said = 0;
    const m = U.pearl; this.g.scene.add(m); m.scale.setScalar(1.6 / U.pearlR); U.halo.material.opacity = 0.9;
    const g = this.g; g.sfx3("awaken", f.pos);
    if (f.isPlayer) { g.ui.toast("You took the Pearl! Keep it for 30 seconds", "#c8ffe8", 3); g.fx.flash = 0.4; g.fx.flashColor = "#c8ffe8"; }
    else if (g.player && g.player.pos.distanceTo(f.pos) < 3000) g.ui.toast((f.name || "Someone") + " took the Pearl!", "#c8ffe8", 2);
  }
  pearlTick(dt) {
    const U = this.jadeData(), pl = this.pearl, g = this.g; if (!U) return; const m = U.pearl;
    if (pl.holder) {
      const f = pl.holder;
      if (f.ko || f.hp < pl.hp - 0.5 || !g.fighters.includes(f)) { // hit: it pops loose
        pl.holder = null; pl.loose = 12; pl.pos = f.chestV(V()).add(V(0, 6, 0)); f._pearlCd = g.time + 1.5;
        if (f.isPlayer) g.ui.toast("You dropped the Pearl!", "#ff9a9a", 1.8); g.sfx3("glass", pl.pos);
      } else {
        pl.hp = Math.min(pl.hp, f.hp); pl.held += dt; pl.pos = f.chestV(V()).add(V(0, 5.5 + Math.sin(g.time * 3) * 0.4, 0)); m.position.copy(pl.pos);
        const left = Math.ceil(30 - pl.held);
        if (f.isPlayer && [20, 10, 5, 3, 2, 1].includes(left) && pl.said !== left) { pl.said = left; g.ui.toast("Pearl: " + left + "s left", "#c8ffe8", 0.9); }
        if (pl.held >= 30) {
          if (f.isPlayer) { g.progress.addCoins(150); g.persist(); g.ui.toast("PEARL KEEPER! +150 coins", "#c8ffe8", 3.2); g.fx.flash = 0.7; g.fx.flashColor = "#c8ffe8"; g.sfx.play("awaken"); }
          else if (g.player && g.player.pos.distanceTo(f.pos) < 3000) g.ui.toast((f.name || "Someone") + " kept the Pearl!", "#c8ffe8", 2);
          f._pearlCd = g.time + 20; this.pearlHome();
        }
      }
    } else if (pl.loose > 0) {
      pl.loose -= dt; m.position.copy(pl.pos).add(V(0, Math.sin(g.time * 2) * 0.6, 0));
      if (pl.loose <= 0) this.pearlHome();
    }
    U.halo.material.opacity = pl.holder || pl.loose > 0 ? 0.9 : 0.55;
  }
  pearlHome() { const U = this.jadeData(), m = U.pearl, pl = this.pearl; pl.holder = null; pl.loose = 0; this.s.jade.add(m); m.position.copy(U.pearlHome); m.scale.setScalar(1); }

  // radar + waypoint list for the HUD
  waypoints() {
    return [
      { name: "Jade Coil", c: JADE.c, r: JADE.r, color: "#7dffc8" },
      { name: "Orrin", c: ORRIN.c, r: ORRIN.r, color: "#ffb08a" },
      { name: "The Shards", c: SHARDS.c, r: 0, color: "#c6a8ff", hide: 12000 },
      { name: "Nova Station", c: STATION.c, r: 0, color: "#55e0ff", hide: 1500 },
      { name: "Warp Hub", c: HUB, r: 0, color: "#c8a0ff", hide: 700 },
      { name: "Comet", c: this.cometAt || HUB, r: 0, color: "#9fd8ff", hide: 400 },
    ];
  }
}
