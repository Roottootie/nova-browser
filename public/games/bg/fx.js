// Neon Battlegrounds — effects: pixel flipbooks (CodeManu), particles (Kenney), shockwaves,
// lightning, rock debris, craters, afterimages and the from-scratch aura.
import * as THREE from "three";
import { asset } from "./config.js";
import { SPACE_Y } from "./space.js";

const FX_DIR = "assets/bg/fx/";
const rand = (a, b) => a + Math.random() * (b - a);
const _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0);

const FLIP_VS = `
uniform float uBill, uRot; uniform vec2 uScale; varying vec2 vUv;
void main(){
  vUv = uv; vec2 p = position.xy * uScale; float c = cos(uRot), s = sin(uRot); p = vec2(p.x*c - p.y*s, p.x*s + p.y*c);
  if (uBill > 0.5) { vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.); mv.xy += p; gl_Position = projectionMatrix * mv; }
  else gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.);
}`;
const FLIP_FS = `
uniform sampler2D map; uniform float uFrame, uGrid, uOpacity; uniform vec3 uTint; varying vec2 vUv;
void main(){
  float f = floor(uFrame); float col = mod(f, uGrid); float row = floor(f / uGrid);
  vec2 uv = (vec2(col, uGrid - 1. - row) + clamp(vUv, 0.002, 0.998)) / uGrid;
  vec4 t = texture2D(map, uv); if (t.a < 0.02) discard;
  gl_FragColor = vec4(t.rgb * uTint, t.a * uOpacity);
}`;

const PT_VS = `
attribute float aSize, aCell, aRot; attribute vec4 aColor; uniform float uScale, uCols, uRows;
varying vec4 vColor; varying vec2 vCell; varying float vRot;
void main(){
  vColor = aColor; vRot = aRot; vCell = vec2(mod(aCell, uCols), uRows - 1. - floor(aCell / uCols));
  vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = min(512., aSize * uScale / max(0.5, -mv.z));
}`;
const PT_FS = `
uniform sampler2D map; uniform float uCols, uRows; varying vec4 vColor; varying vec2 vCell; varying float vRot;
void main(){
  vec2 p = gl_PointCoord - .5; float c = cos(vRot), s = sin(vRot); p = vec2(p.x*c - p.y*s, p.x*s + p.y*c) + .5;
  if (p.x < 0. || p.y < 0. || p.x > 1. || p.y > 1.) discard;
  vec4 t = texture2D(map, (vCell + vec2(p.x, 1. - p.y)) / vec2(uCols, uRows));
  float a = t.a * vColor.a; if (a < 0.01) discard;
  gl_FragColor = vec4(vColor.rgb * t.rgb, a);
}`;

const RING_FS = `
uniform vec3 uColor; uniform float uOpacity, uWidth; varying vec2 vUv;
void main(){ float d = length(vUv - .5) * 2.; float a = smoothstep(uWidth, 0., abs(d - 0.92 + uWidth)) * step(d, 1.); gl_FragColor = vec4(uColor, a * uOpacity); }`;
const RING_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

class Particles {
  constructor(scene, tex, cols, rows, max, additive) {
    this.max = max; this.n = 0;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.ml = new Float32Array(max);
    this.s0 = new Float32Array(max); this.s1 = new Float32Array(max);
    this.c0 = new Float32Array(max * 4); this.c1 = new Float32Array(max * 4);
    this.g = new Float32Array(max); this.drag = new Float32Array(max);
    this.rot = new Float32Array(max); this.rv = new Float32Array(max); this.cell = new Float32Array(max);
    const geo = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.aCell = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.aRot = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.aColor = new THREE.BufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", this.aPos); geo.setAttribute("aSize", this.aSize); geo.setAttribute("aCell", this.aCell);
    geo.setAttribute("aRot", this.aRot); geo.setAttribute("aColor", this.aColor);
    geo.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uScale: { value: 400 }, uCols: { value: cols }, uRows: { value: rows } },
      vertexShader: PT_VS, fragmentShader: PT_FS, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.pts = new THREE.Points(geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 6 : 5;
    scene.add(this.pts);
  }
  spawn(o) {
    if (this.n >= this.max) return;
    const i = this.n++, i3 = i * 3, i4 = i * 4;
    this.p[i3] = o.x; this.p[i3 + 1] = o.y; this.p[i3 + 2] = o.z;
    this.v[i3] = o.vx; this.v[i3 + 1] = o.vy; this.v[i3 + 2] = o.vz;
    this.life[i] = 0; this.ml[i] = o.life; this.s0[i] = o.s0; this.s1[i] = o.s1;
    this.c0.set(o.c0, i4); this.c1.set(o.c1, i4);
    this.g[i] = o.g; this.drag[i] = o.drag; this.rot[i] = o.rot; this.rv[i] = o.rv; this.cell[i] = o.cell;
  }
  update(dt) {
    let w = 0;
    const P = this.aPos.array, S = this.aSize.array, C = this.aColor.array, R = this.aRot.array, CE = this.aCell.array;
    for (let i = 0; i < this.n; i++) {
      const l = this.life[i] + dt;
      if (l >= this.ml[i]) continue;
      if (w !== i) { // compact
        this.p.copyWithin(w * 3, i * 3, i * 3 + 3); this.v.copyWithin(w * 3, i * 3, i * 3 + 3);
        this.c0.copyWithin(w * 4, i * 4, i * 4 + 4); this.c1.copyWithin(w * 4, i * 4, i * 4 + 4);
        this.ml[w] = this.ml[i]; this.s0[w] = this.s0[i]; this.s1[w] = this.s1[i]; this.g[w] = this.g[i];
        this.drag[w] = this.drag[i]; this.rot[w] = this.rot[i]; this.rv[w] = this.rv[i]; this.cell[w] = this.cell[i];
      }
      this.life[w] = l;
      const w3 = w * 3, w4 = w * 4, t = l / this.ml[w], dr = Math.max(0, 1 - this.drag[w] * dt);
      this.v[w3] *= dr; this.v[w3 + 1] = this.v[w3 + 1] * dr - this.g[w] * dt; this.v[w3 + 2] *= dr;
      this.p[w3] += this.v[w3] * dt; this.p[w3 + 1] += this.v[w3 + 1] * dt; this.p[w3 + 2] += this.v[w3 + 2] * dt;
      this.rot[w] += this.rv[w] * dt;
      P[w3] = this.p[w3]; P[w3 + 1] = this.p[w3 + 1]; P[w3 + 2] = this.p[w3 + 2];
      S[w] = this.s0[w] + (this.s1[w] - this.s0[w]) * t; R[w] = this.rot[w]; CE[w] = this.cell[w];
      const fade = t < 0.12 ? t / 0.12 : 1;
      for (let k = 0; k < 4; k++) C[w4 + k] = this.c0[w4 + k] + (this.c1[w4 + k] - this.c0[w4 + k]) * t;
      C[w4 + 3] *= fade;
      w++;
    }
    this.n = w;
    this.pts.geometry.setDrawRange(0, w);
    this.aPos.needsUpdate = this.aSize.needsUpdate = this.aColor.needsUpdate = this.aRot.needsUpdate = this.aCell.needsUpdate = true;
  }
  clear() { this.n = 0; this.pts.geometry.setDrawRange(0, 0); }
}


