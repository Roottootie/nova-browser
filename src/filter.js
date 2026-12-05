// Nova content filter: keeps adult sites out of Nova Browser and the browser in Nova OS.
// It runs on the server, so it can't be switched off from a user's computer.
//
// Three layers:
//   1. A list of blocked sites and words (below). Add more with the BLOCKED_SITES variable
//      on Render, separated by commas, e.g. BLOCKED_SITES=example.com,another-site.net
//   2. Website names are looked up with Cloudflare for Families (1.1.1.3), which blocks
//      adult content and malware sites automatically.
//   3. SafeSearch is forced on for Google, Bing, DuckDuckGo and YouTube.
import { promises as dns } from "node:dns";

// Whole sites (the site and everything under it, e.g. www.example.com).
export const BLOCKED_DOMAINS = [
  "pornhub.com", "xvideos.com", "xnxx.com", "xhamster.com", "redtube.com", "youporn.com", "tube8.com",
  "spankbang.com", "eporner.com", "beeg.com", "tnaflix.com", "porn.com", "youjizz.com", "motherless.com",
  "hqporner.com", "porntrex.com", "txxx.com", "upornia.com", "hclips.com", "vjav.com", "thumbzilla.com",
  "brazzers.com", "realitykings.com", "bangbros.com", "naughtyamerica.com", "mofos.com", "digitalplayground.com",
  "onlyfans.com", "fansly.com", "manyvids.com", "clips4sale.com", "chaturbate.com", "stripchat.com",
  "bongacams.com", "livejasmin.com", "cam4.com", "camsoda.com", "myfreecams.com", "flirt4free.com",
  "nhentai.net", "hentaihaven.xxx", "hanime.tv", "e-hentai.org", "exhentai.org", "rule34.xxx", "rule34.paheal.net",
  "e621.net", "gelbooru.com", "danbooru.donmai.us", "f95zone.to", "literotica.com", "fapello.com",
  "erome.com", "imagefap.com", "heavy-r.com", "efukt.com", "xfantazy.com", "sxyprn.com",
  "adultfriendfinder.com", "ashleymadison.com",
];

// Words that only show up in adult site names. (Plain "sex" isn't here because it would block
// places like Essex and Sussex; the family DNS catches those sites instead.)
export const BLOCKED_WORDS = ["porn", "xxx", "hentai", "nsfw", "xvideo", "xhamster", "camgirl", "sexcam", "fap", "onlyfans", "rule34"];

const extra = (process.env.BLOCKED_SITES || "").split(",").map((s) => s.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A blocked word anywhere in a part of the name is caught ("xxxsite.com", "free-porn.net").
// "fap" only counts at the start of a part, so names like "wolfapp.com" aren't blocked.
export const HOSTNAME_BLACKLIST = [
  ...[...BLOCKED_DOMAINS, ...extra].map((d) => new RegExp("(^|\\.)" + esc(d) + "\\.?$", "i")),
  new RegExp("(^|[.-])[a-z0-9]*(" + BLOCKED_WORDS.filter((w) => w !== "fap").map(esc).join("|") + ")", "i"),
  /(^|[.-])fap[a-z0-9]*\./i,
  /\.(xxx|porn|sex|adult)\.?$/i, // adult-only domain endings
];

export function isBlocked(hostname) {
  const h = String(hostname || "").toLowerCase();
  return HOSTNAME_BLACKLIST.some((r) => r.test(h));
}

// ---- SafeSearch: send these sites to their "safe" servers (what schools use) ----
const SAFE = [
  [/^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?\.?$/i, "forcesafesearch.google.com"],
  [/^(www\.|m\.)?youtube\.com\.?$|^youtubei\.googleapis\.com\.?$|^youtube\.googleapis\.com\.?$|^(www\.)?youtube-nocookie\.com\.?$/i, "restrictmoderate.youtube.com"],
  [/^(www\.)?bing\.com\.?$/i, "strict.bing.com"],
  [/^(www\.)?duckduckgo\.com\.?$/i, "safe.duckduckgo.com"],
];
const FAMILY_DNS = (process.env.DNS_SERVERS || "1.1.1.3,1.0.0.3").split(",").map((s) => s.trim());
const resolver = new dns.Resolver({ timeout: 4000, tries: 2 });
resolver.setServers(FAMILY_DNS);
const BLOCKED_ANSWER = new Set(["0.0.0.0", "::"]);

// Used as wisp's dns_method: returns one IP address for a website name.
export async function filteredLookup(hostname) {
  const name = String(hostname).replace(/\.$/, "");
  const target = (SAFE.find(([r]) => r.test(name)) || [])[1] || name;
  let ips = [], down = false;
  const NET = new Set(["ETIMEOUT", "ECONNREFUSED", "ECONNRESET", "EREFUSED", "ESERVFAIL", "ECANCELLED"]);
  try { ips = await resolver.resolve4(target); } catch (e) { down = NET.has(e.code); }
  if (!ips.length && !down) { try { ips = await resolver.resolve6(target); } catch (e) { down = NET.has(e.code); } }
  // If the family DNS can't be reached at all, use the normal lookup so browsing still works
  // (the site list and SafeSearch above still apply).
  if (!ips.length && down) { try { ips = [(await dns.lookup(target)).address]; } catch { /* none */ } }
  const ip = ips.find((x) => !BLOCKED_ANSWER.has(x));
  if (!ip) throw new Error(ips.length ? "Blocked by the content filter" : "Website not found");
  return ip;
}
