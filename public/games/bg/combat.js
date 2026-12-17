// Neon Battlegrounds — fighters, physics, hits, and every move for all five styles.
import * as THREE from "three";
import { Avatar, POSE, ATK, lerp, EMOTES } from "./avatar.js";
import { emoteLevel } from "./levels.js";
import { STYLES, ASCENSIONS, ASCENSIONS3, styleDef } from "./config.js";
import { LIMIT } from "./world.js";
const OUTER = 9000; // how far you can fly out past the map at low altitude
import { SPACE_Y, MAX_ALT, BOUND_Y } from "./space.js";
import { Ragdoll } from "./ragdoll.js";

const V = () => new THREE.Vector3();
// balance pass: small damage tweaks for styles that won far too often / too rarely in 1v1 bot round-robins
const DEF = { powerhouse: 0.88, brawler: 0.9, tectonic: 0.94, beast: 0.94, berserker: 0.96 }; // melee bruisers that have to get close take a little less damage
const BAL = { comet: 0.85, tide: 0.94, chrono: 0.94, gravity: 0.96, brawler: 1.12, powerhouse: 1.12, tectonic: 1.1, shadow: 1.1, berserker: 1.06, glacier: 1.06, beast: 1.06 };
const _a = V(), _b = V(), _c = V(), _d = V();
const UP = new THREE.Vector3(0, 1, 0);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export function emptyInput() {
  return { mx: 0, mz: 0, jump: false, jumpP: false, m1P: false, m1: false, block: false, dashP: false, skillP: 0, awakenP: false, up: false, down: false, faceYaw: null, aim: new THREE.Vector3(0, 0, 1), lock: null };
}

let FID = 1;
export class Fighter {
  constructor(game, o) {
    this.id = FID++;
    this.game = game; this.name = o.name || "Fighter"; this.style = o.style || "brawler"; this.asc = ASCENSIONS[this.style] ? Math.max(0, Math.min(2, o.asc === true ? 1 : o.asc | 0)) : 0;
    this.asc3 = o.asc === 3 && !!ASCENSIONS3[this.style]; if (this.asc3) this.asc = 2; // Ascension III keeps everything from II
    this.S = styleDef(this.style, this.asc3 ? 3 : this.asc); // 0 base, 1 Ascension I, 2 Ascension II, 3 Ascension III (code-only)
    this.isPlayer = !!o.isPlayer; this.bot = o.bot || null; this.dummy = !!o.dummy; this.team = o.team || null; this.boss = !!o.boss; this.noRespawn = !!o.noRespawn;
    this.remote = !!o.remote; this.owner = o.owner || 0; this.idx = o.idx || 0; this.key = o.key || null; this.netBuf = []; // online
    this.av = new Avatar(o.avatar, { shadows: game.gfx.shadows > 0 });
    game.scene.add(this.av.root);
    this.color = new THREE.Color(this.S.glow);
    this.auraColor = this.asc ? new THREE.Color(this.S.aura) : this.style === "powerhouse" ? new THREE.Color(0xff1a2a) : this.color.clone();
    this.pos = V(); this.vel = V(); this.yaw = 0; this.grounded = true;
    this.maxHp = 100; this.in = emptyInput();
    this.kills = 0; this.deaths = 0; this.dmgDone = 0;
    const fx = game.fx;
    this.trL = fx.trail(this.S.glow, 0.42, 0.16, 14); this.trR = fx.trail(this.S.glow, 0.42, 0.16, 14);
    this.trB = fx.trail(this.S.glow, 1.35, 0.45, 30);
    this.shield = fx.makeShield(this.S.glow);
    this.reset();
  }

  reset() {
    this.hp = this.maxHp; this.awaken = this.awaken ?? 0; this.awakened = false; this.awakenT = 0; this.ultUsed = false;
    this.cds = [0, 0, 0, 0]; this.dashCd = 0; this.m1i = 0; this.m1T = 9; this.m1Cd = 0;
    this.action = null; this.stun = 0; this.tumble = false; this.tumbleT = 0; this.blocking = false; this.blockHP = 100;
    this.flying = false; this.grabbedBy = null; this.grabbing = null; this.ko = false; this.koT = 0;
    this.invuln = 0; this.invisible = 0; this.critNext = false; this.superArmor = 0; this.dmgBuff = 0; this.counterT = 0;
    this.runT = 0; this.momentum = 0; this.frozen = 0; this.chill = 0; this.iceT = 0; this.snare = 0; this.slowT = 0; this.blindT = 0;
    this.combo = 0; this.comboT = 0; this.lastJumpP = -9; this.airTime = 0; this.lastHitBy = null; this.getUpT = 0;
    this.vel.set(0, 0, 0); this.av.root.visible = true;
  }

  dispose() { if (A3.detach) A3.detach(this); this.game.scene.remove(this.av.root); this.av.dispose(); const fx = this.game.fx; fx.dropTrail(this.trL); fx.dropTrail(this.trR); fx.dropTrail(this.trB); fx.dropShield(this.shield); }

