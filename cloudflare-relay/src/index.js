// Neon Battlegrounds online relay for Cloudflare. Same protocol as the Nova server relay (src/bg-relay.js):
// players simulate their own fighters; a room just forwards snapshots/events. No chat, strict limits.
import { DurableObject } from "cloudflare:workers";

const MAX_ROOM = 8, MAX_MSG = 16000;
const STYLES = ["powerhouse", "brawler", "berserker", "shadow", "speedster", "astral", "tectonic", "frostbite", "deadeye", "ordinary", "weaver", "stormfire", "umbra"];
const cleanName = (n) => String(n || "").replace(/[^A-Za-z0-9_ .-]/g, "").trim().slice(0, 16) || "Fighter";

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/healthz") return new Response("ok", { headers: { "access-control-allow-origin": "*" } });
    if (url.pathname.startsWith("/workshop/")) return env.ROOMS.get(env.ROOMS.idFromName("__WORKSHOP__")).fetch(req); // shared songs (one object keeps them all)
    if (url.pathname !== "/ws") return new Response("Neon Battlegrounds relay", { status: 404 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
    const room = (url.searchParams.get("room") || "").toUpperCase();
    if (!/^([A-Z0-9]{4}|PUB[1-6])$/.test(room)) return new Response("Bad room", { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.buckets = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); // heartbeat, answered without waking the room (free)
  }

  // everyone who has finished joining (works even after the object hibernated)
  members() { return this.ctx.getWebSockets().filter((w) => { const a = w.deserializeAttachment(); return a && a.id; }); }
  info(w) { return w.deserializeAttachment() || {}; }
  host(list) { let h = null; for (const w of list) { const a = this.info(w); if (!h || a.at < h.at) h = a; } return h; }
  send(w, o) { try { w.send(typeof o === "string" ? o : JSON.stringify(o)); } catch (e) { /* closed */ } }

  async fetch(req) {
    if (new URL(req.url).pathname.startsWith("/workshop/")) return this.workshop(req);
    const room = (new URL(req.url).searchParams.get("room") || "").toUpperCase();
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ room, id: 0 });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > MAX_MSG) return;
    // rate limit: 120 msgs/s sustained, bursts up to 240
    const now = Date.now(); let b = this.buckets.get(ws); if (!b) { b = { t: 240, last: now }; this.buckets.set(ws, b); }
    b.t = Math.min(240, b.t + (now - b.last) * 0.12); b.last = now; if (b.t < 1) return; b.t--;
    let m; try { m = JSON.parse(msg); } catch (e) { return; }
    if (!m || typeof m.t !== "string") return;
    const me = this.info(ws);
    if (m.t === "join") {
      if (me.id) return;
      const list = this.members(), pub = me.room.startsWith("PUB");
      if (m.create && list.length) return this.fail(ws, "taken", "That code is taken.");
      if (!m.create && !m.rejoin && !pub && !list.length) return this.fail(ws, "noroom", "No room with that code."); // rejoin = reconnecting, so bring the room back
      if (list.length >= MAX_ROOM) return this.fail(ws, "full", "That room is full (8 players).");
      const h = this.host(list);
      const opts = m.create || (m.rejoin && !list.length) ? { bots: Math.max(0, Math.min(4, m.bots | 0)), diff: ["easy", "normal", "hard"].includes(m.diff) ? m.diff : "normal" } : (h && h.opts) || { bots: pub ? 2 : 0, diff: "normal" };
      const a = { room: me.room, id: 1 + Math.floor(Math.random() * 2e9), at: now + Math.random(), name: cleanName(m.name), style: STYLES.includes(m.style) ? m.style : "brawler", opts };
      ws.serializeAttachment(a);
      const host = (h || a).id;
      this.send(ws, { t: "welcome", id: a.id, room: me.room, pub, host, opts, peers: list.map((w) => { const x = this.info(w); return { id: x.id, name: x.name, style: x.style }; }) });
      for (const w of list) this.send(w, { t: "join", p: { id: a.id, name: a.name, style: a.style }, host });
      return;
    }
    if (!me.id) return;
    if (m.t === "s" || m.t === "e") { const out = JSON.stringify({ t: m.t, f: me.id, d: m.d }); for (const w of this.members()) if (w !== ws) this.send(w, out); }
    else if (m.t === "to") { const to = m.to | 0; for (const w of this.members()) if (this.info(w).id === to) { this.send(w, JSON.stringify({ t: "e", f: me.id, d: m.d })); break; } }
    else if (m.t === "leave") ws.close(1000, "bye");
  }

  fail(ws, code, text) { this.send(ws, { t: "err", code, m: text }); ws.close(1000, code); }

  async webSocketClose(ws) { this.left(ws); }
  async webSocketError(ws) { this.left(ws); }
  left(ws) {
    this.buckets.delete(ws);
    const a = this.info(ws); if (!a.id) return;
    ws.serializeAttachment({ room: a.room, id: 0 });
    const list = this.members().filter((w) => w !== ws), h = this.host(list);
    for (const w of list) this.send(w, { t: "leave", id: a.id, host: h ? h.id : 0 });
  }

  // ---------------- Workshop: songs made in the game's Song Maker ----------------
  // A song is only notes (see checkSong), so there's nothing in it but music. Titles and names come from fixed word lists.
  async workshop(req) {
    const url = new URL(req.url), path = url.pathname.slice("/workshop".length);
    const H = { "access-control-allow-origin": "*", "content-type": "application/json", "cache-control": "no-store" };
    const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
    if (req.method === "OPTIONS") return new Response(null, { headers: Object.assign({ "access-control-allow-methods": "GET,POST", "access-control-allow-headers": "content-type" }, H) });
    await this.wsLoad();
    const ip = String(req.headers.get("x-bg-client") || req.headers.get("cf-connecting-ip") || "?").slice(0, 64);
    if (req.method === "GET" && path === "/list") {
      const sort = url.searchParams.get("sort") === "top" ? "top" : "new", u = url.searchParams.get("u") || "";
      const all = [...this.wsSongs.values()].sort(sort === "top" ? (a, b) => b.likes - a.likes || b.at - a.at : (a, b) => b.at - a.at).slice(0, 80);
      let liked = [];
      if (/^[0-9a-f]{24}$/.test(u)) { const rec = (await this.ctx.storage.get("u:" + u)) || {}; const set = new Set(rec.l || []); liked = all.filter((x) => set.has(x.id)).map((x) => x.id); }
      return out({ songs: all.map((x) => ({ id: x.id, s: x.s, likes: x.likes, at: x.at })), liked });
    }
    if (req.method !== "POST") return out({ error: "Not found" }, 404);
    const text = await req.text(); if (text.length > 3000) return out({ error: "Too big" }, 413);
    let body; try { body = JSON.parse(text); } catch (e) { return out({ error: "Bad request" }, 400); }
    const uid = String(body && body.uid || ""); if (!/^[0-9a-f]{24}$/.test(uid)) return out({ error: "Bad request" }, 400);
    if (path === "/publish") {
      if (!this.wsRate("p:" + ip, 5, 3600e3, false) || !this.wsRate("p:*", 300, 3600e3, false)) return out({ error: "Slow down! You can publish 5 songs an hour." }, 429);
      const song = await checkSong(body.s); if (!song) return out({ error: "That song has a problem (it needs at least a few notes)." }, 400);
      if (STARTER_HASHES.has(song.hash)) return out({ error: "Starter songs can't be published as they are. Change some notes first!" }, 409);
      if (this.wsHashes.has(song.hash)) return out({ error: "That exact song is already in the Workshop." }, 409);
      const rec = (await this.ctx.storage.get("u:" + uid)) || {}, now = Date.now();
      rec.p = (rec.p || []).filter((t) => now - t < 86400e3); if (rec.p.length >= 15) return out({ error: "That's 15 songs today. Come back tomorrow!" }, 429);
      rec.p.push(now);
      const n = ((await this.ctx.storage.get("n")) || 0) + 1, id = n.toString(36);
      const x = { id, s: song.packed, h: song.hash, likes: 0, at: now };
      await this.ctx.storage.put({ n, ["s:" + id]: x, ["u:" + uid]: rec });
      this.wsSongs.set(id, x); this.wsHashes.add(x.h); this.wsRate("p:" + ip, 5, 3600e3); this.wsRate("p:*", 300, 3600e3); // only songs that went in count
      if (this.wsSongs.size > 3000) { // full: drop the least-liked, oldest song
        let worst = null; for (const y of this.wsSongs.values()) if (!worst || y.likes < worst.likes || (y.likes === worst.likes && y.at < worst.at)) worst = y;
        this.wsSongs.delete(worst.id); this.wsHashes.delete(worst.h); await this.ctx.storage.delete("s:" + worst.id);
      }
      return out({ id });
    }
    if (path === "/like") {
      if (!this.wsRate("l:" + ip, 200, 3600e3)) return out({ error: "Slow down!" }, 429);
      const x = this.wsSongs.get(String(body.id || "")); if (!x) return out({ error: "That song isn't in the Workshop any more." }, 404);
      const rec = (await this.ctx.storage.get("u:" + uid)) || {}; rec.l = rec.l || [];
      if (!rec.l.includes(x.id)) { rec.l.push(x.id); if (rec.l.length > 3000) rec.l.shift(); x.likes++; await this.ctx.storage.put({ ["s:" + x.id]: x, ["u:" + uid]: rec }); }
      return out({ likes: x.likes });
    }
    return out({ error: "Not found" }, 404);
  }
  async wsLoad() {
    if (this.wsSongs) return;
    const m = await this.ctx.storage.list({ prefix: "s:" });
    this.wsSongs = new Map(); this.wsHashes = new Set();
    for (const x of m.values()) { this.wsSongs.set(x.id, x); this.wsHashes.add(x.h); }
  }
  wsRate(key, max, win, use = true) { // simple sliding-window limit, kept in memory (use = false just checks)
    const now = Date.now(); this.wsRl = this.wsRl || new Map();
    const l = (this.wsRl.get(key) || []).filter((t) => now - t < win); if (l.length >= max) { this.wsRl.set(key, l); return false; }
    if (!use) return true; l.push(now); this.wsRl.set(key, l); if (this.wsRl.size > 5000) this.wsRl.clear(); return true;
  }
}

