// 🎵 Music screen: My Songs, the Song Maker (a step sequencer) and the Workshop (songs other players made).
import { SongPlayer, cleanSong, emptySong, packSong, unpackSong, songTitle, songBy, degToMidi, hasStep, TITLE_A, TITLE_N, PROD_A, PROD_N, SCALES, KEYS, LEADS, BASSES, PADS, DRUMS, CHORDS, STEPS, ROWS, REST, TIE } from "./songs.js";
import { madeItem } from "./music.js";
import { WORKSHOP_URLS } from "./net.js";

const $ = (s, el = document) => el.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const opts = (list, sel) => list.map((t, i) => `<option value="${i}"${i === sel ? " selected" : ""}>${esc(t)}</option>`).join("");
const LETTERS = "ABCD";

export class MusicUI {
  constructor(g) {
    this.g = g; this.tab = "mine"; this.ws = { sort: "new", list: null, busy: false, msg: "" };
    const root = this.root = $("#music");
    root.querySelector(".mtabs").addEventListener("click", (e) => { const b = e.target.closest("[data-mt]"); if (b) { g.sfx.play("ui"); this.show(b.dataset.mt); } });
    root.querySelector('[data-t="mine"]').addEventListener("click", (e) => this.mineClick(e));
    root.querySelector('[data-t="ws"]').addEventListener("click", (e) => this.wsClick(e));
    const inp = root.querySelector(".songs input[type=file]");
    inp.onchange = async () => {
      const files = [...inp.files]; inp.value = ""; if (!files.length) return;
      const { added, bad } = await g.music.add(files);
      if (added.length) g.ui.toast(`Added ${added.length} song${added.length > 1 ? "s" : ""}`, "#8fe9ff", 2);
      if (bad.length) g.ui.toast("Skipped: " + bad.slice(0, 2).join(", ") + (bad.length > 2 ? "…" : ""), "#ff5a6e", 3.5);
      this.renderMine();
    };
    g.music.ready.then(() => this.renderMine());
  }
  get makerPlaying() { return !!(this.mp && this.mp.playing); }
  open() { this.show(this.tab); }
  close() { this.stopMaker(); }
  show(tab) {
    this.tab = tab;
    this.root.querySelectorAll(".mtabs [data-mt]").forEach((b) => b.classList.toggle("on", b.dataset.mt === tab));
    this.root.querySelectorAll(".mt").forEach((el) => (el.hidden = el.dataset.t !== tab));
    if (tab !== "maker") this.stopMaker();
    if (tab === "mine") this.renderMine();
    if (tab === "maker") { if (!this.ed) this.newSong(); this.renderMaker(); }
    if (tab === "ws") { if (!this.ws.list) this.wsLoad(); else this.renderWs(); }
  }