  get chest() { return _d.copy(this.pos).setY(this.pos.y + 2.9); }
  // ground height under a point, counting buildings, rubble and space ground (used by the ragdoll)
  groundAt(x, z, y) { const g = this.game, w = g.world, D = g.destruct, S = g.space; let h = D ? Math.max(w.height(x, z), D.topAt(x, z, y)) : w.height(x, z); if (S && y > SPACE_Y) h = Math.max(h, S.moonGround(x, z, y), S.cityGround(x, z, y), S.jadeGround(x, z, y)); return h; }
  chestV(out = V()) { return out.copy(this.pos).setY(this.pos.y + (this.boss ? 4 : 2.9)); }
  fwd(out = V()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  right(out = V()) { return out.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw)); }
  front(dist, h = 2.9, out = V()) { return this.fwd(out).multiplyScalar(dist).add(this.pos).setY(this.pos.y + h); }
  canAct() { return !this.ko && !this.action && this.stun <= 0 && !this.tumble && !this.grabbedBy && this.getUpT <= 0; }
  enemies() { return this.game.fighters.filter((f) => f !== this && !f.ko && !(this.team && f.team === this.team) && !(A3.sameArmy && A3.sameArmy(this, f))); } // the Void Emperor's army are all on one side

  dmgMult() {
    let m = BAL[this.style] || 1; // balance pass (bot round-robin, Dec 2026)
    if (this.awakened) m *= 1.3;
    if (this.asc) m *= this.asc === 2 ? 1.35 : 1.15;
    if (this.asc3) m *= this.style === "shadow" ? 1.5 : this.style === "umbra" ? 1.25 : 1.3; // Ascension III (Void Emperor strongest; Dread Sovereign matches it with Umbra's own +20%)
    if (this.asc3 && this.style === "brawler") m *= 1 + Math.min(0.5, this.combo * 0.025); // Undisputed: combos build power
    if (this.blindT > 0) m *= 0.7; // blinded by the void: you swing at shadows
    if (this.cornerT > 0) m *= 1.25; // Undisputed: Between Rounds
    if (this.style === "stormfire" || this.style === "umbra") m *= 1.2;
    if (this.style === "berserker") m *= 1 + (this.asc ? 0.7 : 0.5) * (1 - this.hp / this.maxHp);
    if (this.dmgBuff > 0) m *= 1.25;
    { const SH = STYLE_HOOKS[this.style]; if (SH && SH.mult) m *= SH.mult(this); }
    if (this.game.dmgAll) m *= this.game.dmgAll; // weather: Solar Flare
    if (this.bot) m *= this.bot.dmg;
    if (this.boss) m *= this.bossDmg || 1.3;
    if (this.style === "ordinary" && this.awakened) m *= 1.25; // Getting Serious
    return m;
  }

  nearestEnemy(range = 30, coneDot = -2, from = this.pos) {
    let best = null, bd = range;
    const f = this.fwd(_a);
    for (const e of this.enemies()) {
      _b.subVectors(e.pos, from); const d = _b.length();
      if (d > bd) continue;
      _b.y = 0; _b.normalize();
      if (coneDot > -2 && f.dot(_b) < coneDot) continue;
      if (e.invisible > 0 && d > 6 && !this.isPlayer) continue;
      bd = d; best = e;
    }
    return best;
  }

  faceTo(p, k = 1) { const y = Math.atan2(p.x - this.pos.x, p.z - this.pos.z); this.yaw += angDiff(this.yaw, y) * k; }

  // aim helper: snap toward a nearby enemy in front (soft lock) or the desired facing
  aimAtTarget(range = 14) {
    const t = this.in.lock && !this.in.lock.ko ? this.in.lock : null;
    if (t && t.pos.distanceTo(this.pos) < range * 2.5) { this.faceTo(t.pos); return t; }
    if (this.in.faceYaw != null) this.yaw = this.in.faceYaw;
    const e = this.nearestEnemy(range, 0.45);
    if (e) this.faceTo(e.pos);
    return e;
  }

  act(a) {
    this.action = Object.assign({ t: 0, dur: 0.5, ev: [], fired: 0, lockMove: true, noGrav: false }, a);
    this.action.ev.sort((x, y) => x[0] - y[0]);
    this.blocking = false;
  }
  endAction() { const a = this.action; this.action = null; if (a && a.onEnd) a.onEnd(); }

  // ---------------- input & state ----------------
  // send an online event about something this fighter just did
  emit(d) { const n = this.game.net; if (n && !this.remote && this.key) n.ev(this, d); }

  update(dt) {
    { const SH = STYLE_HOOKS[this.style]; if (SH && SH.tick) SH.tick(this, dt); } // per-style passives and effects (style files)
    if (this.av) { this.av.hype = this.awakened; this.av.hideAura = (this.isPlayer && this.game.fp) || this.invisible > 0 || (this.ko && this.koT > 1); } // cosmetic aura + pet
    if (this.remote) return this.remoteUpdate(dt);
    if (A3.feelTick) A3.feelTick(this, dt); // wall-run timers, held props (feel.js)
    const g = this.game, I = this.in;
    if (this.chill > 0) this.chill -= dt;
    if (this.snare > 0) this.snare -= dt;
    if (this.blindT > 0) this.blindT -= dt;
    if (this.slowT > 0) { this.slowT -= dt; dt *= 0.35; if (Math.random() < 0.15 && this.game.isNear(this.pos, 120)) this.game.fx.burst({ pos: this.chestV(V()), n: 1, cell: "spark", color: 0x7af0ff, speed: [0, 1], size: [1.2, 0.2], life: [0.3, 0.5], bright: 1.4 }); } // Tachyon's Time Dilation
    this.iceFx(dt);
    if (this.frozen > 0) { this.frozen -= dt; if (this.iceT > 0) this.iceT = Math.max(0, this.frozen); return; } // caught in a Speedster's frozen second, or frozen solid
    // timers
    const cdr = this.awakened ? (this.style === "speedster" ? 1.5 : ["astral", "deadeye", "ordinary", "weaver"].includes(this.style) ? 1.3 : 1) : 1; // Overdrive / Starborn / Dead Calm recharge faster
    for (let i = 0; i < 4; i++) this.cds[i] = Math.max(0, this.cds[i] - dt * cdr * (this.overT > 0 ? 2 : 1)); // (Mech Pilot's Overclock)
    this.dashCd = Math.max(0, this.dashCd - dt); this.m1Cd = Math.max(0, this.m1Cd - dt); this.m1T += dt;
    this.invuln = Math.max(0, this.invuln - dt); this.superArmor = Math.max(0, this.superArmor - dt); this.dmgBuff = Math.max(0, this.dmgBuff - dt);
    this.counterT = Math.max(0, this.counterT - dt); this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    this.getUpT = Math.max(0, this.getUpT - dt);
    if (!this.blocking) this.blockHP = Math.min(100, this.blockHP + dt * 22);
    this.nightT = Math.max(0, (this.nightT || 0) - dt);
    if (this.asc) this.ascPassive(dt);
    if (this.invisible > 0) { this.invisible -= dt; if (this.invisible <= 0) this.unveil(); }
    if (this.awakened) {
      this.awakenT -= dt; this.awaken = Math.max(0, (this.awakenT / 40) * 100);
      if (this.awakenT <= 0) { this.awakened = false; this.awaken = 0; if (this._cdsN) { this.cds = this._cdsN; this._cdsN = null; } if (this.isPlayer) g.ui.toast(this.S.awaken.name + " faded"); }
      if (!this.invisible && !(this.isPlayer && g.fp)) g.fx.aura(this, this.auraColor, this.style === "powerhouse" ? 1.4 : 1, dt); // no aura in your own eyes in first person
    }

    if (this.ko) { this.koT += dt; this.physics(dt); this.animate(dt); if (this.koT > 4 && (this.boss || this.noRespawn)) this.av.root.visible = false; else if (this.koT > 4 && g.mode.respawn) g.respawn(this); return; }
    if (this.vehicle) { g.extras.ride(this, dt); this.animate(dt); return; } // driving (Free Roam)
    if (this.action && this.action.name === "emote" && !this.remote && (Math.hypot(this.in.mx || 0, this.in.mz || 0) > 0.2 || this.in.jumpP || this.in.m1P || this.in.dashP || this.in.skillP || this.in.block || this.in.awakenP)) { this.endAction(); this.emit({ k: "emo", e: -1 }); }
    if (this.grabbedBy) { this.stun = 0.2; this.animate(dt); return; }

    if (this.stun > 0) { this.stun -= dt; if (this.action && !this.superArmor) this.endAction(); }

    // inputs
    if (this.canAct() && !this.dummy) {
      if (I.awakenP) this.tryAwaken();
      else if (I.skillP) this.trySkill(I.skillP - 1);
      else if (I.dashP && this.dashCd <= 0) this.dash();
      else if (I.m1P && this.rev && !this.gun) { if (A3.revFire) A3.revFire(this); } // Liberty's revolver (revolver.js)
      else if (I.m1P && this.m1Cd <= 0 && !this.gun) this.m1(); // holding a gun? left click shoots instead (extras.js)
    }
    if (this.canAct() && I.jumpP && !(this.snare > 0) && !this.grounded && !this.flying && this.wallT > 0 && A3.wallJump) A3.wallJump(this); // kick off a wall (feel.js)
    else if (this.canAct() && I.jumpP && !(this.snare > 0)) {
      const now = g.time;
      if ((this.canFly() || g.mode.freeRoam) && now - this.lastJumpP < 0.32) { this.toggleFly(); this.lastJumpP = -9; }
      else { this.lastJumpP = now; if (this.grounded && !this.flying) { this.vel.y = 30; this.grounded = false; g.sfx3("jump", this.pos); g.fx.dust(this.pos, 6, 1.1, 0.4); } }
    }
    const wasBlocking = this.blocking;
    this.blocking = this.canAct() && I.block && !this.dummyAtk;
    if (this.blocking && !wasBlocking) this.blockStart = g.time;
    // zero gravity in space: everyone can float around up there
    const onMoon = g.space && g.space.nearBody(this.pos); // the Moon or the City Planet
    if (this.pos.y > SPACE_Y && !onMoon && !this.flying && !this.tumble && !this.ko && this.stun <= 0 && !this.grabbedBy) { this.flying = true; this._zeroG = true; }
    if (this._zeroG && (this.pos.y < SPACE_Y - 60 || onMoon)) { this._zeroG = false; if (!(this.canFly() || g.mode.freeRoam)) this.flying = false; }
    if (this.dummy && this.game.mode.dummyBlock) this.blocking = this.stun <= 0 && !this.tumble;

    // movement
    const locked = this.action && this.action.lockMove;
    if (!locked && this.stun <= 0 && !this.tumble && this.getUpT <= 0) {
      const sov = (this.asc && this.style === "powerhouse") || (this.asc3 && (this.style === "shadow" || this.style === "umbra")); // Void Emperor flies like Overlord
      let sp = this.flying ? (sov ? (this.asc === 2 ? (this.awakened ? 400 : 320) : this.awakened ? 170 : 125) : this.awakened ? 115 : 80) : 19;
      if (this.game.speedAll) sp *= this.game.speedAll; // Chaos Mode
      if (this.speedMul) sp *= this.speedMul; // style passives (Blade Dancer's Flow, Overclock...)
      const mv = Math.hypot(I.mx, I.mz);
      if (this.style === "speedster" && !this.flying) { // Momentum: the longer you run, the faster you go
        this.runT = mv > 0.5 && !this.blocking ? Math.max(this.runT + dt * (this.asc ? 2 : 1), this.asc === 2 ? 2 : 0) : Math.max(0, this.runT - dt * 3); // Zenith: full speed instantly
        const m = clamp((this.runT - 0.25) / 1.2, 0, 1); this.momentum = m * m * (3 - 2 * m);
        // Zenith: about 10x faster, then Overdrive builds for 3 more seconds of running (up to about 13x)
        const od = this.asc === 2 ? clamp((this.runT - 2) / 3, 0, 1) : 0; this.overdrive = od;
        sp = 19 * (1.5 + this.momentum * 1.35) * (this.awakened ? 1.25 : 1) * (this.asc === 2 ? (this.asc3 ? 18 + od * 10 : 11 + od * 5) : this.asc ? 1.25 : 1); // Tachyon: nearly twice Zenith
      }
      if (this.asc && this.style === "berserker" && !this.flying) sp *= 1.2;
      if (I.walk && !this.flying) { sp = Math.min(sp, 11); this.runT = 0; this.momentum = 0; } // walk mode (R)
      if (this.chill > 0) sp *= this.flying ? 0.7 : 0.55; // chilled by Frostbite
      if (this.snare > 0) sp *= 0.08; // stuck in Weaver's silk
      if (this.blocking) sp *= this.asc && this.style === "brawler" ? 0.8 : 0.3;
      if (this.action && this.action.moveMul != null) sp *= this.action.moveMul;
      let hk = 1, ty = 0;
      if (this.flying) {
        // hold forward to build up to a hypersonic boost
        this.flyHold = mv > 0.5 && !this.blocking ? (this.flyHold || 0) + dt : 0;
        const b = Math.min(1, Math.max(0, (this.flyHold - 1) / 2)); this.flyBoost = b * b * (3 - 2 * b);
        sp *= 1 + this.flyBoost * (sov ? (this.asc === 2 ? 3 : 2.5) : 1.9);
        // warp: keep boosting out in deep space to cross huge distances
        const deep = this.pos.y > SPACE_Y + 300 && !onMoon;
        this.warp = deep && this.flyBoost > 0.9 && mv > 0.5 && !this.blocking ? Math.min(1, (this.warp || 0) + dt / 6) : Math.max(0, (this.warp || 0) - dt * 1.5);
        sp *= 1 + this.warp * this.warp * 13;
        if (g.space && this.warp > 0.5) sp *= 1 + Math.min(1.5, Math.max(0, (g.space.voidDist(this.pos) - 60000) / 100000)); // the empty void between worlds: cruise faster
        // fly where you look (level when the camera is at its normal angle)
        ty = ((I.jump ? 1 : 0) - (I.down ? 1 : 0)) * 40 * (1 + this.flyBoost);
        if (mv > 0.1 && I.aim) {
          const ah = Math.hypot(I.aim.x, I.aim.z) || 1, fw = (I.mx * I.aim.x + I.mz * I.aim.z) / ah;
          let pitch = I.aim.y / ah + (this.isPlayer ? 0.3 : 0); if (Math.abs(pitch) < 0.07) pitch = 0;
          if (fw > 0) { ty += clamp(pitch, -2.5, 2.5) * fw * sp; hk = 1 / Math.sqrt(1 + pitch * pitch * fw); }
        }
      } else { this.flyHold = 0; this.warp = 0; }
      const tx = I.mx * sp * hk, tz = I.mz * sp * hk;
      const k = Math.min(1, dt * (this.grounded || this.flying ? (this.flyBoost > 0.2 ? 5 : 14) : this.wallKick > 0 ? 0.6 : 4)); // (just kicked off a wall: keep the push)
      this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k;
      if (this.flying) this.vel.y += (ty - this.vel.y) * Math.min(1, dt * (this.flyBoost > 0.2 ? 4 : 8));
      if (I.faceYaw != null && (this.blocking || I.shiftLock)) this.yaw += angDiff(this.yaw, I.faceYaw) * Math.min(1, dt * 18);
      else if (mv > 0.1) this.yaw += angDiff(this.yaw, Math.atan2(I.mx, I.mz)) * Math.min(1, dt * 12);
    } else if (this.stun > 0 || this.tumble) {
      this.runT = 0; this.momentum = 0;
      const k = Math.min(1, dt * (this.grounded ? 6 : 0.4));
      if (!this.tumble) { this.vel.x -= this.vel.x * k; this.vel.z -= this.vel.z * k; }
    }

    // action
    const a = this.action;
    if (a) {
      a.t += dt;
      while (a.fired < a.ev.length && a.t >= a.ev[a.fired][0]) { const e = a.ev[a.fired++]; e[1](this, a); if (this.action !== a) break; }
      if (this.action === a) {
        if (a.tick) a.tick(dt, a);
        if (this.action === a && a.t >= a.dur) this.endAction();
      }
    }
    if (this.grabbing && (this.grabbing.ko || this.grabbing.grabbedBy !== this)) this.grabbing = null;
    if (this.grabbing && !this.action) { const t = this.grabbing; t.grabbedBy = null; this.grabbing = null; t.stun = 0.3; t.vel.set(0, 5, 0); }
    if (this.grabbing) { const t = this.grabbing; if (this.action && this.action.holdLow) this.holdLow(t); else { t.pos.copy(this.av.hand(1, _a)).addScaledVector(this.fwd(_b), 0.9); t.pos.y -= 2.2; } t.vel.set(0, 0, 0); t.yaw = this.yaw + Math.PI; }

    const hsN = Math.hypot(this.vel.x, this.vel.z) * dt; // very fast runners move in small steps so they follow the ground
    const fsN = this.flying ? this.vel.length() * dt : 0; // and very fast fliers too
    const nSub = this.style === "speedster" && !this.flying && hsN > 6 ? Math.min(8, Math.ceil(hsN / 6)) : fsN > 14 && this.pos.y < 3000 ? Math.min(6, Math.ceil(fsN / 14)) : 1;
    for (let s = 0; s < nSub; s++) this.physics(dt / nSub);
    if (this.grabbing && this.action && this.action.holdLow) this.holdLow(this.grabbing); // after moving, so a fast drag doesn't run past them
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.flying && !this.ko && !this.tumble) g.fx.flyFX(this, dt, this.vel.length());
    else if (this.grounded && hs > 9 && !this.tumble && !this.ko && g.isNear(this.pos, 110)) { this._stepT = (this._stepT || 0) - dt; if (this._stepT <= 0) { this._stepT = 0.27; g.fx.dust(this.pos, 2, 0.75, 0.28); } }
    if (this.style === "speedster") this.sprintFX(dt, hs);
    if (this.asc && this.invisible <= 0 && !this.ko && g.isNear(this.pos, 150)) g.fx.ascAura(this, this.auraColor, dt);
    this.animate(dt);
  }

  // ascended passives that tick every frame
  ascPassive(dt) {
    const g = this.game;
    if (this.asc === 2 && this.style === "berserker" && !this.ko) { // Calamity: a burning aura
      this._burnT = (this._burnT || 0) - dt;
      if (this._burnT <= 0) { this._burnT = 0.5; for (const e of this.enemies()) if (e.pos.distanceTo(this.pos) < 6.5) this.applyHit(e, { dmg: 1.5, stun: 0.2, kb: V().set(0, 2, 0), quiet: true, sound: "hit", color: 0xff7a1a }); }
      if (g.isNear(this.pos, 120) && Math.random() < dt * 25) g.fx.burst({ pos: this.pos, n: 2, cell: "flame", color: 0xffb040, color2: 0xff3010, radius: 3, speed: [1, 4], up: 3, size: [2.5, 0.4], life: [0.3, 0.6], bright: 1.6 });
    }
    if (this.style === "shadow") { // Wraith: stand still to fade out
      const still = !this.action && Math.hypot(this.vel.x, this.vel.z) < 1.5 && this.stun <= 0 && !this.ko && !this.grabbedBy && !this.blocking;
      this.stillT = still ? (this.stillT || 0) + dt : 0;
      if (this.stillT > 1.2 && this.invisible < 0.3) { if (this.invisible <= 0) { g.fx.burst({ pos: this.chestV(V()), n: 10, cell: "smoke", alpha: true, color: 0x1a4a30, speed: [2, 6], size: [2, 4], life: [0.4, 0.8], a0: 0.6 }); } this.invisible = 0.3; this.av.root.visible = false; }
    } else if (this.style === "speedster" && this.momentum > 0.9 && !this.flying) { // Tempest: zap people you run past
      this._zapT = (this._zapT || 0) - dt; if (this._zapT > 0) return; this._zapT = 0.08;
      const cd = this._zapCd || (this._zapCd = new Map());
      for (const e of this.enemies()) {
        if (e.pos.distanceTo(this.pos) > (this.asc3 ? 10 : this.asc === 2 ? 7 : 4.8) || (cd.get(e) || 0) > g.time) continue;
        cd.set(e, g.time + 0.6);
        g.fx.bolt(this.chestV(V()), e.chestV(V()), { color: 0xbfeaff, width: 0.12, dur: 0.15, segs: 5 });
        this.applyHit(e, { dmg: 2, stun: 0.35, kb: V().set(0, 6, 0), sound: "zap", quiet: true, color: 0xbfeaff });
      }
    }
  }

  // dragged victims are held down at your feet, scraping along the ground
  holdLow(t) { if (this.action && this.action.hold) return this.action.hold(t); this.front(2.4, 0, t.pos); t.pos.y = this.game.world.height(t.pos.x, t.pos.z) + 0.3; }

  // Speedster running: lightning crackling off the heels, afterimages, and a sonic boom at full speed
  sprintFX(dt, hs) {
    const g = this.game, m = this.momentum || 0;
    if (m < 0.25 || hs < 28 || this.flying || this.ko || this.tumble || this.invisible > 0 || !g.isNear(this.pos, 160)) { if (m < 0.5) this._boomed = false; return; }
    const back = _c.set(-this.vel.x / hs, 0, -this.vel.z / hs);
    this._sprT = (this._sprT || 0) - dt;
    if (this._sprT <= 0) {
      this._sprT = 0.045 / (0.5 + m);
      const a = V().copy(this.pos).addScaledVector(back, 0.6); a.y += rand(0.4, 3.4);
      const b = a.clone().addScaledVector(back, rand(3, 6 + m * 5)).add(V().set(rand(-1, 1), rand(-0.8, 1), rand(-1, 1)));
      g.fx.bolt(a, b, { color: this.awakened ? 0xfff2a0 : 0xffd040, width: 0.07 + m * 0.05, dur: 0.14, segs: 5, jag: 0.5 });
      g.fx.burst({ pos: this.pos, n: 2, cell: "spark", color: 0xffffff, color2: 0xffb020, dir: back.clone().setY(0.5), spread: 0.6, speed: [6, 16], size: [1.2, 0.2], life: [0.1, 0.25], bright: 2 });
    }
    if (m > 0.6) { this._ghT = (this._ghT || 0) - dt; if (this._ghT <= 0) { this._ghT = this.awakened ? 0.06 : 0.1; g.fx.ghost(this.av, 0xffc21a, 0.16, 0.22); } }
    if (m > 0.97 && !this._boomed) {
      this._boomed = true;
      g.fx.ring(this.chestV(V()), { color: 0xfff0c0, r1: 9, normal: back.clone().negate(), dur: 0.35, width: 0.12 });
      g.fx.burst({ pos: this.pos, n: 14, cell: "smoke", alpha: true, color: 0xa8a0b8, ring: 0.2, speed: [8, 18], size: [2, 4], life: [0.4, 0.8], a0: 0.5 });
      g.sfx3("sonic", this.pos); if (this.isPlayer) g.fx.fovKick = 6;
    }
    if (m < 0.5) this._boomed = false;
  }

  // ---------------- online: mirror another player's fighter ----------------
  netState() {
    const B = this.netBuf; if (!B.length) return null;
    const rt = performance.now() / 1000 - (this.netDelay || 0.11);
    while (B.length > 2 && B[1].t <= rt) B.shift();
    const a = B[0], b = B[1];
    if (rt <= a.t) return a;
    if (!b || rt >= b.t) return this.netExtrap(b || a, rt - (b || a).t); // waiting on a late snapshot: keep them moving
    const k = Math.min(1, (rt - a.t) / Math.max(1e-3, b.t - a.t));
    const reach = Math.max(40, ((a.v.length() + b.v.length()) * 0.5 * (b.t - a.t)) * 2 + 12); // how far they could have gone
    if (a.p.distanceTo(b.p) > reach) return b; // teleport/respawn: snap
    const o = this._ns || (this._ns = { p: V(), v: V() });
    Object.assign(o, b); o.p = (this._ns.pp || (this._ns.pp = V())).lerpVectors(a.p, b.p, k); o.v = b.v;
    let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); o.yaw = a.yaw + dy * k;
    return o;
  }

  // carry a remote fighter along its last velocity for a short while when snapshots are late
  netExtrap(s, late) {
    const e = Math.min(late, 0.35);
    if (e <= 0.005 || (s.fl & 16) || (s.fl & 4096) || s.v.lengthSq() < 1) return s;
    const o = this._nx || (this._nx = { p: V(), v: V() }), pp = o.pp || (o.pp = V());
    Object.assign(o, s); o.p = pp.copy(s.p).addScaledVector(s.v, e * (1 - e)); // eases off so a long gap doesn't fly them away
    if (!(s.fl & 2)) { const gy = this.game.world.height(o.p.x, o.p.z); if (s.fl & 1) o.p.y = gy; else o.p.y = Math.max(gy, s.p.y + s.v.y * e - 40 * e * e); }
    return o;
  }

  remoteUpdate(dt) {
    this.iceFx(dt);
    const g = this.game;
    this.m1T += dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
    for (let i = 0; i < 4; i++) this.cds[i] = Math.max(0, this.cds[i] - dt);
    this.counterT = Math.max(0, this.counterT - dt);
    const s = this.netState();
    if (s) {
      this.hp = s.hp; this.awaken = s.aw; this.kills = s.k; this.deaths = s.de;
      const f = s.fl;
      this.grounded = !!(f & 1); this.flying = !!(f & 2); this.blocking = !!(f & 4); this.tumble = !!(f & 8);
      const ko = !!(f & 16); if (ko && !this.ko) { this.ko = true; this.koT = 0; this.action = null; } else if (!ko) this.ko = false;
      this.awakened = !!(f & 32);
      const inv = !!(f & 64); if (inv !== this.invisible > 0) { this.invisible = inv ? 99 : 0; this.av.root.visible = !inv; }
      this.stun = f & 128 ? 0.2 : 0; this.getUpT = f & 256 ? 0.2 : 0; this.plowing = !!(f & 512); this.ultUsed = !!(f & 1024); this.netAway = !!(f & 4096); this.iceT = f & 8192 ? 0.3 : 0; this.chill = f & 16384 ? 0.3 : 0; this.rev = !!(f & 65536); this.lookY = s.ly || 0; this.snare = f & 32768 ? 0.3 : 0;
      if (!(f & 2048) && this.action && this.action.t > 0.2) this.action = null; // the real fighter got interrupted
      const gb = s.gb ? g.fighterByKey(s.gb) : null;
      if (gb !== this.grabbedBy && !(this.grabbedBy && !this.grabbedBy.remote)) this.grabbedBy = gb;
    }
    // play the move visually (hits/damage come from the owner's game, not from here)
    const a = this.action;
    if (a) {
      g.simRemote = true;
      a.t += dt;
      while (a.fired < a.ev.length && a.t >= a.ev[a.fired][0]) { const e = a.ev[a.fired++]; e[1](this, a); if (this.action !== a) break; }
      if (this.action === a) { if (a.tick) a.tick(dt, a); if (this.action === a && a.t >= a.dur) this.endAction(); }
      g.simRemote = false;
    }
    if (s && !(this.grabbedBy && !this.grabbedBy.remote)) { this.pos.copy(s.p); this.vel.copy(s.v); this.yaw = s.yaw; }
    if (this.grabbing && (this.grabbing.ko || this.grabbing.grabbedBy !== this)) this.grabbing = null;
    if (this.grabbing && !this.action) { this.grabbing.grabbedBy = null; this.grabbing = null; }
    if (this.grabbing && !this.grabbing.remote) { const t = this.grabbing; this.av.root.updateMatrixWorld(true); if (this.action && this.action.holdLow) this.holdLow(t); else { t.pos.copy(this.av.hand(1, _a)).addScaledVector(this.fwd(_b), 0.9); t.pos.y -= 2.2; } t.vel.set(0, 0, 0); t.yaw = this.yaw + Math.PI; }
    if (this.asc && this.invisible <= 0 && !this.ko && g.isNear(this.pos, 150)) g.fx.ascAura(this, this.auraColor, dt);
    if (this.style === "speedster") { const hs2 = Math.hypot(this.vel.x, this.vel.z); this.momentum = this.grounded && hs2 > 30 ? Math.min(1, (hs2 - 28) / 40) : 0; this.sprintFX(dt, hs2); }
    if (this.awakened && !this.invisible && !this.ko) g.fx.aura(this, this.auraColor, this.style === "powerhouse" ? 1.4 : 1, dt);
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.flying && !this.ko && !this.tumble) g.fx.flyFX(this, dt, this.vel.length());
    else if (this.grounded && hs > 9 && !this.tumble && g.isNear(this.pos, 110)) { this._stepT = (this._stepT || 0) - dt; if (this._stepT <= 0) { this._stepT = 0.27; g.fx.dust(this.pos, 2, 0.75, 0.28); } }
    if (this.plowing && Math.random() < dt * 20) { const p = this.chestV(V()); g.fx.burst({ pos: p, n: 4, cell: "smoke", alpha: true, color: 0x8a86a0, speed: [6, 16], up: 0.8, size: [3, 7], life: [0.5, 1.1], a0: 0.6 }); g.fx.rocksBurst(p, 3, 16); }
    this.animate(dt);
  }

  // an online event from this fighter's owner: replay it so everyone sees the move
  netAct(d) {
    const g = this.game;
    g.simRemote = true;
    try {
      switch (d.k) {
        case "m1": this.m1({ i: d.n | 0, air: !!d.a, up: !!d.u }); break;
        case "da": this.dash(d.d); break;
        case "sk": { // play the exact move they used (from either of their move sets)
          const R = this.S.revolver, all = this.S.moves.concat(this.S.awakeMoves || [], R ? R.moves.concat(R.awake) : []), m = all.find((x) => x.id === d.id) || (A3.uniMove && A3.uniMove(d.id)) || this.moveSet()[d.n | 0];
          if (m && MOVES[m.id]) { MOVES[m.id](this); if (m.id !== "ch_echo") this.lastMove = m.id; } break;
        }
        case "rvs": if (A3.revRemoteShot) A3.revRemoteShot(this, d); break; // a revolver shot
        case "snp": if (A3.snipeRemote) A3.snipeRemote(this, d); break; // Liberty's sniper rifle / scope
        case "vc": case "vs": case "vfree": case "army": case "acmd": case "rw": case "br": if (A3.armyNet) A3.armyNet(this, d); break;
        case "ub": if (A3.umNet) A3.umNet(this, d); break; // Umbra's Dark Barrier // E abilities (void-army.js)
        case "aw": this.awaken = 100; this.awakened = false; this.tryAwaken(true); break;
        case "ult": this.awakened = true; this.ultUsed = false; this.tryAwaken(true); break;
        case "fl": this.flying = !d.on; this.toggleFly(true); break;
        case "emo": if ((d.e | 0) < 0) { if (this.action && this.action.name === "emote") this.action = null; } else this.emote(d.e | 0, true); break;
        case "gk": { const t = g.fighterByKey(d.t); const fn = GRAB_FOLLOW[d.m]; if (t && fn) { this.grabbing = t; t.grabbedBy = this; fn(this, t); } break; }
      }
    } finally { g.simRemote = false; }
  }

  toggleFly(fromNet) {
    if (!fromNet) this.emit({ k: "fl", on: !this.flying });
    this.flying = !this.flying;
    const fx = this.game.fx;
    if (this.flying) {
      this.vel.y = 30; this.grounded = false;
      const gp = this.pos.clone().setY(this.game.world.height(this.pos.x, this.pos.z) + 0.3);
      fx.ring(gp, { color: this.color.getHex(), r1: 12, dur: 0.5 }); fx.ring(gp.clone().setY(gp.y + 0.5), { color: 0xffffff, r1: 7, dur: 0.35, width: 0.1 });
      fx.burst({ pos: gp, n: 26, cell: "smoke", alpha: true, color: 0x9a90b0, color2: 0x3a3650, ring: 0.15, speed: [10, 22], size: [2.5, 5], life: [0.5, 1], a0: 0.6 });
      fx.burst({ pos: this.chestV(), n: 14, cell: "spark4", color: 0xffffff, color2: this.color.getHex(), speed: [6, 16], up: 1, size: [1.8, 0.3], life: [0.2, 0.4], bright: 2 });
      if (this.pos.y - gp.y < 3) fx.rocksBurst(gp, 6, 14);
      fx.shake = Math.max(fx.shake, this.isPlayer ? 0.4 : 0); this.game.sfx3("fly", this.pos);
    } else fx.burst({ pos: this.chestV(), n: 10, cell: "circle", color: this.color.getHex(), speed: [3, 8], size: [1, 0.2], life: [0.2, 0.4], bright: 1.8 });
  }

  // ---------------- physics ----------------
  physics(dt) {
    const g = this.game, w = g.world, a = this.action;
    if ((this.tumble || this.ko) && this.flying && !this.remote) this.flying = false; // knocked out of the air: fall, land and get back up
    const noGrav = (a && a.noGrav) || (this.flying && !this.tumble && !this.ko && this.stun <= 0) || this.grabbedBy;
    const onMoon = g.space && g.space.nearBody(this.pos), inSpace = this.pos.y > SPACE_Y && !onMoon;
    if (!noGrav) this.vel.y -= (inSpace ? 0 : onMoon ? 26 : this.tumble || this.ko ? 70 : 80) * (g.gravMul || 1) * dt; // low gravity on the Moon (and Chaos Mode)
    if (inSpace && (this.tumble || this.ko || this.stun > 0)) { this.vel.multiplyScalar(1 - Math.min(1, dt * 0.6)); if (this.tumble && this.tumbleT > 1.5 && !this.ko) this.tumble = false; }
    if (this.vel.y < -140 && !(a && a.noGrav)) this.vel.y = -140; // falling speed cap (powered dives go faster)
    const preVy = this.vel.y, hSpeed = Math.hypot(this.vel.x, this.vel.z);
    const D = g.destruct, S = g.space, gnd = (x, z, y) => { let h = D ? Math.max(w.height(x, z), D.topAt(x, z, y)) : w.height(x, z); if (S && y > SPACE_Y) h = Math.max(h, S.moonGround(x, z, y), S.cityGround(x, z, y), S.jadeGround(x, z, y)); return h; };
    const hCur = gnd(this.pos.x, this.pos.z, this.pos.y);
    let nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const ny = this.pos.y + this.vel.y * dt;
    let hNew = gnd(nx, nz, ny);
    // steep terrain acts as a wall
    const run = Math.hypot(nx - this.pos.x, nz - this.pos.z) + 1e-4;
    const wall = () => hNew > ny + 0.6 && (hNew - Math.max(hCur, this.pos.y)) / run > 1.4;
    if (wall() && hSpeed > 48 && (this.flying || (a && ["meteor", "skyfall", "charge", "dash", "phantom", "slip", "drag", "lariat", "orbital", "fists", "lightpunch", "worldbreaker"].includes(a.name)) || ((this.tumble || this.ko) && hSpeed > 70))) {
      this.plow(nx, nz, ny, hSpeed); hNew = gnd(nx, nz, ny); // smash straight through the mountain
    }
    // a Speedster at full Momentum runs straight up the slope instead of stopping
    const climb = ((this.style === "speedster" && this.momentum > 0.55 && hSpeed > 28) || (this.style === "weaver" && hSpeed > 6)) && !this.tumble && !this.ko && !this.flying && this.stun <= 0 && !(a && a.lockMove);
    if (climb && wall()) { this._climbT = 0.15; if (Math.random() < dt * 25) g.fx.burst({ pos: this.pos, n: 2, cell: "smoke", alpha: true, color: 0x8a86a0, speed: [3, 8], size: [1.5, 3], life: [0.3, 0.6], a0: 0.5 }); }
    else if (wall()) {
      if ((this.tumble || this.ko) && hSpeed > 30) this.wallSlam(hSpeed);
      const hx = w.height(nx, this.pos.z), hz = w.height(this.pos.x, nz);
      if (hx <= ny + 0.6 || (hx - this.pos.y) / Math.abs(nx - this.pos.x + 1e-4) < 1.4) { nz = this.pos.z; this.vel.z *= 0.3; }
      else if (hz <= ny + 0.6 || (hz - this.pos.y) / Math.abs(nz - this.pos.z + 1e-4) < 1.4) { nx = this.pos.x; this.vel.x *= 0.3; }
      else { nx = this.pos.x; nz = this.pos.z; this.vel.x *= -0.2; this.vel.z *= -0.2; }
      hNew = gnd(nx, nz, ny);
    }
    // map bounds = invisible wall
    if ((Math.abs(nx) > LIMIT || Math.abs(nz) > LIMIT) && ny < BOUND_Y) {
      const wasIn = Math.abs(this.pos.x) <= LIMIT && Math.abs(this.pos.z) <= LIMIT;
      if (wasIn && !this.flying) { // the map's edge walls, for anyone on foot or knocked flying
        if ((this.tumble || this.ko) && hSpeed > 30) { g.fx.ring(this.chestV(), { color: 0x9fd8ff, r1: 8, normal: Math.abs(nx) > LIMIT ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1) }); }
        if (Math.abs(nx) > LIMIT) this.vel.x *= -0.3; if (Math.abs(nz) > LIMIT) this.vel.z *= -0.3; // only the part going into the wall stops
        nx = clamp(nx, -LIMIT, LIMIT); nz = clamp(nz, -LIMIT, LIMIT);
      } else { // flying (or already out there): no wall, just a far boundary you slide along instead of stopping dead
        if (Math.abs(nx) > OUTER) { nx = Math.sign(nx) * OUTER; if (Math.sign(this.vel.x) === Math.sign(nx)) this.vel.x = 0; }
        if (Math.abs(nz) > OUTER) { nz = Math.sign(nz) * OUTER; if (Math.sign(this.vel.z) === Math.sign(nz)) this.vel.z = 0; }
        if (!this.flying && this.grounded && !this.action) { // walked/landed outside: drift back toward the battlefield
          if (Math.abs(nx) > LIMIT) this.vel.x -= Math.sign(nx) * 40 * dt;
          if (Math.abs(nz) > LIMIT) this.vel.z -= Math.sign(nz) * 40 * dt;
        }
      }
    }
    this.pos.x = clamp(nx, -MAX_ALT, MAX_ALT); this.pos.z = clamp(nz, -MAX_ALT, MAX_ALT); this.pos.y = Math.min(MAX_ALT, ny);
    const wasGrounded = this.grounded;
    if (this.pos.y <= hNew) {
      this.pos.y = hNew;
      if (!wasGrounded || this.vel.y < 0) this.land(preVy, hSpeed);
      this.vel.y = Math.max(0, this.vel.y);
      this.grounded = true;
      if (this.flying && (this.in.down || hSpeed < 8) && !this.in.jump) this.flying = false; // land only when sinking or nearly stopped
      else if (this.flying) { this.pos.y += 0.25; this.grounded = false; } // otherwise glide up over the slope
    } else if (wasGrounded && this.vel.y <= 0 && this.pos.y - hNew < 1.2 && !this.flying) {
      this.pos.y = hNew; this.grounded = true; // stick to slopes going down
    } else this.grounded = false;
    if (D) D.collide(this);
    if (g.space) g.space.collide(this);
    this.airTime = this.grounded ? 0 : this.airTime + dt;
    if (this.grounded && !this.tumble && !this.ko && !this.flying) { const f = Math.min(1, dt * 2); if (this.stun > 0) { this.vel.x -= this.vel.x * f; this.vel.z -= this.vel.z * f; } }
    // tumble recovery
    if (this.tumble) {
      this.tumbleT += dt;
      if (hSpeed > 50 && Math.random() < dt * 30) g.fx.burst({ pos: this.chestV(_c), n: 2, cell: "smoke", alpha: true, color: 0xb0a8c8, color2: 0x403850, speed: [0, 2], size: [2.5, 4.5], life: [0.4, 0.8], a0: 0.6 });
      if (this.grounded && hSpeed < 10 && this.tumbleT > 0.35 && !this.ko) { this.tumble = false; this.getUpT = 0.45; this.invuln = Math.max(this.invuln, 0.5); this.stun = 0; }
      if (this.grounded && !this.ko) { const f = Math.min(1, dt * 3.5); this.vel.x -= this.vel.x * f; this.vel.z -= this.vel.z * f; }
    }
    if (this.ko && this.grounded) { const f = Math.min(1, dt * 4); this.vel.x -= this.vel.x * f; this.vel.z -= this.vel.z * f; }
  }

  // carve a trench through terrain while moving fast
  plow(nx, nz, ny, hs) {
    const g = this.game, w = g.world;
    const dx = this.vel.x / (hs || 1), dz = this.vel.z / (hs || 1);
    const removed = w.carveTo(nx + dx * 2, nz + dz * 2, 6.5, ny - 0.4) + w.carveTo(nx + dx * 6, nz + dz * 6, 5.5, ny - 0.2);
    if (removed <= 0) return;
    this.vel.x *= 0.985; this.vel.z *= 0.985; this._plowAt = g.time;
    this._plowT = (this._plowT || 0) - 1 / 60;
    if (this._plowT <= 0) {
      this._plowT = 0.05;
      const p = _c.set(nx + dx * 3, ny + 2.5, nz + dz * 3);
      g.fx.burst({ pos: p, n: 6, cell: "smoke", alpha: true, color: 0x8a86a0, color2: 0x3a3650, speed: [6, 16], up: 0.8, size: [3, 7], life: [0.5, 1.1], a0: 0.6 });
      g.fx.rocksBurst(p, 4, 16);
      if (Math.random() < 0.5) g.destruct.chunks(p, 2, 16);
      g.fx.burst({ pos: p, n: 4, cell: "spark", color: 0xffffff, color2: this.color.getHex(), speed: [8, 20], size: [1.8, 0.2], life: [0.1, 0.25], bright: 2 });
      if (g.isNear(p, 70)) g.fx.shake = Math.max(g.fx.shake, 0.45);
      if (!this._crT || g.time - this._crT > 0.25) { this._crT = g.time; g.sfx3("crumble", p); }
    }
  }

  land(vy, hs) {
    const g = this.game;
    if (this.flying && vy < -70 && !this.tumble) { // diving into the ground
      g.fx.crater(this.pos.clone(), Math.min(12, -vy * 0.09), { color: this.color.getHex() }); g.sfx3("crater", this.pos); g.fx.shake = Math.max(g.fx.shake, 0.7);
    }
    if ((this.tumble || this.ko) && (vy < -42 || hs > 70)) {
      const power = Math.max(-vy, hs * 0.6);
      const size = clamp(power * 0.12, 5, 16);
      g.fx.crater(this.pos, size, { color: this.lastHitBy ? this.lastHitBy.color : 0xffffff });
      g.sfx3("crater", this.pos);
      g.fx.shake = Math.max(g.fx.shake, Math.min(1, power / 90) * (g.isNear(this.pos, 80) ? 1 : 0.2));
      if (!this.ko && this.slamDmg !== false) this.takeRaw(Math.min(10, power * 0.08), this.lastHitBy);
      this.vel.y = Math.min(16, power * 0.18);
      this.vel.x *= 0.5; this.vel.z *= 0.5;
      this.pos.y += 0.05; this.grounded = false;
      return;
    }
    if (vy < -22 && !this.tumble) { const k = Math.min(2.2, -vy / 30); g.fx.dust(this.pos, Math.round(5 * k), k, 0.5); if (vy < -60) g.fx.ring(this.pos.clone().setY(this.pos.y + 0.3), { color: 0xcfcfe8, r1: 6 * k, dur: 0.4, width: 0.08, bright: 0.9 }); g.sfx3("land", this.pos); }
  }

  wallSlam(hs) {
    const g = this.game;
    if (this._lastWall && g.time - this._lastWall < 0.4) return;
    this._lastWall = g.time;
    const p = this.chestV(V());
    g.fx.impact(p, 0xffffff, true); g.fx.rocksBurst(p, 14, 20);
    g.fx.flip("explosion2", p, { size: 9, bright: 1.2 });
    g.fx.burst({ pos: p, n: 24, cell: "smoke", alpha: true, color: 0x8a84a0, speed: [6, 18], size: [3, 6], life: [0.6, 1.2], a0: 0.6 });
    g.sfx3("crater", p);
    if (g.destruct) g.destruct.blast(p, 8, 30);
    if (g.world.deform(p.x + this.vel.x * 0.02, p.z + this.vel.z * 0.02, 6.5, 5.5, false) > 0) g.destruct.chunks(p, 5, 14); // dent the mountain
    if (!this.ko) this.takeRaw(Math.min(9, hs * 0.08), this.lastHitBy);
    this.vel.set(0, -5, 0);
  }

  // ---------------- damage ----------------
  takeRaw(dmg, src) {
    if (this.ko || dmg <= 0) return;
    const g = this.game;
    if (this.remote) { // damage to another player is sent to their game, which applies it
      if (src && !src.remote && !g.netApplying && g.net) { g.net.dmg(this, Math.round(dmg * 10) / 10, src); g.ui.dmgNumber(this.chestV(V()).setY(this.pos.y + 5.5), Math.round(dmg * 10) / 10, src.isPlayer ? "#ffd23b" : "#fff"); }
      return;
    }
    if (src && src.remote && !g.netApplying) return; // visual copies of other players' moves never deal damage
    if (this.style === "tectonic") dmg *= Math.min(this.awakened ? 0.65 : 1, this.grounded ? (this.asc === 2 ? 0.6 : this.asc ? 0.75 : 0.85) : 1); // Bedrock / Mountain Heart
    if (this.style === "deadeye" && this.asc === 2 && src && src.pos.distanceTo(this.pos) > 30) dmg *= 0.7; // Bullseye: hard to hit from far away
    if (this.asc) dmg *= this.style === "powerhouse" ? (this.asc === 2 ? 0.45 : 0.75) : (this.asc === 2 ? 0.8 : 0.9); // ascended fighters are tougher
    if (this.asc3) dmg *= this.style === "shadow" ? 0.6 : this.style === "umbra" ? 0.7 : 0.75; // (Umbra already takes 15% less: 0.85 x 0.7 = Void Emperor's 0.6)
    if (this.style === "stormfire" || this.style === "umbra") dmg *= 0.85;
    { const SH = STYLE_HOOKS[this.style]; if (SH && SH.taken) dmg = SH.taken(this, dmg, src); }
    dmg = Math.round(dmg * 10) / 10;
    this.hp -= dmg;
    this.game.ui.dmgNumber(this.chestV(V()).setY(this.pos.y + 5.5), dmg, src && src.isPlayer ? "#ffd23b" : "#fff");
    if (src && src !== this) { src.dmgDone += dmg; if (!src.awakened) src.awaken = Math.min(100, src.awaken + dmg * 0.9 * src.awakenRate()); }
    if (!this.awakened) this.awaken = Math.min(100, this.awaken + dmg * 0.55);
    if (this.hp <= 0) this.die(src);
  }

  die(src) {
    const g = this.game;
    if (this.awakened && this._cdsN) { this.cds = this._cdsN; this._cdsN = null; }
    this.hp = 0; this.ko = true; this.koT = 0; this.tumble = true; this.action = null; this.flying = false; this.blocking = false; this.awakened = false; this.awaken = Math.max(0, this.awaken * 0.5);
    if (this.grabbing) { this.grabbing.grabbedBy = null; this.grabbing = null; }
    if (this.grabbedBy) { this.grabbedBy.grabbing = null; this.grabbedBy = null; }
    this.deaths++;
    const killer = src && src !== this ? src : this.lastHitBy;
    if (killer && killer !== this && !killer.remote) killer.kills++;
    this.emit({ k: "ko", by: killer && killer !== this ? killer.key : null });
    g.onKO(this, killer);
    g.sfx3("ko", this.pos);
    g.fx.flip("explosion", this.chestV(V()), { size: 8, tint: this.color, bright: 1.2 });
  }

  // generic hit test: sphere vs. fighter body segment
  hitSphere(center, radius, spec, set) {
    if (this.remote) return 0;
    let n = 0;
    for (const t of this.game.fighters) {
      if (t === this || t.ko || (set && set.has(t))) continue;
      if (t.invuln > 0 && !spec.ignoreInvuln) continue;
      const by = t.pos.y + 0.6, ty = t.pos.y + 5;
      const cy = clamp(center.y, by, ty);
      const d = Math.hypot(center.x - t.pos.x, center.y - cy, center.z - t.pos.z);
      if (d > radius + 1.15) continue;
      if (set) set.add(t);
      if (this.applyHit(t, spec)) n++;
    }
    if (this.game.destruct) this.game.destruct.hitSphere(center, radius, spec, this);
    return n;
  }

  // spec: dmg, stun, kb (Vector3 world), heavy, guardBreak, grab, unblockable, fx, sound, onHit(t), magnet
  applyHit(t, s) {
    const g = this.game;
    if (this.remote && !g.netApplying) return false;
    if (t.boss && s.grab) return false; // bosses can't be grabbed
    if (this.team && t.team === this.team) return false; // no friendly fire
    if (A3.sameArmy && A3.sameArmy(this, t)) return false; // the Void Emperor's army can't hurt each other
    if (t.remote) return this.netHit(t, s);
    if (this.invisible > 0 && !this.remote && !(this.nightT > 0) && !s.keepHidden) this.unveil();
    _a.subVectors(this.pos, t.pos).setY(0).normalize();
    const facing = t.fwd(_b).dot(_a) > 0.15;
    if (this.isPlayer && t.fwd(_b).dot(_a) < -0.2 && !s.raw) g.ascProgress("back", 1, "shadow");
    if (t.counterT > 0 && !s.unblockable && !s.grab) { t.doCounter(this); return false; }
    if (t.asc3 && A3.defend && A3.defend(t, this, s)) return false; // Tachyon afterimage dodge / Undisputed slip
    if (t.umShield > 0 && A3.umDefend && A3.umDefend(t, this, s)) return false; // Umbra's Dark Barrier
    if (t.blocking && t.style === "astral" && g.time - (t.blockStart || -9) < 0.25 && !s.grab && !s.unblockable && !s.raw && !t.remote) { t.starstep(this); return false; } // Astral: a perfectly timed block warps you behind them
    if (t.blocking && facing && !s.grab && !s.unblockable && !s.raw && t.style !== "astral" && g.time - (t.blockStart || -9) < 0.2 && A3.parry) { A3.parry(t, this, s); return false; } // a perfectly timed block: PARRY (feel.js)
    if (t.blocking && facing && !s.guardBreak && !s.grab && !s.unblockable) {
      t.blockHP -= s.dmg * 5;
      const p = t.chestV(V()).addScaledVector(_a, 1.2);
      if (t.blockHP <= 0) { t.guardBreak(); }
      else {
        g.fx.flip("shield", p, { size: 4.5, tint: t.color, bright: 1.3, dur: 0.3 }); t.shield.material.uniforms.uK.value = 1;
        g.fx.burst({ pos: p, n: 6, cell: "spark4", color: 0xffffff, color2: t.color, speed: [5, 12], size: [1.4, 0.2], life: [0.1, 0.25], bright: 2 });
        g.sfx3("block", p);
        t.takeRaw(s.dmg * 0.1, this);
        t.vel.addScaledVector(_a, -(s.heavy ? 18 : 6));
        return false;
      }
    } else if (t.blocking && s.guardBreak && facing) { t.guardBreak(); }
    let dmg = s.raw ? s.dmg : s.dmg * this.dmgMult() * this.styleBonus(t, s);
    const ice = s.raw ? { ch: s.chill || 0, fz: s.freeze || 0 } : this.iceSpec(t, s);
    if (s.raw && s.shatter) t.breakIce();
    const third = !s.raw && ((this.asc === 2 && this.style === "shadow" && (this._hitN = (this._hitN || 0) + 1) % (this.asc3 ? 2 : 3) === 0) // Nightlord: every third hit crits (Void Emperor: every other)
      || (this.asc3 && this.style === "deadeye" && s.shot && !s.snipe && (this._shotN = (this._shotN || 0) + 1) % 2 === 0)); // Liberty: every other shot crits
    if ((this.critNext || this.nightT > 0 || third) && !s.raw) { dmg *= 1.8; this.critNext = false; g.fx.flip("constel", t.chestV(V()), { size: 6, tint: this.nightT > 0 ? 0x5dffa8 : 0xc9a2ff }); }
    if (!s.raw) dmg *= DEF[t.style] || 1;
    this.lifesteal(dmg);
    t.lastHitBy = this;
    t.takeRaw(dmg, this);
    const blind = s.blind || (this.asc3 && this.style === "shadow" && !s.raw ? 0.8 : 0);
    if (s.slow) t.slowT = Math.max(t.slowT || 0, s.slow);
    if (blind) t.blindT = Math.max(t.blindT || 0, blind);
    if (this.asc3 && A3.onHit && !s.raw) A3.onHit(this, t, s, dmg);
    if (s.convert && A3.startStruggle) A3.startStruggle(t, this); // Void Claim
    if (this.style === "stormfire" && A3.sfHit && !s.raw) A3.sfHit(this, t, s, dmg); // burns + arcing lightning
    if (this.style === "umbra" && A3.umHit && !s.raw) A3.umHit(this, t, s, dmg); // dark energy: drain + Dread
    { const SH = STYLE_HOOKS[this.style]; if (SH && SH.hit && !s.raw && !s._sh) SH.hit(this, t, s, dmg); }
    if (this.isPlayer && !this.remote && g.mode.training && g.modes) g.modes.labHit(t, dmg); // Training Lab
    if (s.heavy && dmg >= 10) g.fx.impactFrame();
    if (!this.combo) this.comboDmg = 0; this.comboDmg = (this.comboDmg || 0) + dmg; // combo counter
    this.combo++; this.comboT = 1.6;
    const p = t.chestV(V());
    if (s.quiet) g.fx.burst({ pos: p, n: 4, cell: "spark", color: 0xffffff, color2: s.color ?? this.color.getHex(), speed: [6, 14], size: [1.4, 0.2], life: [0.12, 0.25], bright: 1.6 }); else g.fx.impact(p, s.color ?? this.color.getHex(), !!s.heavy);
    if (s.fx) s.fx(p, t);
    g.sfx3(s.sound || (s.heavy ? "heavy" : "hit"), p);
    if (t.ko) { t.vel.copy(s.kb || _c.set(0, 15, 0)).multiplyScalar(1.2); if (t.vel.y < 15) t.vel.y = 15; return true; }
    if (s.grab) {
      if (t.grabbing) { t.grabbing.grabbedBy = null; t.grabbing = null; }
      t.grabbedBy = this; this.grabbing = t; t.action = null; t.flying = false; t.tumble = false; t.blocking = false; g.sfx3("grab", p);
      return true;
    }
    const armored = (t.superArmor > 0 || (t.style === "berserker" && t.awakened) || (t.style === "tectonic" && (t.awakened || (t.asc >= 1 && t.grounded))) || (t.asc === 2 && t.style === "powerhouse") || t.boss) && !s.heavy; // Overlord shrugs off light hits
    if (!armored) {
      if (t.action) t.endAction();
      t.flying = s.heavy ? false : t.flying;
      t.blocking = false;
      t.stun = Math.max(t.stun, t.boss ? Math.min(0.25, s.stun ?? 0.5) : s.stun ?? 0.5); t.flyHold = 0;
      if (s.kb && t.boss) t.vel.addScaledVector(s.kb, 0.15); // a boss barely budges
      else if (s.kb) {
        t.vel.copy(s.kb); if (t.style === "tectonic" && t.grounded) t.vel.multiplyScalar(0.6); // Bedrock
        if (this.style === "ordinary") t.vel.multiplyScalar(1.5); // Limit Broken
        if (s.kb.length() > 24) { t.tumble = true; t.tumbleT = 0; t.grounded = false; t.pos.y += 0.1; }
      }
      if (s.magnet) { // keep the target in combo range in front of the attacker
        const want = this.front(2.8, 0, _c); t.vel.x = (want.x - t.pos.x) * 6; t.vel.z = (want.z - t.pos.z) * 6;
        if (!t.grounded && t.vel.y < 0) t.vel.y = Math.max(t.vel.y, -4);
      }
      t.faceTo(this.pos);
    }
    // Everwinter: anyone who hits it up close may freeze
    if (t.style === "frostbite" && t.asc === 2 && !t.remote && !s.retaliate && !t.ko && this.pos.distanceTo(t.pos) < 6 && Math.random() < 0.25) t.applyHit(this, { dmg: 2, stun: 0.3, freeze: 1, kb: V(), retaliate: true, sound: "glass", color: 0xbfe8ff, unblockable: true });
    if (s._shatter) t.breakIce();
    if (ice.ch && !t.ko) t.chill = Math.max(t.chill || 0, ice.ch);
    if (ice.fz && !t.ko) t.freezeSolid(ice.fz);
    const sn = s.snare || (this.style === "weaver" && this.awakened && !s.raw ? 0.6 : 0); if (sn && !t.ko) t.snare = Math.max(t.snare || 0, sn);
    if (s.onHit) s.onHit(t);
    return true;
  }

  // style bonuses on a hit: Deadeye's long-range shots, Frostbite shattering frozen enemies
  styleBonus(t, s) {
    let m = 1;
    if (this.style === "deadeye" && s.shot && !s.snipe) { // (the sniper rifle has its own damage: no long-range bonus on top)
      const d = this.pos.distanceTo(t.pos);
      m *= 1 + clamp(d / (this.asc ? 120 : 150), 0, this.asc ? 0.6 : 0.4); // Steady Aim
      let crit = this.asc === 2 && d >= 80; // Bullseye: long shots always crit
      if (this.asc >= 1 && (this._shotN = (this._shotN || 0) + 1) % 3 === 0) crit = true; // Marksman: every third shot
      if (crit) { m *= 1.8; this.game.fx.flip("constel", t.chestV(V()), { size: 5, tint: 0xffb347 }); }
      if (d >= 60 && this.isPlayer) this.game.ascProgress("longshot", 1, "deadeye");
      t._shotBy = this; t._shotAt = this.game.time;
    }
    if (this.style === "ordinary" && !s.quiet && Math.random() < 0.125) { m *= 2.5; this.game.fx.flip("explosion2", t.chestV(V()), { size: 7, tint: 0xffffff }); this.game.fx.impactFrame(); } // an accidental full-power hit
    if (this.style === "frostbite" && t.iceT > 0 && !s.freeze) { m *= this.asc === 2 ? 2 : 1.5; s._shatter = true; if (this.isPlayer) this.game.ascProgress("shatter", 1, "frostbite"); }
    return m;
  }
  // Frostbite: every hit chills; awakened, every third hit on a chilled enemy freezes them
  iceSpec(t, s) {
    let ch = s.chill || 0, fz = s.freeze || 0;
    if (this.style === "frostbite") {
      ch = Math.max(ch, this.awakened ? 2.2 : 1.5);
      if (this.awakened && !fz && t.chill > 0 && !(t.iceT > 0)) { t._fbN = (t._fbN || 0) + 1; if (t._fbN >= 3) { t._fbN = 0; fz = 1; } }
      if (this.asc >= 1) { ch *= 2; fz *= 1.3; } // Permafrost
      if (fz && this.isPlayer) this.game.ascProgress("freeze", 1, "frostbite");
    }
    return { ch, fz };
  }
  freezeSolid(T) {
    this.frozen = Math.max(this.frozen || 0, T); this.iceT = this.frozen;
    if (this.action) this.action = null; this.blocking = false; this.flyHold = 0; this.vel.set(0, Math.min(0, this.vel.y), 0);
  }
  breakIce() {
    if (!(this.iceT > 0)) return;
    if (!this.remote) this.frozen = 0;
    this.iceT = 0; const g = this.game, p = this.chestV(V());
    g.fx.burst({ pos: p, n: 18, cell: "star", color: 0xffffff, color2: 0x7fd8ff, speed: [8, 20], size: [1.8, 0.3], life: [0.3, 0.7], bright: 2 });
    g.fx.rocksBurst(p, 6, 16); g.sfx3("glass", p);
  }
  // the block of ice around a frozen fighter, and frost on a chilled one
  iceFx(dt) {
    const g = this.game, on = this.iceT > 0;
    if (on && !this._ice) {
      this._ice = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6.6, 3.6), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.55, emissive: 0x3fa8ff, emissiveIntensity: 0.3, depthWrite: false }));
      g.scene.add(this._ice);
    }
    if (this._ice) {
      this._ice.visible = on;
      if (on) { this._ice.position.set(this.pos.x, this.pos.y + 3.1, this.pos.z); this._ice.rotation.y = this.yaw; }
      else if (!this._iceKeep) { g.scene.remove(this._ice); this._ice.geometry.dispose(); this._ice.material.dispose(); this._ice = null; }
    }
    if (this.snare > 0 && Math.random() < dt * 8) g.fx.burst({ pos: this.chestV(V()), n: 1, cell: "twirl", color: 0xffffff, color2: 0xe04dff, radius: 1.4, speed: [0, 1.5], size: [1.6, 0.4], life: [0.3, 0.5], bright: 1.3 });
    if (this.chill > 0 && Math.random() < dt * 12) g.fx.burst({ pos: this.chestV(V()), n: 1, cell: "star", color: 0xffffff, color2: 0x7fd8ff, radius: 1.6, speed: [0, 2], size: [1, 0.2], life: [0.3, 0.6], bright: 1.6 });
  }

  // we hit another player's fighter: show it right away, and tell their game to apply it
  netHit(t, s) {
    const g = this.game;
    if (t.ko || !g.net) return false;
    let dmg = s.dmg * this.dmgMult() * this.styleBonus(t, s);
    const ice = this.iceSpec(t, s);
    if (this.critNext || this.nightT > 0) { dmg *= 1.8; this.critNext = false; }
    if (this.invisible > 0 && !(this.nightT > 0) && !s.keepHidden) this.unveil();
    if (s._shatter) t.breakIce();
    _a.subVectors(this.pos, t.pos).setY(0).normalize();
    if (this.isPlayer && t.fwd(_b).dot(_a) < -0.2) g.ascProgress("back", 1, "shadow");
    const r2 = (v) => Math.round(v * 100) / 100;
    g.net.hit(t, this, { d: r2(dmg), st: r2(s.stun ?? 0.5), kb: s.kb ? [r2(s.kb.x), r2(s.kb.y), r2(s.kb.z)] : null, hv: s.heavy ? 1 : 0, sn: s.snare || (this.style === "weaver" && this.awakened ? 0.6 : 0), ch: ice.ch ? r2(ice.ch) : 0, fz: ice.fz ? r2(ice.fz) : 0, sh: s._shatter ? 1 : 0, gb: s.guardBreak ? 1 : 0, gr: s.grab ? 1 : 0, ub: s.unblockable ? 1 : 0, mg: s.magnet ? 1 : 0, rl: s.release ? 1 : 0, sl: s.slow || 0, cv: s.convert ? 1 : 0, bl: s.blind || (this.asc3 && this.style === "shadow" ? 0.8 : 0) });
    if (this.asc3 && A3.onHit) A3.onHit(this, t, s, dmg);
    if (this.style === "stormfire" && A3.sfHit) A3.sfHit(this, t, s, dmg);
    if (this.style === "umbra" && A3.umHit) A3.umHit(this, t, s, dmg);
    { const SH = STYLE_HOOKS[this.style]; if (SH && SH.hit && !s._sh) SH.hit(this, t, s, dmg); }
    this.dmgDone += dmg; if (!this.awakened) this.awaken = Math.min(100, this.awaken + dmg * 0.9 * this.awakenRate());
    this.lifesteal(dmg);
    if (!this.combo) this.comboDmg = 0; this.comboDmg = (this.comboDmg || 0) + dmg; // combo counter
    this.combo++; this.comboT = 1.6;
    const p = t.chestV(V());
    if (s.quiet) g.fx.burst({ pos: p, n: 4, cell: "spark", color: 0xffffff, color2: s.color ?? this.color.getHex(), speed: [6, 14], size: [1.4, 0.2], life: [0.12, 0.25], bright: 1.6 }); else g.fx.impact(p, s.color ?? this.color.getHex(), !!s.heavy);
    if (s.fx) s.fx(p, t);
    g.sfx3(s.sound || (s.heavy ? "heavy" : "hit"), p);
    g.ui.dmgNumber(t.chestV(V()).setY(t.pos.y + 5.5), Math.round(dmg * 10) / 10, this.isPlayer ? "#ffd23b" : "#fff");
    if (s.grab) { t.grabbedBy = this; this.grabbing = t; }
    if (s.onHit) s.onHit(t);
    return true;
  }

  guardBreak() {
    const g = this.game;
    this.blocking = false; this.blockHP = 40; this.stun = 1.3; if (this.action) this.endAction();
    g.fx.flip("shield", this.chestV(V()), { size: 6, tint: 0xffffff, bright: 2 });
    g.fx.burst({ pos: this.chestV(V()), n: 20, cell: "spark", color: 0xffffff, color2: this.color, speed: [8, 20], size: [2, 0.2], life: [0.2, 0.4], bright: 2 });
    g.sfx3("guardbreak", this.pos);
    if (this.isPlayer) g.ui.toast("GUARD BROKEN");
  }

  lifesteal(dmg) { if (this.style === "berserker" && (this.awakened || this.asc)) this.hp = Math.min(this.maxHp, this.hp + dmg * (this.asc === 2 ? (this.awakened ? 0.4 : 0.25) : this.asc ? (this.awakened ? 0.35 : 0.15) : 0.3)); }
  awakenRate() { return this.asc === 2 && this.style === "brawler" ? (this.asc3 ? 3 : 2) : 1; }
  canFly() { return this.style === "powerhouse" || (this.asc3 && (this.style === "shadow" || this.style === "umbra")); } // Legend fills Awakening twice as fast
  // the four moves you have right now: awakening swaps in a different set
  moveSet() {
    if (this.rev && this.S.revolver) return this.awakened ? this.S.revolver.awake : this.S.revolver.moves; // Liberty's revolver (press E)
    if (this.awakened && this.S.awakeMoves) return this.S.awakeMoves;
    if (this.isPlayer && A3.loadout) { const L = A3.loadout(this); if (L) return L; } // your custom loadout (feel.js)
    return this.S.moves;
  }

  doCounter(attacker) {
    const g = this.game;
    if (this.counterFn) { const fn = this.counterFn; this.counterFn = null; this.counterT = 0; if (this.action) this.endAction(); return fn(attacker); }
    this.counterT = 0; if (this.action) this.endAction();
    g.sfx3("counter", this.pos); g.fx.flash = 0.6; g.fx.flashColor = "#bff4ff";
    // appear beside the attacker and fire back
    _a.copy(attacker.pos).addScaledVector(attacker.right(_b), 2.6);
    g.fx.ghost(this.av, this.color.getHex(), 0.4);
    this.pos.copy(_a); this.faceTo(attacker.pos);
    this.invuln = 0.6;
    this.act({ name: "counterHit", dur: 0.45, anim: (t) => ATK.heavy(t, 1), ev: [[0.18, (f) => {
      f.hitSphere(f.front(2.6), 2.6, { dmg: 14, heavy: true, unblockable: true, stun: 1, kb: f.fwd(V()).multiplyScalar(50).setY(16) });
    }]] });
  }

  // play an emote (cancelled by moving or attacking)
  emote(i, fromNet) {
    const E = EMOTES[i]; if (!E || (!fromNet && !this.canAct()) || this.flying) return;
    if (this.isPlayer && !fromNet && this.game.levels && !this.game.levels.has("emote", E.id)) { this.game.ui.toast(`🔒 ${E.name} unlocks at level ${emoteLevel(E.id)}`, "#ff5a6e", 1.8); return; } // level reward
    this.act({ name: "emote", dur: E.dur, lockMove: false, anim: (u, a) => E.pose(a.t), tick: () => { this.vel.x *= 0.7; this.vel.z *= 0.7; } });
    if (!fromNet) this.emit({ k: "emo", e: i });
  }
  unveil() { this.invisible = 0; this.av.root.visible = true; this.game.fx.burst({ pos: this.chestV(V()), n: 14, cell: "smoke", alpha: true, color: 0x3a2a5a, speed: [3, 8], size: [2, 4], life: [0.4, 0.8], a0: 0.7 }); }

  // ---------------- basic moves ----------------
  m1(force) {
    const g = this.game; if (this.isPlayer && A3.rec) A3.rec(this, "M1");
    if (this.m1T > 0.85) this.m1i = 0;
    const i = force ? force.i : this.m1i % 4; this.m1i = i + 1; this.m1T = 0;
    const fast = this.style === "brawler" ? (this.asc ? (this.awakened ? 0.55 : 0.68) : this.awakened ? 0.68 : 0.82) : 1;
    const air = force ? force.air : !this.grounded && !this.flying;
    const up = force ? force.up : this.in.jump && this.grounded;
    if (!force) this.emit({ k: "m1", n: i, a: air ? 1 : 0, u: up ? 1 : 0 });
    const final = i === 3;
    this.aimAtTarget(14);
    const side = i % 2 ? 1 : -1;
    const anim = final ? (air ? ATK.slamDown : up ? ATK.uppercut : ATK.heavy) : i === 2 ? (this.style === "brawler" ? ATK.hook : ATK.kick) : ATK.jab;
    const dur = (final ? 0.46 : 0.3) * fast;
    if (final) this.m1Cd = 1.0;
    g.sfx3("swing", this.pos);
    this.act({
      name: "m1", dur, lockMove: true, noGrav: air && !final,
      anim: (t) => anim(t, final ? 1 : side),
      tick: (dt, a) => { if (a.t < dur * 0.5) { const e = this.nearestEnemy(4, 0.5); const lunge = e && e.pos.distanceTo(this.pos) < 3.2 ? 0 : 10; this.fwd(_a); this.vel.x = _a.x * lunge; this.vel.z = _a.z * lunge; } else { this.vel.x *= 0.8; this.vel.z *= 0.8; } if (air && !final) this.vel.y = Math.max(this.vel.y, -2); },
      ev: [[dur * (final ? 0.5 : 0.42), (f) => {
        const kbF = f.fwd(V());
        let spec;
        if (!final) spec = { dmg: 3.5, stun: 0.6, kb: kbF.clone().multiplyScalar(4), magnet: true };
        else if (air) spec = { dmg: 5, heavy: true, stun: 0.8, guardBreak: f.style === "brawler", kb: kbF.clone().multiplyScalar(8).setY(-75) };
        else if (up) spec = { dmg: 5, heavy: true, stun: 0.9, guardBreak: f.style === "brawler", kb: kbF.clone().multiplyScalar(3).setY(48) };
        else spec = { dmg: 5, heavy: true, stun: 0.8, guardBreak: f.style === "brawler", kb: kbF.clone().multiplyScalar(46).setY(14) };
        const n = f.hitSphere(f.front(2.7), 2.1, spec, new Set());
        if (n && f.style === "shadow" && f.awakened) { // Eclipse: a clone copies the hit
          g.fx.ghost(f.av, 0x8a4bff, 0.35);
          const e = f.nearestEnemy(5, 0.3); if (e) e.takeRaw(2 * f.dmgMult(), f);
        }
        if (n && up) { f.vel.y = 36; f.grounded = false; }
        if (final && f.asc && f.style === "brawler") { // Champion: a second shockwave rolls out of every finisher
          const p = f.front(5, 2.9); g.fx.ring(p, { color: 0x9ffff0, r1: 7, normal: kbF, dur: 0.3 });
          f.hitSphere(p, 3.4, { dmg: 3, heavy: true, stun: 0.8, kb: kbF.clone().multiplyScalar(32).setY(12) }, new Set());
        }
        if (final && n && f.asc && f.style === "powerhouse" && !f.remote) { const e = f.nearestEnemy(6); if (e) g.fx.crater(e.pos.clone().setY(g.world.height(e.pos.x, e.pos.z)), 6, { color: 0xff3046 }); }
      }]],
    });
  }

  dash(force) {
    const g = this.game, I = this.in; if (this.isPlayer && A3.rec) A3.rec(this, "DASH");
    if (this.asc && this.style === "shadow") return this.blink(force);
    const shadow = this.style === "shadow", speedy = this.style === "speedster";
    this.dashCd = shadow ? 1.3 : speedy ? (this.awakened ? 0.45 : 1.1) : 1.8;
    const dir = Math.hypot(I.mx, I.mz) > 0.1 ? V().set(I.mx, 0, I.mz).normalize() : this.fwd(V());
    if (this.flying && I.aim) dir.copy(I.aim).normalize();
    if (force) dir.set(force[0], force[1], force[2]);
    else this.emit({ k: "da", d: [dir.x, dir.y, dir.z].map((v) => Math.round(v * 100) / 100) });
    const sp = shadow ? 78 : speedy ? 88 : 60, dur = 0.26;
    const local = V().set(dir.dot(this.right(_a)) * -1, 0, dir.dot(this.fwd(_b)));
    this.invuln = Math.max(this.invuln, 0.14);
    g.sfx3("dash", this.pos);
    g.fx.flip("hyper", this.chestV(V()), { size: 7, tint: this.color, bright: 0.9, dur: 0.3, rot: Math.atan2(dir.x, dir.z) });
    if (this.grounded) g.fx.dust(this.pos, 7, 1.2, 0.5);
    this.act({
      name: "dash", dur, noGrav: true, anim: () => POSE.dash({ x: local.x, z: local.z }),
      tick: (dt, a) => { const k = 1 - a.t / dur * 0.6; this.vel.set(dir.x * sp * k, this.flying ? dir.y * sp * k : 0, dir.z * sp * k); if (Math.random() < dt * (shadow || speedy ? 40 : 12)) g.fx.ghost(this.av, shadow ? 0x8a4bff : this.color.getHex(), shadow ? 0.3 : 0.2); if (Math.random() < dt * 50) g.fx.burst({ pos: this.chestV(), n: 1, cell: "trace", color: 0xffffff, color2: this.color.getHex(), dir: dir.clone().negate(), spread: 0.15, speed: [20, 30], size: [3, 2], life: [0.12, 0.2], bright: 1.4, spin: 0, radius: 1.5 }); },
      onEnd: () => { this.vel.multiplyScalar(0.35); },
    });
  }

  // Astral passive: warp behind whoever just tried to hit you
  starstep(att) {
    const g = this.game, from = this.chestV(V());
    g.fx.flip("puff", from, { size: 5, tint: 0x8f9bff, normal: true });
    g.fx.burst({ pos: from, n: 14, cell: "star", color: 0xffffff, color2: 0x8f9bff, speed: [4, 12], size: [1.6, 0.2], life: [0.3, 0.6], bright: 2 });
    att.fwd(_a); this.pos.copy(att.pos).addScaledVector(_a, -3.2); this.pos.y = Math.max(att.pos.y, this.game.world.height(this.pos.x, this.pos.z)); this.faceTo(att.pos);
    g.fx.bolt(from, this.chestV(V()), { color: 0xbfc6ff, width: 0.08, dur: 0.2, segs: 5 });
    g.fx.flip("constel", this.chestV(V()), { size: 6, tint: 0x8f9bff });
    g.sfx3("teleport", this.pos);
    this.blocking = false; this.blockStart = -9; this.invuln = Math.max(this.invuln, 0.35); this.vel.set(0, 0, 0);
    if (this.isPlayer) g.ui.toast("STARSTEP", this.S.color, 0.8);
  }

  // Wraith dash: an instant blink
  blink(force) {
    const g = this.game, I = this.in;
    this.dashCd = this.asc === 2 ? 0.5 : 1.0;
    const dir = Math.hypot(I.mx, I.mz) > 0.1 ? V().set(I.mx, 0, I.mz).normalize() : this.fwd(V());
    if (this.flying && I.aim) dir.copy(I.aim).normalize();
    if (force) dir.set(force[0], force[1], force[2]);
    else this.emit({ k: "da", d: [dir.x, dir.y, dir.z].map((v) => Math.round(v * 100) / 100) });
    const from = this.chestV(V());
    g.fx.flip("puff", from, { size: 5, tint: 0x5dffa8, normal: true }); g.fx.ghost(this.av, 0x3dff90, 0.4);
    for (let k = 17; k > 1; k -= 2) {
      const lim = this.pos.y < BOUND_Y && Math.abs(this.pos.x) <= LIMIT && Math.abs(this.pos.z) <= LIMIT ? LIMIT : MAX_ALT, x = clamp(this.pos.x + dir.x * k, -lim, lim), z = clamp(this.pos.z + dir.z * k, -lim, lim), h = g.world.height(x, z);
      if (this.flying) { this.pos.set(x, Math.max(h + 1, this.pos.y + dir.y * k), z); break; }
      if (h < this.pos.y + 7) { this.pos.set(x, Math.max(h, this.grounded ? h : this.pos.y), z); break; }
    }
    g.fx.bolt(from, this.chestV(V()), { color: 0x5dffa8, width: 0.1, dur: 0.2, segs: 6 });
    g.fx.flip("puff", this.chestV(V()), { size: 5, tint: 0x5dffa8, normal: true });
    g.sfx3("teleport", this.pos);
    this.invuln = Math.max(this.invuln, 0.2); this.vel.multiplyScalar(0.3);
    this.act({ name: "dash", dur: 0.12, noGrav: true, anim: () => POSE.dash({ x: 0, z: 1 }) });
  }

  tryAwaken(fromNet) {
    const g = this.game;
    if (this.awakened) { if (!this.ultUsed) { this.ultUsed = true; if (!fromNet) this.emit({ k: "ult" }); ULT[this.asc3 ? this.style + "Asc3" : this.asc === 2 ? this.style + "Asc2" : this.asc ? this.style + "Asc" : this.style](this); if (g.extras) g.extras.onUlt(this); } return; }
    if (this.awaken < 100) return;
    if (!fromNet) this.emit({ k: "aw" });
    this.awakened = true; this.awakenT = 40; this.ultUsed = false; this.flying = this.flying && this.canFly();
    this._cdsN = this.cds.slice(); this.cds = [0, 0, 0, 0]; // fresh awakened move set
    if (this.style === "brawler") this.hp = Math.min(this.maxHp, this.hp + 25);
    this.invuln = 1.2;
    g.sfx3("awaken", this.pos);
    if (this.isPlayer) { g.ui.toast(this.S.awaken.name.toUpperCase() + "!", this.S.color, 2); g.fx.flash = 0.7; g.fx.flashColor = this.S.color; }
    g.onAwaken(this);
    this.act({ name: "awaken", dur: 1.1, noGrav: true, anim: (t) => ATK.roar(t), ev: [[0.15, (f) => {
      const p = f.pos.clone();
      for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(p.clone().setY(p.y + 0.4 + k * 1.5), { color: f.auraColor.getHex(), r1: 16 + k * 6, dur: 0.7 }), k * 120);
      g.fx.beam(p, f.auraColor.getHex(), { r: 6, height: 280, dur: 1.3, bright: 1.4 });
      g.fx.flip("anima", p.clone().setY(p.y + 4), { size: 10, tint: f.auraColor.getHex(), bright: 1.6, dur: 1 });
      g.fx.flip(f.style === "berserker" ? "tentacles" : "charged", p.clone().setY(p.y + 3), { size: 9, tint: f.auraColor.getHex(), bright: 1.4, dur: 0.9 });
      g.fx.burst({ pos: p.clone().setY(p.y + 2), n: 40, cell: "flame", color: f.auraColor.getHex(), speed: [6, 20], up: 1.4, size: [3, 0.5], life: [0.5, 1], bright: 1.8 });
      g.fx.shake = 1; g.fx.distort = 1; g.fx.light(f.chestV(V()), f.auraColor.getHex(), 120, 0.8, 50);
      for (const e of f.enemies()) if (e.pos.distanceTo(f.pos) < 12) { _a.subVectors(e.pos, f.pos).setY(0).normalize(); e.vel.copy(_a.multiplyScalar(30)).setY(10); e.stun = Math.max(e.stun, 0.4); }
    }]] });
  }

  trySkill(i) {
    if (this.cds[i] > 0) return;
    const m = this.moveSet()[i]; if (!m) return;
    this.emit({ k: "sk", n: i, id: m.id });
    const ok = MOVES[m.id](this);
    if (this.isPlayer && A3.rec && ok !== false) A3.rec(this, "S" + (i + 1));
    if (m.id !== "ch_echo" && ok !== false) this.lastMove = m.id; // (Chronomancer's Echo repeats it)
    if (this.isPlayer && this.game.mode.training && this.game.modes && ok !== false) this.game.modes.labMove(m.name);
    if (ok !== false) this.cds[i] = m.cd * (this.awakened ? 0.75 : 1);
  }

  // ---------------- animation ----------------
  animate(dt) {
    const av = this.av, t = av.time, a = this.action;
    let pose, k = Math.min(1, dt * 16);
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.ko) pose = this.grounded ? POSE.ko() : POSE.tumble();
    else if (this.grabbedBy) pose = POSE.grabbed(t);
    else if (a && a.anim) { pose = a.anim(a.t / a.dur, a); k = Math.min(1, dt * 30); }
    else if (this.tumble) pose = POSE.tumble();
    else if (this.getUpT > 0) pose = ATK.crouch(0);
    else if (this.stun > 0) pose = POSE.stun(t);
    else if (this.blocking) pose = POSE.block();
    else if (this.flying) pose = hs > 18 ? POSE.fly(t) : POSE.hover(t);
    else if (!this.grounded) pose = POSE.air(this.vel.y);
    else if (hs > 2) { pose = POSE.run(t, Math.min(this.style === "speedster" ? 2.4 : 1.3, hs / 19)); if (hs > 30) pose.bx = Math.min(0.75, 0.22 + (hs - 30) * 0.012); }
    else pose = this.m1T < 2 || this.combo ? POSE.fight(t) : POSE.idle(t);
    av.blend(pose, k);
    // tumble / KO spin
    const r = av.root;
    r.position.copy(this.pos);
    if ((this.tumble || this.ko) && !this.grounded) { this._spin = (this._spin || 0) + dt * Math.min(16, 4 + hs * 0.15); r.rotation.set(this._spin, this.yaw, 0, "YXZ"); }
    else if (this.flying && hs > 18 && !a) { const pitch = clamp(-this.vel.y / 60, -0.8, 0.8); r.rotation.set(pitch, this.yaw, 0, "YXZ"); }
    else { this._spin = 0; r.rotation.set(0, this.yaw, 0, "YXZ"); }
    av.update(dt, hs, this.vel.y);
    // ragdoll KO: the body goes limp and the physics take over the pose
    if (this.ko && this.game.save.ragdoll !== false && av.root.visible) {
      if (!this.rag) { this.rag = new Ragdoll(this); this.rag.onThud = (v) => { const g = this.game; if (g.isNear(this.pos, 90)) { g.fx.burst({ pos: this.pos, n: 6, cell: "smoke", alpha: true, color: 0xa8a0c0, color2: 0x403850, speed: [2, 7], size: [1.5, 3], life: [0.3, 0.6], a0: 0.5 }); if (v > 45) g.sfx3("land", this.pos); } }; }
      const g = this.game, onMoon = g.space && g.space.nearBody(this.pos), inSpace = this.pos.y > SPACE_Y && !onMoon;
      const sdt = Math.min(dt, 1 / 20), n = sdt > 1 / 50 ? 2 : 1;
      for (let i = 0; i < n; i++) this.rag.step(sdt / n, inSpace ? 0 : onMoon ? 26 : 70);
      this.rag.pose(av);
    } else if (this.rag) { this.rag = null; av.body.position.set(0, 0, 0); av.apply(); }
    // trails + shield
    const g = this.game, cam = g.camera.position, hide = this.invisible > 0;
    const atk = !!a && !["dash", "counterStance", "awaken", "whiff"].includes(a.name) && !hide;
    if (atk) r.updateMatrixWorld(true);
    this.trL.update(dt, av.hand(-1, _t), atk, cam, 1.5); this.trR.update(dt, av.hand(1, _t), atk, cam, 1.5);
    const sp3 = this.vel.length(), fast = (this.tumble || this.ko) && sp3 > 38;
    const bodyEmit = !hide && (fast || (this.flying && sp3 > 24) || (this.style === "speedster" && this.momentum > 0.3 && hs > 28) || (a && ["dash", "meteor", "skyfall", "charge", "phantom", "slam", "cata", "slip", "blur", "cyclone", "drag", "timestop"].includes(a.name)));
    this.trB.setColor(fast ? 0xdcdcff : this.awakened ? this.auraColor : this.color);
    this.trB.width = fast ? 0.8 : this.flying ? (this.awakened ? 1.3 : 0.95) : 0.9;
    this.trB.life = this.flying ? 0.3 : 0.4;
    this.trB.update(dt, this.chestV(_t), bodyEmit, cam, fast ? 1.1 : 1.7);
    const sh = this.shield, u = sh.material.uniforms;
    sh.visible = this.blocking && !this.ko && !hide;
    if (sh.visible) { sh.position.copy(this.pos).setY(this.pos.y + 2.7); u.uT.value += dt; u.uK.value = Math.max(0, u.uK.value - dt * 4); sh.scale.setScalar(1 + u.uK.value * 0.12 + (this.blockHP < 35 ? Math.sin(g.time * 30) * 0.02 : 0)); u.uColor.value.copy(this.blockHP < 35 ? _red : this.color); }
  }
}
const _t = new THREE.Vector3(), _red = new THREE.Color(0xff3b4e);

