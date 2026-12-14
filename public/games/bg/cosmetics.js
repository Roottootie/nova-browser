// Neon Battlegrounds — cosmetics: auras (shader shells + rune circles + particles + orbiters), pets,
// KO effects, win banners and revolver skins. All bought with coins earned in game. All original.
import * as THREE from "three";
import { Avatar } from "./avatar.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

// ================================================================ the catalog
export const AURAS = [
  { id: "spark", name: "Neon Spark", icon: "✨", price: 0, mode: 0, a: null, b: null, parts: "rise", rate: 14, desc: "A flicker of your own neon colour. Free!" },
  { id: "inferno", name: "Inferno", icon: "🔥", price: 1500, mode: 0, a: 0xffe27a, b: 0xff3a0a, parts: "rise", rate: 40, ground: 0xff6a1f, desc: "Roaring flames and rising embers." },
  { id: "frost", name: "Frost Crown", icon: "❄️", price: 1800, mode: 6, a: 0xffffff, b: 0x4fc8ff, parts: "fall", rate: 26, ground: 0x7ad8ff, orb: "shards", desc: "Orbiting ice shards, a crown of ice and falling snow." },
  { id: "storm", name: "Thunderstorm", icon: "⚡", price: 2000, mode: 1, a: 0xffffff, b: 0x3bb8ff, parts: "spark", rate: 34, ground: 0x7af0ff, orb: "arcs", desc: "Crackling lightning arcs all over your body." },
  { id: "galaxy", name: "Galaxy", icon: "🌌", price: 2500, mode: 2, a: 0xd08aff, b: 0x3a4bff, parts: "orbit", rate: 0, ground: 0x9a6aff, orb: "planets", desc: "A swirling nebula full of stars, with tiny planets in orbit." },
  { id: "shadow", name: "Shadow Smoke", icon: "🌑", price: 1500, mode: 3, a: 0x6a3aa8, b: 0x07040c, parts: "rise", rate: 30, ground: 0x8a4bff, smoke: true, desc: "Dark smoke curling off you." },
  { id: "divine", name: "Divine Light", icon: "😇", price: 2500, mode: 5, a: 0xfff6c8, b: 0xffc23b, parts: "rise", rate: 22, ground: 0xffd23b, orb: "halo", desc: "Golden light rays, a halo and floating sparkles." },
  { id: "prism", name: "Prismatic", icon: "🌈", price: 2200, mode: 4, a: 0xffffff, b: 0xffffff, parts: "spiral", rate: 30, ground: -1, desc: "Every colour of the rainbow, always shifting." },
  { id: "sakura", name: "Sakura Wind", icon: "🌸", price: 1600, mode: 0, a: 0xffd6ea, b: 0xff6aa8, parts: "petals", rate: 22, ground: 0xff8fc0, soft: true, desc: "Cherry blossom petals swirling around you." },
  { id: "void", name: "Void Rift", icon: "🕳️", price: 3000, mode: 7, a: 0xff3bd6, b: 0x000000, parts: "spark", rate: 20, ground: 0xff3bd6, orb: "cubes", desc: "A crackling rift of nothing with a magenta edge." },
];
export const PETS = [
  { id: "cat", name: "Neon Cat", icon: "🐱", price: 900 }, { id: "drone", name: "Robo Drone", icon: "🛸", price: 1000 }, { id: "dragon", name: "Mini Dragon", icon: "🐉", price: 1500 },
  { id: "ghost", name: "Ghosty", icon: "👻", price: 900 }, { id: "slime", name: "Slime", icon: "🟢", price: 800 }, { id: "star", name: "Star Sprite", icon: "⭐", price: 1200 },
  { id: "penguin", name: "Penguin", icon: "🐧", price: 1000 }, { id: "fox", name: "Fox", icon: "🦊", price: 1100 },
];
export const KOFX = [
  { id: "fireworks", name: "Fireworks", icon: "🎆", price: 800 }, { id: "pixels", name: "Pixel Burst", icon: "👾", price: 700 }, { id: "lightning", name: "Lightning Strike", icon: "🌩️", price: 900 },
  { id: "confetti", name: "Confetti", icon: "🎉", price: 600 }, { id: "blackhole", name: "Black Hole", icon: "🌀", price: 1200 }, { id: "stars", name: "Star Shower", icon: "🌠", price: 800 },
];
export const BANNERS = [
  { id: "crown", name: "Golden Crown", icon: "👑", price: 500, bg: "linear-gradient(90deg,#5a3a00,#ffd23b 50%,#5a3a00)", fg: "#1a1000" },
  { id: "flames", name: "Flames", icon: "🔥", price: 500, bg: "linear-gradient(0deg,#ff3a0a,#ffb03b 60%,#ffe27a)", fg: "#2a0800" },
  { id: "galaxy", name: "Galaxy", icon: "🌌", price: 600, bg: "radial-gradient(circle at 30% 40%,#d08aff,#3a1a8a 40%,#0a0420)", fg: "#ffffff" },
  { id: "pixel", name: "Pixel Party", icon: "👾", price: 400, bg: "repeating-linear-gradient(90deg,#ff3bd6 0 14px,#3bd8ff 14px 28px,#ffd23b 28px 42px,#7bff9a 42px 56px)", fg: "#10101a" },
  { id: "thunder", name: "Thunder", icon: "⚡", price: 600, bg: "linear-gradient(120deg,#0a1a3a,#3bb8ff 45%,#ffffff 50%,#3bb8ff 55%,#0a1a3a)", fg: "#ffffff" },
  { id: "sakura", name: "Sakura", icon: "🌸", price: 500, bg: "linear-gradient(90deg,#ffd6ea,#ff6aa8,#ffd6ea)", fg: "#4a0a24" },
];
export const GUNSKINS = [
  { id: "gold", name: "Solid Gold", icon: "🥇", price: 700, color: 0xffc23b, metal: 1, rough: 0.18, emissive: 0x3a2400 },
  { id: "neon", name: "Neon Pink", icon: "💗", price: 500, color: 0xff3bd6, metal: 0.4, rough: 0.3, emissive: 0x8a0a6a },
  { id: "ice", name: "Ice", icon: "🧊", price: 600, color: 0xbfefff, metal: 0.2, rough: 0.1, emissive: 0x1a5a8a },
  { id: "obsidian", name: "Obsidian", icon: "🖤", price: 600, color: 0x0c0a12, metal: 0.9, rough: 0.25, emissive: 0x2a0a4a },
  { id: "toxic", name: "Toxic", icon: "☢️", price: 700, color: 0x6aff3b, metal: 0.3, rough: 0.4, emissive: 0x2a8a0a },
];
const KIND = { aura: AURAS, pet: PETS, kofx: KOFX, banner: BANNERS, gunskin: GUNSKINS };
export const KIND_NAME = { aura: "Auras", pet: "Pets", kofx: "KO Effects", banner: "Win Banners", gunskin: "Revolver Skins" };
export const COS_ITEMS = Object.entries(KIND).flatMap(([kind, list]) => list.map((x) => Object.assign({ kind, sid: kind + ":" + x.id }, x)));
export const cosById = (kind, id) => (KIND[kind] || []).find((x) => x.id === id) || null;

