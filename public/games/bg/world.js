// Neon Battlegrounds — the world: map loading per graphics mode, terrain height, sky, lights.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { asset } from "./config.js";

const BASE = "assets/bg/map/";
export const S = 2.5; // the whole map is scaled up 2.5x
export const GROUND = -9.9 * S;
export const LIMIT = 585 * S; // the whole map is playable (map spans ±594 before scaling)
const _mc = new THREE.Color();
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
    this.time = 0;
  }

  async loadHeight() {
    const [meta, buf] = await Promise.all([
      fetch(asset(BASE + "height.json")).then((r) => r.json()),
      fetch(asset(BASE + "height.bin")).then((r) => r.arrayBuffer()),
    ]);
    const u = new Uint16Array(buf), f = new Float32Array(u.length);
    for (let i = 0; i < u.length; i++) f[i] = u[i] / 100 - 10;
    this.h = f; this.meta = meta;
  }

  // terrain height at x,z (bilinear on the mountain heightmap, flat ground elsewhere)
  height(x, z) {
    const m = this.meta;
    if (!m) return GROUND;
    const fx = (x / S - m.X0) / m.CS, fz = (z / S - m.Z0) / m.CS;
    if (fx < 0 || fz < 0 || fx >= m.NX - 1 || fz >= m.NZ - 1) return GROUND;
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j, NX = m.NX, h = this.h;
    const a = h[j * NX + i], b = h[j * NX + i + 1], c = h[(j + 1) * NX + i], d = h[(j + 1) * NX + i + 1];
    return Math.max(GROUND, ((a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz) * S);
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
      if (n === "lambert3") { // the floating light bars
        o.material = new THREE.MeshBasicMaterial({ color: 0xffffff });
        o.material.color.setRGB(2.2, 2.4, 3.0); // over-bright so bloom catches it
        o.userData.base = o.material.color.clone();
        this.bars.push(o);
      } else if (n === "lambert1") { // mountains: no UVs/normals after simplifying, so flat-shade them
        o.geometry.computeVertexNormals();
        o.material = new THREE.MeshStandardMaterial({ color: 0x434a68, roughness: 0.9, metalness: 0.05, flatShading: true, side: THREE.DoubleSide }); // some mountain faces point inward
        o.userData.terrain = true;
      } else if (n === "lambert2") { // ground plane keeps its detail maps
        const m = o.material; m.side = THREE.DoubleSide;
        m.color.set(0x2c3150); m.roughness = 1; m.metalness = 0; m.roughnessMap = null; m.metalnessMap = null; m.needsUpdate = true;
        o.userData.terrain = true;
      }
      o.matrixAutoUpdate = false; o.updateMatrix();
    });
    this.map.scale.setScalar(S);
    this.root.add(this.map);
    if (!this.floor) { // endless floor around the map so there's no edge on the horizon
      this.floor = new THREE.Mesh(new THREE.CircleGeometry(14000, 64), new THREE.MeshStandardMaterial({ color: 0x2c3150, roughness: 1, metalness: 0 }));
      this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = GROUND - 0.35; this.floor.userData.terrain = true;
      this.root.add(this.floor);
    }
    this.applyGfx(gfx);
  }

  applyGfx(gfx) {
    if (!this.map) return;
    this.map.traverse((o) => { if (o.isMesh && o.userData.terrain) { o.receiveShadow = !!gfx.shadows; o.castShadow = false; } });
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
      const s = moon.shadow.camera; s.left = -60; s.right = 60; s.top = 60; s.bottom = -60; s.near = 10; s.far = 600;
      moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.6;
    }
    this.moon = moon;
    this.lights = [hemi, moon, rim];
    this.lights.forEach((l) => this.scene.add(l));
    this.scene.add(moon.target);
    this.scene.fog = new THREE.Fog(0x2a1a55, 120, gfx.fog);
  }

  // keep the shadow camera centred on the player so shadows stay sharp everywhere on the big map
  follow(p) {
    if (!this.moon) return;
    this.moon.target.position.copy(p);
    this.moon.position.set(p.x - 120, p.y + 220, p.z + 140);
  }

  update(dt, mood = 0) {
    this.time += dt;
    const t = this.time;
    for (let i = 0; i < this.bars.length; i++) {
      const b = this.bars[i], k = 0.85 + 0.15 * Math.sin(t * 1.7 + i * 0.9);
      b.material.color.copy(b.userData.base).multiplyScalar(k);
    }
    if (this.sky) { const u = this.sky.material.uniforms; if (mood >= 0) { u.tint.value.setRGB(mood * 0.12, 0, mood * 0.02); u.dark.value = 0; } else { u.tint.value.setRGB(-mood * 0.03, 0, -mood * 0.06); u.dark.value = -mood * 0.85; } }
    if (this.scene.fog) this.scene.fog.color.copy(this.fogBase || (this.fogBase = new THREE.Color(0x2a1a55))).multiplyScalar(mood < 0 ? 1 + mood * 0.8 : 1).add(_mc.setRGB(Math.max(0, mood) * 0.03, 0, 0));
  }
}