// ======================================================================
// Move helpers
// ======================================================================
const kbFrom = (f, fwd, up) => f.fwd(V()).multiplyScalar(fwd).setY(up);

const GRAB_FOLLOW = {};
function grabAttempt(f, id, onGrab, range = 4.6, whiff = 0.45) {
  const g = f.game;
  GRAB_FOLLOW[id] = onGrab;
  f.aimAtTarget(10);
  f.act({ name: "grabTry", dur: 0.32, anim: (t) => ATK.grab(t), tick: (dt, a) => { f.fwd(_a); f.vel.x = _a.x * 14; f.vel.z = _a.z * 14; }, ev: [[0.2, (ff) => {
    if (ff.remote) return; // the owner tells us if the grab landed
    const hit = ff.hitSphere(ff.front(2.4), range * 0.55, { dmg: 2, grab: true, stun: 9 }, new Set());
    if (hit && ff.grabbing) { ff.emit({ k: "gk", m: id, t: ff.grabbing.key }); onGrab(ff, ff.grabbing); }
    else ff.act({ name: "whiff", dur: whiff, anim: (t) => ATK.grab(1 - t) });
  }]] });
  g.sfx3("swing", f.pos);
}
function release(f, kb, dmg, heavy = true) {
  const t = f.grabbing; if (!t) return null;
  t.grabbedBy = null; f.grabbing = null; t.stun = 0;
  f.applyHit(t, { dmg, heavy, unblockable: true, stun: 0.9, kb, release: true });
  return t;
}

