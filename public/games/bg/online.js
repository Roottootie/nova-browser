// Neon Battlegrounds — online extras: Ranked, the quick-chat wheel (preset messages only, never typed text),
// host room settings, rounds (first to N KOs) and spectators.
import { DIFFICULTY } from "./config.js";
import { Brain } from "./ai.js";

const esc = (s) => String(s).replace(/[<>&]/g, "");
export const QUICK = ["GG!", "Nice one!", "Good fight!", "Let's go!", "Oops!", "Thanks!", "Help!", "Rematch?"];
export const RANKS = [
  { name: "Bronze", icon: "🥉", rp: 0, col: "#d0905a" }, { name: "Silver", icon: "🥈", rp: 200, col: "#c8d0e0" }, { name: "Gold", icon: "🥇", rp: 500, col: "#ffd23b" },
  { name: "Platinum", icon: "💠", rp: 900, col: "#6af0e0" }, { name: "Diamond", icon: "💎", rp: 1400, col: "#7ab8ff" }, { name: "Neon Master", icon: "👑", rp: 2000, col: "#ff3bd6" },
];
export const rankOf = (rp) => { let i = 0; while (i + 1 < RANKS.length && rp >= RANKS[i + 1].rp) i++; return i; };
const DEFAULT_SET = { goal: 0, bots: 2, diff: "normal", grav: 0, turbo: 0 };
const RANKED_SET = { goal: 10, bots: 2, diff: "normal", grav: 0, turbo: 0 };

export class Online {
  constructor(g) { this.g = g; this.specs = new Set(); this.names = new Map(); this.lastQc = new Map(); this.wheelOpen = false; this.buildWheel(); }
  get rank() { const s = this.g.save; if (!s.rank || typeof s.rank !== "object") s.rank = { rp: 0, played: 0, wins: 0 }; return s.rank; }

  // ------------------------------------------------ starting a room
  start(net, join, welcome) {
    const G = this.g, M = G.mode, P = G.player;
    this.specs = new Set(); this.names = new Map(); (welcome.peers || []).forEach((p) => this.names.set(p.id, p.name));
    M.ranked = !!join.ranked; M.baseName = M.name + (M.ranked ? " · RANKED" : "");
    this.set = Object.assign({}, M.ranked ? RANKED_SET : DEFAULT_SET, M.ranked ? {} : { bots: net.opts.bots | 0, diff: net.opts.diff || "normal" });
    this.apply(this.set, true);
    if (join.spectate) this.makeSpectator(true);
    if (M.ranked && G.save.avatar) G.save.avatar.rank = rankOf(this.rank.rp);
    if (net.host === net.id) setTimeout(() => this.broadcast(), 600);
    if (P.spectator) net.send({ t: "e", d: { k: "spec", on: 1 } });
  }
  isHost() { const n = this.g.net; return !!n && n.host === n.id; }

  // ------------------------------------------------ spectators
  makeSpectator(on) {
    const G = this.g, P = G.player, n = G.net;
    if (on) {
      P.spectator = true; P.hideScore = true; P.key = null; P.ko = true; P.koT = 9; P.hp = 0; P.noRespawn = true; P.av.root.visible = false;
      const b = document.querySelector("#hud .bottom"); if (b) b.hidden = true;
      setTimeout(() => G.state === "play" && G.ui.toast("Spectating · A/D or click to switch players · J to join the fight", "#9fd8ff", 3.5), 900);
    } else {
      P.spectator = false; P.hideScore = false; P.key = n.id + ".0"; P.noRespawn = false; P.ko = false; G.respawn(P);
      const b = document.querySelector("#hud .bottom"); if (b) b.hidden = false;
      n.send({ t: "e", d: n.spawnInfo(P) }); n.send({ t: "e", d: { k: "spec", on: 0 } });
      G.ui.toast("You joined the fight!", P.S.color, 1.8);
    }
  }

