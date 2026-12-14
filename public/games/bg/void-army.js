// Neon Battlegrounds — E abilities for the Ascension III forms.
//   Void Emperor: Void Claim — a void tendril grabs someone; if they can't break free they join your army until they're KO'd.
//     A player who joins picks: an elite AI fights for you, or they keep control (and can't hurt you or your army).
//     Press Z to switch every soldier who kept control over to AI.
//   Tachyon: Rewind — snap back to where you were 3 seconds ago, with the health you had then (if it was more).
//   Undisputed: Between Rounds — ding ding: heal, super armor, and you hit harder for a while.
//   Liberty: the revolver (revolver.js).
import * as THREE from "three";
import { ATK } from "./avatar.js";
import { A3, rand, clamp } from "./combat.js";
import { Brain } from "./ai.js";
import { temp, kill } from "./asc3.js";
import { stormStep } from "./stormfire.js";
import { darkBarrier } from "./umbra.js";
import { overclock } from "./styles-a.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const VOID = 0x9a6bff, VOID2 = 0xd9c8ff, PINK = 0xff6ad5, CYAN = 0x7af0ff, GOLD = 0xffd23b;
const CLAIM_CD = 16, CLAIM_RANGE = 50, STRUGGLE = 2.6, MAX_ARMY = 4, CHOOSE_T = 10;
const ELITE = { react: 0.07, block: 0.75, aggro: 0.97, moves: 1.0, dmg: 1.1, dash: 0.6 }; // better than Hard
const E_INFO = { shadow: ["Void Claim", CLAIM_CD], speedster: ["Rewind", 14], brawler: ["Between Rounds", 22], deadeye: ["Revolver", 0], stormfire: ["Storm Step", 7], umbra: ["Dark Barrier", 10], mech: ["Overclock", 16] };
const hasE = (P) => !!(P && (P.asc3 || P.style === "stormfire" || P.style === "umbra" || P.style === "mech") && E_INFO[P.style]);
const isEmperor = (f) => !!(f && f.asc3 && f.style === "shadow");
const byKey = (g, k) => (k ? g.fighters.find((x) => x.key === k) : null);

// ---------------------------------------------------------------- who's on whose side
// (combat.js asks this in enemies() and before any hit lands)
A3.sameArmy = (a, b) => {
  if (!a.armyOf && !b.armyOf) return false;
  return (a.armyOf || a) === (b.armyOf || b);
};
export function armyOf(g, emp) { return g.fighters.filter((f) => f.armyOf === emp && !f.ko); }

// ---------------------------------------------------------------- E
A3.eAbility = (P) => {
  if (P.asc3 && P.style === "deadeye") return A3.toggleRev ? A3.toggleRev(P) : false;
  if (!hasE(P) || P.ko || P.vehicle) return false;
  const g = P.game;
  if ((P.eCd || 0) > 0) { if (P.isPlayer) g.ui.toast(`${E_INFO[P.style][0]} ready in ${Math.ceil(P.eCd)}s`, "#9fd8ff", 1); return true; }
  if (P.stun > 0 || P.grabbedBy || P.struggle) return true;
  if (P.style === "shadow") return voidClaim(P);
  if (P.style === "speedster") return rewind(P);
  if (P.style === "brawler") return betweenRounds(P);
  if (P.style === "stormfire") return stormStep(P);
  if (P.style === "umbra") return darkBarrier(P);
  if (P.style === "mech") return overclock(P);
  return false;
};