const MOVES = {
  // ------------------------- POWERHOUSE -------------------------
  meteor(f) {
    const g = f.game;
    const tgt = f.aimAtTarget(40);
    const dir = f.flying ? (tgt ? _a.subVectors(tgt.chestV(_b), f.chestV(_c)).normalize().clone() : f.in.aim.clone().normalize()) : f.fwd(V());
    if (!f.flying && tgt) { const d = _a.subVectors(tgt.pos, f.pos); dir.set(d.x, clamp(d.y * 0.05, -0.2, 0.4), d.z).normalize(); }
    const set = new Set();
    f.act({ name: "meteor", dur: 0.85, noGrav: true, anim: (t, a) => (a.t < 0.24 ? ATK.crouch(0) : ATK.meteor(t)), ev: [[0.24, () => {
      g.sfx3("whoosh", f.pos); g.fx.ring(f.chestV(V()), { color: 0xff5060, r1: 6, normal: dir, dur: 0.3 });
      g.fx.flip("hyper", f.chestV(V()), { size: 9, tint: 0xff4050, dur: 0.4, rot: Math.atan2(dir.x, dir.z) });
    }]], tick: (dt, a) => {
      if (a.t < 0.24) { f.vel.multiplyScalar(0.8); g.fx.burst({ pos: f.chestV(_c), n: 2, cell: "magic", color: 0xff4050, radius: 2, speed: [-6, -2], size: [1.2, 0.2], life: [0.2, 0.3], bright: 2 }); return; }
      f.yaw = Math.atan2(dir.x, dir.z);
      f.vel.copy(dir).multiplyScalar(f.awakened ? 105 : 88);
      if (Math.random() < dt * 60) g.fx.burst({ pos: f.chestV(_c), n: 2, cell: "flame", color: 0xff3040, color2: 0xffb030, speed: [0, 3], size: [3, 0.5], life: [0.15, 0.3], bright: 1.6 });
      const n = f.hitSphere(f.front(2.4), 2.8, { dmg: 13, heavy: true, stun: 1.1, kb: dir.clone().multiplyScalar(78).setY(Math.max(12, dir.y * 78)), fx: (p) => { g.fx.flip("explosion2", p, { size: 10, bright: 1.2 }); g.fx.ring(p, { color: 0xffd0a0, r1: 10, normal: dir }); g.fx.distort = 0.6; g.fx.fovKick = 8; } }, set);
      if (n) { f.vel.multiplyScalar(0.1); f.endAction(); }
    }, onEnd: () => { f.vel.multiplyScalar(0.25); } });
  },
  sky(f) {
    const g = f.game;
    grabAttempt(f, "sky", (ff, t) => {
      g.sfx3("whoosh", ff.pos);
      ff.act({ name: "skybreaker", dur: 1.55, noGrav: true, anim: (u, a) => (a.t < 0.95 ? ATK.grab(1) : ATK.throw((a.t - 0.95) / 0.6)), tick: (dt, a) => {
        if (a.t < 0.85) { ff.vel.set(0, 62, 0); if (Math.random() < dt * 40) g.fx.burst({ pos: ff.pos, n: 2, cell: "trace", color: 0xff5060, dir: new THREE.Vector3(0, -1, 0), spread: 0.1, speed: [10, 20], size: [3, 1], life: [0.2, 0.3], bright: 1.6 }); }
        else ff.vel.multiplyScalar(0.85);
      }, ev: [[1.12, (fx) => {
        const t2 = release(fx, fx.fwd(V()).multiplyScalar(8).setY(-120), 9);
        if (t2) { t2.tumble = true; t2.slamDmg = true; g.fx.flip("bighit", t2.chestV(V()), { size: 11, tint: 0xff4050 }); g.fx.shake = 0.8; }
        g.sfx3("heavy", fx.pos);
      }]], onEnd: () => { if (ff.grabbing) release(ff, V().set(0, -40, 0), 4); if (!ff.flying) ff.vel.y = -5; } });
    });
  },
  clap(f) {
    const g = f.game;
    f.aimAtTarget(26);
    f.act({ name: "clap", dur: 0.75, anim: (t) => ATK.clap(t * 1.3), ev: [[0.38, (ff) => {
      const fw = ff.fwd(V()), p = ff.front(3, 3);
      g.sfx3("clap", p); g.fx.shake = 1; g.fx.distort = 0.9; g.fx.flash = 0.35; g.fx.flashColor = "#fff";
      g.fx.flip("chords", ff.front(9, 3), { size: 16, tint: 0xd8f0ff, bright: 1.3, rot: 0 });
      g.fx.ring(p, { color: 0xffffff, r1: 14, normal: fw, dur: 0.4 }); g.fx.ring(ff.front(8, 3), { color: 0xbfe6ff, r1: 18, normal: fw, dur: 0.55 });
      for (let k = 0; k < 5; k++) g.fx.bolt(p, ff.front(16 + Math.random() * 10, 3).addScaledVector(ff.right(V()), rand(-8, 8)).setY(ff.pos.y + rand(1, 6)), { color: 0xcfe8ff, dur: 0.22 });
      g.fx.burst({ pos: ff.front(4, 0.5), n: 30, cell: "smoke", alpha: true, color: 0xb0b0c8, color2: 0x404058, dir: fw, spread: 0.5, speed: [15, 40], size: [3, 7], life: [0.5, 1.0], a0: 0.6 });
      g.fx.light(p, 0xbfe6ff, 100, 0.3, 50);
      if (g.destruct) { g.destruct.blast(ff.front(10, 3), 11, 48, fw); g.destruct.blast(ff.front(22, 3), 13, 40, fw); }
      for (const e of ff.enemies()) {
        _a.subVectors(e.pos, ff.pos); const d = _a.length(); _a.y = 0; _a.normalize();
        if (d < 28 && fw.dot(_a) > 0.45 && Math.abs(e.pos.y - ff.pos.y) < 10) ff.applyHit(e, { dmg: 9 * (1 - d / 60), heavy: true, guardBreak: d < 10, stun: 1.2, kb: _a.clone().multiplyScalar(52 * (1 - d / 50)).setY(14) });
      }
    }]] });
  },
  toss(f) {
    const g = f.game;
    grabAttempt(f, "toss", (ff) => {
      ff.act({ name: "toss", dur: 1.05, anim: (u, a) => (a.t < 0.6 ? ATK.spin(a.t * 0.7) : ATK.throw((a.t - 0.6) / 0.45)), tick: (dt, a) => { ff.vel.x *= 0.8; ff.vel.z *= 0.8; if (a.t < 0.6) ff.yaw += dt * 18; }, ev: [[0.6, (fx) => {
        const tgt = fx.nearestEnemy(400, -2, fx.pos);
        fx.aimAtTarget(10);
        const t2 = release(fx, fx.fwd(V()).multiplyScalar(150).setY(38), 10);
        if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 9 }); g.fx.ring(t2.chestV(V()), { color: 0xffd0a0, r1: 12, normal: fx.fwd(V()) }); g.fx.shake = 0.7; g.sfx3("boom", fx.pos); }
      }]] });
    });
  },
  // ------------------------- BRAWLER -------------------------
  rush(f) {
    const g = f.game, set = () => new Set();
    f.aimAtTarget(10);
    const ev = [];
    for (let k = 0; k < 11; k++) ev.push([0.06 + k * 0.075, (ff) => { ff.hitSphere(ff.front(2.8), 2.2, { dmg: 1.3, stun: 0.45, kb: ff.fwd(V()).multiplyScalar(3), magnet: true, sound: "hit" }, set()); g.fx.burst({ pos: ff.front(2.5), n: 2, cell: "trace", color: 0x9fefff, dir: ff.fwd(V()), spread: 0.3, speed: [4, 10], size: [2, 0.4], life: [0.1, 0.2], bright: 1.6 }); }]);
    ev.push([0.95, (ff) => ff.hitSphere(ff.front(2.8), 2.4, { dmg: 6, heavy: true, stun: 1, kb: kbFrom(ff, 40, 20) }, set())]);
    f.act({ name: "rush", dur: 1.15, anim: (t, a) => (a.t < 0.9 ? ATK.barrage(a.t) : ATK.hook((a.t - 0.9) / 0.25, 1)), tick: (dt, a) => { const e = f.nearestEnemy(4, 0.4); const s = e && e.pos.distanceTo(f.pos) < 3 ? 0 : 6; f.fwd(_a); f.vel.x = _a.x * s; f.vel.z = _a.z * s; }, ev });
    g.sfx3("swing", f.pos);
  },
  upper(f) {
    const g = f.game;
    f.aimAtTarget(10);
    f.act({ name: "upper", dur: 0.6, anim: (t) => ATK.uppercut(t * 1.1), tick: (dt, a) => { if (a.t < 0.25) { f.fwd(_a); f.vel.x = _a.x * 16; f.vel.z = _a.z * 16; } }, ev: [[0.25, (ff) => {
      const n = ff.hitSphere(ff.front(2.6), 2.5, { dmg: 8, heavy: true, stun: 1.2, kb: kbFrom(ff, 3, 54), fx: (p) => { g.fx.flip("wheel", p, { size: 7, tint: 0x9fefff, bright: 1.1 }); g.fx.ring(p, { color: 0x9fefff, r1: 6 }); } }, new Set());
      if (n) { ff.vel.y = 44; ff.grounded = false; }
    }]] });
    g.sfx3("swing", f.pos);
  },
  charge(f) {
    const g = f.game, set = new Set();
    f.aimAtTarget(18);
    g.sfx3("dash", f.pos);
    f.act({ name: "charge", dur: 0.62, anim: (t) => ATK.charge(t), tick: (dt, a) => {
      f.fwd(_a); f.vel.x = _a.x * 58; f.vel.z = _a.z * 58;
      if (Math.random() < dt * 30) g.fx.burst({ pos: f.pos, n: 2, cell: "smoke", alpha: true, color: 0x9a94b0, speed: [1, 4], size: [1.5, 3], life: [0.3, 0.5], a0: 0.5 });
      if (f.hitSphere(f.front(2), 2.4, { dmg: 9, heavy: true, guardBreak: true, stun: 1, kb: kbFrom(f, 50, 12), fx: (p) => g.fx.flip("explosion", p, { size: 7, tint: 0x9fefff }) }, set)) { f.vel.multiplyScalar(0.2); f.endAction(); }
    }, onEnd: () => f.vel.multiplyScalar(0.2) });
  },
  counter(f) {
    const g = f.game;
    f.counterT = 1.0;
    g.fx.flip("shield", f.chestV(V()), { size: 5, tint: 0x9fefff, dur: 1, loop: true, life: 0.9, follow: f, off: new THREE.Vector3(0, 2.9, 0) });
    f.act({ name: "counterStance", dur: 1.0, anim: (t) => ATK.counter(t), onEnd: () => { f.counterT = 0; } });
  },
  // ------------------------- BERSERKER -------------------------
  slam(f) {
    const g = f.game;
    const tgt = f.nearestEnemy(30, 0.2) || f.aimAtTarget(30);
    let vx, vz; const T = 0.9;
    if (tgt) { f.faceTo(tgt.pos); vx = (tgt.pos.x - f.pos.x) / T; vz = (tgt.pos.z - f.pos.z) / T; const s = Math.hypot(vx, vz); if (s > 40) { vx *= 40 / s; vz *= 40 / s; } }
    else { f.fwd(_a); vx = _a.x * 22; vz = _a.z * 22; }
    f.vel.set(vx, 46, vz); f.grounded = false; f.pos.y += 0.2;
    const y0 = f.pos.y;
    g.sfx3("jump", f.pos);
    f.act({ name: "slam", dur: 2.2, lockMove: true, anim: (t, a) => (f.vel.y > 0 ? POSE.air(f.vel.y) : ATK.slamDown(0.45)), tick: (dt, a) => {
      if (a.t > 0.12 && f.grounded) {
        const fall = Math.max(0, a.peak - f.pos.y), size = clamp(7 + fall * 0.25, 7, 16), p = f.pos.clone();
        g.fx.crater(p, size, { color: 0xff5ab8 }); g.fx.flip("explosion", p.clone().setY(p.y + 2), { size: size * 0.9, tint: 0xff80c0 }); g.sfx3("crater", p); g.fx.shake = 1;
        for (const e of f.enemies()) { _a.subVectors(e.pos, p); const d = _a.length(); if (d < size * 0.9) { _a.y = 0; _a.normalize(); f.applyHit(e, { dmg: 11 + fall * 0.1, heavy: true, stun: 1, kb: _a.clone().multiplyScalar(34).setY(20) }); } }
        f.endAction();
      }
      a.peak = Math.max(a.peak || y0, f.pos.y);
      if (f.vel.y < 0) f.vel.y -= 60 * dt;
    }, ev: [] });
  },
  spin(f) {
    const g = f.game;
    const ev = [];
    for (let k = 0; k < 6; k++) ev.push([0.08 + k * 0.14, (ff) => { for (const e of ff.enemies()) { const d = e.pos.distanceTo(ff.pos); if (d < 5.2) { _a.subVectors(e.pos, ff.pos).setY(0).normalize(); ff.applyHit(e, { dmg: 2, stun: 0.45, kb: _a.clone().multiplyScalar(3).setY(2) }); } } }]);
    ev.push([0.95, (ff) => { for (const e of ff.enemies()) { const d = e.pos.distanceTo(ff.pos); if (d < 6) { _a.subVectors(e.pos, ff.pos).setY(0).normalize(); ff.applyHit(e, { dmg: 5, heavy: true, stun: 0.9, kb: _a.clone().multiplyScalar(38).setY(12) }); } } }]);
    g.fx.flip("wheel", f.pos.clone().setY(f.pos.y + 2.6), { size: 12, tint: 0xff5ab8, bright: 1, flat: UP, dur: 1, follow: f, off: new THREE.Vector3(0, 2.6, 0) });
    g.sfx3("whoosh", f.pos);
    f.act({ name: "spin", dur: 1.05, lockMove: false, moveMul: 0.55, anim: (t) => ATK.spin(t), ev });
  },
  frenzy(f) {
    const g = f.game;
    grabAttempt(f, "frenzy", (ff) => {
      const ev = [];
      for (let k = 0; k < 6; k++) ev.push([0.1 + k * 0.17, (fx) => { const t = fx.grabbing; if (!t) return; fx.applyHit(t, { dmg: 2.5, stun: 9, unblockable: true }); t.grabbedBy = fx; }]);
      ev.push([1.2, (fx) => { const t2 = release(fx, kbFrom(fx, 62, 22), 6); if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 9, tint: 0xff80c0 }); g.fx.shake = 0.7; } }]);
      ff.act({ name: "frenzy", dur: 1.45, anim: (u, a) => (a.t < 1.15 ? ATK.barrage(a.t * 0.8) : ATK.throw((a.t - 1.15) / 0.3)), ev });
    });
  },
  roar(f) {
    const g = f.game;
    g.sfx3("roar", f.pos);
    f.act({ name: "roar", dur: 0.95, anim: (t) => ATK.roar(t), ev: [[0.15, (ff) => {
      const p = ff.pos.clone();
      for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(p.clone().setY(p.y + 0.4 + k * 1.2), { color: 0xff5ab8, r1: 12 + k * 4, width: 0.06, bright: 1, dur: 0.5 }), k * 110);
      g.fx.flip("tentacles", p.clone().setY(p.y + 3), { size: 10, tint: 0xff80c0, bright: 1.3, dur: 0.9 });
      g.fx.shake = 0.9; g.fx.distort = 0.7;
      ff.dmgBuff = 6;
      for (const e of ff.enemies()) { const d = e.pos.distanceTo(p); if (d < 15) { _a.subVectors(e.pos, p).setY(0).normalize(); ff.applyHit(e, { dmg: 4, stun: 1.5, unblockable: true, kb: _a.clone().multiplyScalar(12).setY(3) }); } }
    }]] });
  },
  // ------------------------- SHADOW -------------------------
  step(f) {
    const g = f.game;
    const t = f.nearestEnemy(32);
    const from = f.pos.clone();
    g.fx.flip("puff", f.chestV(V()), { size: 5, tint: 0xb090ff, normal: true, bright: 1 }); g.fx.ghost(f.av, 0x8a4bff, 0.5);
    if (t) { t.fwd(_a); f.pos.copy(t.pos).addScaledVector(_a, -2.6); f.pos.y = Math.max(g.world.height(f.pos.x, f.pos.z), t.pos.y); f.faceTo(t.pos); }
    else { f.fwd(_a); f.pos.addScaledVector(_a, 14); f.pos.y = Math.max(f.pos.y, g.world.height(f.pos.x, f.pos.z)); }
    g.fx.flip("puff", f.chestV(V()), { size: 5, tint: 0xb090ff, normal: true, bright: 1 });
    g.fx.bolt(from.setY(from.y + 2.9), f.chestV(V()), { color: 0xa070ff, width: 0.15, dur: 0.2 });
    g.sfx3("teleport", f.pos);
    f.vel.set(0, 0, 0);
    f.act({ name: "step", dur: 0.5, noGrav: !f.grounded, anim: (u) => ATK.kick(u * 1.1), ev: [[0.16, (ff) => {
      ff.hitSphere(ff.front(2.6), 2.6, { dmg: 9, heavy: true, stun: 1, kb: kbFrom(ff, 40, 14), fx: (p) => g.fx.flip("smallhit", p, { size: 8, tint: 0xb090ff }) }, new Set());
    }]] });
  },
  phantom(f) {
    const g = f.game;
    f.aimAtTarget(30);
    const start = f.pos.clone(), dir = f.fwd(V()), hits = new Set();
    g.sfx3("dash", f.pos);
    f.invuln = 0.4;
    f.act({ name: "phantom", dur: 0.8, noGrav: true, anim: (u, a) => (a.t < 0.3 ? POSE.dash({ x: 0, z: 1 }) : ATK.point()), tick: (dt, a) => {
      if (a.t < 0.3) {
        f.vel.copy(dir).multiplyScalar(130);
        if (Math.random() < dt * 60) g.fx.ghost(f.av, 0x8a4bff, 0.5);
        f.hitSphere(f.chestV(V()), 2.8, { dmg: 3, stun: 1.2, kb: V().set(0, 4, 0) }, hits);
      } else f.vel.multiplyScalar(0.7);
    }, ev: [[0.45, (ff) => {
      g.sfx3("zap", ff.pos);
      for (const e of hits) {
        if (e.ko) continue;
        const p = e.chestV(V());
        for (let k = 0; k < 3; k++) g.fx.burst({ pos: p, n: 3, cell: "slash", color: 0xc0a0ff, speed: [0, 1], size: [5, 4], life: [0.15, 0.25], bright: 2, spin: 0 });
        g.fx.flip("smallhit", p, { size: 7, tint: 0xa070ff });
        ff.applyHit(e, { dmg: 6, heavy: true, stun: 0.9, unblockable: true, kb: dir.clone().multiplyScalar(26).setY(16) });
      }
    }]] });
  },
  snare(f) {
    const g = f.game;
    f.aimAtTarget(30);
    f.act({ name: "snare", dur: 0.45, anim: (u) => ATK.throw(u * 1.2), ev: [[0.2, (ff) => {
      g.sfx3("vortex", ff.pos);
      const p = ff.front(2.5, 2.8), dir = ff.fwd(V());
      if (ff.flying && ff.in.aim) dir.copy(ff.in.aim).normalize();
      const vis = g.fx.flip("vortex", p, { size: 5, tint: 0xb090ff, bright: 1.3, loop: true, dur: 0.8, life: 99 });
      const proj = { t: 0, state: 0, p: p.clone(), hold: 0, tick: 0 };
      g.projectiles.push((dt) => {
        proj.t += dt;
        if (proj.state === 0) {
          proj.p.addScaledVector(dir, 34 * dt);
          const gy = g.world.height(proj.p.x, proj.p.z) + 1.5; if (proj.p.y < gy) proj.p.y = gy;
          let near = false; for (const e of ff.enemies()) if (e.chestV(_a).distanceTo(proj.p) < 4) near = true;
          if (near || proj.t > 1.1) { proj.state = 1; proj.t = 0; vis.mat.uniforms.uScale.value.set(11, 11); }
        } else if (proj.state === 1) {
          proj.tick -= dt;
          for (const e of ff.enemies()) { _a.subVectors(proj.p, e.chestV(_b)); const d = _a.length(); if (d < 12 && !e.grabbedBy) { e.vel.addScaledVector(_a.normalize(), 90 * dt); e.vel.multiplyScalar(0.9); e.stun = Math.max(e.stun, 0.3); if (proj.tick <= 0 && d < 5) { e.takeRaw(1 * ff.dmgMult(), ff); e.lastHitBy = ff; } } }
          if (proj.tick <= 0) proj.tick = 0.2;
          g.fx.burst({ pos: proj.p, n: 2, cell: "twirl", color: 0x8a4bff, radius: 3, speed: [0, 1], size: [3, 0.5], life: [0.2, 0.4], bright: 1.6 });
          if (proj.t > 1.3) {
            g.fx.flip("explosion2", proj.p, { size: 12, tint: 0xb090ff }); g.fx.ring(proj.p, { color: 0xb090ff, r1: 12 }); g.fx.shake = 0.6; g.sfx3("boom", proj.p);
            for (const e of ff.enemies()) { _a.subVectors(e.chestV(_b), proj.p); const d = _a.length(); if (d < 7) ff.applyHit(e, { dmg: 7, heavy: true, stun: 1, unblockable: true, kb: _a.normalize().multiplyScalar(30).setY(16) }); }
            vis.life = 0.01; vis.t = 99; return false;
          }
        }
        vis.mesh.position.copy(proj.p);
        return true;
      });
    }]] });
  },
  veil(f) {
    const g = f.game;
    g.fx.flip("puff", f.chestV(V()), { size: 6, tint: 0x8060c0, normal: true });
    g.fx.flip("constel", f.chestV(V()), { size: 7, tint: 0xa070ff });
    g.fx.burst({ pos: f.chestV(V()), n: 26, cell: "smoke", alpha: true, color: 0x2a1a44, speed: [3, 10], size: [3, 6], life: [0.6, 1.2], a0: 0.8 });
    g.sfx3("teleport", f.pos);
    f.invisible = 3; f.critNext = true; f.av.root.visible = false;
    if (f.isPlayer) g.ui.toast("Invisible — next hit is a critical");
    return true;
  },  // ------------------------- SPEEDSTER -------------------------
  blur(f) {
    const g = f.game, t = f.nearestEnemy(13);
    g.sfx3("whoosh", f.pos);
    if (!t) { // nobody close: a quick forward flurry
      f.aimAtTarget(10);
      const ev = [];
      for (let k = 0; k < 5; k++) ev.push([0.05 + k * 0.07, (ff) => ff.hitSphere(ff.front(2.8), 2.4, { dmg: 1.5, stun: 0.5, kb: ff.fwd(V()).multiplyScalar(4), magnet: true }, new Set())]);
      f.act({ name: "blur", dur: 0.45, anim: (u, a) => ATK.barrage(a.t), tick: () => { f.fwd(_a); f.vel.x = _a.x * 30; f.vel.z = _a.z * 30; }, ev });
      return;
    }
    const N = 9, step = 0.085, ev = [];
    let ang = Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z);
    f.invuln = Math.max(f.invuln, 0.3);
    for (let k = 0; k < N; k++) ev.push([0.04 + k * step, (ff) => {
      if (t.ko) return;
      ang += 2.2 + rand(-0.35, 0.35); // circle around and hit from a new side each time
      const from = ff.chestV(V());
      g.fx.ghost(ff.av, 0xffc21a, 0.25);
      ff.pos.set(t.pos.x + Math.sin(ang) * 2.5, 0, t.pos.z + Math.cos(ang) * 2.5);
      ff.pos.y = Math.max(t.pos.y, g.world.height(ff.pos.x, ff.pos.z)); ff.faceTo(t.pos);
      g.fx.bolt(from, ff.chestV(V()), { color: 0xffe070, width: 0.1, dur: 0.16, segs: 5 });
      if (!t.remote && !ff.remote) t.vel.set(0, t.grounded ? 0 : 2, 0);
      ff.applyHit(t, { dmg: 1.5, stun: 0.7, kb: V().set(0, t.grounded ? 0 : 3, 0), sound: k % 3 ? "hit" : "heavy" });
    }]);
    ev.push([0.04 + N * step + 0.05, (ff) => {
      if (t.ko) return;
      ff.faceTo(t.pos);
      ff.applyHit(t, { dmg: 6, heavy: true, stun: 1, kb: kbFrom(ff, 12, 52), fx: (p) => { g.fx.flip("wheel", p, { size: 7, tint: 0xffd040, bright: 1.2 }); g.fx.ring(p, { color: 0xffe070, r1: 7 }); } });
    }]);
    f.act({ name: "blur", dur: 1.05, noGrav: true, anim: (u, a) => (a.fired % 2 ? ATK.jab((a.t / step) % 1, 1) : ATK.kick((a.t / step) % 1)), tick: () => f.vel.set(0, 0, 0), ev });
  },
  slip(f) {
    const g = f.game;
    f.aimAtTarget(40);
    const dir = f.fwd(V());
    if (f.flying && f.in.aim && !f.remote) dir.copy(f.in.aim).normalize();
    const pts = [f.chestV(V())], crossed = new Set();
    f.invuln = Math.max(f.invuln, 0.4);
    g.sfx3("dash", f.pos);
    g.fx.flip("hyper", f.chestV(V()), { size: 8, tint: 0xffd040, dur: 0.3, rot: Math.atan2(dir.x, dir.z) });
    f.act({ name: "slip", dur: 0.9, noGrav: true, anim: (u, a) => (a.t < 0.32 ? POSE.dash({ x: 0, z: 1 }) : ATK.point()), tick: (dt, a) => {
      if (a.t < 0.32) {
        f.vel.copy(dir).multiplyScalar(150); f.yaw = Math.atan2(dir.x, dir.z);
        const p = f.chestV(V()), last = pts[pts.length - 1];
        if (p.distanceTo(last) > 3) { g.fx.bolt(last, p, { color: 0xffe070, width: 0.12, dur: 0.6, segs: 4, jag: 0.5 }); pts.push(p); }
        if (Math.random() < dt * 40) g.fx.ghost(f.av, 0xffc21a, 0.3);
        for (const e of f.enemies()) { // distance to the path covered this frame, not just this spot
          const c = e.chestV(_a), back = 150 * dt, t = clamp(-V().subVectors(c, p).dot(dir), 0, back);
          if (c.distanceTo(V().copy(p).addScaledVector(dir, -t)) < 3.8) crossed.add(e);
        }
      } else f.vel.multiplyScalar(0.7);
    }, ev: [[0.5, (ff) => {
      g.sfx3("zap", ff.pos);
      for (let i = 1; i < pts.length; i++) g.fx.bolt(pts[i - 1], pts[i], { color: 0xfff2a0, width: 0.3, dur: 0.3, segs: 5, jag: 0.9 });
      g.fx.light(ff.chestV(V()), 0xffe070, 80, 0.3, 60);
      const fl = dir.clone().setY(0).normalize();
      for (const e of crossed) {
        if (e.ko) continue;
        const p = e.chestV(V());
        g.fx.bolt(p.clone().setY(p.y + 16), p, { color: 0xfff2a0, width: 0.35, dur: 0.25 });
        g.fx.flip("smallhit", p, { size: 7, tint: 0xffd040 });
        ff.applyHit(e, { dmg: 10, heavy: true, stun: 1.1, guardBreak: true, kb: fl.clone().multiplyScalar(14).setY(34), sound: "zap" });
      }
    }]] });
  },
  cyclone(f) {
    const g = f.game, c = f.pos.clone(), R = 8.5, T = 1.0, laps = 3.5, a0 = f.yaw + Math.PI;
    let tick = 0;
    g.sfx3("whoosh", f.pos);
    g.fx.flip("wheel", c.clone().setY(c.y + 2.5), { size: 21, tint: 0xffd040, bright: 1.1, flat: UP, dur: T + 0.2 });
    f.invuln = Math.max(f.invuln, 0.3);
    f.act({ name: "cyclone", dur: T + 0.45, anim: (u, a) => (a.t < T ? POSE.run(a.t * 3, 2.4) : ATK.point()), tick: (dt, a) => {
      if (a.t < T) {
        const ang = a0 + (a.t / T) * laps * Math.PI * 2;
        const tx = c.x + Math.sin(ang) * R, tz = c.z + Math.cos(ang) * R, d = Math.max(dt, 1e-3);
        f.vel.x = (tx - f.pos.x) / d; f.vel.z = (tz - f.pos.z) / d;
        f.yaw = Math.atan2(Math.cos(ang), -Math.sin(ang));
        if (Math.random() < dt * 30) g.fx.ghost(f.av, 0xffc21a, 0.25);
        if (Math.random() < dt * 22) { const b0 = ang - rand(0.3, 0.9), b1 = ang - rand(1.2, 2); g.fx.bolt(V().set(c.x + Math.sin(b0) * R, c.y + rand(1, 5), c.z + Math.cos(b0) * R), V().set(c.x + Math.sin(b1) * R, c.y + rand(1, 7), c.z + Math.cos(b1) * R), { color: 0xffe070, width: 0.1, dur: 0.2, segs: 5 }); }
        g.fx.burst({ pos: V().set(c.x, c.y + rand(0, 8), c.z), n: 2, cell: "twirl", color: 0xffd040, radius: R * 0.8, speed: [0, 2], up: 1, size: [3, 0.5], life: [0.2, 0.4], bright: 1.4 });
        if (Math.random() < dt * 20) g.fx.burst({ pos: c, n: 3, cell: "smoke", alpha: true, color: 0x9a94b0, ring: 0.5, radius: R, speed: [2, 6], up: 2, size: [2, 5], life: [0.5, 0.9], a0: 0.5 });
        tick -= dt;
        if (tick <= 0) { // pull everyone in and lift them
          tick = 0.12;
          for (const e of f.enemies()) {
            _a.subVectors(c, e.pos); const dd = Math.hypot(_a.x, _a.z);
            if (dd < R + 5 && Math.abs(e.pos.y - c.y) < 12) { _a.y = 0; _a.normalize(); f.applyHit(e, { dmg: 1, stun: 0.45, kb: _a.clone().multiplyScalar(Math.min(18, dd * 2.5)).setY(9), sound: "hit" }); }
          }
        }
      } else f.vel.multiplyScalar(0.6);
    }, ev: [[T, (ff) => {
      g.fx.beam(c, 0xffd040, { r: R * 0.7, height: 70, dur: 0.7, bright: 1.2 });
      g.fx.ring(c.clone().setY(c.y + 0.5), { color: 0xffe070, r1: R + 8, dur: 0.5 });
      g.fx.burst({ pos: c.clone().setY(c.y + 2), n: 30, cell: "smoke", alpha: true, color: 0xb0a8c0, speed: [6, 20], up: 2.5, size: [3, 6], life: [0.6, 1.1], a0: 0.6 });
      g.fx.shake = Math.max(g.fx.shake, 0.7); g.sfx3("boom", c);
      for (const e of ff.enemies()) {
        _a.subVectors(e.pos, c); const dd = Math.hypot(_a.x, _a.z);
        if (dd < R + 4 && Math.abs(e.pos.y - c.y) < 16) { _a.y = 0; if (_a.lengthSq() < 0.01) _a.set(0, 0, 1); _a.normalize(); ff.applyHit(e, { dmg: 7, heavy: true, stun: 1, kb: _a.clone().multiplyScalar(10).setY(58) }); }
      }
    }]] });
  },
  drag(f) {
    const g = f.game;
    grabAttempt(f, "drag", (ff) => {
      g.sfx3("dash", ff.pos);
      let tick = 0, trench = 0;
      ff.act({ name: "drag", dur: 1.3, holdLow: true, anim: (u, a) => (a.t < 1.05 ? ATK.charge(a.t) : ATK.throw((a.t - 1.05) / 0.25)), tick: (dt, a) => {
        if (a.t >= 1.05) { ff.vel.multiplyScalar(0.8); return; }
        if (!ff.remote && Math.hypot(ff.in.mx, ff.in.mz) > 0.1) ff.yaw += angDiff(ff.yaw, Math.atan2(ff.in.mx, ff.in.mz)) * Math.min(1, dt * 4); // steer
        ff.fwd(_a); ff.vel.x = _a.x * 72; ff.vel.z = _a.z * 72;
        const v = ff.grabbing; if (!v) return;
        const p = v.pos.clone().setY(v.pos.y + 0.4);
        g.fx.burst({ pos: p, n: 3, cell: "spark", color: 0xffffff, color2: 0xffa020, dir: _b.copy(_a).negate().setY(0.4), spread: 0.5, speed: [10, 24], size: [1.6, 0.2], life: [0.15, 0.35], bright: 2 });
        if (Math.random() < dt * 25) g.fx.burst({ pos: p, n: 2, cell: "smoke", alpha: true, color: 0x8a86a0, speed: [2, 6], up: 0.6, size: [2, 4], life: [0.4, 0.8], a0: 0.5 });
        if (Math.random() < dt * 8) g.fx.rocksBurst(p, 2, 10);
        if (ff.remote) return;
        tick -= dt; if (tick <= 0) { tick = 0.15; ff.applyHit(v, { dmg: 1.6, stun: 9, unblockable: true, sound: "hit" }); v.grabbedBy = ff; }
        trench -= dt; if (trench <= 0) { trench = 0.09; g.world.deform(v.pos.x, v.pos.z, 2.4, 1.0, false); }
      }, ev: [[1.05, (fx) => {
        const t2 = release(fx, kbFrom(fx, 80, 28), 7);
        if (t2) { g.fx.flip("explosion2", t2.chestV(V()), { size: 9, tint: 0xffd040 }); g.fx.ring(t2.chestV(V()), { color: 0xffe070, r1: 10, normal: fx.fwd(V()) }); g.fx.shake = Math.max(g.fx.shake, 0.7); g.sfx3("boom", fx.pos); }
      }]], onEnd: () => { if (ff.grabbing) release(ff, kbFrom(ff, 30, 15), 3); } });
    });
  },
};

