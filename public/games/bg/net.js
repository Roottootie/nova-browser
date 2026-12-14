// Neon Battlegrounds — online client. Talks to the small relay on the Nova OS server (Render).
// Works from Nova OS (same site) and from the standalone file (connects to the Render address).
const HOST = "nova-browser-89xe.onrender.com";
const onSite = /^https?:$/.test(location.protocol) && location.host && !/^(localhost|127\.)/.test(location.hostname);
const testNet = new URLSearchParams(location.search).get("net"); // testing only: ?net=ws://localhost:PORT/bg/ws
export const NET_URL = testNet && /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/bg\/ws$/.test(testNet) ? testNet : onSite ? (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/bg/ws" : "wss://" + HOST + "/bg/ws";
const WAKE_URL = onSite ? "/healthz" : "https://" + HOST + "/healthz";
// Cloudflare relay (cloudflare-relay/). Paste the address you get from "npx wrangler deploy", e.g. "wss://neon-bg-relay.yourname.workers.dev".
const CF_DEPLOYED = "wss://neon-bg-relay.neonbattlegrounds.workers.dev";
const testCf = new URLSearchParams(location.search).get("cf"); // testing only: ?cf=ws://localhost:8787
const CF_URL = testCf && /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(testCf) ? testCf : CF_DEPLOYED;
// Workshop (shared songs made in the game): the Cloudflare worker keeps them; the Nova server passes requests on to it
// for networks that block workers.dev. Testing only: ?ws=http://localhost:PORT
const testWs = new URLSearchParams(location.search).get("ws");
export const WORKSHOP_URLS = testWs && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(testWs) ? [testWs + "/workshop"]
  : [CF_URL.replace(/^ws/, "http") + "/workshop", (onSite ? location.origin : "https://" + HOST) + "/bg/workshop"];
const RATE = 1 / 15, SB_RATE = 1 / 10; // the Supabase backup sends fewer, bundled messages (it bills per message)
const SB_URL = "https://yfbepscvhjshvnayrsnr.supabase.co", SB_KEY = "sb_publishable_2NuSSKQc3DvTMloTA2eLwA_T0m4tJd0"; // same public project + key Neon Arena uses
const r2 = (v) => Math.round(v * 100) / 100;

export class Net {
  constructor(game) { this.g = game; this.ws = null; this.id = 0; this.room = null; this.host = 0; this.opts = {}; this.pending = []; this.outbox = []; this.evq = []; this.toq = new Map(); this.sendT = 0; this.open = false; this.kind = "ws"; this.lastRx = 0; }

  // heartbeat: ping every 3s; if nothing at all comes back for 10s the connection is dead (even if the browser didn't notice).
  // While this tab is hidden the game loop stops, so this also keeps sending our position (flagged as away).
  startHeartbeat() {
    clearInterval(this.hb); this.lastRx = performance.now();
    this.hb = setInterval(() => {
      if (!this.open) return;
      if (this.ws && this.ws.readyState === 1) { try { this.ws.send("ping"); } catch (e) { /* closing */ } }
      if (this.kind !== "sb" && performance.now() - this.lastRx > 10000) { this.dead(); return; }
      if (document.hidden) this.tick(1, this.g.fighters.filter((f) => !f.remote && f.key), true);
    }, 3000);
  }
  dead() {
    const ws = this.ws; this.ws = null; this.open = false; clearInterval(this.hb);
    try { ws && ws.close(); } catch (e) { /* ignore */ }
    this.g.netClosed();
  }

  // connect + join a room. Tries the Nova server first; if it can't be reached (asleep too long,
  // down or blocked) it switches to the Supabase backup. pref: "auto" | "ws" | "sb"
  async connect(join, onStatus, pref = "auto") {
    if (CF_URL && (pref === "auto" || pref === "cf")) {
      try { return await this.connectCf(join, onStatus); }
      catch (e) {
        if (pref === "cf" || e.code === "full") throw e;
        onStatus && onStatus(e.code === "noroom" ? "Checking the other servers for that room…" : "Trying the next server…");
      }
    }
    if (pref === "cf") throw Object.assign(new Error("The Cloudflare server isn't set up yet."), { code: "unreachable" });
    if (pref !== "sb") {
      try {
        if (join.ranked) { // ranked rooms RNK1..RNK6 (made on demand, like a reconnect)
          for (let n = 1; n <= 6; n++) { try { return await this.connectWs(Object.assign({}, join, { room: "RNK" + n, rejoin: true, bots: 2, diff: "normal" }), onStatus, pref === "ws" ? 90 : 25); } catch (e) { if (e.code !== "full") throw e; } }
          throw Object.assign(new Error("All ranked rooms are full. Try again soon."), { code: "full" });
        }
        return await this.connectWs(join, onStatus, pref === "ws" ? 90 : 25);
      }
      catch (e) {
        if (pref === "ws" || e.code === "full" || e.code === "busy") throw e;
        if (e.code === "noroom") { onStatus && onStatus("Checking the backup server for that room…"); }
        else onStatus && onStatus("Nova server isn't answering, switching to the backup (Supabase)…");
      }
    }
    return this.connectSb(join, onStatus);
  }

  // Cloudflare: one Durable Object per room, so the room code goes in the address
  async connectCf(join, onStatus) {
    const CH = "BCDFGHJKLMNPQRSTVWXZ23456789", code = () => Array.from({ length: 4 }, () => CH[(Math.random() * CH.length) | 0]).join("");
    const go = (room, j) => this.connectWs(j, onStatus, 10, CF_URL + "/ws?room=" + room, "cf");
    if (join.create) { for (let k = 0; k < 4; k++) { try { return await go(code(), join); } catch (e) { if (e.code !== "taken") throw e; } } }
    if (join.ranked) {
      for (let n = 1; n <= 6; n++) { try { return await go("RNK" + n, Object.assign({}, join, { rejoin: true, bots: 2, diff: "normal" })); } catch (e) { if (e.code !== "full") throw e; } }
      throw Object.assign(new Error("All ranked rooms are full. Try again soon."), { code: "full" });
    }
    if (join.room) return go(String(join.room).toUpperCase(), join);
    for (let n = 1; n <= 6; n++) { try { return await go("PUB" + n, join); } catch (e) { if (e.code !== "full") throw e; } }
    throw Object.assign(new Error("All public rooms are full. Try a private room."), { code: "full" });
  }

  connectWs(join, onStatus, maxWait, url = NET_URL, kind = "ws") {
    this.kind = kind;
    return new Promise((resolve, reject) => {
      const start = performance.now(); let done = false, tries = 0;
      if (kind === "ws" && !testNet) try { fetch(WAKE_URL, { mode: "no-cors", cache: "no-store" }).catch(() => {}); } catch (e) { /* only wakes the server */ }
      const fail = (msg, code) => { if (done) return; done = true; const e = new Error(msg); e.code = code; reject(e); };
      const attempt = () => {
        if (done) return;
        tries++;
        let ws;
        try { ws = new WebSocket(url); } catch (e) { return fail("Couldn't open a connection.", "unreachable"); }
        this.ws = ws;
        const timer = setTimeout(() => { try { ws.close(); } catch (e) { /* ignore */ } }, 12000);
        ws.onopen = () => { clearTimeout(timer); this.open = true; onStatus && onStatus("Joining…"); ws.send(JSON.stringify(Object.assign({ t: "join" }, join))); };
        ws.onmessage = (ev) => {
          this.lastRx = performance.now();
          if (ev.data === "pong") return;
          let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (!done) {
            if (m.t === "welcome") { done = true; this.id = m.id; this.room = m.room; this.host = m.host; this.opts = m.opts || {}; this.pub = m.pub; this.startHeartbeat(); resolve(m); return; }
            if (m.t === "err") { this.ws = null; try { ws.close(); } catch (e) { /* ignore */ } return fail(m.m, m.code || (/code/.test(m.m) ? "noroom" : /full \(/.test(m.m) ? "full" : "busy")); }
          }
          if (m.t === "join" || m.t === "leave") { if (m.host) this.host = m.host; }
          this.g.netMessage(m);
        };
        ws.onclose = () => {
          clearTimeout(timer);
          if (done) { if (this.ws === ws) { this.open = false; clearInterval(this.hb); this.g.netClosed(); } return; }
          this.open = false;
          const waited = (performance.now() - start) / 1000;
          if (waited > maxWait) return fail(kind === "cf" ? "Couldn't reach the Cloudflare server." : "Couldn't reach the Nova server.", "unreachable");
          onStatus && onStatus(kind === "cf" ? "Connecting…" : tries < 2 ? "Connecting…" : "Waking the server up… " + Math.round(waited) + "s");
          setTimeout(attempt, 3000);
        };
        ws.onerror = () => {};
      };
      onStatus && onStatus("Connecting…");
      attempt();
    });
  }

  // ---------- Supabase backup: rooms via Realtime presence, messages via broadcast ----------
  async loadSupabase() {
    if (window.supabase && window.supabase.createClient) return window.supabase;
    await new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "/vendor/supabase/supabase.js"; sc.onload = res; sc.onerror = () => rej(new Error("Couldn't load the backup.")); document.head.appendChild(sc); });
    return window.supabase;
  }

  async connectSb(join, onStatus) {
    this.kind = "sb";
    onStatus && onStatus("Connecting to the backup…");
    let lib; try { lib = await this.loadSupabase(); } catch (e) { const er = new Error("Couldn't reach either server. Check your internet and try again."); er.code = "unreachable"; throw er; }
    if (!this.sb) this.sb = lib.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 40 } } });
    this.id = 1 + Math.floor(Math.random() * 2e9);
    const meta = { id: this.id, name: join.name, style: join.style, at: Date.now() + Math.random() };
    const tryRoom = (code, pub, create) => new Promise((resolve, reject) => {
      const ch = this.sb.channel("nbg-" + code, { config: { broadcast: { self: false, ack: false }, presence: { key: String(this.id) } } });
      let synced = false;
      const members = () => { const st = ch.presenceState(), out = []; for (const k in st) for (const m of st[k]) if (m && m.id) { out.push(m); break; } return out; };
      const hostOf = (list) => list.slice().sort((a, b) => a.at - b.at || a.id - b.id)[0];
      const timer = setTimeout(() => { if (!synced) { this.sb.removeChannel(ch); reject(Object.assign(new Error("Couldn't reach either server. Check your internet and try again."), { code: "unreachable" })); } }, 15000);
      ch.on("broadcast", { event: "m" }, ({ payload }) => { if (synced) this.sbIn(payload); });
      ch.on("presence", { event: "sync" }, () => {
        const list = members();
        if (!synced) {
          if (!list.some((m) => m.id === this.id)) return; // wait until we see ourselves
          synced = true; clearTimeout(timer);
          const others = list.filter((m) => m.id !== this.id);
          if (!create && !pub && !others.length) { this.sb.removeChannel(ch); return reject(Object.assign(new Error("No room with that code."), { code: "noroom" })); }
          if (others.length >= 8) { this.sb.removeChannel(ch); return reject(Object.assign(new Error("full"), { code: "full" })); }
          const host = hostOf(list);
          this.opts = (create ? { bots: Math.max(0, Math.min(4, join.bots | 0)), diff: join.diff || "normal" } : host.opts) || { bots: pub ? 2 : 0, diff: "normal" };
          meta.opts = this.opts; ch.track(meta);
          this.ch = ch; this.room = code; this.pub = pub; this.host = host.id; this.open = true; this.known = new Set(others.map((m) => m.id)); this.startHeartbeat();
          return resolve({ t: "welcome", id: this.id, room: code, pub, host: this.host, opts: this.opts, peers: others });
        }
        // later changes → join / leave notices like the Nova server sends
        const ids = new Set(list.map((m) => m.id)), host = hostOf(list);
        if (host) this.host = host.id;
        for (const m of list) if (m.id !== this.id && !this.known.has(m.id)) { this.known.add(m.id); this.g.netMessage({ t: "join", p: { id: m.id, name: m.name, style: m.style }, host: this.host }); }
        for (const id of [...this.known]) if (!ids.has(id)) { this.known.delete(id); this.g.netMessage({ t: "leave", id, host: this.host }); }
      });
      ch.subscribe((status) => {
        if (status === "SUBSCRIBED") ch.track(meta);
        else if ((status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") && synced && this.ch === ch) { this.open = false; this.g.netClosed(); }
      });
    });
    const CH = "BCDFGHJKLMNPQRSTVWXZ23456789";
    if (join.ranked) {
      for (let n = 1; n <= 6; n++) { try { onStatus && onStatus("Finding a ranked room (backup)…"); return await tryRoom("RNK" + n, true, false); } catch (e) { if (e.code !== "full") throw e; } }
      throw Object.assign(new Error("All ranked rooms are full. Try again soon."), { code: "full" });
    }
    if (join.create) { const code = Array.from({ length: 4 }, () => CH[(Math.random() * CH.length) | 0]).join(""); return tryRoom(code, false, true); }
    if (join.room) {
      try { const rc = String(join.room).toUpperCase(); return await tryRoom(rc, /^PUB/.test(rc), !!join.rejoin); }
      catch (e) { if (e.code === "full") throw Object.assign(new Error("That room is full (8 players)."), { code: "full" }); throw e; }
    }
    for (let n = 1; n <= 6; n++) { // public rooms
      try { onStatus && onStatus("Finding a room (backup)…"); return await tryRoom("PUB" + n, true, false); }
      catch (e) { if (e.code !== "full") throw e; }
    }
    throw Object.assign(new Error("All public rooms are full. Try a private room."), { code: "full" });
  }

  sbIn(p) {
    if (!p || !Array.isArray(p.m)) return;
    const from = p.f | 0;
    for (const m of p.m.slice(0, 40)) {
      if (!m || typeof m.t !== "string") continue;
      if (m.t === "to") { if ((m.to | 0) === this.id) this.g.netMessage({ t: "e", f: from, d: m.d }); }
      else if (m.t === "s" || m.t === "e") this.g.netMessage({ t: m.t, f: from, d: m.d });
    }
  }

  close() {
    const ws = this.ws; this.ws = null; this.open = false; clearInterval(this.hb);
    if (ws) { try { ws.send(JSON.stringify({ t: "leave" })); ws.close(); } catch (e) { /* ignore */ } }
    if (this.ch) { const ch = this.ch; this.ch = null; try { ch.untrack(); this.sb.removeChannel(ch); } catch (e) { /* ignore */ } }
  }
  send(o) {
    if (this.kind === "sb") { if (this.ch && this.outbox.length < 60) this.outbox.push(o); return; } // bundled and sent each tick
    if (o.t === "e") { if (this.evq.length < 200) this.evq.push(o.d); return; } // everything from one frame goes out as one message
    if (o.t === "to") { const q = this.toq.get(o.to) || []; if (q.length < 100) q.push(o.d); this.toq.set(o.to, q); return; }
    this.raw(o);
  }
  raw(o) { if (this.ws && this.ws.readyState === 1) { try { this.ws.send(JSON.stringify(o)); } catch (e) { /* closing */ } } }
  flushQ() {
    const pack = (l) => (l.length === 1 ? l[0] : { k: "b", l });
    for (let i = 0; i < this.evq.length; i += 40) this.raw({ t: "e", d: pack(this.evq.slice(i, i + 40)) });
    this.evq = [];
    for (const [to, l] of this.toq) for (let i = 0; i < l.length; i += 40) this.raw({ t: "to", to, d: pack(l.slice(i, i + 40)) });
    this.toq.clear();
  }
  flushSb() {
    if (!this.ch || !this.outbox.length) return;
    const m = this.outbox; this.outbox = [];
    this.ch.send({ type: "broadcast", event: "m", payload: { f: this.id, m } });
  }

  ev(f, d) { d.i = f.idx; this.send({ t: "e", d }); }
  to(id, d) { this.send({ t: "to", to: id, d }); }
  hit(target, attacker, spec) { this.to(target.owner, Object.assign({ k: "hit", i: target.idx, a: attacker.idx }, spec)); }
  dmg(target, amount, src) { this.to(target.owner, { k: "dmg", i: target.idx, a: src.idx, d: amount }); }
  queue(op) { if (this.pending.length < 120) this.pending.push(op); }

  spawnInfo(f) { return { k: "sp", i: f.idx, n: f.name, s: f.style, a: f.asc3 ? 3 : f.asc | 0, av: f.av.desc, bot: f.bot ? 1 : 0, tm: f.team === "blue" || f.team === "red" ? f.team : "" }; }

  // snapshots of every fighter this player owns (their own + bots if they're the host)
  tick(dt, owned, force) {
    this.sendT -= dt;
    if ((this.sendT > 0 && !force) || !this.open) { if (this.kind !== "sb") this.flushQ(); return; }
    this.sendT = this.kind === "sb" ? SB_RATE : RATE;
    const away = document.hidden ? 4096 : 0, st = Math.round(performance.now()) / 1000; // when we sent it (for smooth playback on the other end)
    const d = owned.map((f) => {
      const fl = (f.grounded ? 1 : 0) | (f.flying ? 2 : 0) | (f.blocking ? 4 : 0) | (f.tumble ? 8 : 0) | (f.ko ? 16 : 0) | (f.awakened ? 32 : 0) | (f.invisible > 0 ? 64 : 0) | (f.stun > 0 ? 128 : 0) | (f.getUpT > 0 ? 256 : 0) | (f._plowAt && this.g.time - f._plowAt < 0.15 ? 512 : 0) | (f.ultUsed ? 1024 : 0) | (f.action ? 2048 : 0) | (f.iceT > 0 ? 8192 : 0) | (f.chill > 0 ? 16384 : 0) | (f.snare > 0 ? 32768 : 0) | (f.rev ? 65536 : 0) | away;
      return [f.idx, r2(f.pos.x), r2(f.pos.y), r2(f.pos.z), r2(f.vel.x), r2(f.vel.y), r2(f.vel.z), r2(f.yaw), r2(f.hp), fl, Math.round(f.awaken), f.grabbedBy ? f.grabbedBy.key : 0, f.kills, f.deaths, st, f.rev && f.in && f.in.aim ? r2(f.in.aim.y) : 0];
    });
    if (this.kind === "sb") this.send({ t: "s", d }); else this.raw({ t: "s", d });
    if (this.pending.length) { this.send({ t: "e", d: { k: "w", ops: this.pending } }); this.pending = []; }
    if (this.kind === "sb") this.flushSb(); else this.flushQ();
  }
}