  // ------------------------------------------------ host settings
  apply(s, quiet) {
    const G = this.g, M = G.mode, n = G.net, prev = this.set || {};
    this.set = s = Object.assign({}, DEFAULT_SET, s);
    M.goalOnline = s.goal | 0;
    G.gravMul = s.grav ? 0.4 : 1; G.speedAll = s.turbo ? 1.35 : 1;
    if (n && this.isHost()) { // the host runs the bots
      n.opts.bots = s.bots; n.opts.diff = s.diff;
      for (const f of [...G.fighters]) { if (f.remote || !f.bot || !f.key) continue; const i = +f.key.split(".")[1]; if (i > s.bots) { n.send({ t: "e", d: { k: "rm", i } }); G.dropFighter(f); } else if (prev.diff !== s.diff) { f.brain = new Brain(f, DIFFICULTY[s.diff]); f.diff = s.diff; } }
      G.spawnHostBots();
    }
    if (!quiet && (prev.goal !== s.goal || prev.grav !== s.grav || prev.turbo !== s.turbo)) G.ui.toast(`Room settings: ${this.describe()}`, "#9fd8ff", 2.4);
    this.renderPanel();
  }
  describe() { const s = this.set; return [s.goal ? `first to ${s.goal} KOs` : "endless", `${s.bots} bot${s.bots === 1 ? "" : "s"} (${s.diff})`, s.grav ? "low gravity" : "", s.turbo ? "turbo" : ""].filter(Boolean).join(" · "); }
  broadcast(to) { const n = this.g.net; if (!n || !this.isHost()) return; const d = { k: "rset", s: this.set }; if (to) n.to(to, d); else n.send({ t: "e", d }); }
  change(k, v) {
    if (!this.isHost() || this.g.mode.ranked) return;
    const s = Object.assign({}, this.set); s[k] = v; this.apply(s); this.broadcast(); this.g.sfx.play("ui");
  }
  renderPanel() {
    const el = document.querySelector("#pause .roomset"); if (!el) return;
    const G = this.g, M = G.mode; if (!M.online) { el.hidden = true; return; }
    el.hidden = false; const host = this.isHost(), s = this.set, locked = M.ranked;
    const row = (label, k, opts) => `<div class="lbl" style="margin:8px 0 4px">${label}</div><div class="row seg">${opts.map(([v, t]) => `<button class="btn ${s[k] === v ? "sel" : ""}" data-rs="${k}" data-v="${v}" ${host && !locked ? "" : "disabled"}>${t}</button>`).join("")}</div>`;
    el.innerHTML = `<h3 style="margin:10px 0 2px">🏠 Room settings ${locked ? "<small style='opacity:.7'>(locked in Ranked)</small>" : host ? "<small style='opacity:.7'>(you're the host)</small>" : "<small style='opacity:.7'>(only the host can change these)</small>"}</h3>` +
      row("KOs to win a round", "goal", [[0, "Endless"], [5, "5"], [10, "10"], [20, "20"]]) + row("Bots", "bots", [[0, "None"], [2, "2"], [4, "4"]]) +
      row("Bot difficulty", "diff", [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]]) + row("Low gravity", "grav", [[0, "Off"], [1, "On"]]) + row("Turbo speed", "turbo", [[0, "Off"], [1, "On"]]);
    el.onclick = (e) => { const b = e.target.closest("[data-rs]"); if (!b || b.disabled) return; const k = b.dataset.rs, v = k === "diff" ? b.dataset.v : +b.dataset.v; this.change(k, v); };
  }

  // ------------------------------------------------ quick chat (preset messages only)
  buildWheel() {
    const el = document.createElement("div"); el.id = "qcWheel"; el.hidden = true;
    el.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:42;width:340px;height:340px;pointer-events:none";
    el.innerHTML = QUICK.map((q, i) => { const a = (i / QUICK.length) * Math.PI * 2 - Math.PI / 2, x = 170 + Math.cos(a) * 120, y = 170 + Math.sin(a) * 120; return `<button class="btn" data-qc="${i}" style="position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);pointer-events:auto;padding:8px 12px;font-size:14px;white-space:nowrap;background:rgba(14,16,30,.92)"><b style="color:#ffd23b">${i + 1}</b> ${q}</button>`; }).join("") + `<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:12px;opacity:.75;text-align:center">QUICK CHAT<br>press 1-8</div>`;
    document.body.appendChild(el); this.wheel = el;
    el.addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-qc]"); if (b) { e.stopPropagation(); this.say(+b.dataset.qc); } });
  }
  toggleWheel(on) { this.wheelOpen = on ?? !this.wheelOpen; this.wheel.hidden = !this.wheelOpen; }
  say(i) {
    const G = this.g, P = G.player, t = performance.now(); this.toggleWheel(false);
    if (!QUICK[i] || t - (this.mySay || 0) < 1500) return; this.mySay = t;
    this.show(P, P ? P.name : "You", i, true);
    if (G.net && G.mode.online) G.net.send({ t: "e", d: { k: "qc", n: i } });
  }
  show(f, name, i, mine) {
    const G = this.g, q = QUICK[i]; if (!q) return;
    if (f && f.av && f.av.root.visible) G.ui.dmgNumber(f.chestV(f.pos.clone()).setY(f.pos.y + 7), q, mine ? "#ffd23b" : "#ffffff");
    G.ui.feed(`💬 <b style="color:${f ? f.S.color : "#9fd8ff"}">${esc(name)}</b>: ${q}`);
    G.sfx.play("click");
  }

  // ------------------------------------------------ messages from other players
  event(from, d) {
    const G = this.g, n = G.net;
    if (d.k === "qc") { if (G.save.qc === false) return; const t = performance.now(); if (t - (this.lastQc.get(from) || 0) < 1000) return; this.lastQc.set(from, t); const f = G.fighterByKey(from + ".0"); this.show(f, f ? f.name : this.names.get(from) || "Spectator", d.n | 0); return; }
    if (d.k === "rset") { if (from !== n.host || G.mode.ranked || !d.s || typeof d.s !== "object") return; const s = d.s, c = (v, list, def) => (list.includes(v) ? v : def); this.apply({ goal: c(s.goal, [0, 5, 10, 20], 0), bots: c(s.bots, [0, 2, 4], 2), diff: c(s.diff, ["easy", "normal", "hard"], "normal"), grav: s.grav ? 1 : 0, turbo: s.turbo ? 1 : 0 }); return; }
    if (d.k === "spec") { if (d.on) this.specs.add(from); else this.specs.delete(from); return; }
    if (d.k === "rm") { const f = G.fighterByKey(from + "." + (d.i | 0)); if (f && f.remote && f.isBotProxy) G.dropFighter(f); return; }
  }
  onJoin(p) { this.names.set(p.id, p.name); if (this.isHost()) this.broadcast(p.id); if (this.g.player && this.g.player.spectator) this.g.net.to(p.id, { k: "spec", on: 1 }); }
  onLeave(id) { this.specs.delete(id); this.names.delete(id); if (this.isHost()) this.renderPanel(); }

  // ------------------------------------------------ rounds + ranked
  tick(dt) {
    const G = this.g, M = G.mode, P = G.player; if (!M.online || G.state !== "play") return;
    M.name = M.baseName + (this.set.goal ? ` · first to ${this.set.goal}` : "") + (this.specs.size ? ` · 👁 ${this.specs.size} watching` : "");
    if (this.coolT > 0) { this.coolT -= dt; return; }
    if (this.roundT > 0) { this.roundT -= dt; if (this.roundT <= 0) this.newRound(); return; }
    const goal = this.set.goal | 0; if (!goal) return;
    const w = G.fighters.filter((f) => !f.spectator).sort((a, b) => b.kills - a.kills)[0];
    if (w && w.kills >= goal) this.roundOver(w);
  }
  roundOver(w) {
    const G = this.g, M = G.mode, P = G.player; this.roundT = 6;
    const me = w === P; G.ui.toast(me ? "🏆 YOU WIN THE ROUND!" : `🏆 ${w.name} wins the round!`, me ? "#ffd23b" : w.S.color, 3.5); G.sfx.play(me ? "awaken" : "ding");
    G.fx.flash = 0.35; G.fx.flashColor = w.S.color;
    if (me && G.fun) G.fun.stat("wins", 1);
    if (M.ranked && P && !P.spectator && (P.kills + P.deaths) > 0) {
      const list = G.fighters.filter((f) => !f.spectator).sort((a, b) => b.kills - a.kills), place = list.indexOf(P) + 1, R = this.rank, before = rankOf(R.rp);
      const gain = (place === 1 ? 30 : place === 2 ? 15 : place === 3 ? 5 : -10) + P.kills * 2;
      R.rp = Math.max(0, R.rp + gain); R.played++; if (place === 1) R.wins++;
      const after = rankOf(R.rp); if (G.save.avatar) G.save.avatar.rank = after; G.persist();
      setTimeout(() => G.ui.toast(`${gain >= 0 ? "+" : ""}${gain} RP · ${RANKS[after].icon} ${RANKS[after].name} (${R.rp} RP)${after > before ? " · RANK UP!" : ""}`, RANKS[after].col, 3.2), 1800);
    }
  }
  newRound() {
    const G = this.g; this.coolT = 4;
    for (const f of G.fighters) if (!f.remote && !f.spectator) { f.kills = 0; f.deaths = 0; if (!f.ko) f.hp = f.maxHp; }
    G.ui.toast("New round! Fight!", "#9fd8ff", 1.6);
  }
}
