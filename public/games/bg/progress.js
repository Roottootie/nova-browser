// Neon Battlegrounds — progression: coins, daily + weekly challenges, style mastery, a coin shop,
// achievements, a free reward track and prestige. Coins are earned by playing only (no real money, no random boxes).
import { STYLES } from "./config.js";
import { COS_ITEMS, KIND_NAME } from "./cosmetics.js";

const esc = (s) => String(s).replace(/[<>&]/g, "");
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };
const MODE_NAMES = { ffa: "Free-for-all", koth: "King of the Hill", ctf: "Capture the Flag", lfs: "Last Fighter Standing", chaos: "Chaos Mode", gauntlet: "Gauntlet", mirror: "Mirror Match", survival: "Survival", raid: "Boss Raid", story: "Story", tourney: "Tournament", bossrush: "Boss Rush" };
const DAILY = [["kos", [5, 8, 10]], ["wins", [1, 2]], ["dmg", [600, 1000]], ["ults", [2, 3]], ["combo", [12, 18]], ["stylewin", [1]], ["stylekos", [4, 6]], ["mode", [1]]];
const WEEKLY = [["kos", [40, 60]], ["wins", [8, 12]], ["dmg", [6000, 9000]], ["ults", [12]], ["modes", [4]], ["stylekos", [20]], ["combo", [30]]];
const REWARD = { daily: { coins: 100, pts: 50 }, weekly: { coins: 400, pts: 200 } };
export const mreq = (n) => 50 * n * (n + 1); // total mastery XP for mastery level n
export const MASTERY_MAX = 10;
export const TRACK_TIERS = 30, TIER_PTS = 100;
export const SHOP = [
  { id: "t_pizza", kind: "title", name: "Pizza Lord", b: "🍕", price: 300 },
  { id: "t_dino", kind: "title", name: "Dino", b: "🦖", price: 300 },
  { id: "t_glitch", kind: "title", name: "Glitch", b: "👾", price: 500 },
  { id: "t_astro", kind: "title", name: "Astronaut", b: "🚀", price: 500 },
  { id: "t_classy", kind: "title", name: "Classy", b: "🎩", price: 700 },
  { id: "t_rainbow", kind: "title", name: "Rainbow", b: "🌈", price: 900 },
  { id: "t_dragon", kind: "title", name: "Dragon Heart", b: "🐉", price: 1200 },
  { id: "t_diamond", kind: "title", name: "Diamond", b: "💎", price: 2000 },
];
export const TRACK_TITLES = [{ id: "tr_rider", tier: 10, name: "Neon Rider", b: "🏍️" }, { id: "tr_blazer", tier: 20, name: "Trailblazer", b: "🛹" }, { id: "tr_legend", tier: 30, name: "Legend of Neonreach", b: "🌃" }];
const trackReward = (t) => { const tt = TRACK_TITLES.find((x) => x.tier === t); return tt ? { coins: 300, title: tt } : { coins: t % 5 === 0 ? 300 : 100 }; };

