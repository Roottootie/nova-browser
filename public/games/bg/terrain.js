// Neon Battlegrounds — destructible terrain built from the map's height data.
// Rendered in chunks; detail (vertices per cell) depends on the graphics mode.
import * as THREE from "three";

const CH = 64; // cells per chunk side

// small deterministic value-noise for surface detail and colour variation
function hash(x, z) { let h = (x * 374761393 + z * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
function fbm(x, z, oct) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { s += (vnoise(x * f, z * f) - 0.5) * a; f *= 2.03; a *= 0.5; } return s; }
const cr = (p0, p1, p2, p3, t) => p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const C_FLAT = new THREE.Color().setRGB(0.172, 0.192, 0.31, THREE.SRGBColorSpace);
const C_ROCK = new THREE.Color().setRGB(0.25, 0.26, 0.4, THREE.SRGBColorSpace);
const C_MID = new THREE.Color().setRGB(0.38, 0.4, 0.58, THREE.SRGBColorSpace);
const C_FROST = new THREE.Color().setRGB(0.62, 0.64, 0.86, THREE.SRGBColorSpace);
const C_SCORCH = new THREE.Color().setRGB(0.07, 0.065, 0.1, THREE.SRGBColorSpace);
const C_EMBER = new THREE.Color().setRGB(0.55, 0.12, 0.2, THREE.SRGBColorSpace);
const _c = new THREE.Color();

export class Terrain {
  constructor(world) {
    this.w = world; this.chunks = []; this.group = new THREE.Group(); world.root.add(this.group);
    this.dirty = null; this.time = 0;
  }

  // height in world units at fractional cell coords (fx, fz): bicubic + optional detail noise
  H(fx, fz) {
    const m = this.w.meta, h = this.w.h, NX = m.NX, NZ = m.NZ, S = this.w.S;
    let v;
    if (this.cubic) {
      const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
      const row = (jj) => { const r = Math.min(NZ - 1, Math.max(0, jj)) * NX; const g = (ii) => h[r + Math.min(NX - 1, Math.max(0, ii))]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), tx); };
      v = cr(row(j - 1), row(j), row(j + 1), row(j + 2), tz);
    } else {
      const i = Math.min(NX - 2, Math.max(0, Math.floor(fx))), j = Math.min(NZ - 2, Math.max(0, Math.floor(fz))), tx = fx - i, tz = fz - j;
      v = (h[j * NX + i] * (1 - tx) + h[j * NX + i + 1] * tx) * (1 - tz) + (h[(j + 1) * NX + i] * (1 - tx) + h[(j + 1) * NX + i + 1] * tx) * tz;
    }
    let y = v * S;
    if (this.detail) {
      const x = (m.X0 + fx) * S, z = (m.Z0 + fz) * S, base = m.base * S;
      const mask = smooth(base + 0.5, base + 10, y);
      if (mask > 0) y += fbm(x / 16, z / 16, this.detail > 1 ? 5 : 4) * 2.4 * mask;
    }
    return y;
  }

  colorAt(y, ny, x, z, dmg, out) {
    const base = this.w.meta.base * this.w.S;
    const n = vnoise(x / 22, z / 22) * 0.6 + vnoise(x / 5, z / 5) * 0.4;
    const alt = y - base;
    if (alt < 1.5) out.copy(C_FLAT).multiplyScalar(0.9 + n * 0.2);
    else {
      out.copy(C_MID).lerp(C_ROCK, smooth(0.8, 0.45, ny));
      const frost = smooth(420, 720, alt + n * 90) * smooth(0.1, 0.42, ny); // snow caps on the high peaks
      out.lerp(C_FROST, frost);
      const strata = 0.88 + 0.12 * Math.sin(y * 0.42 + vnoise(x / 40, z / 40) * 6); // rock layers on cliffs
      out.multiplyScalar((0.85 + n * 0.3) * (ny < 0.8 ? strata : 1));
      out.lerp(C_FLAT, smooth(6, 1.5, alt));
    }
    if (dmg > 0) { out.lerp(C_SCORCH, Math.min(0.85, dmg)); if (dmg > 0.6) out.lerp(C_EMBER, (dmg - 0.6) * 0.35); }
    return out;
  }

  dispose() {
    for (const c of this.chunks) { this.group.remove(c.mesh); c.mesh.geometry.dispose(); }
    this.chunks = [];
    if (this.mat) this.mat.dispose();
    if (this.outer) { this.group.remove(this.outer); this.outer.geometry.dispose(); this.outer.material.dispose(); this.outer = null; }
  }

  build(gfx) {
    this.dispose();
    const m = this.w.meta, S = this.w.S;
    this.sp = Math.max(gfx.terrain, Math.sqrt((m.NX * m.NZ) / 3.5e6)); this.cubic = this.sp < 1; this.detail = gfx.detail || 0; this.gfx = gfx;
    this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02, flatShading: !!gfx.flat });
    for (let j0 = 0; j0 < m.NZ - 1; j0 += CH) for (let i0 = 0; i0 < m.NX - 1; i0 += CH) {
      const i1 = Math.min(i0 + CH, m.NX - 1), j1 = Math.min(j0 + CH, m.NZ - 1);
      const nx = Math.max(2, Math.round((i1 - i0) / this.sp) + 1), nz = Math.max(2, Math.round((j1 - j0) / this.sp) + 1);
      const c = { i0, i1, j0, j1, nx, nz, dx: (i1 - i0) / (nx - 1), dz: (j1 - j0) / (nz - 1) };
      const N = nx * nz, g = new THREE.BufferGeometry();
      const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3);
      // heights with a one-vertex border for normals
      const BW = nx + 2, hb = new Float32Array(BW * (nz + 2));
      for (let b = 0; b < nz + 2; b++) for (let a = 0; a < nx + 2; a++) hb[b * BW + a] = this.H(i0 + (a - 1) * c.dx, j0 + (b - 1) * c.dz);
      let ymax = -1e9;
      const sx = c.dx * S, sz = c.dz * S;
      for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
        const k = b * nx + a, y = hb[(b + 1) * BW + a + 1];
        const x = (m.X0 + i0 + a * c.dx) * S, z = (m.Z0 + j0 + b * c.dz) * S;
        pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z; if (y > ymax) ymax = y;
        const gx = (hb[(b + 1) * BW + a + 2] - hb[(b + 1) * BW + a]) / (2 * sx), gz = (hb[(b + 2) * BW + a + 1] - hb[b * BW + a + 1]) / (2 * sz);
        const il = 1 / Math.hypot(gx, 1, gz); nor[k * 3] = -gx * il; nor[k * 3 + 1] = il; nor[k * 3 + 2] = -gz * il;
        this.colorAt(y, il, x, z, this.dmgAt(i0 + a * c.dx, j0 + b * c.dz), _c); col[k * 3] = _c.r; col[k * 3 + 1] = _c.g; col[k * 3 + 2] = _c.b;
      }
      const idx = new (N > 65535 ? Uint32Array : Uint16Array)((nx - 1) * (nz - 1) * 6); let q = 0;
      for (let b = 0; b < nz - 1; b++) for (let a = 0; a < nx - 1; a++) { const k = b * nx + a; idx[q++] = k; idx[q++] = k + nx; idx[q++] = k + 1; idx[q++] = k + 1; idx[q++] = k + nx; idx[q++] = k + nx + 1; }
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      const x0 = (m.X0 + i0) * S, x1 = (m.X0 + i1) * S, z0 = (m.Z0 + j0) * S, z1 = (m.Z0 + j1) * S, ylo = m.base * S - 60;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, ylo, z0), new THREE.Vector3(x1, ymax + 12, z1));
      g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(g, this.mat);
      mesh.receiveShadow = gfx.shadows > 0; mesh.castShadow = gfx.shadows > 0;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      c.mesh = mesh; this.group.add(mesh); this.chunks.push(c);
    }
    // the flat ground outside the terrain: a huge plane with a hole where the terrain is
    const X0 = m.X0 * S, X1 = (m.X0 + m.NX - 1) * S, Z0 = m.Z0 * S, Z1 = (m.Z0 + m.NZ - 1) * S, E = 24000, y = m.base * S;
    const quads = [[-E, -E, E, Z0], [-E, Z1, E, E], [-E, Z0, X0, Z1], [X1, Z0, E, Z1]];
    const p = [], ix = [];
    quads.forEach(([a, b, c2, d], qi) => { const o = qi * 4; p.push(a, y, b, c2, y, b, a, y, d, c2, y, d); ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); });
    const og = new THREE.BufferGeometry(); og.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); og.setIndex(ix); og.computeVertexNormals();
    this.outer = new THREE.Mesh(og, new THREE.MeshStandardMaterial({ color: C_FLAT, roughness: 1, metalness: 0 }));
    this.outer.receiveShadow = gfx.shadows > 0;
    this.group.add(this.outer);
  }

  dmgAt(fx, fz) { const m = this.w.meta, d = this.w.dmg; if (!d) return 0; const i = Math.min(m.NX - 1, Math.max(0, Math.round(fx))), j = Math.min(m.NZ - 1, Math.max(0, Math.round(fz))); return d[j * m.NX + i]; }

  // re-mesh just the vertices inside a cell rectangle after the heightmap changed
  update(ri0, ri1, rj0, rj1) {
    const m = this.w.meta, S = this.w.S;
    for (const c of this.chunks) {
      if (ri1 < c.i0 - 1 || ri0 > c.i1 + 1 || rj1 < c.j0 - 1 || rj0 > c.j1 + 1) continue;
      const a0 = Math.max(0, Math.floor((ri0 - 1 - c.i0) / c.dx)), a1 = Math.min(c.nx - 1, Math.ceil((ri1 + 1 - c.i0) / c.dx));
      const b0 = Math.max(0, Math.floor((rj0 - 1 - c.j0) / c.dz)), b1 = Math.min(c.nz - 1, Math.ceil((rj1 + 1 - c.j0) / c.dz));
      if (a1 < a0 || b1 < b0) continue;
      const g = c.mesh.geometry, P = g.attributes.position, Nn = g.attributes.normal, C = g.attributes.color;
      const pa = P.array, na = Nn.array, ca = C.array, sx = c.dx * S, sz = c.dz * S;
      for (let b = b0; b <= b1; b++) {
        for (let a = a0; a <= a1; a++) {
          const fx = c.i0 + a * c.dx, fz = c.j0 + b * c.dz, k = b * c.nx + a;
          const y = this.H(fx, fz);
          pa[k * 3 + 1] = y;
          const gx = (this.H(fx + c.dx, fz) - this.H(fx - c.dx, fz)) / (2 * sx), gz = (this.H(fx, fz + c.dz) - this.H(fx, fz - c.dz)) / (2 * sz);
          const il = 1 / Math.hypot(gx, 1, gz); na[k * 3] = -gx * il; na[k * 3 + 1] = il; na[k * 3 + 2] = -gz * il;
          this.colorAt(y, il, pa[k * 3], pa[k * 3 + 2], this.dmgAt(fx, fz), _c); ca[k * 3] = _c.r; ca[k * 3 + 1] = _c.g; ca[k * 3 + 2] = _c.b;
        }
        const s = (b * c.nx + a0) * 3, n = (a1 - a0 + 1) * 3;
        P.addUpdateRange(s, n); Nn.addUpdateRange(s, n); C.addUpdateRange(s, n);
      }
      P.needsUpdate = Nn.needsUpdate = C.needsUpdate = true;
    }
  }
}
