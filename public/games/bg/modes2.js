// Neon Battlegrounds — More Modes: King of the Hill, Capture the Flag, Last Fighter Standing,
// Boss Rush, Gauntlet, Mirror Match and Chaos Mode (all vs bots).
import * as THREE from "three";
import { DIFFICULTY, randomAvatar, BOT_NAMES, DEFAULT_AVATAR } from "./config.js";
import { ARENA } from "./world.js";
import { temp } from "./asc3.js";
import { MOON } from "./space.js";
import { JADE } from "./jade.js";
import { ORRIN, STATION } from "./cosmos.js";
import { RANKS, rankOf } from "./online.js";
import { Serpent } from "./serpent.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const esc = (s) => String(s).replace(/[<>&]/g, "");
const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const TEAM_HEX = { blue: 0x3b8bff, red: 0xff3b4e };
const shuffle = (a) => [...a].sort(() => Math.random() - 0.5);

export const MORE_MODES = [
  { id: "koth", icon: "👑", name: "King of the Hill", col: "#ffd23b", desc: "Stand in the glowing zone alone to score. First to 60 seconds wins. The hill moves!" },
  { id: "ctf", icon: "🚩", name: "Capture the Flag", col: "#3b8bff", desc: "3v3. Grab the red flag and bring it back to your base. First to 3 captures." },
  { id: "lfs", icon: "❤️", name: "Last Fighter Standing", col: "#ff5a6e", desc: "Everyone gets 3 lives. Lose them all and you're out. Be the last one left." },
  { id: "bossrush", icon: "👹", name: "Boss Rush", col: "#ff3b4e", desc: "Four bosses, one after another, just you. You get 3 lives for the whole run." },
  { id: "gauntlet", icon: "🥊", name: "Gauntlet", col: "#ff9f3b", desc: "Six 1v1 fights in a row, each one tougher. One life. Health carries over." },
  { id: "mirror", icon: "🪞", name: "Mirror Match", col: "#b44bff", desc: "1v1 against your shadow: same style, same moves. First to 5 KOs." },
  { id: "planetking", icon: "🪐", name: "Planet King", col: "#c8a0ff", desc: "King of the Hill in space. The hill jumps between the Moon, Jade Coil, Orrin, Nova Station and The Shards, and everyone warps with it." },
  { id: "ladder", icon: "🏅", name: "Ranked Ladder", col: "#ff3bd6", desc: "Climb from Bronze to Neon Master against bots that get tougher as you rank up. New season every month, with rewards." },
  { id: "siege", icon: "🐍", name: "Serpent Siege", col: "#ff6a1f", desc: "Co-op boss fight: you and two allies vs Cindercoil, a giant ember serpent that burrows through the arena. Hit it when its head drops!" },
  { id: "chaos", icon: "🌀", name: "Chaos Mode", col: "#4ff0c8", desc: "Free-for-all where wild events hit every few seconds: low gravity, meteors, speed rush and more." },
];
const BOSS_NAMES = ["Gravemaw", "The Ironclad", "Star Eater", "Neon Behemoth"];

export class Modes2 {
  constructor(g) { this.g = g; this.objs = []; this.serpent = new Serpent(g); }
  has(kind) { return MORE_MODES.some((m) => m.id === kind); }
  add(o) { this.g.scene.add(o); this.objs.push(o); return o; }
  clear() { for (const o of this.objs) { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } this.objs = []; }

  renderMenu(el) {
    if (!el) return;
    el.innerHTML = MORE_MODES.map((m) => `<button class="btn mcard" data-mode="${m.id}" style="--mc:${m.col}"><b>${m.icon} ${m.name}</b><small>${m.desc}${m.id === "ladder" ? this.ladderLine() : ""}</small>${this.g.save.stats && this.g.save.stats["best_" + m.id] ? `<em>Best: ${this.g.save.stats["best_" + m.id]}</em>` : ""}</button>`).join("");
    el.onclick = (e) => { const b = e.target.closest("[data-mode]"); if (!b) return; this.g.sfx.play("ui"); this.g.startMatch(b.dataset.mode); };
  }

