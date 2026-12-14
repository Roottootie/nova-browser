// Neon Battlegrounds — Story Mode: "The Blackout". 8 chapters with dialogue scenes. All original characters.
import { DIFFICULTY, randomAvatar, DEFAULT_AVATAR, STYLE_IDS } from "./config.js";
import { ARENA } from "./world.js";

const esc = (s) => String(s).replace(/[<>&]/g, "");
const AV = (o) => Object.assign({}, DEFAULT_AVATAR, o);
const CAST = {
  juno: { name: "Coach Juno", col: "#4ff0c8", av: AV({ build: "classic", hair: "ponytail", hairColor: "#1b1b22", shirtColor: "#1fa89a", shirt2: "#0f5c55", pants: "#1d2633", neon: "#4ff0c8", face: "focus", acc: "headband", accColor: "#4ff0c8", hat: "none" }) },
  kairo: { name: "Kairo", col: "#ff9fd0", av: AV({ build: "slim", hair: "spiky", hairColor: "#ff9fd0", shirtColor: "#2a2030", shirt2: "#ff9fd0", pants: "#1a1620", neon: "#ff9fd0", face: "smirk", acc: "scarf", accColor: "#ff9fd0", hat: "none" }) },
  null: { name: "Null", col: "#e8e8f0", av: AV({ build: "slim", hair: "none", hat: "none", face: "visor", shirtColor: "#e8e8f0", shirt2: "#14141a", pants: "#14141a", shoes: "#0a0a0e", neon: "#ffffff", acc: "cape", accColor: "#14141a", eyeColor: "#ffffff" }) },
  vex: { name: "Warden Vex", col: "#ff5a1f", av: AV({ build: "buff", face: "angry", hat: "helmet", hatColor: "#4a4a52", shirtColor: "#2a1a14", shirt2: "#ff5a1f", pants: "#1a1210", neon: "#ff5a1f", acc: "shoulderpads", accColor: "#4a4a52" }) },
  grunt: { name: "Static Grunt", col: "#c04bff" },
  narr: { name: "", col: "#9fb0c8" },
};
const staticAv = () => Object.assign(randomAvatar((Math.random() * 1e9) | 0), { neon: "#c04bff", shirtColor: "#1e1a26", shirt2: "#c04bff", face: "visor", hat: "none" });

