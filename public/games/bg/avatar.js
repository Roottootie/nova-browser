// Neon Battlegrounds — blocky build-your-own avatars with procedural, pose-blended animation.
import * as THREE from "three";

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, opts)));
  return matCache.get(key);
}
function glowMat(color, k = 1.8) {
  const key = "glow" + color + k;
  if (!matCache.has(key)) { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(k); matCache.set(key, m); }
  return matCache.get(key);
}

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  return t;
}

// ---------- faces ----------
function drawFace(g, s, face, skin, neon) {
  g.fillStyle = skin; g.fillRect(0, 0, s, s);
  const ink = "#1a1420";
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = "round"; g.lineWidth = s * 0.05;
  const eye = (x, y, w = 0.07, h = 0.13) => { g.beginPath(); g.ellipse(s * x, s * y, s * w, s * h, 0, 0, Math.PI * 2); g.fill(); };
  const shine = (x, y) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(s * x, s * y, s * 0.025, 0, 7); g.fill(); g.fillStyle = ink; };
  const arc = (x, y, r, a0, a1) => { g.beginPath(); g.arc(s * x, s * y, s * r, a0, a1); g.stroke(); };
  const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(s * x0, s * y0); g.lineTo(s * x1, s * y1); g.stroke(); };
  switch (face) {
    case "smile": eye(0.35, 0.42); eye(0.65, 0.42); shine(0.37, 0.38); shine(0.67, 0.38); arc(0.5, 0.58, 0.16, 0.25, Math.PI - 0.25); break;
    case "grin":
      eye(0.35, 0.4); eye(0.65, 0.4);
      g.beginPath(); g.moveTo(s * 0.3, s * 0.62); g.quadraticCurveTo(s * 0.5, s * 0.86, s * 0.7, s * 0.62); g.closePath(); g.fill();
      g.fillStyle = "#fff"; g.fillRect(s * 0.34, s * 0.62, s * 0.32, s * 0.05); break;
    case "focus":
      eye(0.35, 0.44, 0.065, 0.1); eye(0.65, 0.44, 0.065, 0.1);
      line(0.25, 0.3, 0.44, 0.34); line(0.75, 0.3, 0.56, 0.34); line(0.42, 0.68, 0.58, 0.68); break;
    case "shades":
      g.fillStyle = "#0d0d14"; g.fillRect(s * 0.2, s * 0.34, s * 0.25, s * 0.15); g.fillRect(s * 0.55, s * 0.34, s * 0.25, s * 0.15); g.fillRect(s * 0.44, s * 0.37, s * 0.12, s * 0.04);
      g.fillStyle = neon; g.fillRect(s * 0.23, s * 0.36, s * 0.08, s * 0.03); g.fillRect(s * 0.58, s * 0.36, s * 0.08, s * 0.03);
      g.fillStyle = ink; arc(0.5, 0.6, 0.12, 0.35, Math.PI - 0.6); break;
    case "angry":
      eye(0.35, 0.46, 0.07, 0.09); eye(0.65, 0.46, 0.07, 0.09);
      g.lineWidth = s * 0.06; line(0.22, 0.28, 0.45, 0.38); line(0.78, 0.28, 0.55, 0.38);
      g.lineWidth = s * 0.05; arc(0.5, 0.78, 0.12, Math.PI + 0.5, Math.PI * 2 - 0.5); break;
    case "happy": arc(0.35, 0.46, 0.07, Math.PI + 0.3, Math.PI * 2 - 0.3); arc(0.65, 0.46, 0.07, Math.PI + 0.3, Math.PI * 2 - 0.3); arc(0.5, 0.58, 0.14, 0.2, Math.PI - 0.2);
      g.fillStyle = "rgba(255,90,140,.35)"; g.beginPath(); g.arc(s * 0.22, s * 0.6, s * 0.07, 0, 7); g.arc(s * 0.78, s * 0.6, s * 0.07, 0, 7); g.fill(); break;
    case "smirk": eye(0.35, 0.42, 0.065, 0.11); eye(0.65, 0.42, 0.065, 0.11); line(0.62, 0.3, 0.76, 0.27); g.beginPath(); g.moveTo(s * 0.38, s * 0.68); g.quadraticCurveTo(s * 0.55, s * 0.7, s * 0.66, s * 0.6); g.stroke(); break;
    case "visor":
      g.fillStyle = "#0b0c12"; g.fillRect(s * 0.12, s * 0.32, s * 0.76, s * 0.2);
      g.fillStyle = neon; g.fillRect(s * 0.16, s * 0.39, s * 0.68, s * 0.06);
      g.fillStyle = ink; line(0.4, 0.7, 0.6, 0.7); break;
  }
}