// ======================================================================
// Ultimates (used while awakened, key G again)
// ======================================================================
const ULT = {
  powerhouse(f) {
    const g = f.game; let target = null, aimP = null;
    f.invuln = 3.2; f.superArmor = 3.2;
    g.sfx3("whoosh", f.pos);
    if (f.isPlayer) g.ui.toast("SKYFALL DROP", f.S.color, 1.5);
    f.act({ name: "skyfall", dur: 3.4, noGrav: true, anim: (u, a) => (a.t < 0.9 ? POSE.fly(a.t) : a.t < 1.35 ? POSE.hover(a.t) : ATK.meteor(0)), tick: (dt, a) => {
      if (a.t < 0.9) { f.vel.set(0, 95, 0); g.fx.burst({ pos: f.pos, n: 2, cell: "flame", color: 0xff2030, color2: 0xffb030, speed: [0, 4], size: [4, 0.6], life: [0.2, 0.35], bright: 1.8 }); }
      else if (a.t < 1.35) {
        f.vel.multiplyScalar(0.8);
        if (!aimP) { target = f.nearestEnemy(90); aimP = target ? target.pos.clone() : f.front(30, 0); aimP.y = g.world.height(aimP.x, aimP.z); }
        f.faceTo(aimP);
        g.fx.burst({ pos: f.chestV(V()), n: 3, cell: "magic", color: 0xff3040, radius: 3, speed: [-8, -3], size: [2, 0.3], life: [0.2, 0.3], bright: 2 });
      } else {
        if (target && !target.ko) { aimP.x += (target.pos.x - aimP.x) * dt * 2; aimP.z += (target.pos.z - aimP.z) * dt * 2; aimP.y = g.world.height(aimP.x, aimP.z); }
        _a.subVectors(aimP, f.pos).normalize(); f.vel.copy(_a).multiplyScalar(170);
        f.yaw = Math.atan2(_a.x, _a.z);
        if (Math.random() < dt * 80) g.fx.burst({ pos: f.chestV(_c), n: 3, cell: "flame", color: 0xff2030, color2: 0xffd040, speed: [0, 4], size: [5, 1], life: [0.2, 0.4], bright: 1.8 });
        if (f.pos.y - g.world.height(f.pos.x, f.pos.z) < 2.5 || f.pos.distanceTo(aimP) < 3) {
          const p = f.pos.clone(); p.y = g.world.height(p.x, p.z);
          g.fx.crater(p, 26, { color: 0xff3040, stay: 14 });
          g.fx.flip("explosion", p.clone().setY(p.y + 6), { size: 30, bright: 1.3 });
          g.fx.flip("explosion2", p.clone().setY(p.y + 3), { size: 22, tint: 0xff6040 });
          g.fx.flip("magma", p.clone().setY(p.y + 4), { size: 26, bright: 1.2 });
          g.fx.kaboom(p.clone().setY(p.y + 12), 16);
          for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(p.clone().setY(p.y + 0.5), { color: 0xff5040, r1: 30 + k * 12, dur: 0.8 }), k * 120);
          g.fx.shake = 1.6; g.fx.distort = 1.4; g.fx.flash = 0.9; g.fx.flashColor = "#ffb0a0"; g.fx.light(p.clone().setY(p.y + 5), 0xff4030, 300, 1.2, 120);
          g.sfx3("boom", p); g.sfx3("crater", p);
          for (const e of f.enemies()) { _b.subVectors(e.pos, p); const d = _b.length(); if (d < 26) { _b.y = 0; _b.normalize(); f.applyHit(e, { dmg: 30 * (1 - d / 40), heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.5, kb: _b.clone().multiplyScalar(70 * (1 - d / 40)).setY(34) }); } }
          f.vel.set(0, 18, 0); f.endAction();
        }
      }
    } });
  },
  brawler(f) {
    const g = f.game;
    const t = f.nearestEnemy(14);
    if (!t) { f.ultUsed = false; if (f.isPlayer) g.ui.toast("Get closer to someone first"); return; }
    if (f.isPlayer) g.ui.toast("FINAL ROUND", f.S.color, 1.5);
    f.invuln = 2.8; if (!f.remote) { t.stun = 3; t.action = null; t.blocking = false; }
    const ev = [];
    for (let k = 0; k < 12; k++) ev.push([0.1 + k * 0.17, (ff) => {
      if (t.ko) return;
      const ang = k * 2.1 + rand(-0.4, 0.4);
      g.fx.ghost(ff.av, 0x2fd8ff, 0.3);
      ff.pos.set(t.pos.x + Math.sin(ang) * 2.6, t.pos.y, t.pos.z + Math.cos(ang) * 2.6); ff.faceTo(t.pos);
      if (!t.remote && !ff.remote) { t.pos.y = Math.max(t.pos.y, g.world.height(t.pos.x, t.pos.z) + 1.5 + k * 0.3); t.vel.set(0, 0, 0); }
      ff.applyHit(t, { dmg: 2.2, stun: 3, unblockable: true, ignoreInvuln: true, kb: V().set(0, 0.5, 0), sound: k % 3 ? "hit" : "heavy" });
      g.fx.flip(k % 2 ? "impact" : "smallhit", t.chestV(V()), { size: 6, tint: 0x9fefff });
    }]);
    ev.push([2.2, (ff) => { if (!t.ko) { ff.faceTo(t.pos); ff.applyHit(t, { dmg: 12, heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.2, kb: kbFrom(ff, 10, 70), fx: (p) => { g.fx.flip("explosion2", p, { size: 14, tint: 0x9fefff }); g.fx.kaboom(p.clone().setY(p.y + 4), 10); g.fx.shake = 1.3; g.fx.flash = 0.6; g.fx.distort = 1; } }); } }]);
    f.act({ name: "finalround", dur: 2.6, noGrav: true, anim: (u, a) => (a.t < 2.1 ? ((a.fired % 3 === 0) ? ATK.hook((a.t * 6) % 1, 1) : (a.fired % 3 === 1) ? ATK.kick((a.t * 6) % 1) : ATK.jab((a.t * 6) % 1, -1)) : ATK.uppercut((a.t - 2.1) / 0.4)), tick: () => { f.vel.set(0, 0, 0); if (!t.ko && !f.remote && !t.remote) t.vel.set(0, 0, 0); }, ev });
  },
  berserker(f) {
    const g = f.game;
    if (f.isPlayer) g.ui.toast("CATACLYSM", f.S.color, 1.5);
    f.superArmor = 4; f.invuln = 0.5;
    let n = 0;
    const leap = () => {
      if (f.ko) return;
      const big = n === 5, tgt = f.nearestEnemy(40);
      let vx = 0, vz = 0; const T = big ? 1.1 : 0.6;
      if (tgt) { vx = (tgt.pos.x - f.pos.x) / T; vz = (tgt.pos.z - f.pos.z) / T; f.faceTo(tgt.pos); const s = Math.hypot(vx, vz); if (s > 60) { vx *= 60 / s; vz *= 60 / s; } }
      f.vel.set(vx, big ? 60 : 32, vz); f.grounded = false; f.pos.y += 0.2;
      f.act({ name: "cata", dur: 2.5, anim: () => (f.vel.y > 0 ? POSE.air(f.vel.y) : ATK.slamDown(0.45)), tick: (dt, a) => {
        if (f.vel.y < 0) f.vel.y -= 70 * dt;
        if (a.t > 0.1 && f.grounded) {
          const p = f.pos.clone(), R = big ? 17 : 9;
          g.fx.crater(p, big ? 20 : 9, { color: 0xff3fa4 }); g.fx.flip("explosion", p.clone().setY(p.y + 2), { size: R, tint: 0xff80c0 });
          if (big) { g.fx.kaboom(p.clone().setY(p.y + 9), 13); g.fx.flash = 0.6; g.fx.flashColor = "#ffb0e0"; g.fx.distort = 1.2; g.fx.flip("magma", p.clone().setY(p.y + 3), { size: 20, tint: 0xff80c0 }); }
          g.fx.shake = big ? 1.5 : 0.8; g.sfx3(big ? "boom" : "crater", p);
          for (const e of f.enemies()) { _a.subVectors(e.pos, p); const d = _a.length(); if (d < R) { _a.y = 0; _a.normalize(); f.applyHit(e, { dmg: big ? 14 : 7, heavy: true, unblockable: big, ignoreInvuln: true, stun: 1, kb: _a.clone().multiplyScalar(big ? 52 : 22).setY(big ? 30 : 14) }); } }
          n++; f.endAction(); if (n <= 5) setTimeout(leap, 60);
        }
      } });
    };
    leap();
  },
  shadow(f) {
    const g = f.game;
    const targets = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < 26);
    if (!targets.length) { f.ultUsed = false; if (f.isPlayer) g.ui.toast("No one close enough"); return; }
    if (f.isPlayer) g.ui.toast("THOUSAND CUTS", f.S.color, 1.5);
    g.mood = -1; f.invuln = 2.6; f.av.root.visible = false;
    if (!f.remote) targets.forEach((t) => { if (!t.remote) { t.stun = 2.6; t.action = null; t.blocking = false; } });
    const ev = [];
    for (let k = 0; k < 18; k++) ev.push([0.1 + k * 0.1, (ff) => {
      for (const t of targets) {
        if (t.ko) continue;
        const p = t.chestV(V()), a = Math.random() * 6.28;
        g.fx.burst({ pos: p, n: 2, cell: "slash", color: 0xc0a0ff, speed: [0, 1], size: [6, 5], life: [0.12, 0.2], bright: 2.2, spin: 0 });
        g.fx.bolt(p.clone().add(V().set(Math.cos(a) * 5, rand(-2, 3), Math.sin(a) * 5)), p.clone().add(V().set(-Math.cos(a) * 5, rand(-2, 3), -Math.sin(a) * 5)), { color: 0xd0b0ff, width: 0.12, segs: 3, jag: 0.2, dur: 0.12 });
        if (!t.remote && !ff.remote) t.vel.set(0, 0, 0);
        ff.applyHit(t, { dmg: 1.4, stun: 2.5, unblockable: true, ignoreInvuln: true, kb: V().set(0, 0.6, 0), sound: "zap" });
      }
    }]);
    ev.push([2.0, (ff) => {
      g.mood = 0; ff.av.root.visible = true;
      for (const t of targets) if (!t.ko) { _a.subVectors(t.pos, ff.pos).setY(0).normalize(); ff.applyHit(t, { dmg: 10, heavy: true, unblockable: true, ignoreInvuln: true, stun: 1, kb: _a.clone().multiplyScalar(30).setY(40), fx: (p) => g.fx.flip("explosion2", p, { size: 10, tint: 0xa070ff }) }); }
      g.fx.flash = 0.5; g.fx.flashColor = "#d0b0ff"; g.fx.shake = 1.1;
    }]);
    f.act({ name: "cuts", dur: 2.3, noGrav: true, anim: () => ATK.point(), tick: () => f.vel.set(0, 0, 0), ev, onEnd: () => { g.mood = 0; f.av.root.visible = f.invisible <= 0; } });
  },
  speedster(f) { timeStopUlt(f, { range: 45, T: 2.6, N: 28, title: "FROZEN SECOND", color: 0xffe070, ghost: 0xffc21a }); },

};