export const ACHIEVEMENTS = [
  ["first_win", "First Victory", "Win a match", (A) => A.s.wins >= 1, 100],
  ["kos10", "Getting Started", "Get 10 KOs", (A) => A.s.kos >= 10, 100],
  ["kos100", "Hundred Club", "Get 100 KOs", (A) => A.s.kos >= 100, 300],
  ["kos500", "Unstoppable", "Get 500 KOs", (A) => A.s.kos >= 500, 1000],
  ["wins10", "On a Roll", "Win 10 matches", (A) => A.s.wins >= 10, 300],
  ["wins50", "Pride of Neonreach", "Win 50 matches", (A) => A.s.wins >= 50, 1000],
  ["ults10", "Ultimate Power", "Use 10 ultimates", (A) => A.s.ults >= 10, 200],
  ["combo25", "Combo King", "Land a 25-hit combo", (A) => A.s.maxCombo >= 25, 300],
  ["story", "The Lights Are Back", "Finish Story Mode", (A) => ((A.g.save.story && A.g.save.story.done) || []).length >= 8, 800],
  ["bossrush", "Boss Slayer", "Clear Boss Rush", (A) => !!A.s.best_bossrush, 600],
  ["gauntlet", "Ran the Gauntlet", "Win all 6 Gauntlet fights", (A) => !!A.s.best_gauntlet, 600],
  ["wave10", "Wave Rider", "Reach wave 10 in Survival", (A) => A.s.bestWave >= 10, 400],
  ["flags5", "Flag Runner", "Capture 5 flags", (A) => (A.p.flags || 0) >= 5, 300],
  ["styles10", "Style Explorer", "Play 10 different styles", (A) => A.p.styles.length >= 10, 300],
  ["styles25", "Jack of All Styles", "Play 25 different styles", (A) => A.p.styles.length >= 25, 800],
  ["mastery5", "Dedicated", "Reach mastery 5 with any style", (A) => A.maxMastery >= 5, 400],
  ["mastery10", "Grandmaster", "Reach max mastery with any style", (A) => A.maxMastery >= MASTERY_MAX, 1000],
  ["daily10", "Daily Grinder", "Finish 10 daily challenges", (A) => (A.p.dailiesDone || 0) >= 10, 400],
  ["weekly3", "Week Warrior", "Finish 3 weekly challenges", (A) => (A.p.weekliesDone || 0) >= 3, 400],
  ["coins5000", "Coin Collector", "Earn 5000 coins in total", (A) => (A.p.earned || 0) >= 5000, 300],
  ["lvl25", "Rising Star", "Reach level 25", (A) => A.g.levels.best >= 25, 400],
  ["prestige", "Born Again", "Prestige once", (A) => (A.p.prestige || 0) >= 1, 1000],
  ["track30", "Track Complete", "Reach tier 30 on the reward track", (A) => A.tier >= TRACK_TIERS, 1500],
].map(([id, name, desc, test, coins]) => ({ id, name, desc, test, coins }));

export class Progress {
  constructor(g) { this.g = g; this.tab = "challenges"; }
  get p() {
    const s = this.g.save; let p = s.prog;
    if (!p || typeof p !== "object") p = s.prog = {};
    for (const [k, v] of [["coins", 0], ["earned", 0], ["mastery", {}], ["owned", []], ["ach", []], ["styles", []], ["modes", []], ["trackPts", 0], ["trackClaimed", 0], ["prestige", 0]]) if (p[k] == null) p[k] = Array.isArray(v) ? [] : typeof v === "object" ? {} : v;
    return p;
  }
  get coins() { return this.p.coins; }
  owns(id) { return this.p.owned.includes(id) || COS_ITEMS.some((x) => x.sid === id && x.price === 0); }
  get tier() { return Math.min(TRACK_TIERS, Math.floor(this.p.trackPts / TIER_PTS)); }
  masteryLv(style) { const x = this.p.mastery[style] || 0; let n = 0; while (n < MASTERY_MAX && x >= mreq(n + 1)) n++; return n; }
  get maxMastery() { return Math.max(0, ...Object.keys(this.p.mastery).map((k) => this.masteryLv(k))); }
  addCoins(n) { const p = this.p; p.coins += n; p.earned += n; }

