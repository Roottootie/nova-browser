// Neon Battlegrounds — Team Battles, Survival waves, victory poses and Photo mode.
import * as THREE from "three";
import { EMOTES } from "./avatar.js";
import { STYLE_IDS, DIFFICULTY, randomAvatar } from "./config.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const TEAM_COL = { blue: "#3b8bff", red: "#ff3b4e" };
export const TEAM_NAME = { blue: "Blue", red: "Red" };
const NAMES = ["Rex", "Nova", "Vex", "Kai", "Lumi", "Mika", "Zed", "Juno", "Pax", "Ryu", "Skye", "Bolt", "Ember", "Onyx", "Ivy", "Dax", "Orin", "Tess"];
export const VICTORY = EMOTES.map((e, i) => [i, e]).filter(([, e]) => ["champion", "salute", "crossarms", "pointsky", "kneel", "float", "flex", "dance", "laugh"].includes(e.id));

export class Modes {
  constructor(g) { this.g = g; this.buildPhotoUI(); }

  // ================================================================ TEAM BATTLES
  teamMode(n) { const s = this.g.save; return { name: `Team Battle · ${n}v${n}`, respawn: true, goal: s.goal ? s.goal * (n >= 3 ? 2 : 1) : 0, teams: true, teamSize: n }; }
  setupTeams(n) {
    const g = this, G = this.g, s = G.save, names = [...NAMES].sort(() => Math.random() - 0.5), pool = G.pickStyles();
    G.player.team = "blue";
    const bot = (team, i) => {
      const f = G.addFighter({ name: names.pop(), style: pool[(Math.random() * pool.length) | 0], asc: G.botAsc(s.diff), avatar: randomAvatar((Math.random() * 1e9) | 0), bot: DIFFICULTY[s.diff], diff: s.diff, team }, i, 8);
      const side = team === "blue" ? -1 : 1, P = G.player.pos; f.pos.copy(G.world.flatSpot(P.x + side * (team === "blue" ? 6 : 34) + (Math.random() - 0.5) * 6, P.z + (i - n / 2) * 7, 6)); f.faceTo(team === "blue" ? P.clone().add(V(30, 0, 0)) : P);
      return f;
    };
    for (let i = 1; i < n; i++) bot("blue", i);
    for (let i = 0; i < n; i++) bot("red", i + n);
  }
  teamScore(team) { return this.g.fighters.filter((f) => f.team === team).reduce((a, f) => a + f.kills, 0); }
  usesTeams() { return this.g.fighters.some((f) => f.team === "blue" || f.team === "red"); }
  // a coloured ring at everyone's feet in team games
  teamRings() {
    for (const f of this.g.fighters) {
      const col = TEAM_COL[f.team];
      if (!col) { if (f._tring) { f._tring.parent && f._tring.parent.remove(f._tring); f._tring.geometry.dispose(); f._tring.material.dispose(); f._tring = null; } continue; }
      if (!f._tring || f._tring.parent !== f.av.root || f._tring.userData.col !== col) {
        if (f._tring) { f._tring.parent && f._tring.parent.remove(f._tring); f._tring.geometry.dispose(); f._tring.material.dispose(); }
        const m = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.7, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.userData.col = col; m.renderOrder = 2; f.av.root.add(m); f._tring = m;
      }
      f._tring.visible = !f.ko && !(f.isPlayer && this.g.fp);
    }
  }

