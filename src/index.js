// Nova Browser server: serves the browser page and runs the "wisp" connection
// that actually fetches websites for the in-page browser.
import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { fileURLToPath } from "node:url";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";
import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { libcurlPath } from "@mercuryworkshop/libcurl-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { createRequire } from "node:module";
import { HOSTNAME_BLACKLIST, filteredLookup } from "./filter.js";
import { createBgRelay } from "./bg-relay.js";
const bgRelay = createBgRelay();
import { dirname } from "node:path";
const require = createRequire(import.meta.url);
const html2canvasPath = dirname(require.resolve("html2canvas/dist/html2canvas.min.js"));
const supabasePath = dirname(require.resolve("@supabase/supabase-js/dist/umd/supabase.js"));
const qrcodePath = dirname(require.resolve("qrcode-generator/qrcode.js"));

const publicPath = fileURLToPath(new URL("../public/", import.meta.url));

// ---- Optional password lock -------------------------------------------------
// Set ACCESS_PASSWORD on your host (Railway/Render "Variables") to lock the site.
const PASSWORD = process.env.ACCESS_PASSWORD || "";
const TOKEN = PASSWORD ? createHash("sha256").update("nova:" + PASSWORD).digest("hex") : "";
const COOKIE = "nova_auth";
function hasAuth(cookieHeader) {
  if (!PASSWORD) return true;
  const m = (cookieHeader || "").match(new RegExp("(?:^|;\\s*)" + COOKIE + "=([a-f0-9]{64})"));
  if (!m) return false;
  const a = Buffer.from(m[1]), b = Buffer.from(TOKEN);
  return a.length === b.length && timingSafeEqual(a, b);
}
const OPEN_PATHS = new Set(["/login.html", "/login", "/favicon.svg", "/healthz"]);

// ---- Wisp (the part that connects to websites) -----------------------------
logging.set_level(logging.NONE);
Object.assign(wisp.options, {
  allow_udp_streams: false,
  // Only used for local testing. Never turn on in production.
  allow_loopback_ips: process.env.NOVA_ALLOW_LOOPBACK === "1",
  allow_private_ips: process.env.NOVA_ALLOW_LOOPBACK === "1",
  // Content filter (see filter.js): blocked sites, family-safe DNS and forced SafeSearch.
  hostname_blacklist: HOSTNAME_BLACKLIST,
  dns_method: filteredLookup,
  allow_direct_ip: false, // typing a raw IP address would skip the site list
});

const fastify = Fastify({
  serverFactory: (handler) =>
    createServer()
      .on("request", (req, res) => {
        // isolation headers are only needed by the browser page, not by Nova OS or the games
        if (!/^\/(os|games|bg)(\/|$|\?)/.test(req.url)) {
          res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
          res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
        }
        handler(req, res);
      })
      .on("upgrade", (req, socket, head) => {
        if (req.url.split("?")[0] === "/bg/ws") bgRelay.handle(req, socket, head); // Neon Battlegrounds online (open so the standalone game file can connect too)
        else if (req.url.endsWith("/wisp/") && hasAuth(req.headers.cookie)) wisp.routeRequest(req, socket, head);
        else socket.end();
      }),
});

fastify.addContentTypeParser("application/x-www-form-urlencoded", { parseAs: "string" }, (req, body, done) => done(null, Object.fromEntries(new URLSearchParams(body))));

fastify.addHook("onRequest", async (req, reply) => {
  const path = req.url.split("?")[0];
  if (OPEN_PATHS.has(path) || path.startsWith("/bg/workshop/") || hasAuth(req.headers.cookie)) return; // the Workshop is open like the game relay
  if (req.method === "GET" && (path === "/" || path.endsWith(".html"))) return reply.redirect("/login.html");
  return reply.code(401).send("Locked");
});

fastify.get("/healthz", async () => ({ ok: true }));

