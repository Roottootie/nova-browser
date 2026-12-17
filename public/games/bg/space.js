// Neon Battlegrounds — the sky above the map: clouds, thinning atmosphere, and space
// (galaxy backdrop, the planet curving away below, an asteroid field you can smash),
// plus the Moon (you can land on it) and a black hole far out in deep space.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { asset } from "./config.js";
import { GROUND, LIMIT } from "./world.js";
import { JADE, buildJade, tickJade, jadeGround, nearJade } from "./jade.js";
export { JADE };
import { Cosmos } from "./cosmos.js";

export const CLOUD_Y = 1050, THIN_Y = 700, SPACE_Y = 2800, CEILING = 7000;
// The City Planet: a dark little world with a whole city on top, ~3x as far from Earth as the black hole.
// Planet: "This Side of Moon - Day 26 #3DInktober2019-Dark" by MMKH (CC BY 4.0); city: "Modular City" by re1monsen (CC BY 4.0).
export const CITY = { c: new THREE.Vector3(424000, 196000, 476000), r: 6000, scale: 90, plat: 2180 };
export const MAX_ALT = 1200000, BOUND_Y = 1200; // the map's edge walls only apply below BOUND_Y
const R = 9000; // planet radius
export const EARTH_C = new THREE.Vector3(0, GROUND - R - 1.5, 0);
// "Moon" by Nestaeric (CC BY 4.0); the black hole is "Theia Prime F - The Black Hole" by ADITYA 3D (CC BY 4.0)
export const MOON = { c: new THREE.Vector3(24120, 14357, -18496), r: 4500 };
export const BH = { c: new THREE.Vector3(-121000, 55000, -176000), s: 8, horizon: 1450, pull: 13000 };

