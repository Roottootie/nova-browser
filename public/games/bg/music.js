// Battle music. Two kinds of songs:
//  - songs from your device: kept in this browser (IndexedDB) and only ever played for you
//  - songs made in the game (Song Maker / Workshop / starters): just notes, so the online host can play them for the room
import { SongPlayer, STARTERS, cleanSong, packSong, unpackSong, songTitle, songBy } from "./songs.js";

const DB = "neonBG_music", STORE = "songs", MAX_SONGS = 12, MAX_MB = 40;
function idb() {
  return new Promise((res, rej) => {
    try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }
    catch (e) { rej(e); }
  });
}
const tx = (db, mode, fn) => new Promise((res, rej) => { const t = db.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); });
export const madeItem = (e) => ({ kind: "made", id: e.uid, name: songTitle(e.s), by: songBy(e.s), song: e.s, entry: e });

export class Music {
  constructor(g) {
    this.g = g; this.songs = []; this.cur = null; this.url = null; this.vol = 0; this.want = false; this.order = 0; this.room = null; this.applied = -1;
    const a = this.a = new Audio(); a.preload = "auto";
    a.addEventListener("ended", () => { if (this.previewing) { this.stopNow(); if (g.ui && g.ui.renderMusic) g.ui.renderMusic(); } else if (this.want && this.cur && this.cur.kind === "file") this.next(); });
    a.addEventListener("error", () => { if (this.cur && this.cur.kind === "file" && this.want && this.a.src) { this.g.ui.toast("Couldn't play “" + this.cur.name + "”", "#ff5a6e", 2.5); if (!this.previewing) this.next(); } });
    this.ready = this.load();
  }
  async load() {
    try { this.db = await idb(); this.songs = (await tx(this.db, "readonly", (s) => s.getAll())) || []; this.songs.sort((x, y) => x.at - y.at); }
    catch (e) { this.db = null; } // storage blocked: songs last until the page closes
    return this.songs;
  }
  get settings() { const s = this.g.save; return { on: s.music !== false, vol: s.musicVol ?? 0.6, loop: !!s.musicLoop, shuffle: !!s.musicShuffle, share: s.shareMusic !== false, hear: s.hearHost !== false }; }

