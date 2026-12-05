importScripts("/scram/scramjet.all.js");
const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/* ---- content filter: show a friendly page for blocked sites (the server blocks them either way) ---- */
let patterns = null, loadedAt = 0;
async function blockList() {
  if (patterns && Date.now() - loadedAt < 10 * 60 * 1000) return patterns;
  try { const r = await fetch("/filter-list.json", { cache: "no-store" }); const j = await r.json(); patterns = j.patterns.map((s) => new RegExp(s, "i")); loadedAt = Date.now(); }
  catch { patterns = patterns || []; }
  return patterns;
}
function realUrl(reqUrl) {
  try { const u = new URL(reqUrl), pre = "/scramjet/"; if (!u.pathname.startsWith(pre)) return null; return new URL(decodeURIComponent(u.pathname.slice(pre.length) + u.search)); }
  catch { return null; }
}
const blockedPage = (host) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Blocked</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:15px system-ui,"Segoe UI",sans-serif;background:#f4f5fb;color:#22253a}
div{max-width:440px;padding:32px;text-align:center}b{display:block;font-size:56px;margin-bottom:6px}h1{font-size:22px;margin:0 0 8px}
p{color:#5b6078;line-height:1.5;margin:0 0 6px}code{background:#e6e8f3;padding:2px 6px;border-radius:5px}</style>
<div><b>🚫</b><h1>This site is blocked</h1><p><code>${host.replace(/[<>&"]/g, "")}</code> isn't allowed on Nova.</p><p>Nova's content filter blocks adult websites.</p></div>`,
  { status: 403, headers: { "content-type": "text/html; charset=utf-8", "cross-origin-embedder-policy": "require-corp", "cross-origin-resource-policy": "same-origin" } });

async function handleRequest(event) {
  await scramjet.loadConfig();
  if (scramjet.route(event)) {
    const req = event.request;
    if (req.mode === "navigate" || req.destination === "document" || req.destination === "iframe") {
      const real = realUrl(req.url);
      if (real && (await blockList()).some((r) => r.test(real.hostname))) return blockedPage(real.hostname);
    }
    return scramjet.fetch(event);
  }
  return fetch(event.request);
}
self.addEventListener("fetch", (event) => event.respondWith(handleRequest(event)));
