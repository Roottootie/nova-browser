// Levels & XP: every finished fight gives XP; levelling up unlocks new trails, emotes and titles.
// Nothing that was already free gets locked: rewards are all new things.
export const LEVEL_MAX = 100;
export const xpNeed = (lv) => 80 + 30 * (lv - 1); // XP to go from lv to lv + 1

export function levelInfo(xp) {
  let lv = 1, left = Math.max(0, Math.floor(xp || 0));
  while (lv < LEVEL_MAX && left >= xpNeed(lv)) { left -= xpNeed(lv); lv++; }
  return { lv, into: left, need: lv >= LEVEL_MAX ? 0 : xpNeed(lv) };
}
export const levelColor = (lv) => (lv >= 75 ? "#ffd23b" : lv >= 50 ? "#c07bff" : lv >= 25 ? "#3bb8ff" : lv >= 10 ? "#5be37d" : "#b9b6d6");

// what each level unlocks
export const REWARDS = [
  { lv: 2, kind: "emote", id: "bow", name: "Bow" },
  { lv: 4, kind: "trail", id: "comet", name: "Comet trail" },
  { lv: 6, kind: "emote", id: "shadowbox", name: "Shadowbox" },
  { lv: 8, kind: "trail", id: "embers", name: "Embers trail" },
  { lv: 10, kind: "title", id: "veteran", name: "Veteran title" },
  { lv: 12, kind: "emote", id: "robot", name: "Robot" },
  { lv: 15, kind: "trail", id: "aurora", name: "Aurora trail" },
  { lv: 18, kind: "emote", id: "cheer", name: "Cheer" },
  { lv: 22, kind: "trail", id: "galaxy", name: "Galaxy trail" },
  { lv: 25, kind: "title", id: "elite", name: "Elite title" },
  { lv: 28, kind: "emote", id: "breakdance", name: "Breakdance" },
  { lv: 34, kind: "trail", id: "storm", name: "Storm trail" },
  { lv: 40, kind: "emote", id: "meditate", name: "Meditate" },
  { lv: 46, kind: "trail", id: "dragon", name: "Dragon trail" },
  { lv: 50, kind: "title", id: "master", name: "Master title" },
  { lv: 60, kind: "emote", id: "throne", name: "Throne" },
  { lv: 75, kind: "trail", id: "legend", name: "Legend trail" },
  { lv: 100, kind: "title", id: "legendary", name: "Legendary title" },
];
const lockLv = (kind, id) => { const r = REWARDS.find((x) => x.kind === kind && x.id === id); return r ? r.lv : 0; };
export const trailLevel = (id) => lockLv("trail", id);
export const emoteLevel = (id) => lockLv("emote", id);
export const titleLevel = (id) => lockLv("title", id);

export class Levels {
  constructor(g) { this.g = g; if (typeof g.save.xp !== "number") g.save.xp = 0; }
  get info() { return levelInfo(this.g.save.xp); }
  get lv() { return this.info.lv; }
  get best() { return Math.max(this.lv, this.g.save.unlockLv || 0); } // prestige keeps what you unlocked
  has(kind, id) { const need = lockLv(kind, id); return !need || this.best >= need; }

  // remember where the stats were when the fight started, to see what happened in it
  matchStart() { const s = this.g.save.stats || {}; this.snap = { ults: s.ults || 0, cups: s.cups || 0 }; this.gained = null; }

  // the fight is over: add it up
  matchEnd(winner) {
    const g = this.g, M = g.mode, P = g.player; this.gained = null;
    if (!P || !M || M.training || M.roam || M.photoOnly) return null;
    const s = g.save.stats || {}, snap = this.snap || { ults: s.ults || 0, cups: s.cups || 0 };
    const lines = [["Finished the fight", 25]];
    if (P.kills) lines.push([`KOs ×${P.kills}`, P.kills * 12]);
    const dmg = Math.round(P.dmgDone || 0); if (dmg >= 10) lines.push([`Damage ${dmg}`, Math.min(80, Math.floor(dmg / 10))]);
    const ults = (s.ults || 0) - snap.ults; if (ults > 0) lines.push([`Ultimates ×${ults}`, ults * 10]);
    const won = winner && (M.raid ? !winner.boss : M.teams ? winner.team === P.team : winner.isPlayer);
    if (won && !M.survival) lines.push([M.raid ? "Boss defeated" : "Victory", M.raid ? 80 : 40]);
    if (M.survival) { const w = Math.max(0, (M.wave || 1) - 1); if (w) lines.push([`Waves survived ×${w}`, w * 8]); }
    if (M.online) lines.push(["Online fight", 15]);
    if (M.storyXP) lines.push(["Story chapter cleared", M.storyXP]);
    if ((s.cups || 0) > snap.cups) lines.push(["Tournament won", 120]);
    let total = lines.reduce((a, l) => a + l[1], 0); total = Math.min(450, total);
    const before = this.info, newXp = g.save.xp + total; g.save.xp = newXp;
    const after = levelInfo(newXp), unlocked = REWARDS.filter((r) => r.lv > before.lv && r.lv <= after.lv);
    if (after.lv !== before.lv && g.save.avatar) g.save.avatar.lv = after.lv; // others see your level online
    g.persist();
    this.gained = { lines, total, before, after, unlocked };
    if (after.lv > before.lv) setTimeout(() => { g.ui.toast(`LEVEL UP! Level ${after.lv}`, "#ffd23b", 3); g.sfx.play("awaken"); }, 600);
    return this.gained;
  }

  // the XP box on the results screen (the bar fills up)
  renderEnd(el) {
    if (!el) return; const x = this.gained;
    if (!x) { el.hidden = true; return; }
    el.hidden = false;
    const pct = (i) => (i.need ? Math.round((i.into / i.need) * 100) : 100);
    const levelled = x.after.lv > x.before.lv;
    el.innerHTML = `<div class="xph"><b style="color:${levelColor(x.after.lv)}">Level ${x.after.lv}</b><span>+${x.total} XP</span></div>
      <div class="xpbar"><i style="width:${levelled ? 0 : pct(x.before)}%"></i></div>
      <div class="xpl">${x.lines.map(([n, v]) => `<span>${n} <b>+${v}</b></span>`).join("")}</div>
      ${levelled ? `<div class="xpup">⬆ LEVEL UP! ${x.before.lv} → ${x.after.lv}${x.unlocked.length ? " · Unlocked: " + x.unlocked.map((r) => r.name).join(", ") : ""}</div>` : ""}
      <div class="xpn">${x.after.need ? `${x.after.into} / ${x.after.need} XP to level ${x.after.lv + 1}` : "Max level!"}</div>`;
    const bar = el.querySelector(".xpbar i"); requestAnimationFrame(() => setTimeout(() => { bar.style.width = pct(x.after) + "%"; }, 120));
  }

  // the list of everything levels unlock (Fighting Styles page)
  renderRoad(el) {
    if (!el) return; const i = this.info;
    el.innerHTML = `<div class="lbl" style="margin:12px 0 6px">Level ${i.lv} <small style="opacity:.7;font-weight:500">— ${i.need ? `${i.into} / ${i.need} XP to level ${i.lv + 1}` : "max level"} · earn XP by finishing fights</small></div>
      <div class="xpbar" style="margin-bottom:8px"><i style="width:${i.need ? Math.round((i.into / i.need) * 100) : 100}%"></i></div>
      <div class="road">${REWARDS.map((r) => `<span class="rw ${i.lv >= r.lv ? "got" : ""}"><b>Lv ${r.lv}</b> ${r.name}</span>`).join("")}</div>`;
  }
}
