// Builds the folder that Cloudflare serves (cloudflare/dist):
// everything in public/ except the old web-proxy browser page, plus the three vendor libraries
// the Render server used to serve from node_modules (html2canvas, Supabase, QR codes).
import { cpSync, mkdirSync, rmSync, existsSync, copyFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "cloudflare", "dist");
const SKIP = new Set(["index.html", "app.js", "sw.js"]); // the proxy browser page and its service worker (not part of Nova OS on Cloudflare)

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const name of readdirSync(join(root, "public"))) {
  if (SKIP.has(name)) continue;
  cpSync(join(root, "public", name), join(out, name), { recursive: true });
}

const require = createRequire(join(root, "package.json"));
const vendor = [
  ["html2canvas/dist/html2canvas.min.js", "vendor/html2canvas.min.js"],
  ["@supabase/supabase-js/dist/umd/supabase.js", "vendor/supabase/supabase.js"],
  ["qrcode-generator/qrcode.js", "vendor/qrcode/qrcode.js"],
];
for (const [mod, to] of vendor) {
  let from; try { from = require.resolve(mod); } catch (e) { console.warn("missing", mod, "(run npm ci first)"); continue; }
  mkdirSync(dirname(join(out, to)), { recursive: true });
  copyFileSync(from, join(out, to));
}

// Cloudflare's limit is 25 MiB per file
let n = 0, big = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else { n++; if (s.size > 25 * 1024 * 1024) big.push(p); } } })(out);
if (big.length) { console.error("Too big for Cloudflare:", big); process.exit(1); }
console.log(`Nova OS for Cloudflare: ${n} files in cloudflare/dist`);
if (!existsSync(join(out, "os", "index.html"))) { console.error("os/index.html is missing"); process.exit(1); }