// ================================================================ aura shaders
const NOISE = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
float sfbm(float x, float y, float S){ return mix(fbm(vec2(x*S, y)), fbm(vec2((x-1.0)*S, y)), x); } // wraps around the shell with no seam
vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }`;
const SHELL_V = `
uniform float uTime, uAmp; varying vec2 vUv; varying float vRim;
void main(){
  vUv = uv; vec3 p = position;
  float w = sin(p.y*2.6 - uTime*5.0 + atan(p.z,p.x)*3.0)*0.5+0.5;
  p.xz *= 1.0 + uAmp * w * smoothstep(0.05,1.0,uv.y);
  vec4 mv = modelViewMatrix * vec4(p,1.0);
  vec3 n = normalize(normalMatrix * normal);
  vRim = 1.0 - abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const SHELL_F = `
uniform float uTime, uSpeed, uInt, uMode; uniform vec3 uA, uB; varying vec2 vUv; varying float vRim;
${NOISE}
void main(){
  float x = vUv.x, y = vUv.y, t = uTime*uSpeed, a = 0.0; vec3 col = uA;
  float fade = smoothstep(0.0,0.12,y) * (1.0 - smoothstep(0.62,1.0,y));
  if (uMode < 0.5) { // flame
    float n = sfbm(x, y*2.2 - t*1.6, 7.0);
    float fl = smoothstep(0.05, 0.75, n*1.5 - y*1.05 + 0.32);
    col = mix(uB, uA, smoothstep(0.35, 1.0, fl)); a = fl;
  } else if (uMode < 1.5) { // electric
    float n = sfbm(x, y*1.4 - t*2.2, 5.0), n2 = sfbm(x, y*2.0 + t*1.7, 8.0);
    float e = 1.0 - smoothstep(0.0, 0.035, abs(n - 0.5)); float e2 = 1.0 - smoothstep(0.0, 0.025, abs(n2 - 0.52));
    float fl = 0.65 + 0.35*step(0.35, hash(vec2(floor(uTime*14.0), 3.0)));
    col = mix(uB, uA, e); a = (e + e2*0.7)*fl + 0.08*n; fade = smoothstep(0.0,0.1,y)*(1.0-smoothstep(0.8,1.0,y));
  } else if (uMode < 2.5) { // galaxy
    float n = sfbm(x + y*0.35 + t*0.03, y*1.2 - t*0.12, 4.0);
    vec2 g = floor(vec2(x*90.0, y*60.0)); float st = step(0.982, hash(g)) * (0.5 + 0.5*sin(uTime*4.0 + hash(g+7.0)*30.0));
    col = mix(uB, uA, n) + vec3(st); a = smoothstep(0.25, 0.8, n)*0.7 + st;
  } else if (uMode < 3.5) { // smoke (drawn dark, normal blending)
    float n = sfbm(x, y*1.6 - t*0.8, 5.0); a = smoothstep(0.38, 0.78, n) * (1.0 - y*0.6); col = mix(uB, uA, n*0.6);
  } else if (uMode < 4.5) { // rainbow
    float n = sfbm(x, y*2.0 - t*1.3, 6.0); float fl = smoothstep(0.1, 0.7, n*1.4 - y*0.9 + 0.3);
    col = hue(x*2.0 + y*0.4 - uTime*0.25) * 1.2 + vec3(0.15); a = fl;
  } else if (uMode < 5.5) { // holy rays
    float r = pow(abs(sin((x*9.0 + sin(uTime*0.4)*0.2)*3.14159)), 10.0); float n = sfbm(x, y - t*0.5, 6.0);
    col = mix(uB, uA, r); a = r*0.9 + smoothstep(0.5,0.9,n)*0.35; fade = smoothstep(0.0,0.1,y)*(1.0-smoothstep(0.5,1.0,y));
  } else if (uMode < 6.5) { // frost shimmer
    float n = sfbm(x*1.0, y*0.6 + t*0.2, 10.0); float sp = step(0.985, hash(floor(vec2(x*80.0, y*50.0 + uTime*3.0))));
    col = mix(uB, uA, n); a = smoothstep(0.48, 0.85, n)*0.8 + sp;
  } else { // void
    float n = sfbm(x, y*1.8 - t*1.2, 6.0); float edge = 1.0 - smoothstep(0.0, 0.05, abs(n - 0.48));
    col = mix(vec3(0.0), uA, edge); a = edge*1.3;
  }
  a *= fade * uInt * (0.5 + vRim*1.1);
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
}`;
const GROUND_F = `
uniform float uTime, uInt, uRainbow; uniform vec3 uA, uB; varying vec2 vUv;
${NOISE}
void main(){
  vec2 c = vUv - 0.5; float r = length(c)*2.0, ang = atan(c.y, c.x)/6.28318;
  float ring = smoothstep(0.035,0.0,abs(r-0.86)), ring2 = smoothstep(0.02,0.0,abs(r-0.64));
  float dash = step(0.55, fract(ang*28.0 + uTime*0.12)) * step(0.68,r) * step(r,0.82);
  float star = step(0.5, fract(ang*6.0 - uTime*0.05)) * smoothstep(0.02,0.0,abs(r - 0.5 - 0.1*abs(sin(ang*18.84))));
  float glow = exp(-r*2.4)*0.55, pulse = 0.75 + 0.25*sin(uTime*3.0);
  float a = (ring*1.2 + ring2*0.8 + dash*0.7 + star*0.6 + glow) * smoothstep(1.0, 0.9, r) * uInt * pulse;
  vec3 col = uRainbow > 0.5 ? hue(ang + uTime*0.1) : mix(uA, uB, r);
  gl_FragColor = vec4(col, clamp(a,0.0,1.0));
}`;
const PART_V = `
attribute float aSize; attribute float aAlpha; attribute float aMix; varying float vA; varying float vM;
void main(){ vA = aAlpha; vM = aMix; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = aSize * (300.0 / max(1.0, -mv.z)); gl_Position = projectionMatrix * mv; }`;
const PART_F = `
uniform vec3 uA, uB; uniform float uRainbow, uPetal, uTime; varying float vA; varying float vM;
vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0,0.0,1.0); }
void main(){
  vec2 p = gl_PointCoord - 0.5; float d = length(p);
  float a = uPetal > 0.5 ? smoothstep(0.5, 0.2, length(p*vec2(1.0, 2.2))) : smoothstep(0.5, 0.0, d);
  vec3 col = uRainbow > 0.5 ? hue(vM + uTime*0.2) : mix(uA, uB, vM);
  gl_FragColor = vec4(col, a * vA);
}`;

const glowMat = (c, o = 0.9) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const lowGfx = () => { try { return /gfx=low/.test(location.search) || (window.__bg && window.__bg.save && window.__bg.save.gfx === "low"); } catch (e) { return false; } };

class Aura {
  constructor(av, def) {
    this.av = av; this.def = def; this.t = Math.random() * 10; const d = av.desc, H = (av.dims && av.dims.height) || 5.2;
    const neon = new THREE.Color(d.neon || "#4ff0c8");
    const A = def.a == null ? neon.clone().lerp(new THREE.Color(1, 1, 1), 0.5) : new THREE.Color(def.a), B = def.b == null ? neon : new THREE.Color(def.b);
    this.A = A; this.B = B;
    this.g = new THREE.Group(); this.g.name = "aura";
    const blend = def.smoke ? THREE.NormalBlending : THREE.AdditiveBlending;
    const shell = (r0, r1, h, spd, amp, int) => {
      const m = new THREE.ShaderMaterial({ vertexShader: SHELL_V, fragmentShader: SHELL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: blend, toneMapped: false,
        uniforms: { uTime: { value: 0 }, uSpeed: { value: spd }, uInt: { value: int }, uMode: { value: def.mode }, uAmp: { value: amp }, uA: { value: A }, uB: { value: B } } });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 40, 12, true), m); mesh.position.y = h / 2 - 0.2; mesh.renderOrder = 5; this.g.add(mesh); return mesh;
    };
    const k = H / 5.2;
    this.shells = [shell(1.05 * k, 1.75 * k, H * 1.32, 1, 0.12, def.mode === 3 ? 0.9 : 0.75), shell(0.75 * k, 1.3 * k, H * 1.12, 1.45, 0.08, def.mode === 3 ? 0.6 : 0.6)];
    this.shells[1].rotation.y = 1.7;
    if (def.smoke) { // a purple glow inside the smoke so it shows up at night too
      const m = this.shells[1].material; m.blending = THREE.AdditiveBlending; m.uniforms.uMode.value = 0; m.uniforms.uA.value = new THREE.Color(0xc89aff); m.uniforms.uB.value = new THREE.Color(0x4a0a8a); this.glowShell = true;
    }
    // rune circle at your feet
    const gm = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: GROUND_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      uniforms: { uTime: { value: 0 }, uInt: { value: 0.9 }, uRainbow: { value: def.ground === -1 || def.mode === 4 ? 1 : 0 }, uA: { value: def.ground > 0 ? new THREE.Color(def.ground) : B }, uB: { value: A } } });
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(6.4 * k, 6.4 * k), gm); this.ground.rotation.x = -Math.PI / 2; this.ground.position.y = 0.08; this.ground.renderOrder = 4; this.g.add(this.ground);
    // particles
    const N = lowGfx() ? 26 : 64; this.N = N; this.k = k;
    const geo = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.size = new Float32Array(N); this.alpha = new Float32Array(N); this.mix = new Float32Array(N);
    geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1)); geo.setAttribute("aAlpha", new THREE.BufferAttribute(this.alpha, 1)); geo.setAttribute("aMix", new THREE.BufferAttribute(this.mix, 1));
    this.pm = new THREE.ShaderMaterial({ vertexShader: PART_V, fragmentShader: PART_F, transparent: true, depthWrite: false, blending: def.smoke ? THREE.NormalBlending : THREE.AdditiveBlending, toneMapped: false,
      uniforms: { uA: { value: def.smoke ? new THREE.Color(0x2a1a40) : A }, uB: { value: def.smoke ? new THREE.Color(0x05030a) : B }, uRainbow: { value: def.mode === 4 ? 1 : 0 }, uPetal: { value: def.parts === "petals" ? 1 : 0 }, uTime: { value: 0 } } });
    this.points = new THREE.Points(geo, this.pm); this.points.frustumCulled = false; this.points.renderOrder = 6; this.g.add(this.points);
    this.P = Array.from({ length: N }, () => ({ life: 0, max: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, r: 0, s: 1 }));
    if (def.parts === "orbit") this.P.forEach((p, i) => this.spawn(p, i));
    this.acc = 0; this.extras(def, k, H);
    av.root.add(this.g);
  }
  extras(def, k, H) {
    this.orbs = [];
    if (def.orb === "shards") {
      const m = new THREE.MeshStandardMaterial({ color: 0xdff6ff, emissive: 0x3aa8e0, emissiveIntensity: 0.6, transparent: true, opacity: 0.85, roughness: 0.05, metalness: 0.1 });
      for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 * k, 0), m); s.scale.set(0.7, 1.9, 0.7); this.g.add(s); this.orbs.push({ o: s, r: 2.1 * k, h: (2.2 + (i % 3) * 0.9) * k, sp: 1.3, ph: (i / 6) * TAU }); }
      const crown = new THREE.Group(); for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.2 * k, 0), m); const a = (i / 7) * TAU; s.scale.set(0.6, i % 2 ? 1.6 : 2.4, 0.6); s.position.set(Math.cos(a) * 0.75 * k, 0, Math.sin(a) * 0.75 * k); crown.add(s); }
      crown.position.y = H + 0.75 * k; this.g.add(crown); this.crown = crown;
    } else if (def.orb === "planets") {
      const cols = [0xff9f3b, 0x3bd8ff, 0xd08aff];
      cols.forEach((c, i) => { const p = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry((0.22 + i * 0.07) * k, 14, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.6 })); p.add(s);
        if (i === 2) { const ring = new THREE.Mesh(new THREE.RingGeometry(0.5 * k, 0.65 * k, 24), glowMat(0xffe0ff, 0.7)); ring.material.side = THREE.DoubleSide; ring.rotation.x = 1.2; p.add(ring); }
        this.g.add(p); this.orbs.push({ o: p, r: (2.3 + i * 0.45) * k, h: (1.6 + i * 1.3) * k, sp: 0.9 - i * 0.2, ph: i * 2.1, tilt: 0.35 }); });
    } else if (def.orb === "halo") {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72 * k, 0.09 * k, 8, 40), glowMat(0xfff0a0, 1)); halo.rotation.x = Math.PI / 2; halo.position.y = H + 0.6 * k; this.g.add(halo); this.halo = halo;
      const rays = new THREE.Group(); const rm = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }", fragmentShader: "varying vec2 vUv; uniform float uI; void main(){ float a = (1.0 - vUv.y) * smoothstep(0.5, 0.0, abs(vUv.x - 0.5)) * uI; gl_FragColor = vec4(1.0, 0.86, 0.45, a); }", uniforms: { uI: { value: 0.55 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      for (let i = 0; i < 10; i++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.55 * k, 4.2 * k), rm); q.geometry.translate(0, 2.1 * k, 0); q.rotation.z = (i / 10) * TAU; rays.add(q); }
      rays.position.set(0, H * 0.62, -0.7 * k); this.g.add(rays); this.rays = rays; this.raysMat = rm;
    } else if (def.orb === "cubes") {
      for (let i = 0; i < 4; i++) { const c = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.42 * k, 0.42 * k, 0.42 * k), new THREE.MeshBasicMaterial({ color: 0x000000 })), e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.44 * k, 0.44 * k, 0.44 * k)), new THREE.LineBasicMaterial({ color: 0xff3bd6 })); c.add(b, e); this.g.add(c); this.orbs.push({ o: c, r: 2.2 * k, h: (1.5 + i * 1.1) * k, sp: 1.6, ph: i * 1.57, spin: true }); }
    } else if (def.orb === "arcs") {
      this.arcs = []; for (let i = 0; i < 3; i++) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(8 * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, toneMapped: false })); l.frustumCulled = false; this.g.add(l); this.arcs.push(l); }
    }
  }
  spawn(p, i) {
    const d = this.def, k = this.k, a = Math.random() * TAU;
    p.life = 0; p.mixv = Math.random();
    if (d.parts === "rise") { const r = rnd(0.3, 1.5) * k; p.x = Math.cos(a) * r; p.z = Math.sin(a) * r; p.y = rnd(0, 1.5) * k; p.vx = rnd(-0.3, 0.3); p.vz = rnd(-0.3, 0.3); p.vy = rnd(2.2, 4.5) * k; p.max = rnd(0.9, 1.7); p.s = rnd(0.25, 0.6) * (d.smoke ? 3 : 1); }
    else if (d.parts === "fall" || d.parts === "petals") { const r = rnd(1.0, 2.6) * k; p.x = Math.cos(a) * r; p.z = Math.sin(a) * r; p.y = rnd(2.5, 7) * k; p.vx = rnd(-0.4, 0.4); p.vz = rnd(-0.4, 0.4); p.vy = -rnd(0.8, 1.6) * k; p.max = rnd(2.2, 3.2); p.s = d.parts === "petals" ? rnd(0.2, 0.3) : rnd(0.08, 0.16); p.a = a; p.r = r; }
    else if (d.parts === "spark") { const h = rnd(0.5, 5) * k; p.x = Math.cos(a) * 0.7 * k; p.z = Math.sin(a) * 0.7 * k; p.y = h; const sp = rnd(4, 9); p.vx = Math.cos(a) * sp; p.vz = Math.sin(a) * sp; p.vy = rnd(-2, 4); p.max = rnd(0.15, 0.35); p.s = rnd(0.2, 0.4); }
    else if (d.parts === "orbit") { p.a = (i / this.N) * TAU + rnd(-0.2, 0.2); p.r = rnd(1.6, 3.0) * k; p.y = rnd(0.3, 6) * k; p.sp = rnd(0.4, 1.1) * (Math.random() < 0.5 ? 1 : -1); p.max = 1e9; p.s = rnd(0.12, 0.32); }
    else if (d.parts === "spiral") { p.a = a; p.r = rnd(1.4, 2.2) * k; p.y = 0.2; p.vy = rnd(2.5, 4) * k; p.sp = rnd(2, 3.5); p.max = rnd(1.4, 2); p.s = rnd(0.25, 0.45); }
  }
  update(dt, speed) {
    const av = this.av, hype = av.hype ? 1.55 : 1, show = !av.hideAura; this.g.visible = show; if (!show) return;
    this.t += dt; const t = this.t, d = this.def;
    for (const s of this.shells) { const u = s.material.uniforms; u.uTime.value = t; u.uInt.value = (d.mode === 3 ? (s === this.shells[1] ? 0.7 : 0.9) : 0.75) * hype * (s === this.shells[1] && d.mode !== 3 ? 0.85 : 1); s.material.uniforms.uAmp.value = 0.1 + Math.min(0.25, speed * 0.01); }
    this.shells[0].scale.set(1, hype > 1 ? 1.15 : 1, 1);
    this.ground.material.uniforms.uTime.value = t; this.ground.material.uniforms.uInt.value = 0.85 * hype; this.ground.rotation.z = t * 0.25;
    this.pm.uniforms.uTime.value = t;
    // particles
    this.acc += dt * d.rate * hype;
    for (let i = 0; i < this.N; i++) {
      const p = this.P[i];
      if (p.life >= p.max) { if (d.parts !== "orbit" && this.acc >= 1) { this.acc -= 1; this.spawn(p, i); } else { this.alpha[i] = 0; continue; } }
      p.life += dt; const u = p.life / p.max;
      if (d.parts === "orbit") { p.a += p.sp * dt; this.pos[i * 3] = Math.cos(p.a) * p.r; this.pos[i * 3 + 2] = Math.sin(p.a) * p.r; this.pos[i * 3 + 1] = p.y + Math.sin(t * 2 + i) * 0.15; this.alpha[i] = 0.55 + 0.45 * Math.sin(t * 5 + i * 3); this.size[i] = p.s * this.k * 10; this.mix[i] = p.mixv; continue; }
      if (d.parts === "spiral") { p.a += p.sp * dt; p.y += p.vy * dt; this.pos[i * 3] = Math.cos(p.a) * p.r; this.pos[i * 3 + 2] = Math.sin(p.a) * p.r; this.pos[i * 3 + 1] = p.y; }
      else if (d.parts === "petals") { p.a += dt * 1.4; p.y += p.vy * dt; this.pos[i * 3] = Math.cos(p.a) * p.r + Math.sin(t * 3 + i) * 0.3; this.pos[i * 3 + 2] = Math.sin(p.a) * p.r; this.pos[i * 3 + 1] = p.y; }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (d.parts === "spark") { p.vx *= 0.9; p.vz *= 0.9; } if (d.parts === "fall") p.x += Math.sin(t * 2 + i) * dt * 0.4; this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z; }
      this.alpha[i] = (u < 0.15 ? u / 0.15 : 1 - Math.max(0, (u - 0.6) / 0.4)) * (d.smoke ? 0.55 : 1);
      this.size[i] = p.s * this.k * 10 * (d.parts === "rise" && !d.smoke ? 1 - u * 0.6 : d.smoke ? 0.6 + u : 1); this.mix[i] = d.mode === 4 ? p.mixv : u;
    }
    const ga = this.points.geometry.attributes; ga.position.needsUpdate = ga.aSize.needsUpdate = ga.aAlpha.needsUpdate = ga.aMix.needsUpdate = true;
    // orbiters
    for (const o of this.orbs) { const a = o.ph + t * o.sp; o.o.position.set(Math.cos(a) * o.r, o.h + Math.sin(a * 2) * 0.25 + (o.tilt ? Math.sin(a) * o.tilt * o.r * 0.3 : 0), Math.sin(a) * o.r); o.o.rotation.y += dt * 2; if (o.spin) o.o.rotation.x += dt * 3; }
    if (this.crown) this.crown.rotation.y += dt * 0.8;
    if (this.halo) { this.halo.rotation.z += dt; this.halo.position.y = (this.av.dims.height || 5.2) + 0.6 * this.k + Math.sin(t * 2) * 0.08; }
    if (this.rays) { this.rays.rotation.z = t * 0.15; this.raysMat.uniforms.uI.value = 0.45 * hype + Math.sin(t * 2) * 0.08; }
    if (this.arcs) { this.arcT = (this.arcT || 0) - dt; if (this.arcT <= 0) { this.arcT = 0.07; const k = this.k; for (const l of this.arcs) { l.visible = Math.random() < 0.7 * hype; const p = l.geometry.attributes.position.array; let a = Math.random() * TAU, y = rnd(0.3, 5) * k; for (let j = 0; j < 8; j++) { a += rnd(-0.5, 0.5); y += rnd(-0.5, 0.6) * k; const r = rnd(0.8, 1.5) * k; p[j * 3] = Math.cos(a) * r; p[j * 3 + 1] = y; p[j * 3 + 2] = Math.sin(a) * r; } l.geometry.attributes.position.needsUpdate = true; } } }
  }
  dispose() { this.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
}