  // ---------- songs made in the game ----------
  get made() { const s = this.g.save; if (!Array.isArray(s.made)) s.made = []; return s.made; }
  starters() { return STARTERS.map((s, i) => ({ uid: "st" + i, s, starter: true })); }
  allMade() { return [...this.starters(), ...this.made.filter((e) => e && e.s)]; }
  saveMade(song, opts = {}) {
    const s = cleanSong(song); if (!s) return null;
    const L = this.made; let e = opts.uid && L.find((x) => x.uid === opts.uid);
    if (e) { e.s = s; e.at = Date.now(); if (opts.mine) e.mine = true; }
    else { if (L.length >= 40) return null; e = { uid: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), s, mine: !!opts.mine, ws: opts.ws || null, at: Date.now() }; L.push(e); }
    this.g.persist(); return e;
  }
  removeMade(uid) { const L = this.made, i = L.findIndex((x) => x.uid === uid); if (i >= 0) L.splice(i, 1); if (this.cur && this.cur.id === uid) { if (this.previewing || !this.inMatch()) this.stopNow(); else this.next(); } this.g.persist(); }
  inPlaylist(id) { const off = this.g.save.plOff || {}; return !off[id]; }
  setInPlaylist(id, on) { const s = this.g.save; s.plOff = s.plOff || {}; if (on) delete s.plOff[id]; else s.plOff[id] = 1; this.g.persist(); }

  // ---------- songs from your device ----------
  async add(files) {
    const added = [], bad = [];
    for (const f of files) {
      if (this.songs.length >= MAX_SONGS) { bad.push(f.name + " (song list is full)"); continue; }
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i.test(f.name)) { bad.push(f.name + " (not a sound file)"); continue; }
      if (f.size > MAX_MB * 1048576) { bad.push(f.name + ` (over ${MAX_MB} MB)`); continue; }
      const song = { id: "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Song", type: f.type, blob: f, at: Date.now() };
      if (this.db) { try { await tx(this.db, "readwrite", (s) => s.put(song)); } catch (e) { bad.push(f.name + " (browser storage is full)"); continue; } }
      this.songs.push(song); added.push(song);
    }
    return { added, bad };
  }
  async remove(id) {
    if (this.cur && this.cur.id === id) { if (this.previewing || !this.inMatch()) this.stopNow(); else this.next(); }
    this.songs = this.songs.filter((s) => s.id !== id);
    if (this.db) try { await tx(this.db, "readwrite", (s) => s.delete(id)); } catch (e) { /* gone anyway */ }
  }
  fileItem(f) { return { kind: "file", id: f.id, name: f.name, blob: f.blob }; }

  // ---------- picking and playing ----------
  playlist() { return [...this.songs.map((f) => this.fileItem(f)), ...this.allMade().map(madeItem)].filter((x) => this.inPlaylist(x.id)); }
  pick() {
    const L = this.playlist(); if (!L.length) return null;
    if (this.settings.shuffle && L.length > 1) { let s, n = 0; do s = L[Math.floor(Math.random() * L.length)]; while (this.cur && s.id === this.cur.id && ++n < 20); return s; }
    const s = L[this.order % L.length]; this.order++; return s;
  }
  player() {
    if (this.sp) return this.sp;
    this.g.sfx.init(); const ctx = this.g.sfx.ctx; if (!ctx) return null;
    this.sp = new SongPlayer(ctx); return this.sp;
  }
  stopSource() { this.a.pause(); if (this.sp) { this.sp.stop(); this.sp.setVolume(0); } this.applied = -1; }
  start(item, opts = {}) {
    this.stopSource(); this.cur = item; this.t0 = performance.now();
    if (!item) return;
    if (item.kind === "file") {
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(item.blob); this.a.src = this.url; this.a.currentTime = 0; this.a.loop = this.settings.loop && !opts.preview; this.a.volume = 0;
      const p = this.a.play(); if (p && p.catch) p.catch(() => { this._blocked = true; });
    } else { const sp = this.player(); if (sp) sp.play(item.song); }
    if (!opts.preview && this.g.ui) this.g.ui.toast("♪ " + item.name + (item.by ? " · " + item.by : "") + (opts.room ? " (host's pick)" : ""), "#8fe9ff", 2.4);
    if (!opts.preview && !opts.room) this.share();
    if (this.g.ui && this.g.ui.renderMusic) this.g.ui.renderMusic();
  }
  // a fight starts
  matchStart() {
    this.previewing = false; this.room = null; this._shared = undefined;
    if (!this.settings.on) { this.want = false; this.stopSource(); this.cur = null; return; }
    const it = this.pick(); if (!it) { this.want = false; return; }
    this.want = true; this.vol = 0; this.start(it);
  }
  next() { if (this.room) return; const it = this.pick(); if (!it) { this.want = false; return; } this.start(it); }
  playNow(item) { this.previewing = false; this.room = null; this.want = true; this.start(item); }
  stopNow() { const was = this.cur; this.want = false; this.previewing = false; this.vol = 0; this.stopSource(); this.cur = null; if (was) this.share(); }
  preview(item) {
    if (this.cur && this.cur.id === item.id && (this.previewing || this.want)) { this.stopNow(); return false; }
    this.previewing = true; this.want = true; this.start(item, { preview: true }); this.vol = this.settings.vol * this.g.save.vol; return true;
  }
  inMatch() { return ["play", "paused", "photo", "killcam", "ended", "tips"].includes(this.g.state) && !!this.g.player; }
  isPlaying(id) { return !!(this.cur && this.cur.id === id && this.want); }

  // ---------- online: the host's music plays for the whole room ----------
  isHost() { const g = this.g, n = g.net; return !!(n && g.mode && g.mode.online && n.host === n.id); }
  share(to) {
    const n = this.g.net; if (!this.isHost()) return;
    const c = this.cur, song = this.settings.share && this.want && !this.previewing && c && c.kind === "made" ? packSong(c.song) : null;
    const d = { k: "mus", s: song };
    if (to) { if (song) n.to(to, d); return; }
    if (song !== this._shared) { n.send({ t: "e", d }); this._shared = song; }
  }
  fromHost(from, d) {
    const n = this.g.net; if (!n || from !== n.host || from === n.id) return;
    const song = typeof d.s === "string" ? unpackSong(d.s) : null;
    if (!song) { if (this.room) { this.room = null; this.next(); } return; } // the host stopped sharing: back to your own music
    if (!this.settings.hear || !this.settings.on) return;
    const key = packSong(song); if (this.room === key) return;
    this.room = key; this.previewing = false; this.want = true;
    this.start({ kind: "made", id: "room", name: songTitle(song), by: songBy(song), song }, { room: true });
  }

  // every frame: fade in, duck while paused or in the kill cam, fade out when the fight is over
  tick(dt) {
    const g = this.g, st = g.state, s = this.settings, ui = g.ui, maker = g.musicUI && g.musicUI.makerPlaying;
    const open = (id) => { const el = document.getElementById(id); return el && !el.hidden; };
    if (this.previewing) {
      if (!open("settings") && !open("music")) { this.stopNow(); if (ui && ui.renderMusic) ui.renderMusic(); return; }
      this.apply(maker ? 0 : s.vol * g.save.vol); return;
    }
    if (this._shared === undefined && this.isHost()) this.share(); // just became (or started as) the room's host
    let target = 0;
    if (this.want && s.on) {
      if (st === "play" || st === "photo") target = g.killcam && g.killcam.on ? 0.4 : 1;
      else if (st === "killcam") target = 0.4;
      else if (st === "paused" || st === "tips") target = 0.35;
      else if (st === "ended") target = 0.55;
      else { this.want = false; this.room = null; } // back at the menu
    }
    if (maker) target = 0;
    if (this._blocked && target > 0 && this.cur && this.cur.kind === "file" && this.a.paused) { this._blocked = false; this.a.play().catch(() => {}); } // the browser wanted a click first
    target *= s.vol * g.save.vol;
    const rate = target > this.vol ? 0.4 : st === "ended" || !this.want ? 0.3 : 1.5; // gentle fade in/out, quick duck
    this.vol = target > this.vol ? Math.min(target, this.vol + dt * rate) : Math.max(target, this.vol - dt * rate);
    this.apply(this.vol);
    if (!this.want && this.vol <= 0.001 && this.cur) { this.stopSource(); this.cur = null; if (ui && ui.renderMusic) ui.renderMusic(); }
    // songs made in the game loop forever on their own: move on after a few times through (unless set to repeat)
    const c = this.cur;
    if (c && c.kind === "made" && this.want && !this.room && !s.loop && st === "play") {
      const loopSec = (c.song.pats.length * 16 * 60) / c.song.bpm / 4, played = (performance.now() - this.t0) / 1000;
      if (played > Math.max(60, loopSec * 3)) this.next();
    }
  }
  apply(v) {
    v = Math.max(0, Math.min(1, v)); if (Math.abs(v - this.applied) < 0.004) return; this.applied = v;
    if (this.cur && this.cur.kind === "file") this.a.volume = v; else if (this.sp) this.sp.setVolume(v);
  }
  applyLoop() { if (this.cur && this.cur.kind === "file") this.a.loop = this.settings.loop; }
}