// ---- Void Claim
function claimTarget(P) {
  const g = P.game, foes = P.enemies().filter((e) => !e.boss && !e.armyOf && !e.struggle && e.pos.distanceTo(P.pos) < CLAIM_RANGE);
  if (g.lockTarget && foes.includes(g.lockTarget)) return g.lockTarget;
  const cam = g.camera, from = cam.position, d = cam.getWorldDirection(V());
  let best = null, score = 1e9;
  for (const e of foes) { const v = V().subVectors(e.chestV(V()), from), t = v.dot(d); if (t <= 0) continue; const ang = v.addScaledVector(d, -t).length() / t; if (ang < 0.3 && ang < score) { score = ang; best = e; } }
  if (best) return best;
  const fw = P.fwd(V()).setY(0).normalize(); // otherwise the closest one in front of you
  return foes.filter((e) => V().subVectors(e.pos, P.pos).setY(0).normalize().dot(fw) > 0.3 && e.pos.distanceTo(P.pos) < 25).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0] || null;
}
function voidClaim(P) {
  const g = P.game;
  if (armyOf(g, P).length >= MAX_ARMY) { if (P.isPlayer) g.ui.toast(`Your army is full (${MAX_ARMY})`, "#b48cff", 1.4); return true; }
  const t = claimTarget(P);
  if (!t) { if (P.isPlayer) g.ui.toast("No one to claim — aim at someone", "#b48cff", 1.3); return true; }
  P.eCd = CLAIM_CD; P.faceTo(t.pos);
  tendril(g, P, t);
  P.emit({ k: "vc", t: t.key });
  P.act({ name: "vclaim", dur: 0.55, anim: (u) => ATK.point(), tick: () => { P.vel.x *= 0.4; P.vel.z *= 0.4; }, ev: [[0.3, (f) => {
    if (t.ko || t.pos.distanceTo(f.pos) > CLAIM_RANGE + 10) return;
    f.applyHit(t, { dmg: 2, stun: 0.4, convert: true, unblockable: true, quiet: true, kb: V(0, 0.01, 0), color: VOID });
  }]] });
  return true;
}
// the void tendril (everyone sees it)
function tendril(g, P, t) {
  const from = P.chestV(V()).addScaledVector(P.fwd(V()), 1.5), to = t.chestV(V());
  g.sfx3("vortex", from); g.sfx3("grab", to);
  for (let k = 0; k < 3; k++) setTimeout(() => { if (!t.ko) g.fx.bolt(P.chestV(V()).addScaledVector(P.fwd(V()), 1.5), t.chestV(V()), { color: k === 1 ? PINK : VOID, width: 0.22 - k * 0.05, dur: 0.5, segs: 9, jag: 0.9 }); }, k * 90);
  g.fx.burst({ pos: to, n: 16, cell: "star", color: VOID2, color2: VOID, radius: 1.5, speed: [3, 10], size: [1.5, 0.2], life: [0.4, 0.8], bright: 2.2 });
}

// ---- the struggle (runs on the screen that owns the target)
A3.startStruggle = (t, emp) => {
  if (t.remote || t.armyOf || t.boss || t.struggle || t.ko || !isEmperor(emp) || A3.sameArmy(t, emp)) return;
  const g = t.game, diff = t.bot || {}, chance = t.dummy ? 0.25 : clamp(0.18 + (diff.block || 0.35) * 0.45, 0.2, 0.5); // bots: better bots break free more
  t.struggle = { emp, t: STRUGGLE, p: 0, breakAt: !t.isPlayer && Math.random() < chance ? rand(0.4, 2.2) : -1 };
  t.stun = Math.max(t.stun, STRUGGLE + 0.2); t.action = null; t.blocking = false;
  chains(g, t, STRUGGLE);
  t.emit({ k: "vs", a: emp.key });
  if (t.isPlayer) { mashUI(true); g.sfx.play("awaken"); }
  if (emp.isPlayer) g.ui.toast(`Claiming ${t.name}...`, "#b48cff", 1.6);
};
// purple chains spinning around someone being claimed
function chains(g, t, life) {
  const grp = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: VOID, transparent: true, opacity: 0.85, toneMapped: false });
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.2 - i * 0.3, 0.11, 6, 28), i === 1 ? new THREE.MeshBasicMaterial({ color: PINK, toneMapped: false }) : m); r.rotation.x = Math.PI / 2 + (i - 1) * 0.5; r.position.y = (i - 1) * 1.1; grp.add(r); }
  t._chains && t._chains.parent && kill(g, t._chains);
  t._chains = temp(g, grp, life, (u, tt) => { if (t.ko || (!t.struggle && !t.remote) || t._freed) { grp.visible = false; return; } grp.position.copy(t.chestV(V())); grp.rotation.y = tt * 3; grp.scale.setScalar(1 - u * 0.35); });
}
function freeFromClaim(t) {
  const g = t.game; t.struggle = null; t.stun = Math.min(t.stun, 0.1); t._freed = true;
  g.fx.burst({ pos: t.chestV(V()), n: 22, cell: "spark", color: 0xffffff, color2: VOID, speed: [8, 20], size: [1.6, 0.2], life: [0.2, 0.4], bright: 2.4 }); g.sfx3("block", t.pos);
  g.fx.ring(t.chestV(V()), { color: 0xffffff, r1: 7, dur: 0.35 });
  if (t.isPlayer) { mashUI(false); g.ui.toast("BROKE FREE!", "#ffffff", 1.4); }
  t.emit({ k: "vfree" });
}

