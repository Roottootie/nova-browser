// Neon Battlegrounds — bot brains.
import * as THREE from "three";
import { TIER_RANGE } from "./tiers.js";
import { NEW_STYLE_RANGE } from "./newstyles.js";
import { STYLE2_RANGE } from "./styles2.js";
import { ASC3_RANGE } from "./asc3.js";
import { SF_RANGE } from "./stormfire.js";
import { UM_RANGE } from "./umbra.js";
import { STYLE_A_RANGE } from "./styles-a.js";
import { STYLE_B_RANGE } from "./styles-b.js";
import { STYLE_C_RANGE } from "./styles-c.js";
import { STYLE_D_RANGE } from "./styles-d.js";

const RANGE = {
  meteor: [6, 38], sky: [0, 4], clap: [3, 20], toss: [0, 4],
  rush: [0, 4], upper: [0, 4], charge: [5, 16], counter: [0, 5],
  slam: [6, 26], spin: [0, 5], frenzy: [0, 4], roar: [0, 11],
  step: [5, 30], phantom: [6, 24], snare: [6, 24], veil: [8, 40],
  blur: [0, 10], slip: [6, 38], cyclone: [0, 9], drag: [0, 4],
  lariat: [6, 45], orbital: [0, 4], gravity: [0, 18], fists: [0, 10],
  jet: [0, 4], hurricane: [0, 8], cross: [3, 20], parry: [0, 5],
  pounce: [5, 30], split: [5, 30], whirl: [0, 8], rend: [0, 4],
  chain: [3, 34], legion: [6, 38], abyss: [4, 18], mark: [4, 38],
  lance: [6, 60], swarm: [3, 26], storm: [0, 11], lightpunch: [8, 55],
  gwell: [5, 26], starfall: [8, 45], orbit: [0, 16], warp: [10, 34],
};
const ATTACKS = new Set(["m1", "meteor", "rush", "charge", "upper", "phantom", "step", "slam", "spin", "skyfall", "finalround", "clap", "grabTry", "blur", "slip", "cyclone", "drag", "timestop", "lariat", "gravity", "fists", "jet", "hurricane", "cross", "pounce", "split", "whirl", "chain", "lance", "lightpunch", "worldbreaker", "titlefight", "extinction", "storm", "supernova", "sf_flare", "sf_lance", "sf_clap", "um_grasp", "um_spear", "um_pulse", "us_hands", "us_spears"]);

// bot personalities: each bot fights a little differently
export const PERS = {
  aggro: { name: "Aggressive", icon: "🔥", mod: { aggro: 1.5, block: 0.5, dash: 1.3, moves: 1.1 } },
  turtle: { name: "Defensive", icon: "🛡️", mod: { block: 1.7, aggro: 0.6, react: 0.75 } },
  sniper: { name: "Sniper", icon: "🎯", mod: { moves: 1.35 }, keep: [12, 26] },
  trick: { name: "Trickster", icon: "🌀", mod: { dash: 2.2 } },
  showoff: { name: "Show-off", icon: "😎", mod: { moves: 1.15 } },
};
const PERS_IDS = Object.keys(PERS);
export class Brain {
  constructor(f, diff) {
    const pid = f.boss || f.dummy ? null : f.pers && PERS[f.pers] ? f.pers : PERS_IDS[(Math.random() * PERS_IDS.length) | 0];
    if (pid) { const m = PERS[pid].mod, d = Object.assign({}, diff); for (const k in m) if (typeof d[k] === "number") d[k] = Math.min(k === "block" ? 0.95 : 4, d[k] * m[k]); diff = d; f.pers = pid; }
    this.pers = pid;
    this.f = f; this.d = diff; this.t = 0; this.next = 0; this.target = null;
    this.strafe = Math.random() < 0.5 ? 1 : -1; this.blockT = 0; this.stuckT = 0; this.lastPos = f.pos.clone(); this.wantM1 = 0; this.retreatT = 0;
  }

  pickTarget() {
    const f = this.f; let best = null, bd = 1e9;
    for (const e of f.enemies()) {
      let d = e.pos.distanceTo(f.pos);
      if (e.invisible > 0 && d > 6) continue;
      if (e.isPlayer) d *= 0.8;
      if (e === this.target) d *= 0.7;
      if (d < bd) { bd = d; best = e; }
    }
    this.target = best;
  }