// [speaker, line]. "you" = the player.
export const CHAPTERS = [
  { id: "c1", title: "First Spark", desc: "A sparring match with Coach Juno.",
    pre: [["narr", "Neonreach. A city that runs on light, and the brightest lights of all shine over the Battlegrounds."], ["juno", "So you're the new fighter everyone's talking about. Let's see what you've got."], ["juno", "Hands up. Show me your best combo. Don't hold back. I won't."], ["you", "Let's go."]],
    foes: [{ who: "juno", style: "tide", diff: "easy", hp: 100 }],
    post: [["juno", "Not bad, rookie. Not bad at all."], ["juno", "Keep that up and you'll be in the Neon Cup by spring. But first, someone wants to meet you…"]] },
  { id: "c2", title: "The Rival", desc: "Kairo has been top of the board for a year.",
    pre: [["kairo", "So you're Juno's new student? Cute."], ["kairo", "I've been number one here for a whole year. Nobody new takes my spot."], ["you", "Then I'll just have to take it."], ["kairo", "Ha! I like you. Let's dance."]],
    foes: [{ who: "kairo", style: "blade", diff: "normal", hp: 110 }],
    post: [["kairo", "…Okay. That was actually good."], ["kairo", "Don't let it go to your head. Next time, I win."], ["narr", "Just then, every light in the district flickers… and goes out."]] },
  { id: "c3", title: "Lights Out", desc: "Strange fighters are draining the city's lights.",
    pre: [["juno", "The lights! The whole east side just went dark!"], ["grunt", "Orders from Null. Drain the lights, and nobody gets in the way."], ["you", "Who's Null?"], ["grunt", "You'll never find out, kid. Get them!"]],
    foes: [{ who: "grunt", diff: "easy", hp: 55 }, { who: "grunt", diff: "easy", hp: 55 }, { who: "grunt", diff: "easy", hp: 55 }],
    post: [["grunt", "Ugh… Null's gonna hear about this…"], ["juno", "They were pulling power straight out of the light towers. This is bad."], ["juno", "The main tower is next. We have to protect it!"]] },
  { id: "c4", title: "Hold the Light", desc: "Survive 45 seconds while Juno reboots the tower.", survive: 45,
    pre: [["juno", "The Static are swarming the main tower. If it goes out, the whole city goes dark."], ["juno", "Hold them off for 45 seconds while I reboot the power!"], ["you", "Got it. Nobody touches the tower."]],
    post: [["juno", "Power's back! You did it!"], ["kairo", "Not bad. But you missed the fun part. I followed one of them."], ["kairo", "They're hiding at the old rail yard. Want to go crash their party?"]] },
  { id: "c5", title: "Unlikely Team", desc: "Team up with Kairo against the Static Lieutenants.",
    pre: [["kairo", "Just so we're clear, this doesn't make us friends."], ["you", "Sure it doesn't."], ["narr", "Three Static Lieutenants step out of the shadows."], ["kairo", "You take the left. I'll take… uh, everything else."]],
    allies: [{ who: "kairo", style: "blade", diff: "normal" }],
    foes: [{ who: "grunt", name: "Static Lieutenant", diff: "normal", hp: 95 }, { who: "grunt", name: "Static Lieutenant", diff: "normal", hp: 95 }, { who: "grunt", name: "Static Lieutenant", diff: "normal", hp: 95 }],
    post: [["kairo", "Okay. Maybe we make a good team."], ["narr", "High on a rooftop, a figure in a blank white mask is watching."], ["null", "Interesting. You have a bright spark. I wonder what it looks like… copied."]] },
  { id: "c6", title: "Copycat", desc: "Null sends a shadow that copies your every move.",
    pre: [["null", "I am Null. I take what others have."], ["null", "Your style. Your moves. Your light. Let me show you."], ["narr", "A shadow peels off the wall and takes your exact shape."], ["you", "That's… me?"]],
    foes: [{ mirror: true, name: "Null's Echo", diff: "normal", hp: 120 }],
    post: [["null", "Hmm. Even a perfect copy can't beat the original. Not yet."], ["null", "Come to the Storm Gate, little spark. My Warden is waiting."], ["juno", "The Storm Gate is where all of the city's light comes from. If Null controls it…"]] },
  { id: "c7", title: "The Warden", desc: "Warden Vex guards the Storm Gate. Boss fight!", boss: true,
    pre: [["vex", "None shall pass the Storm Gate."], ["vex", "Null promised me a city of my own. You won't take it from me."], ["kairo", "He's huge. You've got this, right?"], ["you", "Only one way to find out."]],
    allies: [{ who: "kairo", style: "blade", diff: "normal" }],
    foes: [{ who: "vex", style: "magma", diff: "hard", asc: 1, boss: true, hp: 340, scale: 1.7, dmg: 0.7 }],
    mid: [["vex", "You… are stronger than he said!"]],
    post: [["vex", "The gate… is open. Null is… inside…"], ["juno", "This is it. The final fight. Kairo and I are coming with you."], ["kairo", "Yeah. Nobody leaves us out of the finale."]] },
  { id: "c8", title: "Unplugged", desc: "The final battle against Null.", boss: true,
    pre: [["null", "You came all this way. For what? Some lights?"], ["you", "For the city. Turn them back on."], ["null", "I was a champion once. Then I lost, and the lights moved on to someone else."], ["null", "So now I keep them. ALL of them."], ["juno", "Everyone together! Let's end this!"]],
    allies: [{ who: "juno", style: "tide", diff: "normal" }, { who: "kairo", style: "blade", diff: "normal" }],
    foes: [{ who: "null", style: "chrono", diff: "hard", asc: 2, boss: true, hp: 650, scale: 1.9, dmg: 0.8 }],
    mid: [["null", "Enough! I'll unplug you myself!"]],
    post: [["null", "…The lights. They're so bright."], ["null", "I forgot what it felt like… to fight just for fun."], ["you", "The Battlegrounds will always have a spot for you. Rematch anytime."], ["kairo", "After me. I called dibs."], ["narr", "One by one, the lights of Neonreach flicker back on, brighter than ever."], ["narr", "STORY COMPLETE! Thanks for playing. You earned the 💡 Lightbringer title."]] },
];