// ---- joining the army
function joinArmy(t, emp, mode) {
  const g = t.game;
  if (!t.armyOf) { t._armyTeam = t.team; t._armyBrain = t.brain || null; if (!t.remote) { t._armyMax = t.maxHp; t.maxHp = Math.round(t.maxHp * 1.25); t.hp = t.maxHp; } } // a little more health
  t.armyOf = emp; t.team = emp.team; t.armyMode = mode; t._freed = false;
  if (!t.remote) { if (mode === "ai") t.brain = new Brain(t, ELITE); else t.brain = t.isPlayer ? null : t.brain; }
  marker(g, t);
  if (emp.isPlayer && !t._armyToldEmp) { t._armyToldEmp = true; g.ui.toast(`${t.name} joined your army!`, "#b48cff", 2); }
}
function leaveArmy(t, why) {
  const g = t.game;
  if (!t.remote && t._armyMax) { t.maxHp = t._armyMax; t.hp = Math.min(t.hp, t.maxHp); }
  t.team = t._armyTeam ?? t.team; t.brain = t.remote ? null : t._armyBrain;
  t.armyOf = null; t.armyMode = null; t._armyMax = 0; t._armyToldEmp = false;
  if (t._marker) { kill(g, t._marker); t._marker = null; }
  if (t.isPlayer && !t.remote) { armyBanner(null); chooseUI(null); if (why !== "ko") g.ui.toast("You're free from the void", "#ffffff", 1.6); }
}
function setAI(t) { // a soldier who kept control is switched over to the AI
  if (t.armyMode === "ai") return;
  t.armyMode = "ai"; t.brain = new Brain(t, ELITE);
  if (t.isPlayer) { chooseUI(null); t.game.ui.toast("The Void Emperor took control — the AI fights for them now", "#b48cff", 2.4); }
  t.emit({ k: "army", a: t.armyOf.key, m: "ai" });
}
// a little violet crown that floats over your soldiers
function marker(g, t) {
  if (t._marker) return;
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: VOID, toneMapped: false });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshBasicMaterial({ color: PINK, toneMapped: false })); grp.add(gem);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.5, 4), mat); const a = (i / 5) * Math.PI * 2; s.position.set(Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55); grp.add(s); }
  t._marker = temp(g, grp, 1e6, (u, tt) => {
    if (!t.armyOf) return; const sc = t.av.root.scale.y;
    grp.visible = t.av.root.visible && !(t.isPlayer && g.fp); grp.position.copy(t.pos).setY(t.pos.y + (t.av.dims.height + 1.1) * sc); grp.rotation.y = tt * 2; grp.scale.setScalar(sc);
    if (Math.random() < 0.05) g.fx.burst({ pos: t.chestV(V()), n: 1, cell: "smoke", alpha: true, color: 0x3a1a8a, radius: 1, speed: [0.5, 1.5], size: [1.2, 2.4], life: [0.5, 0.9], a0: 0.45 });
  });
}

