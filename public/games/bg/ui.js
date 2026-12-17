// Neon Battlegrounds — menus, avatar creator, settings and HUD.
import * as THREE from "three";
import { EMOTES } from "./avatar.js";
import { emoteLevel, trailLevel, levelColor } from "./levels.js";
import { STYLES, STYLE_IDS, AV, GRAPHICS, CREDITS, randomAvatar, ASCENSIONS, ASCENSIONS2, ASCENSIONS3, ASTRAL_REQ, styleDef } from "./config.js";
import { applyColourblind } from "./polish.js";
import { MOON, BH, EARTH_C, SPACE_Y, CITY } from "./space.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const _p = new THREE.Vector3();

export class UI {
  constructor(game) {
    this.g = game; this.cur = null; this.prev = "menu";
    this.toastT = 0; this.dmgs = []; this.plates = new Map(); this.feedItems = [];
    document.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]"); if (go) { this.g.sfx.init(); this.g.sfx.play("ui"); this.nav(go.dataset.go); }
      const st = e.target.closest("[data-start]"); if (st) { this.g.sfx.init(); this.g.startMatch(st.dataset.start); this.g.maybeTips(); }
      if (e.target.closest("#tips [data-a=tipsok]")) this.g.closeTips();
      const sp = e.target.closest("#spec [data-spec]"); if (sp) this.g.specCycle(+sp.dataset.spec);
    });
    $("#pause").addEventListener("click", (e) => { const a = e.target.closest("[data-a]"); if (!a) return; if (a.dataset.a === "resume") this.g.resume(); if (a.dataset.a === "photo") this.g.modes.enterPhoto(); if (a.dataset.a === "quit") this.g.toMenu(); });
    $("#end").addEventListener("click", (e) => { const a = e.target.closest("[data-a]"); if (!a) return; if (a.dataset.a === "replay") { this.g.killcam.replay(); return; } if (a.dataset.a === "again") { if (this.g.lastMode === "story") this.g.story.again(); else if (this.g.lastMode === "tourney") { this.g.toMenu(); this.nav("tourney"); } else this.g.startMatch(this.g.lastMode || "ffa"); } if (a.dataset.a === "quit") this.g.toMenu(); });
    $(".credits").innerHTML = CREDITS.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("");
    this.buildSetup(); this.buildSettings(); this.buildAvatarEditor(); this.musicLock();
    $("#tourney").addEventListener("click", (e) => { const b = e.target.closest("[data-tgo]"); if (!b) return; this.g.sfx.init(); if (b.dataset.tgo === "fight") this.g.startMatch("tourney"); else { this.g.fun.newTourney(); this.g.fun.renderTourney(); } });
    // codes (Styles page)
    const rc = $("#styles .rcode"), redeem = () => { const r = this.g.redeemCode(rc.value); const m = $("#styles .rmsg"); m.textContent = r.msg; m.classList.toggle("err", !r.ok); this.g.sfx.play(r.ok ? "awaken" : "uiback"); if (r.ok) { rc.value = ""; this.renderStyles($("#styles .full"), false); this.g.fun.renderTitles($("#styles .titles")); this.refreshMe(); } };
    rc.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") redeem(); });
    $("#styles [data-redeem]").addEventListener("click", redeem);
  }

  nav(id) {
    if (id === "back") id = this.g.state === "paused" ? "pause" : "menu";
    if (id === "training") { this.g.startMatch("training"); this.g.maybeTips(); return; }
    if (id === "roam") { this.g.startMatch("roam"); return; }
    if (id === "raid") { this.g.startMatch("raid"); return; }
    if (id === "survival") { this.g.startMatch("survival"); return; }
    if (id === "modes") this.g.modes2.renderMenu($("#modes .mgrid"));
    if (id === "story") this.g.story.renderMenu($("#story .slist"));
    if (id === "progress") this.g.progress.render($("#progress .pwrap"));
    if (id === "avatar") { this.openAvatar(); return; }
    if (id === "setup") this.buildSetup();
    if (id === "online") this.buildOnline();
    if (id === "styles") { this.renderStyles($("#styles .full"), false); $("#styles .rmsg").textContent = ""; this.g.fun.renderSkins($("#styles .skins")); this.g.modes.renderVictory($("#styles .victory")); this.g.fun.renderTitles($("#styles .titles")); this.g.levels.renderRoad($("#styles .levels")); this.g.feel.renderLoadout($("#styles .loadout")); }
    if (id === "tourney") this.g.fun.openTourney();
    if (id === "music") { if (!this.musicLock()) return; this.g.musicUI.open(); }
    if (this.cur === "music" && id !== "music") this.g.musicUI.close();
    if (id === "menu") this.refreshMe();
    this.show(id);
  }

  show(id) {
    for (const s of ["loading", "menu", "setup", "online", "styles", "avatar", "settings", "controls", "credits", "pause", "end", "tourney", "music", "modes", "story", "progress"]) $("#" + s).hidden = s !== id;
    this.cur = id;
  }
  hideAll() { if (this.cur === "music") this.g.musicUI.close(); this.show(null); }
  // the 🎵 Music screen is a secret until the code is used
  musicLock() { const on = (this.g.save.secrets || []).includes("music"); document.querySelectorAll('[data-go="music"]').forEach((b) => (b.hidden = !on)); return on; }
  renderMusic() { if (this.g.musicUI && this.cur === "music") this.g.musicUI.renderMine(); }

  refreshMe() {
    const g = this.g, s = styleDef(g.save.style, g.ascOn(g.save.style));
    $("#menu .me .sw").style.background = s.color; $("#menu .me .sw").style.boxShadow = `0 0 14px ${s.color}`;
    $("#menu .me .nm").textContent = g.playerName();
    { const L = g.levels.info, lvEl = $("#menu .me .lvl") || (() => { const x = document.createElement("div"); x.className = "lvl"; $("#menu .me .st").after(x); return x; })();
      const PR = g.progress ? g.progress.p : { prestige: 0, coins: 0 };
      lvEl.innerHTML = `<b style="color:${levelColor(L.lv)}">${PR.prestige ? `<span style="color:#ffd23b">★${PR.prestige}</span> ` : ""}Lv ${L.lv}</b><span class="coins" style="margin-left:auto;font-weight:700;color:#ffd23b">🪙 ${PR.coins}</span><i><em style="width:${L.need ? Math.round((L.into / L.need) * 100) : 100}%"></em></i>`; }
    $("#menu .me .st").textContent = s.name + " · " + s.tag;
  }

  renderStyles(el, mini) {
    const st3 = (id) => ASCENSIONS3[id] || null;
    const g = this.g;
    const tasks = (list, prog, color, note) => list.map((t) => { const v = Math.min(t.n, prog[t.k] || 0); return `<div class="tk"><span>${esc(t.l)}</span><em>${v.toLocaleString()} / ${t.n.toLocaleString()}</em><i><u style="width:${(v / t.n) * 100}%"></u></i></div>`; }).join("") + (note ? `<p class="tn">${note}</p>` : "");
    const cards = g.pickStyles(true).map((id) => {
      const A = ASCENSIONS[id], A2 = ASCENSIONS2[id], A3f = st3(id), st = g.ascState(id), lvl = g.ascOn(id), s = styleDef(id, lvl);
      let asc = "";
      if (A && !mini) {
        if (!st.done && !st.done3) asc = `<div class="asc locked" style="--ac:${A.color}"><div class="ah"><span>🔒 Ascension I: <b>${esc(A.name)}</b></span></div><p>${esc(A.tag)}</p>${tasks(A.task, st.p, A.color, "KO tasks count in Play vs Bots and Online.")}</div>`;
        else {
          const lockedF = (v) => (v === 1 && !st.done) || (v === 2 && !st.done2);
          const list = [[0, "Base"], [1, (st.done ? "" : "🔒 ") + A.name], [2, (st.done2 ? "" : "🔒 ") + A2.name]]; if (A3f && st.done3) list.push([3, "✦ " + A3f.name]);
          const forms = list.map(([v, n]) => `<span class="fm ${lvl === v ? "on" : ""} ${lockedF(v) ? "lk" : ""} ${v === 3 ? "a3" : ""}" role="button" data-form="${id}:${v}" ${v === 3 ? `style="--a3:${A3f.color}"` : ""}>${esc(n)}</span>`).join("");
          asc = `<div class="asc" style="--ac:${lvl === 3 ? A3f.color : lvl === 2 ? A2.color : A.color}"><div class="ah"><span>★ Form</span></div><div class="forms">${forms}</div>`
            + (!st.done2 && st.done ? `<div class="a2"><div class="ah"><span>🔒 Ascension II: <b style="color:${A2.color}">${esc(A2.name)}</b></span></div><p>${esc(A2.tag)}</p>${tasks(A2.task, st.p2, A2.color, "Do these while playing as " + esc(A.name) + ".")}</div>` : "") + `</div>`;
        }
      }
      if (!A && A3f && st.done3 && !mini) { // a style whose only Ascension comes from a code (Umbra)
        const forms = [[0, "Base"], [3, "✦ " + A3f.name]].map(([v, n]) => `<span class="fm ${lvl === v ? "on" : ""} ${v === 3 ? "a3" : ""}" role="button" data-form="${id}:${v}" ${v === 3 ? `style="--a3:${A3f.color}"` : ""}>${esc(n)}</span>`).join("");
        asc = `<div class="asc" style="--ac:${A3f.color}"><div class="ah"><span>★ Form</span></div><div class="forms">${forms}</div></div>`;
      }
      const formTag = !A && lvl === 3 ? "Ascension" : lvl === 3 ? "Ascension III" : lvl === 2 ? "Ascension II" : lvl === 1 ? "Ascended" : "";
      return `<button class="scard ${g.save.style === id ? "sel" : ""} ${lvl ? "ascended" : ""}" data-style="${id}" style="--c:${s.color}">
        <h3>${esc(s.name)}${lvl ? ` <small>${esc(STYLES[id].name)} · ${formTag}</small>` : ""}</h3><p>${esc(s.tag)}</p>
        ${mini ? "" : `<ol>${s.moves.map((m, i) => `<li><b>${i + 1}</b>${esc(m.name)}<span>${esc(m.desc)}</span></li>`).join("")}</ol>
        <div class="aw"><b>Passive:</b> ${esc(s.passive)}</div>
        <div class="aw"><b>Awakening — ${esc(s.awaken.name)}:</b> ${esc(s.awaken.desc)}</div>
        ${s.awakeMoves ? `<div class="aw awm"><b>Awakened moves:</b> ${s.awakeMoves.map((m) => esc(m.name)).join(" · ")}</div>` : ""}
        ${s.revolver ? `<div class="aw awm"><b>Revolver (press E):</b> ${s.revolver.moves.map((m) => esc(m.name)).join(" · ")}. Awakened: ${s.revolver.awake.map((m) => esc(m.name)).join(" · ")}. ${esc(s.revolver.ultDesc)}</div>` : ""}${asc}`}
      </button>`;
    });
    if (!g.styleUnlocked("astral")) { const n = ASTRAL_REQ.filter((k) => g.ascState(k).done).length; cards.push(`<div class="scard secret"><h3>???</h3><p>A secret style. Unlock Ascension I on Powerhouse, Brawler, Berserker, Shadow and Speedster to reveal it.</p>${mini ? "" : `<div class="aw"><b>${n} / 5</b> styles ascended</div>`}</div>`); }
    el.innerHTML = cards.join("");
    el.onclick = (e) => {
      const fm = e.target.closest("[data-form]");
      if (fm) {
        const [id, v] = fm.dataset.form.split(":"), lvl = +v, st = g.ascState(id);
        if ((lvl === 2 && !st.done2) || (lvl === 1 && !st.done) || (lvl === 3 && !st.done3)) { g.sfx.play("uiback"); return; }
        g.setForm(id, lvl); g.save.style = id; g.persist(); g.sfx.play("ui"); this.renderStyles(el, mini); this.refreshMe(); return;
      }
      const b = e.target.closest("[data-style]"); if (!b) return; g.save.style = b.dataset.style; g.persist(); g.sfx.play("ui"); this.renderStyles(el, mini); this.refreshMe();
    };
  }


  seg(el, opts, val, on) {
    el.innerHTML = opts.map(([v, l]) => `<button class="btn ${String(v) === String(val) ? "sel" : ""}" data-v="${v}">${esc(l)}</button>`).join("");
    el.onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; $$(".btn", el).forEach((x) => x.classList.toggle("sel", x === b)); this.g.sfx.play("ui"); on(b.dataset.v); };
  }

  buildSetup() {
    const g = this.g, s = g.save;
    this.renderStyles($("#setup .mini"), true);
    this.seg($('#setup [data-k="bots"]'), [1, 2, 3, 4, 5, 7].map((n) => [n, n]), s.bots, (v) => { s.bots = +v; g.persist(); });
    this.seg($('#setup [data-k="diff"]'), [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], s.diff, (v) => { s.diff = v; g.persist(); });
    this.seg($('#setup [data-k="goal"]'), [5, 10, 20, 0].map((n) => [n, n || "Endless"]), s.goal, (v) => { s.goal = +v; g.persist(); tm(); });
    const tm = () => { const t = ["2", "3", "4"].includes(String(s.tmode)); $("#setup .botsrow").hidden = t; $("#setup .tnote").textContent = t ? `You + ${+s.tmode - 1} bot teammate${+s.tmode > 2 ? "s" : ""} (blue) vs ${s.tmode} bots (red). KOs count for your whole team${s.goal ? ` · first team to ${s.goal * (+s.tmode >= 3 ? 2 : 1)}` : ""}.` : ""; };
    this.seg($('#setup [data-k="hazards"]'), [["on", "On"], ["off", "Off"]], s.hazards === false ? "off" : "on", (v) => { s.hazards = v === "on"; g.persist(); });
    this.seg($('#setup [data-k="props"]'), [["on", "On"], ["off", "Off"]], s.props === false ? "off" : "on", (v) => { s.props = v === "on"; g.persist(); });
    this.seg($('#setup [data-k="tmode"]'), [["ffa", "Free-for-all"], ["2", "2v2"], ["3", "3v3"], ["4", "4v4"]], String(s.tmode || "ffa"), (v) => { s.tmode = v; g.persist(); tm(); }); tm();
  }

  buildOnline() {
    const g = this.g, s = g.save;
    this.renderStyles($("#online .mini"), true);
    if (s.obots == null) s.obots = 2;
    this.seg($('#online [data-k="obots"]'), [[0, "No bots"], [2, "2 bots"], [4, "4 bots"]], s.obots, (v) => { s.obots = +v; g.persist(); });
    this.seg($('#online [data-k="oteam"]'), [["none", "No team"], ["blue", "🔵 Blue"], ["red", "🔴 Red"]], s.oteam || "none", (v) => { s.oteam = v; g.persist(); });
    this.seg($('#online [data-k="qc"]'), [[1, "Show"], [0, "Hide"]], s.qc === false ? 0 : 1, (v) => { s.qc = !!+v; g.persist(); });
    { const R = g.online.rank, i = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Neon Master"], ri = [0, 200, 500, 900, 1400, 2000].filter((x) => R.rp >= x).length - 1, el = $("#online .rankinfo"); if (el) el.innerHTML = `${["🥉", "🥈", "🥇", "💠", "💎", "👑"][ri]} <b>${i[ri]}</b> · ${R.rp} RP · ${R.wins} round wins`; }
    this.seg($('#online [data-k="npref"]'), [["auto", "Auto"], ["cf", "Cloudflare"], ["ws", "Nova server"], ["sb", "Supabase"]], s.netPref || "auto", (v) => { s.netPref = v; g.persist(); });
    this.onlineStatus("");
    const code = $("#online .code");
    code.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") $('#online [data-on="join"]').click(); };
    code.oninput = () => { code.value = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); };
    $("#online").onclick = (e) => {
      const b = e.target.closest("[data-on]"); if (!b || g.connecting) return;
      g.sfx.init(); g.sfx.play("ui");
      if (b.dataset.on === "quick") g.startOnline({});
      if (b.dataset.on === "ranked") g.startOnline({ ranked: true });
      if (b.dataset.on === "watch") { if (code.value.length !== 4) return this.onlineStatus("Type the room code you want to watch.", true); g.startOnline({ room: code.value, spectate: true }); }
      if (b.dataset.on === "create") g.startOnline({ create: true, bots: s.obots, diff: s.diff });
      if (b.dataset.on === "join") { if (code.value.length !== 4) return this.onlineStatus("Codes are 4 letters/numbers.", true); g.startOnline({ room: code.value }); }
    };
  }
  onlineStatus(msg, err) { const el = $("#online .onstatus"); if (!el) return; el.textContent = msg; el.classList.toggle("err", !!err); }

  buildSettings() {
    const g = this.g, s = g.save;
    const notes = { auto: "Picks the best mode for this computer (up to High), then adjusts while you play.", low: "Simple faceted mountains (~70k triangles), no glow or shadows. Best for Chromebooks.", medium: "Faceted mountains (~150k triangles) with glow.", high: "Full-detail smooth mountains (~600k triangles), glow, shadows, edge smoothing and lights.", ultra: "2.3 million triangle mountains with surface detail, 4K shadows, 4x anti-aliasing, light shafts and shockwave distortion.", insane: "5 million triangle mountains, ambient occlusion, 1.5x supersampling, 4K shadows over a huge area, and 2x particles. Gaming PCs only." };
    const gn = $("#settings .gnote");
    const gfxSeg = () => this.seg($('#settings [data-k="gfx"]'), [["auto", "Auto"], ...Object.entries(GRAPHICS).map(([k, v]) => [k, v.label])], s.gfx, (v) => { s.gfx = v; gn.textContent = notes[v]; g.persist(); g.applyGraphics(); });
    gfxSeg(); gn.textContent = notes[s.gfx];
    const yn = (k) => this.seg($(`#settings [data-k="${k}"]`), [[1, "On"], [0, "Off"]], s[k] ? 1 : 0, (v) => { s[k] = !!+v; g.persist(); g.applySettings(); });
    yn("shake"); yn("invY"); yn("fps"); yn("flash"); yn("cutscenes"); yn("killcam"); yn("ragdoll"); yn("spectate");
    this.seg($('#settings [data-k="cb"]'), [["off", "Off"], ["protan", "Red-weak"], ["deutan", "Green-weak"], ["tritan", "Blue-weak"]], s.cb || "off", (v) => { s.cb = v; g.persist(); applyColourblind(v); });
    this.seg($('#settings [data-k="weather"]'), [["auto", "Changes"], ["clear", "Clear"], ["rain", "Rain"], ["storm", "Storm"], ["snow", "Snow"], ["fog", "Fog"]], s.weather || "auto", (v) => { s.weather = v; g.persist(); });
    this.seg($('#settings [data-k="tod"]'), [["cycle", "Day/night cycle"], ["day", "Day"], ["sunset", "Sunset"], ["night", "Night"]], s.tod || "cycle", (v) => { s.tod = v; g.persist(); });
    const en = { auto: "Picks by graphics mode: 1K on Low/Medium, 4K on High, 8K on Ultra/Insane.", "1k": "1K Earth and 1K Moon (about 2 MB). Fastest.", "4k": "4K Earth and 2K Moon (about 15 MB, ~150 MB of graphics memory).", "8k": "4K Earth with 8K clouds and 2K Moon (about 29 MB, ~290 MB of graphics memory). Strong graphics card needed." };
    const enEl = $("#settings .enote"); enEl.textContent = en[s.earth || "auto"];
    this.seg($('#settings [data-k="earth"]'), [["auto", "Auto"], ["1k", "1K"], ["4k", "4K"], ["8k", "8K"]], s.earth || "auto", (v) => { s.earth = v; enEl.textContent = en[v]; g.persist(); g.applyEarth(); });
    const rng = (k, mul) => { const el = $(`#settings [data-k="${k}"]`); el.value = Math.round(s[k] * mul); el.oninput = () => { s[k] = el.value / mul; g.persist(); g.applySettings(); }; };
    rng("rscale", 100); rng("sens", 10000); rng("vol", 100); rng("musicVol", 100);
    yn("music");
    this.seg($('#settings [data-k="musicLoop"]'), [[0, "Next song"], [1, "Repeat it"]], s.musicLoop ? 1 : 0, (v) => { s.musicLoop = !!+v; g.persist(); g.music.applyLoop(); });
    this.seg($('#settings [data-k="musicShuffle"]'), [[0, "In order"], [1, "Shuffle"]], s.musicShuffle ? 1 : 0, (v) => { s.musicShuffle = !!+v; g.persist(); });
    this.seg($('#settings [data-k="shareMusic"]'), [[1, "On"], [0, "Off"]], s.shareMusic !== false ? 1 : 0, (v) => { s.shareMusic = !!+v; g.persist(); g.music.share(); });
    this.seg($('#settings [data-k="hearHost"]'), [[1, "On"], [0, "Off"]], s.hearHost !== false ? 1 : 0, (v) => { s.hearHost = !!+v; g.persist(); });
  }

  // ---------------- avatar creator ----------------
  buildAvatarEditor() {
    const tabs = [["body", "Body"], ["face", "Face"], ["hair", "Hair"], ["hat", "Hat"], ["shirt", "Shirt"], ["pants", "Pants & Shoes"], ["acc", "Extras"], ["neon", "Neon"], ["trail", "Trail"], ["outfits", "Outfits"]];
    $("#avatar .tabs").innerHTML = tabs.map(([k, l]) => `<button class="btn" data-tab="${k}">${l}</button>`).join("");
    $("#avatar .tabs").onclick = (e) => { const b = e.target.closest("[data-tab]"); if (!b) return; this.avTab = b.dataset.tab; this.g.sfx.play("ui"); this.renderAvatarTab(); };
    $("#avatar").addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "random") { const n = this.draft.name; this.draft = randomAvatar(); this.draft.name = n; this.g.sfx.play("ui"); this.renderAvatarTab(); this.g.previewAvatar(this.draft); }
      if (a.dataset.a === "save") { this.draft.name = $("#avatar .name").value.replace(/[^A-Za-z0-9_ .-]/g, "").slice(0, 16); this.g.save.avatar = this.draft; this.g.persist(); this.g.sfx.play("ui"); this.g.closeAvatar(); }
      if (a.dataset.a === "cancel") { this.g.sfx.play("uiback"); this.g.closeAvatar(); }
    });
    $("#avatar .name").addEventListener("keydown", (e) => e.stopPropagation());
  }

  openAvatar() {
    this.draft = JSON.parse(JSON.stringify(this.g.save.avatar));
    $("#avatar .name").value = this.draft.name || "";
    $("#avatar .name").placeholder = this.g.playerName();
    this.avTab = this.avTab || "body";
    this.renderAvatarTab();
    this.show("avatar");
    this.g.openAvatar(this.draft);
  }

  renderAvatarTab() {
    const d = this.draft, el = $("#avatar .opts");
    $$("#avatar .tabs .btn").forEach((b) => b.classList.toggle("sel", b.dataset.tab === this.avTab));
    const sw = (key, list, label) => `<div><div class="lbl">${label}</div><div class="sws" data-key="${key}">${list.map((c) => `<button class="swb ${d[key] === c ? "sel" : ""}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join("")}<input type="color" value="${d[key]}" data-pick="${key}" title="Any colour"></div></div>`;
    const NICE = { backcap: "cap (backwards)", tophat: "top hat", shoulderpads: "shoulder pads", hightop: "high-tops", fingerless: "fingerless", sidepart: "side part", twintails: "twin tails" };
    const grid = (key, list, label) => `<div><div class="lbl">${label}</div><div class="grid" data-key="${key}">${list.map((v) => `<button class="btn ${(d[key] || list[0]) === v ? "sel" : ""}" data-v="${v}">${NICE[v] || v}</button>`).join("")}</div></div>`;
    let h = "";
    switch (this.avTab) {
      case "body": h = grid("build", AV.builds, "Build") + sw("skin", AV.skins, "Skin"); break;
      case "face": h = grid("face", AV.faces, "Face") + sw("eyeColor", AV.eyes, "Eye colour"); break;
      case "hair": h = grid("hair", AV.hairs, "Hair") + sw("hairColor", AV.colors, "Colour"); break;
      case "hat": h = grid("hat", AV.hats, "Hat (goes over your hair)") + sw("hatColor", AV.colors, "Colour"); break;
      case "shirt": h = grid("shirt", AV.shirts, "Top") + sw("shirtColor", AV.colors, "Main colour") + sw("shirt2", AV.colors, "Second colour"); break;
      case "pants": h = grid("legs", AV.legs, "Pants style") + sw("pants", AV.colors, "Pants") + grid("shoeStyle", AV.shoeStyles, "Shoes") + sw("shoes", AV.colors, "Shoe colour") + grid("gloves", AV.gloves, "Gloves") + sw("gloveColor", AV.colors, "Glove colour"); break;
      case "acc": h = grid("acc", AV.accs, "Extra") + sw("accColor", AV.colors, "Colour") + grid("acc2", AV.accs, "Second extra (wear two at once)") + sw("acc2Color", AV.colors, "Colour"); break;
      case "trail": h = grid("trail", AV.trails, "Trail").replace(/data-v="(\w+)">([^<]+)</g, (m, v, nm) => { const need = trailLevel(v); return need && this.g.levels.lv < need ? `data-v="${v}" style="opacity:.5" title="Unlocks at level ${need}">${nm} 🔒${need}<` : m; }) + sw("trailColor", AV.colors, "Colour") + `<p style="color:var(--dim);font-size:12.5px;margin:8px 0 0">Your trail shows up when you run fast, dash, swing or fly. Rainbow ignores the colour.</p>`; break;
      case "outfits": {
        const o = this.g.save.outfits || [];
        h = `<div><div class="lbl">Outfits</div><p style="color:var(--dim);font-size:12.5px;margin:0 0 8px">Save up to three looks and switch between them any time.</p>` + [0, 1, 2].map((i) => {
          const x = o[i];
          const sum = x ? `${NICE[x.hair] || x.hair} · ${NICE[x.shirt] || x.shirt}${x.hat && x.hat !== "none" ? " · " + (NICE[x.hat] || x.hat) : ""}${x.acc && x.acc !== "none" ? " · " + (NICE[x.acc] || x.acc) : ""}` : "empty";
          return `<div class="row" style="display:flex;gap:6px;align-items:center;margin:6px 0"><b style="width:64px">Slot ${i + 1}</b><span style="flex:1;color:var(--dim);font-size:12.5px">${sum}</span><button class="btn" data-out="save" data-i="${i}">Save here</button><button class="btn" data-out="wear" data-i="${i}" ${x ? "" : "disabled"}>Wear</button></div>`;
        }).join("") + `</div>`;
        break;
      }
      case "neon": h = sw("neon", AV.colors, "Neon trim (belt, wrists, soles)") + `<p style="color:var(--dim);font-size:12.5px;margin:0">Your neon trim glows in the dark map. Your fighting style adds its own aura when you awaken.</p>`; break;
    }
    el.innerHTML = h;
    el.onclick = (e) => {
      const ob = e.target.closest("[data-out]");
      if (ob) { // outfit slots
        const i = +ob.dataset.i, o = (this.g.save.outfits = this.g.save.outfits || [null, null, null]);
        if (ob.dataset.out === "save") { o[i] = JSON.parse(JSON.stringify(d)); this.g.persist(); }
        else if (o[i]) { const n = d.name; this.draft = this.g.fixAvatar(Object.assign({}, JSON.parse(JSON.stringify(o[i])), { name: n })); this.g.previewAvatar(this.draft); }
        this.g.sfx.play("ui"); this.renderAvatarTab(); return;
      }
      const c = e.target.closest("[data-c]"), v = e.target.closest("[data-v]"); const box = e.target.closest("[data-key]"); if (!box) return;
      if (v && box.dataset.key === "trail" && !this.g.levels.has("trail", v.dataset.v)) { this.toast(`🔒 That trail unlocks at level ${trailLevel(v.dataset.v)}`, "#ff5a6e", 1.8); return; }
      if (c) d[box.dataset.key] = c.dataset.c; else if (v) d[box.dataset.key] = v.dataset.v; else return;
      this.g.sfx.play("ui"); this.renderAvatarTab(); this.g.previewAvatar(d);
    };
    $$("[data-pick]", el).forEach((p) => { p.oninput = () => { d[p.dataset.pick] = p.value; this.g.previewAvatar(d); }; p.onchange = () => this.renderAvatarTab(); });
  }

  // ---------------- emotes ----------------
  toggleEmotes(on) {
    const el = $("#hud .emotes"); this.emotesOpen = on ?? !this.emotesOpen;
    if (this.emotesOpen && !el.childElementCount) {
      el.innerHTML = EMOTES.map((e, i) => { const need = emoteLevel(e.id), locked = need && this.g.levels.lv < need; return `<button data-emo="${i}"${locked ? ` class="locked" title="Unlocks at level ${need}"` : ""}><kbd>${i < 9 ? i + 1 : "·"}</kbd>${e.name}${locked ? ` <small>🔒 Lv ${need}</small>` : ""}</button>`; }).join("");
      this._emoLv = this.g.levels.lv;
      el.onclick = (ev) => { const b = ev.target.closest("[data-emo]"); if (!b || !this.g.player) return; this.g.player.emote(+b.dataset.emo); this.toggleEmotes(false); };
    }
    if (this.emotesOpen && this._emoLv !== this.g.levels.lv) { el.innerHTML = ""; this.emotesOpen = false; return this.toggleEmotes(true); } // levelled up: redraw
    el.hidden = !this.emotesOpen;
  }

  // ---------------- HUD ----------------
  // the four move buttons (they change when you awaken)
  // space radar: a top-down view around you that turns with the camera (distances squashed so far things still fit)
  radar(P, items) {
    if (!this.radarEl) { const c = this.radarEl = document.createElement("canvas"); c.width = c.height = 300; c.className = "radar"; c.style.cssText = "position:absolute;left:16px;bottom:96px;width:150px;height:150px;border-radius:50%;background:radial-gradient(circle,#0b1430cc,#050816ee);border:1px solid #6ad0ff55;box-shadow:0 0 18px #6ad0ff33;pointer-events:none"; $("#hud").appendChild(c); }
    const c = this.radarEl, x = c.getContext("2d"); c.hidden = false; const yaw = this.g.ctl.yaw, R = 140, sq = (d) => R * Math.log10(1 + d / 400) / Math.log10(1 + 400000 / 400);
    x.clearRect(0, 0, 300, 300); x.save(); x.translate(150, 150);
    x.strokeStyle = "#6ad0ff33"; x.lineWidth = 1.5; for (const d of [1000, 10000, 100000]) { x.beginPath(); x.arc(0, 0, sq(d), 0, 7); x.stroke(); }
    x.font = "700 20px Inter, system-ui, sans-serif"; x.textAlign = "center";
    for (const it of items) {
      const dx = it.c.x - P.pos.x, dz = it.c.z - P.pos.z, d = Math.hypot(dx, dz, it.c.y - P.pos.y); if (d < 30) continue;
      const a = Math.atan2(dx, dz) - yaw, rr = Math.min(R, sq(d)), px = -Math.sin(a) * rr, py = -Math.cos(a) * rr;
      x.fillStyle = it.color || "#e6e6f2"; x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill();
      if (rr > 30) x.fillText(it.name.split(" ").map((w) => w[0]).join(""), px, py - 11);
    }
    x.fillStyle = "#fff"; x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 8); x.lineTo(-7, 8); x.closePath(); x.fill(); x.restore();
  }
  renderMoves(P) {
    const hud = $("#hud"); this._hudAw = P.awakened; this._hudRev = !!P.rev;
    $(".moves", hud).innerHTML = P.moveSet().map((m, i) => `<div class="mv${P.awakened ? " awk" : ""}"><b>${i + 1}</b><span>${esc(m.name)}</span><div class="cd" hidden></div></div>`).join("");
    this.mvEls = $$(".mv", hud).map((el) => ({ el, cd: $(".cd", el) }));
  }

  setupHud(player) {
    const s = player.S;
    const hud = $("#hud"); hud.style.setProperty("--sc", s.color);
    this.renderMoves(player);
    $(".plates", hud).innerHTML = ""; this.plates.clear();
    $(".dmgs", hud).innerHTML = ""; this.dmgs = [];
    $(".feed", hud).innerHTML = ""; this.feedItems = [];
    $(".toast", hud).hidden = true; this.toastT = 0;
    $("#touch [data-t=down]").hidden = player.style !== "powerhouse";
  }

  toast(text, color = "#fff", dur = 1.4) {
    const el = $("#hud .toast"); el.textContent = text; el.style.setProperty("--tc", color); el.hidden = false; this.toastT = dur;
    el.classList.toggle("small", text.length > 18);
  }

  feed(html) {
    const el = document.createElement("div"); el.innerHTML = html; $("#hud .feed").prepend(el);
    this.feedItems.push({ el, t: 5 });
    while (this.feedItems.length > 6) { const x = this.feedItems.shift(); x.el.remove(); }
  }

  dmgNumber(pos, amount, color) {
    if (!this.g.player || this.g.state !== "play") return;
    if (this.dmgs.length > 30) { const d = this.dmgs.shift(); d.el.remove(); }
    const el = document.createElement("div"); el.className = "dmg"; const word = typeof amount === "string"; el.textContent = word ? amount : amount >= 10 ? Math.round(amount) : amount.toFixed(1).replace(/\.0$/, "");
    el.style.color = color; el.style.fontSize = (word ? 28 : Math.min(34, 14 + amount * 1.2)) + "px";
    $("#hud .dmgs").appendChild(el);
    this.dmgs.push({ el, p: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2)), t: 0 });
  }

  project(v, cam, w, h) { _p.copy(v).project(cam); return _p.z < 1 ? [(_p.x * 0.5 + 0.5) * w, (-_p.y * 0.5 + 0.5) * h] : null; }

  updateHud(dt) {
    const g = this.g, P = g.player, cam = g.camera, W = innerWidth, H = innerHeight, hud = $("#hud");
    if (!P) return;
    // health + awakening + block
    const hp = Math.max(0, P.hp / P.maxHp);
    $(".hp .cur", hud).style.width = hp * 100 + "%"; $(".hp .lag", hud).style.width = hp * 100 + "%";
    $(".hp .cur", hud).style.background = hp > 0.5 ? "linear-gradient(90deg,#47e06e,#b5ff6a)" : hp > 0.25 ? "linear-gradient(90deg,#ffb02b,#ffd23b)" : "linear-gradient(90deg,#ff3b4e,#ff7a5a)";
    $(".hp span", hud).textContent = Math.ceil(P.hp) + " / " + P.maxHp;
    $(".aw i", hud).style.width = P.awaken + "%";
    const awl = $(".awl", hud), A = P.S.awaken;
    if (P.awakened) { awl.textContent = P.ultUsed ? A.name + " · " + Math.ceil(P.awakenT) + "s" : "G — " + A.ult; awl.classList.toggle("ready", !P.ultUsed); }
    else if (P.awaken >= 100) { awl.textContent = "G — Awaken: " + A.name; awl.classList.add("ready"); }
    else { awl.textContent = A.name + " " + Math.floor(P.awaken) + "%"; awl.classList.remove("ready"); }
    $(".blk i", hud).style.width = P.blockHP + "%";
    $(".blk", hud).style.opacity = P.blockHP < 99 || P.blocking ? 1 : 0;
    const alt = Math.max(0, P.pos.y - g.world.height(P.pos.x, P.pos.z)), altEl = $(".alt", hud);
    if (alt > 120 || P.flying) { altEl.hidden = false; const y = P.pos.y; const dM = P.pos.distanceTo(MOON.c), dB = P.pos.distanceTo(BH.c), dE = P.pos.distanceTo(EARTH_C) - 9000, dC = P.pos.distanceTo(CITY.c);
      const zone = dC < CITY.r * 2 ? "CITY PLANET" : dB < 30000 ? "BLACK HOLE" : dM < MOON.r * 2 ? "MOON" : P.warp > 0.3 ? "WARP " + Math.round(P.warp * 100) + "%" : y > 2800 ? (dE > 20000 ? "DEEP SPACE" : "SPACE") : y > 1600 ? "UPPER ATMOSPHERE" : y > 900 ? "CLOUDS" : P.flyBoost > 0.6 ? "HYPERSONIC" : "SKY";
      const shown = dC < CITY.r * 2 ? Math.max(0, P.pos.y - Math.max(CITY.c.y, g.space.cityGround(P.pos.x, P.pos.z, P.pos.y))) : dM < MOON.r * 2 ? Math.max(0, dM - MOON.r) : Math.min(alt, dE + 25);
      altEl.innerHTML = `ALT ${shown >= 10000 ? (shown / 1000).toFixed(1) + "k" : Math.round(shown)}<small>${zone}</small>`; altEl.classList.toggle("space", y > 2800); }
    else altEl.hidden = true;
    if (P.awakened !== this._hudAw || !!P.rev !== this._hudRev) this.renderMoves(P);
    P.moveSet().forEach((m, i) => { const c = P.cds[i], o = this.mvEls[i]; if (!o) return; o.cd.hidden = c <= 0; if (c > 0) o.cd.textContent = c.toFixed(c < 1 ? 1 : 0); o.el.classList.toggle("ready", c <= 0); });
    if (g.touch) { // the touch 1-4 buttons count down too
      this.tbs = this.tbs || [1, 2, 3, 4].map((n) => document.querySelector(`#touch [data-t="${n}"]`));
      this.tbs.forEach((b, i) => { if (!b) return; const c = P.cds[i] || 0, t = c > 0 ? (c < 1 ? c.toFixed(1) : String(Math.ceil(c))) : String(i + 1); if (b.textContent !== t) b.textContent = t; b.classList.toggle("cool", c > 0); });
    }
    // space waypoints: where the Moon, the black hole and home are
    const nav = $(".nav", hud), navOn = P.pos.y > SPACE_Y - 300;
    if (navOn !== this._navOn) { nav.hidden = !navOn; this._navOn = navOn; }
    if (navOn) {
      const extra = g.space.cosmos.built ? g.space.cosmos.waypoints() : [];
      const items = [{ name: "Moon", c: MOON.c, r: MOON.r, hide: MOON.r * 1.4 }, { name: "Black hole", c: BH.c, r: 0, hide: 0 }, { name: "Earth", c: EARTH_C, r: 9000, hide: 18000 }, { name: "City Planet", c: CITY.c, r: CITY.r, hide: CITY.r * 1.5 }].concat(extra.map((e) => ({ ...e, hide: e.hide || e.r * 1.4 })));
      if (!this.navEls || this.navEls.length !== items.length) { nav.innerHTML = items.map((it, i) => `<div class="wp wp${i}" style="${it.color ? "color:" + it.color : ""}"><i></i><span>${it.name}</span><em></em></div>`).join(""); this.navEls = $$(".wp", nav); }
      items.forEach((it, i) => {
        const el = this.navEls[i], d = P.pos.distanceTo(it.c);
        if (it.hide && d < it.hide) { el.style.display = "none"; return; }
        el.style.display = "";
        _p.copy(it.c).project(cam); let x = (_p.x * 0.5 + 0.5) * W, y = (-_p.y * 0.5 + 0.5) * H; const behind = _p.z > 1;
        if (behind) { x = W - x; y = H - y; }
        const m = 48, off = behind || x < m || x > W - m || y < m || y > H - m;
        if (off) { const cx = W / 2, cy = H / 2, dx = x - cx || 0.01, dy = y - cy || 0.01, s = Math.min((W / 2 - m) / Math.abs(dx), (H / 2 - m) / Math.abs(dy)); x = cx + dx * s; y = cy + dy * s; }
        el.style.left = x + "px"; el.style.top = y + "px"; el.classList.toggle("off", off);
        const dd = d - (it.r || 0);
        el.lastChild.textContent = dd >= 1000 ? (dd / 1000).toFixed(dd < 10000 ? 1 : 0) + "k" : Math.round(dd);
      });
      this.radar(P, items);
    } else if (this.radarEl) this.radarEl.hidden = true;
    // boss raid: the boss's health and the clock
    const bb = $(".bossbar", hud), M = g.mode;
    if ((M.raid || M.siege) && M.boss) {
      bb.hidden = false; const b = M.boss, k = Math.max(0, b.hp / b.maxHp), tl = Math.max(0, M.timeLeft);
      bb.querySelector(".bn").textContent = b.name + (M.enraged ? " · ENRAGED" : ""); bb.querySelector("i").style.width = (k * 100).toFixed(1) + "%";
      bb.querySelector(".bt").textContent = `${Math.ceil(b.hp)} / ${b.maxHp} · ${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, "0")}`;
      bb.classList.toggle("rage", !!M.enraged);
    } else if (!bb.hidden) bb.hidden = true;
    // combo
    const cb = $(".combo", hud);
    if (P.combo >= 2) { cb.hidden = false; cb.innerHTML = P.combo + "<small>combo</small>"; } else cb.hidden = true;
    // toast
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) $(".toast", hud).hidden = true; }
    // feed
    for (let i = this.feedItems.length - 1; i >= 0; i--) { const f = this.feedItems[i]; f.t -= dt; if (f.t <= 0) { f.el.remove(); this.feedItems.splice(i, 1); } }
    // scoreboard
    if ((this._sbT = (this._sbT || 0) - dt) <= 0) {
      this._sbT = 0.25;
      const SK = g.mode.scoreKey, list = [...g.fighters].filter((f) => !f.hideScore).sort((a, b) => (SK ? SK(b) - SK(a) : 0) || b.kills - a.kills || a.deaths - b.deaths).slice(0, 8);
      const TC = { blue: "#3b8bff", red: "#ff3b4e" }, teams = g.modes.usesTeams();
      const head = g.mode.head ? `<div class="goal" style="display:flex;gap:10px">${g.mode.head()}</div>` : teams ? `<div class="goal" style="display:flex;gap:10px"><span style="color:${TC.blue}">BLUE ${g.modes.teamScore("blue")}</span><span style="color:${TC.red}">RED ${g.modes.teamScore("red")}</span></div>` : "";
      $(".score", hud).innerHTML = `<div class="goal">${g.mode.name}${g.mode.goal ? " · first to " + g.mode.goal : ""}</div>` + head + list.map((f) => `<div class="${f.isPlayer ? "me" : ""}"><span${TC[f.team] ? ` style="color:${TC[f.team]}"` : ""}>${f.av && f.av.desc && f.av.desc.lv > 1 ? `<small style="color:${levelColor(f.av.desc.lv)};font-weight:800">${f.av.desc.lv}</small> ` : ""}${g.mode.ranked && f.av && f.av.desc && f.av.desc.rank != null ? `${["🥉", "🥈", "🥇", "💠", "💎", "👑"][f.av.desc.rank] || ""} ` : ""}${esc(f.name)}${f.pers && f.bot && !f.remote ? ` <small title="${{ aggro: "Aggressive", turtle: "Defensive", sniper: "Sniper", trick: "Trickster", showoff: "Show-off" }[f.pers]}">${{ aggro: "🔥", turtle: "🛡️", sniper: "🎯", trick: "🌀", showoff: "😎" }[f.pers]}</small>` : ""}${(() => { const T = f.av && f.av.desc && g.fun.titleOf(f.av.desc.title); return T ? ` <small title="${esc(T.name)}">${T.b}</small>` : ""; })()}</span><span>${g.mode.scoreOf ? g.mode.scoreOf(f) : f.kills + " / " + f.deaths}</span></div>`).join("");
    }
    // name plates
    const seen = new Set();
    for (const f of g.fighters) {
      if (f === P) continue;
      seen.add(f);
      let pl = this.plates.get(f);
      if (!pl) { pl = document.createElement("div"); pl.className = "plate"; pl.innerHTML = `<span></span><i><em></em></i>`; $(".plates", hud).appendChild(pl); this.plates.set(f, pl); pl.firstChild.textContent = f.name; { const lv = f.av && f.av.desc && f.av.desc.lv; if (lv > 1) { const b = document.createElement("b"); b.className = "lv"; b.textContent = lv; b.style.background = levelColor(lv); pl.insertBefore(b, pl.firstChild); } }
        { const tt = f.av && f.av.desc && f.av.desc.title, T = tt && tt !== "rookie" && g.fun.titleOf(tt); if (T) { const sm = document.createElement("small"); sm.className = "ttl"; sm.textContent = T.b + " " + T.name; pl.insertBefore(sm, pl.children[1]); } } pl.firstChild.style.color = ({ blue: "#3b8bff", red: "#ff3b4e" })[f.team] || f.S.color; }
      const away = f.remote && (f.netAway || performance.now() / 1000 - (f.lastNet || f.addedAt || 0) > 3); // tabbed out or lagging
      if (away !== pl._away) { pl._away = away; pl.firstChild.textContent = f.name + (away ? " · AFK" : ""); pl.classList.toggle("afk", away); }
      const d = f.pos.distanceTo(cam.position);
      const s = !f.ko && f.invisible <= 0 && d < 140 ? this.project(_p.copy(f.pos).setY(f.pos.y + f.av.dims.height + 1), cam, W, H) : null;
      if (!s) { pl.style.display = "none"; continue; }
      pl.style.display = ""; pl.style.left = s[0] + "px"; pl.style.top = s[1] + "px"; pl.style.opacity = d > 80 ? 0.6 : 1;
      pl.lastChild.firstChild.style.width = (f.hp / f.maxHp) * 100 + "%";
    }
    for (const [f, el] of this.plates) if (!seen.has(f)) { el.remove(); this.plates.delete(f); }
    // damage numbers
    for (let i = this.dmgs.length - 1; i >= 0; i--) {
      const d = this.dmgs[i]; d.t += dt; d.p.y += dt * 3;
      if (d.t > 0.9) { d.el.remove(); this.dmgs.splice(i, 1); continue; }
      const s = this.project(d.p, cam, W, H);
      if (!s) { d.el.style.display = "none"; continue; }
      d.el.style.display = ""; d.el.style.left = s[0] + "px"; d.el.style.top = s[1] + "px"; d.el.style.opacity = d.t > 0.6 ? (0.9 - d.t) / 0.3 : 1;
      d.el.style.transform = `translate(-50%,-50%) scale(${d.t < 0.08 ? 1.6 - d.t * 7 : 1})`;
    }
    // lock-on marker
    const lk = $(".lockon", hud), T = g.lockTarget;
    const ls = T && !T.ko ? this.project(T.chestV(_p), cam, W, H) : null;
    lk.hidden = !ls; if (ls) { lk.style.left = ls[0] + "px"; lk.style.top = ls[1] + "px"; }
    $(".cross", hud).hidden = !(g.ctl.locked || g.fp);
    $(".hint", hud).hidden = g.ctl.locked || g.touch;
    // low health vignette
    $("#vig").style.boxShadow = `inset 0 0 ${hp < 0.3 ? 200 : 0}px rgba(255,0,30,${hp < 0.3 ? 0.35 + Math.sin(g.time * 6) * 0.1 : 0})`;
  }
}