  // ---------------- My Songs ----------------
  renderMine() {
    const g = this.g, M = g.music, el = this.root.querySelector('[data-t="mine"]'), inMatch = M.inMatch();
    const room = el.querySelector(".mroom");
    if (g.mode && g.mode.online && g.net) {
      room.textContent = M.isHost() ? (M.settings.share ? "You're the host: songs made in the game that you play here are heard by everyone in the room." : "You're the host, but sharing your music is off (Settings).")
        : M.room ? "The host is picking the music in this room." : "Only the host can pick music for the room. Your own music plays until they do.";
    } else room.textContent = "";
    const playLbl = (id) => (M.isPlaying(id) ? "■ Stop" : inMatch ? "▶ Play now" : "▶ Play");
    el.querySelector(".mlist").innerHTML = M.allMade().map((e) => {
      const it = madeItem(e), on = M.inPlaylist(e.uid);
      const tag = e.starter ? `<span class="tag">Starter</span>` : e.mine ? `<span class="tag mine">Yours</span>` : `<span class="tag ws">Workshop</span>`;
      return `<div class="mrow${M.isPlaying(e.uid) ? " cur" : ""}" data-uid="${e.uid}"><button class="btn" data-a="play">${playLbl(e.uid)}</button><span class="nm">${esc(it.name)} <small>· ${esc(it.by)} · ${e.s.bpm} BPM</small></span>${tag}
        <button class="btn${on ? "" : " off"}" data-a="pl" title="In your fight playlist">🎧 ${on ? "On" : "Off"}</button><button class="btn" data-a="edit">✎ ${e.mine ? "Edit" : "Remix"}</button>
        ${e.mine ? `<button class="btn" data-a="pub">${e.ws ? "✓ Published" : "⬆ Publish"}</button>` : ""}${e.starter ? "" : `<button class="btn" data-a="del" title="Remove">✕</button>`}</div>`;
    }).join("");
    el.querySelector(".slist").innerHTML = M.songs.length ? M.songs.map((f) => { const on = M.inPlaylist(f.id); return `<div class="mrow${M.isPlaying(f.id) ? " cur" : ""}" data-fid="${f.id}"><button class="btn" data-a="play">${playLbl(f.id)}</button><span class="nm">${esc(f.name)}</span><button class="btn${on ? "" : " off"}" data-a="pl">🎧 ${on ? "On" : "Off"}</button><button class="btn" data-a="del" title="Remove">✕</button></div>`; }).join("")
      : `<div class="empty" style="color:var(--dim);font-size:12px">No songs from your device yet.</div>`;
  }
  mineClick(e) {
    const b = e.target.closest("button[data-a]"); if (!b) return;
    const g = this.g, M = g.music, row = b.closest(".mrow"), a = b.dataset.a;
    if (row.dataset.uid) {
      const entry = M.allMade().find((x) => x.uid === row.dataset.uid); if (!entry) return;
      const it = madeItem(entry);
      if (a === "play") { if (M.isPlaying(it.id)) M.stopNow(); else if (M.inMatch()) M.playNow(it); else M.preview(it); }
      if (a === "pl") M.setInPlaylist(entry.uid, !M.inPlaylist(entry.uid));
      if (a === "edit") { this.edit(entry); this.show("maker"); return; }
      if (a === "del") { M.removeMade(entry.uid); g.ui.toast("Removed " + it.name, "#ff5a6e", 1.6); }
      if (a === "pub") { if (!entry.ws) this.publish(entry); return; }
    } else if (row.dataset.fid) {
      const f = M.songs.find((x) => x.id === row.dataset.fid); if (!f) return;
      if (a === "play") { const it = M.fileItem(f); if (M.isPlaying(f.id)) M.stopNow(); else if (M.inMatch()) M.playNow(it); else M.preview(it); }
      if (a === "pl") M.setInPlaylist(f.id, !M.inPlaylist(f.id));
      if (a === "del") { M.remove(f.id).then(() => this.renderMine()); return; }
    }
    this.renderMine();
  }