  // ---------------------------------------------------------------- challenges
  styleName(id) { return (STYLES[id] && STYLES[id].name) || id; }
  makeSet(kind, key) {
    const r = rng(key * 7919 + (kind === "weekly" ? 13 : 1)), pool = [...(kind === "weekly" ? WEEKLY : DAILY)], out = [];
    const styles = this.g.pickStyles(true).filter((id) => !STYLES[id].secret), modes = ["koth", "ctf", "lfs", "chaos", "gauntlet", "mirror", "survival", "raid", "bossrush"];
    while (out.length < 3 && pool.length) {
      const [type, ns] = pool.splice((r() * pool.length) | 0, 1)[0], n = ns[(r() * ns.length) | 0], c = { type, n, p: 0, done: false };
      if (type === "stylewin" || type === "stylekos") c.style = styles[(r() * styles.length) | 0];
      if (type === "mode") c.mode = modes[(r() * modes.length) | 0];
      if (type === "modes") c.seen = [];
      out.push(c);
    }
    return { key, list: out };
  }
  sets() {
    const p = this.p, d = today(), w = Math.floor((d + 3) / 7);
    if (!p.daily || p.daily.key !== d) p.daily = this.makeSet("daily", d);
    if (!p.weekly || p.weekly.key !== w) p.weekly = this.makeSet("weekly", w);
    return { daily: p.daily.list, weekly: p.weekly.list };
  }
  text(c) {
    const S = (id) => this.styleName(id);
    return { kos: `Get ${c.n} KOs`, wins: `Win ${c.n} match${c.n > 1 ? "es" : ""}`, dmg: `Deal ${c.n} damage`, ults: `Use ${c.n} ultimates`, combo: `Land a ${c.n}-hit combo`,
      stylewin: `Win a match as ${S(c.style)}`, stylekos: `Get ${c.n} KOs as ${S(c.style)}`, mode: `Play a match of ${MODE_NAMES[c.mode] || c.mode}`, modes: `Play ${c.n} different modes` }[c.type];
  }
  bump(c, F) {
    if (c.done) return false;
    const add = { kos: F.kos, wins: F.won ? 1 : 0, dmg: F.dmg, ults: F.ults, stylewin: F.won && F.style === c.style ? 1 : 0, stylekos: F.style === c.style ? F.kos : 0, mode: F.mode === c.mode ? 1 : 0 }[c.type];
    if (c.type === "combo") c.p = Math.max(c.p, F.combo);
    else if (c.type === "modes") { c.seen = c.seen || []; if (!c.seen.includes(F.mode)) c.seen.push(F.mode); c.p = c.seen.length; }
    else c.p += add || 0;
    if (c.p >= c.n) { c.p = c.n; c.done = true; return true; }
    return false;
  }

  // ---------------------------------------------------------------- after every fight
  matchStart() { const s = this.g.save.stats || {}; this.snap = { ults: s.ults || 0 }; this.gained = null; if (this.g.player) this.g.player.matchCombo = 0; }
  matchEnd(winner) {
    const g = this.g, M = g.mode, P = g.player; this.gained = null;
    if (!P || !M || M.training || M.freeRoam) return;
    const s = g.save.stats || {}, p = this.p, X = { lines: [], coins: 0, done: [], mastery: null, tierUp: [], ach: [] };
    const won = !!winner && (M.raid ? !winner.boss : M.teams ? winner.team === P.team : winner === P);
    const F = { won, kos: P.kills || 0, dmg: Math.round(P.dmgDone || 0), ults: Math.max(0, (s.ults || 0) - ((this.snap && this.snap.ults) || 0)), combo: P.matchCombo || 0, style: P.style, mode: M.online ? "online" : g.lastMode || "ffa" };
    // coins for the fight
    const c = Math.min(80, 10 + F.kos * 4 + (won ? 20 : 0)); X.coins += c; X.lines.push(["Fight", c]);
    // stats for achievements
    if (!p.styles.includes(F.style)) p.styles.push(F.style);
    if (!p.modes.includes(F.mode)) p.modes.push(F.mode);
    if (P.caps) p.flags = (p.flags || 0) + P.caps;
    // challenges
    const S = this.sets();
    for (const [kind, list] of [["daily", S.daily], ["weekly", S.weekly]]) for (const ch of list) if (this.bump(ch, F)) {
      const R = REWARD[kind]; X.coins += R.coins; p.trackPts += R.pts; X.done.push(`${kind === "daily" ? "Daily" : "Weekly"}: ${this.text(ch)}`); X.lines.push([kind === "daily" ? "Daily challenge" : "Weekly challenge", R.coins]);
      if (kind === "daily") p.dailiesDone = (p.dailiesDone || 0) + 1; else p.weekliesDone = (p.weekliesDone || 0) + 1;
    }
    // style mastery
    const before = this.masteryLv(F.style), mx = Math.min(200, 20 + F.kos * 10 + Math.floor(F.dmg / 25) + (won ? 30 : 0));
    p.mastery[F.style] = (p.mastery[F.style] || 0) + mx;
    const after = this.masteryLv(F.style); X.mastery = { style: F.style, gain: mx, before, after };
    for (let l = before + 1; l <= after; l++) { X.coins += 40 * l; X.lines.push([`Mastery ${l}`, 40 * l]); }
    // reward track
    const t0 = this.tier; p.trackPts += Math.floor(((g.levels.gained && g.levels.gained.total) || 60) / 3);
    this.addCoins(X.coins);
    for (let t = t0 + 1; t <= this.tier; t++) { const R = trackReward(t); this.addCoins(R.coins); X.tierUp.push(`Tier ${t}: ${R.title ? R.title.b + " " + R.title.name + " title + " : ""}${R.coins} coins`); }
    p.trackClaimed = this.tier;
    X.ach = this.checkAch();
    g.persist();
    this.gained = X;
    if (X.done.length) setTimeout(() => g.ui.toast("✓ " + X.done[0], "#7bff9a", 2.4), 900);
    if (after > before) setTimeout(() => g.ui.toast(`${this.styleName(F.style)} mastery ${after}!`, "#ffd23b", 2.4), 2200);
  }
  checkAch() {
    const p = this.p, A = { s: this.g.save.stats || {}, p, g: this.g, maxMastery: this.maxMastery, tier: this.tier }, got = [];
    for (const a of ACHIEVEMENTS) if (!p.ach.includes(a.id)) { let ok = false; try { ok = a.test(A); } catch (e) { ok = false; } if (ok) { p.ach.push(a.id); this.addCoins(a.coins); got.push(a); } }
    got.forEach((a, i) => setTimeout(() => this.g.ui.toast(`🏆 Achievement: ${a.name} (+${a.coins} coins)`, "#ffd23b", 2.6), 3200 + i * 2700));
    return got;
  }
  renderEnd(el) {
    if (!el) return; const X = this.gained;
    if (!X) { el.hidden = true; return; }
    const m = X.mastery, need = m ? mreq(m.after + 1) - mreq(m.after) : 0, into = m ? (this.p.mastery[m.style] || 0) - mreq(m.after) : 0;
    el.hidden = false;
    el.innerHTML = `<div class="pgh"><b>🪙 +${X.coins} coins</b><span>${this.coins} total</span></div>
      ${m ? `<div class="pgm"><span>${esc(this.styleName(m.style))} mastery ${m.after}${m.after >= MASTERY_MAX ? " (max)" : ""}</span><i><em style="width:${m.after >= MASTERY_MAX ? 100 : Math.round((into / need) * 100)}%"></em></i></div>` : ""}
      ${[...X.done.map((d) => "✓ " + d), ...X.tierUp.map((t) => "⬆ Track " + t), ...X.ach.map((a) => "🏆 " + a.name)].map((t) => `<div class="pgl">${esc(t)}</div>`).join("")}`;
  }