  // ================================================================ SURVIVAL
  survivalMode() { return { name: "Survival · Wave 1", respawn: true, survival: true, wave: 0, breakT: 2.5, alive: 0 }; }
  setupSurvival() {
    const G = this.g; G.player.team = "heroes"; G.player.noRespawn = true;
    setTimeout(() => G.state === "play" && G.mode.survival && G.ui.toast("SURVIVAL: how many waves can you last? No respawns.", "#ffd23b", 3), 300);
  }
  spawnWave() {
    const G = this.g, M = G.mode, w = ++M.wave, P = G.player, pool = G.pickStyles();
    const diff = w <= 3 ? "easy" : w <= 7 ? "normal" : "hard", boss = w % 5 === 0;
    const n = boss ? Math.min(2 + Math.floor(w / 5), 5) : Math.min(1 + Math.ceil(w * 0.8), 8);
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, r = 40 + Math.random() * 12;
      const f = G.addFighter({ name: names[i % names.length], style: pool[(Math.random() * pool.length) | 0], asc: w >= 12 ? 2 : w >= 6 && Math.random() < 0.5 ? 1 : 0, avatar: Object.assign(randomAvatar((Math.random() * 1e9) | 0), { neon: "#ff3b4e" }), bot: DIFFICULTY[diff], diff, team: "horde", noRespawn: true }, i, n);
      f.pos.copy(G.world.flatSpot(P.pos.x + Math.cos(a) * r, P.pos.z + Math.sin(a) * r, 6)); f.faceTo(P.pos);
      f.maxHp = f.hp = Math.round(f.maxHp * (1 + w * 0.05));
    }
    if (boss) {
      const av = Object.assign(randomAvatar((Math.random() * 1e9) | 0), { build: "buff", neon: "#ff3b4e", face: "angry", acc: "horns" });
      const b = G.addFighter({ name: ["Warlord", "Brute", "Titan", "Overseer"][(w / 5 - 1) % 4] + " (Wave " + w + ")", style: pool[(Math.random() * pool.length) | 0], asc: 2, avatar: av, bot: DIFFICULTY.hard, diff: "hard", team: "horde", noRespawn: true }, 0, 1);
      b.pos.copy(G.world.flatSpot(P.pos.x + 45, P.pos.z, 8)); b.faceTo(P.pos); b.maxHp = b.hp = 220 + w * 40; b.av.root.scale.setScalar(1.7); b.bossDmg = 0.9; b.miniBoss = true;
      G.extras.play({ f: b, dur: 2.2, slow: 1, freeze: true, title: b.name.split(" (")[0], sub: "Mini-boss · wave " + w, color: "#ff5a6e", keepOnKo: true, cam: G.extras.orbit(b, 0.4, -0.4, 16, 11, 2, 4) });
    }
    G.ui.toast(boss ? `WAVE ${w} — MINI-BOSS!` : `WAVE ${w} — ${n} enem${n > 1 ? "ies" : "y"}`, boss ? "#ff5a6e" : "#ffd23b", 2.2);
    G.sfx.play("awaken");
  }
  survivalTick(dt) {
    const G = this.g, M = G.mode, P = G.player; if (!M.survival || G.state !== "play" || !P) return;
    for (const f of G.fighters) if (f.noRespawn && f.ko && f.koT > 3.5 && f !== P) { G.dropFighter(f); break; } // clear the beaten
    const alive = G.fighters.filter((f) => f.team === "horde" && !f.ko).length; M.alive = alive;
    M.name = `Survival · Wave ${Math.max(1, M.wave)}${M.breakT > 0 ? " · next wave in " + Math.ceil(M.breakT) : ` · ${alive} left`}`;
    if (P.ko) { if (!M.overT) M.overT = 2.2; M.overT -= dt; if (M.overT <= 0) { M.over = true; G.endMatch(G.fighters.find((f) => f.team === "horde") || P); } return; }
    if (M.breakT > 0) { M.breakT -= dt; if (M.breakT <= 0) this.spawnWave(); return; }
    if (alive === 0 && M.wave > 0) { // wave cleared
      M.breakT = 4; P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.35); P.awaken = Math.min(100, P.awaken + 25);
      G.ui.toast(`Wave ${M.wave} cleared! +35% health`, "#7bff9a", 2); G.fun.stat("bestWave", M.wave, true);
    }
  }

  // ================================================================ VICTORY POSE
  // returns true if a victory pose is playing (the results screen waits for it)
  victory(winner) {
    const G = this.g, P = G.player, M = G.mode;
    if (!P || P.ko || !G.save.cutscenes) return false;
    const won = M.teams ? winner && winner.team === P.team : winner === P;
    if (!won || M.raid || M.survival) return false;
    const idx = G.save.victory ?? VICTORY[0][0], E = EMOTES[idx] || EMOTES[0];
    Object.assign(P.in, { mx: 0, mz: 0, jump: false, jumpP: false, m1P: false, block: false, dashP: false, skillP: 0, awakenP: false });
    P.action = null; P.stun = 0; P.flying = false; P.vel.set(0, P.vel.y, 0);
    const ei = EMOTES.indexOf(E); P.emote(ei, true); P.emit({ k: "emo", e: ei }); // strike the pose (others see it online)
    G.extras.play({ f: P, dur: 3.3, slow: 1, force: true, keepOnKo: true, title: M.teams ? `${TEAM_NAME[P.team]} team wins!` : "VICTORY", sub: P.name, color: P.S.color, cam: G.extras.orbit(P, Math.PI * 0.72, Math.PI * 1.28, 15, 10.5, 1.2, 2.4), fov: 48 });
    for (let k = 0; k < 6; k++) setTimeout(() => G.fx.burst({ pos: P.chestV(V()).add(V((Math.random() - 0.5) * 10, 4 + Math.random() * 5, (Math.random() - 0.5) * 10)), n: 18, cell: "star", color: 0xffffff, color2: new THREE.Color(P.S.color).getHex(), speed: [6, 16], size: [1.6, 0.2], life: [0.4, 0.9], bright: 2.4 }), 300 + k * 380);
    return true;
  }
  renderVictory(el) {
    if (!el) return; const g = this.g, cur = g.save.victory ?? VICTORY[0][0];
    el.innerHTML = `<div class="lbl" style="margin:12px 0 6px">Victory pose <small style="opacity:.7;font-weight:500">— what you do when you win (needs Cutscenes on)</small></div><div style="display:flex;flex-wrap:wrap;gap:8px">${VICTORY.map(([i, e]) => `<button class="btn" data-vic="${i}" style="padding:8px 12px;${cur === i ? "outline:2px solid #ffd23b;" : ""}">${e.name}</button>`).join("")}</div>`;
    el.querySelectorAll("[data-vic]").forEach((b) => b.addEventListener("click", () => { g.save.victory = +b.dataset.vic; g.persist(); g.sfx.play("ui"); this.renderVictory(el); }));
  }

  // ================================================================ PHOTO MODE
  buildPhotoUI() {
    const el = document.createElement("div"); el.id = "photoui"; el.hidden = true;
    el.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:50;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;padding:10px 12px;border-radius:14px;background:rgba(8,10,20,.78);border:1px solid rgba(255,255,255,.18);font:600 12px system-ui;color:#dfe3f5;max-width:94vw";
    el.innerHTML = `<b style="color:#fff;letter-spacing:.12em">📷 PHOTO MODE</b>
      <span style="opacity:.75">WASD fly · hold right-click (or drag) to look · Space/C up/down · Shift fast · scroll zoom · H hide · Enter snap · Esc exit</span>
      <button class="btn" data-ph="snap">📸 Take photo</button><button class="btn" data-ph="filter">Filter: None</button><button class="btn" data-ph="tod">Time: Now</button><button class="btn" data-ph="pose">Pose: None</button><button class="btn" data-ph="frame">Frame: None</button><button class="btn" data-ph="exit">Exit</button>`;
    document.body.appendChild(el); this.photoEl = el;
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-ph]"); if (!b) return; e.stopPropagation(); this.photoAction(b.dataset.ph); });
    this.filters = [["None", ""], ["Black & white", "grayscale(1) contrast(1.15)"], ["Warm", "sepia(.35) saturate(1.3) hue-rotate(-10deg)"], ["Cool", "saturate(1.1) hue-rotate(18deg) brightness(1.05)"], ["Neon pop", "saturate(1.8) contrast(1.15)"], ["Dream", "blur(.6px) saturate(1.3) brightness(1.1)"]];
    this.fi = 0; this.todI = 0; this.poseI = -1; this.frameI = 0;
    // framing guides: rule-of-thirds lines, or cinematic bars (the bars are saved in the photo too)
    const fr = this.frameEl = document.createElement("div"); fr.hidden = true; fr.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:49"; document.body.appendChild(fr);
  }
  applyFrame() {
    const n = ["None", "Thirds", "Cinematic"][this.frameI], el = this.frameEl, b = this.photoEl.querySelector('[data-ph="frame"]'); if (b) b.textContent = "Frame: " + n;
    el.hidden = this.frameI === 0 || this.g.state !== "photo";
    el.innerHTML = this.frameI === 1 ? ["33.33%", "66.66%"].map((x) => `<i style="position:absolute;top:0;bottom:0;left:${x};width:1px;background:rgba(255,255,255,.45)"></i><i style="position:absolute;left:0;right:0;top:${x};height:1px;background:rgba(255,255,255,.45)"></i>`).join("")
      : this.frameI === 2 ? `<i style="position:absolute;left:0;right:0;top:0;height:11%;background:#000"></i><i style="position:absolute;left:0;right:0;bottom:0;height:11%;background:#000"></i>` : "";
  }
  applyPose() {
    const P = this.g.player, b = this.photoEl.querySelector('[data-ph="pose"]'), V2 = VICTORY;
    if (b) b.textContent = "Pose: " + (this.poseI < 0 ? "None" : V2[this.poseI][1].name || V2[this.poseI][1].id);
    if (P && !P.ko && this.poseI >= 0) { P.action = null; P.emote(V2[this.poseI][0], true); }
  }
  enterPhoto() {
    const g = this.g; if (g.state !== "play" && g.state !== "paused") return;
    this.prevState = "play"; g.state = "photo"; g.ui.hideAll(); document.getElementById("hud").hidden = true; document.getElementById("touch").hidden = true;
    for (const id of ["revhud", "cbx"]) { const e = document.getElementById(id); if (e) e.hidden = true; }
    document.body.classList.add("photo");
    const c = g.camera; this.pc = { pos: c.position.clone(), yaw: g.ctl.yaw, pitch: g.ctl.pitch, fov: c.fov }; g.ctl.keys.clear();
    this.photoEl.hidden = false; this.fi = 0; this.applyFilter(); this.poseI = -1; this.applyPose(); this.applyFrame();
    g.unlockMouse();
  }
  exitPhoto() {
    const g = this.g; if (g.state !== "photo") return;
    g.state = "play"; this.photoEl.hidden = true; this.frameEl.hidden = true; document.body.classList.remove("photo"); g.canvas.style.filter = ""; g._imp = -1;
    document.getElementById("hud").hidden = false; document.getElementById("touch").hidden = !g.touch;
    if (this.todSaved !== undefined) { g.save.tod = this.todSaved; this.todSaved = undefined; }
    g.camera.fov = this.pc.fov; g.camera.updateProjectionMatrix(); g.ctl.yaw = this.pc.yaw; g.ctl.pitch = clamp(this.pc.pitch, -0.9, 1.2); g.last = performance.now();
  }
  applyFilter() { const [n, f] = this.filters[this.fi]; this.g.canvas.style.filter = f; const b = this.photoEl.querySelector('[data-ph="filter"]'); if (b) b.textContent = "Filter: " + n; }
  photoAction(a) {
    const g = this.g;
    if (a === "exit") this.exitPhoto();
    else if (a === "filter") { this.fi = (this.fi + 1) % this.filters.length; this.applyFilter(); }
    else if (a === "tod") { const opts = [["Now", null], ["Day", "day"], ["Sunset", "sunset"], ["Night", "night"]]; this.todI = (this.todI + 1) % opts.length; if (this.todSaved === undefined) this.todSaved = g.save.tod; g.save.tod = opts[this.todI][1] || this.todSaved; this.photoEl.querySelector('[data-ph="tod"]').textContent = "Time: " + opts[this.todI][0]; }
    else if (a === "snap") this.snapWanted = true;
    else if (a === "pose") { this.poseI = this.poseI + 1 >= VICTORY.length ? -1 : this.poseI + 1; this.applyPose(); }
    else if (a === "frame") { this.frameI = (this.frameI + 1) % 3; this.applyFrame(); }
  }
  photoKey(k) {
    if (k === "Escape") return this.exitPhoto();
    if (k === "KeyH") { this.photoEl.hidden = !this.photoEl.hidden; if (this.frameI === 1) this.frameEl.hidden = this.photoEl.hidden; }
    if (k === "Enter" || k === "NumpadEnter") this.snapWanted = true;
  }
  // the free camera
  photoCam(dt) {
    const g = this.g, c = this.pc, K = g.ctl.keys, cam = g.camera;
    c.yaw = g.ctl.yaw; c.pitch = g.ctl.pitch;
    const look = V(Math.sin(c.yaw) * Math.cos(c.pitch), -Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), right = V(-Math.cos(c.yaw), 0, Math.sin(c.yaw));
    const sp = (K.has("ShiftLeft") || K.has("ShiftRight") ? 90 : 22) * dt, mv = V();
    if (K.has("KeyW")) mv.add(look); if (K.has("KeyS")) mv.sub(look); if (K.has("KeyD")) mv.sub(right); if (K.has("KeyA")) mv.add(right);
    if (K.has("Space")) mv.y += 1; if (K.has("KeyC") || K.has("KeyQ")) mv.y -= 1;
    if (mv.lengthSq()) c.pos.addScaledVector(mv.normalize(), sp);
    const gy = g.world.height(c.pos.x, c.pos.z) + 0.8; if (c.pos.y < gy) c.pos.y = gy;
    cam.position.copy(c.pos); cam.lookAt(c.pos.x + look.x, c.pos.y + look.y, c.pos.z + look.z);
    if (Math.abs(cam.fov - c.fov) > 0.05) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  }
  photoZoom(dy) { this.pc.fov = clamp(this.pc.fov * (dy > 0 ? 1.08 : 0.93), 15, 110); }
  // called right after the frame is drawn, so the picture has the image in it
  afterRender() {
    if (!this.snapWanted) return; this.snapWanted = false;
    const g = this.g, src = g.renderer.domElement, out = document.createElement("canvas"); out.width = src.width; out.height = src.height;
    const x = out.getContext("2d"); x.filter = this.filters[this.fi][1] || "none"; x.drawImage(src, 0, 0);
    x.filter = "none"; if (this.frameI === 2) { x.fillStyle = "#000"; x.fillRect(0, 0, out.width, out.height * 0.11); x.fillRect(0, out.height * 0.89, out.width, out.height * 0.11); }
    x.font = `700 ${Math.round(out.height * 0.022)}px system-ui`; x.fillStyle = "rgba(255,255,255,.75)"; x.textAlign = "right"; x.fillText("Neon Battlegrounds", out.width - out.height * 0.02, out.height * 0.97);
    out.toBlob((b) => {
      if (!b) return; const a = document.createElement("a"), d = new Date();
      a.href = URL.createObjectURL(b); a.download = `neon-battlegrounds-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}.png`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      this.lastPhoto = b.size; g.fun.stat("photos", 1);
    }, "image/png");
    if (!this.shutter) { this.shutter = document.createElement("div"); this.shutter.style.cssText = "position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:70;transition:opacity .35s"; document.body.appendChild(this.shutter); }
    this.shutter.style.transition = "none"; this.shutter.style.opacity = 0.85; requestAnimationFrame(() => { this.shutter.style.transition = "opacity .35s"; this.shutter.style.opacity = 0; });
    g.sfx.play("ui");
  }
}