// ---- Z: switch every soldier who kept control over to the AI
A3.armyCommand = (emp) => {
  if (!isEmperor(emp)) return false;
  const g = emp.game, mine = armyOf(g, emp), self = mine.filter((m) => m.armyMode !== "ai");
  if (!mine.length) { if (emp.isPlayer) g.ui.toast("You don't have an army yet — E to claim someone", "#b48cff", 1.4); return true; }
  for (const m of self) if (!m.remote) setAI(m);
  emp.emit({ k: "acmd" });
  if (emp.isPlayer) g.ui.toast(self.length ? `Took control of ${self.length} soldier${self.length > 1 ? "s" : ""} — the AI fights for you` : "Your whole army is already AI-controlled", "#b48cff", 1.8);
  return true;
};

// ---------------------------------------------------------------- Rewind (Tachyon)
function rewind(P) {
  const g = P.game, h = P._hist || [];
  const past = h.find((x) => g.time - x.t <= 3.05) || h[0];
  if (!past) return true;
  P.eCd = E_INFO.speedster[1];
  const from = P.chestV(V()), path = h.filter((x) => x.t >= past.t).map((x) => x.p);
  for (let i = path.length - 1; i > 0; i -= 2) g.fx.bolt(path[i].clone().setY(path[i].y + 3), path[Math.max(0, i - 2)].clone().setY(path[Math.max(0, i - 2)].y + 3), { color: CYAN, width: 0.12, dur: 0.6, segs: 2 });
  g.fx.ghost(P.av, CYAN, 0.6, 0.5); g.sfx3("teleport", from);
  P.pos.copy(past.p); P.vel.set(0, 0, 0); P.stun = 0; P.tumble = false; P.action = null; P.flying = past.fly;
  if (past.hp > P.hp) P.hp = past.hp;
  P.invuln = Math.max(P.invuln, 0.6);
  for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(P.chestV(V()), { color: k % 2 ? 0xfff27a : CYAN, r1: 5 + k * 3, dur: 0.4 }), k * 80);
  P.emit({ k: "rw", f: [Math.round(from.x * 10) / 10, Math.round(from.y * 10) / 10, Math.round(from.z * 10) / 10] });
  if (P.isPlayer) g.ui.toast("REWIND", "#7af0ff", 1);
  return true;
}
// ---------------------------------------------------------------- Between Rounds (Undisputed)
function betweenRounds(P) {
  const g = P.game; P.eCd = E_INFO.brawler[1];
  P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.3); P.superArmor = Math.max(P.superArmor, 3); P.cornerT = 8; P.stun = 0;
  roundFx(g, P);
  P.emit({ k: "br" });
  if (P.isPlayer) g.ui.toast("ROUND 2 — +30% health, hits harder for 8s", "#ffd23b", 1.8);
  return true;
}
function roundFx(g, P) {
  g.sfx3("block", P.pos); setTimeout(() => g.sfx3("block", P.pos), 180); // ding ding
  for (let k = 0; k < 3; k++) setTimeout(() => g.fx.ring(P.chestV(V()), { color: k % 2 ? 0xff3b4e : GOLD, r1: 6 + k * 3, dur: 0.45, normal: V(0, 1, 0) }), k * 90);
  g.fx.burst({ pos: P.chestV(V()), n: 18, cell: "star", color: 0xffffff, color2: GOLD, radius: 1.5, speed: [3, 9], size: [1.5, 0.2], life: [0.4, 0.8], bright: 2.2 });
}

