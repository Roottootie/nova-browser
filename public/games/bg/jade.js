// Neon Battlegrounds: Jade Coil, an original sky-serpent dragon wrapped around a small misty planet.
// It stays still in space (you can fly there and land on the planet). Everything is built from code, no model files.
// Design: jade-green scales, pearl-white belly, gold fin-mane along the back, branching antlers,
// long whiskers, four little clawed legs, and a glowing pearl held near its head.
import * as THREE from "three";

export const JADE = { c: new THREE.Vector3(-26000, 21000, 31000), r: 3200 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const SCALE_VS = `varying vec2 vUv; varying vec3 vN, vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SCALE_FS = `
uniform vec3 uSun; uniform float uT;
varying vec2 vUv; varying vec3 vN, vW;
void main(){
  // scales: offset rows of rounded cells along the body (u = along, v = around)
  vec2 g = vec2(vUv.x * 900.0, vUv.y * 14.0); g.x += floor(g.y) * 0.5;
  vec2 f = fract(g) - 0.5; float cell = smoothstep(0.5, 0.18, length(f * vec2(1.0, 1.35)));
  float belly = smoothstep(0.16, 0.05, abs(vUv.y - 0.5)); // a pearly stripe under the body
  vec3 jade = mix(vec3(0.03, 0.32, 0.24), vec3(0.18, 0.78, 0.55), cell);
  vec3 pearl = mix(vec3(0.82, 0.86, 0.78), vec3(1.0, 0.97, 0.9), fract(vUv.x * 300.0) > 0.5 ? 1.0 : 0.85);
  vec3 col = mix(jade, pearl, belly);
  float light = 0.35 + 0.75 * max(dot(normalize(vN), normalize(uSun)), 0.0);
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 2.5);
  col = col * light + vec3(0.2, 1.0, 0.7) * rim * 0.45 + vec3(0.1, 0.5, 0.35) * 0.08 * (0.5 + 0.5 * sin(uT * 1.3 + vUv.x * 40.0));
  gl_FragColor = vec4(col, 1.0);
}`;
const PLANET_FS = `
uniform vec3 uSun; varying vec3 vN, vW; varying vec2 vUv;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 N = normalize(vN), p = N * 4.0; float m = n(p) * 0.6 + n(p * 2.3) * 0.3 + n(p * 5.1) * 0.1;
  vec3 col = mix(vec3(0.05, 0.16, 0.2), vec3(0.16, 0.42, 0.42), smoothstep(0.35, 0.7, m)); // misty teal lands
  col = mix(col, vec3(0.75, 0.88, 0.86), smoothstep(0.66, 0.8, n(p * 1.6 + 7.0)) * 0.6); // cloud bands
  float light = 0.25 + 0.85 * max(dot(N, normalize(uSun)), 0.0);
  gl_FragColor = vec4(col * light, 1.0);
}`;

function glowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}
// the dragon's path: a coil around the planet that rises and dips, from tail (t=0) to head (t=1)
function coilCurve(R) {
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64, a = t * Math.PI * 2 * 2.15, r = R * (1.2 + 0.07 * Math.sin(t * 19));
    pts.push(V(Math.cos(a) * r, R * (0.75 - 1.35 * t) + Math.sin(t * 23) * R * 0.08, Math.sin(a) * r));
  }
  return new THREE.CatmullRomCurve3(pts);
}
export function buildJade() {
  const root = new THREE.Group(); root.position.copy(JADE.c); const R = JADE.r, uni = { uSun: { value: V(1, 0.6, 0.4).normalize() }, uT: { value: 0 } };
  // the planet + a soft atmosphere
  const planet = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: SCALE_VS, fragmentShader: PLANET_FS }));
  root.add(planet);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 64, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: "varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: "varying vec3 vN, vW; void main(){ float r = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 3.0); gl_FragColor = vec4(vec3(0.35, 1.0, 0.75) * r, r); }" }));
  root.add(atmo);
  // the body: a tube that tapers toward the tail
  const curve = coilCurve(R), BR = R * 0.13, seg = 900, around = 18;
  const tube = new THREE.TubeGeometry(curve, seg, BR, around, false), pos = tube.attributes.position, uv = tube.attributes.uv;
  for (let i = 0; i < pos.count; i++) { // pull each ring toward the centre line: thin tail, full neck
    const u = uv.getX(i), c = curve.getPointAt(Math.min(1, u)), k = 0.25 + 0.75 * Math.pow(Math.min(1, u * 1.25), 0.7) * (u > 0.94 ? 1 - (u - 0.94) * 6 : 1);
    pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k);
  }
  tube.computeVertexNormals();
  const scaleMat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: SCALE_VS, fragmentShader: SCALE_FS });
  root.add(new THREE.Mesh(tube, scaleMat));
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc23b, emissive: 0x6a4000, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide });
  const pearlM = new THREE.MeshStandardMaterial({ color: 0xf4f0e2, roughness: 0.35, metalness: 0.1 });
  const frame = (t) => { const p = curve.getPointAt(t), T = curve.getTangentAt(t).normalize(), out = p.clone().setY(0).normalize(), up = V().crossVectors(T, out).normalize(); const side = V().crossVectors(up, T).normalize(); return { p, T, up, side }; };
  const radiusAt = (t) => BR * (0.25 + 0.75 * Math.pow(Math.min(1, t * 1.25), 0.7));
  // gold fin-mane along the back
  const fins = new THREE.Group(); root.add(fins);
  const fs = new THREE.Shape(); fs.moveTo(-0.5, 0); fs.quadraticCurveTo(-0.45, 0.7, 0.35, 1.25); fs.quadraticCurveTo(0.1, 0.55, 0.5, 0); fs.lineTo(-0.5, 0);
  const finGeo = new THREE.ShapeGeometry(fs, 6); finGeo.rotateY(Math.PI / 2); // a swept-back blade, flat along the body
  for (let i = 0; i < 230; i++) {
    const t = 0.03 + (i / 230) * 0.92, F = frame(t), r = radiusAt(t), m = new THREE.Mesh(finGeo, gold);
    m.position.copy(F.p).addScaledVector(F.up, r * 0.8);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.side, F.up, F.T).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
    const sz = r * (0.75 + 0.3 * Math.sin(i * 0.9)); m.scale.set(sz, sz, sz);
    m.userData.base = m.quaternion.clone(); m.userData.i = i; fins.add(m);
  }
  // four little legs with three claws each
  for (const t of [0.28, 0.36, 0.66, 0.74]) {
    const F = frame(t), r = radiusAt(t), leg = new THREE.Group(); leg.position.copy(F.p); root.add(leg);
    const dir = F.side.clone().multiplyScalar(t === 0.28 || t === 0.66 ? 1 : -1).addScaledVector(F.up, -0.6).normalize();
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.18, r * 1.3, 8), scaleMat); thigh.position.copy(dir.clone().multiplyScalar(r * 1.1)); thigh.quaternion.setFromUnitVectors(V(0, 1, 0), dir); leg.add(thigh);
    for (let c = -1; c <= 1; c++) { const claw = new THREE.Mesh(new THREE.ConeGeometry(r * 0.07, r * 0.4, 6), pearlM); claw.position.copy(dir.clone().multiplyScalar(r * 1.85)).addScaledVector(F.T, c * r * 0.13); claw.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().addScaledVector(F.T, c * 0.3).normalize()); leg.add(claw); }
  }
  // the head at the front of the coil
  const H = frame(0.995), hr = radiusAt(0.95) * 1.7, head = new THREE.Group(); head.position.copy(H.p).addScaledVector(H.T, hr * 0.6); root.add(head);
  const look = new THREE.Matrix4().makeBasis(H.side, H.up, H.T); head.quaternion.setFromRotationMatrix(look);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(hr * 1.05, 24, 16), scaleMat); skull.scale.set(1, 0.85, 1.25); head.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(hr * 1.1, hr * 0.62, hr * 1.7), scaleMat); snout.position.set(0, -hr * 0.12, hr * 1.35); head.add(snout);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(hr * 0.95, hr * 0.28, hr * 1.5), pearlM); jaw.position.set(0, -hr * 0.55, hr * 1.2); jaw.rotation.x = 0.22; head.add(jaw);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffe066, toneMapped: false }); head.userData.q0 = head.quaternion.clone();
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.17, 12, 8), eyeM); eye.position.set(s * hr * 0.58, hr * 0.22, hr * 0.75); head.add(eye);
    // branching antlers
    const ant = new THREE.Group(); ant.position.set(s * hr * 0.45, hr * 0.75, -hr * 0.1); ant.rotation.set(-0.6, 0, s * -0.35); head.add(ant);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.06, hr * 0.1, hr * 1.6, 6), gold); stem.position.y = hr * 0.8; ant.add(stem);
    for (const [y, a] of [[0.55, 0.9], [1.0, -0.8], [1.35, 0.7]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.035, hr * 0.06, hr * 0.7, 5), gold); b.position.set(0, hr * y, 0); b.rotation.z = a * s; b.translateY(hr * 0.3); ant.add(b); }
    // long whiskers
    const wc = new THREE.CatmullRomCurve3([V(s * hr * 0.5, -hr * 0.05, hr * 2.0), V(s * hr * 1.6, -hr * 0.4, hr * 2.3), V(s * hr * 2.8, -hr * 1.4, hr * 1.6), V(s * hr * 3.4, -hr * 2.6, hr * 0.3)]);
    const wh = new THREE.Mesh(new THREE.TubeGeometry(wc, 24, hr * 0.045, 6, false), gold); head.add(wh); wh.userData.s = s;
  }
  const mane = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.9, hr * 2.2, 10, 1, true), gold); mane.position.set(0, hr * 0.35, -hr * 0.9); mane.rotation.x = -1.9; head.add(mane);
  // the glowing pearl it holds
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(hr * 0.38, 32, 16), new THREE.MeshBasicMaterial({ color: 0xc8ffe8, toneMapped: false }));
  pearl.position.copy(head.position).addScaledVector(H.up, -hr * 1.6).addScaledVector(H.T, hr * 2.2); root.add(pearl);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0x9fffe0, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(hr * 2.6); halo.userData.base = hr * 2.6; pearl.add(halo);
  const light = new THREE.PointLight(0x9fffe0, 3, R * 2.5, 1.2); pearl.add(light);
  root.userData = { uni, fins, pearl, halo, head, eyeM, curve, radiusAt, frame, pearlHome: pearl.position.clone(), pearlR: hr * 0.38 };
  return root;
}
export function tickJade(root, t, sun) {
  const u = root.userData; if (!u.uni) return;
  u.uni.uT.value = t; if (sun) u.uni.uSun.value.copy(sun);
  for (const m of u.fins.children) { m.quaternion.copy(m.userData.base); m.rotateX(Math.sin(t * 1.6 + m.userData.i * 0.22) * 0.15); } // the mane ripples
  u.halo.scale.setScalar(u.halo.userData.base * (1 + Math.sin(t * 2) * 0.08));
}
// standing on top of the planet (the dragon itself is just to look at)
export function jadeGround(x, z, y) {
  const C = JADE.c, dx = x - C.x, dz = z - C.z, h2 = JADE.r * JADE.r - dx * dx - dz * dz;
  if (h2 <= 0 || y < C.y) return -Infinity;
  const top = C.y + Math.sqrt(h2);
  return y < top + 80 ? top : -Infinity;
}
export const nearJade = (p) => p.distanceTo(JADE.c) < JADE.r * 1.4 && p.y > JADE.c.y;