function drawShirt(g, s, d, back) {
  const c1 = d.shirtColor, c2 = d.shirt2;
  g.fillStyle = c1; g.fillRect(0, 0, s, s);
  switch (d.shirt) {
    case "tee": g.fillStyle = c2; if (!back) { g.beginPath(); g.ellipse(s / 2, 0, s * 0.18, s * 0.1, 0, 0, Math.PI); g.fill(); } break;
    case "stripe": g.fillStyle = c2; for (let y = 0.12; y < 1; y += 0.24) g.fillRect(0, s * y, s, s * 0.1); break;
    case "split": g.fillStyle = c2; g.fillRect(s / 2, 0, s / 2, s); break;
    case "hoodie":
      g.fillStyle = "rgba(0,0,0,.18)";
      if (!back) { g.fillRect(s * 0.25, s * 0.62, s * 0.5, s * 0.22); g.fillStyle = c2; g.fillRect(s * 0.4, s * 0.05, s * 0.04, s * 0.32); g.fillRect(s * 0.56, s * 0.05, s * 0.04, s * 0.32); }
      else { g.fillRect(s * 0.2, 0, s * 0.6, s * 0.22); }
      break;
    case "jacket":
      if (!back) { g.fillStyle = c2; g.fillRect(s * 0.36, 0, s * 0.28, s); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(s * 0.495, 0, s * 0.01, s); g.fillStyle = c1; g.beginPath(); g.moveTo(s * 0.36, 0); g.lineTo(s * 0.5, s * 0.3); g.lineTo(s * 0.36, s * 0.3); g.fill(); g.beginPath(); g.moveTo(s * 0.64, 0); g.lineTo(s * 0.5, s * 0.3); g.lineTo(s * 0.64, s * 0.3); g.fill(); }
      else { g.fillStyle = c2; g.beginPath(); g.moveTo(s * 0.5, s * 0.25); g.lineTo(s * 0.62, s * 0.45); g.lineTo(s * 0.5, s * 0.65); g.lineTo(s * 0.38, s * 0.45); g.fill(); }
      break;
    case "tank": g.fillStyle = d.skin; if (!back) { g.beginPath(); g.ellipse(s / 2, 0, s * 0.2, s * 0.18, 0, 0, Math.PI); g.fill(); } g.fillRect(0, 0, s * 0.14, s * 0.5); g.fillRect(s * 0.86, 0, s * 0.14, s * 0.5); break;
    case "gi":
      g.strokeStyle = c2; g.lineWidth = s * 0.07;
      if (!back) { g.beginPath(); g.moveTo(s * 0.22, 0); g.lineTo(s * 0.62, s * 0.72); g.moveTo(s * 0.78, 0); g.lineTo(s * 0.5, s * 0.5); g.stroke(); }
      g.fillStyle = c2; g.fillRect(0, s * 0.74, s, s * 0.1); break;
  }
}

const SLEEVE = { tee: 0.45, stripe: 0.45, split: 0.45, hoodie: 1, jacket: 1, tank: 0, gi: 0.8 };

export class Avatar {
  constructor(desc, opts = {}) {
    this.desc = Object.assign({}, desc);
    this.root = new THREE.Group();
    this.pose = Avatar.basePose();
    this.time = Math.random() * 10;
    this.capeSwing = 0; this.vel = new THREE.Vector3();
    this.shadows = !!opts.shadows;
    this.build();
  }