  update(dt) {
    const f = this.f, I = f.in, D = this.d;
    I.jumpP = false; I.m1P = false; I.dashP = false; I.skillP = 0; I.awakenP = false; I.down = false; I.jump = false;
    if (f.ko) { I.mx = I.mz = 0; I.block = false; return; }
    this.t += dt; this.next -= dt; this.blockT -= dt; this.retreatT -= dt;
    if (this.next <= 0 || !this.target || this.target.ko) { this.pickTarget(); this.next = 0.6 + Math.random() * 0.6; if (Math.random() < 0.15) this.strafe *= -1; }
    const t = this.target;
    const og = f.game.mode && f.game.mode.goalFor ? f.game.mode.goalFor(f) : null; // mode objective (hill, flag...)
    if (!t) { // nobody to fight: an Void Emperor's soldier walks back to them
      I.mx = I.mz = 0; I.block = false;
      if (og) { const gx = og.p.x - f.pos.x, gz = og.p.z - f.pos.z, gd = Math.hypot(gx, gz); if (gd > (og.r || 3)) { I.mx = gx / gd; I.mz = gz / gd; I.faceYaw = Math.atan2(gx, gz); } return; }
      const e = f.armyOf; if (e && !e.ko) { const ex = e.pos.x - f.pos.x, ez = e.pos.z - f.pos.z, ed = Math.hypot(ex, ez); if (ed > 10) { I.mx = ex / ed; I.mz = ez / ed; I.faceYaw = Math.atan2(ex, ez); } }
      return;
    }
    const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, dy = t.pos.y - f.pos.y, d = Math.hypot(dx, dz), d3 = Math.hypot(dx, dy, dz);
    const nx = dx / (d || 1), nz = dz / (d || 1);
    I.faceYaw = Math.atan2(dx, dz); I.lock = t;
    I.aim.set(dx, dy + 1, dz).normalize();

    // react to incoming attacks with a block / dodge
    const ta = t.action, threatened = ta && ATTACKS.has(ta.name) && d3 < (ta.name === "meteor" || ta.name === "charge" || ta.name === "phantom" || ta.name === "slip" || ta.name === "lariat" || ta.name === "lightpunch" || ta.name === "sf_lance" || ta.name === "um_spear" || ta.name === "us_spears" || ta.name === "um_grasp" || ta.name === "us_hands" ? 25 : ta.name === "cyclone" ? 12 : 6);
    if (threatened && this.blockT <= 0 && ta.t > D.react * 0.4) {
      this.blockT = 0.3 + Math.random() * 0.3;
      const r = Math.random();
      if (r < D.block) this.blocking = 0.25 + Math.random() * 0.35;
      else if (r < D.block + D.dash && f.dashCd <= 0) { I.dashP = true; const s = this.strafe; I.mx = -nz * s; I.mz = nx * s; return; }
      else if (f.style === "brawler" && f.cds[3] <= 0 && Math.random() < D.moves) { I.skillP = 4; return; }
    }
    this.blocking = (this.blocking || 0) - dt;
    I.block = this.blocking > 0 && t.stun <= 0;

    // awakening + ultimate
    if (f.awaken >= 100 && !f.awakened && Math.random() < dt * 0.8) I.awakenP = true;
    if (f.awakened && !f.ultUsed && d3 < 14 && Math.random() < dt * 0.6 * D.moves * (this.pers === "showoff" ? 3 : 1)) I.awakenP = true;

    // special moves
    if (!I.awakenP && f.canAct() && Math.random() < dt * 1.6 * D.moves) {
      const opts = [];
      f.moveSet().forEach((m, i) => { const r = RANGE[m.id] || NEW_STYLE_RANGE[m.id] || STYLE2_RANGE[m.id] || ASC3_RANGE[m.id] || SF_RANGE[m.id] || UM_RANGE[m.id] || STYLE_A_RANGE[m.id] || STYLE_B_RANGE[m.id] || STYLE_C_RANGE[m.id] || STYLE_D_RANGE[m.id] || TIER_RANGE[m.id] || [0, 10]; if (f.cds[i] <= 0 && d3 >= r[0] && d3 <= r[1]) opts.push(i); });
      if (this.pers === "sniper" && opts.length > 1) { const far = opts.filter((i) => { const id = f.moveSet()[i].id, r = RANGE[id] || NEW_STYLE_RANGE[id] || STYLE2_RANGE[id] || STYLE_A_RANGE[id] || STYLE_B_RANGE[id] || STYLE_C_RANGE[id] || STYLE_D_RANGE[id] || TIER_RANGE[id] || [0, 10]; return r[0] >= 5; }); if (far.length) opts.splice(0, opts.length, ...far); } // snipers like long-range moves
      if (opts.length) I.skillP = opts[(Math.random() * opts.length) | 0] + 1;
    }

    // movement
    const low = f.hp < 30 && Math.random() < 0.002 * (1 - D.aggro) * 60;
    if (low) this.retreatT = 1.2;
    let mx = 0, mz = 0;
    const keep = this.pers === "sniper" && f.hp > 25 ? PERS.sniper.keep : null;
    if (this.retreatT > 0) { mx = -nx; mz = -nz; }
    else if (keep && d < keep[0]) { mx = -nx * 0.9 - nz * this.strafe * 0.5; mz = -nz * 0.9 + nx * this.strafe * 0.5; } // snipers back off to their range
    else if (keep && d < keep[1]) { mx = -nz * this.strafe * 0.7; mz = nx * this.strafe * 0.7; }
    else if (d > 3.3) { const k = Math.min(1, (d - 2.6) / 4); mx = nx * k; mz = nz * k; mx += -nz * this.strafe * 0.25; mz += nx * this.strafe * 0.25; }
    else { mx = -nz * this.strafe * 0.35; mz = nx * this.strafe * 0.35; if (Math.random() < dt * 4 * D.aggro) this.wantM1 = 0.6; }
    if (t.tumble && d < 30) { mx = nx; mz = nz; }
    if (og) { const gx = og.p.x - f.pos.x, gz = og.p.z - f.pos.z, gd = Math.hypot(gx, gz); if (gd > (og.r || 3) && (og.urgent || d > 8)) { mx = gx / gd; mz = gz / gd; if (gd > 14 && f.dashCd <= 0 && Math.random() < dt * 0.8) I.dashP = true; } }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    I.mx = mx; I.mz = mz;

    this.wantM1 -= dt;
    if (this.wantM1 > 0 && d3 < 4.2 && !I.block && t.grabbedBy == null) I.m1P = true;
    // gap close
    if (d > 9 && d < 22 && f.dashCd <= 0 && Math.random() < dt * D.dash * 2 && !keep) I.dashP = true;
    if (this.pers === "trick" && f.dashCd <= 0 && d < 14 && Math.random() < dt * 1.2) { I.dashP = true; this.strafe *= -1; I.mx = -nz * this.strafe; I.mz = nx * this.strafe; } // tricksters zip around you

    // flying (Powerhouse) and vertical chasing
    if (f.style === "powerhouse") {
      if (!f.flying && (d > 45 || dy > 6) && Math.random() < dt * 2) { I.jumpP = true; this.flyTap = 0.12; }
      if (this.flyTap > 0) { this.flyTap -= dt; if (this.flyTap <= 0) I.jumpP = true; }
      if (f.flying) { I.jump = dy > 2; I.down = dy < -2; if (d < 12 && t.grounded && dy < 1) I.down = true; }
    } else if (dy > 4 && d < 8 && f.grounded && Math.random() < dt * 3) I.jumpP = true;

    // unstick on terrain
    if (Math.hypot(I.mx, I.mz) > 0.5 && f.canAct()) {
      if (f.pos.distanceTo(this.lastPos) < 2 * dt * 3) { this.stuckT += dt; if (this.stuckT > 0.5) { I.jumpP = f.grounded; this.stuckT = 0; this.strafe *= -1; } }
      else this.stuckT = 0;
    }
    this.lastPos.copy(f.pos);
    I.jump = I.jump || (I.jumpP && false);
  }
}
