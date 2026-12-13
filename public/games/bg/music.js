// Battle music: songs the player adds from their own device. Kept in this browser (IndexedDB) and played
// only here. Nothing is uploaded or sent to other players online.
const DB = "neonBG_music", STORE = "songs", MAX_SONGS = 12, MAX_MB = 40;

function idb() {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
}
const tx = (db, mode, fn) => new Promise((res, rej) => { const t = db.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); });

export class Music {
  constructor(g) {
    this.g = g; this.songs = []; this.cur = null; this.url = null; this.vol = 0; this.want = false; this.order = 0;
    const a = this.a = new Audio(); a.preload = "auto";
    a.addEventListener("ended", () => { if (this.want) this.next(); });
    a.addEventListener("error", () => { if (this.cur && this.want) { this.g.ui.toast("Couldn't play “" + this.cur.name + "”", "#ff5a6e", 2.5); this.want = false; } });
    this.ready = this.load();
  }
  async load() {
    try { this.db = await idb(); this.songs = (await tx(this.db, "readonly", (s) => s.getAll())) || []; this.songs.sort((x, y) => x.at - y.at); }
    catch (e) { this.db = null; } // storage blocked: songs last until the page closes
    return this.songs;
  }
  get settings() { const s = this.g.save; return { on: s.music !== false, vol: s.musicVol ?? 0.6, loop: !!s.musicLoop, shuffle: !!s.musicShuffle }; }

  async add(files) {
    const added = [], bad = [];
    for (const f of files) {
      if (this.songs.length >= MAX_SONGS) { bad.push(f.name + " (song list is full)"); continue; }
      if (!/^audio\//.test(f.type) && !/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i.test(f.name)) { bad.push(f.name + " (not a sound file)"); continue; }
      if (f.size > MAX_MB * 1048576) { bad.push(f.name + ` (over ${MAX_MB} MB)`); continue; }
      const song = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: f.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Song", type: f.type, blob: f, at: Date.now() };
      if (this.db) { try { await tx(this.db, "readwrite", (s) => s.put(song)); } catch (e) { bad.push(f.name + " (browser storage is full)"); continue; } }
      this.songs.push(song); added.push(song);
    }
    return { added, bad };
  }
  async remove(id) {
    if (this.cur && this.cur.id === id) this.stopNow();
    this.songs = this.songs.filter((s) => s.id !== id);
    if (this.db) try { await tx(this.db, "readwrite", (s) => s.delete(id)); } catch (e) { /* gone anyway */ }
  }

  pick() {
    const L = this.songs; if (!L.length) return null;
    if (this.settings.shuffle && L.length > 1) { let s; do s = L[Math.floor(Math.random() * L.length)]; while (s === this.cur); return s; }
    const s = L[this.order % L.length]; this.order++; return s;
  }
  setSong(song) {
    if (this.url) URL.revokeObjectURL(this.url);
    this.cur = song; this.url = URL.createObjectURL(song.blob); this.a.src = this.url; this.a.currentTime = 0;
  }
  // a fight starts
  matchStart() {
    this.previewing = false;
    if (!this.settings.on || !this.songs.length) { this.want = false; return; }
    const s = this.pick(); if (!s) return;
    this.setSong(s); this.a.loop = this.settings.loop; this.vol = 0; this.a.volume = 0; this.want = true;
    this.play();
    if (this.g.ui && this.settings.on) this.g.ui.toast("♪ " + s.name, "#8fe9ff", 2.2);
  }
  next() { const s = this.pick(); if (!s) return; this.setSong(s); this.a.loop = this.settings.loop; this.play(); }
  play() { const p = this.a.play(); if (p && p.catch) p.catch(() => { this._blocked = true; }); }
  stopNow() { this.want = false; this.a.pause(); this.vol = 0; this.a.volume = 0; }
  preview(song) {
    if (this.previewing && this.cur && this.cur.id === song.id && !this.a.paused) { this.stopNow(); this.previewing = false; return false; }
    this.setSong(song); this.a.loop = false; this.previewing = true; this.want = true; this.vol = this.settings.vol; this.a.volume = this.vol * this.g.save.vol; this.play(); return true;
  }

  // every frame: fade in, duck while paused or in the kill cam, fade out when the fight is over
  tick(dt) {
    const g = this.g, st = g.state, s = this.settings;
    if (this.previewing) { const sp = document.getElementById("settings"); if (sp && sp.hidden) { this.previewing = false; this.stopNow(); if (this.g.ui.renderSongs) this.g.ui.renderSongs(); return; } if (st === "play") { this.previewing = false; } else { this.a.volume = Math.min(1, s.vol * g.save.vol); return; } }
    if (!this.want) { if (!this.a.paused && this.vol <= 0.001) this.a.pause(); }
    let target = 0;
    if (this.want && s.on) {
      if (st === "play" || st === "photo") target = g.killcam && g.killcam.on ? 0.4 : 1;
      else if (st === "killcam") target = 0.4;
      else if (st === "paused") target = 0.35;
      else if (st === "ended") target = 0.55;
      else { this.want = false; } // back at the menu
    }
    if (this._blocked && target > 0 && this.a.paused) { this._blocked = false; this.play(); } // the browser wanted a click first
    target *= s.vol * g.save.vol;
    const rate = target > this.vol ? 0.4 : st === "ended" || !this.want ? 0.3 : 1.5; // gentle fade in/out, quick duck
    this.vol = target > this.vol ? Math.min(target, this.vol + dt * rate) : Math.max(target, this.vol - dt * rate);
    this.a.volume = Math.max(0, Math.min(1, this.vol));
    if (!this.want && this.vol <= 0.001 && !this.a.paused) this.a.pause();
  }
  applyLoop() { this.a.loop = this.settings.loop; }
}
