// Neon Battlegrounds — the world: map loading per graphics mode, terrain height, sky, lights.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { asset } from "./config.js";
import { Terrain } from "./terrain.js";

const BASE = "assets/bg/map/";
export const S = 2.5; // the whole map is scaled up 2.5x
export const GROUND = -9.9 * S;
export const LIMIT = 585 * S; // the whole map is playable (map spans ±594 before scaling)
const _mc = new THREE.Color();
const STRETCH = 1.45, MASS_R = 58, MASS_P = 1.1, MASS_H = 600, RIDGE_K = 2.6, CRAG = 0.3; // mountain shape (raw map units)
export const ARENA = new THREE.Vector3(-212 * S, GROUND, 0); // flat field under the light bars

export class World {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.h = null; this.meta = null;
    this.mapName = null; this.map = null;
    this.bars = [];
    this.loader = new GLTFLoader();
    this.loader.setMeshoptDecoder(MeshoptDecoder);
    this.time = 0; this.S = S;
    this.terrain = new Terrain(this); this.rays = [];
  }

  async loadHeight() {
    const [meta, buf] = await Promise.all([
      fetch(asset(BASE + "height.json")).then((r) => r.json()),
      fetch(asset(BASE + "height.bin")).then((r) => r.arrayBuffer()),
    ]);
    const u = new Uint16Array(buf), f = new Float32Array(u.length);
    for (let i = 0; i < u.length; i++) f[i] = u[i] / 100 - 10;
    // grow the grid so the arena and a margin around the mountains are carvable terrain too
    // the mountain range is stretched STRETCH times wider (east, north and south; the arena side stays put)
    const M = { X0: -340, Z0: -380, NX: 891, NZ: 761, CS: 1, base: meta.base };
    const h = new Float32Array(M.NX * M.NZ).fill(meta.base);
    for (let j = 0; j < M.NZ; j++) for (let i = 0; i < M.NX; i++) {
      const sx = -170 + (M.X0 + i + 170) / STRETCH, sz = (M.Z0 + j) / STRETCH;
      const ox = sx - meta.X0, oz = sz - meta.Z0, i2 = Math.floor(ox), j2 = Math.floor(oz);
      if (i2 < 0 || j2 < 0 || i2 >= meta.NX - 1 || j2 >= meta.NZ - 1) continue;
      const tx = ox - i2, tz = oz - j2, r0 = j2 * meta.NX + i2, r1 = r0 + meta.NX;
      const v = (f[r0] * (1 - tx) + f[r0 + 1] * tx) * (1 - tz) + (f[r1] * (1 - tx) + f[r1 + 1] * tx) * tz;
      h[j * M.NX + i] = Math.max(meta.base, v);
    }
    // The original mountains end in sheer "curtain" walls. Turn every cliff steeper than ~50° into
    // natural foothills (cone dilation with a noisy slope), then soften the new slopes.
    const NX = M.NX, NZ = M.NZ, raised = new Uint8Array(h.length), R2 = Math.SQRT2;
    const slope = new Float32Array(h.length);
    const nz2 = (x, z) => { const s1 = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s1 - Math.floor(s1); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a2 = nz2(Math.floor(i / 7), Math.floor(j / 7)), b2 = nz2(Math.floor(i / 7) + 1, Math.floor(j / 7)); slope[j * NX + i] = 1.75 * (0.7 + 0.6 * (a2 + (b2 - a2) * ((i % 7) / 7))); }
    const relax = (k, n, d) => { const v = h[n] - slope[k] * d; if (v > h[k]) { h[k] = v; raised[k] = 1; } };
    for (let it = 0; it < 2; it++) {
      for (let j = 1; j < NZ; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; relax(k, k - 1, 1); relax(k, k - NX, 1); relax(k, k - NX - 1, R2); relax(k, k - NX + 1, R2); }
      for (let j = NZ - 2; j >= 0; j--) for (let i = NX - 2; i > 0; i--) { const k = j * NX + i; relax(k, k + 1, 1); relax(k, k + NX, 1); relax(k, k + NX + 1, R2); relax(k, k + NX - 1, R2); }
    }
    for (let pass = 0; pass < 2; pass++) { const c = h.slice(); for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = j * NX + i; if (!raised[k] && !raised[k - 1] && !raised[k + 1]) continue; h[k] = (c[k] * 4 + c[k - 1] + c[k + 1] + c[k - NX] + c[k + NX]) / 8; } }
    // Real-mountain scale: a broad mountain mass (a very wide blur of the original range) lifts the whole
    // range up, the original ridges ride on top of it, and craggy ridged noise breaks up the slopes.
    // The flat field on the west side (the light-bar arena) stays flat.
    const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
      const a3 = nz2(xi, zi), b3 = nz2(xi + 1, zi), c3 = nz2(xi, zi + 1), d3 = nz2(xi + 1, zi + 1); return (a3 + (b3 - a3) * u) * (1 - v) + (c3 + (d3 - c3) * u) * v; };
    const ridged = (x, z) => { let sum = 0, amp = 0.5, f = 1; for (let o = 0; o < 4; o++) { const r1 = 1 - Math.abs(vn(x * f, z * f) * 2 - 1); sum += r1 * r1 * amp; f *= 2.07; amp *= 0.5; } return sum; };
    const blur = (src, R) => { // 3 box passes each way ~ gaussian
      let a4 = src.slice(), b4 = new Float32Array(src.length);
      for (let pass = 0; pass < 3; pass++) {
        for (let j = 0; j < NZ; j++) { let acc = 0; const r0 = j * NX; for (let i = -R; i <= R; i++) acc += a4[r0 + Math.min(NX - 1, Math.max(0, i))];
          for (let i = 0; i < NX; i++) { b4[r0 + i] = acc / (2 * R + 1); acc += a4[r0 + Math.min(NX - 1, i + R + 1)] - a4[r0 + Math.max(0, i - R)]; } }
        for (let i = 0; i < NX; i++) { let acc = 0; for (let j = -R; j <= R; j++) acc += b4[Math.min(NZ - 1, Math.max(0, j)) * NX + i];
          for (let j = 0; j < NZ; j++) { a4[j * NX + i] = acc / (2 * R + 1); acc += b4[Math.min(NZ - 1, j + R + 1) * NX + i] - b4[Math.max(0, j - R) * NX + i]; } }
      }
      return a4;
    };
    const raw0 = new Float32Array(h.length); for (let k = 0; k < h.length; k++) raw0[k] = Math.max(0, h[k] - meta.base);
    const d0 = blur(raw0, 1); // take the hard edge off the old cliffs before they get scaled up
    const mass = blur(d0, MASS_R); let mmax = 0; for (let k = 0; k < h.length; k++) mmax = Math.max(mmax, mass[k]);
    for (let k = 0; k < h.length; k++) {
      const i = k % NX, j = (k / NX) | 0, x = M.X0 + i;
      const ax = x + 212, az = M.Z0 + j, ad = Math.hypot(ax, az * 0.8); // keep the light-bar arena flat
      const keep = Math.min(1, Math.max(0, (ad - 70) / 90)); const west = keep * keep * (3 - 2 * keep);
      const m = Math.pow(mass[k] / mmax, MASS_P) * west;
      let d = d0[k] * RIDGE_K * (0.35 + 0.65 * west) + m * MASS_H;
      const crag = (ridged(i / 110, j / 110) - 0.42) * CRAG * Math.min(1, m * 1.6);
      d = Math.max(0, d * (1 + crag));
      h[k] = meta.base + d;
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const d = Math.min(i, NX - 1 - i, j, NZ - 1 - j); if (d < 28) { const k = j * NX + i, t = Math.max(0, (d - 3) / 25); h[k] = meta.base + (h[k] - meta.base) * t * t * (3 - 2 * t); } }
    this.h = h; this.h0 = h.slice(); this.dmg = new Float32Array(h.length); this.meta = M; this.mod = null;
  }

  // ---------- destruction ----------
  _touch(i0, i1, j0, j1) {
    this.terrain.update(i0, i1, j0, j1);
    const m = this.mod; this.mod = m ? [Math.min(m[0], i0), Math.max(m[1], i1), Math.min(m[2], j0), Math.max(m[3], j1)] : [i0, i1, j0, j1];
  }
  _cells(x, z, r) {
    const m = this.meta, cx = x / S - m.X0, cz = z / S - m.Z0, rc = r / S;
    return { m, cx, cz, rc, i0: Math.max(3, Math.floor(cx - rc)), i1: Math.min(m.NX - 4, Math.ceil(cx + rc)), j0: Math.max(3, Math.floor(cz - rc)), j1: Math.min(m.NZ - 4, Math.ceil(cz + rc)) };
  }
  // blast a bowl-shaped crater (world units). Returns how much ground was removed.
  deform(x, z, r, depth, rim = true) {
    const { m, cx, cz, rc, i0, i1, j0, j1 } = this._cells(x, z, r * 1.25);
    if (i1 < i0 || j1 < j0) return 0;
    if (this.onEdit) this.onEdit(["d", x, z, r, depth, rim ? 1 : 0]);
    const d = depth / S, minH = m.base - 10, h = this.h, dm = this.dmg; let removed = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dd = Math.hypot(i - cx, j - cz) / (r / S), k = j * m.NX + i;
      if (dd < 1) { const f = (1 - dd * dd) ** 2, nh = Math.max(minH, h[k] - d * f); removed += h[k] - nh; h[k] = nh; dm[k] = Math.min(1, dm[k] + f * 0.9); }
      else if (rim && dd < 1.25) h[k] += d * 0.16 * (1 - Math.abs(dd - 1.08) / 0.17) * (dd > 0.91 ? 1 : 0);
    }
    this._touch(i0, i1, j0, j1);
    return removed * S;
  }
  // cut the ground down to a height (fliers and hard-thrown fighters plow trenches through mountains)
  carveTo(x, z, r, y) {
    const { m, cx, cz, i0, i1, j0, j1 } = this._cells(x, z, r);
    if (i1 < i0 || j1 < j0) return 0;
    const t = y / S, h = this.h, dm = this.dmg; let removed = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dd = Math.hypot(i - cx, j - cz) / (r / S), k = j * m.NX + i; if (dd >= 1) continue;
      const lim = t + (dd > 0.6 ? (dd - 0.6) * 2.5 * (r / S) : 0);
      if (h[k] > lim) { removed += h[k] - lim; h[k] = Math.max(m.base - 10, lim); dm[k] = Math.min(1, dm[k] + 0.6); }
    }
    if (removed > 0) { this._touch(i0, i1, j0, j1); if (this.onEdit) this.onEdit(["v", x, z, r, y]); }
    return removed * S;
  }
  resetTerrain() {
    if (!this.mod) return;
    const [i0, i1, j0, j1] = this.mod, NX = this.meta.NX;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NX + i; this.h[k] = this.h0[k]; this.dmg[k] = 0; }
    this.mod = null; this.terrain.update(i0, i1, j0, j1);
  }

  // terrain height at x,z (bilinear on the mountain heightmap, flat ground elsewhere)
  height(x, z) {
    const m = this.meta;
    if (!m) return GROUND;
    const fx = (x / S - m.X0) / m.CS, fz = (z / S - m.Z0) / m.CS;
    if (fx < 0 || fz < 0 || fx >= m.NX - 1 || fz >= m.NZ - 1) return GROUND;
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j, NX = m.NX, h = this.h;
    const a = h[j * NX + i], b = h[j * NX + i + 1], c = h[(j + 1) * NX + i], d = h[(j + 1) * NX + i + 1];
    return ((a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz) * S; // can go below ground level inside craters
  }

  normal(x, z, out = new THREE.Vector3()) {
    const e = 1.2 * S;
    return out.set(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize();
  }

  // find a flat open spot near (cx,cz)
  flatSpot(cx, cz, r = 60, rnd = Math.random) {
    for (let k = 0; k < 60; k++) {
      const a = rnd() * Math.PI * 2, d = rnd() * r;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      let ok = true;
      for (let q = 0; q < 8 && ok; q++) if (this.height(x + Math.cos(q * 0.785) * 6, z + Math.sin(q * 0.785) * 6) > GROUND + 0.6) ok = false;
      if (ok) return new THREE.Vector3(x, GROUND, z);
    }
    return new THREE.Vector3(cx, this.height(cx, cz), cz);
  }

  async loadMap(name, gfx, onProgress) {
    if (this.mapName === name && this.map) { this.applyGfx(gfx); return; }
    const gltf = await new Promise((res, rej) => this.loader.load(asset(BASE + name + ".glb"), res, (e) => onProgress && e.total && onProgress(e.loaded / e.total), rej));
    if (this.map) { this.root.remove(this.map); this.map.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); }); }
    this.map = gltf.scene; this.mapName = name; this.bars = [];
    this.map.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name;
      o.visible = false; // the floating light bars are gone; mountains + ground are rebuilt as destructible terrain (terrain.js)
      o.matrixAutoUpdate = false; o.updateMatrix();
    });
    this.map.scale.setScalar(S);
    this.root.add(this.map);
    this.map.updateMatrixWorld(true);
    this.applyGfx(gfx);
  }

  applyGfx(gfx) {
    if (!this.map) return;
    if (this.terrain.gfx !== gfx) this.terrain.build(gfx);
    this.buildRays(gfx);
  }

  // soft light shafts under the floating light bars (Ultra and above)
  buildRays(gfx) {
    this.rays.forEach((r) => { this.root.remove(r); r.material.dispose(); }); this.rays = [];
    if (!gfx.rays) return;
    if (!this.rayGeo) this.rayGeo = new THREE.CylinderGeometry(2.5, 30, 1, 24, 1, true);
    for (const b of this.bars) {
      const box = new THREE.Box3().setFromObject(b), c = box.getCenter(new THREE.Vector3()), top = box.min.y, gy = this.height(c.x, c.z), h = top - gy;
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
        uniforms: { uO: { value: 0.09 } }, vertexShader: "varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }",
        fragmentShader: "uniform float uO; varying vec2 vUv; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float a = uO * e * (0.25 + 0.75*vUv.y); gl_FragColor = vec4(vec3(0.75,0.8,1.0), a); }" });
      const m = new THREE.Mesh(this.rayGeo, mat);
      m.position.set(c.x, gy + h / 2, c.z); m.scale.set(1, h, 1); m.layers.set(1); m.renderOrder = 4; m.userData.bar = b;
      this.root.add(m); this.rays.push(m);
    }
  }

  buildSky(gfx) {
    if (this.sky) { this.scene.remove(this.sky); this.sky.geometry.dispose(); this.sky.material.dispose(); }
    if (this.stars) { this.scene.remove(this.stars); this.stars.geometry.dispose(); this.stars.material.dispose(); }
    const sky = new THREE.Mesh(new THREE.SphereGeometry(5200, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x05040f) }, mid: { value: new THREE.Color(0x1a1240) }, low: { value: new THREE.Color(0x2a1a55) }, tint: { value: new THREE.Color(0, 0, 0) }, dark: { value: 0 } },
      vertexShader: "varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform vec3 top,mid,low,tint; uniform float dark; varying vec3 vp; void main(){ float y=vp.y; vec3 c = y>0.08? mix(mid,top,smoothstep(0.08,0.6,y)) : mix(low,mid,smoothstep(-0.1,0.08,y)); gl_FragColor=vec4(c*(1.-dark)+tint,1.); }",
    }));
    sky.renderOrder = -10; sky.frustumCulled = false;
    this.sky = sky; this.scene.add(sky);
    const n = gfx.stars, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, y = Math.abs(u) * 0.95 + 0.05, r = Math.sqrt(1 - y * y);
      p.set([Math.cos(a) * r * 4900, y * 4900, Math.sin(a) * r * 4900], i * 3);
      const b = 0.5 + Math.random() * 0.8; c.set([b, b, b * (1.1 + Math.random() * 0.3)], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    this.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
    this.stars.frustumCulled = false; this.stars.renderOrder = -9;
    this.scene.add(this.stars);
  }

  buildLights(gfx) {
    if (this.lights) this.lights.forEach((l) => { this.scene.remove(l); if (l.target) this.scene.remove(l.target); if (l.dispose) l.dispose(); });
    const hemi = new THREE.HemisphereLight(0x9a8cff, 0x2a2245, 2.4);
    const moon = new THREE.DirectionalLight(0xd0dcff, 3.4);
    moon.position.set(-120, 220, 140);
    const rim = new THREE.DirectionalLight(0xff5ab8, 1.3);
    rim.position.set(160, 60, -200);
    if (gfx.shadows) {
      moon.castShadow = true;
      moon.shadow.mapSize.set(gfx.shadows, gfx.shadows);
      const A = gfx.shadowArea || 70, s = moon.shadow.camera; s.left = -A; s.right = A; s.top = A; s.bottom = -A; s.near = 10; s.far = 4200;
      moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.6;
    }
    this.moon = moon;
    this.lights = [hemi, moon, rim];
    this.lights.forEach((l) => this.scene.add(l));
    this.scene.add(moon.target);
    this.scene.fog = new THREE.Fog(0x2a1a55, 300, gfx.fog);
  }

  // keep the shadow camera centred on the player so shadows stay sharp everywhere on the big map
  follow(p) {
    if (!this.moon) return;
    this.moon.target.position.copy(p);
    if (this.lightDir) this.moon.position.copy(p).addScaledVector(this.lightDir, 1900); // from the sun by day, the moon by night (fun.js)
    else this.moon.position.set(p.x - 800, p.y + 1520, p.z + 960); // far enough up that the tallest peaks still cast shadows
  }

  update(dt, mood = 0) {
    this.time += dt;
    const t = this.time;
    for (let i = 0; i < this.bars.length; i++) {
      const b = this.bars[i], k = 0.85 + 0.15 * Math.sin(t * 1.7 + i * 0.9);
      b.material.color.copy(b.userData.base).multiplyScalar(k);
    }
    for (const r of this.rays) r.visible = r.userData.bar.visible;
    if (this.sky) { const u = this.sky.material.uniforms; if (mood >= 0) { u.tint.value.setRGB(mood * 0.12, 0, mood * 0.02); u.dark.value = 0; } else { u.tint.value.setRGB(-mood * 0.03, 0, -mood * 0.06); u.dark.value = -mood * 0.85; } }
    if (this.scene.fog) this.scene.fog.color.copy(this.fogBase || (this.fogBase = new THREE.Color(0x2a1a55))).multiplyScalar(mood < 0 ? 1 + mood * 0.8 : 1).add(_mc.setRGB(Math.max(0, mood) * 0.03, 0, 0));
  }
}