// the Moon: lit only by the sun (not the map's purple light), with its bump map for crater detail
const MOON_VS = "varying vec3 vN, vWP, vOP; varying vec2 vUv; void main(){ vUv = uv; vOP = position; vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }";
const MOON_FS = `
uniform sampler2D uMap, uNrm; uniform vec3 uSun; uniform float uNS, uHasN, uR;
varying vec3 vN, vWP, vOP; varying vec2 vUv;
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm3(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += n3(p) * a; p *= 2.13; a *= .5; } return s; }
// close-up detail: bumpy regolith that fades in as you get near
vec3 bump(vec3 p, vec3 N, vec2 dH){ vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); return normalize(abs(det) * N - sign(det) * (dH.x * r1 + dH.y * r2)); }
vec3 perturb(vec3 N, vec3 p, vec2 uv, vec3 m){
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B)), k = det == 0. ? 0. : inversesqrt(det);
  return normalize(T * (m.x * k) + B * (m.y * k) + N * m.z);
}
void main(){
  vec3 N = normalize(vN);
  float near = 1. - smoothstep(500., 6000., length(vWP - cameraPosition));
  if (uHasN > .5) { vec3 m = texture2D(uNrm, vUv).xyz * 2. - 1.; m.xy *= uNS * (1. - near * .85); N = perturb(N, vWP, vUv, m); }
  vec3 col = texture2D(uMap, vUv).rgb;
  if (near > 0.) {
    float h = fbm3(vOP * uR / 26.) * .7 + fbm3(vOP * uR / 4.) * .3;
    N = bump(vWP, N, vec2(dFdx(h), dFdy(h)) * 9. * near);
    col = mix(col, vec3(.26), near * .85); // the texture's pieces don't line up up close: fade to plain regolith
    col *= mix(1., .7 + .6 * h, near);
  }
  float d = max(dot(N, uSun), 0.), rim = smoothstep(-.2, .15, dot(normalize(vN), uSun));
  gl_FragColor = vec4(col * (d * 1.05 * rim + .018), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Earth textures ("Realistic Earth 8K" by Shady Tex, CC BY 4.0). The 8K set adds 8K clouds to the 4K surface.
export const EARTH = {
  "1k": { day: "earth_1k_day.png", night: "earth_1k_night.png", clouds: "earth_1k_clouds.png", mb: 0.8 },
  "4k": { day: "earth_4k_day.png", night: "earth_4k_night.png", clouds: "earth_4k_clouds.png", mb: 12 },
  "8k": { day: "earth_4k_day.png", night: "earth_4k_night.png", clouds: "earth_8k_clouds.png", mb: 26 },
};
const EARTH_LAT = 34, EARTH_LON = -100; // the spot that sits under the battlefield
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _c = new THREE.Color(), _w = new THREE.Vector3();

// split every triangle and push the points onto a sphere: smooth silhouette, same texture layout
function sphereize(geo, levels) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  let P = g.attributes.position.array, U = g.attributes.uv.array;
  for (let l = 0; l < levels; l++) {
    const n = P.length / 9, NP = new Float32Array(n * 36), NU = new Float32Array(n * 24); let pi = 0, ui = 0;
    for (let t = 0; t < n; t++) {
      const p = (i) => [P[t * 9 + i * 3], P[t * 9 + i * 3 + 1], P[t * 9 + i * 3 + 2]], u = (i) => [U[t * 6 + i * 2], U[t * 6 + i * 2 + 1]];
      const mid = (a, b) => a.map((v, k) => (v + b[k]) / 2);
      const a = p(0), b = p(1), c = p(2), ua = u(0), ub = u(1), uc = u(2), ab = mid(a, b), bc = mid(b, c), ca = mid(c, a), uab = mid(ua, ub), ubc = mid(ub, uc), uca = mid(uc, ua);
      for (const [x, y, z, ux, uy, uz] of [[a, ab, ca, ua, uab, uca], [ab, b, bc, uab, ub, ubc], [ca, bc, c, uca, ubc, uc], [ab, bc, ca, uab, ubc, uca]]) { NP.set(x, pi); NP.set(y, pi + 3); NP.set(z, pi + 6); pi += 9; NU.set(ux, ui); NU.set(uy, ui + 2); NU.set(uz, ui + 4); ui += 6; }
    }
    P = NP; U = NU;
  }
  for (let i = 0; i < P.length; i += 3) { const l = Math.hypot(P[i], P[i + 1], P[i + 2]) || 1; P[i] /= l; P[i + 1] /= l; P[i + 2] /= l; }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(P, 3)); out.setAttribute("normal", new THREE.BufferAttribute(P.slice(), 3)); out.setAttribute("uv", new THREE.BufferAttribute(U, 2));
  return out;
}

const CLOUD_FS = `
uniform float uT, uO; uniform vec3 uCol; varying vec2 vW; varying float vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += n(p) * a; p *= 2.07; a *= .5; } return s; }
void main(){
  vec2 p = vW / 420. + vec2(uT * .004, uT * .002);
  float c = smoothstep(.48, .78, fbm(p) + fbm(p * 3.1 + 7.) * .25);
  float edge = 1. - smoothstep(9000., 16000., vD);
  gl_FragColor = vec4(uCol, c * uO * edge);
}`;
const CLOUD_VS = "varying vec2 vW; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; vD = length(w.xz - cameraPosition.xz); gl_Position = projectionMatrix * viewMatrix * w; }";

const PLANET_VS = "varying vec3 vW, vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }";
const PLANET_FS = `
uniform sampler2D uMap, uDay, uNight; uniform vec4 uBox; uniform vec3 uSun; uniform float uO, uEarth;
varying vec3 vW, vN; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += n(p) * a; p *= 2.1; a *= .5; } return s; }
void main(){
  vec3 N = normalize(vN); float d = dot(N, uSun);
  if (uEarth > .5) {
    vec3 day = texture2D(uDay, vUv).rgb;
    float lit = smoothstep(-.12, .25, d);
    vec3 col = day * (lit * 1.15 + .04);
    vec3 Vh = normalize(cameraPosition - vW);
    col = mix(col, vec3(.35, .6, 1.) * (lit * .9 + .03), pow(1. - max(dot(N, Vh), 0.), 2.5) * .7); // blue haze toward the edge
    vec3 cities = texture2D(uNight, vUv).rgb * vec3(1., .78, .5) * 2.2 * smoothstep(.1, -.2, d);
    vec3 V = normalize(cameraPosition - vW); vec3 H = normalize(uSun + V);
    float ocean = 1. - smoothstep(.08, .22, max(day.r, day.g)); // dark blue = water: add a sun glint
    col += vec3(1., .9, .75) * pow(max(dot(N, H), 0.), 60.) * ocean * lit * .6;
    gl_FragColor = vec4(col + cities, uO);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
  }
  vec2 xz = vW.xz;
  float m = fbm(xz / 1400.), m2 = fbm(xz / 300. + 9.);
  vec3 plains = vec3(0.10, 0.11, 0.2), hills = vec3(0.24, 0.25, 0.38), frost = vec3(0.55, 0.57, 0.78);
  vec3 col = mix(plains, hills, smoothstep(.45, .7, m));
  col = mix(col, frost, smoothstep(.68, .8, m + m2 * .15));
  vec2 uv = (xz - uBox.xy) / (uBox.zw - uBox.xy);
  if (uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.) { vec3 mc = texture2D(uMap, vec2(uv.x, 1. - uv.y)).rgb; float e = min(min(uv.x, 1.-uv.x), min(uv.y, 1.-uv.y)); col = mix(col, mc, smoothstep(0., .04, e)); }
  float l = max(d, 0.) * .85 + .25;
  gl_FragColor = vec4(col * l, uO);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const CLOUDS_FS = `
uniform sampler2D uClouds; uniform vec3 uSun; uniform float uO; varying vec3 vW, vN; varying vec2 vUv;
void main(){
  float c = texture2D(uClouds, vUv).r;
  float d = dot(normalize(vN), uSun), lit = smoothstep(-.15, .3, d);
  gl_FragColor = vec4(vec3(1.) * (lit * .95 + .03), c * .92 * uO);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// thin glowing limb: brightest just above the surface, fading out toward space (and dark on the night side)
const ATMO_FS = `uniform vec3 uCol, uC, uSun; uniform float uO, uR, uRa; varying vec3 vW;
void main(){
  vec3 rd = normalize(vW - cameraPosition), oc = uC - cameraPosition;
  float t = dot(oc, rd); vec3 p = cameraPosition + rd * t; float h = length(p - uC);
  float k = clamp((h - uR) / (uRa - uR), 0., 1.);
  float g = exp(-k * 4.) * (1. - k);
  float lit = smoothstep(-.35, .3, dot(normalize(p - uC), uSun));
  gl_FragColor = vec4(uCol * g * (lit * 1.3 + .05), 1.) * uO;
}`;
const ATMO_VS = "varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }";

export class Space {
  constructor(game) {
    this.cosmos = new Cosmos(this); this.MOON = MOON; this.CITY = CITY;
    this.g = game; this.group = new THREE.Group(); game.scene.add(this.group);
    this.alt = 0; this.inSpace = false; this.rocks = [];
  }

  async load() {
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    try {
      const gl = await new Promise((res, rej) => L.load(asset("assets/bg/space/galaxy.glb"), res, undefined, rej));
      let pts = null; gl.scene.traverse((o) => { if (o.isPoints) pts = o; });
      if (pts) {
        const geo = pts.geometry; geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-c.x, -c.y, -c.z);
        geo.computeBoundingSphere(); const s = 3600 / geo.boundingSphere.radius;
        this.galaxy = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        this.galaxy.scale.setScalar(s); this.galaxy.rotation.set(-1.05, 0.4, 0.5);
        this.galaxy.frustumCulled = false; this.galaxy.renderOrder = -8; this.galaxy.layers.set(1);
        this.group.add(this.galaxy);
      }
    } catch (e) { /* the backdrop is optional */ }
  }

  build(gfx) {
    this.gfx = gfx;
    for (const o of [this.clouds, this.planet, this.atmo, this.dust, this.rockMesh]) if (o) { this.group.remove(o); o.geometry.dispose(); o.material.dispose(); }
    // cloud layer
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(36000, 36000), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uO: { value: 0.55 }, uCol: { value: new THREE.Color(0.55, 0.5, 0.8) } }, vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.clouds.rotation.x = -Math.PI / 2; this.clouds.position.y = CLOUD_Y; this.clouds.renderOrder = 3; this.clouds.layers.set(1);
    this.group.add(this.clouds);
    // the planet you see from space + its glowing atmosphere
    const sun = new THREE.Vector3(-0.42, 0.79, 0.5).normalize(); this.sunDir = sun;
    const E = this.earth;
    this.planet = new THREE.Mesh(new THREE.SphereGeometry(R, 256, 128), new THREE.ShaderMaterial({ uniforms: { uMap: { value: this.mapTex || null }, uDay: { value: E ? E.day : null }, uNight: { value: E ? E.night : null }, uEarth: { value: E ? 1 : 0 }, uBox: { value: new THREE.Vector4() }, uSun: { value: sun }, uO: { value: 1 } }, vertexShader: PLANET_VS, fragmentShader: PLANET_FS, fog: false }));
    this.planet.position.set(0, GROUND - R - 1.5, 0); this.planet.visible = false;
    this.group.add(this.planet);
    this.earthCloud = new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, 192, 96), new THREE.ShaderMaterial({ uniforms: { uClouds: { value: E ? E.clouds : null }, uSun: { value: sun }, uO: { value: 1 } }, vertexShader: PLANET_VS, fragmentShader: CLOUDS_FS, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    this.earthCloud.position.copy(this.planet.position); this.earthCloud.visible = false; this.earthCloud.layers.set(1);
    this.group.add(this.earthCloud);
    this.orientEarth();
    // the sun, visible once the sky turns black
    if (!this.sunTex) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(255,250,230,1)"); gr.addColorStop(0.3, "rgba(255,220,170,.35)"); gr.addColorStop(1, "rgba(255,200,150,0)"); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); this.sunTex = new THREE.CanvasTexture(c); }
    if (this.sun) this.group.remove(this.sun);
    this.sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sunTex, color: new THREE.Color(2, 1.9, 1.7), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.sun.scale.setScalar(1400); this.sun.layers.set(1); this.sun.renderOrder = -7; this.group.add(this.sun);
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 128, 64), new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(0.45, 0.35, 1.0) }, uO: { value: 1 }, uC: { value: this.planet.position.clone() }, uSun: { value: sun }, uR: { value: R }, uRa: { value: R * 1.03 } }, vertexShader: ATMO_VS, fragmentShader: ATMO_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, fog: false }));
    this.atmo.position.copy(this.planet.position); this.atmo.visible = false; this.atmo.layers.set(1);
    if (E) this.atmo.material.uniforms.uCol.value.setRGB(0.3, 0.55, 1.0);
    this.group.add(this.atmo);
    // drifting space dust around the camera (shows your speed)
    const N = Math.round(1500 * Math.max(0.5, gfx.particles)), p = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) p[i] = rand(-300, 300);
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(p, 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0xcfd8ff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    this.dust.frustumCulled = false; this.dust.layers.set(1); this.group.add(this.dust);
    // asteroid field
    const n = gfx.particles >= 1 ? 140 : 80;
    this.rockMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x4a4560, roughness: 0.95, flatShading: true }), n);
    this.rockMesh.frustumCulled = false; this.rockMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const pos = this.rockMesh.geometry.attributes.position; // lumpy rocks
    for (let i = 0; i < pos.count; i++) { _v.fromBufferAttribute(pos, i); const k = 0.8 + Math.abs(Math.sin(_v.x * 3.1 + _v.y * 1.7) * Math.cos(_v.z * 2.3)) * 0.4; pos.setXYZ(i, _v.x * k, _v.y * k * 0.85, _v.z * k); }
    this.rockMesh.geometry.computeVertexNormals();
    this.rocks = [];
    for (let i = 0; i < n; i++) {
      const r = { p: new THREE.Vector3(rand(-LIMIT, LIMIT), rand(SPACE_Y + 300, CEILING - 300), rand(-LIMIT, LIMIT)), s: rand(5, 38) * (Math.random() < 0.08 ? 2.2 : 1), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6))), w: new THREE.Vector3(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2)), v: new THREE.Vector3(rand(-2, 2), rand(-1, 1), rand(-2, 2)), alive: true, t: 0 };
      this.rocks.push(r); this.rockMesh.setColorAt(i, _c.setHSL(0.7 + rand(-0.05, 0.05), 0.12, rand(0.18, 0.32)));
    }
    this.rockMesh.visible = false; this.group.add(this.rockMesh);
  }

  // the Moon: same model at two texture sizes ("1k" or "2k")
  async loadMoon(key) {
    if (this.moonKey === key && this.moon) return;
    this.moonKey = key; const token = (this._moonTok = (this._moonTok || 0) + 1);
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    try {
      const gl = await new Promise((res, rej) => L.load(asset("assets/bg/space/moon_" + key + ".glb"), res, undefined, rej));
      if (token !== this._moonTok) return;
      gl.scene.updateMatrixWorld(true);
      let src = null; gl.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
      const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingSphere(); geo.translate(-geo.boundingSphere.center.x, -geo.boundingSphere.center.y, -geo.boundingSphere.center.z);
      const sm = src.material;
      if (sm.map) sm.map.anisotropy = 8;
      const mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: sm.map }, uNrm: { value: sm.normalMap }, uHasN: { value: sm.normalMap ? 1 : 0 }, uNS: { value: 0.9 }, uR: { value: MOON.r }, uSun: { value: this.sunDir || new THREE.Vector3(-0.42, 0.79, 0.5).normalize() } }, vertexShader: MOON_VS, fragmentShader: MOON_FS, fog: false });
      const mesh = new THREE.Mesh(sphereize(geo, 3), mat); mesh.frustumCulled = false;
      if (this.moon) { this.group.remove(this.moon); this.moon.geometry.dispose(); this.moon.material.dispose(); }
      this.moon = mesh; mesh.rotation.set(0.3, 2.2, 0); this.group.add(mesh);
    } catch (e) { if (token === this._moonTok) this.moonKey = null; }
  }

  async loadBlackHole() {
    if (this.bh || this._bhLoading) return; this._bhLoading = true;
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    try { // "Theia Prime F - The Black Hole" by ADITYA 3D (CC BY 4.0)
      const gl = await new Promise((res, rej) => L.load(asset("assets/bg/space/black_hole.glb"), res, undefined, rej));
      const model = gl.scene; let horizon = null;
      model.traverse((o) => {
        if (!o.isMesh && !o.isPoints) return;
        o.frustumCulled = false;
        const m = o.material; m.fog = false;
        if (o.isPoints) { // disk particles: glowing embers swirling in the disk
          o.material = new THREE.PointsMaterial({ color: new THREE.Color(0.95, 0.42, 0.16), size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
          return;
        }
        if (m.name === "EventHorizon") { horizon = o; m.color.set(0); m.emissive && m.emissive.set(0); m.roughness = 1; m.metalness = 0; }
        if (m.name === "PhotonRing") m.emissiveIntensity = 2.4;
        if (m.name === "AccretionDisk_Emissive") { m.emissiveIntensity = 0.55; m.blending = THREE.AdditiveBlending; m.color.set(0); }
        if (m.transparent) m.depthWrite = false;
      });
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(horizon || model), ctr = box.getCenter(new THREE.Vector3()), rh = (box.max.x - box.min.x) / 2 || 1;
      model.position.sub(ctr);
      const spin = new THREE.Group(); spin.add(model); spin.scale.setScalar(BH.horizon / BH.s / rh); // the black ball is exactly where you get spaghettified
      const bh = new THREE.Group(); bh.add(spin);
      const toEarth = new THREE.Vector3().subVectors(EARTH_C, BH.c).normalize(); // tilt the disk to face travellers coming from Earth
      bh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0).multiplyScalar(0.55).addScaledVector(toEarth, 0.83).normalize());
      if (gl.animations.length) { this.bhMix = new THREE.AnimationMixer(model); for (const c of gl.animations) this.bhMix.clipAction(c).play(); }
      bh.visible = false; this.bhSpin = spin; this.bh = bh; this.group.add(bh);
    } catch (e) { /* stays hidden */ }
    this._bhLoading = false;
  }

  // Earth's rings (and a little planet, Proxima b), from "Proxima Centauri Star System" by ADITYA 3D (CC BY 4.0).
  // Same layout as the model with Earth in place of its red star: the rings sit 20 and 45 Earth-radii out with the
  // model's tilt. That's far past what the camera can see, so each ring dot is pulled in along its line of sight in
  // the vertex shader (the same trick place() uses for the Moon and the black hole): it looks identical, just closer.
  async loadRings() {
    if (this.rings || this._ringsLoading) return; this._ringsLoading = true;
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    try {
      const gl = await new Promise((res, rej) => L.load(asset("assets/bg/space/earth_rings.glb"), res, undefined, rej));
      const find = (n) => gl.scene.getObjectByName(n);
      const tilt = find("Proxima_System_Tilt_10"), r1 = find("Proxima_Ring_1_Points_1"), r2 = find("Proxima_Ring_2_Points_2"), pb = find("Proxima_b_5"), cl = find("Proxima_b_Cloud_Sphere_14");
      const low = this.gfx && this.gfx.particles < 0.6;
      this.ringU = { uD0: { value: 40000 }, uD1: { value: 55000 }, uSize: { value: (low ? 1.7 : 1.5) * Math.min(2, devicePixelRatio || 1) } };
      const ringMat = (col) => new THREE.ShaderMaterial({
        uniforms: Object.assign({ uCol: { value: col } }, this.ringU), transparent: true, toneMapped: false, depthWrite: false, fog: false,
        vertexShader: "uniform float uD0, uD1, uSize; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec3 r = w.xyz - cameraPosition; float d = length(r), k = 1.; if (d > uD0) k = (uD0 + (uD1 - uD0) * (1. - uD0 / d)) / d; w.xyz = cameraPosition + r * k; gl_Position = projectionMatrix * viewMatrix * w; gl_PointSize = uSize; }",
        fragmentShader: "uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol, 1.); \n#include <colorspace_fragment>\n }", // no tone mapping: it turns bright red orange
      });
      const sys = new THREE.Group(); sys.position.copy(EARTH_C); sys.scale.setScalar(R); // model units: the old star's radius = Earth's radius
      if (tilt) sys.quaternion.copy(tilt.quaternion);
      const prep = (ring, col) => {
        if (!ring) return null;
        const m = ringMat(col);
        ring.traverse((o) => { if (o.isPoints) { o.material = m; o.frustumCulled = false; if (low) o.geometry.setDrawRange(0, Math.floor(o.geometry.attributes.position.count * 0.5)); } });
        ring.position.set(0, 0, 0); ring.quaternion.identity(); sys.add(ring); return ring;
      };
      this.ring1 = prep(r1, new THREE.Color(1, 0, 0)); // pure red, like the model
      this.ring2 = prep(r2, new THREE.Color(0.85, 0, 0));
      if (pb) { // Proxima b, orbiting at its distance from the model (9.5 Earth-radii)
        pb.parent.remove(pb); pb.position.set(0, 0, 0); pb.quaternion.identity(); pb.scale.setScalar(1);
        pb.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.material.fog = false; if (o.material.transparent) o.material.depthWrite = false; } });
        this.pb = new THREE.Group(); this.pb.add(pb); this.pbAng = 2.5; this.pbClouds = cl; this.group.add(this.pb);
      }
      this.rings = sys; this.rings.visible = false; this.group.add(sys);
    } catch (e) { /* no rings */ }
    this._ringsLoading = false;
  }

  async loadCityPlanet() {
    if (this.city || this._cityLoading) return; this._cityLoading = true;
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
    const get = (f) => new Promise((res, rej) => L.load(asset("assets/bg/space/" + f), res, undefined, rej));
    try {
      const [hj, hb] = await Promise.all([fetch(asset("assets/bg/space/city_height.json")).then((r) => r.json()), fetch(asset("assets/bg/space/city_height.bin")).then((r) => r.arrayBuffer())]);
      this.cityH = Object.assign(hj, { h: new Uint16Array(hb), cx: (hj.x0 + hj.x1) / 2, cz: (hj.z0 + hj.z1) / 2 });
      const root = new THREE.Group(); root.visible = false;
      // the planet itself: a dark faceted world inside a thin white haze, with an asteroid belt and a little moonlet
      const pw = await get("city_world.glb"), world = pw.scene; let core = null;
      world.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; o.material.fog = false; if (o.material.name === "dark") core = core || (o.geometry.attributes.position.count < 400 ? o : core);
        if (o.material.name === "white") o.visible = false; // its haze shell would blanket the city
        if (o.material.name === "dark") o.material.color.set(0x23253a);
        if (o.material.name === "lambert1") { o.material.color.set(0x4a4d63); o.material.emissive.setRGB(0.03, 0.03, 0.05); } });
      world.updateMatrixWorld(true);
      const cb = new THREE.Box3().setFromObject(core || world), cr = (cb.max.x - cb.min.x) / 2 || 1, cc = cb.getCenter(new THREE.Vector3());
      const wg = new THREE.Group(); world.position.sub(cc); wg.add(world); wg.scale.setScalar(CITY.r / cr); root.add(wg); this.cityWorld = world;
      // a flat stone platform on top for the city to sit on
      const plat = new THREE.Mesh(new THREE.CylinderGeometry(CITY.plat, CITY.plat * 0.8, 700, 72, 1), new THREE.MeshStandardMaterial({ color: 0x1a1b28, roughness: 0.95, fog: false }));
      plat.position.y = CITY.r - 350; root.add(plat);
      // the city (loaded last: it's the big one)
      const cg = await get("city.glb"), city = cg.scene;
      city.traverse((o) => { if (!o.isMesh) return; o.frustumCulled = false; const m = o.material; m.fog = false; if (m.emissiveIntensity > 3) m.emissiveIntensity = 3; });
      city.scale.setScalar(CITY.scale); city.position.set(-this.cityH.cx * CITY.scale, CITY.r, -this.cityH.cz * CITY.scale);
      root.add(city); this.cityMesh = city;
      this.city = root; this.group.add(root);
    } catch (e) { /* no city planet */ }
    this._cityLoading = false;
  }

  // how far you are from the nearest world (Earth, the Moon, the black hole or the City Planet)
  voidDist(p) { return Math.min(p.distanceTo(EARTH_C) - R, p.distanceTo(MOON.c) - MOON.r, p.distanceTo(BH.c) - BH.horizon, p.distanceTo(CITY.c) - CITY.r, p.distanceTo(JADE.c) - JADE.r); }
  nearCity(p) { return p.distanceTo(CITY.c) < CITY.r * 1.4 && p.y > CITY.c.y; }
  nearBody(p) { return this.nearMoon(p) || this.nearCity(p) || nearJade(p) || this.cosmos.near(p); }
  jadeGround(x, z, y) { return Math.max(jadeGround(x, z, y), this.cosmos.built ? this.cosmos.ground(x, z, y) : -Infinity); }
  // standing on the City Planet: the sphere, the flat platform on top, and the city's streets and rooftops
  cityGround(x, z, y) {
    const C = CITY.c, dx = x - C.x, dz = z - C.z, d2 = dx * dx + dz * dz;
    if (y < C.y || d2 > CITY.r * CITY.r * 1.2) return -Infinity;
    let top = d2 < CITY.r * CITY.r ? C.y + Math.sqrt(CITY.r * CITY.r - d2) : -Infinity;
    if (d2 < CITY.plat * CITY.plat) {
      top = C.y + CITY.r; const H = this.cityH;
      if (H) {
        const lx = dx / CITY.scale + H.cx, lz = dz / CITY.scale + H.cz;
        if (lx >= H.x0 && lx <= H.x1 && lz >= H.z0 && lz <= H.z1) {
          const i = Math.round(((lx - H.x0) / (H.x1 - H.x0)) * (H.N - 1)), j = Math.round(((lz - H.z0) / (H.z1 - H.z0)) * (H.N - 1));
          const hy = H.y0 + (H.h[j * H.N + i] / 65535) * (H.y1 - H.y0);
          if (hy > 0.02) top += hy * CITY.scale;
        }
      }
    }
    return y < top + 80 ? top : -Infinity;
  }

  // draw something far away closer and smaller so it looks identical but stays inside the camera's range
  place(obj, c, base, cam) {
    _w.subVectors(c, cam); const d = _w.length(); let k = 1;
    if (d > this.D0) k = (this.D0 + (this.D1 - this.D0) * (1 - this.D0 / d)) / d;
    obj.position.copy(cam).addScaledVector(_w, k); obj.scale.setScalar(base * k);
    return k;
  }

  nearMoon(p) { return p.distanceTo(MOON.c) < MOON.r * 1.4 && p.y > MOON.c.y; }
  // standing on top of the Moon
  moonGround(x, z, y) {
    const dx = x - MOON.c.x, dz = z - MOON.c.z, h2 = MOON.r * MOON.r - dx * dx - dz * dz;
    if (h2 <= 0 || y < MOON.c.y) return -Infinity;
    const top = MOON.c.y + Math.sqrt(h2);
    return y < top + 80 ? top : -Infinity;
  }

  spaghettify(f) {
    const g = this.g;
    if (f._spag && g.time - f._spag < 2) return; f._spag = g.time;
    g.fx.flip("explosion2", f.chestV(new THREE.Vector3()), { size: 14, tint: 0xffa040 });
    if (f.isPlayer) { g.fx.flash = 1; g.fx.flashColor = "#ffffff"; g.ui.toast("Spaghettified! The black hole spat you back home", "#ffb060", 3.2); }
    g.respawn(f);
  }

  // turn the globe so the chosen spot is straight under the battlefield
  orientEarth() {
    const u = (EARTH_LON + 180) / 360, v = (90 - EARTH_LAT) / 180;
    const d = new THREE.Vector3(-Math.cos(2 * Math.PI * u) * Math.sin(Math.PI * v), Math.cos(Math.PI * v), Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * v));
    const q = new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(0, 1, 0));
    // then spin it so north points the way the camera faces at the start (+Z)
    const n = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize().applyQuaternion(q);
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(n.x, n.z)));
    if (this.planet) this.planet.quaternion.copy(q);
    if (this.earthCloud) this.earthCloud.quaternion.copy(q);
  }

  // load the Earth textures for a quality ("1k" | "4k" | "8k"), in the background
  async loadEarth(key, renderer) {
    if (!EARTH[key]) key = "4k";
    if (this.earthKey === key && this.earth) return;
    this.earthKey = key; const set = EARTH[key], token = (this._earthTok = (this._earthTok || 0) + 1);
    const L = new THREE.TextureLoader(), aniso = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
    const load = (f, srgb) => new Promise((res, rej) => L.load(asset("assets/bg/space/" + f), (t) => { t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.wrapS = THREE.RepeatWrapping; res(t); }, undefined, rej));
    try {
      const [day, night, clouds] = await Promise.all([load(set.day, true), load(set.night, true), load(set.clouds, false)]);
      if (token !== this._earthTok) { day.dispose(); night.dispose(); clouds.dispose(); return; }
      const old = this.earth; this.earth = { day, night, clouds };
      if (this.planet) { const u = this.planet.material.uniforms; u.uDay.value = day; u.uNight.value = night; u.uEarth.value = 1; }
      if (this.earthCloud) this.earthCloud.material.uniforms.uClouds.value = clouds;
      if (this.atmo) this.atmo.material.uniforms.uCol.value.setRGB(0.3, 0.55, 1.0);
      if (old) setTimeout(() => { for (const t of new Set([old.day, old.night, old.clouds])) if (t !== day && t !== night && t !== clouds) t.dispose(); }, 500);
    } catch (e) { if (token === this._earthTok) this.earthKey = null; }
  }

  // photograph the map from straight above so the planet shows the real place you left
  captureMap(renderer, world) {
    const T = world.terrain; if (!T.chunks.length) return;
    const m = world.meta, S = world.S, x0 = m.X0 * S, x1 = (m.X0 + m.NX - 1) * S, z0 = m.Z0 * S, z1 = (m.Z0 + m.NZ - 1) * S;
    const rt = new THREE.WebGLRenderTarget(1024, 1024, { colorSpace: THREE.SRGBColorSpace });
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x1d2033);
    sc.add(new THREE.HemisphereLight(0x9a8cff, 0x2a2245, 2.4)); const d = new THREE.DirectionalLight(0xd0dcff, 3.2); d.position.set(-200, 380, 240); sc.add(d);
    const parent = T.group.parent; sc.add(T.group);
    const cam = new THREE.OrthographicCamera(x0, x1, -z0, -z1, 1, 5000); cam.position.set(0, 2000, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    const prevT = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(prevT);
    parent.add(T.group);
    if (this.mapTex && this.mapRT) this.mapRT.dispose();
    this.mapRT = rt; this.mapTex = rt.texture;
    if (this.planet) { this.planet.material.uniforms.uMap.value = this.mapTex; this.planet.material.uniforms.uBox.value.set(x0, z0, x1, z1); }
  }

  // asteroid hits: fast fighters shatter them, slow ones bounce off
  collide(f) {
    if (f.remote) return;
    // the Moon is solid: bump off its sides and underside (the top is ground you can stand on)
    _v.copy(f.pos).setY(f.pos.y + 2.6).sub(MOON.c); const md = _v.length();
    if (md < MOON.r + 2 && f.pos.y < MOON.c.y + MOON.r * 0.75) {
      _v.normalize(); const vn = f.vel.dot(_v);
      f.pos.copy(MOON.c).addScaledVector(_v, MOON.r + 2); f.pos.y -= 2.6;
      if (vn < 0) f.vel.addScaledVector(_v, -vn * 1.2);
      if (vn < -60) { const p = f.chestV(new THREE.Vector3()); this.g.fx.burst({ pos: p, n: 24, cell: "smoke", alpha: true, color: 0x9a98a4, speed: [6, 20], size: [3, 7], life: [0.6, 1.2], a0: 0.6 }); this.g.fx.rocksBurst(p, 10, 20); this.g.sfx3("crater", p); }
    }
    // the black hole pulls you in, and swallows you if you cross the event horizon
    const bd = f.pos.distanceTo(BH.c);
    if (bd < BH.pull && this.bh) { // drags your position, so even flying flat out you have to fight it
      _v.subVectors(BH.c, f.pos).normalize(); f.pos.addScaledVector(_v, Math.min(1400, 2.2e9 / (bd * bd)) * (this.dt || 1 / 60));
      if (bd < BH.horizon) this.spaghettify(f);
    }
    this.cosmos.collide(f);
    if (!this.rockMesh || !this.rockMesh.visible || f.pos.y < SPACE_Y) return;
    const sp = f.vel.length();
    for (const r of this.rocks) {
      if (!r.alive) continue;
      const d = r.p.distanceTo(_v.copy(f.pos).setY(f.pos.y + 2.6)), rr = r.s * 0.95 + 1.5;
      if (d > rr) continue;
      if (sp > 60 || f.tumble) {
        r.alive = false; r.t = 0;
        const fx = this.g.fx, power = Math.min(60, sp * 0.4 + r.s);
        fx.flip("explosion", r.p, { size: r.s * 1.6, tint: 0xffb080, bright: 1.1 });
        fx.burst({ pos: r.p, n: 30, cell: "smoke", alpha: true, color: 0x8a86a0, color2: 0x3a3650, radius: r.s * 0.4, speed: [6, 20], size: [r.s * 0.3, r.s * 0.8], life: [0.8, 1.6], a0: 0.6, drag: 0.4 });
        fx.burst({ pos: r.p, n: 20, cell: "spark", color: 0xffffff, color2: 0xffa060, speed: [10, 30], size: [2, 0.3], life: [0.2, 0.5], bright: 2 });
        this.g.destruct.chunks(r.p, Math.min(16, 4 + r.s * 0.4), power);
        fx.shake = Math.max(fx.shake, f.isPlayer ? 0.6 : 0.1); this.g.sfx3("crater", r.p);
        f.vel.multiplyScalar(0.8);
      } else {
        _v.subVectors(f.pos, r.p).normalize(); f.pos.addScaledVector(_v, rr - d); const vn = f.vel.dot(_v); if (vn < 0) f.vel.addScaledVector(_v, -vn * 1.4);
      }
    }
  }

  update(dt) {
    this.dt = Math.min(0.05, dt);
    const g = this.g, cam = g.camera, y = cam.position.y, w = g.world;
    const thin = smooth(THIN_Y, SPACE_Y - 200, y), space = smooth(SPACE_Y - 600, SPACE_Y, y);
    this.alt = y; this.thin = thin; this.space = space;
    // the sky and stars stay centred on you, so the sky never runs out as you climb
    if (w.sky) { w.sky.position.copy(cam.position); const u = w.sky.material.uniforms; u.dark.value = Math.max(u.dark.value, thin * 0.97); u.tint.value.multiplyScalar(1 - thin); }
    if (this.sun) { this.sun.position.copy(cam.position).addScaledVector(this.sunDir, 7000); this.sun.material.opacity = smooth(0.35, 0.9, thin); this.sun.visible = thin > 0.35; }
    if (w.stars) { w.stars.position.copy(cam.position); w.stars.material.size = 2.2 + thin * 1.3; }
    if (this.galaxy) { this.galaxy.position.set(cam.position.x + 3800, cam.position.y + 1200, cam.position.z + 4400); this.galaxy.material.opacity = 0.18 + thin * 0.82; }
    if (g.scene.fog) { g.scene.fog.near = 300 + thin * 4000; g.scene.fog.far = this.gfx.fog * (1 + thin * 3); g.scene.fog.color.multiplyScalar(1 - thin * 0.85); }
    // ground ↔ planet hand-off
    const showPlanet = y > SPACE_Y - 700, showGround = y < SPACE_Y - 250; // the battlefield disappears once you're up in space
    this.planet.visible = this.atmo.visible = showPlanet;
    // far-away bodies (Earth from the Moon, the Moon from the ground, the black hole)
    this.D0 = cam.far * 0.7; this.D1 = cam.far * 0.92;
    const cp = cam.position;
    if (showPlanet) {
      const k = this.place(this.planet, EARTH_C, 1, cp);
      this.earthCloud.position.copy(this.planet.position); this.earthCloud.scale.setScalar(k);
      this.atmo.position.copy(this.planet.position); this.atmo.scale.setScalar(k);
      const au = this.atmo.material.uniforms; au.uC.value.copy(this.planet.position); au.uR.value = R * k; au.uRa.value = R * 1.03 * k;
    }
    if (this.rings) { // laid out like the model, around Earth
      this.rings.visible = showPlanet; if (this.pb) this.pb.visible = showPlanet;
      if (showPlanet) {
        this.ringU.uD0.value = this.D0; this.ringU.uD1.value = this.D1;
        if (this.ring1) this.ring1.rotation.y += dt * 0.21; // two turns a minute
        if (this.ring2) this.ring2.rotation.y += dt * 0.105; // one turn a minute
        if (this.pb) { // about one lap every 3 minutes
          this.pbAng += dt * 0.035;
          _w.set(Math.cos(this.pbAng) * 9.5 * R, 0, -Math.sin(this.pbAng) * 9.5 * R).applyQuaternion(this.rings.quaternion).add(EARTH_C);
          this.place(this.pb, _w.clone(), 0.2 * R, cp);
          if (this.pbClouds) this.pbClouds.rotation.y += dt * 0.05;
        }
      }
    }
    if (this.moon) { this.place(this.moon, MOON.c, MOON.r, cp); this.moon.rotation.y += dt * 0.003; }
    if (this.city) {
      this.city.visible = showPlanet;
      if (showPlanet) {
        this.place(this.city, CITY.c, 1, cp);
        if (this.cityMesh) this.cityMesh.visible = cp.distanceTo(CITY.c) < 150000; // the city is heavy: only draw it when you're close
        if (this.cityWorld) this.cityWorld.rotation.y += 0; // the belt + moonlet spin below
        if (this._belt === undefined) { this._belt = []; this.cityWorld && this.cityWorld.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count > 5000 && /Group5994|Asteroid/.test(o.name)) this._belt.push(o); }); }
        for (const b of this._belt) b.rotation.y += dt * 0.01;
      }
    }
    if (this.bh) {
      this.bh.visible = thin > 0.3;
      if (this.bh.visible) { this.place(this.bh, BH.c, BH.s, cp); if (this.bhMix) this.bhMix.update(dt); else this.bhSpin.rotation.y += dt * 0.05; }
    }
    this.earthCloud.visible = showPlanet && !!this.earth;
    if (this.earthCloud.visible) this.earthCloud.rotateOnAxis(_v.set(0, 1, 0), dt * 0.004);
    if (w.terrain.group.visible !== showGround) w.terrain.group.visible = showGround;
    if (w.map) w.map.visible = showGround;
    this.atmo.material.uniforms.uO.value = space;
    // clouds
    const cu = this.clouds.material.uniforms; cu.uT.value += dt; cu.uO.value = 0.55 * (1 - space);
    this.clouds.visible = space < 0.99;
    // dust: shown high up, wraps around the camera
    this.dust.material.opacity = thin * 0.8; this.dust.visible = thin > 0.02;
    if (this.dust.visible) {
      const a = this.dust.geometry.attributes.position, A = a.array, c = cam.position;
      for (let i = 0; i < A.length; i += 3) for (let k = 0; k < 3; k++) { const cc = k === 0 ? c.x : k === 1 ? c.y : c.z; let v = A[i + k]; if (v - cc > 300) v -= 600; else if (v - cc < -300) v += 600; A[i + k] = v; }
      a.needsUpdate = true;
    }
    // asteroids
    this.rockMesh.visible = y > SPACE_Y - 900;
    if (this.rockMesh.visible) {
      for (let i = 0; i < this.rocks.length; i++) {
        const r = this.rocks[i];
        if (!r.alive) { r.t += dt; if (r.t > 40 && r.p.distanceTo(cam.position) > 400) { r.alive = true; } this.rockMesh.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
        r.p.addScaledVector(r.v, dt);
        if (Math.abs(r.p.x) > LIMIT) r.v.x *= -1; if (Math.abs(r.p.z) > LIMIT) r.v.z *= -1; if (r.p.y < SPACE_Y + 200 || r.p.y > CEILING - 200) r.v.y *= -1;
        _q.setFromEuler(new THREE.Euler(r.w.x * dt, r.w.y * dt, r.w.z * dt)); r.q.premultiply(_q);
        this.rockMesh.setMatrixAt(i, _m.compose(r.p, r.q, _s.set(r.s, r.s, r.s)));
      }
      this.rockMesh.instanceMatrix.needsUpdate = true;
    }
    // entering / leaving space
    const P = g.player;
    if (P && g.state === "play") {
      const inS = P.pos.y > SPACE_Y;
      if (inS && !this.city) this.loadCityPlanet();
      if (inS && !this.jade) { this.jade = buildJade(); this.group.add(this.jade); } // Jade Coil: built from code, only once someone reaches space
      if (inS && !this.cosmos.built) this.cosmos.build();
      if (this.jade) { this.jade.visible = inS || P.pos.y > THIN_Y; if (this.jade.visible) { this.place(this.jade, JADE.c, 1, cp); tickJade(this.jade, g.time, this.sunDir); } }
      this.cosmos.update(this.dt, cp, P.pos.y > THIN_Y || inS); // the City Planet is heavy: only load it once someone actually goes to space
      if (inS && !this.inSpace) { g.ui.toast("You made it to space!", "#cfd8ff", 2.2); g.fx.flash = 0.35; g.fx.flashColor = "#b8c8ff"; }
      if (!inS && this.inSpace && P.pos.y > SPACE_Y - 400) g.ui.toast("Re-entering the atmosphere", "#ffb080", 1.6);
      this.inSpace = inS;
      const dm = P.pos.distanceTo(MOON.c), db = P.pos.distanceTo(BH.c);
      if (dm < MOON.r * 2.2 && !this._moonHi) { this._moonHi = true; g.ui.toast("The Moon · land on top for low gravity", "#e0e0f0", 3); }
      if (dm > MOON.r * 4) this._moonHi = false;
      if (db < 40000 && !this._bhHi) { this._bhHi = true; g.ui.toast("Black hole ahead · don't fall in!", "#ffb060", 3); }
      const dcity = P.pos.distanceTo(CITY.c);
      if (dcity < 40000 && !this._cityHi) { this._cityHi = true; g.ui.toast("The City Planet · land in the city!", "#ffd27a", 3.4); }
      if (db > 60000) this._bhHi = false;
      const dj = P.pos.distanceTo(JADE.c);
      if (dj < 30000 && !this._jadeHi) { this._jadeHi = true; g.ui.toast("Jade Coil · a sky dragon sleeps around this planet. Land on top!", "#7dffc8", 3.6); }
      if (dj > 45000) this._jadeHi = false;
      if (db < 14000) { const k = 1 - db / 14000; g.fx.distort = Math.max(g.fx.distort, k * 0.7); g.fx.shake = Math.max(g.fx.shake, k * 0.35); }
    }
  }
}
