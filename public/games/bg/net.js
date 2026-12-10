// Neon Battlegrounds — online client. Talks to the small relay on the Nova OS server (Render).
// Works from Nova OS (same site) and from the standalone file (connects to the Render address).
const HOST = "nova-browser-89xe.onrender.com";
const onSite = /^https?:$/.test(location.protocol) && location.host && !/^(localhost|127\.)/.test(location.hostname);
const testNet = new URLSearchParams(location.search).get("net"); // testing only: ?net=ws://localhost:PORT/bg/ws
export const NET_URL = testNet && /^wss?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/bg\/ws$/.test(testNet) ? testNet : onSite ? (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/bg/ws" : "wss://" + HOST + "/bg/ws";
const WAKE_URL = onSite ? "/healthz" : "https://" + HOST + "/healthz";
const RATE = 1 / 15;
const r2 = (v) => Math.round(v * 100) / 100;

export class Net {
  constructor(game) { this.g = game; this.ws = null; this.id = 0; this.room = null; this.host = 0; this.opts = {}; this.pending = []; this.sendT = 0; this.open = false; }

  // connect + join a room. Retries while a sleeping server wakes up (about a minute on Render's free plan).
  connect(join, onStatus) {
    return new Promise((resolve, reject) => {
      const start = performance.now(); let done = false, tries = 0;
      if (!testNet) try { fetch(WAKE_URL, { mode: "no-cors", cache: "no-store" }).catch(() => {}); } catch (e) { /* only wakes the server */ }
      const attempt = () => {
        if (done) return;
        tries++;
        let ws;
        try { ws = new WebSocket(NET_URL); } catch (e) { return fail("Couldn't open a connection."); }
        this.ws = ws;
        const timer = setTimeout(() => { try { ws.close(); } catch (e) { /* ignore */ } }, 12000);
        ws.onopen = () => { clearTimeout(timer); this.open = true; onStatus && onStatus("Joining…"); ws.send(JSON.stringify(Object.assign({ t: "join" }, join))); };
        ws.onmessage = (ev) => {
          let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (!done) {
            if (m.t === "welcome") { done = true; this.id = m.id; this.room = m.room; this.host = m.host; this.opts = m.opts || {}; this.pub = m.pub; resolve(m); return; }
            if (m.t === "err") { done = true; reject(new Error(m.m)); try { ws.close(); } catch (e) { /* ignore */ } return; }
          }
          if (m.t === "join" || m.t === "leave") { if (m.host) this.host = m.host; }
          this.g.netMessage(m);
        };
        ws.onclose = () => {
          clearTimeout(timer); this.open = false;
          if (done) { if (this.ws === ws) this.g.netClosed(); return; }
          const waited = (performance.now() - start) / 1000;
          if (waited > 90) return fail("Couldn't reach the server. Try again in a minute.");
          onStatus && onStatus(tries < 2 ? "Connecting…" : "Waking the server up… " + Math.round(waited) + "s (can take up to a minute)");
          setTimeout(attempt, 3000);
        };
        ws.onerror = () => {};
      };
      const fail = (msg) => { if (done) return; done = true; reject(new Error(msg)); };
      onStatus && onStatus("Connecting…");
      attempt();
    });
  }

  close() { const ws = this.ws; this.ws = null; this.open = false; if (ws) { try { ws.send(JSON.stringify({ t: "leave" })); ws.close(); } catch (e) { /* ignore */ } } }
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }

  ev(f, d) { d.i = f.idx; this.send({ t: "e", d }); }
  to(id, d) { this.send({ t: "to", to: id, d }); }
  hit(target, attacker, spec) { this.to(target.owner, Object.assign({ k: "hit", i: target.idx, a: attacker.idx }, spec)); }
  dmg(target, amount, src) { this.to(target.owner, { k: "dmg", i: target.idx, a: src.idx, d: amount }); }
  queue(op) { if (this.pending.length < 120) this.pending.push(op); }

  spawnInfo(f) { return { k: "sp", i: f.idx, n: f.name, s: f.style, av: f.av.desc, bot: f.bot ? 1 : 0 }; }

  // snapshots of every fighter this player owns (their own + bots if they're the host)
  tick(dt, owned) {
    this.sendT -= dt;
    if (this.sendT > 0 || !this.open) return;
    this.sendT = RATE;
    const d = owned.map((f) => {
      const fl = (f.grounded ? 1 : 0) | (f.flying ? 2 : 0) | (f.blocking ? 4 : 0) | (f.tumble ? 8 : 0) | (f.ko ? 16 : 0) | (f.awakened ? 32 : 0) | (f.invisible > 0 ? 64 : 0) | (f.stun > 0 ? 128 : 0) | (f.getUpT > 0 ? 256 : 0) | (f._plowAt && this.g.time - f._plowAt < 0.15 ? 512 : 0) | (f.ultUsed ? 1024 : 0) | (f.action ? 2048 : 0);
      return [f.idx, r2(f.pos.x), r2(f.pos.y), r2(f.pos.z), r2(f.vel.x), r2(f.vel.y), r2(f.vel.z), r2(f.yaw), r2(f.hp), fl, Math.round(f.awaken), f.grabbedBy ? f.grabbedBy.key : 0, f.kills, f.deaths];
    });
    this.send({ t: "s", d });
    if (this.pending.length) { this.send({ t: "e", d: { k: "w", ops: this.pending } }); this.pending = []; }
  }
}
