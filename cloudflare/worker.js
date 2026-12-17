// Nova OS on Cloudflare: serves the Nova OS site (desktop, apps, games) from Cloudflare's static assets.
// It does three small jobs before handing out files:
//   1. the optional password lock (set ACCESS_PASSWORD as a secret on this Worker to turn it on)
//   2. passes Neon Battlegrounds Workshop requests on to the neon-bg-relay worker
//   3. sends "/" to the Nova OS desktop
// The online fight relay is its own Worker (neon-bg-relay). There is no web proxy here.

const COOKIE = "nova_auth";
const OPEN = new Set(["/login.html", "/login", "/favicon.svg", "/healthz"]);

async function tokenFor(pw) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nova:" + pw));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function same(a, b) { if (a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; }
async function hasAuth(req, env) {
  if (!env.ACCESS_PASSWORD) return true;
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)nova_auth=([a-f0-9]{64})/);
  return !!m && same(m[1], await tokenFor(env.ACCESS_PASSWORD));
}
const cors = (h = {}) => Object.assign({ "access-control-allow-origin": "*", "cache-control": "no-store" }, h);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;

    if (path === "/healthz") return Response.json({ ok: true });

    // ---- Neon Battlegrounds Workshop (open, like on Render; the relay does all checks and limits)
    if (path.startsWith("/bg/workshop/")) {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors({ "access-control-allow-methods": "GET,POST", "access-control-allow-headers": "content-type" }) });
      const op = path.slice("/bg/workshop/".length);
      if (!["list", "publish", "like"].includes(op) || (op === "list") !== (req.method === "GET")) return Response.json({ error: "Not found" }, { status: 404, headers: cors() });
      const body = req.method === "POST" ? (await req.text()).slice(0, 4096) : undefined;
      try {
        const r = await env.RELAY.fetch(new Request("https://relay/workshop/" + op + url.search.slice(0, 200), { method: req.method, headers: { "content-type": "text/plain", "x-bg-client": req.headers.get("cf-connecting-ip") || "" }, body }));
        return new Response(await r.text(), { status: r.status, headers: cors({ "content-type": "application/json" }) });
      } catch (e) { return Response.json({ error: "The Workshop is unreachable right now." }, { status: 502, headers: cors() }); }
    }

    // ---- password lock
    if (req.method === "POST" && path === "/login") {
      const form = await req.formData().catch(() => null), pw = String((form && form.get("password")) || "");
      if (env.ACCESS_PASSWORD && same(await tokenFor(pw), await tokenFor(env.ACCESS_PASSWORD))) {
        return new Response(null, { status: 303, headers: { location: "/os/", "set-cookie": `${COOKIE}=${await tokenFor(env.ACCESS_PASSWORD)}; Path=/; HttpOnly; Max-Age=31536000; SameSite=Lax; Secure` } });
      }
      return Response.redirect(url.origin + "/login.html?wrong=1", 303);
    }
    if (!OPEN.has(path) && !(await hasAuth(req, env))) {
      if (req.method === "GET" && (path === "/" || path.endsWith("/") || path.endsWith(".html"))) return Response.redirect(url.origin + "/login.html", 302);
      return new Response("Locked", { status: 401 });
    }

    // ---- pages
    if (path === "/" || path === "/index.html") return Response.redirect(url.origin + "/os/", 302);
    if (path === "/os" || path === "/games") return Response.redirect(url.origin + path + "/", 301);
    return env.ASSETS.fetch(req);
  },
};
