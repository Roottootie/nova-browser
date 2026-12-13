// Neon Battlegrounds online relay for Cloudflare. Same protocol as the Nova server relay (src/bg-relay.js):
// players simulate their own fighters; a room just forwards snapshots/events. No chat, strict limits.
import { DurableObject } from "cloudflare:workers";

const MAX_ROOM = 8, MAX_MSG = 16000;
const STYLES = ["powerhouse", "brawler", "berserker", "shadow", "speedster", "astral", "tectonic", "frostbite", "deadeye", "ordinary", "weaver", "stormfire"];
const cleanName = (n) => String(n || "").replace(/[^A-Za-z0-9_ .-]/g, "").trim().slice(0, 16) || "Fighter";

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/healthz") return new Response("ok", { headers: { "access-control-allow-origin": "*" } });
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
}