  // ---------------------------------------------------------------- shop + prestige
  buy(id) {
    const it = SHOP.find((x) => x.id === id), ci = COS_ITEMS.find((x) => x.sid === id), p = this.p, item = it || ci; if (!item || this.owns(id)) return;
    if (p.coins < item.price) { this.g.ui.toast(`Not enough coins yet (${item.price - p.coins} more)`, "#ff5a6e", 1.6); return; }
    p.coins -= item.price; p.owned.push(id); this.g.sfx.play("awaken");
    if (ci) { this.equip(ci.kind, ci.id); this.g.ui.toast(`Bought ${ci.icon} ${ci.name}! It's equipped (change it in the Locker).`, "#ffd23b", 2.8); }
    else this.g.ui.toast(`Bought the ${it.b} ${it.name} title! Pick it on the Fighting Styles page.`, "#ffd23b", 2.8);
    this.g.persist();
  }
  equip(kind, id) { const a = this.g.save.avatar || (this.g.save.avatar = {}); if (id) a[kind] = id; else delete a[kind]; this.g.persist(); }
  canPrestige() { return this.g.levels.lv >= 50 && this.p.prestige < 10; }
  prestige() {
    if (!this.canPrestige()) return; const g = this.g, p = this.p;
    g.save.unlockLv = Math.max(g.save.unlockLv || 0, g.levels.lv); p.prestige++; g.save.xp = 0; this.addCoins(1000);
    if (g.save.avatar) g.save.avatar.lv = 1;
    this.checkAch(); g.persist(); g.sfx.play("awaken"); g.fx.flash = 0.5; g.fx.flashColor = "#ffd23b";
    g.ui.toast(`PRESTIGE ${p.prestige}! ★ Back to level 1, and you keep everything you unlocked. +1000 coins`, "#ffd23b", 3.5);
  }