// stop time for everyone nearby (Speedster's Frozen Second, Tempest's Zero Second)
function timeStopUlt(f, o) {
  const g = f.game;
  const targets = f.enemies().filter((e) => e.pos.distanceTo(f.pos) < o.range + (f.remote ? 65 : 0)); // another player's copy allows for lag
  if (!targets.length) { f.ultUsed = false; if (f.isPlayer) g.ui.toast("No one close enough"); return; }
  if (f.isPlayer) g.ui.toast(o.title, f.S.color, 1.5);
  const T = o.T, N = o.N;
  g.timeStop = T;
  for (const t of targets) if (!t.remote) { t.frozen = T; if (t.action) t.action = null; t.blocking = false; }
  f.invuln = T + 0.3;
  g.sfx3("teleport", f.pos); g.fx.flash = 0.45; g.fx.flashColor = "#fff6c0";
  g.fx.ring(f.chestV(V()), { color: o.color, r1: 30, dur: 0.6 });
  const unfreeze = () => { g.timeStop = 0; for (const t of targets) if (!t.remote) t.frozen = 0; };
  const ev = [];
  for (let k = 0; k < N; k++) ev.push([0.15 + k * ((T - 0.6) / N), (ff) => {
    const live = targets.filter((t) => !t.ko); if (!live.length) return;
    const t = live[Math.min(live.length - 1, Math.floor((k / N) * live.length))], ang = rand(0, Math.PI * 2); // finish one target before moving to the next
    const from = ff.chestV(V());
    ff.pos.set(t.pos.x + Math.sin(ang) * 2.6, t.pos.y, t.pos.z + Math.cos(ang) * 2.6); ff.faceTo(t.pos);
    if (from.distanceTo(ff.pos) < 30) g.fx.bolt(from, ff.chestV(V()), { color: o.color, width: 0.08, dur: 0.35, segs: 6 }); // trails hang in the frozen air
    if (k % 2 === 0) g.fx.ghost(ff.av, o.ghost, 0.7, 0.3);
    ff.applyHit(t, { dmg: 1.1, stun: 3, unblockable: true, ignoreInvuln: true, kb: V().set(0, 0.01, 0), sound: k % 2 ? "hit" : "zap", quiet: true });
  }]);
  ev.push([T - 0.25, (ff) => {
    unfreeze();
    for (const t of targets) {
      if (t.ko) continue;
      _a.subVectors(t.pos, ff.pos).setY(0); if (_a.lengthSq() < 0.01) _a.set(0, 0, 1); _a.normalize();
      if (o.column) g.fx.bolt(t.chestV(V()).setY(t.pos.y + 40), t.chestV(V()), { color: o.color, width: 0.5, dur: 0.3 });
      ff.applyHit(t, { dmg: 12, heavy: true, unblockable: true, ignoreInvuln: true, stun: 1.2, kb: _a.clone().multiplyScalar(48).setY(34), fx: (p) => { g.fx.flip("explosion2", p, { size: 11, tint: o.color }); g.fx.ring(p, { color: o.color, r1: 10 }); } });
    }
    g.fx.flash = 0.5; g.fx.flashColor = "#fff2b0"; g.fx.shake = 1.2; g.fx.distort = 1; g.sfx3("boom", ff.pos);
  }]);
  f.act({ name: "timestop", dur: T, noGrav: true, anim: (u, a) => (a.fired % 2 ? ATK.hook((a.t * 14) % 1, 1) : ATK.kick((a.t * 14) % 1)), tick: () => f.vel.set(0, 0, 0), ev, onEnd: unfreeze });
}

const A3 = {}; // Ascension III passives, filled in by asc3.js
// per-style hooks for the newer styles (each style file fills in its own): { hit(f, t, s, dmg), tick(f, dt), taken(f, dmg, src) -> dmg, mult(f) -> x, clear(g) }
export const STYLE_HOOKS = {};
export { A3, MOVES, ULT, GRAB_FOLLOW, grabAttempt, release, kbFrom, timeStopUlt, V, rand, clamp, angDiff, UP };
