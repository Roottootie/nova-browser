// Ragdoll KOs: when a fighter is knocked out the blocky body goes limp and flops with real physics.
// A small position-based (verlet-style) skeleton: 4 torso points held rigid, a head, two hands and two feet
// on sticks. The fighter's own physics body still decides where the ragdoll goes sideways (walls, buildings,
// wall slams), the skeleton handles falling over, tumbling, bouncing and limbs flopping.
import * as THREE from "three";

const V = () => new THREE.Vector3();
const HL = 0, HR = 1, SL = 2, SR = 3, HEAD = 4, AL = 5, AR = 6, FL = 7, FR = 8, N = 9;
const _a = V(), _b = V(), _c = V(), _d = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0);

export class Ragdoll {
  // f: the fighter (needs .av, .vel, .pos, .groundAt(x,z,y)); built from the pose it was in when it went down
  constructor(f) {
    this.f = f; const av = f.av;
    av.root.updateMatrixWorld(true);
    this.s = av.root.scale.x || 1;
    const bm = av.body.matrixWorld, w = (o, x, y, z) => V().set(x, y, z).applyMatrix4(o.matrixWorld);
    const tor = (p) => V().copy(p).applyMatrix4(bm); // torso-local point (torso un-twisted) to world
    this.p = new Array(N); this.v = new Array(N); this.prev = new Array(N);
    this.p[HL] = tor(av.legL.position); this.p[HR] = tor(av.legR.position);
    this.p[SL] = tor(av.armL.position); this.p[SR] = tor(av.armR.position);
    this.neckL = av.head.position.clone(); // head pivot, torso local
    this.p[HEAD] = tor(_a.copy(this.neckL).add(_b.set(0, (av.dims && av.dims.HS ? av.dims.HS : 1.2) * 0.6, 0)));
    // hands/feet keep the direction the limbs were swinging when the KO landed
    const limb = (pivot, part, ly, out) => {
      const a = w(part, 0, 0, 0), b = w(part, 0, ly, 0), len = a.distanceTo(b);
      return out.copy(pivot).addScaledVector(b.sub(a).normalize(), len);
    };
    const AL_ = av.dims && av.dims.AL ? av.dims.AL : 2, LL_ = av.dims && av.dims.LL ? av.dims.LL : 2;
    this.p[AL] = limb(this.p[SL], av.armL, 0.35 - AL_, V()); this.p[AR] = limb(this.p[SR], av.armR, 0.35 - AL_, V());
    this.p[FL] = limb(this.p[HL], av.legL, -LL_ + 0.2, V()); this.p[FR] = limb(this.p[HR], av.legR, -LL_ + 0.2, V());
    for (let i = 0; i < N; i++) { this.v[i] = V().copy(f.vel); this.prev[i] = V().copy(this.p[i]); }
    // the hit tips the body over: top goes with the knockback, the feet get swept the other way
    const kb = _a.set(f.vel.x, 0, f.vel.z), hs = kb.length();
    if (hs < 6) { const yaw = f.yaw + Math.PI + (Math.random() - 0.5) * 1.2; kb.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(7); } // weak/slow KO: crumple backwards
    const top = 0.35 + Math.min(0.25, hs * 0.002), spinUp = Math.min(14, 3 + hs * 0.08);
    for (const i of [SL, SR, HEAD, AL, AR]) this.v[i].addScaledVector(kb, top).y += i === HEAD ? 2 : 0;
    for (const i of [FL, FR]) this.v[i].addScaledVector(kb, -0.3).y += spinUp * 0.3;
    for (const i of [AL, AR, FL, FR]) this.v[i].add(_b.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(6 + hs * 0.05)); // limbs flail
    // sticks: [a, b, length, stiffness, mode] mode 0 = exact, 1 = at least, 2 = at most
    const L = (a, b, k = 1, mode = 0, mul = 1) => [a, b, this.p[a].distanceTo(this.p[b]) * mul, k, mode];
    this.c = [
      L(HL, HR), L(SL, SR), L(HL, SL), L(HR, SR), L(HL, SR), L(HR, SL), // rigid torso
      L(HEAD, SL, 0.8), L(HEAD, SR, 0.8), L(HEAD, HL, 0.5), L(HEAD, HR, 0.5), // floppy-ish neck
      L(SL, AL), L(SR, AR), L(HL, FL), L(HR, FR), // limbs
    ];
    const tl = this.p[HL].distanceTo(this.p[SL]), ll = this.p[HL].distanceTo(this.p[FL]);
    const atLeast = (a, b, d) => this.c.push([a, b, d, 1, 1]);
    atLeast(FL, SL, tl * 0.55); atLeast(FR, SR, tl * 0.55); atLeast(FL, SR, tl * 0.7); atLeast(FR, SL, tl * 0.7); // legs can't fold up through the chest
    atLeast(FL, FR, 0.5 * this.s); atLeast(AL, HEAD, 0.9 * this.s); atLeast(AR, HEAD, 0.9 * this.s);
    atLeast(AL, HR, 0.6 * this.s); atLeast(AR, HL, 0.6 * this.s);
    this.c.push([FL, HR, ll * 1.25, 1, 2], [FR, HL, ll * 1.25, 1, 2]); // no splits past ~70 degrees
    this.r = 0.32 * this.s; this.t = 0; this.lastCap = V().copy(f.vel); this.thud = 0;
  }