  // ---------------------------------------------------------------- the Progress screen
  render(el) {
    if (!el) return; const p = this.p, T = this.tab;
    this.checkAch(); const S = this.sets();
    const bar = (v, n) => `<i class="pbar"><em style="width:${Math.min(100, Math.round((v / n) * 100))}%"></em></i>`;
    const tabs = [["challenges", "📅 Challenges"], ["mastery", "⭐ Mastery"], ["shop", "🛒 Shop"], ["locker", "🎽 Locker"], ["ach", "🏆 Achievements"], ["track", "🎁 Reward Track"], ["prestige", "★ Prestige"]];
    let body = "";
    if (T === "challenges") {
      const d = new Date(), mid = new Date(d); mid.setHours(24, 0, 0, 0); const hrs = Math.ceil((mid - d) / 3600000);
      const row = (c, R) => `<div class="prow ${c.done ? "ok" : ""}"><div><b>${c.done ? "✓ " : ""}${esc(this.text(c))}</b><small>${c.type === "combo" ? (c.done ? "Done!" : `Best so far: ${c.p}`) : `${c.p} / ${c.n}`} · reward 🪙 ${R.coins} + ${R.pts} track points</small></div>${bar(c.p, c.n)}</div>`;
      body = `<h3>Daily <small>new ones in ${hrs}h</small></h3>${S.daily.map((c) => row(c, REWARD.daily)).join("")}<h3>Weekly <small>new ones every Monday</small></h3>${S.weekly.map((c) => row(c, REWARD.weekly)).join("")}`;
    } else if (T === "mastery") {
      const ids = this.g.pickStyles(true).sort((a, b) => (p.mastery[b] || 0) - (p.mastery[a] || 0));
      body = `<p class="pnote">Play a style to raise its mastery (up to ${MASTERY_MAX}). Every mastery level gives coins.</p><div class="pgrid">${ids.map((id) => { const lv = this.masteryLv(id), x = p.mastery[id] || 0, into = x - mreq(lv), need = mreq(lv + 1) - mreq(lv); return `<div class="pcard" style="border-left-color:${STYLES[id].color}"><b>${esc(STYLES[id].name)}</b><small>${"★".repeat(lv)}${"☆".repeat(MASTERY_MAX - lv)}</small>${lv >= MASTERY_MAX ? "<small>MAX</small>" : bar(into, need)}</div>`; }).join("")}</div>`;
    } else if (T === "shop") {
      const card = (sid, icon, name, desc, price) => { const own = this.owns(sid), can = p.coins >= price; return `<button class="btn pcard shop ${own ? "ok" : ""}" data-buy="${sid}" ${own ? "disabled" : ""}><b>${icon} ${esc(name)}</b>${desc ? `<small>${esc(desc)}</small>` : ""}<small style="${!own && !can ? "opacity:.55" : "color:var(--gold);opacity:1"}">${own ? "✓ Owned" : `🪙 ${price}`}</small></button>`; };
      body = `<p class="pnote">Spend coins you earn by playing. New cosmetics are equipped as soon as you buy them. Swap them in the 🎽 Locker.</p>` +
        Object.keys(KIND_NAME).map((k) => `<h3>${KIND_NAME[k]}</h3><div class="pgrid">${COS_ITEMS.filter((x) => x.kind === k && x.price > 0).map((x) => card(x.sid, x.icon, x.name, x.desc, x.price)).join("")}</div>`).join("") +
        `<h3>Titles</h3><div class="pgrid">${SHOP.map((it) => card(it.id, it.b, it.name, "", it.price)).join("")}</div>`;
    } else if (T === "locker") {
      const av = this.g.save.avatar || {};
      body = `<p class="pnote">Equip what you own. Other players see your aura, pet, KO effect, win banner and revolver skin online too.</p><button class="btn" data-preview style="margin-bottom:10px">👀 Preview on my fighter</button>` +
        Object.keys(KIND_NAME).map((k) => { const own = COS_ITEMS.filter((x) => x.kind === k && this.owns(x.sid)); return `<h3>${KIND_NAME[k]}</h3><div class="pgrid"><button class="btn pcard ${!av[k] ? "ok" : ""}" data-equip="${k}:"><b>🚫 None</b>${!av[k] ? "<small>Equipped</small>" : ""}</button>${own.map((x) => `<button class="btn pcard ${av[k] === x.id ? "ok" : ""}" data-equip="${k}:${x.id}"><b>${x.icon} ${esc(x.name)}</b><small>${av[k] === x.id ? "✓ Equipped" : "Equip"}</small></button>`).join("")}${own.length ? "" : `<small style="opacity:.6;align-self:center">Buy some in the 🛒 Shop</small>`}</div>`; }).join("");
    } else if (T === "ach") {
      body = `<p class="pnote">${p.ach.length} / ${ACHIEVEMENTS.length} unlocked</p><div class="pgrid">${ACHIEVEMENTS.map((a) => { const ok = p.ach.includes(a.id); return `<div class="pcard ${ok ? "ok" : "lock"}"><b>${ok ? "🏆" : "🔒"} ${esc(a.name)}</b><small>${esc(a.desc)} · 🪙 ${a.coins}</small></div>`; }).join("")}</div>`;
    } else if (T === "track") {
      const t = this.tier, into = p.trackPts - t * TIER_PTS;
      body = `<p class="pnote">Free for everyone. Earn track points from every fight and from challenges.</p><div class="prow"><div><b>Tier ${t} / ${TRACK_TIERS}</b><small>${t >= TRACK_TIERS ? "Track complete!" : `${into} / ${TIER_PTS} points to tier ${t + 1}`}</small></div>${bar(t >= TRACK_TIERS ? 1 : into, t >= TRACK_TIERS ? 1 : TIER_PTS)}</div>
        <div class="ptrack">${Array.from({ length: TRACK_TIERS }, (_, i) => { const n = i + 1, R = trackReward(n); return `<div class="tt ${n <= t ? "ok" : ""} ${R.title ? "big" : ""}"><b>${n}</b><small>${R.title ? R.title.b + " " + esc(R.title.name) : "🪙 " + R.coins}</small></div>`; }).join("")}</div>`;
    } else if (T === "prestige") {
      const lv = this.g.levels.lv;
      body = `<p class="pnote">At level 50 you can prestige: go back to level 1, get a ★ next to your level and 1000 coins. You <b>keep</b> everything you've unlocked.</p>
        <div class="prow"><div><b>Prestige ${p.prestige} ${"★".repeat(p.prestige)}</b><small>You're level ${lv}${lv < 50 ? ` · reach level 50 to prestige` : ""}</small></div></div>
        <button class="btn big ${this.canPrestige() ? "primary" : ""}" data-prestige ${this.canPrestige() ? "" : "disabled"}>${p.prestige >= 10 ? "Max prestige!" : "★ Prestige now"}</button>${this.confirmP ? `<div class="pnote" style="color:var(--gold)">Click again to confirm. Your level goes back to 1.</div>` : ""}`;
    }
    el.innerHTML = `<div class="ptop"><b class="coins">🪙 ${p.coins}</b>${p.prestige ? `<span>★${p.prestige}</span>` : ""}</div><div class="ptabs">${tabs.map(([k, n]) => `<button class="btn ${k === T ? "primary" : ""}" data-tab="${k}">${n}</button>`).join("")}</div><div class="pbody">${body}</div>`;
    el.onclick = (e) => {
      const t = e.target.closest("[data-tab]"), b = e.target.closest("[data-buy]"), pr = e.target.closest("[data-prestige]"), eq = e.target.closest("[data-equip]");
      if (eq) { const [k, id] = eq.dataset.equip.split(":"); this.equip(k, id || null); this.g.sfx.play("ui"); this.render(el); return; }
      if (e.target.closest("[data-preview]")) { this.g.ui.openAvatar(); return; }
      if (t) { this.tab = t.dataset.tab; this.confirmP = false; this.g.sfx.play("ui"); this.render(el); }
      if (b) { this.buy(b.dataset.buy); this.render(el); }
      if (pr && !pr.disabled) { if (!this.confirmP) this.confirmP = true; else { this.confirmP = false; this.prestige(); this.g.ui.refreshMe(); } this.render(el); }
    };
  }
}