// ================================================================ pets (little voxel buddies)
const bx = (w, h, d, c, e = 0) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: e || 0x000000, emissiveIntensity: e ? 0.8 : 0 }));
const eye = (x, y, z, c = 0x101018) => { const m = bx(0.09, 0.12, 0.04, c); m.position.set(x, y, z); return m; };
function buildPet(id, neon) {
  const g = new THREE.Group(), N = new THREE.Color(neon || "#4ff0c8").getHex(), parts = { wings: [], spin: [], tail: null };
  if (id === "cat") { const b = bx(0.7, 0.45, 0.45, 0x2a2a34); const h = bx(0.5, 0.45, 0.45, 0x2a2a34); h.position.set(0, 0.32, 0.38); const e1 = bx(0.12, 0.16, 0.06, 0x2a2a34), e2 = e1.clone(); e1.position.set(-0.15, 0.6, 0.38); e2.position.set(0.15, 0.6, 0.38); const t = bx(0.1, 0.1, 0.55, N, N); t.position.set(0, 0.25, -0.45); t.rotation.x = 0.7; g.add(b, h, e1, e2, t, eye(-0.11, 0.36, 0.61, N), eye(0.11, 0.36, 0.61, N)); b.rotation.y = Math.PI / 2; b.scale.set(1, 1, 1); parts.tail = t; }
  else if (id === "drone") { const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8dce8, metalness: 0.6, roughness: 0.3 })); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), glowMat(N, 1)); lens.position.set(0, 0, 0.32); g.add(b, lens); for (const [x, z] of [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.25], [0.42, 0.25]]) { const arm = bx(0.06, 0.04, 0.06, 0x555a66); arm.position.set(x, 0.12, z); const r = bx(0.36, 0.02, 0.06, 0x222428); r.position.set(x, 0.17, z); g.add(arm, r); parts.spin.push(r); } }
  else if (id === "dragon") { const C = 0x3aa860; const b = bx(0.5, 0.4, 0.7, C); const h = bx(0.4, 0.35, 0.45, C); h.position.set(0, 0.25, 0.5); const sn = bx(0.25, 0.18, 0.2, C); sn.position.set(0, 0.18, 0.78); const t = bx(0.15, 0.15, 0.55, C); t.position.set(0, 0, -0.55); for (const s of [-1, 1]) { const w = bx(0.6, 0.04, 0.4, 0x7af0a0); w.geometry.translate(0.3 * s, 0, 0); w.position.set(0.2 * s, 0.2, 0); g.add(w); parts.wings.push({ m: w, s }); const horn = bx(0.06, 0.2, 0.06, 0xfff0c8); horn.position.set(0.12 * s, 0.5, 0.42); g.add(horn); } g.add(b, h, sn, t, eye(-0.1, 0.33, 0.73, 0xffd23b), eye(0.1, 0.33, 0.73, 0xffd23b)); parts.tail = t; }
  else if (id === "ghost") { const m = new THREE.MeshStandardMaterial({ color: 0xf4f6ff, emissive: 0x9fb0ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.35, 6, 12), m); g.add(b, eye(-0.1, 0.12, 0.29), eye(0.1, 0.12, 0.29)); const mo = bx(0.1, 0.08, 0.04, 0x101018); mo.position.set(0, -0.02, 0.3); g.add(mo); }
  else if (id === "slime") { const b = bx(0.6, 0.45, 0.6, 0x6aff6a, 0x1a8a1a); b.material.transparent = true; b.material.opacity = 0.85; g.add(b, eye(-0.13, 0.08, 0.31), eye(0.13, 0.08, 0.31)); parts.squish = b; }
  else if (id === "star") { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.16 : 0.38, a = (i / 10) * TAU + Math.PI / 2; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xffe27a, emissive: 0xffb03b, emissiveIntensity: 0.9 })); m.geometry.center(); g.add(m, eye(-0.08, 0.04, 0.08), eye(0.08, 0.04, 0.08)); parts.spin.push(m); }
  else if (id === "penguin") { const b = bx(0.45, 0.6, 0.4, 0x1a1c24); const belly = bx(0.32, 0.45, 0.05, 0xf4f4f8); belly.position.set(0, -0.04, 0.21); const bk = bx(0.14, 0.08, 0.14, 0xffa020); bk.position.set(0, 0.12, 0.26); for (const s of [-1, 1]) { const w = bx(0.06, 0.35, 0.22, 0x1a1c24); w.position.set(0.26 * s, -0.02, 0); g.add(w); parts.wings.push({ m: w, s, flap: true }); } g.add(b, belly, bk, eye(-0.09, 0.2, 0.21, 0xffffff), eye(0.09, 0.2, 0.21, 0xffffff)); }
  else if (id === "fox") { const C = 0xff8a2a; const b = bx(0.42, 0.38, 0.7, C); const h = bx(0.42, 0.38, 0.38, C); h.position.set(0, 0.25, 0.48); const sn = bx(0.18, 0.14, 0.18, 0xf4e8d8); sn.position.set(0, 0.17, 0.72); for (const s of [-1, 1]) { const ear = bx(0.12, 0.2, 0.06, C); ear.position.set(0.13 * s, 0.53, 0.45); g.add(ear); } const t = bx(0.2, 0.2, 0.5, 0xffffff); t.position.set(0, 0.1, -0.55); t.rotation.x = 0.5; g.add(b, h, sn, t, eye(-0.1, 0.3, 0.68), eye(0.1, 0.3, 0.68)); parts.tail = t; }
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return { g, parts };
}
class Pet {
  constructor(av, id) {
    this.av = av; this.id = id; const P = buildPet(id, av.desc.neon); this.g = P.g; this.parts = P.parts; this.t = Math.random() * 10;
    this.hold = new THREE.Group(); this.hold.add(this.g); av.root.add(this.hold);
    const H = (av.dims && av.dims.height) || 5.2; this.base = V(-2.1, H * 0.78, 0.5); this.g.scale.setScalar(0.85); // beside you, a little in front: out of the camera's way
    this.hold.position.copy(this.base); this.sway = 0;
  }
  update(dt, speed) {
    this.t += dt; const t = this.t, p = this.parts;
    this.hold.visible = !this.av.hideAura;
    this.sway += (Math.min(1.2, speed * 0.04) - this.sway) * Math.min(1, dt * 3);
    const bob = this.id === "slime" || this.id === "penguin" ? Math.abs(Math.sin(t * 4)) * 0.35 : Math.sin(t * 2.2) * 0.25;
    this.hold.position.set(this.base.x, this.base.y + bob, this.base.z - this.sway * 0.9);
    this.g.rotation.y = Math.sin(t * 0.7) * 0.4; this.g.rotation.x = this.sway * 0.35;
    if (this.cheer > 0) { this.cheer -= dt; this.g.rotation.y += (1 - this.cheer) * TAU * 2; this.hold.position.y += Math.sin(this.cheer * Math.PI) * 1.2; }
    for (const w of p.wings) w.flap ? (w.m.rotation.z = w.s * (0.3 + Math.sin(t * 10) * 0.3)) : (w.m.rotation.z = w.s * Math.sin(t * 12) * 0.6);
    for (const s of p.spin) s.rotation.y += dt * (this.id === "drone" ? 30 : 2);
    if (p.tail) p.tail.rotation.y = Math.sin(t * 5) * 0.4;
    if (p.squish) p.squish.scale.set(1 + Math.sin(t * 8) * 0.08, 1 - Math.sin(t * 8) * 0.08, 1 + Math.sin(t * 8) * 0.08);
  }
  dispose() { this.hold.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
}

// ================================================================ hooks into every avatar
Avatar.cos = (av) => {
  if (av.cosAura) av.cosAura.dispose(); if (av.cosPet) av.cosPet.dispose(); av.cosAura = av.cosPet = null;
  const d = av.desc, a = cosById("aura", d.aura), p = cosById("pet", d.pet);
  try { if (a) av.cosAura = new Aura(av, a); if (p) av.cosPet = new Pet(av, p.id); } catch (e) { /* a cosmetic should never break a fighter */ }
};
Avatar.cosU = (av, dt, speed) => { if (av.cosAura) av.cosAura.update(dt, speed); if (av.cosPet) av.cosPet.update(dt, speed); };

// ================================================================ KO effects (played when YOU get the KO)
export function koFx(g, id, victim, killer) {
  const c = victim.chestV(V()), fx = g.fx, temp = (o, life, tick) => { g.scene.add(o); let t = 0; g.projectiles.push((dt) => { t += dt; const u = t / life; if (u >= 1) { g.scene.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); return false; } tick(u, t, dt); return true; }); };
  if (killer && killer.av && killer.av.cosPet) killer.av.cosPet.cheer = 1;
  if (id === "fireworks") { const cols = [0xff3b6a, 0x3bd8ff, 0xffd23b, 0x7bff9a]; for (let k = 0; k < 5; k++) setTimeout(() => { const p = c.clone().add(V(rnd(-5, 5), rnd(6, 12), rnd(-5, 5))), col = cols[k % 4]; fx.burst({ pos: p, n: 30, cell: "star", color: 0xffffff, color2: col, radius: 0.5, speed: [10, 22], size: [1.8, 0.3], life: [0.5, 0.9], gravity: 6, bright: 2.4 }); fx.ring(p, { color: col, r1: 6, dur: 0.4 }); g.sfx3("clap", p); }, k * 220); }
  else if (id === "pixels") { const grp = new THREE.Group(), cubes = []; for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: [0xff3bd6, 0x3bd8ff, 0xffd23b, 0x7bff9a][k % 4], toneMapped: false })); const v = V(rnd(-1, 1), rnd(0.3, 1.4), rnd(-1, 1)).normalize().multiplyScalar(rnd(10, 22)); grp.add(m); cubes.push({ m, v }); } grp.position.copy(c); temp(grp, 1.6, (u, t, dt) => cubes.forEach((q) => { q.v.y -= 30 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 6; q.m.scale.setScalar(Math.max(0.01, 1 - u)); })); g.sfx3("ding", c); }
  else if (id === "lightning") { const top = c.clone().add(V(0, 60, 0)); for (let k = 0; k < 3; k++) fx.bolt(top.clone().add(V(rnd(-3, 3), 0, rnd(-3, 3))), c, { color: k ? 0x9fd8ff : 0xffffff, width: k ? 0.4 : 0.8, dur: 0.45, segs: 10, jag: 1.2 }); fx.flash = Math.max(fx.flash, 0.4); fx.flashColor = "#cfe8ff"; fx.flip("explosion2", c, { size: 12, tint: 0x9fd8ff }); g.sfx3("zap", c); g.sfx3("boom", c); }
  else if (id === "confetti") { const grp = new THREE.Group(), bits = []; for (let k = 0; k < 70; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.18), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.9, 0.6), side: THREE.DoubleSide, toneMapped: false })); const v = V(rnd(-1, 1), rnd(0.8, 2), rnd(-1, 1)).normalize().multiplyScalar(rnd(8, 18)); grp.add(m); bits.push({ m, v, s: rnd(4, 10) }); } grp.position.copy(c); temp(grp, 2.4, (u, t, dt) => bits.forEach((b) => { b.v.y -= 14 * dt; b.v.multiplyScalar(0.98); b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * b.s; b.m.rotation.y += dt * b.s * 0.7; })); g.sfx3("clap", c); }
  else if (id === "blackhole") { const core = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x000000 })), ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 8, 40), glowMat(0xb44bff, 0.9)); const grp = new THREE.Group(); grp.add(core, ring); grp.position.copy(c); temp(grp, 1.5, (u, t) => { const s = u < 0.7 ? u / 0.7 * 2.2 : 2.2 * (1 - (u - 0.7) / 0.3); grp.scale.setScalar(Math.max(0.01, s)); ring.rotation.x = t * 5; ring.rotation.y = t * 3; if (Math.random() < 0.6) fx.burst({ pos: c.clone().add(V(rnd(-6, 6), rnd(-3, 3), rnd(-6, 6))), n: 1, cell: "spark", color: 0xffffff, color2: 0xb44bff, speed: [-14, -6], size: [1.2, 0.2], life: [0.3, 0.5], bright: 2 }); }); g.sfx3("vortex", c); setTimeout(() => fx.flip("explosion2", c, { size: 10, tint: 0xb44bff }), 1350); }
  else if (id === "stars") { for (let k = 0; k < 10; k++) setTimeout(() => { const p = c.clone().add(V(rnd(-4, 4), 0, rnd(-4, 4))), top = p.clone().add(V(rnd(-8, 8), 35, rnd(-8, 8))); fx.bolt(top, p, { color: 0xffe27a, width: 0.35, dur: 0.3, segs: 2, jag: 0 }); fx.burst({ pos: p, n: 8, cell: "star", color: 0xffffff, color2: 0xffd23b, speed: [4, 10], size: [1.4, 0.2], life: [0.3, 0.6], bright: 2.2 }); }, k * 90); g.sfx3("ding", c); }
}

// ================================================================ revolver skins
export function applyGunSkin(f, rv) {
  const s = cosById("gunskin", f.av && f.av.desc.gunskin); if (!s || !rv) return;
  for (const part of [rv.hand, rv.hip]) if (part && part.body) part.body.traverse((o) => { if (o.isMesh && o.material) { const m = o.material; if (m.color) m.color.setHex(s.color); if ("metalness" in m) { m.metalness = s.metal; m.roughness = s.rough; } if (m.emissive) { m.emissive.setHex(s.emissive); m.emissiveIntensity = 1; } m.map = null; m.needsUpdate = true; } });
}