  // the mode object for startMatch
  mode(kind) {
    const G = this.g, s = G.save, info = MORE_MODES.find((m) => m.id === kind);
    const base = { name: info.name, more: kind, respawn: true };
    if (kind === "siege") return this.serpent.mode();
    if (kind === "mirror") return Object.assign(base, { goal: 5, endTitle: (w) => (w.isPlayer ? "You beat your shadow!" : "Your shadow wins…") });
    if (kind === "chaos") return Object.assign(base, { goal: s.goal || 10, tick: (dt) => this.chaosTick(dt) });
    if (kind === "koth") return Object.assign(base, { name: "King of the Hill · first to 60s", target: 60, tick: (dt) => this.kothTick(dt), goalFor: (f) => this.kothGoal(f), scoreOf: (f) => Math.floor(f.hillT || 0) + "s", scoreKey: (f) => f.hillT || 0, endTitle: (w) => (w.isPlayer ? "You're the King of the Hill!" : `${esc(w.name)} rules the hill`) });
    if (kind === "planetking") return Object.assign(base, { name: "Planet King · first to 60s", planet: true, target: 60, tick: (dt) => this.kothTick(dt), goalFor: (f) => this.kothGoal(f), spawnFor: (f) => this.pkSpawn(f), scoreOf: (f) => Math.floor(f.hillT || 0) + "s", scoreKey: (f) => f.hillT || 0, endTitle: (w) => (w.isPlayer ? "You're the Planet King! 🪐" : `${esc(w.name)} rules the planets`) });
    if (kind === "ladder") { const L = this.ladder(), r = rankOf(L.rp); return Object.assign(base, { name: `Ranked Ladder · ${RANKS[r].icon} ${RANKS[r].name} · first to 7`, ladder: true, goal: 7 }); }
    if (kind === "ctf") return Object.assign(base, { name: "Capture the Flag · first to 3", teams: true, teamSize: 3, caps: { blue: 0, red: 0 }, tick: (dt) => this.ctfTick(dt), goalFor: (f) => this.ctfGoal(f), spawnFor: (f) => this.ctfSpawn(f), onKO: (f) => this.ctfKO(f), head: () => this.ctfHead(), scoreOf: (f) => `${f.caps || 0}⚑ ${f.kills}/${f.deaths}`, endTitle: (w) => (w.team === "blue" ? "Your team wins! 🚩" : "Red team wins") });
    if (kind === "lfs") return Object.assign(base, { name: "Last Fighter Standing", onKO: (f, k) => this.lfsKO(f, k), scoreOf: (f) => (f.lives > 0 ? "❤".repeat(f.lives) : "OUT"), scoreKey: (f) => (f.lives || 0) * 100 + f.kills, endTitle: (w) => (w.isPlayer ? "Last one standing. You win!" : `${esc(w.name)} is the last fighter standing`), tick: (dt) => this.lfsTick(dt) });
    if (kind === "bossrush") return Object.assign(base, { name: "Boss Rush", stage: 0, lives: 3, timeLeft: 1e9, K: { easy: 0.7, normal: 1, hard: 1.4 }[s.diff] || 1, tick: (dt) => this.rushTick(dt), onKO: (f) => this.rushKO(f), endTitle: () => (this.g.mode.won ? "Boss Rush cleared! 👑" : `Boss Rush: beaten by ${esc(this.g.mode.boss ? this.g.mode.boss.name : "the boss")} (boss ${this.g.mode.stage}/4)`) });
    if (kind === "gauntlet") return Object.assign(base, { name: "Gauntlet", fight: 0, tick: (dt) => this.gauntTick(dt), onKO: (f) => this.gauntKO(f), endTitle: () => (this.g.mode.won ? "Gauntlet complete! 🥊" : `Gauntlet: knocked out in fight ${this.g.mode.fight}/6`) });
    return base;
  }

  setup(kind) {
    const G = this.g, s = G.save, P = G.player;
    if (kind === "mirror") return this.setupMirror();
    if (kind === "siege") return this.serpent.setup();
    if (kind === "ctf") return this.setupCtf();
    if (kind === "bossrush") { P.team = "heroes"; this.nextBoss(); return; }
    if (kind === "gauntlet") { P.team = "heroes"; P.noRespawn = true; G.mode.breakT = 1.5; return; }
    if (kind === "ladder") { const r = rankOf(this.ladder().rp); G.botSet(3, r <= 1 ? "easy" : r <= 3 ? "normal" : "hard", false); setTimeout(() => G.state === "play" && G.ui.toast(`Ranked Ladder · ${RANKS[r].icon} ${RANKS[r].name} · first to 7 KOs`, RANKS[r].col, 2.6), 1300); return; }
    G.botSet(Math.max(kind === "lfs" ? 3 : 2, Math.min(7, s.bots || 3)), s.diff, false);
    if (kind === "planetking") { G.space.cosmos.build(); this.moveHill(true); setTimeout(() => G.state === "play" && G.ui.toast("Planet King: hold the hill alone to score. It jumps planets every 25s!", "#c8a0ff", 3), 1300); }
    if (kind === "koth") { this.moveHill(true); setTimeout(() => G.state === "play" && G.ui.toast("Stand in the glowing zone alone to score!", "#ffd23b", 2.6), 1300); }
    if (kind === "lfs") { G.fighters.forEach((f) => (f.lives = 3)); setTimeout(() => G.state === "play" && G.ui.toast("3 lives each. Last one standing wins!", "#ff5a6e", 2.6), 1300); }
    if (kind === "chaos") { G.mode.eventT = 5; G.mode.ev = null; setTimeout(() => G.state === "play" && G.ui.toast("CHAOS MODE: expect anything", "#4ff0c8", 2.4), 1300); }
  }
  bestStat(key, v, higher = true) { const st = this.g.save.stats || (this.g.save.stats = {}), k = "best_" + key; if (st[k] == null || (higher ? v > st[k] : v < st[k])) { st[k] = v; this.g.persist(); } }

