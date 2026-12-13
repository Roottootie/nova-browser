// Neon Battlegrounds online relay: tiny room-based WebSocket relay.
// Each player simulates their own fighter and sends snapshots/events; the relay just forwards
// them to the others in the room. No chat, no persistence, strict size and rate limits.
import { WebSocketServer } from "ws";

const MAX_ROOM = 8, MAX_CLIENTS = 300, MAX_ROOMS = 120, MAX_MSG = 16000;
const CODE_CHARS = "BCDFGHJKLMNPQRSTVWXZ23456789"; // no vowels, so codes can't spell words
const STYLES = new Set(["powerhouse", "brawler", "berserker", "shadow", "speedster", "astral", "tectonic", "frostbite", "deadeye", "ordinary", "weaver", "stormfire", "umbra"]);

export function createBgRelay() {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG, perMessageDeflate: false });
  const rooms = new Map();
  let clients = 0;

  const code = () => { let c; do { c = Array.from({ length: 4 }, () => CODE_CHARS[(Math.random() * CODE_CHARS.length) | 0]).join(""); } while (rooms.has(c)); return c; };
  const send = (ws, o) => { if (ws.readyState === 1) ws.send(typeof o === "string" ? o : JSON.stringify(o)); };
  const cleanName = (n) => String(n || "").replace(/[^A-Za-z0-9_ .-]/g, "").trim().slice(0, 16) || "Fighter";

  function leave(ws) {
    const r = ws.room; if (!r) return;
    r.members.delete(ws.id); ws.room = null;
    if (!r.members.size) { rooms.delete(r.code); return; }
    if (r.host === ws.id) r.host = r.members.keys().next().value;
    for (const m of r.members.values()) send(m, { t: "leave", id: ws.id, host: r.host });
  }

  wss.on("connection", (ws) => {
    clients++;
    ws.id = 1 + Math.floor(Math.random() * 2e9); // random ids, so a restarted server never reuses an old player's id
    ws.room = null; ws.alive = true; ws.tokens = 240; ws.last = Date.now(); ws.strikes = 0;
    ws.on("pong", () => { ws.alive = true; });
    ws.on("close", () => { clients--; leave(ws); });
    ws.on("error", () => {});
    ws.on("message", (buf) => {
      if (buf.length === 4 && String(buf) === "ping") { try { ws.send("pong"); } catch { /* closed */ } return; } // heartbeat
      // token bucket: 120 msgs/s sustained, bursts up to 240
      const now = Date.now(); ws.tokens = Math.min(240, ws.tokens + (now - ws.last) * 0.12); ws.last = now;
      if (ws.tokens < 1) { if (++ws.strikes > 300) ws.terminate(); return; }
      ws.tokens--;
      let m; try { m = JSON.parse(buf); } catch { return; }
      if (!m || typeof m.t !== "string") return;
      if (m.t === "join") {
        if (ws.room) return;
        let r = null;
        if (m.create) {
          if (rooms.size >= MAX_ROOMS) return send(ws, { t: "err", m: "The server is full right now. Try again soon." });
          const bots = Math.max(0, Math.min(4, m.bots | 0)), diff = ["easy", "normal", "hard"].includes(m.diff) ? m.diff : "normal";
          r = { code: code(), pub: false, members: new Map(), host: ws.id, opts: { bots, diff } }; rooms.set(r.code, r);
        } else if (m.room) {
          const rc = String(m.room).toUpperCase().slice(0, 4);
          r = rooms.get(rc);
          if (!r && m.rejoin && /^[A-Z0-9]{4}$/.test(rc) && rooms.size < MAX_ROOMS) { // reconnecting after a server restart: bring the room back
            const bots = Math.max(0, Math.min(4, m.bots | 0)), diff = ["easy", "normal", "hard"].includes(m.diff) ? m.diff : "normal";
            r = { code: rc, pub: false, members: new Map(), host: ws.id, opts: { bots, diff } }; rooms.set(rc, r);
          }
          if (!r) return send(ws, { t: "err", m: "No room with that code." });
          if (r.members.size >= MAX_ROOM) return send(ws, { t: "err", m: "That room is full (8 players)." });
        } else {
          for (const x of rooms.values()) if (x.pub && x.members.size < MAX_ROOM) { r = x; break; }
          if (!r) { if (rooms.size >= MAX_ROOMS) return send(ws, { t: "err", m: "The server is full right now. Try again soon." }); r = { code: code(), pub: true, members: new Map(), host: ws.id, opts: { bots: 2, diff: "normal" } }; rooms.set(r.code, r); }
        }
        ws.name = cleanName(m.name); ws.style = STYLES.has(m.style) ? m.style : "brawler";
        r.members.set(ws.id, ws); ws.room = r;
        if (!r.members.has(r.host)) r.host = ws.id;
        send(ws, { t: "welcome", id: ws.id, room: r.code, pub: r.pub, host: r.host, opts: r.opts, peers: [...r.members.values()].filter((x) => x !== ws).map((x) => ({ id: x.id, name: x.name, style: x.style })) });
        for (const x of r.members.values()) if (x !== ws) send(x, { t: "join", p: { id: ws.id, name: ws.name, style: ws.style } });
        return;
      }
      const r = ws.room; if (!r) return;
      if (m.t === "s" || m.t === "e") { // snapshot / event → everyone else in the room
        const out = JSON.stringify({ t: m.t, f: ws.id, d: m.d });
        for (const x of r.members.values()) if (x !== ws) send(x, out);
      } else if (m.t === "to") { // directed event (hits) → one player
        const x = r.members.get(m.to | 0); if (x) send(x, JSON.stringify({ t: "e", f: ws.id, d: m.d }));
      } else if (m.t === "leave") leave(ws);
    });
    if (clients > MAX_CLIENTS) { send(ws, { t: "err", m: "The server is full right now. Try again soon." }); ws.close(); }
  });

  // drop dead connections
  setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch {} } }, 20000).unref();

  return {
    handle(req, socket, head) { wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req)); },
    stats: () => ({ clients, rooms: rooms.size }),
  };
}