  static basePose() {
    return { bx: 0, by: 0, bz: 0, bh: 0, tx: 0, ty: 0, tz: 0, hx: 0, hy: 0, lax: 0, lay: 0, laz: 0.08, rax: 0, ray: 0, raz: -0.08, llx: 0, llz: 0.02, rlx: 0, rlz: -0.02, lle: 0, rle: 0 };
  }

  dispose() {
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) { m.map.dispose(); m.dispose(); } }); });
  }

  build() {
    const d = this.desc;
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    const B = { classic: [2, 1, 1, 1], slim: [1.7, 0.9, 0.85, 0.95], buff: [2.5, 1.25, 1.25, 1.1] }[d.build] || [2, 1, 1, 1];
    const TW = B[0], TD = B[1], AW = B[2], LW = B[3] * TW / 2;
    const TH = 2, AL = 2, LL = 2, HS = 1.22;
    this.dims = { TW, TD, AW, LW, TH, AL, LL, HS, height: LL + TH + HS };

    const skinM = mat(d.skin), pantsM = mat(d.pants), shoesM = mat(d.shoes), shirtM = mat(d.shirtColor), neonM = glowMat(d.neon);
    const faceTex = canvasTex(128, 128, (g, w) => drawFace(g, w, d.face, d.skin, d.neon));
    const frontTex = canvasTex(128, 128, (g, w) => drawShirt(g, w, d, false));
    const backTex = canvasTex(128, 128, (g, w) => drawShirt(g, w, d, true));
    const faceM = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.55 });
    const frontM = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.6 });
    const backM = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.6 });

    const body = new THREE.Group(); body.position.y = LL; this.root.add(body); this.body = body;
    const torso = new THREE.Group(); body.add(torso); this.torso = torso;
    const tm = new THREE.Mesh(box(TW, TH, TD), [shirtM, shirtM, shirtM, shirtM, frontM, backM]);
    tm.position.y = TH / 2; torso.add(tm);
    const belt = new THREE.Mesh(box(TW + 0.04, 0.16, TD + 0.04), neonM); belt.position.y = 0.08; torso.add(belt);

    const head = new THREE.Group(); head.position.y = TH; torso.add(head); this.head = head;
    const hm = new THREE.Mesh(box(HS, HS, HS), [skinM, skinM, skinM, skinM, faceM, skinM]);
    hm.position.y = HS / 2 + 0.04; head.add(hm);
    const neck = new THREE.Mesh(box(0.5, 0.2, 0.5), skinM); neck.position.y = 0.05; head.add(neck);

    const sleeve = SLEEVE[d.shirt] ?? 0.45;
    const arm = (side) => {
      const p = new THREE.Group(); p.position.set(side * (TW / 2 + AW / 2), TH - 0.35, 0); torso.add(p);
      const sl = sleeve * AL;
      if (sl > 0) { const m = new THREE.Mesh(box(AW, sl, TD), shirtM); m.position.y = 0.35 - sl / 2; p.add(m); }
      if (sl < AL) { const m = new THREE.Mesh(box(AW * 0.96, AL - sl, TD * 0.96), skinM); m.position.y = 0.35 - sl - (AL - sl) / 2; p.add(m); }
      const band = new THREE.Mesh(box(AW + 0.05, 0.14, TD + 0.05), neonM); band.position.y = 0.35 - AL + 0.42; p.add(band);
      const hand = new THREE.Object3D(); hand.position.y = 0.35 - AL; p.add(hand);
      p.userData.hand = hand;
      return p;
    };
    this.armL = arm(-1); this.armR = arm(1);
    const leg = (side) => {
      const p = new THREE.Group(); p.position.set(side * LW / 2, 0, 0); body.add(p);
      const m = new THREE.Mesh(box(LW * 0.98, LL - 0.4, TD), pantsM); m.position.y = -(LL - 0.4) / 2; p.add(m);
      const s = new THREE.Mesh(box(LW, 0.42, TD + 0.12), shoesM); s.position.set(0, -LL + 0.21, 0.06); p.add(s);
      const sole = new THREE.Mesh(box(LW + 0.02, 0.07, TD + 0.14), neonM); sole.position.set(0, -LL + 0.035, 0.06); p.add(sole);
      p.userData.foot = s;
      return p;
    };
    this.legL = leg(-1); this.legR = leg(1);

    this.buildHair(head, HS);
    this.buildAcc(torso, head, HS);
    if (d.shirt === "hoodie") { const hood = new THREE.Mesh(box(HS * 0.9, 0.5, 0.5), shirtM); hood.position.set(0, TH - 0.05, -TD / 2 - 0.12); torso.add(hood); }

    this.root.traverse((o) => { if (o.isMesh) { o.castShadow = this.shadows; o.receiveShadow = false; } });
    this.apply();
  }

  buildHair(head, HS) {
    const d = this.desc, m = mat(d.hairColor), top = HS + 0.04; // top of the head (head box sits 0.04 above the neck pivot)
    const add = (geo, x, y, z, rx = 0, rz = 0, mm = m) => { const o = new THREE.Mesh(geo, mm); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); head.add(o); return o; };
    const cone = (r, h) => new THREE.ConeGeometry(r, h, 5);
    switch (d.hair) {
      case "spiky":
        add(box(HS + 0.08, 0.3, HS + 0.08), 0, top + 0.05, 0);
        add(box(HS + 0.08, HS * 0.55, 0.25), 0, top - 0.25, -HS / 2 - 0.05);
        [[-0.35, 0.2, 0.25, 0.3], [0, 0.25, 0.3, 0], [0.35, 0.2, 0.25, -0.3], [-0.2, 0.15, -0.3, 0.2], [0.2, 0.15, -0.3, -0.2], [0, 0.2, -0.45, 0]]
          .forEach(([x, , z, rz]) => add(cone(0.26, 0.75), x, top + 0.45, z, z < 0 ? -0.5 : 0.3, rz));
        break;
      case "buzz": add(box(HS + 0.04, 0.12, HS + 0.04), 0, top + 0.02, 0); break;
      case "long": add(box(HS + 0.12, 0.3, HS + 0.12), 0, top + 0.06, 0); add(box(HS + 0.14, HS * 1.3, 0.3), 0, top - HS * 0.6, -HS / 2 - 0.08); add(box(0.2, HS * 0.9, HS * 0.8), -HS / 2 - 0.06, top - HS * 0.4, -0.1); add(box(0.2, HS * 0.9, HS * 0.8), HS / 2 + 0.06, top - HS * 0.4, -0.1); break;
      case "ponytail": add(box(HS + 0.1, 0.28, HS + 0.1), 0, top + 0.05, 0); add(box(HS + 0.1, HS * 0.5, 0.2), 0, top - 0.2, -HS / 2 - 0.05); add(box(0.35, 1.0, 0.35), 0, top - 0.55, -HS / 2 - 0.35, 0.35); break;
      case "mohawk": for (let i = 0; i < 5; i++) add(box(0.22, 0.55 - Math.abs(i - 2) * 0.06, 0.32), 0, top + 0.25, -0.5 + i * 0.25); break;
      case "puff": { const g = new THREE.SphereGeometry(HS * 0.75, 12, 9); add(g, 0, top + 0.15, -0.25); break; }
      case "cap": add(box(HS + 0.1, 0.38, HS + 0.1), 0, top + 0.12, 0); add(box(HS + 0.1, 0.08, 0.6), 0, top - 0.02, HS / 2 + 0.3); add(box(0.25, 0.1, 0.25), 0, top + 0.34, 0, 0, 0, glowMat(d.neon)); break;
      case "beanie": add(box(HS + 0.12, 0.55, HS + 0.12), 0, top + 0.1, 0); add(box(HS + 0.16, 0.18, HS + 0.16), 0, top - 0.12, 0, 0, 0, mat(d.shirt2)); add(new THREE.SphereGeometry(0.2, 8, 6), 0, top + 0.48, 0); break;
    }
  }

  buildAcc(torso, head, HS) {
    const d = this.desc, m = mat(d.accColor), g = glowMat(d.accColor, 1.6), { TW, TD, TH } = this.dims;
    this.cape = null; this.scarfTail = null;
    switch (d.acc) {
      case "scarf": {
        const r = new THREE.Mesh(box(TW * 0.62, 0.38, TD + 0.25), m); r.position.y = TH + 0.02; torso.add(r);
        const t = new THREE.Group(); t.position.set(0.3, TH, -TD / 2 - 0.1); torso.add(t);
        const tm = new THREE.Mesh(box(0.42, 1.5, 0.14), m); tm.position.y = -0.7; t.add(tm); this.scarfTail = t; break;
      }
      case "cape": {
        const c = new THREE.Group(); c.position.set(0, TH - 0.05, -TD / 2 - 0.06); torso.add(c);
        const cm = new THREE.Mesh(box(TW * 1.02, 3.1, 0.1), m); cm.position.y = -1.55; c.add(cm); this.cape = c; break;
      }
      case "headband": { const b = new THREE.Mesh(box(HS + 0.08, 0.22, HS + 0.08), g); b.position.y = HS * 0.82; head.add(b); const t = new THREE.Mesh(box(0.12, 0.7, 0.08), g); t.position.set(0.2, HS * 0.6, -HS / 2 - 0.08); t.rotation.z = 0.4; head.add(t); this.scarfTail = t; break; }
      case "horns": [-1, 1].forEach((s) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 6), g); h.position.set(s * 0.42, HS + 0.35, 0.1); h.rotation.z = -s * 0.45; head.add(h); }); break;
      case "halo": { const h = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 6, 24), g); h.rotation.x = Math.PI / 2; h.position.y = HS + 0.75; head.add(h); this.halo = h; break; }
      case "backpack": { const b = new THREE.Mesh(box(TW * 0.7, 1.4, 0.6), m); b.position.set(0, TH * 0.55, -TD / 2 - 0.3); torso.add(b); const s = new THREE.Mesh(box(TW * 0.5, 0.12, 0.62), glowMat(d.neon)); s.position.set(0, TH * 0.55, -TD / 2 - 0.3); torso.add(s); break; }
      case "goggles": { const b = new THREE.Mesh(box(HS + 0.06, 0.16, HS + 0.06), mat("#14161c")); b.position.y = HS * 0.62; head.add(b); [-1, 1].forEach((s) => { const l = new THREE.Mesh(box(0.38, 0.3, 0.12), g); l.position.set(s * 0.28, HS * 0.62, HS / 2 + 0.06); head.add(l); }); break; }
    }
  }

  // world-space hand position (side: -1 left, 1 right)
  hand(side, out = new THREE.Vector3()) {
    return (side < 0 ? this.armL : this.armR).userData.hand.getWorldPosition(out);
  }
  foot(side, out = new THREE.Vector3()) {
    return (side < 0 ? this.legL : this.legR).userData.foot.getWorldPosition(out);
  }

  // blend the live pose toward target (k = 0..1 per frame)
  blend(target, k) {
    const p = this.pose;
    for (const key in p) p[key] += ((target[key] ?? 0) - p[key]) * k;
  }

  apply() {
    const p = this.pose, { LL } = this.dims;
    this.body.position.y = LL + p.bh;
    this.body.rotation.set(p.bx, p.by, p.bz, "YXZ");
    this.torso.rotation.set(p.tx, p.ty, p.tz);
    this.head.rotation.set(p.hx, p.hy, 0);
    this.armL.rotation.set(p.lax, p.lay, p.laz);
    this.armR.rotation.set(p.rax, p.ray, p.raz);
    this.legL.rotation.set(p.llx, 0, p.llz);
    this.legR.rotation.set(p.rlx, 0, p.rlz);
  }

  // cosmetics that react to motion (cape, scarf tails, halo spin)
  update(dt, speed = 0, vy = 0) {
    this.time += dt;
    const sway = Math.min(1.3, speed * 0.035 + Math.max(0, -vy) * 0.02);
    this.capeSwing += (sway - this.capeSwing) * Math.min(1, dt * 6);
    const flap = Math.sin(this.time * 9) * 0.06 * (0.3 + this.capeSwing);
    if (this.cape) this.cape.rotation.x = -(0.08 + this.capeSwing * 0.9 + flap) + Math.max(0, -this.pose.tx) * 0.5;
    if (this.scarfTail) this.scarfTail.rotation.x = -(0.15 + this.capeSwing * 1.1 + flap * 2);
    if (this.halo) this.halo.rotation.z += dt * 1.5;
    this.apply();
  }
}