export class Story {
  constructor(g) {
    this.g = g; this.cur = 0;
    const d = document.createElement("div"); d.id = "storyDlg"; d.hidden = true;
    d.innerHTML = `<div class="box"><div class="who"></div><div class="txt"></div><div class="foot"><span>Click or Space to continue</span><button class="btn skip">Skip ▶▶</button></div></div>`;
    document.body.appendChild(d); this.dlg = d;
    const say = document.createElement("div"); say.id = "storySay"; say.hidden = true; document.body.appendChild(say); this.sayEl = say;
    const st = document.createElement("style");
    st.textContent = `#storyDlg{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;padding:0 16px 34px;background:linear-gradient(transparent 45%,rgba(4,6,14,.75));cursor:pointer}
#storyDlg[hidden],#storySay[hidden]{display:none}
#storyDlg .box{width:min(760px,100%);background:rgba(10,12,24,.94);border:1px solid rgba(255,255,255,.14);border-left:5px solid var(--sc,#4ff0c8);border-radius:14px;padding:16px 20px 12px;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#storyDlg .who{font-weight:800;font-size:15px;letter-spacing:.06em;text-transform:uppercase;color:var(--sc,#4ff0c8);min-height:18px;margin-bottom:6px}
#storyDlg .txt{font-size:19px;line-height:1.45;color:#eef2ff;min-height:56px}
#storyDlg .txt.narr{font-style:italic;color:#b8c4dc}
#storyDlg .foot{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;opacity:.65}
#storyDlg .skip{padding:5px 12px;font-size:12px}
#storySay{position:fixed;left:50%;transform:translateX(-50%);bottom:170px;z-index:40;background:rgba(10,12,24,.88);border-left:4px solid var(--sc,#fff);border-radius:10px;padding:8px 14px;font-size:16px;color:#eef2ff;max-width:min(620px,90vw);pointer-events:none}
#storySay b{color:var(--sc,#fff);margin-right:8px}
#story .slist{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
#story .ch{text-align:left;padding:13px 14px;display:flex;flex-direction:column;gap:4px}
#story .ch b{font-size:15.5px} #story .ch small{opacity:.75;font-size:12.5px;line-height:1.35} #story .ch i{font-style:normal;font-size:11.5px;letter-spacing:.08em;opacity:.7}
#story .ch.done{border-left:4px solid #7bff9a} #story .ch.open{border-left:4px solid #ffd23b} #story .ch.locked{opacity:.45;cursor:default}`;
    document.head.appendChild(st);
    d.addEventListener("click", (e) => { if (e.target.closest(".skip")) this.finishDlg(); else this.advance(); });
    window.addEventListener("keydown", (e) => {
      if (this.dlg.hidden) return;
      if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") this.advance(); else if (e.code === "Escape") this.finishDlg(); else return;
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
  }
  get save() { const s = this.g.save; if (!s.story || !Array.isArray(s.story.done)) s.story = { done: [] }; return s.story; }
  isDone(i) { return this.save.done.includes(CHAPTERS[i].id); }
  isOpen(i) { return i === 0 || this.isDone(i - 1); }

  // ------------------------------------------------ chapter list
  renderMenu(el) {
    if (!el) return;
    const done = this.save.done.length;
    el.innerHTML = `<div style="grid-column:1/-1;opacity:.8;margin-bottom:2px">The Blackout · ${done}/${CHAPTERS.length} chapters cleared</div>` + CHAPTERS.map((c, i) => {
      const st = this.isDone(i) ? "done" : this.isOpen(i) ? "open" : "locked";
      return `<button class="btn ch ${st}" data-ch="${i}" ${st === "locked" ? "disabled" : ""}><i>CHAPTER ${i + 1}${st === "done" ? " · ✓ CLEARED" : st === "open" ? " · ▶ PLAY" : " · 🔒"}</i><b>${c.title}</b><small>${st === "locked" ? "Clear the chapter before to unlock" : c.desc}</small></button>`;
    }).join("");
    el.onclick = (e) => { const b = e.target.closest("[data-ch]"); if (!b || b.disabled) return; this.g.sfx.play("ui"); this.play(+b.dataset.ch, true); };
  }
  play(i, withIntro) {
    this.cur = i; const c = CHAPTERS[i];
    const go = () => { this.g.startMatch("story"); this.g.maybeTips && this.g.maybeTips(); };
    if (withIntro) this.dialog([["narr", `Chapter ${i + 1}: ${c.title}`], ...c.pre], go); else go();
  }
  // the "Play again" button on the results screen
  again() {
    const M = this.g.mode;
    if (M && M.won) { if (this.cur + 1 < CHAPTERS.length) this.play(this.cur + 1, true); else { this.g.toMenu(); this.g.ui.nav("story"); } }
    else this.play(this.cur, false);
  }

  // ------------------------------------------------ dialogue
  dialog(lines, done) { this.lines = lines; this.li = -1; this.onDone = done; this.dlg.hidden = false; this.g.unlockMouse && this.g.unlockMouse(); this.advance(); }
  advance() {
    if (this.typing) { clearInterval(this.typing); this.typing = null; this.dlg.querySelector(".txt").textContent = this.full; return; }
    this.li++; if (this.li >= this.lines.length) return this.finishDlg();
    const [spk, text] = this.lines[this.li], who = this.speaker(spk), box = this.dlg.querySelector(".box"), tx = this.dlg.querySelector(".txt");
    box.style.setProperty("--sc", who.col); this.dlg.querySelector(".who").textContent = who.name; tx.className = "txt" + (spk === "narr" ? " narr" : "");
    this.full = text; let n = 0; tx.textContent = "";
    this.typing = setInterval(() => { n += 2; tx.textContent = text.slice(0, n); if (n >= text.length) { clearInterval(this.typing); this.typing = null; } }, 18);
    this.g.sfx && this.g.sfx.play("click");
  }
  finishDlg() { if (this.typing) { clearInterval(this.typing); this.typing = null; } if (this.dlg.hidden) return; this.dlg.hidden = true; const f = this.onDone; this.onDone = null; if (f) f(); }
  speaker(k) { if (k === "you") { const P = this.g.player; return { name: this.g.playerName ? this.g.playerName() : "You", col: (P && P.S.color) || "#ffd23b" }; } return CAST[k] || CAST.narr; }
  say(spk, text) {
    const who = this.speaker(spk), el = this.sayEl; el.style.setProperty("--sc", who.col); el.innerHTML = `<b>${esc(who.name)}</b>${esc(text)}`; el.hidden = false;
    clearTimeout(this.sayT); this.sayT = setTimeout(() => (el.hidden = true), 3800);
  }
  clear() { this.sayEl.hidden = true; clearTimeout(this.sayT); }

  // ------------------------------------------------ the fight
  mode() {
    const i = this.cur, c = CHAPTERS[i], K = { easy: 0.7, normal: 1, hard: 1.4 }[this.g.save.diff] || 1;
    return { name: `Story · Ch.${i + 1}: ${c.title}`, story: true, respawn: true, lives: 3, K, timeLeft: 1e9, specT: 6, enraged: false,
      tick: (dt) => this.tick(dt), onKO: (f, k) => this.onKO(f, k),
      endTitle: () => (this.g.mode.won ? `Chapter ${i + 1} complete! ✓` : `Chapter ${i + 1} failed. Try again!`) };
  }
  mk(spec, team, i, n) {
    const G = this.g, P = G.player, c = CAST[spec.who] || {}, K = G.mode.K;
    const style = spec.mirror ? P.style : spec.style || STYLE_IDS[(Math.random() * 5) | 0];
    const av = spec.mirror ? Object.assign({}, DEFAULT_AVATAR, G.save.avatar || {}, { shirtColor: "#e8e8f0", shirt2: "#14141a", pants: "#14141a", neon: "#ffffff", eyeColor: "#ffffff", face: "visor" }) : c.av ? Object.assign({}, c.av) : staticAv();
    const diff = team === "boss" && G.save.diff === "easy" && spec.diff === "hard" ? "normal" : spec.diff;
    const f = G.addFighter({ name: spec.name || c.name || "Fighter", style, asc: spec.mirror ? P.asc : spec.asc || 0, avatar: av, bot: DIFFICULTY[diff], diff, team, boss: !!spec.boss, noRespawn: team === "boss" }, i, n);
    if (spec.hp) f.maxHp = f.hp = Math.round(spec.hp * (team === "boss" ? K : 1));
    if (spec.scale) f.av.root.scale.setScalar(spec.scale);
    if (spec.dmg) f.bossDmg = spec.dmg * K;
    if (team === "boss") { f.storyFoe = true; f.pos.copy(G.world.flatSpot(P.pos.x + 26 + i * 3, P.pos.z + (i - (n - 1) / 2) * 8, 6)); f.faceTo(P.pos); }
    else { f.pos.copy(G.world.flatSpot(P.pos.x - 4, P.pos.z + (i ? -6 : 6), 4)); f.faceTo(P.pos.clone().setX(P.pos.x + 30)); }
    return f;
  }
  setup() {
    const G = this.g, M = G.mode, c = CHAPTERS[this.cur], P = G.player;
    P.team = "heroes"; P.pos.copy(G.world.flatSpot(ARENA.x - 12, ARENA.z, 8));
    (c.allies || []).forEach((a, i) => this.mk(a, "heroes", i, 2));
    (c.foes || []).forEach((f, i, all) => { const x = this.mk(f, "boss", i, all.length); if (f.boss) M.boss = x; });
    if (c.survive) { M.surviveT = c.survive; M.spawnT = 0.5; }
    P.faceTo(P.pos.clone().setX(P.pos.x + 30)); G.ctl.yaw = P.yaw;
    if (M.boss) setTimeout(() => G.state === "play" && G.mode.boss && G.extras.bossIntro(G.mode.boss), 80);
  }
  tick(dt) {
    const G = this.g, M = G.mode, P = G.player, c = CHAPTERS[this.cur]; if (G.state !== "play" || M.done) return;
    if (M.overT > 0) { M.overT -= dt; if (M.overT <= 0) { M.done = true; G.endMatch(G.fighters.find((f) => f.storyFoe) || P); const b = document.querySelector('#end [data-a="again"]'); if (b) b.textContent = "Try again"; } return; }
    for (const f of G.fighters) if (f.storyFoe && f.ko && f.koT > 4 && f !== M.boss) { G.dropFighter(f); break; } // clear the beaten
    const hearts = "❤".repeat(Math.max(0, M.lives));
    if (c.survive) {
      M.surviveT -= dt; M.spawnT -= dt;
      const alive = G.fighters.filter((f) => f.storyFoe && !f.ko).length;
      if (M.spawnT <= 0 && alive < 4 && M.surviveT > 3) {
        M.spawnT = 5.5; const n = Math.min(2, 4 - alive);
        for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, f = this.mk({ who: "grunt", diff: M.surviveT < 20 ? "normal" : "easy", hp: 45 }, "boss", k, n); f.pos.copy(G.world.flatSpot(P.pos.x + Math.cos(a) * 34, P.pos.z + Math.sin(a) * 34, 4)); f.faceTo(P.pos); G.fx.beam(f.pos, 0xc04bff, { r: 3, height: 120, dur: 0.6 }); }
      }
      M.name = `Story · Hold the Light · ${Math.max(0, Math.ceil(M.surviveT))}s left · ${hearts}`;
      if (M.surviveT <= 0) this.win(null);
      return;
    }
    M.name = `Story · Ch.${this.cur + 1}: ${c.title} · ${hearts}`;
    if (M.boss && !M.boss.ko) {
      G.raidTick(dt); // big boss attacks, enrage and minions
      if (c.mid && !M.midSaid && M.boss.hp < M.boss.maxHp * 0.5) { M.midSaid = true; c.mid.forEach(([s, t], k) => setTimeout(() => G.state === "play" && this.say(s, t), k * 3500)); }
    }
  }
  onKO(f, killer) {
    const G = this.g, M = G.mode, P = G.player, c = CHAPTERS[this.cur]; if (M.done) return;
    if (f === P) { M.lives--; if (M.lives <= 0) { P.noRespawn = true; M.overT = 2.5; } else G.ui.toast(`${M.lives} ${M.lives === 1 ? "life" : "lives"} left`, "#ff5a6e", 1.6); return; }
    if (!f.storyFoe || c.survive) return;
    const won = M.boss ? f === M.boss : G.fighters.filter((x) => x.storyFoe && !x.ko).length === 0;
    if (won) this.win(f);
  }
  win(lastKO) {
    const G = this.g, M = G.mode, P = G.player, c = CHAPTERS[this.cur]; if (M.done) return;
    M.done = true; M.won = true;
    const first = !this.save.done.includes(c.id); if (first) { this.save.done.push(c.id); M.storyXP = 100 + this.cur * 25; G.persist(); }
    const slow = lastKO ? G.finalKO(lastKO, P) : false;
    setTimeout(() => {
      G.endMatch(P);
      const again = document.querySelector('#end [data-a="again"]'); if (again) again.textContent = this.cur + 1 < CHAPTERS.length ? "Next chapter ▶" : "Story menu";
      setTimeout(() => this.dialog(c.post, () => {}), 500);
    }, slow ? 2700 : 1200);
  }
}