// ---------------------------------------------------------------- online events
A3.armyNet = (f, d) => {
  const g = f.game;
  switch (d.k) {
    case "vc": { const t = byKey(g, d.t); if (t) tendril(g, f, t); break; } // someone cast Void Claim
    case "vs": { f._freed = false; chains(g, f, STRUGGLE); break; } // someone is struggling
    case "vfree": { f._freed = true; g.fx.burst({ pos: f.chestV(V()), n: 18, cell: "spark", color: 0xffffff, color2: VOID, speed: [8, 20], size: [1.6, 0.2], life: [0.2, 0.4], bright: 2.4 }); break; }
    case "army": { const emp = byKey(g, d.a); if (!emp) break; if (f.armyOf === emp) f.armyMode = d.m === "ai" ? "ai" : "self"; else joinArmy(f, emp, d.m === "ai" ? "ai" : "self"); break; }
    case "acmd": { for (const m of armyOf(g, f)) if (!m.remote && m.armyMode !== "ai") setAI(m); break; } // the Emperor pressed Z
    case "rw": { if (Array.isArray(d.f)) { const p = V(+d.f[0] || 0, +d.f[1] || 0, +d.f[2] || 0); g.fx.bolt(p, f.chestV(V()), { color: CYAN, width: 0.12, dur: 0.6, segs: 4 }); g.fx.ring(f.chestV(V()), { color: CYAN, r1: 6, dur: 0.4 }); } break; }
    case "br": roundFx(g, f); break;
  }
};

// ---------------------------------------------------------------- every frame
A3.armyTick = (g, dt) => {
  for (const f of g.fighters) {
    if (f.eCd > 0) f.eCd -= dt;
    if (f.cornerT > 0) f.cornerT -= dt;
    // Tachyon remembers the last few seconds
    if (f.asc3 && f.style === "speedster" && !f.remote) { const h = f._hist || (f._hist = []); if (!h.length || g.time - h[h.length - 1].t > 0.1) { h.push({ t: g.time, p: f.pos.clone(), hp: f.hp, fly: f.flying }); while (h.length && g.time - h[0].t > 3.2) h.shift(); } }
    // struggling against Void Claim (on the target's own screen)
    if (f.struggle && !f.remote) {
      const s = f.struggle; s.t -= dt; f.stun = Math.max(f.stun, 0.15);
      if (f.isPlayer) { s.p = Math.max(0, s.p + mashes * 0.085 - dt * 0.12); mashes = 0; mashUI(true, s.p, s.t / STRUGGLE); }
      if (f.ko || s.emp.ko || !g.fighters.includes(s.emp) || s.p >= 1 || (s.breakAt > 0 && STRUGGLE - s.t >= s.breakAt)) freeFromClaim(f);
      else if (s.t <= 0) {
        f.struggle = null; f._freed = false; if (f.isPlayer) mashUI(false);
        if (f.isPlayer) { joinArmy(f, s.emp, "choose"); f.stun = CHOOSE_T; f.chooseT = CHOOSE_T; chooseUI(f); }
        else { joinArmy(f, s.emp, "ai"); f.emit({ k: "army", a: s.emp.key, m: "ai" }); }
        g.fx.burst({ pos: f.chestV(V()), n: 24, cell: "star", color: VOID2, color2: PINK, radius: 1.5, speed: [4, 12], size: [1.6, 0.2], life: [0.5, 0.9], bright: 2.4 }); g.sfx3("vortex", f.pos);
      }
    }
    // a soldier picking how they'll serve
    if (f.armyMode === "choose" && !f.remote) { f.chooseT -= dt; f.stun = Math.max(f.stun, 0.15); if (f.chooseT <= 0) pickMode(f, "self"); }
    // the army lasts until you're KO'd (or the Emperor is gone)
    if (f.armyOf && (f.ko || !g.fighters.includes(f.armyOf))) leaveArmy(f, f.ko ? "ko" : "gone");
  }
  const P = g.player;
  if (P) {
    armyBanner(P.armyOf && P.armyMode !== "choose" ? P : null);
    eChip(g, P);
  }
};
function pickMode(f, mode) {
  if (f.armyMode !== "choose") return;
  f.armyMode = mode; f.stun = 0.1; f.chooseT = 0;
  if (mode === "ai") f.brain = new Brain(f, ELITE);
  chooseUI(null);
  f.emit({ k: "army", a: f.armyOf.key, m: mode });
  if (f.isPlayer) f.game.ui.toast(mode === "ai" ? "The AI fights for the Void Emperor — you're back when you're KO'd" : "You fight for the Void Emperor — you can't hurt them or their army", "#b48cff", 2.6);
}

