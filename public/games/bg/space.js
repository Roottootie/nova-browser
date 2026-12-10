// Neon Battlegrounds — the sky above the map: clouds, thinning atmosphere, and space
// (galaxy backdrop, the planet curving away below, an asteroid field you can smash).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { asset } from "./config.js";
import { GROUND, LIMIT } from "./world.js";

export const CLOUD_Y = 1050, THIN_Y = 700, SPACE_Y = 2800, CEILING = 7000;
const R = 9000; // planet radius
// Earth textures ("Realistic Earth 8K" by Shady Tex, CC BY 4.0). The 8K set adds 8K clouds to the 4K surface.
export const EARTH = {
  "1k": { day: "earth_1k_day.png", night: "earth_1k_night.png", clouds: "earth_1k_clouds.png", mb: 0.8 },
  "4k": { day: "earth_4k_day.png", night: "earth_4k_night.png", clouds: "earth_4k_clouds.png", mb: 12 },
  "8k": { day: "earth_4k_day.png", night: "earth_4k_night.png", clouds: "earth_8k_clouds.png", mb: 26 },
};
const EARTH_LAT = 34, EARTH_LON = -100; // the spot that sits under the battlefield
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rand = (a, b) => a + Math.random() * (b - a);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _c = new THREE.Color();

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
    this.earthCloud = new THREE.Mesh(new THREE.SphereGeometry(R * 1.004, 192, 96), new THREE.ShaderMaterial({ uniforms: { uClouds: { value: E ? E.clouds : null }, uSun: { value: sun }, uO: { value: 1 } }, vertexShader: PLANET_VS, fragmentShader: CLOUDS_FS, transparent: true, depthWrite: false, fog: false }));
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
    const g = this.g, cam = g.camera, y = cam.position.y, w = g.world;
    const thin = smooth(THIN_Y, SPACE_Y - 200, y), space = smooth(SPACE_Y - 600, SPACE_Y, y);
    this.alt = y; this.thin = thin; this.space = space;
    // the sky and stars stay centred on you, so the sky never runs out as you climb
    if (w.sky) { w.sky.position.copy(cam.position); const u = w.sky.material.uniforms; u.dark.value = Math.max(u.dark.value, thin * 0.97); u.tint.value.multiplyScalar(1 - thin); }
    if (this.sun) { this.sun.position.copy(cam.position).addScaledVector(this.sunDir, 7000); this.sun.material.opacity = smooth(0.35, 0.9, thin); this.sun.visible = thin > 0.35; }
    if (w.stars) { w.stars.position.copy(cam.position); w.stars.material.size = 2.2 + thin * 1.3; }
    if (this.galaxy) { this.galaxy.position.set(cam.position.x + 2600, cam.position.y + 3600, cam.position.z - 4200); this.galaxy.material.opacity = 0.18 + thin * 0.82; }
    if (g.scene.fog) { g.scene.fog.near = 300 + thin * 4000; g.scene.fog.far = this.gfx.fog * (1 + thin * 3); g.scene.fog.color.multiplyScalar(1 - thin * 0.85); }
    // ground ↔ planet hand-off
    const showPlanet = y > SPACE_Y - 700, showGround = y < SPACE_Y - 250; // the battlefield disappears once you're up in space
    this.planet.visible = this.atmo.visible = showPlanet;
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
      if (inS && !this.inSpace) { g.ui.toast("You made it to space!", "#cfd8ff", 2.2); g.fx.flash = 0.35; g.fx.flashColor = "#b8c8ff"; }
      if (!inS && this.inSpace && P.pos.y > SPACE_Y - 400) g.ui.toast("Re-entering the atmosphere", "#ffb080", 1.6);
      this.inSpace = inS;
    }
  }
}