// ---------- poses ----------
const P = (o) => Object.assign(Avatar.basePose(), o);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

export const POSE = {
  idle: (t) => P({ bh: Math.sin(t * 2.2) * 0.04, tx: 0.03 + Math.sin(t * 2.2) * 0.015, lax: -0.15, laz: 0.18 + Math.sin(t * 2.2) * 0.03, rax: -0.15, raz: -0.18 - Math.sin(t * 2.2) * 0.03, llx: 0.05, rlx: -0.05 }),
  fight: (t) => P({ bh: -0.12 + Math.sin(t * 3) * 0.05, tx: 0.1, ty: -0.25, hy: 0.25, lax: -1.4, laz: 0.35, lay: 0.2, rax: -1.1, raz: -0.45, ray: -0.4, llx: -0.35, rlx: 0.35, llz: 0.08, rlz: -0.08 }),
  run: (t, s = 1) => { const c = Math.sin(t * 11 * s), b = Math.abs(Math.cos(t * 11 * s)); return P({ bh: b * 0.18 - 0.05, bx: 0.22, tx: 0.05, ty: c * 0.12, lax: c * 1.1, rax: -c * 1.1, laz: 0.12, raz: -0.12, llx: -c * 1.05, rlx: c * 1.05 }); },
  air: (vy) => P({ bx: 0.1, lax: -2.5 + Math.min(1, Math.max(-1, vy * 0.05)), laz: 0.5, rax: -2.4 + Math.min(1, Math.max(-1, vy * 0.05)), raz: -0.5, llx: -0.6, rlx: 0.25, bh: 0.1 }),
  fly: (t) => P({ bx: 1.35, tx: 0, hx: -0.9, rax: -3.0, raz: -0.05, lax: 0.15, laz: 0.25, llx: 0.05 + Math.sin(t * 6) * 0.05, rlx: 0.12 - Math.sin(t * 6) * 0.05, llz: 0.05, rlz: -0.05 }),
  hover: (t) => P({ bh: Math.sin(t * 2.5) * 0.25, tx: 0.05, lax: -0.35, laz: 0.4, rax: -0.35, raz: -0.4, llx: -0.15 + Math.sin(t * 2.5) * 0.08, rlx: 0.2, llz: 0.04, rlz: -0.04 }),
  block: () => P({ bh: -0.25, tx: 0.2, lax: -1.9, laz: 0.95, lay: 0.6, rax: -1.9, raz: -0.95, ray: -0.6, llx: -0.45, rlx: 0.4 }),
  stun: (t) => P({ bh: -0.15, tx: -0.28 + Math.sin(t * 9) * 0.05, hx: -0.3, lax: 0.4, laz: 0.5, rax: 0.35, raz: -0.6, llx: 0.2, rlx: -0.25 }),
  tumble: () => P({ lax: -2.6, laz: 1.0, rax: -2.2, raz: -1.1, llx: -0.6, rlx: 0.8, llz: 0.3, rlz: -0.3 }),
  ko: () => P({ bx: -1.5, bh: -1.6, lax: -2.8, laz: 0.8, rax: -0.4, raz: -1.0, llx: 0.2, rlx: -0.3, llz: 0.2, rlz: -0.15, hy: 0.4 }),
  grabbed: (t) => P({ bh: 0, tx: -0.2, hx: -0.35, lax: -0.6 + Math.sin(t * 14) * 0.4, laz: 0.9, rax: -0.6 - Math.sin(t * 14) * 0.4, raz: -0.9, llx: Math.sin(t * 12) * 0.5, rlx: -Math.sin(t * 12) * 0.5 }),
  dash: (dir) => P({ bx: 0.55 * (dir.z ?? 1), bz: -0.45 * (dir.x ?? 0), tx: 0.1, lax: 0.9, laz: 0.4, rax: 0.9, raz: -0.4, llx: -0.9, rlx: 0.5, bh: -0.1 }),
  victory: (t) => P({ rax: -3.0, raz: -0.2 + Math.sin(t * 8) * 0.1, lax: 0.1, laz: 0.4, hx: -0.25, bh: Math.abs(Math.sin(t * 4)) * 0.25 }),
};