// ---------------------------------------------------------------- the UI
let mashes = 0;
addEventListener("keydown", (e) => { if (!e.repeat && (e.code === "Space" || e.code === "KeyF")) mashes++; if (chooseEl && !chooseEl.hidden && (e.code === "Digit1" || e.code === "Digit2")) chooseEl._pick(e.code === "Digit1" ? "ai" : "self"); });
addEventListener("pointerdown", () => { mashes++; });
let mashEl = null, chooseEl = null, bannerEl = null, chipEl = null;
const box = (css) => { const d = document.createElement("div"); d.style.cssText = css; d.hidden = true; document.body.appendChild(d); return d; };
function mashUI(on, p = 0, timeLeft = 1) {
  if (!mashEl) { mashEl = box("position:fixed;left:50%;top:24vh;transform:translateX(-50%);width:min(520px,84vw);text-align:center;pointer-events:none;z-index:42;font:900 22px system-ui;color:#fff;text-shadow:0 0 14px #9a6bff,0 2px 0 #000"); mashEl.innerHTML = `<div>THE VOID IS CLAIMING YOU!</div><div style="font:700 13px system-ui;letter-spacing:.2em;margin:4px 0 8px;color:#e6dcff">MASH SPACE / CLICK TO BREAK FREE</div><div style="height:16px;border-radius:9px;background:rgba(0,0,0,.6);overflow:hidden;border:1px solid rgba(255,255,255,.4)"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#fff,#d9c8ff);transition:width .06s"></i></div><div style="height:4px;margin-top:6px;border-radius:3px;background:rgba(0,0,0,.5);overflow:hidden"><b style="display:block;height:100%;width:100%;background:#9a6bff"></b></div>`; }
  mashEl.hidden = !on; if (!on) return;
  mashEl.querySelector("i").style.width = (clamp(p, 0, 1) * 100).toFixed(0) + "%"; mashEl.querySelector("b").style.width = (clamp(timeLeft, 0, 1) * 100).toFixed(0) + "%";
}
function chooseUI(f) {
  if (!chooseEl) {
    chooseEl = box("position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(480px,90vw);padding:22px;border-radius:18px;background:rgba(14,8,32,.94);border:1px solid #9a6bff;box-shadow:0 0 40px rgba(154,107,255,.5);z-index:60;color:#fff;font:15px system-ui;text-align:center");
    chooseEl.innerHTML = `<div style="font:900 22px system-ui;letter-spacing:.04em;color:#d9c8ff;text-shadow:0 0 14px #9a6bff">YOU'VE JOINED THE VOID EMPEROR'S ARMY</div><p class="who" style="margin:8px 0 14px;color:#cfc6ea">Until you're KO'd you fight for them, with 25% more health.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button data-m="ai" style="flex:1;min-width:180px;padding:12px;border-radius:12px;border:1px solid #9a6bff;background:#2a1a5e;color:#fff;font:800 14px system-ui;cursor:pointer">1 · Let the AI fight for them<br><small style="font-weight:500;opacity:.75">sit back and watch</small></button>
      <button data-m="self" style="flex:1;min-width:180px;padding:12px;border-radius:12px;border:1px solid #9a6bff;background:#1a1236;color:#fff;font:800 14px system-ui;cursor:pointer">2 · Keep control<br><small style="font-weight:500;opacity:.75">you can't hurt the Emperor or their army</small></button></div>
      <p class="tm" style="margin:12px 0 0;font-size:12px;color:#a99ccc"></p>`;
    chooseEl._pick = (m) => { if (chooseEl._f) pickMode(chooseEl._f, m); };
    chooseEl.querySelectorAll("button").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); chooseEl._pick(b.dataset.m); }));
  }
  chooseEl._f = f; chooseEl.hidden = !f;
  if (f) { try { document.exitPointerLock(); } catch (e) { /* ignore */ } chooseEl.querySelector(".who").textContent = `${f.armyOf.name} claimed you. Until you're KO'd you fight for them, with 25% more health.`; tickChoose(); }
}
function tickChoose() { if (!chooseEl || chooseEl.hidden || !chooseEl._f) return; const f = chooseEl._f; chooseEl.querySelector(".tm").textContent = `Picking "Keep control" in ${Math.max(0, Math.ceil(f.chooseT))}s`; requestAnimationFrame(tickChoose); }
function armyBanner(P) {
  if (!bannerEl) bannerEl = box("position:fixed;left:50%;top:64px;transform:translateX(-50%);padding:7px 14px;border-radius:10px;background:rgba(20,10,44,.82);border:1px solid #9a6bff;font:800 12px system-ui;letter-spacing:.08em;color:#e6dcff;pointer-events:none;z-index:30;text-align:center");
  bannerEl.hidden = !P; if (!P) return;
  const t = P.armyMode === "ai" ? `THE AI IS FIGHTING FOR ${P.armyOf.name.toUpperCase()} · YOU'RE BACK WHEN YOU'RE KO'D` : `YOU FIGHT FOR ${P.armyOf.name.toUpperCase()} · YOU CAN'T HURT THEM OR THEIR ARMY`;
  if (bannerEl.textContent !== t) bannerEl.textContent = t;
}
function eChip(g, P) {
  const info = hasE(P) && E_INFO[P.style];
  if (!chipEl) { chipEl = box("position:fixed;right:18px;bottom:168px;padding:7px 11px;border-radius:10px;background:rgba(10,12,24,.78);border:1px solid rgba(255,255,255,.22);font:800 12px system-ui;color:#fff;pointer-events:none;z-index:25;text-align:right;line-height:1.5"); chipEl.id = "echip"; }
  const show = !!info && g.state === "play" && !(g.extras && g.extras.cut);
  chipEl.hidden = !show; const tb = document.querySelector('#touch [data-t="gun"]'); if (tb) { tb.hidden = !info; if (info) tb.textContent = { deadeye: "Gun", shadow: "Claim", speedster: "Rewind", brawler: "Corner", stormfire: "Step", umbra: "Barrier", mech: "Boost" }[P.style] || "E"; }
  const zb = document.querySelector('#touch [data-t="army"]');
  if (!show) { if (zb) zb.hidden = true; return; }
  const cd = P.eCd > 0 ? ` <span style="color:#9aa0b8">${Math.ceil(P.eCd)}s</span>` : ` <span style="color:#7bff9a">ready</span>`;
  let h = info[1] ? `<kbd style="padding:1px 6px;border-radius:5px;background:#fff;color:#000">E</kbd> ${info[0]}${cd}` : `<kbd style="padding:1px 6px;border-radius:5px;background:#fff;color:#000">E</kbd> ${info[0]}`;
  if (P.style === "shadow") { const a = armyOf(g, P), self = a.filter((m) => m.armyMode !== "ai").length; h += `<br><span style="color:#d9c8ff">Army ${a.length}/${MAX_ARMY}</span>${self ? ` · <kbd style="padding:1px 6px;border-radius:5px;background:#d9c8ff;color:#000">Z</kbd> take control of ${self}` : ""}`; if (zb) zb.hidden = !a.length; }
  else if (zb) zb.hidden = true;
  if (chipEl.innerHTML !== h) chipEl.innerHTML = h;
}
