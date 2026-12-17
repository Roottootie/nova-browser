// Builds "Nova OS.html": the whole Nova OS (desktop, apps, games and Neon Battlegrounds) in ONE file.
// It needs no server: open it straight from your computer. Online extras (fights, Workshop, cloud
// accounts, weather) still use the internet when it's there.
//   node standalone/build-game.mjs   (Neon Battlegrounds in one file, used below)
//   node standalone/build.mjs
import fs from "fs";
import path from "path";
import { createRequire } from "module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const PUB = ROOT + "/public";
const OUT = ROOT + "/standalone/out";
const require = createRequire(ROOT + "/package.json");
const read = (p) => fs.readFileSync(p, "utf8");

// Text inside <script> must never contain "</script" or "<!--" (they would end the script early),
// so "<" in those two spots gets a marker character after it, which the page removes when it reads the file.
const pack = (s) => s.replace(/<(\/script|!--)/gi, "<\u0001$1");
const inlineJs = (s) => s.replace(/<\/script/gi, "<\\/script");

const gameFile = OUT + "/Neon Battlegrounds.html";
if (!fs.existsSync(gameFile)) { console.error("Run node standalone/build-game.mjs first"); process.exit(1); }

// files that Nova OS asks for by address, served from inside this file instead
const VFS = {
  "/games/index.html": read(PUB + "/games/index.html"),
  "/games/list.json": read(PUB + "/games/list.json"),
  "/games/neon-dash.html": read(PUB + "/games/neon-dash.html"),
  "/games/neon-arena.html": read(PUB + "/games/neon-arena.html"),
  "/games/neon-battlegrounds.html": read(gameFile),
  "/vendor/qrcode/qrcode.js": read(require.resolve("qrcode-generator/qrcode.js")),
  "/vendor/html2canvas.min.js": read(require.resolve("html2canvas/dist/html2canvas.min.js")),
};
const favicon = "data:image/svg+xml;base64," + fs.readFileSync(PUB + "/favicon.svg").toString("base64");

// the shim runs first: it answers fetch(), <iframe src> and <script src> for the files above
const SHIM = `
window.NOVA_STANDALONE = true;
(function () {
  var MIME = { html: "text/html", json: "application/json", js: "text/javascript", svg: "image/svg+xml" };
  var nodes = {}, texts = {}, urls = {};
  document.querySelectorAll('script[type="text/x-nova-file"]').forEach(function (s) { nodes[s.dataset.path] = s; });
  function key(u) {
    if (typeof u !== "string") return null;
    var p = u.split("#")[0].split("?")[0];
    if (p === "/games" || p === "/games/") p = "/games/index.html";
    return nodes[p] ? p : null;
  }
  function text(p) { if (!(p in texts)) { texts[p] = nodes[p].textContent.replace(/<\\u0001/g, "<"); nodes[p].textContent = ""; } return texts[p]; }
  function url(p) { if (!urls[p]) urls[p] = URL.createObjectURL(new Blob([text(p)], { type: MIME[p.split(".").pop()] || "text/plain" })); return urls[p]; }
  function hash(u) { var i = u.indexOf("#"); return i < 0 ? "" : u.slice(i); }
  window.NOVA_VFS = { has: key, text: function (u) { var p = key(u); return p ? text(p) : null; }, url: function (u) { var p = key(u); return p ? url(p) + hash(u) : null; } };
  var f0 = window.fetch;
  window.fetch = function (u, o) {
    var p = key(typeof u === "string" ? u : u && u.url && new URL(u.url).pathname);
    if (p) return Promise.resolve(new Response(text(p), { status: 200, headers: { "content-type": MIME[p.split(".").pop()] || "text/plain" } }));
    return f0.apply(this, arguments);
  };
  function hook(proto) {
    var d = Object.getOwnPropertyDescriptor(proto, "src");
    Object.defineProperty(proto, "src", { configurable: true, enumerable: true, get: d.get, set: function (v) {
      var s = String(v);
      if (s.indexOf("/?embed") === 0) s = "about:blank"; // (the web browser app isn't in this version)
      else if (key(s)) s = url(key(s)) + hash(s);
      d.set.call(this, s);
    } });
  }
  hook(HTMLIFrameElement.prototype); hook(HTMLScriptElement.prototype);
})();`;

let html = read(PUB + "/os/index.html");
const css = read(PUB + "/os/os.css");
html = html.replace(/<link rel="icon" href="\/favicon.svg">/, `<link rel="icon" href="${favicon}">`);
html = html.replace(/<link rel="stylesheet" href="\/os\/os.css">/, () => `<style>\n${css.replace(/<\/style/gi, "<\\/style")}\n</style>`);
const files = Object.entries(VFS).map(([p, t]) => `<script type="text/x-nova-file" data-path="${p}">${pack(t)}</script>`).join("\n");
// the scripts were "defer" (run after the page is built); inline scripts can't defer, so they go at the end of <body>
let scripts = `<script>${SHIM}</script>\n`;
html = html.replace(/  <script src="([^"]+)" defer><\/script>\n/g, (m, src) => {
  const file = src === "/vendor/supabase/supabase.js" ? require.resolve("@supabase/supabase-js/dist/umd/supabase.js") : PUB + src;
  scripts += `<script>\n${inlineJs(read(file))}\n</script>\n`; return "";
});
if (!/<\/body>/.test(html)) { console.error("no </body>"); process.exit(1); }
html = html.replace(/<\/body>/, () => scripts + "</body>");
// files go first in <body>? No: they must exist before the shim runs, so they go right after <head>
html = html.replace(/<head>/, () => `<head>\n<!-- Nova OS in one file. Games, apps and libraries are packed below (credits inside each game). -->\n${files}\n`);
html = html.replace(/<title>[^<]*<\/title>/, "<title>Nova OS</title>");
if (/<script src="\/(os|vendor)\//.test(html)) { console.error("a script was not inlined"); process.exit(1); }
fs.writeFileSync(OUT + "/Nova OS.html", html);
console.log("Nova OS.html:", (html.length / 1e6).toFixed(1), "MB");