// ribbon trail that follows a point (fists, flying body, knockback)
class Trail {
  constructor(scene, color, width, life, max = 26) {
    this.pts = []; this.width = width; this.life = life; this.max = max; this.color = new THREE.Color(color);
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(max * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(max * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("position", this.pos); g.setAttribute("color", this.col);
    const idx = []; for (let i = 0; i < max - 1; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setIndex(idx); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; scene.add(this.mesh); this.scene = scene;
  }
  setColor(c) { this.color.set(c); }
  update(dt, p, emit, cam, bright = 1.8) {
    const P = this.pts;
    for (const q of P) q.t += dt;
    while (P.length && P[0].t > this.life) P.shift();
    if (emit) { const last = P[P.length - 1]; if (last && last.p.distanceToSquared(p) < 0.04) { last.p.copy(p); last.t = 0; } else { P.push({ p: p.clone(), t: 0 }); if (P.length > this.max) P.shift(); } }
    const n = P.length;
    if (n < 2) { this.mesh.geometry.setDrawRange(0, 0); return; }
    const A = this.pos.array, C = this.col.array, c = this.color;
    for (let i = 0; i < n; i++) {
      const a = P[Math.max(0, i - 1)].p, b = P[Math.min(n - 1, i + 1)].p, pi = P[i].p;
      _v.subVectors(b, a); _v2.subVectors(cam, pi);
      _v.cross(_v2).normalize();
      const k = (i / (n - 1)), fade = 1 - P[i].t / this.life, wdt = this.width * k * fade;
      A[i * 6] = pi.x + _v.x * wdt; A[i * 6 + 1] = pi.y + _v.y * wdt; A[i * 6 + 2] = pi.z + _v.z * wdt;
      A[i * 6 + 3] = pi.x - _v.x * wdt; A[i * 6 + 4] = pi.y - _v.y * wdt; A[i * 6 + 5] = pi.z - _v.z * wdt;
      const camFade = Math.min(1, Math.max(0, (Math.sqrt(_v2.lengthSq()) - 6) / 12)); // fade out near the camera
      const al = Math.pow(k, 1.4) * fade * camFade;
      for (let s2 = 0; s2 < 2; s2++) { const o = i * 8 + s2 * 4; C[o] = c.r * bright; C[o + 1] = c.g * bright; C[o + 2] = c.b * bright; C[o + 3] = al; }
    }
    this.pos.needsUpdate = this.col.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, (n - 1) * 6);
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

const SHIELD_VS = "varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }";
const SHIELD_FS = "uniform vec3 uColor; uniform float uK, uT; varying vec3 vN, vV; void main(){ float f = pow(1.-abs(dot(vN,vV)), 2.2); float hex = 0.5+0.5*sin(gl_FragCoord.y*0.25+uT*6.); gl_FragColor = vec4(uColor*(1.4+uK*2.), (f*0.85 + 0.06 + hex*0.04)*(0.55+uK)); }";
const BEAM_VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }";
const BEAM_FS = "uniform vec3 uColor; uniform float uO; varying vec2 vUv; void main(){ float e = 1.-abs(vUv.x*2.-1.); float a = pow(e,1.5)*(1.-vUv.y)*uO; gl_FragColor = vec4(uColor, a); }";

export class FX {
  constructor(scene, camera, world, gfx) {
    this.camera = camera; this.world = world;
    // every effect object lives on layer 1 so ambient occlusion ignores it
    this.scene = { add: (o) => { o.traverse((c) => c.layers.set(1)); scene.add(o); }, remove: (o) => scene.remove(o) };
    this.q = gfx.particles; this.gfx = gfx;
    this.flips = []; this.rings = []; this.bolts = []; this.ghosts = []; this.decals = []; this.lights = [];
    this.tex = {}; this.meta = null;
    this.shake = 0; this.hitstop = 0; this.flash = 0; this.flashColor = "#fff"; this.distort = 0; this.distortPos = new THREE.Vector2(0.5, 0.5); this.fovKick = 0;
    this.flipGeo = new THREE.PlaneGeometry(1, 1);
    this.trails = new Set(); this.beams = []; this.impactT = 0; this.impactCd = 0; this.speedLines = 0; this.onBlast = null;
    this.shieldGeo = new THREE.SphereGeometry(2.9, 24, 16); this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true);
    this.ringGeo = new THREE.PlaneGeometry(1, 1);
  }

  async load() {
    this.meta = await fetch(asset(FX_DIR + "fx.json")).then((r) => r.json());
    const L = new THREE.TextureLoader();
    const load = (k) => new Promise((res) => L.load(asset(FX_DIR + k + ".webp"), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; this.tex[k] = t; res(); }, undefined, () => res()));
    const keys = Object.keys(this.meta).filter((k) => k[0] !== "_");
    await Promise.all([...keys.map(load), new Promise((res) => L.load(asset(FX_DIR + "kenney.webp"), (t) => { t.colorSpace = THREE.SRGBColorSpace; this.kenney = t; res(); }, undefined, res))]);
    const km = this.meta._kenney; this.kcell = km.map;
    const max = Math.round(2200 * this.q);
    this.add = new Particles(this.scene, this.kenney, km.cols, km.rows, max, true);
    this.alpha = new Particles(this.scene, this.kenney, km.cols, km.rows, Math.round(max * 0.6), false);
    // debris rocks
    const N = Math.round(160 * Math.max(0.5, this.q));
    this.rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0x3a3f55, roughness: 0.9, flatShading: true }), N);
    this.rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.rocks.count = 0; this.rocks.frustumCulled = false;
    this.rockData = []; this.rockMax = N;
    this.scene.add(this.rocks);
    this.craterTex = this.makeCraterTex();
  }

  setQuality(gfx) { this.gfx = gfx; this.q = gfx.particles; }

  makeCraterTex() {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const rg = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    rg.addColorStop(0, "rgba(0,0,0,.85)"); rg.addColorStop(0.55, "rgba(10,8,20,.7)"); rg.addColorStop(0.8, "rgba(40,30,60,.35)"); rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(0,0,0,.9)"; g.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      let a = (i / 14) * Math.PI * 2 + Math.random() * 0.3, r = 30, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { a += rand(-0.35, 0.35); r += rand(12, 22); x = 128 + Math.cos(a) * r; y = 128 + Math.sin(a) * r; g.lineTo(x, y); }
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ---------- pixel flipbooks ----------
  flip(key, pos, o = {}) {
    const tex = this.tex[key], m = this.meta && this.meta[key];
    if (!tex || !m) return null;
    if (this.flips.length > 60 * this.q + 10) { const old = this.flips.shift(); this.freeFlip(old); }
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uFrame: { value: 0 }, uGrid: { value: m.g }, uOpacity: { value: o.opacity ?? 1 }, uTint: { value: new THREE.Color(o.tint ?? 0xffffff).multiplyScalar(o.bright ?? 1.15) }, uBill: { value: o.flat ? 0 : 1 }, uRot: { value: o.rot ?? Math.random() * 0.4 - 0.2 }, uScale: { value: new THREE.Vector2(1, 1) } },
      vertexShader: FLIP_VS, fragmentShader: FLIP_FS, transparent: true, depthWrite: false, depthTest: o.depthTest ?? true,
      blending: o.normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.flipGeo, mat);
    mesh.frustumCulled = false; mesh.renderOrder = 7;
    mesh.position.copy(pos);
    if (o.flat) { mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), o.flat); }
    const size = o.size ?? 6, ar = m.ar || 1;
    mat.uniforms.uScale.value.set(size * Math.max(1, ar), size * Math.max(1, 1 / ar));
    this.scene.add(mesh);
    const f = { mesh, mat, t: 0, dur: o.dur ?? m.n / (m.fps || 30), n: m.n, size, grow: o.grow ?? 0, follow: o.follow, off: o.off ? o.off.clone() : null, fade: o.fade ?? 0.25, loop: !!o.loop, life: o.life ?? 0 };
    this.flips.push(f);
    return f;
  }
  freeFlip(f) { this.scene.remove(f.mesh); f.mat.dispose(); }

  // ---------- Kenney particles ----------
  cell(name) { return this.kcell[name] ?? 0; }
  burst(o) {
    if (!this.add) return;
    const n = Math.max(1, Math.round((o.n ?? 10) * this.q));
    const sys = o.alpha ? this.alpha : this.add, cell = this.cell(o.cell || "circle");
    const c = new THREE.Color(o.color ?? 0xffffff), c2 = new THREE.Color(o.color2 ?? o.color ?? 0xffffff);
    const b = o.bright ?? 1, a0 = o.a0 ?? 1, a1 = o.a1 ?? 0;
    for (let i = 0; i < n; i++) {
      let dx, dy, dz;
      if (o.dir) { _v.copy(o.dir).normalize(); const sp = o.spread ?? 0.4; dx = _v.x + rand(-sp, sp); dy = _v.y + rand(-sp, sp); dz = _v.z + rand(-sp, sp); }
      else if (o.ring) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dy = rand(0, o.ring); dz = Math.sin(a); }
      else { dx = rand(-1, 1); dy = rand(-1, 1) + (o.up ?? 0); dz = rand(-1, 1); }
      const l = Math.hypot(dx, dy, dz) || 1, sp = rand(o.speed?.[0] ?? 2, o.speed?.[1] ?? 8);
      const r = o.radius ?? 0;
      sys.spawn({
        x: o.pos.x + rand(-r, r), y: o.pos.y + rand(-r, r) * (o.flatR ? 0.2 : 1), z: o.pos.z + rand(-r, r),
        vx: dx / l * sp, vy: dy / l * sp, vz: dz / l * sp,
        life: rand(o.life?.[0] ?? 0.3, o.life?.[1] ?? 0.7), s0: (o.size?.[0] ?? 1) * rand(0.7, 1.2), s1: (o.size?.[1] ?? 0.2) * rand(0.7, 1.2),
        c0: [c.r * b, c.g * b, c.b * b, a0], c1: [c2.r * b, c2.g * b, c2.b * b, a1],
        g: o.gravity ?? 0, drag: o.drag ?? 1.5, rot: Math.random() * 6.28, rv: rand(-1, 1) * (o.spin ?? 2), cell,
      });
    }
  }

  // ---------- shockwave ring ----------
  ring(pos, o = {}) {
    if (this.rings.length > 24) { const r = this.rings.shift(); this.scene.remove(r.mesh); r.mesh.material.dispose(); }
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(o.color ?? 0xffffff).multiplyScalar(o.bright ?? 1.2) }, uOpacity: { value: 1 }, uWidth: { value: o.width ?? 0.18 } },
      vertexShader: RING_VS, fragmentShader: RING_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat); mesh.position.copy(pos); mesh.frustumCulled = false; mesh.renderOrder = 7;
    const n = o.normal ?? _up; mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    this.scene.add(mesh);
    this.rings.push({ mesh, t: 0, dur: o.dur ?? 0.45, r0: o.r0 ?? 1, r1: o.r1 ?? 14 });
  }

  // ---------- lightning ----------
  bolt(a, b, o = {}) {
    if (this.bolts.length > 30) { const x = this.bolts.shift(); this.scene.remove(x.mesh); x.mesh.geometry.dispose(); x.mesh.material.dispose(); }
    const segs = o.segs ?? 10, jag = o.jag ?? a.distanceTo(b) * 0.12, w = o.width ?? 0.25;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; const p = new THREE.Vector3().lerpVectors(a, b, t);
      if (i > 0 && i < segs) p.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(jag));
      pts.push(p);
    }
    const camDir = _v2.subVectors(this.camera.position, a).normalize();
    const pos = new Float32Array((segs + 1) * 2 * 3), idx = [];
    for (let i = 0; i <= segs; i++) {
      const d = _v.subVectors(pts[Math.min(segs, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      const side = new THREE.Vector3().crossVectors(d, camDir).normalize().multiplyScalar(w * (1 - Math.abs(i / segs - 0.5) * 0.8));
      pos.set([pts[i].x + side.x, pts[i].y + side.y, pts[i].z + side.z, pts[i].x - side.x, pts[i].y - side.y, pts[i].z - side.z], i * 6);
      if (i < segs) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.color ?? 0xbfe6ff).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 8;
    this.scene.add(mesh);
    this.bolts.push({ mesh, t: 0, dur: o.dur ?? 0.18 });
  }

  // ---------- rocks + crater ----------
  rocksBurst(pos, n = 12, power = 18) {
    if (!this.rocks) return;
    n = Math.round(n * Math.max(0.4, this.q));
    for (let i = 0; i < n; i++) {
      if (this.rockData.length >= this.rockMax) this.rockData.shift();
      const a = Math.random() * Math.PI * 2, s = rand(0.4, 1) * power;
      this.rockData.push({ p: pos.clone().add(new THREE.Vector3(Math.cos(a) * rand(0.5, 3), 0.3, Math.sin(a) * rand(0.5, 3))), v: new THREE.Vector3(Math.cos(a) * s * 0.45, rand(0.6, 1.2) * s, Math.sin(a) * s * 0.45), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), rv: rand(-8, 8), sc: rand(0.4, 1.4), life: 0, ml: rand(2.5, 4) });
    }
  }

  crater(pos, size = 10, o = {}) {
    if (this.skipCrater && this.skipCrater()) return; // online: the owner of this crater sends it to us
    if (pos.y > this.world.height(pos.x, pos.z) + 40) { // out in space / on the Moon: a dust burst, no hole in the map below
      this.rocksBurst(pos, Math.round(size), 10 + size); this.ring(pos, { color: o.color ?? 0xffffff, r1: size * 2, dur: 0.5 });
      this.burst({ pos, n: Math.round(size * 2), cell: "smoke", alpha: true, color: 0x9a98a4, color2: 0x3a3650, a0: 0.7, ring: 0.25, speed: [size * 0.8, size * 2], drag: 2.5, life: [0.8, 1.5], size: [size * 0.5, size], gravity: -0.3 });
      return;
    }
    const carved = this.onBlast ? this.onBlast(pos, size, o.color) : false; // digs into the terrain
    const y = this.world.height(pos.x, pos.z);
    const n = this.world.normal(pos.x, pos.z);
    if (this.decals.length > 12) { const d = this.decals.shift(); this.scene.remove(d.mesh); d.mesh.material.dispose(); }
    const m = new THREE.MeshBasicMaterial({ map: this.craterTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const mesh = new THREE.Mesh(this.flipGeo, m); mesh.scale.setScalar(size); mesh.frustumCulled = false;
    mesh.position.set(pos.x, y + 0.08, pos.z); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); mesh.rotateZ(Math.random() * 6.28);
    mesh.renderOrder = 2; this.scene.add(mesh);
    this.decals.push({ mesh, t: 0, dur: o.stay ?? 9 });
    if (carved) mesh.visible = false; // the carved terrain shows its own scorch marks
    const g = new THREE.Vector3(pos.x, y + 0.3, pos.z);
    this.rocksBurst(g, Math.round(size * 1.4), 10 + size * 1.2);
    this.burst({ pos: g, n: Math.round(size * 2.2), cell: "smoke", alpha: true, color: 0x6a6480, color2: 0x2a2638, a0: 0.75, a1: 0, ring: 0.25, speed: [size * 0.8, size * 2.2], drag: 2.5, life: [0.8, 1.6], size: [size * 0.5, size * 1.1], gravity: -1 });
    this.ring(g.clone().setY(g.y + 0.2), { color: o.color ?? 0xffffff, r1: size * 2.2, dur: 0.5, normal: n });
    this.flip("ring", g.clone().setY(g.y + 0.25), { flat: n, size: size * 1.8, tint: o.color ?? 0xffbb77, bright: 1.2 });
    if (size >= 14) this.impactFrame();
  }

  // ---------- afterimage of an avatar ----------
  ghost(avatar, color = 0x8a4bff, dur = 0.45, op = 0.55) {
    if (this.ghosts.length > 14 * Math.max(0.5, this.q)) { const g = this.ghosts.shift(); this.scene.remove(g.group); g.mat.dispose(); }
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.4), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
    const group = new THREE.Group();
    avatar.root.updateMatrixWorld(true);
    avatar.root.traverse((o) => { if (o.isMesh) { const g = new THREE.Mesh(o.geometry, mat); g.matrixAutoUpdate = false; g.matrix.copy(o.matrixWorld); group.add(g); } });
    this.scene.add(group);
    this.ghosts.push({ group, mat, t: 0, dur, op });
  }

  // ---------- aura (rebuilt from scratch: rising flames, smoke, energy orbs, sparks, whirl, light) ----------
  aura(f, color, power, dt) {
    f._auraT = (f._auraT || 0) + dt * this.q * power;
    const p = f.pos, h = f.av.dims.height;
    while (f._auraT > 0.03) {
      f._auraT -= 0.03;
      const a = Math.random() * 6.28, r = rand(0.6, 1.6);
      _v.set(p.x + Math.cos(a) * r, p.y + rand(0, h * 0.8), p.z + Math.sin(a) * r);
      this.add.spawn({ x: _v.x, y: _v.y, z: _v.z, vx: -Math.cos(a) * 0.6, vy: rand(3, 7), vz: -Math.sin(a) * 0.6, life: rand(0.35, 0.7), s0: rand(1.6, 2.6), s1: 0.3, c0: [color.r * 1.8, color.g * 1.8, color.b * 1.8, 0.9], c1: [color.r, color.g * 0.6, color.b * 0.6, 0], g: -2, drag: 1, rot: 0, rv: rand(-1, 1), cell: this.cell("flame") });
      if (Math.random() < 0.35) this.alpha.spawn({ x: _v.x, y: p.y + rand(0, 1), z: _v.z, vx: 0, vy: rand(1.5, 3), vz: 0, life: rand(0.8, 1.3), s0: rand(2, 3), s1: rand(4, 6), c0: [color.r * 0.35, color.g * 0.2, color.b * 0.25, 0.45], c1: [0.05, 0.03, 0.06, 0], g: 0, drag: 0.5, rot: Math.random() * 6, rv: rand(-0.5, 0.5), cell: this.cell("smoke") });
      if (Math.random() < 0.25) this.add.spawn({ x: p.x + rand(-1.4, 1.4), y: p.y + rand(0, h), z: p.z + rand(-1.4, 1.4), vx: 0, vy: rand(6, 11), vz: 0, life: rand(0.3, 0.5), s0: 0.6, s1: 0.1, c0: [2, 2, 2, 1], c1: [color.r * 2, color.g * 2, color.b * 2, 0], g: 0, drag: 0, rot: 0, rv: 0, cell: this.cell("circle") });
      if (Math.random() < 0.06) this.add.spawn({ x: p.x + rand(-1, 1), y: p.y + rand(0.5, h), z: p.z + rand(-1, 1), vx: 0, vy: 0, vz: 0, life: 0.12, s0: rand(2.5, 4), s1: 2, c0: [color.r * 2.5, color.g * 2.5, color.b * 2.5, 1], c1: [color.r, color.g, color.b, 0], g: 0, drag: 0, rot: Math.random() * 6, rv: 0, cell: this.cell(Math.random() < 0.5 ? "spark" : "spark4") });
    }
    f._whirl = (f._whirl || 0) - dt;
    if (f._whirl <= 0) { f._whirl = 0.5 / Math.max(0.3, power); this.add.spawn({ x: p.x, y: p.y + 0.3, z: p.z, vx: 0, vy: 0.5, vz: 0, life: 0.6, s0: 3, s1: 7, c0: [color.r * 1.5, color.g * 1.5, color.b * 1.5, 0.7], c1: [color.r, color.g, color.b, 0], g: 0, drag: 0, rot: 0, rv: 6, cell: this.cell("twirl") }); }
  }

  // a calm, always-on glow for ascended fighters: rising motes and a slow ring at the feet
  ascAura(f, color, dt) {
    f._ascT = (f._ascT || 0) + dt * this.q;
    const p = f.pos, h = f.av.dims.height;
    while (f._ascT > 0.07) {
      f._ascT -= 0.07;
      const a = Math.random() * 6.28, r = rand(0.5, 1.3);
      this.add.spawn({ x: p.x + Math.cos(a) * r, y: p.y + rand(0, h * 0.7), z: p.z + Math.sin(a) * r, vx: 0, vy: rand(2, 4.5), vz: 0, life: rand(0.5, 0.9), s0: rand(0.5, 0.9), s1: 0.1, c0: [color.r * 2.2, color.g * 2.2, color.b * 2.2, 0.9], c1: [color.r, color.g, color.b, 0], g: 0, drag: 0.5, rot: 0, rv: 0, cell: this.cell("circle") });
    }
    f._ascR = (f._ascR || 0) - dt;
    if (f._ascR <= 0) { f._ascR = 0.9; this.add.spawn({ x: p.x, y: p.y + 0.2, z: p.z, vx: 0, vy: 0.2, vz: 0, life: 0.9, s0: 3.5, s1: 5.5, c0: [color.r * 1.1, color.g * 1.1, color.b * 1.1, 0.45], c1: [color.r, color.g, color.b, 0], g: 0, drag: 0, rot: 0, rv: 3, cell: this.cell("twirl") }); }
  }

  light(pos, color, intensity = 40, dur = 0.25, dist = 30) {
    if (!this.gfx.light) return;
    if (this.lights.length > 4) { const l = this.lights.shift(); this.scene.remove(l.l); l.l.dispose(); }
    const l = new THREE.PointLight(color, intensity, dist, 1.6); l.position.copy(pos); this.scene.add(l);
    this.lights.push({ l, t: 0, dur, i0: intensity });
  }


  // ---------- trails / shields / beams ----------
  trail(color, width, life, max) { const t = new Trail(this.scene, color, width, life, max); this.trails.add(t); return t; }
  dropTrail(t) { if (t) { t.dispose(); this.trails.delete(t); } }
  makeShield(color) {
    const m = new THREE.Mesh(this.shieldGeo, new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color) }, uK: { value: 0 }, uT: { value: 0 } }, vertexShader: SHIELD_VS, fragmentShader: SHIELD_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.visible = false; m.renderOrder = 7; m.frustumCulled = false; this.scene.add(m); return m;
  }
  dropShield(m) { if (m) { this.scene.remove(m); m.material.dispose(); } }
  beam(pos, color, o = {}) {
    if (this.beams.length > 8) { const b = this.beams.shift(); this.scene.remove(b.mesh); b.mesh.material.dispose(); }
    const h = o.height ?? 160, mat = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color).multiplyScalar(o.bright ?? 1.6) }, uO: { value: 1 } }, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(this.beamGeo, mat); mesh.position.set(pos.x, pos.y + h / 2, pos.z); mesh.scale.set(o.r ?? 3, h, o.r ?? 3); mesh.frustumCulled = false; mesh.renderOrder = 6;
    this.scene.add(mesh); this.beams.push({ mesh, t: 0, dur: o.dur ?? 0.9, r: o.r ?? 3 });
    this.ring(new THREE.Vector3(pos.x, pos.y + 0.3, pos.z), { color, r1: (o.r ?? 3) * 4, dur: 0.6 });
  }
  impactFrame() { if (this.impactCd <= 0) { this.impactT = 0.07; this.impactCd = 0.7; } }

  // streak particle direction in screen space (so wind lines point the way you're flying)
  screenAngle(p, v) {
    _v.copy(p).project(this.camera); _v2.copy(p).addScaledVector(v, 0.05).project(this.camera);
    return Math.atan2(_v2.x - _v.x, _v2.y - _v.y);
  }

  // ---------- flying ----------
  flyFX(f, dt, sp) {
    const p = f.pos, c = f.color, ch = f.chestV(_v3), alt = p.y - this.world.height(p.x, p.z);
    f._fly = f._fly || { wind: 0, skim: 0, ring: 0, boomCd: 0, prev: 0 };
    const F = f._fly; F.boomCd -= dt;
    if (sp > 28) { // wind streaks rushing past
      F.wind += dt * sp * 0.9 * this.q;
      const ang = this.screenAngle(ch, f.vel);
      while (F.wind > 1) { F.wind -= 1; const a = Math.random() * 6.28, r = rand(1.2, 4);
        this.add.spawn({ x: ch.x + Math.cos(a) * r, y: ch.y + Math.sin(a) * r, z: ch.z + rand(-2, 2), vx: f.vel.x * 0.15, vy: f.vel.y * 0.15, vz: f.vel.z * 0.15, life: rand(0.15, 0.3), s0: rand(2.5, 5), s1: rand(4, 7), c0: [1.6, 1.7, 2, 0.55], c1: [c.r, c.g, c.b, 0], g: 0, drag: 0, rot: ang, rv: 0, cell: this.cell("trace") }); }
    }
    // punching out of (or back into) the atmosphere at speed: heat glow + bow shock
    if (p.y > 1600 && p.y < SPACE_Y + 300 && sp > 110 && Math.abs(f.vel.y) > 50) {
      F.heat = (F.heat || 0) - dt; const dir = _v4.copy(f.vel).normalize(), k = Math.min(1, (sp - 110) / 120);
      if (Math.random() < dt * 60 * this.q) this.add.spawn({ x: ch.x + dir.x * 2.5 + rand(-1.2, 1.2), y: ch.y + dir.y * 2.5 + rand(-1.2, 1.2), z: ch.z + dir.z * 2.5 + rand(-1.2, 1.2), vx: -dir.x * sp * 0.25, vy: -dir.y * sp * 0.25, vz: -dir.z * sp * 0.25, life: rand(0.15, 0.3), s0: rand(3, 5) * (0.6 + k), s1: 0.5, c0: [2.2, 1.6, 0.9, 0.9], c1: [1.4, 0.3, 0.2, 0], g: 0, drag: 0.5, rot: Math.random() * 6, rv: 2, cell: this.cell("flame") });
      if (F.heat <= 0) { F.heat = 0.12; this.ring(ch.clone().addScaledVector(dir, 3), { color: 0xffa060, r1: 4 + k * 4, normal: dir.clone(), dur: 0.25, width: 0.12 }); }
      if (f.isPlayer) this.distort = Math.max(this.distort, 0.25 * k);
    }
    if (((sp > 72 && F.prev <= 72) || (sp > 170 && F.prev <= 170)) && F.boomCd <= 0) { // sonic boom
      F.boomCd = 1.2; const dir = _v4.copy(f.vel).normalize();
      this.ring(ch.clone(), { color: 0xffffff, r1: 11, normal: dir.clone(), dur: 0.45, width: 0.12 });
      this.ring(ch.clone().addScaledVector(dir, -4), { color: c.getHex(), r1: 7, normal: dir.clone(), dur: 0.35 });
      this.flip("wheel", ch.clone(), { size: 9, tint: 0xffffff, bright: 1, flat: dir.clone(), dur: 0.35 });
      this.burst({ pos: ch, n: 20, cell: "smoke", alpha: true, color: 0xcfd0e8, color2: 0x505070, ring: 0.1, speed: [10, 20], size: [2, 5], life: [0.3, 0.6], a0: 0.45 });
      this.distort = Math.max(this.distort, 0.5); f.game.sfx3("sonic", ch);
    }
    F.prev = sp;
    if (alt < 16 && sp > 26) { // skimming the ground: spray + ripples
      F.skim -= dt; const gy = p.y - alt;
      if (F.skim <= 0) { F.skim = 0.04 / Math.max(0.4, this.q);
        const gp = _v4.set(p.x, gy + 0.4, p.z);
        this.alpha.spawn({ x: gp.x + rand(-2, 2), y: gp.y, z: gp.z + rand(-2, 2), vx: -f.vel.z * rand(-0.25, 0.25) - f.vel.x * 0.1, vy: rand(3, 9) * (1 - alt / 16), vz: f.vel.x * rand(-0.25, 0.25) - f.vel.z * 0.1, life: rand(0.5, 0.9), s0: rand(2, 3.5), s1: rand(5, 8), c0: [0.55, 0.55, 0.7, 0.55 * (1 - alt / 16)], c1: [0.2, 0.2, 0.3, 0], g: -0.5, drag: 1.4, rot: Math.random() * 6, rv: rand(-0.5, 0.5), cell: this.cell("smoke") });
        if (Math.random() < 0.08) this.ring(gp.clone(), { color: c.getHex(), r1: 6, dur: 0.5, width: 0.08, bright: 0.9 });
        if (Math.random() < 0.05 && alt < 6) this.rocksBurst(gp, 2, 9);
      }
    }
    if (sp < 18) { // hovering: soft energy rings below the feet
      F.ring -= dt;
      if (F.ring <= 0) { F.ring = 0.55;
        this.ring(_v4.set(p.x, p.y - 0.4, p.z).clone(), { color: c.getHex(), r1: 4.5, dur: 0.6, width: 0.1, bright: 1 });
        if (alt < 12) this.burst({ pos: _v4.set(p.x, p.y - alt + 0.3, p.z), n: 6, cell: "smoke", alpha: true, color: 0x8a86a0, ring: 0.05, speed: [4, 8], size: [2, 4], life: [0.4, 0.7], a0: 0.35 * (1 - alt / 12) });
      }
      if (Math.random() < dt * 12 * this.q) this.add.spawn({ x: p.x + rand(-1.2, 1.2), y: p.y + rand(0, 1), z: p.z + rand(-1.2, 1.2), vx: 0, vy: -rand(4, 8), vz: 0, life: 0.35, s0: 0.5, s1: 0.1, c0: [c.r * 2, c.g * 2, c.b * 2, 0.8], c1: [c.r, c.g, c.b, 0], g: 0, drag: 0, rot: 0, rv: 0, cell: this.cell("circle") });
    }
  }

  // small dust puffs for footsteps, jumps and landings
  dust(p, n = 3, size = 1, a = 0.4) { this.burst({ pos: p, n, cell: "smoke", alpha: true, color: 0x8a86a0, color2: 0x3a3650, ring: 0.15, speed: [1.5 * size, 4 * size], size: [1 * size, 2.4 * size], life: [0.35, 0.6], a0: a, flatR: true }); }

  // big-hit helpers
  impact(pos, color = 0xffffff, heavy = false) {
    if (heavy) {
      this.flip("bighit", pos, { size: 9, tint: color, bright: 1.25 });
      this.flip("smallhit", pos, { size: 6, bright: 1.4 });
      this.burst({ pos, n: 22, cell: "spark", color: 0xffffff, color2: color, speed: [10, 26], life: [0.15, 0.35], size: [2.2, 0.4], bright: 2 });
      this.burst({ pos, n: 10, cell: "star", color, speed: [4, 12], life: [0.2, 0.45], size: [2.5, 0.2], bright: 2 });
      this.burst({ pos, n: 6, cell: "slash", color: 0xffffff, color2: color, speed: [0, 2], size: [7, 5], life: [0.08, 0.16], bright: 2, spin: 0 });
      this.ring(pos.clone(), { color, r1: 7, dur: 0.3, width: 0.1, normal: this.camera.getWorldDirection(new THREE.Vector3()).negate() });
      this.shake = Math.max(this.shake, 0.9); this.hitstop = Math.max(this.hitstop, 0.075); this.light(pos, color, 60, 0.2);
    } else {
      this.flip("impact", pos, { size: 4.5, tint: color, bright: 1.5 });
      this.burst({ pos, n: 7, cell: "star8", color: 0xffffff, color2: color, speed: [6, 14], life: [0.1, 0.25], size: [1.6, 0.3], bright: 1.6 });
      this.shake = Math.max(this.shake, 0.25); this.hitstop = Math.max(this.hitstop, 0.03);
    }
  }
  kaboom(pos, size = 10) { this.flip("kaboom", pos, { size, normal: true, bright: 1, dur: 0.9 }); }

  update(dt) {
    const real = dt, slow = dt * (this.timeScale ?? 1); // sparks and lightning hang in the air during a frozen second
    const camQ = this.camera.quaternion;
    for (let i = this.flips.length - 1; i >= 0; i--) {
      const f = this.flips[i]; f.t += dt;
      const u = f.mat.uniforms, p = f.t / f.dur;
      if (f.follow) { f.mesh.position.copy(f.follow.pos ?? f.follow.position); if (f.off) f.mesh.position.add(f.off); }
      if (f.loop) { u.uFrame.value = (f.t / f.dur * f.n) % f.n; if (f.life && f.t > f.life) { u.uOpacity.value -= dt * 4; if (u.uOpacity.value <= 0) { this.freeFlip(f); this.flips.splice(i, 1); } } continue; }
      if (p >= 1) { this.freeFlip(f); this.flips.splice(i, 1); continue; }
      u.uFrame.value = Math.min(f.n - 1, p * f.n);
      if (f.grow) u.uScale.value.multiplyScalar(1 + f.grow * dt);
      if (p > 1 - f.fade) u.uOpacity.value = Math.max(0, (1 - p) / f.fade);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.t += dt; const p = r.t / r.dur;
      if (p >= 1) { this.scene.remove(r.mesh); r.mesh.material.dispose(); this.rings.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - p, 3); r.mesh.scale.setScalar((r.r0 + (r.r1 - r.r0) * e) * 2);
      r.mesh.material.uniforms.uOpacity.value = 1 - p; r.mesh.material.uniforms.uWidth.value = 0.22 * (1 - p) + 0.03;
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i]; b.t += slow;
      if (b.t >= b.dur) { this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); this.bolts.splice(i, 1); continue; }
      b.mesh.material.opacity = 1 - b.t / b.dur;
    }
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i]; g.t += dt;
      if (g.t >= g.dur) { this.scene.remove(g.group); g.mat.dispose(); this.ghosts.splice(i, 1); continue; }
      g.mat.opacity = g.op * (1 - g.t / g.dur);
    }
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i]; d.t += dt;
      if (d.t >= d.dur) { this.scene.remove(d.mesh); d.mesh.material.dispose(); this.decals.splice(i, 1); continue; }
      if (d.t > d.dur - 2) d.mesh.material.opacity = (d.dur - d.t) / 2;
    }
    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i]; l.t += dt;
      if (l.t >= l.dur) { this.scene.remove(l.l); l.l.dispose(); this.lights.splice(i, 1); continue; }
      l.l.intensity = l.i0 * (1 - l.t / l.dur);
    }
    if (this.rocks) {
      const R = this.rockData; let n = 0;
      for (let i = R.length - 1; i >= 0; i--) {
        const r = R[i]; r.life += dt;
        if (r.life > r.ml) { R.splice(i, 1); continue; }
        r.v.y -= 55 * dt; r.p.addScaledVector(r.v, dt);
        const gy = this.world.height(r.p.x, r.p.z) + 0.25 * r.sc;
        if (r.p.y < gy) { r.p.y = gy; r.v.y *= -0.3; r.v.x *= 0.6; r.v.z *= 0.6; r.rv *= 0.6; }
        r.r.x += r.rv * dt; r.r.y += r.rv * 0.7 * dt;
        const s = r.sc * Math.min(1, (r.ml - r.life) * 2);
        _q.setFromEuler(r.r); _m.compose(r.p, _q, _v.set(s, s, s));
        this.rocks.setMatrixAt(n++, _m);
      }
      this.rocks.count = n; this.rocks.instanceMatrix.needsUpdate = true;
    }
    if (this.add) { this.add.update(slow); this.alpha.update(slow); }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i]; b.t += dt; const p = b.t / b.dur;
      if (p >= 1) { this.scene.remove(b.mesh); b.mesh.material.dispose(); this.beams.splice(i, 1); continue; }
      const r = b.r * (1 - p * 0.85); b.mesh.scale.x = b.mesh.scale.z = r; b.mesh.material.uniforms.uO.value = 1 - p * p;
    }
    this.impactT = Math.max(0, this.impactT - dt); this.impactCd = Math.max(0, this.impactCd - dt);
    this.shake = Math.max(0, this.shake - dt * 2.8);
    this.flash = Math.max(0, this.flash - dt * 5);
    this.distort = Math.max(0, this.distort - dt * 2.2);
    this.fovKick *= Math.max(0, 1 - dt * 6);
  }

  setPixelScale(h) { if (this.add) { this.add.mat.uniforms.uScale.value = h * 0.72; this.alpha.mat.uniforms.uScale.value = h * 0.72; } }

  clear() {
    this.flips.forEach((f) => this.freeFlip(f)); this.flips = [];
    this.rings.forEach((r) => { this.scene.remove(r.mesh); r.mesh.material.dispose(); }); this.rings = [];
    this.bolts.forEach((b) => { this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); }); this.bolts = [];
    this.ghosts.forEach((g) => { this.scene.remove(g.group); g.mat.dispose(); }); this.ghosts = [];
    this.decals.forEach((d) => { this.scene.remove(d.mesh); d.mesh.material.dispose(); }); this.decals = [];
    this.lights.forEach((l) => { this.scene.remove(l.l); l.l.dispose(); }); this.lights = [];
    this.beams.forEach((b) => { this.scene.remove(b.mesh); b.mesh.material.dispose(); }); this.beams = [];
    this.rockData = []; if (this.add) { this.add.clear(); this.alpha.clear(); }
  }
}