  // ================================================================ KING OF THE HILL
  moveHill(first) {
    const G = this.g, M = G.mode, a = Math.random() * Math.PI * 2, r = first ? 0 : 18 + Math.random() * 26;
    let c;
    if (M.planet) {
      const spots = this.pkSpots(), list = spots.filter((x) => x.name !== M.spot); const pick = first ? spots[0] : list[(Math.random() * list.length) | 0];
      M.spot = pick.name; c = pick.p.clone();
      const gy = G.player.groundAt(c.x, c.z, c.y + 60); if (gy > -1e8) c.y = gy;
      for (const f of G.fighters) if (!f.remote) this.pkWarp(f, c);
      if (!first) { G.ui.toast("The hill jumped to " + pick.name + "!", "#c8a0ff", 2.2); G.fx.flash = 0.5; G.fx.flashColor = "#c8a0ff"; G.sfx.play("teleport"); }
    } else c = G.world.flatSpot(ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r, 10);
    if (!M.hill) {
      const grp = new THREE.Group(), R = 9;
      const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.7, R, 48), glow(0xffffff, 0.9)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15;
      const fill = new THREE.Mesh(new THREE.CircleGeometry(R - 0.7, 48), glow(0xffffff, 0.12)); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.1;
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 3, 48, 1, true), glow(0xffffff, 0.12)); wall.position.y = 1.5;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 120, 10, 1, true), glow(0xffffff, 0.25)); beam.position.y = 60;
      grp.add(ring, fill, wall, beam); this.add(grp); M.hill = { grp, R, mats: [ring.material, fill.material, wall.material, beam.material] };
    }
    M.hill.c = c; M.hill.grp.position.copy(c); M.moveT = 25;
    if (!first && !M.planet) { G.ui.toast("The hill moved!", "#ffd23b", 1.6); G.fx.beam(c, 0xffd23b, { r: 4, height: 200, dur: 1 }); G.sfx.play("ding"); }
  }
  kothGoal(f) { const h = this.g.mode.hill; if (!h) return null; const d = Math.hypot(f.pos.x - h.c.x, f.pos.z - h.c.z); return { p: h.c, r: h.R * 0.55, urgent: d > h.R * 0.8 }; }
  kothTick(dt) {
    const G = this.g, M = G.mode, h = M.hill; if (!h || G.state !== "play") return;
    M.moveT -= dt; if (M.moveT <= 0) this.moveHill(false);
    if (M.planet) for (const f of G.fighters) if (!f.remote && !f.ko && f.pos.distanceTo(h.c) > 650) { this.pkWarp(f, h.c); if (f.isPlayer) G.ui.toast("Lost in space! Warped back to the hill", "#c8a0ff", 1.6); }
    const inside = G.fighters.filter((f) => !f.ko && Math.hypot(f.pos.x - h.c.x, f.pos.z - h.c.z) < h.R && Math.abs(f.pos.y - h.c.y) < 7);
    let col = 0xffffff;
    if (inside.length === 1) {
      const f = inside[0]; f.hillT = (f.hillT || 0) + dt; col = new THREE.Color(f.S.color).getHex();
      if (f.isPlayer && Math.floor(f.hillT) !== Math.floor(f.hillT - dt) && f.hillT % 10 < 1) G.sfx.play("ping");
      if (f.hillT >= M.target) { M.tick = null; G.endMatch(f); return; }
    } else if (inside.length > 1) col = Math.sin(G.time * 12) > 0 ? 0xff3b4e : 0x661020;
    h.mats.forEach((m) => m.color.setHex(col));
    M.name = `${M.planet ? "Planet King · " + M.spot : "King of the Hill"} · ${inside.length > 1 ? "CONTESTED" : inside.length ? (inside[0].isPlayer ? "You hold it" : esc(inside[0].name) + " holds it") : "nobody holds it"} · moves in ${Math.ceil(M.moveT)}`;
  }

  // ================================================================ PLANET KING
  pkSpots() {
    const C = this.g.space.cosmos, r = C.bigRock;
    return [
      { name: "the Moon", p: V(MOON.c.x, MOON.c.y + MOON.r, MOON.c.z) },
      { name: "Jade Coil", p: V(JADE.c.x, JADE.c.y + JADE.r, JADE.c.z) },
      { name: "Orrin's ring", p: V(ORRIN.c.x + 6200, ORRIN.c.y, ORRIN.c.z) },
      { name: "Nova Station", p: V(STATION.c.x + 480, STATION.c.y, STATION.c.z) },
      { name: "The Shards", p: r ? V(r.p.x, r.p.y + r.s * 0.84, r.p.z) : V(MOON.c.x, MOON.c.y + MOON.r, MOON.c.z) },
    ];
  }
  pkWarp(f, c) { const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * 16; f.pos.set(c.x + Math.cos(a) * d, c.y + 12, c.z + Math.sin(a) * d); f.vel.set(0, 0, 0); f.flying = false; f._zeroG = false; f.cometRide = null; f.dragonRide = null; f.tumble = false; }
  pkSpawn(f) { const h = this.g.mode.hill; if (!h) return null; const a = Math.random() * Math.PI * 2, d = 16 + Math.random() * 14; return V(h.c.x + Math.cos(a) * d, h.c.y + 12, h.c.z + Math.sin(a) * d); }

  // ================================================================ RANKED LADDER (vs bots, saved on this device)
  season() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }
  ladder() {
    const s = this.g.save; let L = s.ladder; if (!L || typeof L !== "object") L = s.ladder = { rp: 0, season: this.season(), best: 0, claimed: [], played: 0, wins: 0 };
    if (!Array.isArray(L.claimed)) L.claimed = [];
    if (L.season !== this.season()) { L.season = this.season(); L.rp = Math.floor(L.rp / 2); L.claimed = []; L.best = rankOf(L.rp); } // new season: half your RP carries over
    return L;
  }
  ladderLine() { const L = this.ladder(), r = rankOf(L.rp), next = RANKS[r + 1]; return `<br><b style="color:${RANKS[r].col}">${RANKS[r].icon} ${RANKS[r].name} · ${L.rp} RP</b>${next ? ` · ${next.rp - L.rp} to ${next.name}` : ""} · Season ${L.season}`; }
  ladderEnd(winner) {
    const G = this.g, P = G.player; if (!P) return; const L = this.ladder(), before = rankOf(L.rp);
    const list = [...G.fighters].sort((a, b) => b.kills - a.kills), place = list.indexOf(P) + 1;
    const gain = (winner === P ? 30 : place === 2 ? 10 : place === 3 ? -4 : -12) + Math.min(10, P.kills);
    L.rp = Math.max(0, L.rp + gain); L.played++; if (winner === P) L.wins++;
    const after = rankOf(L.rp); L.best = Math.max(L.best || 0, after);
    const REWARD = { 2: 150, 4: 400, 5: 1000 }; let bonus = 0; // Gold, Diamond, Neon Master: once per season
    for (const [k, c] of Object.entries(REWARD)) if (after >= +k && !L.claimed.includes(+k)) { L.claimed.push(+k); bonus += c; }
    if (bonus) G.progress.addCoins(bonus);
    G.persist();
    setTimeout(() => G.ui.toast(`${gain >= 0 ? "+" : ""}${gain} RP · ${RANKS[after].icon} ${RANKS[after].name} (${L.rp} RP)${after > before ? " · RANK UP!" : ""}${bonus ? ` · Season reward +${bonus} coins` : ""}`, RANKS[after].col, 3.6), 1500);
  }

  // ================================================================ CAPTURE THE FLAG
  setupCtf() {
    const G = this.g, M = G.mode, P = G.player;
    G.modes.setupTeams(3);
    const base = { blue: G.world.flatSpot(ARENA.x - 42, ARENA.z, 8), red: G.world.flatSpot(ARENA.x + 42, ARENA.z, 8) };
    M.base = base; M.flags = {};
    for (const t of ["blue", "red"]) {
      const pad = new THREE.Mesh(new THREE.RingGeometry(4, 5, 40), glow(TEAM_HEX[t], 0.8)); pad.rotation.x = -Math.PI / 2; pad.position.copy(base[t]).setY(base[t].y + 0.15); this.add(pad);
      const flag = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 6, 8), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.6, roughness: 0.3 })); pole.position.y = 3;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.08), new THREE.MeshStandardMaterial({ color: TEAM_HEX[t], emissive: TEAM_HEX[t], emissiveIntensity: 0.6 })); cloth.position.set(1.2, 5.2, 0);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 90, 8, 1, true), glow(TEAM_HEX[t], 0.3)); beam.position.y = 50;
      flag.add(pole, cloth, beam); this.add(flag);
      M.flags[t] = { team: t, home: base[t].clone(), pos: base[t].clone(), mesh: flag, cloth, carrier: null, dropped: false, dropT: 0 };
      flag.position.copy(base[t]);
    }
    let i = 0;
    for (const f of G.fighters) { f.caps = 0; f.pos.copy(this.ctfSpawn(f)); f.faceTo(M.base[f.team === "blue" ? "red" : "blue"]); if (!f.isPlayer) f.ctfRole = i++ % 2; }
    P.pos.copy(base.blue).add(V(-4, 0, 0)); P.pos.y = G.world.height(P.pos.x, P.pos.z); P.faceTo(base.red); G.ctl.yaw = P.yaw;
    setTimeout(() => G.state === "play" && G.ui.toast("Grab the RED flag and bring it to your blue base!", "#3b8bff", 3), 1300);
  }
  ctfSpawn(f) { const M = this.g.mode, b = M.base && M.base[f.team]; if (!b) return null; return this.g.world.flatSpot(b.x + (Math.random() - 0.5) * 14 - (f.team === "blue" ? 6 : -6), b.z + (Math.random() - 0.5) * 14, 4); }
  ctfHead() {
    const M = this.g.mode, F = M.flags || {}, st = (t) => (F[t] && F[t].carrier ? " (taken!)" : F[t] && F[t].dropped ? " (dropped)" : "");
    return `<span style="color:#3b8bff">BLUE ⚑ ${M.caps.blue}${st("blue")}</span><span style="color:#ff3b4e">RED ⚑ ${M.caps.red}${st("red")}</span>`;
  }
  ctfGoal(f) {
    const M = this.g.mode; if (!M.flags || !f.team) return null;
    const mine = M.flags[f.team], theirs = M.flags[f.team === "blue" ? "red" : "blue"];
    if (theirs.carrier === f) return { p: M.base[f.team], r: 2.5, urgent: true };
    if (mine.carrier) return { p: mine.carrier.pos, r: 2, urgent: true };
    if (mine.dropped) return { p: mine.pos, r: 1.5, urgent: true };
    if (f.ctfRole === 0 || theirs.carrier) return theirs.carrier ? { p: theirs.carrier.pos, r: 6, urgent: false } : { p: theirs.pos, r: 1.5, urgent: true };
    return { p: M.base[f.team], r: 10, urgent: false };
  }
  dropFlag(fl, at) { fl.carrier = null; fl.dropped = true; fl.dropT = 15; fl.pos.copy(at); fl.pos.y = this.g.world.height(at.x, at.z); }
  ctfKO(f) { const M = this.g.mode; for (const t in M.flags) { const fl = M.flags[t]; if (fl.carrier === f) { this.dropFlag(fl, f.pos); this.g.ui.toast(`${t === "red" ? "Red" : "Blue"} flag dropped!`, t === "red" ? "#ff3b4e" : "#3b8bff", 1.6); } } }
  ctfTick(dt) {
    const G = this.g, M = G.mode; if (!M.flags || G.state !== "play") return;
    for (const t of ["blue", "red"]) {
      const fl = M.flags[t], other = t === "blue" ? "red" : "blue";
      if (fl.carrier) {
        const c = fl.carrier; if (c.ko || !G.fighters.includes(c)) { this.dropFlag(fl, c.pos); continue; }
        fl.pos.copy(c.pos).addScaledVector(c.fwd(V()), -1.1); fl.pos.y = c.pos.y + 1.2;
        if (c.pos.distanceTo(M.base[c.team]) < 5 && !M.flags[c.team].carrier && !M.flags[c.team].dropped) { // captured!
          M.caps[c.team]++; c.caps = (c.caps || 0) + 1; fl.carrier = null; fl.pos.copy(fl.home);
          G.fx.beam(M.base[c.team], TEAM_HEX[c.team], { r: 5, height: 200, dur: 1.2 }); G.sfx.play("awaken"); G.fx.flash = 0.3; G.fx.flashColor = c.team === "blue" ? "#3b8bff" : "#ff3b4e";
          G.ui.toast(`${c.isPlayer ? "You" : esc(c.name)} captured the ${t} flag! ${M.caps.blue}–${M.caps.red}`, c.team === "blue" ? "#3b8bff" : "#ff3b4e", 2.2);
          if (c.isPlayer) G.ascProgress && G.ascProgress("ctfcap", 1);
          if (M.caps[c.team] >= 3) { M.tick = null; setTimeout(() => G.endMatch(c), 900); return; }
        }
      } else {
        if (fl.dropped) { fl.dropT -= dt; if (fl.dropT <= 0) { fl.dropped = false; fl.pos.copy(fl.home); G.ui.toast(`${t === "red" ? "Red" : "Blue"} flag returned`, "#ccc", 1.4); } }
        for (const f of G.fighters) {
          if (f.ko || !f.team || f.pos.distanceTo(fl.pos) > 3) continue;
          if (f.team === t) { if (fl.dropped) { fl.dropped = false; fl.pos.copy(fl.home); G.sfx.play("ding"); G.ui.toast(`${f.isPlayer ? "You" : esc(f.name)} returned the ${t} flag`, "#ccc", 1.4); } }
          else if (f.team === other) { fl.carrier = f; fl.dropped = false; G.sfx.play("grab"); G.ui.toast(`${f.isPlayer ? "You have" : esc(f.name) + " has"} the ${t} flag!`, other === "blue" ? "#3b8bff" : "#ff3b4e", 1.8); break; }
        }
      }
      fl.mesh.position.copy(fl.pos); fl.mesh.scale.setScalar(fl.carrier ? 0.7 : 1); if (fl.carrier) fl.mesh.rotation.y = fl.carrier.yaw + Math.PI / 2; fl.cloth.rotation.y = Math.sin(G.time * 4 + (t === "red" ? 1 : 0)) * 0.3;
    }
  }

  // ================================================================ LAST FIGHTER STANDING
  lfsKO(f, killer) {
    const G = this.g; f.lives = Math.max(0, (f.lives ?? 3) - 1);
    if (f.lives > 0) return;
    f.noRespawn = true; G.ui.feed(`<b style="color:${f.S.color}">${esc(f.name)}</b> is OUT`);
    if (f.isPlayer) G.ui.toast("You're out! Watching the rest…", "#ff5a6e", 2.4);
    const left = G.fighters.filter((x) => x.lives > 0);
    if (left.length === 1) { G.mode.over = true; const w = left[0]; const slow = G.finalKO(f, killer || w); setTimeout(() => G.endMatch(w), slow ? 2700 : 1200); }
  }
  lfsTick() { const G = this.g, M = G.mode; M.name = `Last Fighter Standing · ${G.fighters.filter((f) => f.lives > 0).length} left`; }

  // ================================================================ BOSS RUSH
  nextBoss() {
    const G = this.g, M = G.mode, P = G.player, st = ++M.stage, K = M.K, pool = G.pickStyles();
    const av = Object.assign(randomAvatar((Math.random() * 1e9) | 0), { build: "buff", face: ["angry", "tough", "visor", "robot"][st % 4], neon: ["#ff3b4e", "#ff9f3b", "#b44bff", "#ffd23b"][st - 1], acc: ["horns", "cape", "shoulderpads", "horns"][st - 1], acc2: "none", hat: st === 4 ? "crown" : "helmet", hatColor: "#ffd23b" });
    const diff = st <= 2 ? "normal" : "hard";
    const b = G.addFighter({ name: BOSS_NAMES[st - 1], style: pool[(Math.random() * pool.length) | 0], asc: st >= 3 ? 2 : 1, avatar: av, bot: DIFFICULTY[diff], diff, team: "boss", boss: true }, 0, 1);
    b.maxHp = b.hp = Math.round((280 + 110 * st) * K); b.bossDmg = (0.55 + 0.1 * st) * K;
    b.av.root.scale.setScalar(1.8 + st * 0.15);
    b.pos.copy(G.world.flatSpot(P.pos.x + 40, P.pos.z, 8)); b.faceTo(P.pos);
    Object.assign(M, { boss: b, enraged: false, specT: 6, nextT: 0 });
    M.name = `Boss Rush · Boss ${st}/4 · ${"❤".repeat(M.lives)}`;
    setTimeout(() => G.state === "play" && G.mode.boss === b && G.extras.bossIntro(b), 80);
  }
  rushKO(f) {
    const G = this.g, M = G.mode, P = G.player;
    if (f === P) { M.lives--; if (M.lives <= 0) { P.noRespawn = true; M.overT = 2.5; } else G.ui.toast(`${M.lives} ${M.lives === 1 ? "life" : "lives"} left`, "#ff5a6e", 1.8); }
    if (f === M.boss) {
      G.fx.flash = 0.5; G.fx.flashColor = "#ffd23b";
      if (M.stage < 4) G.extras.bossDown(f);
      if (M.stage >= 4) { M.won = true; G.finalKO(f, P); this.bestStat("bossrush", "cleared"); setTimeout(() => G.endMatch(P), 2700); }
      else { G.ui.toast(`${f.name.toUpperCase()} IS DOWN! Next boss coming…`, "#ffd23b", 2.4); M.nextT = 4.5; }
    }
  }
  rushTick(dt) {
    const G = this.g, M = G.mode, P = G.player; if (G.state !== "play") return;
    if (M.overT > 0) { M.overT -= dt; if (M.overT <= 0) G.endMatch(M.boss || P); return; }
    if (M.nextT > 0) {
      M.nextT -= dt;
      if (M.nextT <= 0) { G.fighters.filter((f) => f.team === "boss").forEach((f) => G.dropFighter(f)); if (!P.ko) { P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.5); P.awaken = Math.min(100, (P.awaken || 0) + 40); G.ui.toast("+50% health", "#7bff9a", 1.4); } this.nextBoss(); }
      return;
    }
    M.name = `Boss Rush · Boss ${M.stage}/4 · ${"❤".repeat(Math.max(0, M.lives))}`;
    if (M.boss && !M.boss.ko) G.raidTick(dt); // the boss's big attacks, enrage and minions
  }

  // ================================================================ GAUNTLET
  gauntKO(f) {
    const G = this.g, M = G.mode, P = G.player;
    if (f === P) { M.overT = 2.5; return; }
    if (f === M.opp) {
      if (M.fight >= 6) { M.won = true; G.finalKO(f, P); this.bestStat("gauntlet", "cleared all 6"); setTimeout(() => G.endMatch(P), 2700); return; }
      M.breakT = 3.5; G.ui.toast(`Fight ${M.fight} won! +40% health`, "#7bff9a", 2);
      setTimeout(() => { if (G.state === "play" && !P.ko) { P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.4); P.awaken = Math.min(100, (P.awaken || 0) + 20); } }, 600);
    }
  }
  gauntTick(dt) {
    const G = this.g, M = G.mode, P = G.player; if (G.state !== "play") return;
    if (M.overT > 0) { M.overT -= dt; if (M.overT <= 0) {  G.endMatch(M.opp || P); } return; }
    for (const f of G.fighters) if (f !== P && f !== M.opp && f.ko && f.koT > 3) { G.dropFighter(f); break; }
    if (M.breakT > 0) {
      M.breakT -= dt; M.name = `Gauntlet · next fight in ${Math.ceil(M.breakT)}`;
      if (M.breakT <= 0) {
        const n = ++M.fight, [diff, asc] = [["easy", 0], ["normal", 0], ["normal", 1], ["hard", 0], ["hard", 1], ["hard", 2]][n - 1], pool = G.pickStyles(), names = shuffle(BOT_NAMES);
        const o = G.addFighter({ name: names[0], style: pool[(Math.random() * pool.length) | 0], asc, avatar: randomAvatar((Math.random() * 1e9) | 0), bot: DIFFICULTY[diff], diff, team: "gaunt", noRespawn: true }, 0, 1);
        if (n === 6) { o.maxHp = o.hp = 150; o.av.root.scale.setScalar(1.25); }
        o.pos.copy(G.world.flatSpot(P.pos.x + 26, P.pos.z, 6)); o.faceTo(P.pos); M.opp = o;
        G.fx.beam(o.pos, o.color.getHex(), { r: 3.5, height: 200, dur: 0.9 }); G.sfx.play("awaken");
        G.ui.toast(n === 6 ? `FINAL FIGHT: ${esc(o.name)} (${o.S.name})` : `FIGHT ${n}/6: ${esc(o.name)} (${o.S.name})`, n === 6 ? "#ff5a6e" : "#ff9f3b", 2.2);
      }
      return;
    }
    M.name = `Gauntlet · Fight ${M.fight}/6`;
  }

  // ================================================================ MIRROR MATCH
  setupMirror() {
    const G = this.g, s = G.save, P = G.player;
    const av = Object.assign({}, DEFAULT_AVATAR, s.avatar || {}, { shirtColor: "#1b1a24", shirt2: "#2a2836", pants: "#101016", shoes: "#08080c", neon: "#b44bff", eyeColor: "#ff3b4e", trailColor: "#b44bff" });
    const diff = s.diff === "easy" ? "normal" : "hard";
    const o = G.addFighter({ name: P.name === "You" ? "Your Shadow" : ("Shadow " + P.name).slice(0, 20), style: P.style, asc: P.asc, avatar: av, bot: DIFFICULTY[diff], diff }, 1, 2);
    o.pos.copy(G.world.flatSpot(P.pos.x + 24, P.pos.z, 6)); o.faceTo(P.pos); P.faceTo(o.pos); G.ctl.yaw = P.yaw;
    setTimeout(() => G.state === "play" && G.ui.toast("Your shadow knows all your moves…", "#b44bff", 2.4), 1300);
  }

  // ================================================================ CHAOS MODE
  chaosTick(dt) {
    const G = this.g, M = G.mode; if (G.state !== "play") return;
    if (M.ev) {
      M.ev.t -= dt; const E = M.ev;
      if (E.id === "meteor") { E.next = (E.next || 0) - dt; if (E.next <= 0) { E.next = 0.32; this.meteor(); } }
      if (E.id === "heal") for (const f of G.fighters) if (!f.ko && !f.remote) f.hp = Math.min(f.maxHp, f.hp + dt * 4);
      if (E.id === "frenzy") for (const f of G.fighters) f.overT = Math.max(f.overT || 0, 0.2);
      M.name = `Chaos Mode · ${E.name} ${Math.ceil(E.t)}s`;
      if (E.t <= 0) this.endEvent();
      return;
    }
    M.eventT -= dt; M.name = `Chaos Mode · next event in ${Math.ceil(Math.max(0, M.eventT))}`;
    if (M.eventT > 0) return;
    const EVENTS = [
      ["lowgrav", "LOW GRAVITY", "#9fd8ff"], ["speed", "SPEED RUSH", "#ffd23b"], ["meteor", "METEOR SHOWER", "#ff6a3b"],
      ["power", "FULL POWER: everyone can awaken!", "#ff3bd6"], ["frenzy", "COOLDOWN FRENZY", "#4ff0c8"], ["heal", "HEALING RAIN", "#7bff9a"],
    ].filter((e) => e[0] !== M.lastEv);
    const [id, name, col] = EVENTS[(Math.random() * EVENTS.length) | 0];
    M.ev = { id, name: name.split(":")[0], t: id === "power" ? 1.5 : 10 }; M.lastEv = id;
    G.ui.toast("🌀 " + name, col, 2.4); G.sfx.play("awaken"); G.fx.flash = 0.3; G.fx.flashColor = col;
    if (id === "lowgrav") G.gravMul = 0.3;
    if (id === "speed") G.speedAll = 1.45;
    if (id === "power") for (const f of G.fighters) if (!f.ko && !f.awakened) f.awaken = 100;
  }
  endEvent() {
    const G = this.g, M = G.mode, id = M.ev.id; M.ev = null; M.eventT = 6;
    if (id === "lowgrav") G.gravMul = 1;
    if (id === "speed") G.speedAll = 1;
    if (id === "frenzy") for (const f of G.fighters) if (f.style !== "mech") f.overT = 0;
  }
  meteor() {
    const G = this.g, live = G.fighters.filter((f) => !f.ko); if (!live.length) return;
    const t = live[(Math.random() * live.length) | 0], p = t.pos.clone().add(V((Math.random() - 0.5) * 16, 0, (Math.random() - 0.5) * 16)); p.y = G.world.height(p.x, p.z);
    const warn = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.4, 32), glow(0xff3b1f, 0.8)); warn.rotation.x = -Math.PI / 2; warn.position.copy(p).setY(p.y + 0.15);
    temp(G, warn, 0.8, (u) => { warn.scale.setScalar(1.4 - u * 0.4); warn.material.opacity = 0.4 + u * 0.5; });
    setTimeout(() => {
      if (G.state !== "play" || G.mode.more !== "chaos") return;
      const top = p.clone().add(V(8, 60, 4)), c = p.clone().setY(p.y + 1);
      G.fx.bolt(top, c, { color: 0xff6a3b, width: 1.2, dur: 0.25, segs: 2, jag: 0 }); G.fx.flip("explosion2", c, { size: 9, tint: 0xff6a3b }); G.sfx3("boom", c); G.fx.shake = Math.max(G.fx.shake, 0.3);
      for (const f of G.fighters) if (!f.ko && !f.remote && f.pos.distanceTo(p) < 4.6) { f.takeRaw(9, null); const o = V(f.pos.x - p.x, 0, f.pos.z - p.z); if (o.lengthSq() < 0.01) o.set(1, 0, 0); o.normalize().multiplyScalar(18); f.vel.set(o.x, 22, o.z); f.stun = Math.max(f.stun, 0.6); }
    }, 800);
  }
}