// Attack animations: (t 0..1, extra) → pose. Windup, strike, recover.
function strikeCurve(t, w = 0.3, s = 0.5) { if (t < w) return -ease(t / w) * 0.4; if (t < s) return lerp(-0.4, 1, ease((t - w) / (s - w))); return lerp(1, 0, ease((t - s) / (1 - s))); }

export const ATK = {
  jab: (t, side) => {
    const k = strikeCurve(t, 0.2, 0.42); const g = POSE.fight(0);
    const a = side > 0 ? "ra" : "la";
    g[a + "x"] = lerp(-1.2, -1.62, Math.max(0, k)) + Math.min(0, k) * -0.3; g[a + "y"] = side * -0.15; g[a + "z"] = side * -0.05 * (1 - k);
    g.ty = side * -0.55 * Math.max(0, k) + (side > 0 ? 0.15 : -0.35); g.hy = -g.ty * 0.6; g.bx = 0.12 * k; g.bh = -0.2;
    return g;
  },
  hook: (t, side) => {
    const k = strikeCurve(t, 0.25, 0.48); const g = POSE.fight(0); const a = side > 0 ? "ra" : "la";
    g[a + "x"] = -1.55; g[a + "z"] = side * (-1.3 + k * 0.4); g[a + "y"] = side * lerp(0.9, -1.0, Math.max(0, k));
    g.ty = side * lerp(0.6, -0.9, Math.max(0, k)); g.hy = -g.ty * 0.5; g.bh = -0.25; return g;
  },
  kick: (t) => {
    const k = strikeCurve(t, 0.25, 0.48); const g = POSE.fight(0);
    g.rlx = lerp(0.3, -1.8, Math.max(0, k)); g.llx = 0.15; g.bx = -0.25 * Math.max(0, k); g.ty = -0.4; g.lax = -1.2; g.rax = -0.2; g.raz = -0.8; g.bh = -0.1; return g;
  },
  uppercut: (t, side = 1) => {
    const k = strikeCurve(t, 0.3, 0.5); const g = POSE.fight(0); const a = side > 0 ? "ra" : "la";
    g[a + "x"] = lerp(-0.2, -3.0, Math.max(0, k)); g[a + "z"] = side * -0.15; g.bh = lerp(-0.6, 0.2, Math.max(0, k)); g.bx = lerp(0.3, -0.25, Math.max(0, k)); g.ty = side * -0.3; return g;
  },
  slamDown: (t) => {
    const k = strikeCurve(t, 0.35, 0.55); const g = POSE.fight(0);
    g.lax = g.rax = lerp(-3.0, -0.6, Math.max(0, k)); g.laz = 0.2; g.raz = -0.2; g.lay = g.ray = 0; g.bx = lerp(-0.3, 0.7, Math.max(0, k)); g.bh = lerp(0.1, -0.6, Math.max(0, k)); g.ty = 0; return g;
  },
  heavy: (t, side = 1) => { // big haymaker
    const k = strikeCurve(t, 0.4, 0.58); const g = POSE.fight(0); const a = side > 0 ? "ra" : "la";
    g[a + "x"] = lerp(-0.6, -1.65, Math.max(0, k)); g[a + "y"] = side * lerp(0.9, -0.1, Math.max(0, k)); g[a + "z"] = side * -0.1;
    g.ty = side * lerp(0.9, -0.7, Math.max(0, k)); g.bx = lerp(-0.1, 0.35, Math.max(0, k)); g.bh = -0.35; g.llx = -0.8; g.rlx = 0.6; return g;
  },
  clap: (t) => {
    const k = strikeCurve(t, 0.4, 0.55); const g = POSE.fight(0);
    g.lax = g.rax = -1.55; g.lay = lerp(1.4, -0.05, Math.max(0, k)); g.ray = -g.lay; g.laz = 0; g.raz = 0; g.ty = 0; g.hy = 0; g.bh = -0.3; g.bx = 0.2 * Math.max(0, k); return g;
  },
  grab: (t) => { const g = POSE.fight(0); const k = ease(Math.min(1, t * 2.5)); g.lax = g.rax = lerp(-1.0, -1.6, k); g.lay = 0.25; g.ray = -0.25; g.laz = 0; g.raz = 0; g.ty = 0; g.hy = 0; g.bx = 0.25 * k; return g; },
  throw: (t) => { const k = strikeCurve(t, 0.35, 0.55); const g = POSE.fight(0); g.rax = lerp(-3.0, -1.0, Math.max(0, k)); g.raz = -0.3; g.lax = -0.3; g.ty = lerp(0.8, -0.8, Math.max(0, k)); g.bx = lerp(-0.4, 0.4, Math.max(0, k)); g.llx = -0.7; g.rlx = 0.5; return g; },
  spin: (t) => { const g = P({ by: t * Math.PI * 8, lax: -1.4, laz: 1.45, rax: -1.4, raz: -1.45, bh: -0.15, llx: -0.25, rlx: 0.25 }); return g; },
  roar: (t) => { const k = ease(Math.min(1, t * 3)); return P({ lax: lerp(0, -0.5, k), laz: lerp(0.1, 1.3, k), rax: lerp(0, -0.5, k), raz: lerp(-0.1, -1.3, k), tx: -0.35 * k, hx: -0.45 * k, bh: -0.3 * k + Math.sin(t * 60) * 0.03 * k, llx: -0.4 * k, rlx: 0.4 * k, llz: 0.25 * k, rlz: -0.25 * k }); },
  charge: (t) => P({ bx: 0.7, ty: -0.6, tz: 0.1, lax: -0.6, laz: 0.4, rax: 0.2, raz: -0.25, llx: Math.sin(t * 40) * 0.9, rlx: -Math.sin(t * 40) * 0.9, bh: -0.25 }),
  meteor: (t) => P({ bx: 1.35, hx: -0.9, rax: -3.05, raz: -0.02, lax: 0.4, laz: 0.4, llx: 0.1, rlx: 0.2 }),
  counter: (t) => { const g = POSE.block(); g.bh = -0.35 + Math.sin(t * 20) * 0.02; return g; },
  barrage: (t) => { const g = POSE.fight(0); const c = Math.sin(t * 70); g.rax = -1.55 + c * 0.25; g.lax = -1.55 - c * 0.25; g.ray = -0.25 + c * 0.2; g.lay = 0.25 + c * 0.2; g.raz = -0.1; g.laz = 0.1; g.ty = c * 0.25; g.bx = 0.15; g.bh = -0.3; return g; },
  point: () => P({ rax: -1.55, raz: -0.05, ray: -0.2, ty: -0.3, lax: -0.2, laz: 0.3, llx: -0.3, rlx: 0.3, bh: -0.15 }),
  crouch: (t) => P({ bh: -0.9, bx: 0.35, lax: 0.6, laz: 0.5, rax: 0.6, raz: -0.5, llx: -1.3, rlx: -1.3 }),
};
export { ease, lerp };
