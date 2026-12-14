// Neon Battlegrounds — destruction: breakable props that shatter into physics chunks,
// ground slabs that crack up around big slams, and shatterable light bars.
import * as THREE from "three";
import { ARENA, LIMIT, GROUND } from "./world.js";
import { SPACE_Y } from "./space.js";

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
const ZERO = new THREE.Vector3(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const CELL = 40;
const NEON = [0x2fd8ff, 0xff5ab8, 0xa26bff, 0x3b6bff, 0x47e06e, 0xffd23b];

// block states
const INTACT = 0, FLY = 1, REST = 2, SINK = 3, HIDDEN = 4, GROW = 5, RISE = 6;

class Blk {
  constructor(mesh, idx) {
    this.mesh = mesh; this.idx = idx;
    this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(1, 1, 1);
    this.v = new THREE.Vector3(); this.w = new THREE.Vector3();
    this.hp = new THREE.Vector3(); this.hq = new THREE.Quaternion();
    this.state = HIDDEN; this.t = 0; this.prop = null; this.r = 0.5; this.life = 0; this.target = 0;
  }
  get rad() { return (this.s.x + this.s.y + this.s.z) / 6; }
}

export class Destruct {
  constructor(game) {
    this.g = game; this.props = []; this.grid = new Map(); this.active = new Set(); this.bars = [];
    this.stone = null; this.glow = null; this.seed = 1;
  }

  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  r(a, b) { return a + this.rnd() * (b - a); }

  clear() {
    for (const m of [this.stone, this.glow]) if (m) { this.g.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); }
    this.stone = this.glow = null; this.props = []; this.grid.clear(); this.active.clear();
    for (const b of this.bars) { b.mesh.visible = true; }
  }

  // ---------------- building ----------------
  build(gfx, seed = 7) {
    this.clear();
    this.seed = seed; this.gfx = gfx;
    const w = this.g.world, count = 0; // no ground props (terrain, slabs, chunks and light bars are still destructible)
    const defs = [];
    let tries = 0;
    while (defs.length < count && tries++ < count * 30) {
      const near = defs.length < count * 0.45;
      let x, z;
      if (near) { const a = this.rnd() * Math.PI * 2, d = this.r(38, 320); x = ARENA.x + Math.cos(a) * d; z = ARENA.z + Math.sin(a) * d; }
      else { x = this.r(-LIMIT * 0.95, LIMIT * 0.95); z = this.r(-LIMIT * 0.95, LIMIT * 0.95); }
      const h = w.height(x, z);
      let flat = true;
      for (let k = 0; k < 4 && flat; k++) if (Math.abs(w.height(x + Math.cos(k * 1.57) * 4, z + Math.sin(k * 1.57) * 4) - h) > 2.2) flat = false;
      if (!flat) continue;
      if (defs.some((d) => Math.hypot(d.x - x, d.z - z) < 12)) continue;
      const roll = this.rnd();
      const kind = roll < 0.24 ? "pillar" : roll < 0.44 ? "wall" : roll < 0.64 ? "crystal" : roll < 0.84 ? "boulder" : "lamp";
      defs.push({ x, z, y: h, kind, yaw: this.rnd() * Math.PI * 2 });
    }
    // blueprint every prop, then allocate instances
    const bps = defs.map((d) => this.blueprint(d));
    let nStone = 300, nGlow = 220; // pools for ground slabs and light-bar shards
    for (const bp of bps) for (const b of bp.blocks) b.glow ? nGlow++ : nStone++;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.stone = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.05, flatShading: true }), nStone);
    this.glow = new THREE.InstancedMesh(geo.clone(), new THREE.MeshBasicMaterial({ color: 0xffffff }), nGlow);
    for (const m of [this.stone, this.glow]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; this.g.scene.add(m); }
    this.stone.castShadow = this.stone.receiveShadow = gfx.shadows > 0;
    let si = 0, gi = 0;
    this.blks = { stone: [], glow: [] };
    for (let i = 0; i < nStone; i++) { const b = new Blk(this.stone, i); this.blks.stone.push(b); this.stone.setMatrixAt(i, _m.makeScale(0, 0, 0)); this.stone.setColorAt(i, _c.set(0x555a70)); }
    for (let i = 0; i < nGlow; i++) { const b = new Blk(this.glow, i); this.blks.glow.push(b); this.glow.setMatrixAt(i, _m.makeScale(0, 0, 0)); this.glow.setColorAt(i, _c.set(0xffffff)); }
    for (const bp of bps) {
      const prop = { kind: bp.kind, c: new THREE.Vector3(bp.x, bp.y, bp.z), rad: bp.rad, top: bp.top, blocks: [], broken: false, t: 0 };
      const yq = _q.setFromAxisAngle(UP, bp.yaw);
      for (const d of bp.blocks) {
        const b = d.glow ? this.blks.glow[gi++] : this.blks.stone[si++];
        b.prop = prop; b.s.set(d.sx, d.sy, d.sz);
        b.hp.set(d.x, d.y, d.z).applyQuaternion(yq).add(prop.c);
        b.hq.copy(yq).multiply(_q2.setFromEuler(_e.set(d.rx || 0, d.ry || 0, d.rz || 0)));
        b.p.copy(b.hp); b.q.copy(b.hq); b.state = INTACT;
        b.mesh.setColorAt(b.idx, _c.set(d.color).multiplyScalar(d.glow ? 2.2 : 1));
        this.write(b);
        prop.blocks.push(b);
      }
      this.props.push(prop);
      const key = this.key(prop.c.x, prop.c.z);
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(prop);
    }
    this.slabs = this.blks.stone.slice(si); this.slabI = 0;
    this.shards = this.blks.glow.slice(gi); this.shardI = 0;
    this.stone.instanceMatrix.needsUpdate = this.glow.instanceMatrix.needsUpdate = true;
    if (this.stone.instanceColor) this.stone.instanceColor.needsUpdate = true;
    if (this.glow.instanceColor) this.glow.instanceColor.needsUpdate = true;
    this.bindBars();
  }
  bindBars() { this.bars = this.g.world.bars.map((mesh) => { mesh.updateWorldMatrix(true, false); return { mesh, box: new THREE.Box3().setFromObject(mesh).expandByScalar(2.5), broken: false, t: 0 }; }); if (this.stone) this.stone.castShadow = this.stone.receiveShadow = this.g.gfx.shadows > 0; }

  key(x, z) { return Math.floor(x / CELL) + "," + Math.floor(z / CELL); }
  near(x, z, r, out = []) {
    out.length = 0;
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), z0 = Math.floor((z - r) / CELL), z1 = Math.floor((z + r) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const l = this.grid.get(i + "," + j); if (l) for (const p of l) out.push(p); }
    return out;
  }

  blueprint(d) {
    const B = [], stone = () => { const k = this.r(0.82, 1.12); return new THREE.Color(0.24 * k, 0.25 * k, 0.33 * k).getHex(); };
    switch (d.kind) {
      case "pillar": {
        const n = 4 + ((this.rnd() * 4) | 0); let y = 0;
        B.push({ x: 0, y: 0.6, z: 0, sx: 3.6, sy: 1.2, sz: 3.6, color: stone() }); y = 1.2;
        for (let i = 0; i < n; i++) { const h = this.r(1.8, 2.4); B.push({ x: this.r(-0.15, 0.15), y: y + h / 2, z: this.r(-0.15, 0.15), sx: 2.5, sy: h, sz: 2.5, ry: this.r(-0.15, 0.15), color: stone() }); y += h; }
        if (this.rnd() < 0.7) { B.push({ x: 0, y: y + 0.45, z: 0, sx: 3.4, sy: 0.9, sz: 3.4, color: stone() }); y += 0.9; }
        if (this.rnd() < 0.5) B.push({ x: 0, y: y + 0.35, z: 0, sx: 1.2, sy: 0.7, sz: 1.2, glow: true, color: NEON[(this.rnd() * NEON.length) | 0] });
        break;
      }
      case "wall": {
        const cols = 4 + ((this.rnd() * 4) | 0), rows = 2 + ((this.rnd() * 3) | 0), bw = 2.2, bh = 1.3;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (r === rows - 1 && this.rnd() < 0.35) continue;
          const off = r % 2 ? bw / 2 : 0;
          B.push({ x: (c - cols / 2) * bw + off, y: r * bh + bh / 2, z: 0, sx: bw * 0.97, sy: bh * 0.96, sz: 1.5, color: stone() });
        }
        if (this.rnd() < 0.5) B.push({ x: 0, y: 0.08, z: 0.8, sx: cols * bw, sy: 0.16, sz: 0.2, glow: true, color: NEON[(this.rnd() * NEON.length) | 0] });
        break;
      }
      case "crystal": {
        const col = NEON[(this.rnd() * NEON.length) | 0], n = 3 + ((this.rnd() * 4) | 0);
        B.push({ x: 0, y: 0.5, z: 0, sx: 3.2, sy: 1, sz: 2.6, ry: this.rnd(), color: stone() });
        for (let i = 0; i < n; i++) { const a = this.rnd() * 6.28, h = this.r(3, 8.5), w = this.r(0.7, 1.4); B.push({ x: Math.cos(a) * this.r(0, 1.2), y: 0.8 + h / 2, z: Math.sin(a) * this.r(0, 1.2), sx: w, sy: h, sz: w, rx: Math.sin(a) * this.r(0.1, 0.45), rz: -Math.cos(a) * this.r(0.1, 0.45), ry: this.rnd(), glow: true, color: col }); }
        break;
      }
      case "boulder": {
        const n = 6 + ((this.rnd() * 5) | 0), R = this.r(1.6, 2.8);
        for (let i = 0; i < n; i++) { const s = this.r(1.4, 3.2) * R / 2.2; B.push({ x: this.r(-R, R) * 0.6, y: this.r(0.5, R * 1.2), z: this.r(-R, R) * 0.6, sx: s, sy: s * this.r(0.7, 1.1), sz: s * this.r(0.8, 1.2), rx: this.rnd(), ry: this.rnd(), rz: this.rnd(), color: stone() }); }
        break;
      }
      case "lamp": {
        B.push({ x: 0, y: 0.4, z: 0, sx: 1.6, sy: 0.8, sz: 1.6, color: 0x2a2d3c });
        for (let i = 0; i < 4; i++) B.push({ x: 0, y: 0.8 + i * 2.2 + 1.1, z: 0, sx: 0.55, sy: 2.2, sz: 0.55, color: 0x30344a });
        B.push({ x: 0, y: 10.2, z: 0, sx: 1.5, sy: 0.9, sz: 1.5, glow: true, color: NEON[(this.rnd() * NEON.length) | 0] });
        B.push({ x: 0, y: 10.85, z: 0, sx: 1.8, sy: 0.3, sz: 1.8, color: 0x2a2d3c });
        break;
      }
    }
    let rad = 0, top = 0;
    for (const b of B) { rad = Math.max(rad, Math.hypot(b.x, b.z) + Math.max(b.sx, b.sz) * 0.5); top = Math.max(top, b.y + b.sy / 2); }
    return { x: d.x, y: d.y, z: d.z, kind: d.kind, yaw: d.yaw, blocks: B, rad: Math.min(rad, d.kind === "wall" ? 9 : 5), top };
  }

  write(b) {
    if (b.state === HIDDEN) b.mesh.setMatrixAt(b.idx, _m.makeScale(0, 0, 0));
    else { const k = b.state === GROW ? Math.min(1, b.t / 0.8) : 1; b.mesh.setMatrixAt(b.idx, _m.compose(b.p, b.q, _s.copy(b.s).multiplyScalar(k))); }
    b.mesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------- breaking ----------------
  breakProp(prop, origin, impulse, power) {
    if (prop.broken) return;
    prop.broken = true; prop.t = 0;
    const fx = this.g.fx, c = prop.c;
    for (const b of prop.blocks) {
      b.state = FLY; b.t = 0;
      _v.subVectors(b.p, origin); _v.y = Math.max(0.2, _v.y); _v.normalize();
      b.v.copy(impulse).multiplyScalar(this.r(0.35, 1.0)).addScaledVector(_v, power * this.r(0.25, 0.75));
      b.v.y += this.r(2, 6) + power * this.r(0.05, 0.25);
      b.w.set(this.r(-1, 1), this.r(-1, 1), this.r(-1, 1)).multiplyScalar(2 + power * 0.12);
      this.active.add(b);
    }
    const mid = _v2.copy(c).setY(c.y + prop.top * 0.45);
    fx.burst({ pos: mid, n: 10 + prop.blocks.length, cell: "smoke", alpha: true, color: 0x8a86a0, color2: 0x3a3650, radius: prop.rad * 0.6, speed: [3, 10], size: [3, 6], life: [0.7, 1.4], a0: 0.65, gravity: -1 });
    fx.rocksBurst(mid, 6 + prop.blocks.length / 2, 12 + power * 0.3);
    if (prop.kind === "crystal" || prop.kind === "lamp" || prop.blocks.some((b) => b.mesh === this.glow)) {
      const col = prop.blocks.find((b) => b.mesh === this.glow);
      let cc = 0xffffff; if (col) { const t = new THREE.Color(); this.glow.getColorAt(col.idx, t); cc = t.multiplyScalar(0.45).getHex(); }
      fx.burst({ pos: mid, n: 26, cell: "spark4", color: 0xffffff, color2: cc, speed: [8, 22], size: [2, 0.3], life: [0.25, 0.6], bright: 2 });
      fx.burst({ pos: mid, n: 14, cell: "star", color: cc, speed: [4, 12], size: [2, 0.2], life: [0.3, 0.7], bright: 2 });
      fx.light(mid, cc, 60, 0.35, 30);
      this.g.sfx3("glass", mid);
    }
    this.g.sfx3("crumble", mid);
    if (this.g.isNear(mid, 60)) fx.shake = Math.max(fx.shake, 0.35);
  }

  // an attack hit area: heavy hits and big knockback break props
  hitSphere(center, radius, spec, attacker) {
    const kb = spec.kb ? spec.kb.length() : 0;
    if (!spec.heavy && kb < 18 && (spec.dmg || 0) < 6) return;
    for (const p of this.near(center.x, center.z, radius + 10)) {
      if (p.broken) continue;
      const dx = center.x - p.c.x, dz = center.z - p.c.z, d = Math.hypot(dx, dz);
      if (d > radius + p.rad || center.y < p.c.y - radius || center.y > p.c.y + p.top + radius) continue;
      const imp = spec.kb ? _v.copy(spec.kb).multiplyScalar(0.7) : attacker.fwd(_v).multiplyScalar(30);
      this.breakProp(p, center, imp, Math.max(20, kb * 0.5));
    }
  }

  // explosions, craters and shockwaves
  blast(pos, radius, power, dir) {
    for (const p of this.near(pos.x, pos.z, radius + 10)) {
      if (p.broken) continue;
      const d = Math.hypot(pos.x - p.c.x, pos.z - p.c.z);
      if (d > radius + p.rad || Math.abs(pos.y - (p.c.y + p.top / 2)) > radius + p.top) continue;
      const imp = dir ? _v.copy(dir).multiplyScalar(power) : _v.set(p.c.x - pos.x, 0, p.c.z - pos.z).normalize().multiplyScalar(power * 0.6);
      this.breakProp(p, pos, imp, power * (1 - d / (radius + p.rad + 1)) + 8);
    }
    for (const b of this.bars) if (!b.broken && b.box.distanceToPoint(pos) < radius * 0.8) this.breakBar(b, dir ? _v2.copy(dir).multiplyScalar(power * 0.5) : _v2.set(0, power * 0.3, 0));
  }

  // cracked ground slabs that jut up around a crater
  rupture(pos, size) {
    if (!this.slabs || !this.slabs.length) return;
    const w = this.g.world, n = Math.round(Math.min(34, size * 1.5) * Math.max(0.5, this.gfx.particles));
    for (let k = 0; k < n; k++) {
      const b = this.slabs[this.slabI++ % this.slabs.length];
      const a = (k / n) * Math.PI * 2 + this.r(-0.15, 0.15), R = size * this.r(0.32, 0.62);
      const x = pos.x + Math.cos(a) * R, z = pos.z + Math.sin(a) * R, h = w.height(x, z);
      const sc = Math.min(2.4, Math.max(0.6, size / 10));
      b.s.set(this.r(1.6, 3.4) * sc, this.r(0.5, 1.0) * sc, this.r(2.2, 4.2) * sc);
      b.q.setFromAxisAngle(UP, -a + Math.PI / 2).multiply(_q2.setFromAxisAngle(_v.set(1, 0, 0), -this.r(0.35, 0.95)));
      b.hp.set(x, h + b.s.y * 0.2, z); b.p.set(x, h - b.s.z * 0.6, z);
      b.mesh.setColorAt(b.idx, _c.setRGB(0.28, 0.29, 0.38).multiplyScalar(this.r(0.8, 1.15)));
      b.mesh.instanceColor.needsUpdate = true;
      b.prop = null; b.t = 0; b.v.set(0, 0, 0); b.w.set(0, 0, 0);
      if (this.rnd() < 0.22) { b.state = FLY; b.p.copy(b.hp); b.v.set(Math.cos(a) * this.r(8, 18), this.r(14, 26), Math.sin(a) * this.r(8, 18)).multiplyScalar(sc * 0.8); b.w.set(this.r(-6, 6), this.r(-6, 6), this.r(-6, 6)); }
      else b.state = RISE;
      this.active.add(b);
    }
  }

  // rock chunks blasted out of the terrain
  chunks(pos, n, power) {
    if (!this.slabs || !this.slabs.length) return;
    n = Math.round(n * Math.max(0.5, this.gfx.particles));
    for (let k = 0; k < n; k++) {
      const b = this.slabs[this.slabI++ % this.slabs.length];
      const a = Math.random() * Math.PI * 2, s = this.r(0.7, 2.2);
      b.prop = null; b.state = FLY; b.t = 0; b.life = 0;
      b.s.set(s, s * this.r(0.6, 1), s * this.r(0.7, 1.2)); b.q.setFromEuler(_e.set(this.rnd() * 6, this.rnd() * 6, this.rnd() * 6));
      b.p.set(pos.x + Math.cos(a) * this.r(0, 3), pos.y + this.r(0.5, 2.5), pos.z + Math.sin(a) * this.r(0, 3));
      b.v.set(Math.cos(a) * this.r(0.3, 1) * power * 0.6, this.r(0.5, 1.2) * power, Math.sin(a) * this.r(0.3, 1) * power * 0.6);
      b.w.set(this.r(-8, 8), this.r(-8, 8), this.r(-8, 8));
      b.mesh.setColorAt(b.idx, _c.setRGB(0.2, 0.21, 0.3).multiplyScalar(this.r(0.8, 1.3))); b.mesh.instanceColor.needsUpdate = true;
      this.active.add(b);
    }
  }

  breakBar(bar, vel) {
    if (bar.broken) return;
    bar.broken = true; bar.t = 0; bar.mesh.visible = false;
    const fx = this.g.fx, box = bar.box, c = box.getCenter(new THREE.Vector3()), hgt = box.max.y - box.min.y - 5;
    for (let k = 0; k < 12; k++) {
      const b = this.shards[this.shardI++ % this.shards.length];
      b.prop = null; b.state = FLY; b.t = 0; b.life = 7;
      b.p.set(c.x + this.r(-0.4, 0.4), box.min.y + 2.5 + (k / 11) * hgt, c.z + this.r(-0.4, 0.4));
      b.s.set(this.r(0.4, 0.9), this.r(1.5, 4), this.r(0.4, 0.9)); b.q.set(0, 0, 0, 1);
      b.v.copy(vel).multiplyScalar(this.r(0.2, 0.7)).add(_v.set(this.r(-8, 8), this.r(-2, 8), this.r(-8, 8)));
      b.w.set(this.r(-8, 8), this.r(-8, 8), this.r(-8, 8));
      b.mesh.setColorAt(b.idx, _c.setRGB(2.2, 2.4, 3)); b.mesh.instanceColor.needsUpdate = true;
      this.active.add(b);
    }
    fx.burst({ pos: c, n: 40, cell: "spark4", color: 0xffffff, color2: 0x9fc8ff, radius: 2, speed: [6, 24], size: [3, 0.4], life: [0.3, 0.8], bright: 2.2 });
    fx.burst({ pos: c, n: 24, cell: "star", color: 0xcfe0ff, radius: hgt * 0.3, speed: [2, 9], size: [2.5, 0.3], life: [0.4, 1], bright: 2, gravity: 8 });
    fx.flip("electric" in fx.tex ? "electric" : "shield", c, { size: 16, tint: 0xcfe0ff, bright: 1.4 });
    fx.light(c, 0xbfd8ff, 120, 0.4, 60);
    this.g.sfx3("glass", c);
  }

  // fighters run into props: solid, unless they're moving fast enough to smash through
  collide(f) {
    if (f.grabbedBy) return;
    const sp = f.vel.length();
    for (const p of this.near(f.pos.x, f.pos.z, 12)) {
      if (p.broken) continue;
      const dx = f.pos.x - p.c.x, dz = f.pos.z - p.c.z, d = Math.hypot(dx, dz), R = p.rad + 0.9;
      if (d > R || f.pos.y > p.c.y + p.top - 0.4 || f.pos.y + 5 < p.c.y) continue;
      if (sp > 32 && (f.tumble || f.ko || f.flying || f.action)) {
        this.breakProp(p, f.chestV(_v2), _v.copy(f.vel).multiplyScalar(0.75), sp * 0.4);
        if ((f.tumble || f.ko) && p._hitBy !== f) { p._hitBy = f; f.vel.multiplyScalar(0.62); if (!f.ko) f.takeRaw(3, f.lastHitBy); this.g.fx.impact(f.chestV(_v2), 0xffffff, true); }
        else f.vel.multiplyScalar(0.85);
        continue;
      }
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0;
      f.pos.x = p.c.x + nx * R; f.pos.z = p.c.z + nz * R;
      if (!f.grounded && !f.flying && !f.tumble && p.top > 5) { f.wallT = 0.22; f.wallNx = nx; f.wallNz = nz; } // touching a wall in the air: wall-run / wall-jump (feel.js)
      const vn = f.vel.x * nx + f.vel.z * nz; if (vn < 0) { f.vel.x -= vn * nx; f.vel.z -= vn * nz; }
    }
    if (sp > 30) for (const b of this.bars) if (!b.broken && b.box.containsPoint(_v.copy(f.pos).setY(f.pos.y + 2.5))) this.breakBar(b, f.vel);
  }

  // standing on top of intact props
  topAt(x, z, y) {
    let top = -Infinity;
    for (const p of this.near(x, z, 8)) {
      if (p.broken || p.kind === "crystal" || p.kind === "lamp") continue;
      const t = p.c.y + p.top;
      if (y < t - 1.2) continue;
      if (Math.hypot(x - p.c.x, z - p.c.z) < p.rad * 0.75) top = Math.max(top, t);
    }
    return top;
  }

  // ---------------- simulation ----------------
  update(dt) {
    if (!this.stone) return;
    const w = this.g.world;
    // fast fighters kick loose rubble
    for (const f of this.g.fighters) {
      const sp = Math.hypot(f.vel.x, f.vel.z); if (sp < 10) continue;
      for (const b of this.active) {
        if (b.state !== REST && b.state !== FLY) continue;
        if (Math.abs(b.p.x - f.pos.x) > 2.6 || Math.abs(b.p.z - f.pos.z) > 2.6 || Math.abs(b.p.y - f.pos.y - 1) > 3) continue;
        b.state = FLY; b.t = Math.min(b.t, 1); b.v.x += f.vel.x * 0.6; b.v.z += f.vel.z * 0.6; b.v.y += 3 + sp * 0.12; b.w.set(Math.random() * 6 - 3, Math.random() * 6 - 3, Math.random() * 6 - 3);
      }
    }
    for (const b of this.active) {
      b.t += dt;
      switch (b.state) {
        case FLY: {
          if (b.p.y < SPACE_Y) b.v.y -= 55 * dt; else if (!b.life) b.life = b.t + 6; // chunks drift in space, then fade
          const nx = b.p.x + b.v.x * dt, nz = b.p.z + b.v.z * dt;
          const hn = w.height(nx, nz);
          if (hn > b.p.y + 1.5) { b.v.x *= -0.35; b.v.z *= -0.35; } else { b.p.x = nx; b.p.z = nz; }
          b.p.y += b.v.y * dt;
          const wl = b.w.length();
          if (wl > 1e-3) { _q.setFromAxisAngle(_v.copy(b.w).multiplyScalar(1 / wl), wl * dt); b.q.premultiply(_q); }
          const h = w.height(b.p.x, b.p.z), r = b.rad * 0.8;
          if (b.p.y - r < h) {
            b.p.y = h + r;
            if (b.v.y < -4) { b.v.y = -b.v.y * 0.28; b.v.x *= 0.68; b.v.z *= 0.68; b.w.multiplyScalar(0.6); }
            else { b.v.y = 0; b.v.x *= 0.82; b.v.z *= 0.82; b.w.multiplyScalar(0.85); }
            if (b.v.lengthSq() < 1.2 && b.w.lengthSq() < 1.5) { b.state = REST; b.t = 0; }
          }
          if (b.life && b.t > b.life) { b.state = SINK; b.t = 0; }
          if (Math.abs(b.p.x) > LIMIT * 1.2 || Math.abs(b.p.z) > LIMIT * 1.2 || b.p.y < GROUND - 50) { b.state = HIDDEN; }
          break;
        }
        case RISE: { const k = Math.min(1, b.t / 0.14); b.p.y += (b.hp.y - b.p.y) * k; if (k >= 1) { b.state = REST; b.t = 0; } break; }
        case REST: if (b.t > (b.prop ? 11 : 7)) { b.state = SINK; b.t = 0; } break;
        case SINK: b.p.y -= dt * (0.8 + b.rad); if (b.t > 2.5) b.state = HIDDEN; break;
        case GROW: if (b.t >= 0.8) { b.state = INTACT; this.write(b); this.active.delete(b); continue; } break;
      }
      this.write(b);
      if (b.state === HIDDEN) this.active.delete(b);
    }
    // rebuild broken props once the rubble is gone and nobody is standing there
    for (const p of this.props) {
      if (!p.broken) continue;
      p.t += dt;
      if (p.t < 32 || p.blocks.some((b) => b.state !== HIDDEN)) continue;
      if (this.g.fighters.some((f) => Math.hypot(f.pos.x - p.c.x, f.pos.z - p.c.z) < p.rad + 8)) { p.t = 26; continue; }
      p.broken = false; p._hitBy = null;
      for (const b of p.blocks) { b.p.copy(b.hp); b.q.copy(b.hq); b.state = GROW; b.t = 0; this.active.add(b); }
    }
    for (const b of this.bars) {
      if (!b.broken) continue;
      b.t += dt;
      if (b.t > 28) { b.broken = false; b.mesh.visible = true; this.g.fx.burst({ pos: b.box.getCenter(_v), n: 20, cell: "star", color: 0xcfe0ff, radius: 4, speed: [1, 4], size: [2, 0.2], life: [0.4, 0.9], bright: 2 }); }
    }
  }
}