// ---- Neon Battlegrounds Workshop: passed on to the Cloudflare worker that stores the songs ----
// (for school/home networks that block workers.dev; the worker does all the checking and limits)
const WORKSHOP = process.env.BG_WORKSHOP_URL || "https://neon-bg-relay.neonbattlegrounds.workers.dev/workshop";
const wsCors = (reply) => reply.header("access-control-allow-origin", "*").header("cache-control", "no-store");
fastify.options("/bg/workshop/*", async (req, reply) => wsCors(reply).header("access-control-allow-methods", "GET,POST").header("access-control-allow-headers", "content-type").code(204).send());
fastify.route({
  method: ["GET", "POST"], url: "/bg/workshop/:op", bodyLimit: 4096,
  handler: async (req, reply) => {
    const op = req.params.op; if (!["list", "publish", "like"].includes(op) || (op === "list") !== (req.method === "GET")) return wsCors(reply).code(404).send({ error: "Not found" });
    const q = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")).slice(0, 200) : "";
    try {
      const body = req.method === "POST" ? (typeof req.body === "string" ? req.body : JSON.stringify(req.body || {})) : undefined;
      const r = await fetch(WORKSHOP + "/" + op + q, { method: req.method, headers: { "content-type": "text/plain", "x-bg-client": String(req.ip || "") }, body, signal: AbortSignal.timeout(8000) });
      return wsCors(reply).code(r.status).type("application/json").send(await r.text());
    } catch (e) { return wsCors(reply).code(502).send({ error: "The Workshop is unreachable right now." }); }
  },
});
// the browser page uses this list to show a friendly "blocked" page (the real blocking happens in wisp)
fastify.get("/filter-list.json", async () => ({ patterns: HOSTNAME_BLACKLIST.map((r) => r.source) }));
fastify.get("/os", async (req, reply) => reply.redirect("/os/"));
fastify.get("/games", async (req, reply) => reply.redirect("/games/"));

fastify.post("/login", async (req, reply) => {
  const pw = String((req.body && req.body.password) || "");
  const a = createHash("sha256").update("nova:" + pw).digest("hex");
  if (PASSWORD && a === TOKEN) {
    // On https use SameSite=None so the password also works when Nova is shown inside another page (nova-browser.html)
    const https = (req.headers["x-forwarded-proto"] || "").includes("https");
    const flags = https ? "SameSite=None; Secure; Partitioned" : "SameSite=Lax";
    reply.header("Set-Cookie", `${COOKIE}=${TOKEN}; Path=/; HttpOnly; Max-Age=31536000; ${flags}`);
    return reply.redirect("/");
  }
  return reply.redirect("/login.html?wrong=1");
});

fastify.register(fastifyStatic, { root: publicPath, decorateReply: true });
fastify.register(fastifyStatic, { root: scramjetPath, prefix: "/scram/", decorateReply: false });
fastify.register(fastifyStatic, { root: libcurlPath, prefix: "/libcurl/", decorateReply: false });
fastify.register(fastifyStatic, { root: baremuxPath, prefix: "/baremux/", decorateReply: false });
fastify.register(fastifyStatic, { root: html2canvasPath, prefix: "/vendor/", decorateReply: false });
fastify.register(fastifyStatic, { root: supabasePath, prefix: "/vendor/supabase/", decorateReply: false });
fastify.register(fastifyStatic, { root: qrcodePath, prefix: "/vendor/qrcode/", decorateReply: false });
fastify.setNotFoundHandler((req, reply) => reply.code(404).type("text/plain").send("Not found"));

const shutdown = () => { fastify.close(); process.exit(0); };
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

let port = parseInt(process.env.PORT || "", 10);
if (isNaN(port)) port = 8080;
fastify.listen({ port, host: "0.0.0.0" }).then(() => {
  console.log(`Nova Browser running on http://localhost:${port}` + (PASSWORD ? " (password locked)" : ""));
});