  centroid(out) { return out.copy(this.p[HL]).add(this.p[HR]).add(this.p[SL]).add(this.p[SR]).multiplyScalar(0.25); }

  step(dt, grav) {
    const f = this.f, p = this.p, v = this.v;
    // anything that suddenly shoves the body (a hit on the KO'd fighter, a wall slam) flops it too
    const cap = f.vel, dv = _a.subVectors(cap, this.lastCap); this.lastCap.copy(cap);
    if (dv.lengthSq() > 400) { for (const i of [SL, SR, HEAD, AL, AR]) v[i].addScaledVector(dv, 0.35); for (const i of [FL, FR]) v[i].addScaledVector(dv, -0.15); }
    // match the physics body's sideways speed on average (it knows about walls and buildings)
    _b.set(0, 0, 0); for (let i = 0; i < N; i++) _b.add(v[i]); _b.multiplyScalar(1 / N);
    const fx = cap.x - _b.x, fz = cap.z - _b.z;
    for (let i = 0; i < N; i++) { v[i].x += fx; v[i].z += fz; v[i].y -= grav * dt; this.prev[i].copy(p[i]); p[i].addScaledVector(v[i], dt); }
    for (let it = 0; it < 6; it++) {
      for (const [a, b, len, k, mode] of this.c) {
        const d = _c.subVectors(p[b], p[a]), cur = d.length() || 1e-4;
        if ((mode === 1 && cur >= len) || (mode === 2 && cur <= len)) continue;
        const diff = ((cur - len) / cur) * 0.5 * k; p[a].addScaledVector(d, diff); p[b].addScaledVector(d, -diff);
      }
      this.ground(dt);
    }
    // keep the skeleton exactly over the physics body sideways; vertically only if it drifts a long way
    const ctr = this.centroid(_c), want = f.pos;
    const ox = want.x - ctr.x, oz = want.z - ctr.z;
    let oy = 0; const top = want.y + 2.2 * this.s, gap = ctr.y - top; if (gap > 3 * this.s) oy = -(gap - 3 * this.s); else if (ctr.y < want.y - 1.5 * this.s) oy = want.y - 1.5 * this.s - ctr.y;
    let hitV = 0;
    for (let i = 0; i < N; i++) {
      p[i].x += ox; p[i].z += oz; p[i].y += oy;
      const nv = _d.subVectors(p[i], this.prev[i]).multiplyScalar(1 / dt); nv.x -= ox / dt; nv.z -= oz / dt; nv.y -= oy / dt;
      if (v[i].y < -18 && nv.y > -2) hitV = Math.max(hitV, -v[i].y);
      v[i].copy(nv);
      if (v[i].lengthSq() > 40000) v[i].setLength(200);
    }
    this.thud = Math.max(0, this.thud - dt);
    if (hitV > 28 && this.thud <= 0 && this.onThud) { this.thud = 0.25; this.onThud(hitV); }
    this.t += dt;
  }

  ground(dt) {
    const f = this.f, p = this.p, r = this.r;
    for (let i = 0; i < N; i++) {
      const q = p[i], h = f.groundAt(q.x, q.z, q.y) + r;
      if (q.y < h) {
        q.y = h;
        const pr = this.prev[i], fr = Math.min(1, dt * 14); // friction: slide to a stop
        q.x -= (q.x - pr.x) * fr; q.z -= (q.z - pr.z) * fr;
      }
    }
  }

  // drive the blocky avatar from the skeleton
  pose(av) {
    const p = this.p;
    const pel = _a.copy(p[HL]).add(p[HR]).multiplyScalar(0.5);
    const right = _b.subVectors(p[SR], p[SL]).add(_c.subVectors(p[HR], p[HL])).normalize();
    const up = _c.copy(p[SL]).add(p[SR]).multiplyScalar(0.5).sub(pel).normalize();
    right.addScaledVector(up, -right.dot(up)).normalize();
    const fwd = _d.crossVectors(right, up).normalize();
    _m.makeBasis(right, up, fwd); _q.setFromRotationMatrix(_m); _qi.copy(_q).invert();
    av.root.position.copy(pel); av.root.quaternion.identity(); av.root.updateMatrix();
    av.body.position.set(0, 0, 0); av.body.quaternion.copy(_q);
    av.torso.rotation.set(0, 0, 0);
    const s = this.s, aim = (part, from, to, rest) => {
      const d = V().subVectors(to, from).applyQuaternion(_qi).normalize();
      part.quaternion.setFromUnitVectors(rest, d);
    };
    aim(av.armL, p[SL], p[AL], DOWN); aim(av.armR, p[SR], p[AR], DOWN);
    aim(av.legL, p[HL], p[FL], DOWN); aim(av.legR, p[HR], p[FR], DOWN);
    const neck = V().copy(this.neckL).multiplyScalar(s).applyQuaternion(_q).add(pel);
    aim(av.head, neck, p[HEAD], UP);
  }
}