  // ---------------- Song Maker ----------------
  producer() { const s = this.g.save; if (!Array.isArray(s.producer)) { s.producer = [Math.floor(Math.random() * PROD_A.length), Math.floor(Math.random() * PROD_N.length)]; this.g.persist(); } return s.producer; }
  newSong() {
    const s = emptySong(); s.t = [Math.floor(Math.random() * TITLE_A.length), Math.floor(Math.random() * TITLE_N.length)]; s.p = this.producer().slice();
    this.ed = { song: s, uid: null, pat: 0, inst: "drums" };
  }
  edit(entry) {
    const s = cleanSong(entry.s); if (!entry.mine) s.p = this.producer().slice(); // a remix of someone else's song is yours
    this.ed = { song: s, uid: entry.mine ? entry.uid : null, pat: 0, inst: "lead" };
  }
  player() { if (!this.mp) { this.g.sfx.init(); if (!this.g.sfx.ctx) return null; this.mp = new SongPlayer(this.g.sfx.ctx); this.mp.onStep = (p, i) => this.playhead(p, i); } return this.mp; }
  stopMaker() { if (this.mp && this.mp.playing) { this.mp.stop(); this.mp.setVolume(0); this.playhead(-1, -1); const b = this.root.querySelector('.mk [data-k="play"]'); if (b) b.textContent = "▶ Play"; } }
  vol() { return this.g.music.settings.vol * this.g.save.vol || 0.4; }
  live() { if (this.mp && this.mp.playing) this.mp.song = cleanSong(this.ed.song); }
  renderMaker() {
    const ed = this.ed, s = ed.song, el = this.root.querySelector('[data-t="maker"]'), P = s.pats[ed.pat];
    el.innerHTML = `<div class="mk">
      <div class="bar"><label>Title <select data-k="t0">${opts(TITLE_A, s.t[0])}</select><select data-k="t1">${opts(TITLE_N, s.t[1])}</select></label><button class="btn" data-k="dice" title="Random title">🎲</button>
        <label>by <select data-k="p0">${opts(PROD_A, s.p[0])}</select><select data-k="p1">${opts(PROD_N, s.p[1])}</select></label></div>
      <div class="bar"><button class="btn primary" data-k="play">${this.makerPlaying ? "■ Stop" : "▶ Play"}</button><button class="btn" data-k="save">💾 Save</button><button class="btn" data-k="new">＋ New song</button>
        <label>Tempo <input type="range" min="70" max="190" step="1" data-k="bpm" value="${s.bpm}"><b class="bpmv">${s.bpm}</b></label></div>
      <div class="bar"><label>Key <select data-k="key">${opts(KEYS, s.key)}</select></label><label>Scale <select data-k="sc">${opts(SCALES.map((x) => x[0]), s.sc)}</select></label>
        <label>Lead <select data-k="ld">${opts(LEADS, s.ld)}</select></label><label>Bass <select data-k="bs">${opts(BASSES, s.bs)}</select></label><label>Pad <select data-k="pd">${opts(PADS, s.pd)}</select></label></div>
      <div class="bar pbar"><label>Part</label>${s.pats.map((_, i) => `<button class="btn${i === ed.pat ? " on" : ""}" data-pat="${i}">${LETTERS[i]}</button>`).join("")}
        ${s.pats.length < 4 ? `<button class="btn" data-k="addp" title="Add a part (copies this one)">＋ Copy part</button><button class="btn" data-k="blankp">＋ Empty part</button>` : ""}${s.pats.length > 1 ? `<button class="btn" data-k="delp">✕ Delete part</button>` : ""}<button class="btn" data-k="clr">Clear ${esc(ed.inst)}</button></div>
      <div class="bar"><label>Chord for part ${LETTERS[ed.pat]}</label><div class="seg">${CHORDS.map((c, i) => `<button class="btn${P.c === i ? " on" : ""}" data-ch="${i}">${c}</button>`).join("")}</div>${s.pd ? "" : `<span class="hint">(pick a Pad sound to hear chords)</span>`}</div>
      <div class="mtabs" style="margin:0">${["drums", "bass", "lead"].map((k) => `<button class="btn${ed.inst === k ? " on" : ""}" data-inst="${k}">${k === "drums" ? "🥁 Drums" : k === "bass" ? "🎸 Bass" : "🎹 Lead"}</button>`).join("")}</div>
      <div class="mk-wrap"><div class="mk-grid ${ed.inst}"></div></div>
      <div class="hint">${ed.inst === "drums" ? "Click squares to add beats. Drag to paint." : "Click to place a note (one note per column). Drag right to hold it longer. Click a note again to remove it."} The playlist plays parts ${s.pats.map((_, i) => LETTERS[i]).join(" → ")} and loops.</div>
    </div>`;
    this.renderGrid(); this.bindMaker(el);
  }
  renderGrid() {
    const ed = this.ed, s = ed.song, P = s.pats[ed.pat], grid = this.root.querySelector(".mk-grid"); if (!grid) return;
    let h = "";
    if (ed.inst === "drums") {
      DRUMS.forEach((name, r) => { h += `<div class="lb">${name}</div>`; for (let c = 0; c < STEPS; c++) h += `<div class="c${c % 4 === 0 ? " b4" : ""}${hasStep(P.d[r], c) ? " on" : ""}" data-r="${r}" data-c="${c}"></div>`; });
    } else {
      const line = ed.inst === "bass" ? P.b : P.l, base = ed.inst === "bass" ? 33 : 60, L = SCALES[s.sc][1].length;
      const head = (c) => { let k = c; while (k > 0 && line[k] === TIE) k--; return line[k] >= 0 ? line[k] : REST; };
      for (let r = ROWS - 1; r >= 0; r--) {
        const m = degToMidi(s, r, base);
        h += `<div class="lb${r % L === 0 ? " root" : ""}">${KEYS[m % 12]}${Math.floor(m / 12) - 1}</div>`;
        for (let c = 0; c < STEPS; c++) { const v = line[c], on = v === r || (v === TIE && head(c) === r); h += `<div class="c${c % 4 === 0 ? " b4" : ""}${on ? " on" : ""}${on && v === TIE ? " tie" : ""}" data-r="${r}" data-c="${c}"></div>`; }
      }
    }
    grid.innerHTML = h;
  }
  playhead(p, i) {
    const grid = this.root.querySelector(".mk-grid"); if (!grid) return;
    grid.querySelectorAll(".c.ph").forEach((c) => c.classList.remove("ph"));
    this.root.querySelectorAll(".mk .pbar [data-pat]").forEach((b) => b.classList.toggle("playing", +b.dataset.pat === p));
    if (p === this.ed.pat && i >= 0) grid.querySelectorAll(`.c[data-c="${i}"]`).forEach((c) => c.classList.add("ph"));
  }
  note(kind, v) { // hear a note as you place it
    const sp = this.player(); if (!sp) return;
    const was = sp.song; sp.song = cleanSong(this.ed.song); const t = sp.ctx.currentTime + 0.01;
    if (!sp.playing) sp.setVolume(this.vol());
    if (kind === "drums") sp.drum(v, t); else if (kind === "bass") sp.bass(degToMidi(sp.song, v, 33), t, 0.22); else sp.lead(degToMidi(sp.song, v, 60), t, 0.22);
    if (sp.playing) sp.song = was; else { clearTimeout(this._nv); this._nv = setTimeout(() => { if (!sp.playing) sp.setVolume(0); }, 900); }
  }
  bindMaker(el) {
    const ed = this.ed, s = ed.song, g = this.g;
    el.querySelectorAll("select[data-k], input[data-k]").forEach((inp) => {
      inp.addEventListener("keydown", (e) => e.stopPropagation());
      inp.addEventListener(inp.type === "range" ? "input" : "change", () => {
        const k = inp.dataset.k, v = +inp.value;
        if (k === "t0") s.t[0] = v; else if (k === "t1") s.t[1] = v; else if (k === "p0") { s.p[0] = v; this.producer()[0] = v; g.persist(); } else if (k === "p1") { s.p[1] = v; this.producer()[1] = v; g.persist(); }
        else s[k] = v;
        if (k === "bpm") { el.querySelector(".bpmv").textContent = v; if (this.mp && this.mp.playing) { this.live(); return; } }
        this.live(); if (["sc", "key"].includes(k)) this.renderGrid(); if (k === "pd") this.renderMaker();
      });
    });
    el.querySelector(".mk").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const k = b.dataset.k;
      if (k === "play") { const sp = this.player(); if (!sp) return; if (sp.playing) this.stopMaker(); else { sp.play(s, ed.pat); sp.setVolume(this.vol()); b.textContent = "■ Stop"; } return; }
      if (k === "dice") { s.t = [Math.floor(Math.random() * TITLE_A.length), Math.floor(Math.random() * TITLE_N.length)]; }
      if (k === "save") return this.saveSong();
      if (k === "new") { this.stopMaker(); this.newSong(); }
      if (k === "addp" && s.pats.length < 4) { s.pats.push(JSON.parse(JSON.stringify(s.pats[ed.pat]))); ed.pat = s.pats.length - 1; }
      if (k === "blankp" && s.pats.length < 4) { s.pats.push({ d: s.pats[ed.pat].d.slice(), b: Array(STEPS).fill(REST), l: Array(STEPS).fill(REST), c: s.pats[ed.pat].c }); ed.pat = s.pats.length - 1; }
      if (k === "delp" && s.pats.length > 1) { s.pats.splice(ed.pat, 1); ed.pat = Math.max(0, ed.pat - 1); }
      if (k === "clr") { const P = s.pats[ed.pat]; if (ed.inst === "drums") P.d = [0, 0, 0, 0]; else P[ed.inst === "bass" ? "b" : "l"] = Array(STEPS).fill(REST); }
      if (b.dataset.pat) ed.pat = +b.dataset.pat;
      if (b.dataset.ch) s.pats[ed.pat].c = +b.dataset.ch;
      if (b.dataset.inst) ed.inst = b.dataset.inst;
      this.live(); this.renderMaker();
    });
    const grid = el.querySelector(".mk-grid"); let drag = null;
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest && t.closest(".mk-grid .c"); };
    grid.addEventListener("pointerdown", (e) => {
      const c = e.target.closest(".c"); if (!c) return; e.preventDefault();
      const r = +c.dataset.r, col = +c.dataset.c, P = s.pats[ed.pat];
      if (ed.inst === "drums") { const on = !hasStep(P.d[r], col); P.d[r] = on ? P.d[r] | (1 << col) : P.d[r] & ~(1 << col); drag = { r, on }; if (on) this.note("drums", r); }
      else {
        const line = ed.inst === "bass" ? P.b : P.l;
        const head = (() => { let k = col; while (k > 0 && line[k] === TIE) k--; return k; })();
        if (line[col] === r || (line[col] === TIE && line[head] === r)) { line[head] = REST; for (let k = head + 1; k < STEPS && line[k] === TIE; k++) line[k] = REST; drag = null; }
        else { line[col] = r; for (let k = col + 1; k < STEPS && line[k] === TIE; k++) line[k] = REST; drag = { line, c0: col, r, to: col }; this.note(ed.inst, r); }
      }
      try { grid.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
      this.live(); this.renderGrid();
    });
    grid.addEventListener("pointermove", (e) => {
      if (!drag) return; const c = cellAt(e); if (!c) return;
      const r = +c.dataset.r, col = +c.dataset.c, P = s.pats[ed.pat];
      if (ed.inst === "drums") { if (r !== drag.r) return; const has = hasStep(P.d[r], col); if (has === drag.on) return; P.d[r] = drag.on ? P.d[r] | (1 << col) : P.d[r] & ~(1 << col); }
      else { if (col === drag.to) return; const L = drag.line; for (let k = drag.c0 + 1; k < STEPS; k++) { if (k <= Math.max(drag.c0, col)) L[k] = TIE; else if (L[k] === TIE) L[k] = REST; else break; } drag.to = col; }
      this.live(); this.renderGrid();
    });
    const up = () => { drag = null; };
    grid.addEventListener("pointerup", up); grid.addEventListener("pointercancel", up);
  }
  saveSong() {
    const g = this.g, ed = this.ed, e = g.music.saveMade(ed.song, { uid: ed.uid, mine: true });
    if (!e) return g.ui.toast("My Songs is full (40). Remove one first.", "#ff5a6e", 2.6);
    if (ed.uid !== e.uid) ed.uid = e.uid; else if (e.ws) e.ws = null; // changed after publishing: it can be published again
    g.persist(); g.ui.toast("Saved “" + songTitle(ed.song) + "” to My Songs", "#8fe9ff", 2);
  }

  // ---------------- Workshop ----------------
  uid() { const s = this.g.save; if (!s.wsUid) { s.wsUid = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join(""); this.g.persist(); } return s.wsUid; }
  async api(path, body) {
    let last = null;
    for (const base of WORKSHOP_URLS) {
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
        const r = await fetch(base + path, body ? { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal });
        clearTimeout(to);
        const j = await r.json().catch(() => null);
        if (j && (r.ok || j.error)) return j; // a real answer from the Workshop (even "no")
        last = new Error("bad answer");
      } catch (e) { last = e; }
    }
    throw last || new Error("unreachable");
  }
  async wsLoad() {
    const ws = this.ws; ws.busy = true; ws.msg = "Loading the Workshop…"; this.renderWs();
    try { const j = await this.api("/list?sort=" + ws.sort + "&u=" + this.uid()); ws.list = Array.isArray(j.songs) ? j.songs.map((x) => ({ id: String(x.id), likes: x.likes | 0, song: unpackSong(x.s), at: x.at })).filter((x) => x.song) : []; ws.liked = new Set(j.liked || []); ws.msg = ws.list.length ? "" : "No songs yet. Make one in the Song Maker and be the first to publish!"; ws.err = false; }
    catch (e) { ws.list = ws.list || []; ws.msg = "Couldn't reach the Workshop. Check your internet and try again."; ws.err = true; }
    ws.busy = false; this.renderWs();
  }
  renderWs() {
    const ws = this.ws, M = this.g.music, el = this.root.querySelector('[data-t="ws"]');
    const have = new Set(M.made.filter((e) => e.ws).map((e) => e.ws)); M.made.forEach((e) => e.from && have.add(e.from));
    el.innerHTML = `<div class="wsbar"><button class="btn${ws.sort === "new" ? " on" : ""}" data-ws="new">🆕 Newest</button><button class="btn${ws.sort === "top" ? " on" : ""}" data-ws="top">🔥 Most liked</button><button class="btn" data-ws="refresh">↻ Refresh</button><span class="sp" style="flex:1"></span><span class="hint" style="font-size:12px;color:var(--dim)">Publish your own from My Songs (⬆ Publish).</span></div>
      <div class="wsmsg${ws.err ? " err" : ""}">${esc(ws.msg || "")}</div>
      <div class="mlist">${(ws.list || []).map((x) => { const id = "ws:" + x.id, liked = ws.liked && ws.liked.has(x.id), saved = have.has(x.id);
        return `<div class="mrow${M.isPlaying(id) ? " cur" : ""}" data-wid="${esc(x.id)}"><button class="btn" data-a="play">${M.isPlaying(id) ? "■ Stop" : "▶ Listen"}</button><span class="nm">${esc(songTitle(x.song))} <small>· ${esc(songBy(x.song))} · ${x.song.bpm} BPM</small></span><span class="tag">♥ ${x.likes}</span>
          <button class="btn${liked ? " off" : ""}" data-a="like">${liked ? "♥ Liked" : "♡ Like"}</button><button class="btn${saved ? " off" : ""}" data-a="save">${saved ? "✓ In My Songs" : "＋ Save"}</button></div>`; }).join("")}</div>`;
  }
  async wsClick(e) {
    const b = e.target.closest("button"); if (!b) return;
    const ws = this.ws, g = this.g, M = g.music;
    if (b.dataset.ws) { if (b.dataset.ws !== "refresh") ws.sort = b.dataset.ws; return this.wsLoad(); }
    const row = b.closest(".mrow"), x = row && (ws.list || []).find((q) => q.id === row.dataset.wid); if (!x) return;
    const a = b.dataset.a, item = { kind: "made", id: "ws:" + x.id, name: songTitle(x.song), by: songBy(x.song), song: x.song };
    if (a === "play") { if (M.isPlaying(item.id)) M.stopNow(); else if (M.inMatch()) M.playNow(item); else M.preview(item); }
    if (a === "save") { if (M.made.some((q) => q.from === x.id || q.ws === x.id)) return; const en = M.saveMade(x.song, {}); if (!en) return g.ui.toast("My Songs is full (40). Remove one first.", "#ff5a6e", 2.6); en.from = x.id; g.persist(); g.ui.toast("Saved “" + item.name + "” to My Songs", "#8fe9ff", 2); }
    if (a === "like") {
      if (ws.liked && ws.liked.has(x.id)) return;
      ws.liked = ws.liked || new Set(); ws.liked.add(x.id); x.likes++; this.renderWs();
      try { const j = await this.api("/like", { id: x.id, uid: this.uid() }); if (j && typeof j.likes === "number") x.likes = j.likes; } catch (er) { /* try again later */ }
    }
    this.renderWs();
  }
  async publish(entry) {
    const g = this.g;
    this._pub = this._pub || new Set(); if (this._pub.has(entry.uid)) return; this._pub.add(entry.uid);
    try {
      const j = await this.api("/publish", { s: packSong(entry.s), uid: this.uid() });
      if (j && j.id) { entry.ws = String(j.id); g.persist(); g.ui.toast("Published “" + songTitle(entry.s) + "” to the Workshop!", "#8fe9ff", 2.6); this.ws.list = null; }
      else g.ui.toast(j && j.error ? j.error : "Couldn't publish right now.", "#ff5a6e", 3);
    } catch (e) { g.ui.toast("Couldn't reach the Workshop. Try again later.", "#ff5a6e", 3); }
    this._pub.delete(entry.uid); this.renderMine();
  }
}