// the starter songs that come with the game (by their notes), so they can't be re-published unchanged
const STARTER_HASHES = new Set(["4c4093f896216339bf25", "3d953bf63040bed4e590", "fc174dc46abc2a9b9a86", "39df8dd73224a99db4f4", "a60b71bb522430096216"]);
// a song in its compact form: "1,title,title,name,name,bpm,key,scale,lead,bass,pad|part|part..." where each part is
// "kick,snare,hat,clap,chord,bassline,melody". Anything else is refused. Returns it rebuilt from the checked numbers.
async function checkSong(str) {
  if (typeof str !== "string" || str.length > 1200) return null;
  const parts = str.split("|"); if (parts.length < 2 || parts.length > 5) return null;
  const h = parts[0].split(","); if (h.length !== 11 || !h.every((v) => /^\d{1,3}$/.test(v))) return null;
  const v = h.map(Number), max = [1, 31, 31, 15, 23, 190, 11, 4, 3, 2, 2];
  if (v[0] !== 1 || v.some((x, i) => x > max[i]) || v[5] < 70) return null;
  let notes = 0; const pats = [];
  for (const p of parts.slice(1)) {
    const m = /^(\d{1,5}),(\d{1,5}),(\d{1,5}),(\d{1,5}),([0-7]),([~.0-9a-e]{16}),([~.0-9a-e]{16})$/.exec(p); if (!m) return null;
    const d = m.slice(1, 5).map(Number); if (d.some((x) => x > 65535)) return null;
    for (const x of d) for (let i = 0; i < 16; i++) notes += (x >> i) & 1;
    notes += (m[6] + m[7]).replace(/[~.]/g, "").length;
    pats.push(d.join(",") + "," + m[5] + "," + m[6] + "," + m[7]);
  }
  if (notes < 6) return null;
  const sig = v.slice(5).join(",") + "|" + pats.join("|");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(sig));
  const hash = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 20);
  return { packed: v.join(",") + "|" + pats.join("|"), hash };
}
