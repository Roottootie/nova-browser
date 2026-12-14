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
function drawFace(g, s, face, skin, neon, eyeCol = "#1a1420") {
  g.fillStyle = skin; g.fillRect(0, 0, s, s);
  const ink = "#1a1420";
  g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = "round"; g.lineWidth = s * 0.05;
  const eye = (x, y, w = 0.07, h = 0.13) => { g.fillStyle = eyeCol; g.beginPath(); g.ellipse(s * x, s * y, s * w, s * h, 0, 0, Math.PI * 2); g.fill();
    if (eyeCol !== ink) { g.fillStyle = ink; g.beginPath(); g.ellipse(s * x, s * y + s * h * 0.15, s * w * 0.45, s * h * 0.45, 0, 0, Math.PI * 2); g.fill(); } g.fillStyle = ink; };
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(s * x + Math.cos(a) * s * rr, s * y + Math.sin(a) * s * rr); } g.closePath(); g.fill(); };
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
    case "wink": eye(0.35, 0.42); shine(0.37, 0.38); arc(0.65, 0.46, 0.07, Math.PI + 0.3, Math.PI * 2 - 0.3); arc(0.5, 0.58, 0.15, 0.25, Math.PI - 0.25); break;
    case "surprised": eye(0.35, 0.4, 0.09, 0.12); eye(0.65, 0.4, 0.09, 0.12); shine(0.38, 0.36); shine(0.68, 0.36); line(0.24, 0.22, 0.42, 0.2); line(0.76, 0.22, 0.58, 0.2);
      g.beginPath(); g.ellipse(s * 0.5, s * 0.7, s * 0.07, s * 0.09, 0, 0, Math.PI * 2); g.fill(); break;
    case "sleepy": line(0.27, 0.45, 0.43, 0.45); line(0.57, 0.45, 0.73, 0.45); arc(0.5, 0.66, 0.06, 0.2, Math.PI - 0.2);
      g.font = `bold ${s * 0.16}px sans-serif`; g.fillText("z", s * 0.78, s * 0.24); g.font = `bold ${s * 0.11}px sans-serif`; g.fillText("z", s * 0.88, s * 0.12); break;
    case "cool": eye(0.35, 0.44, 0.07, 0.1); eye(0.65, 0.44, 0.07, 0.1); g.fillStyle = skin; g.fillRect(s * 0.25, s * 0.32, s * 0.5, s * 0.08); g.fillStyle = ink;
      line(0.25, 0.36, 0.45, 0.36); line(0.55, 0.36, 0.75, 0.36); g.beginPath(); g.moveTo(s * 0.38, s * 0.66); g.quadraticCurveTo(s * 0.52, s * 0.72, s * 0.64, s * 0.62); g.stroke(); break;
    case "stars": g.fillStyle = eyeCol === ink ? "#ffd23b" : eyeCol; star(0.35, 0.42, 0.11); star(0.65, 0.42, 0.11); g.fillStyle = ink;
      g.beginPath(); g.moveTo(s * 0.32, s * 0.62); g.quadraticCurveTo(s * 0.5, s * 0.84, s * 0.68, s * 0.62); g.closePath(); g.fill(); break;
    case "robot": g.fillStyle = "#20232e"; g.fillRect(s * 0.18, s * 0.3, s * 0.64, s * 0.24); g.fillStyle = eyeCol === ink ? neon : eyeCol; g.fillRect(s * 0.25, s * 0.36, s * 0.14, s * 0.12); g.fillRect(s * 0.61, s * 0.36, s * 0.14, s * 0.12);
      g.fillStyle = "#20232e"; g.fillRect(s * 0.32, s * 0.64, s * 0.36, s * 0.12); g.fillStyle = neon; for (let i = 0; i < 4; i++) g.fillRect(s * (0.35 + i * 0.085), s * 0.67, s * 0.04, s * 0.06); break;
    case "cat": eye(0.35, 0.42, 0.065, 0.12); eye(0.65, 0.42, 0.065, 0.12); shine(0.37, 0.38); shine(0.67, 0.38);
      g.lineWidth = s * 0.04; arc(0.44, 0.62, 0.06, 0.1, Math.PI - 0.1); arc(0.56, 0.62, 0.06, 0.1, Math.PI - 0.1);
      g.lineWidth = s * 0.02; line(0.08, 0.58, 0.26, 0.6); line(0.08, 0.66, 0.26, 0.64); line(0.92, 0.58, 0.74, 0.6); line(0.92, 0.66, 0.74, 0.64); break;
    case "tough": eye(0.35, 0.46, 0.07, 0.09); eye(0.65, 0.46, 0.07, 0.09); g.lineWidth = s * 0.06; line(0.22, 0.32, 0.45, 0.36); line(0.78, 0.32, 0.55, 0.36);
      g.lineWidth = s * 0.05; line(0.38, 0.7, 0.62, 0.7); g.strokeStyle = "rgba(190,60,80,.75)"; g.lineWidth = s * 0.035; line(0.6, 0.24, 0.72, 0.56); line(0.62, 0.32, 0.69, 0.3); line(0.64, 0.42, 0.71, 0.4); g.strokeStyle = ink; break;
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
    case "jersey":
      g.fillStyle = c2; g.fillRect(0, 0, s * 0.14, s); g.fillRect(s * 0.86, 0, s * 0.14, s); g.fillRect(0, s * 0.88, s, s * 0.12);
      g.font = `900 ${s * 0.5}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("7", s / 2, s * 0.5); break;
    case "suit":
      if (!back) { g.fillStyle = "#f4f4f8"; g.beginPath(); g.moveTo(s * 0.32, 0); g.lineTo(s * 0.5, s * 0.55); g.lineTo(s * 0.68, 0); g.fill();
        g.fillStyle = c2; g.beginPath(); g.moveTo(s * 0.46, s * 0.1); g.lineTo(s * 0.54, s * 0.1); g.lineTo(s * 0.56, s * 0.42); g.lineTo(s * 0.5, s * 0.5); g.lineTo(s * 0.44, s * 0.42); g.fill();
        g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(s * 0.47, s * 0.62, s * 0.06, s * 0.06); g.fillRect(s * 0.47, s * 0.78, s * 0.06, s * 0.06); }
      else { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(s * 0.49, s * 0.45, s * 0.02, s * 0.55); }
      break;
    case "armor":
      g.fillStyle = "rgba(0,0,0,.3)"; for (let y = 0; y < 3; y++) g.fillRect(s * 0.06, s * (0.08 + y * 0.31), s * 0.88, s * 0.04);
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(s * 0.06, s * 0.12, s * 0.88, s * 0.06);
      g.fillStyle = c2; for (const [x, y] of [[0.12, 0.2], [0.88, 0.2], [0.12, 0.52], [0.88, 0.52], [0.12, 0.84], [0.88, 0.84]]) { g.beginPath(); g.arc(s * x, s * y, s * 0.035, 0, 7); g.fill(); }
      if (!back) { g.fillStyle = c2; g.beginPath(); g.moveTo(s * 0.5, s * 0.28); g.lineTo(s * 0.62, s * 0.4); g.lineTo(s * 0.5, s * 0.52); g.lineTo(s * 0.38, s * 0.4); g.fill(); }
      break;
    case "flame": {
      g.fillStyle = c2; g.beginPath(); g.moveTo(0, s);
      for (let i = 0; i <= 8; i++) { const x = (i / 8) * s, h = (i % 2 ? 0.38 : 0.62) + Math.sin(i * 2.3) * 0.08; g.quadraticCurveTo(x - s * 0.04, s * (1 - h * 0.6), x, s * (1 - h)); }
      g.lineTo(s, s); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,240,160,.55)"; g.beginPath(); g.moveTo(0, s); for (let i = 0; i <= 8; i++) { const x = (i / 8) * s; g.lineTo(x, s * (1 - ((i % 2 ? 0.16 : 0.3)))); } g.lineTo(s, s); g.closePath(); g.fill(); break;
    }
    case "star": if (!back) { g.fillStyle = c2; g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.16 : 0.36; g.lineTo(s * 0.5 + Math.cos(a) * s * r, s * 0.48 + Math.sin(a) * s * r); } g.closePath(); g.fill(); }
      else { g.fillStyle = c2; g.fillRect(0, s * 0.42, s, s * 0.1); } break;
    case "zip":
      g.fillStyle = c2; g.fillRect(s * 0.3, 0, s * 0.4, s * 0.12); g.fillRect(0, s * 0.86, s, s * 0.14);
      if (!back) { g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(s * 0.485, s * 0.12, s * 0.03, s * 0.74); g.fillStyle = "#d8dce6"; g.fillRect(s * 0.47, s * 0.3, s * 0.06, s * 0.08); }
      break;
  }
}

const SLEEVE = { tee: 0.45, stripe: 0.45, split: 0.45, hoodie: 1, jacket: 1, tank: 0, gi: 0.8, jersey: 0.4, suit: 1, armor: 0.6, flame: 0.45, star: 0.45, zip: 1 };
const HAIR_LIFT = { spiky: 0.5, mohawk: 0.45, puff: 0.9, afro: 1.35, bun: 0.7, curly: 0.3, long: 0.1, ponytail: 0.1, flowing: 0.1, twintails: 0.1, braids: 0.1, sidepart: 0.15, buzz: 0, none: 0, cap: 0.3, beanie: 0.4 };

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
    if (this.cosAura) this.cosAura.dispose(); if (this.cosPet) this.cosPet.dispose();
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
    const faceTex = canvasTex(128, 128, (g, w) => drawFace(g, w, d.face, d.skin, d.neon, d.eyeColor || "#1a1420"));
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
      const gl = d.gloves || "none";
      if (gl !== "none") { // gloves cover the hand
        const big = gl === "gauntlets", h = gl === "fingerless" ? 0.28 : big ? 0.75 : 0.42, gm = mat(d.gloveColor || "#14161c");
        const gmesh = new THREE.Mesh(box(AW * (big ? 1.14 : 1.03), h, TD * (big ? 1.14 : 1.03)), gm); gmesh.position.y = 0.35 - AL + (gl === "fingerless" ? 0.32 : h / 2) - (big ? 0.02 : 0); p.add(gmesh);
        if (big) { const r = new THREE.Mesh(box(AW * 1.2, 0.1, TD * 1.2), neonM); r.position.y = 0.35 - AL + 0.72; p.add(r); }
      }
      const hand = new THREE.Object3D(); hand.position.y = 0.35 - AL; p.add(hand);
      p.userData.hand = hand;
      return p;
    };
    this.armL = arm(-1); this.armR = arm(1);
    const leg = (side) => {
      const p = new THREE.Group(); p.position.set(side * LW / 2, 0, 0); body.add(p);
      const lg = d.legs || "pants", ss = d.shoeStyle || "sneaker", shoeH = ss === "boot" ? 0.8 : ss === "hightop" ? 0.62 : 0.42;
      const legLen = LL - shoeH + 0.02;
      if (lg === "shorts") { // shorts: pants on the thigh, bare shin
        const m = new THREE.Mesh(box(LW * 1.0, legLen * 0.45, TD * 1.02), pantsM); m.position.y = -legLen * 0.225; p.add(m);
        const k = new THREE.Mesh(box(LW * 0.9, legLen * 0.56, TD * 0.9), skinM); k.position.y = -legLen * 0.45 - legLen * 0.27; p.add(k);
      } else { const m = new THREE.Mesh(box(LW * 0.98, legLen, TD), pantsM); m.position.y = -legLen / 2; p.add(m); }
      if (lg === "cargo") { const pk = new THREE.Mesh(box(0.12, 0.45, TD * 0.55), mat("#" + new THREE.Color(d.pants).multiplyScalar(0.7).getHexString())); pk.position.set(side * (LW * 0.49 + 0.05), -legLen * 0.45, 0); p.add(pk); }
      if (lg === "stripe") { const st = new THREE.Mesh(box(0.06, legLen, 0.22), mat(d.shirt2)); st.position.set(side * (LW * 0.49 + 0.02), -legLen / 2, 0); p.add(st); }
      if (lg === "armor") { const kp = new THREE.Mesh(box(LW * 0.85, 0.42, 0.2), mat(d.shirt2, { metalness: 0.4, roughness: 0.35 })); kp.position.set(0, -legLen * 0.52, TD / 2 + 0.08); p.add(kp); }
      const s = new THREE.Mesh(box(LW * (ss === "boot" ? 1.04 : 1), shoeH, TD + 0.12), shoesM); s.position.set(0, -LL + shoeH / 2, 0.06); p.add(s);
      if (ss === "hightop") { const r = new THREE.Mesh(box(LW + 0.05, 0.1, TD + 0.16), neonM); r.position.set(0, -LL + shoeH - 0.05, 0.06); p.add(r); }
      const sole = new THREE.Mesh(box(LW + 0.02, 0.07, TD + 0.14), neonM); sole.position.set(0, -LL + 0.035, 0.06); p.add(sole);
      p.userData.foot = s;
      return p;
    };
    this.legL = leg(-1); this.legR = leg(1);

    this.capes = []; this.tails = []; this.halos = []; this.wingL = []; this.wingR = []; this.flames = [];
    this.buildHair(head, HS);
    this.buildHat(head, HS);
    this.buildAcc(torso, head, HS);
    if (d.shirt === "hoodie") { const hood = new THREE.Mesh(box(HS * 0.9, 0.5, 0.5), shirtM); hood.position.set(0, TH - 0.05, -TD / 2 - 0.12); torso.add(hood); }

    this.root.traverse((o) => { if (o.isMesh) { o.castShadow = this.shadows; o.receiveShadow = false; } });
    if (Avatar.cos) Avatar.cos(this); // aura + pet (cosmetics.js)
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
      case "afro": add(new THREE.SphereGeometry(HS * 0.8, 14, 10), 0, top + 0.32, -0.18); add(box(HS + 0.08, HS * 0.5, 0.3), 0, top - 0.2, -HS / 2 - 0.05); break;
      case "bun": add(box(HS + 0.08, 0.26, HS + 0.08), 0, top + 0.04, 0); add(box(HS + 0.08, HS * 0.45, 0.2), 0, top - 0.2, -HS / 2 - 0.04); add(new THREE.SphereGeometry(0.36, 10, 8), 0, top + 0.38, -0.25); break;
      case "braids": add(box(HS + 0.08, 0.26, HS + 0.08), 0, top + 0.04, 0); add(box(HS + 0.08, HS * 0.5, 0.2), 0, top - 0.2, -HS / 2 - 0.04);
        [-1, 1].forEach((sd) => { for (let i = 0; i < 4; i++) add(box(0.24, 0.32, 0.24), sd * (HS / 2 + 0.06), top - 0.3 - i * 0.3, 0.15 - i * 0.03, 0, sd * 0.05); }); break;
      case "curly": add(box(HS + 0.06, 0.2, HS + 0.06), 0, top + 0.02, 0);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(new THREE.SphereGeometry(0.28, 8, 6), Math.sin(a) * HS * 0.42, top + 0.12 + (i % 2) * 0.06, Math.cos(a) * HS * 0.42); } add(new THREE.SphereGeometry(0.34, 8, 6), 0, top + 0.22, 0); break;
      case "sidepart": add(box(HS + 0.08, 0.28, HS + 0.08), 0, top + 0.05, 0); add(box(HS * 0.6, 0.2, HS + 0.1), -HS * 0.18, top + 0.2, 0.02, 0, 0.18); add(box(HS + 0.08, HS * 0.45, 0.2), 0, top - 0.2, -HS / 2 - 0.04); break;
      case "flowing": add(box(HS + 0.12, 0.3, HS + 0.12), 0, top + 0.06, 0); add(box(HS + 0.16, HS * 2.1, 0.3), 0, top - HS * 1.0, -HS / 2 - 0.1); break;
      case "twintails": add(box(HS + 0.1, 0.28, HS + 0.1), 0, top + 0.05, 0); add(box(HS + 0.1, HS * 0.45, 0.2), 0, top - 0.2, -HS / 2 - 0.05);
        [-1, 1].forEach((sd) => add(box(0.32, 1.2, 0.32), sd * (HS / 2 + 0.3), top - 0.45, -0.1, 0, sd * 0.35)); break;
    }
  }

  buildHat(head, HS) {
    const d = this.desc, hat = d.hat || "none"; if (hat === "none") return;
    const m = mat(d.hatColor || "#14161c"), g = glowMat(d.neon), base = HS + 0.04 + (HAIR_LIFT[d.hair] ?? 0.15) * 0.6;
    const add = (geo, x, y, z, rx = 0, rz = 0, mm = m) => { const o = new THREE.Mesh(geo, mm); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); head.add(o); return o; };
    switch (hat) {
      case "cap": add(box(HS + 0.12, 0.4, HS + 0.12), 0, base + 0.1, 0); add(box(HS + 0.12, 0.08, 0.62), 0, base - 0.05, HS / 2 + 0.3); break;
      case "backcap": add(box(HS + 0.12, 0.4, HS + 0.12), 0, base + 0.1, 0); add(box(HS + 0.12, 0.08, 0.62), 0, base - 0.05, -HS / 2 - 0.3); break;
      case "beanie": add(box(HS + 0.14, 0.6, HS + 0.14), 0, base + 0.12, 0); add(box(HS + 0.18, 0.18, HS + 0.18), 0, base - 0.1, 0, 0, 0, mat(d.shirt2)); add(new THREE.SphereGeometry(0.2, 8, 6), 0, base + 0.52, 0); break;
      case "crown": { const cm = glowMat(d.hatColor || "#ffd23b", 1.4); add(box(HS + 0.1, 0.25, HS + 0.1), 0, base + 0.02, 0, 0, 0, cm);
        for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45], [0, 0.5], [0, -0.5], [0.5, 0], [-0.5, 0]]) add(new THREE.ConeGeometry(0.12, 0.38, 4), x * HS * 0.95, base + 0.32, z * HS * 0.95, 0, 0, cm); break; }
      case "tophat": add(box(HS + 0.6, 0.08, HS + 0.6), 0, base - 0.04, 0); add(box(HS * 0.95, 1.1, HS * 0.95), 0, base + 0.55, 0); add(box(HS * 0.97, 0.16, HS * 0.97), 0, base + 0.1, 0, 0, 0, mat(d.shirt2)); break;
      case "cowboy": add(box(HS + 1.1, 0.08, HS + 0.9), 0, base - 0.04, 0); add(box(HS * 0.92, 0.55, HS * 0.92), 0, base + 0.25, 0); add(box(HS * 0.94, 0.12, HS * 0.94), 0, base + 0.06, 0, 0, 0, mat(d.shirt2)); break;
      case "helmet": add(box(HS + 0.24, HS * 0.75, HS + 0.24), 0, HS * 0.72 + 0.1, -0.02); add(box(HS + 0.1, 0.22, 0.06), 0, HS * 0.62, HS / 2 + 0.13, 0, 0, g); break;
      case "bandana": { add(box(HS + 0.08, 0.3, HS + 0.08), 0, HS * 0.86, 0); const t = add(box(0.16, 0.6, 0.08), 0.14, HS * 0.62, -HS / 2 - 0.1, 0, 0.3); this.tails.push(t); break; }
      case "wizard": add(box(HS + 0.7, 0.08, HS + 0.7), 0, base - 0.04, 0); add(new THREE.ConeGeometry(HS * 0.62, 1.8, 6), 0, base + 0.88, -0.05, -0.15); add(new THREE.SphereGeometry(0.12, 8, 6), 0, base + 1.62, -0.2, 0, 0, glowMat(d.neon)); break;
      case "headphones": add(box(0.18, 0.18, HS * 0.4), 0, base + 0.08, 0, 0, 0, mat("#20232e"));
        [-1, 1].forEach((sd) => { add(box(0.12, 0.65, 0.18), sd * (HS / 2 + 0.06), base - 0.25, 0, 0, 0, mat("#20232e")); add(box(0.24, 0.5, 0.5), sd * (HS / 2 + 0.12), HS * 0.5, 0); add(box(0.04, 0.3, 0.3), sd * (HS / 2 + 0.25), HS * 0.5, 0, 0, 0, g); }); break;
    }
  }

  buildAcc(torso, head, HS) {
    const d = this.desc;
    this.accItem(d.acc, d.accColor, torso, head, HS);
    if (d.acc2 && d.acc2 !== "none" && d.acc2 !== d.acc) this.accItem(d.acc2, d.acc2Color || "#ffd23b", torso, head, HS);
  }

  accItem(kind, color, torso, head, HS) {
    const d = this.desc, m = mat(color), g = glowMat(color, 1.6), { TW, TD, TH } = this.dims;
    switch (kind) {
      case "scarf": {
        const r = new THREE.Mesh(box(TW * 0.62, 0.38, TD + 0.25), m); r.position.y = TH + 0.02; torso.add(r);
        const t = new THREE.Group(); t.position.set(0.3, TH, -TD / 2 - 0.1); torso.add(t);
        const tm = new THREE.Mesh(box(0.42, 1.5, 0.14), m); tm.position.y = -0.7; t.add(tm); this.tails.push(t); break;
      }
      case "cape": {
        const c = new THREE.Group(); c.position.set(0, TH - 0.05, -TD / 2 - 0.06); torso.add(c);
        const cm = new THREE.Mesh(box(TW * 1.02, 3.1, 0.1), m); cm.position.y = -1.55; c.add(cm); this.capes.push(c); break;
      }
      case "headband": { const b = new THREE.Mesh(box(HS + 0.08, 0.22, HS + 0.08), g); b.position.y = HS * 0.82; head.add(b); const t = new THREE.Mesh(box(0.12, 0.7, 0.08), g); t.position.set(0.2, HS * 0.6, -HS / 2 - 0.08); t.rotation.z = 0.4; head.add(t); this.tails.push(t); break; }
      case "horns": [-1, 1].forEach((s) => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 6), g); h.position.set(s * 0.42, HS + 0.35, 0.1); h.rotation.z = -s * 0.45; head.add(h); }); break;
      case "halo": { const h = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.07, 6, 24), g); h.rotation.x = Math.PI / 2; h.position.y = HS + 0.75 + (HAIR_LIFT[d.hair] ?? 0) * 0.6; head.add(h); this.halos.push(h); break; }
      case "backpack": { const b = new THREE.Mesh(box(TW * 0.7, 1.4, 0.6), m); b.position.set(0, TH * 0.55, -TD / 2 - 0.3); torso.add(b); const s = new THREE.Mesh(box(TW * 0.5, 0.12, 0.62), glowMat(d.neon)); s.position.set(0, TH * 0.55, -TD / 2 - 0.3); torso.add(s); break; }
      case "goggles": { const b = new THREE.Mesh(box(HS + 0.06, 0.16, HS + 0.06), mat("#14161c")); b.position.y = HS * 0.62; head.add(b); [-1, 1].forEach((s) => { const l = new THREE.Mesh(box(0.38, 0.3, 0.12), g); l.position.set(s * 0.28, HS * 0.62, HS / 2 + 0.06); head.add(l); }); break; }
      case "wings": [-1, 1].forEach((s) => { // two glowing-edged wings that flap
        const w = new THREE.Group(); w.position.set(s * 0.3, TH * 0.82, -TD / 2 - 0.12); w.rotation.z = s * 0.3; torso.add(w);
        const f = new THREE.Mesh(box(1.9, 1.3, 0.06), m); f.position.set(s * 0.95, 0.25, 0); w.add(f);
        const f2 = new THREE.Mesh(box(1.3, 0.9, 0.07), m); f2.position.set(s * 1.5, -0.45, 0); w.add(f2);
        const e = new THREE.Mesh(box(1.95, 0.1, 0.08), g); e.position.set(s * 0.97, 0.92, 0); w.add(e);
        w.rotation.y = s * 0.45; (s < 0 ? this.wingL : this.wingR).push(w);
      }); break;
      case "jetpack": [-1, 1].forEach((s) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.4, 10), m); c.position.set(s * 0.38, TH * 0.55, -TD / 2 - 0.32); torso.add(c);
        const n = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.25, 10), mat("#3a3f4d")); n.position.set(s * 0.38, TH * 0.55 - 0.8, -TD / 2 - 0.32); torso.add(n);
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7, 8), glowMat(d.neon, 2.2)); fl.rotation.x = Math.PI; fl.position.set(s * 0.38, TH * 0.55 - 1.25, -TD / 2 - 0.32); torso.add(fl); this.flames.push(fl);
      }); break;
      case "sword": { // a blade slung across the back
        const sg = new THREE.Group(); sg.position.set(0, TH * 0.55, -TD / 2 - 0.18); sg.rotation.z = 0.7; torso.add(sg);
        const b = new THREE.Mesh(box(0.22, 2.8, 0.06), mat("#d8dce6", { metalness: 0.8, roughness: 0.25 })); b.position.y = 0.5; sg.add(b);
        const e = new THREE.Mesh(box(0.05, 2.7, 0.07), g); e.position.set(0.1, 0.5, 0); sg.add(e);
        const gd = new THREE.Mesh(box(0.7, 0.14, 0.14), m); gd.position.y = -0.95; sg.add(gd);
        const h = new THREE.Mesh(box(0.14, 0.6, 0.14), mat("#2a1d14")); h.position.y = -1.3; sg.add(h); break;
      }
      case "mask": { const mk = new THREE.Mesh(box(HS + 0.04, HS * 0.42, 0.08), m); mk.position.set(0, HS * 0.28, HS / 2 + 0.04); head.add(mk); break; }
      case "chain": { const c = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 20), mat(color, { metalness: 0.85, roughness: 0.25 })); c.position.set(0, TH - 0.15, TD / 2 + 0.02); c.rotation.x = 0.2; c.scale.y = 1.3; torso.add(c);
        const pd = new THREE.Mesh(box(0.22, 0.26, 0.06), g); pd.position.set(0, TH - 0.75, TD / 2 + 0.06); torso.add(pd); break; }
      case "bowtie": [-1, 1].forEach((s) => { const b = new THREE.Mesh(box(0.32, 0.26, 0.1), m); b.position.set(s * 0.18, TH - 0.12, TD / 2 + 0.06); b.rotation.z = s * 0.15; torso.add(b); }); { const k = new THREE.Mesh(box(0.12, 0.14, 0.12), m); k.position.set(0, TH - 0.12, TD / 2 + 0.08); torso.add(k); } break;
      case "shoulderpads": [this.armL, this.armR].forEach((a, i) => { const pd = new THREE.Mesh(box(this.dims.AW * 1.35, 0.32, TD * 1.25), mat(color, { metalness: 0.5, roughness: 0.35 })); pd.position.set((i ? 1 : -1) * 0.08, 0.42, 0); a.add(pd);
        const r = new THREE.Mesh(box(this.dims.AW * 1.38, 0.07, TD * 1.28), glowMat(d.neon)); r.position.set((i ? 1 : -1) * 0.08, 0.27, 0); a.add(r); }); break;
      case "shield": { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.14, 20), m); sh.rotation.x = Math.PI / 2; sh.position.set(0, TH * 0.55, -TD / 2 - 0.16); torso.add(sh);
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.06, 6, 24), g); r.position.set(0, TH * 0.55, -TD / 2 - 0.24); torso.add(r);
        const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 12), glowMat(d.neon)); bs.rotation.x = Math.PI / 2; bs.position.set(0, TH * 0.55, -TD / 2 - 0.26); torso.add(bs); break; }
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
    // positive x-rotation swings a hanging piece out behind the back (the avatar faces +z)
    for (const c of this.capes) c.rotation.x = (0.08 + this.capeSwing * 0.9 + flap) + Math.max(0, this.pose.tx) * 0.5;
    for (const t of this.tails) t.rotation.x = 0.15 + this.capeSwing * 1.1 + flap * 2;
    for (const h of this.halos) h.rotation.z += dt * 1.5;
    const wf = Math.sin(this.time * (4 + this.capeSwing * 8)) * (0.12 + this.capeSwing * 0.35);
    for (const w of this.wingL) w.rotation.y = -0.95 - wf; for (const w of this.wingR) w.rotation.y = 0.95 + wf;
    for (const f of this.flames) f.scale.set(1, 0.7 + Math.random() * 0.5 + this.capeSwing * 0.8, 1);
    this.apply();    if (Avatar.cosU) Avatar.cosU(this, dt, speed);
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
// emotes: name, how long it plays, and the pose over time
export const EMOTES = [
  { id: "wave",  name: "Wave",  dur: 2.4, pose: (t) => P({ rax: -2.75, raz: -0.35 + Math.sin(t * 11) * 0.38, hy: 0.15, laz: 0.12 }) },
  { id: "dance", name: "Dance", dur: 4.5, pose: (t) => { const s = Math.sin(t * 7), c = Math.cos(t * 7); return P({ bh: Math.abs(s) * 0.25 - 0.12, by: s * 0.35, bz: c * 0.08, rax: s > 0 ? -2.7 : -0.4, lax: s > 0 ? -0.4 : -2.7, raz: -0.4, laz: 0.4, llx: s * 0.45, rlx: -s * 0.45, hx: c * 0.12 }); } },
  { id: "flex",  name: "Flex",  dur: 2.6, pose: (t) => P({ laz: 1.45, raz: -1.45, lax: -0.35 + Math.sin(t * 6) * 0.1, rax: -0.35 - Math.sin(t * 6) * 0.1, tx: -0.08, bh: -0.15, llz: 0.22, rlz: -0.22, by: Math.sin(t * 2) * 0.2 }) },
  { id: "laugh", name: "Laugh", dur: 2.6, pose: (t) => P({ tx: -0.3 + Math.sin(t * 22) * 0.05, hx: -0.35, lax: -0.75, laz: -0.35, rax: -0.75, raz: 0.35, bh: Math.abs(Math.sin(t * 22)) * 0.06 }) },
  { id: "sit",   name: "Sit",   dur: 6,   pose: (t) => P({ bh: -1.75, llx: -1.5, rlx: -1.5, lax: -0.35, rax: -0.35, laz: 0.25, raz: -0.25, tx: -0.08, hy: Math.sin(t * 0.7) * 0.25 }) },
  { id: "spin",  name: "Spin",  dur: 2.2, pose: (t) => P({ by: t * 13, laz: 1.5, raz: -1.5, bh: 0.15, llz: 0.15, rlz: -0.15, hx: -0.15 }) },
  // victory poses (also in the emote menu)
  { id: "champion",  name: "Champion",    dur: 4, pose: (t) => P({ rax: -2.95, lax: -2.95, raz: -0.35, laz: 0.35, hx: -0.3, tx: -0.12, bh: Math.abs(Math.sin(t * 4)) * 0.14, llz: 0.15, rlz: -0.15 }) },
  { id: "salute",    name: "Salute",      dur: 4, pose: (t) => P({ rax: -2.25, raz: -1.25, laz: 0.08, lax: 0.05, tx: 0.03, hx: -0.05 }) },
  { id: "crossarms", name: "Arms Crossed", dur: 4, pose: (t) => P({ rax: -1.4, lax: -1.4, raz: 0.95, laz: -0.95, hx: -0.12, hy: Math.sin(t * 0.9) * 0.25, llz: 0.14, rlz: -0.14 }) },
  { id: "pointsky",  name: "Point Up",    dur: 4, pose: (t) => P({ rax: -3.05, raz: -0.15, lax: -0.25, laz: 0.4, hx: -0.45, tx: -0.14, bh: 0.05 }) },
  { id: "kneel",     name: "Kneel",       dur: 4, pose: (t) => P({ bh: -0.95, llx: -1.55, rlx: 0.35, lax: -0.45, rax: -1.25, raz: 0.15, tx: 0.12, hx: 0.25 }) },
  { id: "float",     name: "Levitate",    dur: 4, pose: (t) => P({ bh: 0.9 + Math.sin(t * 2) * 0.25, llx: -1.45, rlx: -1.45, llz: 0.55, rlz: -0.55, lax: -0.5, rax: -0.5, laz: 0.55, raz: -0.55, hx: -0.1 }) },
  // unlocked by levelling up (levels.js)
  { id: "bow",        name: "Bow",        dur: 2.6, pose: (t) => { const k = Math.min(1, t * 2.5) * (t > 1.9 ? Math.max(0, 1 - (t - 1.9) * 2.5) : 1); return P({ tx: 0.8 * k, hx: 0.35 * k, rax: -0.25 - 0.9 * k, raz: 0.6 * k, lax: 0.15, laz: 0.12 }); } },
  { id: "shadowbox",  name: "Shadowbox",  dur: 3.5, pose: (t) => { const s = Math.sin(t * 11), c = Math.cos(t * 11); return P({ rax: -1.55 + (s > 0 ? 0 : 0.85), raz: 0.25, lax: -1.55 + (s > 0 ? 0.85 : 0), laz: -0.25, bh: Math.abs(c) * 0.12 - 0.15, by: s * 0.18, tx: 0.12, llx: 0.25, rlx: -0.25, hy: -s * 0.1 }); } },
  { id: "robot",      name: "Robot",      dur: 4,   pose: (t) => { const k = Math.floor(t * 2.5) % 4; return P({ rax: [-1.57, -2.6, -1.57, 0][k], lax: [0, -1.57, -2.6, -1.57][k], raz: -0.1, laz: 0.1, hy: [0.5, 0, -0.5, 0][k], by: [0, 0.35, 0, -0.35][k], bh: -0.05 }); } },
  { id: "cheer",      name: "Cheer",      dur: 3,   pose: (t) => { const s = Math.sin(t * 9); return P({ rax: -2.85 + s * 0.2, raz: -0.45, lax: -2.85 - s * 0.2, laz: 0.45, bh: Math.abs(Math.sin(t * 5.5)) * 0.55, hx: -0.25, llx: Math.abs(s) * 0.3, rlx: Math.abs(s) * 0.3 }); } },
  { id: "breakdance", name: "Breakdance", dur: 4,   pose: (t) => { const s = Math.sin(t * 10); return P({ bh: -1.25, by: t * 9, tx: 0.35, lax: -0.35, laz: 1.25, rax: -0.35, raz: -1.25, llx: -1.2 + s * 0.9, rlx: -1.2 - s * 0.9, llz: 0.4, rlz: -0.4 }); } },
  { id: "meditate",   name: "Meditate",   dur: 6,   pose: (t) => P({ bh: 0.55 + Math.sin(t * 1.6) * 0.18, llx: -1.5, rlx: -1.5, llz: 0.85, rlz: -0.85, lax: -0.55, rax: -0.55, laz: 0.95, raz: -0.95, hx: 0.12, tx: -0.04 }) },
  { id: "throne",     name: "Throne",     dur: 6,   pose: (t) => P({ bh: -1.35 + Math.sin(t * 1.2) * 0.06, llx: -1.5, rlx: -1.2, llz: 0.15, rlz: -0.05, lax: -1.05, rax: -0.6, laz: 0.35, raz: -0.75, tx: -0.18, hx: -0.12, hy: Math.sin(t * 0.6) * 0.35 }) },
];

export { ease, lerp };