// ================================================================ TRAINING LAB (in Training)
import { Brain } from "./ai.js";
const DUMMY_MODES = [["stand", "Stand still"], ["block", "Block"], ["walk", "Walk around"], ["fight", "Fight back"]];
Object.assign(Modes.prototype, {
  labOpen() {
    const g = this.g; this.lab = { hits: [], total: 0, last: 0, move: null, moveT: 0, moveDmg: 0, firstHit: null, dm: 0, inf: true, best: 0 };
    if (!this.labEl) {
      const el = document.createElement("div"); el.id = "lab";
      el.style.cssText = "position:fixed;right:14px;top:70px;width:236px;padding:12px;border-radius:14px;background:rgba(8,10,22,.8);border:1px solid rgba(159,216,255,.35);font:600 12px system-ui;color:#dfe3f5;z-index:24;line-height:1.55";
      el.innerHTML = `<div style="font:900 13px system-ui;letter-spacing:.18em;color:#9fd8ff;margin-bottom:6px">🧪 TRAINING LAB</div>
        <div>Last hit <b class="l-last" style="float:right;color:#fff">—</b></div>
        <div>Combo <b class="l-combo" style="float:right;color:#fff">—</b></div>
        <div>Best combo <b class="l-best" style="float:right;color:#ffd23b">—</b></div>
        <div>Damage / sec <b class="l-dps" style="float:right;color:#7bff9a">0</b></div>
        <div>Total damage <b class="l-total" style="float:right;color:#fff">0</b></div>
        <div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,.12)">Last move <b class="l-move" style="float:right;color:#fff;max-width:130px;text-align:right;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">—</b></div>
        <div>First hit after <b class="l-first" style="float:right;color:#fff">—</b></div>
        <div>Move damage <b class="l-mdmg" style="float:right;color:#fff">—</b></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px">
          <button class="btn" data-lab="dummy" style="grid-column:span 2;padding:6px">Dummies: Stand still</button>
          <button class="btn" data-lab="inf" style="padding:6px">Infinite HP: On</button>
          <button class="btn" data-lab="refill" style="padding:6px">Refill</button>
          <button class="btn" data-lab="spawn" style="padding:6px">+ Dummy</button>
          <button class="btn" data-lab="reset" style="padding:6px">Reset stats</button>
        </div>
        <div style="margin-top:6px;font-size:11px;opacity:.6">Refill = full awakening + no cooldowns</div>`;
      document.body.appendChild(el); this.labEl = el;
      el.addEventListener("click", (e) => { const b = e.target.closest("[data-lab]"); if (b) { e.stopPropagation(); this.labAction(b.dataset.lab); } });
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
    }
    this.labEl.hidden = false; this.labDummies();
    this.labEl.querySelector('[data-lab="dummy"]').textContent = "Dummies: " + DUMMY_MODES[0][1];
    this.labEl.querySelector('[data-lab="inf"]').textContent = "Infinite HP: On";
  },
  labClose() { if (this.labEl) this.labEl.hidden = true; this.lab = null; },
  labAction(a) {
    const g = this.g, L = this.lab; if (!L) return; g.sfx.play("ui");
    if (a === "dummy") { L.dm = (L.dm + 1) % DUMMY_MODES.length; this.labEl.querySelector('[data-lab="dummy"]').textContent = "Dummies: " + DUMMY_MODES[L.dm][1]; this.labDummies(); }
    if (a === "inf") { L.inf = !L.inf; this.labEl.querySelector('[data-lab="inf"]').textContent = "Infinite HP: " + (L.inf ? "On" : "Off"); this.labDummies(); }
    if (a === "refill") { const P = g.player; P.awaken = 100; P.cds = P.cds.map(() => 0); P.eCd = 0; if (P.revS) { P.revS.ammo = 6; P.revS.reload = 0; } g.ui.toast("Refilled", "#9fd8ff", 0.8); }
    if (a === "spawn") { g.spawnDummy(); this.labDummies(); }
    if (a === "reset") Object.assign(L, { hits: [], total: 0, last: 0, move: null, moveDmg: 0, firstHit: null, best: 0 });
  },
  labDummies() {
    const g = this.g, L = this.lab; if (!L) return; const m = DUMMY_MODES[L.dm][0];
    g.mode.dummyBlock = m === "block";
    for (const d of g.fighters) {
      if (d === g.player || d.remote) continue;
      d._labDummy = true;
      if (m === "fight") { d.dummy = false; if (!d.brain) d.brain = new Brain(d, DIFFICULTY.normal); }
      else { d.dummy = m !== "walk"; d.brain = null; d.in.mx = d.in.mz = 0; }
      if (L.inf) { if (d.maxHp < 1000) { d._labMax = d.maxHp; d.maxHp = 100000; d.hp = d.maxHp; } }
      else if (d._labMax) { d.maxHp = d._labMax; d.hp = Math.min(d.hp, d.maxHp); d._labMax = 0; }
    }
  },
  labHit(t, dmg) {
    const L = this.lab; if (!L || !t._labDummy) return;
    const g = this.g; L.last = dmg; L.total += dmg; L.hits.push({ t: g.time, d: dmg });
    if (L.move && g.time - L.moveT < 6) { L.moveDmg += dmg; if (L.firstHit == null) L.firstHit = g.time - L.moveT; }
  },
  labMove(name) { const L = this.lab; if (!L) return; L.move = name; L.moveT = this.g.time; L.moveDmg = 0; L.firstHit = null; },
  labTick(dt) {
    const g = this.g, L = this.lab, P = g.player; if (!L || !this.labEl || !P) return;
    this.labEl.hidden = g.state !== "play" || !!(g.extras && g.extras.cut);
    while (L.hits.length && g.time - L.hits[0].t > 5) L.hits.shift();
    const dps = L.hits.reduce((a, h) => a + h.d, 0) / 5;
    if (P.combo > 1) L.best = Math.max(L.best, P.combo);
    const q = (c) => this.labEl.querySelector(c);
    q(".l-last").textContent = L.last ? L.last.toFixed(1) : "—";
    q(".l-combo").textContent = P.combo > 1 ? `${P.combo} hits · ${Math.round(P.comboDmg || 0)}` : "—";
    q(".l-best").textContent = L.best ? `${L.best} hits` : "—";
    q(".l-dps").textContent = dps.toFixed(1); q(".l-total").textContent = Math.round(L.total);
    q(".l-move").textContent = L.move || "—"; q(".l-first").textContent = L.firstHit != null ? L.firstHit.toFixed(2) + "s" : L.move ? "no hit" : "—"; q(".l-mdmg").textContent = L.move ? L.moveDmg.toFixed(1) : "—";
    const m = DUMMY_MODES[L.dm][0];
    for (const d of g.fighters) {
      if (!d._labDummy || d.ko) continue;
      if (L.inf && d.comboT <= 0 && P.comboT <= 0 && d.hp < d.maxHp) d.hp = d.maxHp; // fills back up between combos
      if (m === "walk") { const a = g.time * 0.6 + d.idx * 2; d.in.mx = Math.cos(a); d.in.mz = Math.sin(a); d.in.faceYaw = Math.atan2(d.in.mx, d.in.mz); }
    }
    if (g.fighters.some((d) => d !== P && !d.remote && (!d._labDummy || (m === "fight" ? !d.brain : d.brain)))) this.labDummies(); // new dummies (B) follow the lab settings
  },
});
