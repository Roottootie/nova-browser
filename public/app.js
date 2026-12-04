/* ================= Nova Browser ================= */
"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICON = {
    close: '<svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L12 16.8l-5.3 2.9 1.2-5.9-4.5-4.1 6-.7z" fill="currentColor"/></svg>',
    sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    muted: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    offline: '<svg viewBox="0 0 24 24"><path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="19" r="1.5" fill="currentColor"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    nova: '<img src="/favicon.svg" alt="" width="16" height="16">',
  };

  /* ---------------- settings ---------------- */
  const ENGINES = {
    google: { name: "Google", url: "https://www.google.com/search?q=%s" },
    duckduckgo: { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=%s" },
    bing: { name: "Bing", url: "https://www.bing.com/search?q=%s" },
    brave: { name: "Brave Search", url: "https://search.brave.com/search?q=%s" },
    startpage: { name: "Startpage", url: "https://www.startpage.com/do/search?q=%s" },
  };
  const ACCENTS = ["#1a73e8", "#9b5cff", "#188038", "#e8336d", "#e8710a", "#00897b"];
  const THEMES = [["light", "Chrome Light"], ["dark", "Chrome Dark"], ["retro", "Retro 98"], ["xp", "Windows XP"]];
  const ZOOMS = [25, 33, 50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300];
  const WALLPAPERS = {
    none: { name: "None", css: "" },
    aurora: { name: "Aurora", css: "linear-gradient(160deg,#0b1d3a 0%,#133a5c 35%,#1fb6a1 60%,#7c3aed 85%,#0b1d3a 100%)" },
    sunset: { name: "Sunset", css: "linear-gradient(180deg,#2b1055 0%,#7597de 25%,#f7b267 60%,#f4845f 78%,#6a2c70 100%)" },
    ocean: { name: "Ocean", css: "radial-gradient(ellipse at 50% 120%,#0ea5b7 0%,transparent 60%),linear-gradient(180deg,#021b3a 0%,#064273 55%,#0a7ca3 100%)" },
    space: { name: "Space", css: "radial-gradient(1px 1px at 20px 30px,#fff,transparent) 0 0/320px 220px,radial-gradient(1px 1px at 90px 120px,#fff,transparent) 0 0/320px 220px,radial-gradient(1.5px 1.5px at 160px 60px,#cdf,transparent) 0 0/320px 220px,radial-gradient(1px 1px at 230px 170px,#fff,transparent) 0 0/320px 220px,radial-gradient(2px 2px at 300px 90px,#fff,transparent) 0 0/320px 220px,radial-gradient(ellipse at 75% 30%,rgba(120,60,255,.45),transparent 50%),radial-gradient(ellipse at 20% 80%,rgba(0,180,255,.3),transparent 45%),#05030f" },
    mountains: { name: "Mountains", css: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMax slice'%3E%3Cdefs%3E%3ClinearGradient id='s' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ff9a8b'/%3E%3Cstop offset='.55' stop-color='%23ffc3a0'/%3E%3Cstop offset='1' stop-color='%23ffe0c2'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='900' fill='url(%23s)'/%3E%3Ccircle cx='1150' cy='330' r='90' fill='%23fff3d6'/%3E%3Cpath d='M0 620 L220 400 L380 540 L560 330 L760 560 L950 380 L1130 560 L1320 360 L1600 600 V900 H0Z' fill='%23a86b8f'/%3E%3Cpath d='M0 720 L180 560 L360 680 L560 520 L780 700 L1000 540 L1220 700 L1420 560 L1600 680 V900 H0Z' fill='%236d4a7a'/%3E%3Cpath d='M0 820 L240 690 L470 800 L720 680 L980 810 L1240 690 L1600 800 V900 H0Z' fill='%23402e5c'/%3E%3C/svg%3E\") center bottom/cover" },
    candy: { name: "Candy", css: "linear-gradient(135deg,#ff9ec7 0%,#ffd29e 35%,#a0f0d0 65%,#a8b8ff 100%)" },
    forest: { name: "Forest", css: "radial-gradient(ellipse at 50% 0%,rgba(255,255,220,.35),transparent 60%),linear-gradient(180deg,#2e5e3e 0%,#1c4030 50%,#0d2418 100%)" },
    grid: { name: "Synthwave", css: "linear-gradient(transparent 0 calc(100% - 1px),rgba(255,0,200,.35) 0) 0 0/40px 40px,linear-gradient(90deg,transparent 0 calc(100% - 1px),rgba(0,240,255,.3) 0) 0 0/40px 40px,linear-gradient(180deg,#0d0221 0%,#2b0a4a 60%,#ff2bd6 140%)" },
  };
  const DEFAULT_TILES = [
    { name: "Google", url: "https://www.google.com" },
    { name: "YouTube", url: "https://www.youtube.com" },
    { name: "Discord", url: "https://discord.com/app" },
    { name: "Hooda Math", url: "https://www.hoodamath.com" },
    { name: "Wikipedia", url: "https://en.wikipedia.org" },
    { name: "Reddit", url: "https://www.reddit.com" },
    { name: "Coolmath Games", url: "https://www.coolmathgames.com" },
  ];
  const DEFAULTS = {
    theme: "light", accent: ACCENTS[0], engine: "google", startup: "newtab", home: "newtab", homeUrl: "", showTiles: true, confirmClose: true, wisp: "", tiles: DEFAULT_TILES,
    showBar: false, wallpaper: "none", clock: true, weather: true, units: "f", wxName: "", wxLat: null, wxLon: null, defaultZoom: 100,
  };
  const store = {
    get(k, d) { try { const v = localStorage.getItem("nova:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("nova:" + k, JSON.stringify(v)); return true; } catch { return false; } },
  };
  const S = Object.assign({}, DEFAULTS, store.get("settings", {}));
  // when shown inside Nova OS: ?embed=1&theme=xp  (theme follows the OS and isn't saved)
  const PARAMS = new URLSearchParams(location.search);
  const EMBED = PARAMS.get("embed") === "1";
  const themeOverride = PARAMS.get("theme");
  const saveSettings = () => { const copy = Object.assign({}, S); if (EMBED && themeOverride) copy.theme = store.get("settings", {}).theme || DEFAULTS.theme; store.set("settings", copy); };
  if (EMBED && themeOverride && ["light", "dark", "retro", "xp"].includes(themeOverride)) S.theme = themeOverride;

  function applyTheme() {
    document.documentElement.dataset.theme = S.theme;
    document.documentElement.style.setProperty("--accent", S.theme === "retro" ? "#000080" : S.theme === "xp" ? "#316ac5" : S.accent);
    document.documentElement.style.setProperty("--accent-fg", S.accent === ACCENTS[0] ? "#8ab4f8" : S.accent);
  }
  applyTheme();
  const oldStyle = () => S.theme === "retro" || S.theme === "xp";

  /* ---------------- bookmarks & history data ---------------- */
  let bookmarks = store.get("bookmarks", []);
  let history = store.get("history", []);
  const saveBookmarks = () => store.set("bookmarks", bookmarks);
  let histSaveT = 0;
  const saveHistory = () => { clearTimeout(histSaveT); histSaveT = setTimeout(() => { if (history.length > 3000) history = history.slice(-3000); store.set("history", history); }, 500); };
  const isBookmarked = (u) => bookmarks.some((b) => b.url === u);
  const closedTabs = [];

  /* ---------------- proxy engine ---------------- */
  let scramjet = null, connection = null, engineErr = null;
  const defaultWisp = () => (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host + "/wisp/";
  const wispUrl = () => (S.wisp || "").trim() || defaultWisp();
  async function setTransport(force) {
    // The transport lives in a shared worker that can outlive a page reload.
    // Re-initialising it while pages load causes "wasm not loaded" errors, so only do it when needed.
    let cur = null; try { cur = await connection.getTransport(); } catch { /* none yet */ }
    if (!force && cur === "/libcurl/index.mjs" && store.get("lastWisp", "") === wispUrl()) return;
    await connection.setTransport("/libcurl/index.mjs", [{ websocket: wispUrl() }]);
    store.set("lastWisp", wispUrl());
    await new Promise((r) => setTimeout(r, 150));
  }
  const ready = (async () => {
    try {
      if (!("serviceWorker" in navigator)) throw new Error(location.protocol !== "https:" ? "Nova needs to be opened over https:// (a secure link) to work." : "This browser doesn't support service workers.");
      const { ScramjetController } = $scramjetLoadController();
      scramjet = new ScramjetController({ files: { wasm: "/scram/scramjet.wasm.wasm", all: "/scram/scramjet.all.js", sync: "/scram/scramjet.sync.js" } });
      await scramjet.init();
      await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      connection = new BareMux.BareMuxConnection("/baremux/worker.js");
      await setTransport();
      scramjet.addEventListener("download", onDownload);
    } catch (e) { engineErr = e; console.error(e); throw e; }
  })();
  ready.catch(() => {});

  function saveBlob(blob, name) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name || "download";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function onDownload(ev) {
    const d = ev.download;
    try {
      const blob = await new Response(d.body).blob();
      let name = d.filename || "";
      if (!name || /[\/:]/.test(name)) { try { name = decodeURIComponent(new URL(d.url).pathname.split("/").pop()); } catch { name = ""; } }
      saveBlob(new Blob([blob], { type: d.type || "application/octet-stream" }), name);
      toast("Downloaded " + (name || "file"));
    } catch (e) { toast("Download failed"); }
  }
  async function saveUrl(real, name) {
    try {
      const res = await fetch(scramjet.encodeUrl(real));
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      if (!name) { try { name = decodeURIComponent(new URL(real).pathname.split("/").pop()); } catch { name = ""; } }
      saveBlob(blob, name);
      toast("Downloaded " + (name || "file"));
    } catch (err) { toast("Download failed"); }
  }

  /* ---------------- URL helpers ---------------- */
  const isInternal = (u) => /^nova:\/\//i.test(u);
  function toUrl(input) {
    input = String(input || "").trim();
    if (!input) return null;
    if (isInternal(input)) return input.toLowerCase();
    if (/^about:blank$/i.test(input)) return "nova://newtab";
    try { const u = new URL(input); if (/^https?:$/.test(u.protocol)) return u.href; } catch { /* not a full URL */ }
    if (!/\s/.test(input)) {
      try { const u = new URL("https://" + input); if (u.hostname.includes(".") || u.hostname === "localhost" || /:\d+$/.test(u.host)) return u.href; } catch { /* not a host */ }
    }
    return (ENGINES[S.engine] || ENGINES.google).url.replace("%s", encodeURIComponent(input));
  }
  const prettyUrl = (u) => isInternal(u) ? u : u.replace(/^https:\/\//, "").replace(/\/$/, "");
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
  const colorFor = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 62% 46%)`; };
  const letterIcon = (name, url) => `<span class="bm-ic" style="background:${colorFor(hostOf(url))}">${esc((String(name || hostOf(url)).trim()[0] || "?").toUpperCase())}</span>`;
  const homeUrl = () => (S.home === "url" && S.homeUrl ? toUrl(S.homeUrl) : "nova://newtab");
  const INTERNAL_TITLES = { "nova://settings": "Settings", "nova://about": "About Nova", "nova://history": "History", "nova://bookmarks": "Bookmarks", "nova://newtab": "New Tab" };

  /* ---------------- tabs ---------------- */
  const tabs = [];
  const badIcons = new Set();
  let active = null, nextId = 1;
  const views = $("#views");

  function Tab() {
    const t = { id: nextId++, url: "nova://newtab", title: "New Tab", fav: null, loading: false, hist: [], idx: -1, frame: null, internal: el("div", "view internal"), expect: -1, mode: "internal",
      pinned: false, muted: false, playing: false, zoom: S.defaultZoom || 100, thumb: null, netErr: null, audioCtxs: [] };
    views.appendChild(t.internal);
    return t;
  }
  const pinnedCount = () => tabs.filter((t) => t.pinned).length;

  function newTab(url, { background = false, after = null, pinned = false } = {}) {
    const t = Tab();
    t.pinned = pinned;
    let at = after ? tabs.indexOf(after) + 1 : tabs.length;
    if (!pinned) at = Math.max(at, pinnedCount()); else at = Math.min(at, pinnedCount());
    tabs.splice(at, 0, t);
    navigate(t, url || "nova://newtab");
    if (!background || !active) activate(t);
    else renderTabs();
    saveSession();
    return t;
  }

  function closeTab(t, { remember = true } = {}) {
    const i = tabs.indexOf(t); if (i < 0) return;
    if (remember && !(t.mode === "internal" && t.url === "nova://newtab")) { closedTabs.push({ url: t.url, pinned: t.pinned, index: i }); if (closedTabs.length > 25) closedTabs.shift(); }
    tabs.splice(i, 1);
    t.internal.remove(); if (t.frame) t.frame.frame.remove();
    if (t === findTab) closeFind();
    if (!tabs.length) { newTab(homeUrl()); return; }
    if (active === t) activate(tabs[Math.min(i, tabs.length - 1)]);
    else renderTabs();
    saveSession();
  }
  function reopenClosed() {
    const c = closedTabs.pop(); if (!c) { toast("No recently closed tabs"); return; }
    const t = newTab(c.url, { pinned: c.pinned, after: tabs[c.index - 1] || null });
    return t;
  }

  function activate(t) {
    const prev = active;
    active = t;
    if (prev !== t && findTab && findTab !== t) closeFind();
    for (const x of tabs) {
      x.internal.classList.toggle("show", x === t && x.mode === "internal");
      if (x.frame) x.frame.frame.classList.toggle("show", x === t && x.mode === "web");
    }
    renderTabs(); renderBar();
  }

  function ensureFrame(t) {
    if (t.frame) return t.frame;
    const f = scramjet.createFrame();
    f.frame.className = "view";
    f.frame.setAttribute("allow", "fullscreen; autoplay; clipboard-write; encrypted-media; picture-in-picture");
    views.appendChild(f.frame);
    f.addEventListener("urlchange", (e) => onUrlChange(t, e.url));
    f.addEventListener("navigate", () => { t.loading = true; t.fav = null; update(t); });
    f.addEventListener("contextInit", (e) => hookWindow(t, e.window));
    f.frame.addEventListener("load", () => onFrameLoad(t));
    t.frame = f;
    return f;
  }

  function onFrameLoad(t) {
    const f = t.frame;
    t.loading = false;
    try {
      const d = f.frame.contentDocument;
      if (d && d.title === "Scramjet") {
        const html = d.body ? d.body.innerHTML : "";
        // the loader wasn't warmed up yet: quietly try again (up to twice)
        if (/load_wasm|wasm not loaded/.test(html) && (t.retries = (t.retries || 0) + 1) <= 2) { t.loading = true; update(t); setTimeout(() => f.reload(), 700 * t.retries); return; }
        if (/Uh oh|error loading/i.test(html)) {
          const raw = [...d.querySelectorAll("textarea,pre,code")].map((x) => x.value || x.textContent).join("\n");
          const m = raw.match(/Message:\s*([^\n]+)/);
          showNetError(t, m ? m[1].trim() : "The site didn't respond.");
          return;
        }
      }
      t.retries = 0;
      applyZoom(t);
      if (t.muted) applyMute(t);
    } catch { /* not readable */ }
    readMeta(t); update(t); recordVisit(t);
    if (t === active) scheduleThumb(t);
  }

  /* history helpers: our own list so internal pages (nova://) mix with real ones */
  function pushHist(t, url) {
    if (t.hist[t.idx] === url) return;
    t.hist = t.hist.slice(0, t.idx + 1); t.hist.push(url); t.idx = t.hist.length - 1;
  }

  async function navigate(t, input, { replace = false } = {}) {
    const url = toUrl(input); if (!url) return;
    t.netErr = null;
    if (t === findTab) closeFind();
    if (isInternal(url)) {
      showInternal(t, url);
      if (replace && t.idx >= 0) t.hist[t.idx] = url; else pushHist(t, url);
      update(t); saveSession(); return;
    }
    t.url = url; t.title = hostOf(url); t.fav = null; t.loading = true; t.mode = "web"; t.thumb = null;
    pushHist(t, url);
    update(t);
    try { await ready; } catch (e) { showError(t, e); return; }
    const f = ensureFrame(t);
    setMode(t, "web");
    f.go(url);
    saveSession();
  }

  function setMode(t, mode) {
    t.mode = mode;
    if (active === t) {
      t.internal.classList.toggle("show", mode === "internal");
      if (t.frame) t.frame.frame.classList.toggle("show", mode === "web");
    }
  }

  function onUrlChange(t, url) {
    if (!url || url === "about:blank") return;
    if (t.expect >= 0) { t.idx = t.expect; t.hist[t.idx] = url; t.expect = -1; }
    else if (t.hist[t.idx] === url) { /* same */ }
    else if (t.hist[t.idx - 1] === url) t.idx--;
    else if (t.hist[t.idx + 1] === url) t.idx++;
    else if (t.mode === "web" && t.hist[t.idx] && !isInternal(t.hist[t.idx]) && t.loading && sameish(t.hist[t.idx], url)) t.hist[t.idx] = url; // redirect
    else pushHist(t, url);
    t.url = url; t.netErr = null;
    if (t === findTab) closeFind();
    if (t.mode !== "web") setMode(t, "web");
    readMeta(t); update(t); saveSession(); recordVisit(t);
  }
  const sameish = (a, b) => { try { const x = new URL(a), y = new URL(b); return x.hostname.replace(/^www\./, "") === y.hostname.replace(/^www\./, "") || x.pathname === "/"; } catch { return false; } };

  function goBack(t) {
    if (t.idx <= 0) return;
    const target = t.hist[t.idx - 1];
    if (isInternal(target)) { t.idx--; t.netErr = null; showInternal(t, target); update(t); return; }
    if (t.mode === "internal" && !t.netErr && t.frame && t.frame.url && t.frame.url.href === target) { t.idx--; t.url = target; setMode(t, "web"); readMeta(t); update(t); return; }
    if (t.frame) { t.expect = t.idx - 1; t.loading = true; update(t); t.frame.back(); }
  }
  function goForward(t) {
    if (t.idx >= t.hist.length - 1) return;
    const target = t.hist[t.idx + 1];
    if (isInternal(target)) { t.idx++; t.netErr = null; showInternal(t, target); update(t); return; }
    if (t.mode === "internal" && !t.netErr && t.frame && t.frame.url && t.frame.url.href === target) { t.idx++; t.url = target; setMode(t, "web"); readMeta(t); update(t); return; }
    if (t.frame) { t.expect = t.idx + 1; t.loading = true; update(t); t.frame.forward(); }
  }
  function reload(t) {
    if (t.netErr) { const u = t.url; t.netErr = null; t.retries = 0; navigate(t, u); return; }
    if (t.mode === "internal") { showInternal(t, t.url); return; }
    if (t.loading && t.frame) { try { t.frame.frame.contentWindow.stop(); } catch { /* ignore */ } t.loading = false; update(t); return; }
    if (t.frame) { t.loading = true; update(t); t.frame.reload(); }
  }
  function hardReload(t) {
    if (t.netErr || t.mode === "internal") return reload(t);
    if (t.frame) { t.loading = true; update(t); t.frame.reload(); }
  }

  /* reading page title + icon from the proxied page (same origin, so allowed) */
  function frameDoc(t) { try { return t.frame && t.frame.frame.contentDocument; } catch { return null; } }
  function readMeta(t) {
    if (!t.frame || t.mode !== "web") return;
    try {
      const doc = frameDoc(t); if (!doc) return;
      const title = (doc.title || "").trim();
      t.title = title === "Scramjet" ? "Couldn't load page" : title || hostOf(t.url);
      const link = doc.querySelector('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]');
      const href = link && link.getAttribute("href");
      let real = null;
      try { real = href ? new URL(href, t.url).href : new URL("/favicon.ico", t.url).href; } catch { real = null; }
      if (real && real.startsWith(location.origin)) { try { real = scramjet.decodeUrl(real); } catch { /* already real */ } }
      let fav = null;
      if (real && /^data:/.test(real)) fav = real;
      else if (real && /^https?:/.test(real)) fav = scramjet.encodeUrl(real);
      t.fav = fav && !badIcons.has(fav) ? fav : null;
    } catch { /* page not ready */ }
  }

  /* make links that open new windows open new Nova tabs, and pass shortcuts through */
  function hookWindow(t, win) {
    try {
      win.addEventListener("click", (e) => {
        if (e.defaultPrevented) return;
        const a = e.target && e.target.closest && e.target.closest("a[href]");
        if (!a) return;
        if (a.hasAttribute("download") && !e.ctrlKey && !e.metaKey) {
          const real = realHref(a, t);
          if (real) { e.preventDefault(); e.stopImmediatePropagation(); saveUrl(real, a.getAttribute("download")); return; }
        }
        const tgt = (a.getAttribute("target") || "").toLowerCase();
        if (tgt === "_blank" || e.ctrlKey || e.metaKey || e.button === 1) {
          const real = realHref(a, t);
          if (!real) return;
          e.preventDefault(); e.stopImmediatePropagation();
          newTab(real, { background: e.ctrlKey || e.metaKey, after: t });
        }
      }, true);
      win.addEventListener("auxclick", (e) => {
        if (e.button !== 1) return; const a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return;
        const real = realHref(a, t); if (!real) return; e.preventDefault(); newTab(real, { background: true, after: t });
      }, true);
      win.addEventListener("keydown", onKey, true);
      win.addEventListener("pointerdown", () => hidePopups(), true);
      win.addEventListener("DOMContentLoaded", () => { applyZoom(t); if (t.muted) applyMute(t); });
      const realOpen = win.open;
      win.open = function (u) {
        if (u == null || u === "" || u === "about:blank") return realOpen.apply(this, arguments);
        let real; try { real = new URL(String(u), t.url).href; } catch { return null; }
        if (real.startsWith(location.origin)) { try { real = scramjet.decodeUrl(real); } catch { /* keep */ } }
        if (!/^https?:/.test(real)) return realOpen.apply(this, arguments);
        newTab(real, { after: t });
        return null;
      };
      // keep track of Web Audio (used by many games) so "Mute tab" can silence it
      t.audioCtxs = [];
      for (const name of ["AudioContext", "webkitAudioContext"]) {
        const Orig = win[name]; if (!Orig) continue;
        const Wrapped = function (...args) { const ctx = new Orig(...args); t.audioCtxs.push(ctx); if (t.muted) { try { ctx.suspend(); } catch { /* ignore */ } } return ctx; };
        Wrapped.prototype = Orig.prototype;
        try { win[name] = Wrapped; } catch { /* read-only */ }
      }
    } catch (err) { console.warn("hook failed", err); }
  }
  function realHref(a, t) {
    let h = a.getAttribute("href"); if (!h || /^(javascript:|#)/i.test(h)) return null;
    try { h = new URL(h, t.url).href; } catch { return null; }
    if (h.startsWith(location.origin)) { try { h = scramjet.decodeUrl(h); } catch { /* keep */ } }
    return /^https?:/.test(h) ? h : null;
  }

  /* ---------------- sound & mute ---------------- */
  function eachDoc(t, fn) {
    const walk = (doc, depth) => {
      if (!doc) return; fn(doc);
      if (depth > 2) return;
      for (const f of doc.querySelectorAll("iframe")) { try { walk(f.contentDocument, depth + 1); } catch { /* cross-origin */ } }
    };
    walk(frameDoc(t), 0);
  }
  function applyMute(t) {
    eachDoc(t, (doc) => doc.querySelectorAll("video,audio").forEach((m) => {
      if (t.muted) { if (!m.muted) { m.muted = true; m.__novaMuted = true; } }
      else if (m.__novaMuted) { m.muted = false; m.__novaMuted = false; }
    }));
    for (const ctx of t.audioCtxs || []) { try { if (t.muted) ctx.suspend(); else ctx.resume(); } catch { /* closed */ } }
  }
  function toggleMute(t) { t.muted = !t.muted; applyMute(t); renderTabs(); toast(t.muted ? "Tab muted" : "Tab unmuted"); }
  function checkPlaying(t) {
    let playing = false;
    if (t.mode === "web") eachDoc(t, (doc) => doc.querySelectorAll("video,audio").forEach((m) => { if (!m.paused && !m.ended && m.readyState > 2 && (m.volume > 0 || m.__novaMuted)) playing = true; }));
    return playing;
  }

  /* ---------------- zoom ---------------- */
  function applyZoom(t) {
    const z = (t.zoom || 100) / 100;
    if (t.mode === "web" || t.netErr === null) { const d = frameDoc(t); if (d && d.documentElement) d.documentElement.style.zoom = z === 1 ? "" : String(z); }
    t.internal.style.zoom = z === 1 ? "" : String(z);
  }
  function setZoom(t, z) {
    t.zoom = Math.max(25, Math.min(300, z)); applyZoom(t); renderBar();
    $("#zoom-val").textContent = t.zoom + "%";
  }
  function zoomStep(t, dir) {
    const i = ZOOMS.findIndex((z) => z >= t.zoom);
    const cur = i < 0 ? ZOOMS.length - 1 : i;
    const next = dir > 0 ? ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS[cur] > t.zoom ? cur : cur + 1)] : ZOOMS[Math.max(0, cur - 1)];
    setZoom(t, next);
  }

  /* ---------------- rendering ---------------- */
  const tabsEl = $("#tabs");
  function favHtml(t) {
    if (t.mode === "internal" && !t.netErr) {
      if (t.url === "nova://settings") return `<span style="color:var(--fg-dim)">${ICON.gear}</span>`;
      if (t.url === "nova://history") return `<span style="color:var(--fg-dim)">${ICON.clock}</span>`;
      if (t.url === "nova://bookmarks") return `<span style="color:var(--accent)">${ICON.star}</span>`;
      return ICON.nova;
    }
    if (t.netErr) return `<span style="color:var(--fg-dim);width:16px">${ICON.offline}</span>`;
    return null;
  }
  function renderTabs() {
    tabsEl.textContent = "";
    const ai = tabs.indexOf(active);
    const w = tabsEl.parentElement.clientWidth - 60 - pinnedCount() * 48;
    const narrow = (tabs.length - pinnedCount()) * 90 > w;
    tabs.forEach((t, i) => {
      const e = el("div", "tab" + (t === active ? " active" : "") + (i === ai - 1 ? " before-active" : "") + (narrow ? " narrow" : "") + (t.pinned ? " pinned" : ""));
      e.dataset.id = t.id;
      const fav = el("span", "fav");
      const fh = favHtml(t);
      if (t.loading) fav.appendChild(el("span", "spin"));
      else if (fh) fav.innerHTML = fh;
      else if (t.fav) { const img = el("img"); img.alt = ""; img.src = t.fav; img.onerror = () => { badIcons.add(img.getAttribute("src")); t.fav = null; fav.innerHTML = `<span style="color:var(--fg-dim);width:16px">${ICON.globe}</span>`; }; fav.appendChild(img); }
      else fav.innerHTML = `<span style="color:var(--fg-dim);width:16px">${ICON.globe}</span>`;
      const title = el("span", "title"); title.textContent = t.title;
      e.append(fav, title);
      if (t.playing || t.muted) {
        const snd = el("button", "snd", t.muted ? ICON.muted : ICON.sound); snd.title = t.muted ? "Unmute tab" : "Mute tab";
        snd.addEventListener("pointerdown", (ev) => ev.stopPropagation());
        snd.addEventListener("click", (ev) => { ev.stopPropagation(); toggleMute(t); });
        e.appendChild(snd);
      }
      const x = el("button", "x", ICON.close); x.title = "Close tab (Alt+W)";
      x.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      x.addEventListener("click", (ev) => { ev.stopPropagation(); closeTab(t); });
      e.appendChild(x);
      e.addEventListener("pointerdown", (ev) => { hidePreview(); if (ev.button === 0) { activate(t); startDrag(ev, t); } });
      e.addEventListener("auxclick", (ev) => { if (ev.button === 1) { ev.preventDefault(); closeTab(t); } });
      e.addEventListener("mousedown", (ev) => { if (ev.button === 1) ev.preventDefault(); });
      e.addEventListener("contextmenu", (ev) => { ev.preventDefault(); hidePreview(); tabMenu(t, ev.clientX, ev.clientY); });
      e.addEventListener("pointerenter", () => queuePreview(t, e));
      e.addEventListener("pointerleave", hidePreview);
      tabsEl.appendChild(e);
    });
  }

  /* drag tabs to reorder (pinned tabs stay together on the left) */
  function startDrag(ev, t) {
    const startX = ev.clientX; let moved = false, shield = null;
    const move = (e) => {
      if (e.buttons === 0) return up();
      const nodes = [...tabsEl.children], i = tabs.indexOf(t), node = nodes[i];
      if (!node) return;
      if (!moved && Math.abs(e.clientX - startX) < 6) return;
      if (!moved) { shield = el("div"); shield.style.cssText = "position:fixed;inset:0;z-index:40;cursor:grabbing"; document.body.appendChild(shield); }
      moved = true; node.classList.add("dragging");
      const r = node.getBoundingClientRect();
      const nb = e.clientX < r.left ? i - 1 : e.clientX > r.right ? i + 1 : i;
      if (nb !== i && nb >= 0 && nb < tabs.length && tabs[nb].pinned === t.pinned) { tabs.splice(i, 1); tabs.splice(nb, 0, t); renderTabs(); tabsEl.children[nb].classList.add("dragging"); }
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("blur", up); if (shield) shield.remove(); if (moved) { renderTabs(); saveSession(); } };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("blur", up);
  }

  function setPinned(t, on) {
    if (t.pinned === on) return;
    const i = tabs.indexOf(t); tabs.splice(i, 1);
    t.pinned = on;
    tabs.splice(pinnedCount(), 0, t);
    renderTabs(); saveSession();
  }

  /* tab hover preview */
  const preview = $("#preview"); let pvT = 0;
  function queuePreview(t, node) {
    clearTimeout(pvT);
    pvT = setTimeout(() => {
      if (!node.isConnected || document.querySelector(".tab.dragging") || !$("#ctxmenu").hidden) return;
      const r = node.getBoundingClientRect();
      preview.querySelector(".pv-t").textContent = t.title;
      preview.querySelector(".pv-u").textContent = t.mode === "internal" && !t.netErr ? t.url : hostOf(t.url);
      const img = preview.querySelector(".pv-img");
      const showImg = t.thumb && t !== active && t.mode === "web";
      preview.classList.toggle("has-img", !!showImg);
      img.style.backgroundImage = showImg ? `url("${t.thumb}")` : "";
      preview.hidden = false;
      preview.style.top = r.bottom + 6 + "px";
      preview.style.left = Math.max(6, Math.min(window.innerWidth - preview.offsetWidth - 6, r.left)) + "px";
    }, 450);
  }
  function hidePreview() { clearTimeout(pvT); preview.hidden = true; }

  /* page thumbnails for previews (taken quietly a moment after a page loads) */
  async function capture(t, scale) {
    const doc = frameDoc(t);
    if (!doc || !doc.documentElement || typeof html2canvas !== "function") return null;
    const win = doc.defaultView;
    return html2canvas(doc.documentElement, {
      x: win.scrollX, y: win.scrollY, width: win.innerWidth, height: win.innerHeight, windowWidth: win.innerWidth, windowHeight: win.innerHeight,
      scale, useCORS: true, logging: false, imageTimeout: 3000, backgroundColor: getComputedStyle(doc.body || doc.documentElement).backgroundColor === "rgba(0, 0, 0, 0)" ? "#ffffff" : null,
    });
  }
  function scheduleThumb(t) {
    clearTimeout(t.thumbT);
    t.thumbT = setTimeout(() => {
      const go = async () => { if (t.mode !== "web" || t.loading) return; try { const c = await capture(t, 0.3); if (c) t.thumb = c.toDataURL("image/jpeg", 0.6); } catch { /* page can't be drawn */ } };
      if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 }); else go();
    }, 2500);
  }

  const addr = $("#addr"), omni = $("#omni"), omniIco = $("#omni-ico"), star = $("#b-star"), zoomBtn = $("#b-zoom");
  function renderBar() {
    const t = active; if (!t) return;
    $("#b-back").disabled = t.idx <= 0;
    $("#b-fwd").disabled = t.idx >= t.hist.length - 1;
    document.body.classList.toggle("loading", !!t.loading);
    const internalPage = t.mode === "internal" && !t.netErr;
    if (document.activeElement !== addr) addr.value = internalPage && t.url === "nova://newtab" ? "" : prettyUrl(t.url);
    omniIco.innerHTML = internalPage ? ICON.nova : /^https:/.test(t.url) ? ICON.lock : ICON.info;
    omniIco.title = internalPage ? "Nova page" : "Loaded through your Nova server";
    star.hidden = internalPage;
    star.classList.toggle("on", isBookmarked(t.url));
    star.title = isBookmarked(t.url) ? "Remove bookmark (Ctrl+D)" : "Bookmark this page (Ctrl+D)";
    zoomBtn.hidden = (t.zoom || 100) === 100;
    zoomBtn.textContent = (t.zoom || 100) + "%";
    $("#status-zoom").textContent = (t.zoom || 100) === 100 ? "" : "🔍 " + t.zoom + "%";
    $("#zoom-val").textContent = (t.zoom || 100) + "%";
    document.title = t.title + " – Nova";
    $("#titletext").textContent = t.title + " – Nova Navigator";
    $("#status-text").textContent = t.loading ? "Opening " + prettyUrl(t.url) + "…" : t.netErr ? "Can't reach this page" : "Done";
  }
  function update(t) { renderTabs(); if (t === active) renderBar(); }

  /* ---------------- bookmarks ---------------- */
  function toggleBookmark(t) {
    if (!t || (t.mode === "internal" && !t.netErr)) return;
    if (isBookmarked(t.url)) { bookmarks = bookmarks.filter((b) => b.url !== t.url); toast("Bookmark removed"); }
    else { bookmarks.push({ url: t.url, title: t.title || hostOf(t.url) }); toast("Bookmarked! ⭐"); }
    saveBookmarks(); renderBar(); renderBookbar(); rerenderInternal("nova://bookmarks");
  }
  const bookbar = $("#bookbar");
  function renderBookbar() {
    bookbar.hidden = !S.showBar;
    $("#bar-label").textContent = S.showBar ? "Hide bookmarks bar" : "Show bookmarks bar";
    if (!S.showBar) return;
    bookbar.textContent = "";
    if (!bookmarks.length) { bookbar.appendChild(el("span", "bm-empty", "Click the ☆ in the address bar to save pages here")); }
    const items = bookmarks.map((b) => {
      const btn = el("button", "bm"); btn.title = b.title + "\n" + b.url;
      btn.innerHTML = letterIcon(b.title, b.url) + `<span>${esc(b.title || hostOf(b.url))}</span>`;
      btn.addEventListener("click", (e) => { if (e.ctrlKey || e.metaKey) newTab(b.url, { background: true, after: active }); else if (active) navigate(active, b.url); });
      btn.addEventListener("auxclick", (e) => { if (e.button === 1) { e.preventDefault(); newTab(b.url, { background: true, after: active }); } });
      btn.addEventListener("contextmenu", (e) => { e.preventDefault(); bookmarkMenu(b, e.clientX, e.clientY); });
      bookbar.appendChild(btn);
      return { btn, b };
    });
    const more = el("button", "bm bm-all", "All bookmarks"); more.addEventListener("click", () => openInternal("nova://bookmarks"));
    bookbar.appendChild(more);
    // anything that doesn't fit goes into a » menu
    requestAnimationFrame(() => {
      const limit = more.getBoundingClientRect().left - 34;
      const hidden = items.filter(({ btn }) => btn.getBoundingClientRect().right > limit);
      if (!hidden.length) return;
      hidden.forEach(({ btn }) => btn.remove());
      const ov = el("button", "bm", "»"); ov.title = "More bookmarks";
      ov.addEventListener("click", (e) => { const r = ov.getBoundingClientRect(); popMenu(hidden.map(({ b }) => ({ label: b.title || hostOf(b.url), act: () => active && navigate(active, b.url) })), r.left, r.bottom + 4); e.stopPropagation(); });
      bookbar.insertBefore(ov, more);
    });
  }
  function renameBookmark(b) {
    let name = null; try { name = window.prompt("Bookmark name:", b.title); } catch { name = null; }
    if (name == null) return; b.title = name.trim().slice(0, 80) || b.title; saveBookmarks(); renderBookbar(); rerenderInternal("nova://bookmarks");
  }
  function bookmarkMenu(b, x, y) {
    popMenu([
      { label: "Open", act: () => active && navigate(active, b.url) },
      { label: "Open in new tab", act: () => newTab(b.url, { after: active }) },
      "-",
      { label: "Rename…", act: () => renameBookmark(b) },
      { label: "Delete", act: () => { bookmarks = bookmarks.filter((x) => x !== b); saveBookmarks(); renderBookbar(); renderBar(); rerenderInternal("nova://bookmarks"); } },
    ], x, y);
  }

  /* ---------------- history ---------------- */
  function recordVisit(t) {
    clearTimeout(t.histT);
    t.histT = setTimeout(() => {
      if (t.mode !== "web" || t.netErr || !/^https?:/.test(t.url)) return;
      const now = Date.now(), last = history[history.length - 1];
      if (last && last.url === t.url && now - last.time < 30 * 60000) { last.title = t.title; last.time = now; }
      else history.push({ url: t.url, title: t.title, time: now });
      saveHistory();
      if (tabs.some((x) => x.mode === "internal" && x.url === "nova://history" && x !== active)) rerenderInternal("nova://history");
    }, 1500);
  }

  /* ---------------- popup menus ---------------- */
  const ctx = $("#ctxmenu");
  function popMenu(items, x, y) {
    hideMenu(); ctx.textContent = "";
    for (const it of items) {
      if (it === "-") { ctx.appendChild(el("hr")); continue; }
      const b = el("button"); b.innerHTML = `<span>${esc(it.label)}</span>` + (it.kbd ? `<kbd>${esc(it.kbd)}</kbd>` : "");
      if (it.disabled) b.disabled = true;
      b.addEventListener("click", () => { hideCtx(); it.act(); });
      ctx.appendChild(b);
    }
    ctx.hidden = false;
    ctx.style.left = Math.max(6, Math.min(window.innerWidth - ctx.offsetWidth - 6, x)) + "px";
    ctx.style.top = Math.max(6, Math.min(window.innerHeight - ctx.offsetHeight - 6, y)) + "px";
  }
  function hideCtx() { ctx.hidden = true; }
  function tabMenu(t, x, y) {
    const i = tabs.indexOf(t);
    popMenu([
      { label: "New tab to the right", act: () => newTab("nova://newtab", { after: t }) },
      "-",
      { label: "Reload", kbd: "F5", act: () => reload(t) },
      { label: "Duplicate", act: () => newTab(t.url, { after: t }) },
      { label: t.pinned ? "Unpin" : "Pin", act: () => setPinned(t, !t.pinned) },
      { label: t.muted ? "Unmute tab" : "Mute tab", act: () => toggleMute(t) },
      { label: isBookmarked(t.url) ? "Remove bookmark" : "Bookmark tab", disabled: t.mode === "internal" && !t.netErr, act: () => toggleBookmark(t) },
      "-",
      { label: "Close", kbd: "Alt+W", act: () => closeTab(t) },
      { label: "Close other tabs", disabled: tabs.length < 2, act: () => tabs.filter((x) => x !== t && !x.pinned).forEach((x) => closeTab(x)) },
      { label: "Close tabs to the right", disabled: i === tabs.length - 1, act: () => tabs.slice(i + 1).forEach((x) => closeTab(x)) },
      "-",
      { label: "Reopen closed tab", kbd: "Alt+Shift+T", disabled: !closedTabs.length, act: reopenClosed },
    ], x, y);
  }

  /* ---------------- find on page ---------------- */
  const findbar = $("#findbar"), findIn = $("#find-in"), findCount = $("#find-count");
  let findTab = null, marks = [], markIdx = -1, findT = 0;
  function findRoot(t) {
    if (t.mode === "internal") return { root: t.internal, doc: document };
    const d = frameDoc(t); return d && d.body ? { root: d.body, doc: d } : null;
  }
  function openFind() {
    const t = active; if (!t) return;
    findTab = t;
    const vr = views.getBoundingClientRect();
    findbar.style.top = vr.top + 6 + "px";
    findbar.hidden = false; findIn.focus(); findIn.select();
    if (findIn.value) runFind(findIn.value);
  }
  function clearMarks() {
    for (const m of marks) { const p = m.parentNode; if (!p) continue; p.replaceChild(m.ownerDocument.createTextNode(m.textContent), m); p.normalize(); }
    marks = []; markIdx = -1;
  }
  function closeFind() { clearMarks(); findbar.hidden = true; findTab = null; findCount.textContent = ""; findbar.classList.remove("nomatch"); }
  function runFind(q) {
    clearMarks();
    const t = findTab; if (!t) return;
    const r = findRoot(t);
    if (!q || !r) { findCount.textContent = ""; findbar.classList.remove("nomatch"); return; }
    const { root, doc } = r;
    if (doc !== document && !doc.getElementById("nova-find-style")) {
      const st = doc.createElement("style"); st.id = "nova-find-style";
      st.textContent = "mark[data-nova-find]{background:#ffeb3b!important;color:#000!important;border-radius:2px}mark[data-nova-find].nova-cur{background:#ff9632!important}";
      (doc.head || doc.documentElement).appendChild(st);
    }
    const needle = q.toLowerCase();
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => {
      const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION|MARK)$/.test(p.tagName)) return NodeFilter.FILTER_REJECT;
      return n.nodeValue.toLowerCase().includes(needle) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    } });
    const nodes = []; while (walker.nextNode() && nodes.length < 2000) nodes.push(walker.currentNode);
    for (const n of nodes) {
      if (marks.length >= 1000) break;
      const p = n.parentElement; if (!p || !p.getClientRects().length) continue;
      let text = n.nodeValue, lower = text.toLowerCase(), pos = 0, idx;
      const frag = doc.createDocumentFragment();
      while ((idx = lower.indexOf(needle, pos)) >= 0 && marks.length < 1000) {
        if (idx > pos) frag.appendChild(doc.createTextNode(text.slice(pos, idx)));
        const m = doc.createElement("mark"); m.setAttribute("data-nova-find", ""); m.textContent = text.slice(idx, idx + q.length);
        frag.appendChild(m); marks.push(m); pos = idx + q.length;
      }
      if (pos < text.length) frag.appendChild(doc.createTextNode(text.slice(pos)));
      n.parentNode.replaceChild(frag, n);
    }
    findbar.classList.toggle("nomatch", !marks.length);
    if (marks.length) gotoMark(0); else findCount.textContent = "0/0";
  }
  function gotoMark(i) {
    if (!marks.length) return;
    if (markIdx >= 0 && marks[markIdx]) marks[markIdx].classList.remove("nova-cur");
    markIdx = (i + marks.length) % marks.length;
    const m = marks[markIdx]; m.classList.add("nova-cur");
    try { m.scrollIntoView({ block: "center", inline: "nearest" }); } catch { m.scrollIntoView(); }
    findCount.textContent = markIdx + 1 + "/" + marks.length;
  }
  findIn.addEventListener("input", () => { clearTimeout(findT); findT = setTimeout(() => runFind(findIn.value), 150); });
  findIn.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); clearTimeout(findT); if (!marks.length) runFind(findIn.value); else gotoMark(markIdx + (e.shiftKey ? -1 : 1)); }
    else if (e.key === "Escape") { e.preventDefault(); closeFind(); }
  });
  $("#find-next").addEventListener("click", () => gotoMark(markIdx + 1));
  $("#find-prev").addEventListener("click", () => gotoMark(markIdx - 1));
  $("#find-close").addEventListener("click", closeFind);

  /* ---------------- page tools ---------------- */
  async function screenshot(t) {
    if (!t) return;
    if (t.mode !== "web") { toast("Screenshots work on web pages"); return; }
    toast("Taking screenshot…");
    try {
      const c = await capture(t, Math.min(2, window.devicePixelRatio || 1));
      if (!c) throw new Error("no canvas");
      const blob = await new Promise((r) => c.toBlob(r, "image/png"));
      const d = new Date(), pad = (n) => String(n).padStart(2, "0");
      saveBlob(blob, `nova-${hostOf(t.url).replace(/[^a-z0-9.-]/gi, "")}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`);
      toast("Screenshot saved 📸");
    } catch (e) { console.warn(e); toast("Couldn't take a screenshot of this page"); }
  }
  function printPage(t) {
    if (!t) return;
    try { if (t.mode === "web" && t.frame) t.frame.frame.contentWindow.print(); else window.print(); } catch { toast("Printing isn't available here"); }
  }
  async function copyLink(t) {
    if (!t) return;
    try { await navigator.clipboard.writeText(t.url); toast("Link copied"); }
    catch { addr.focus(); addr.value = t.url; addr.select(); toast("Press Ctrl+C to copy"); }
  }
  function openReal(t) {
    if (!t || t.mode === "internal" && !t.netErr) { toast("Open a website first"); return; }
    const w = window.open(location.origin + scramjet.encodeUrl(t.url), "_blank", "noopener");
    if (!w) toast("Your browser blocked the new tab");
  }

  /* ---------------- internal pages ---------------- */
  function showInternal(t, url) {
    t.url = url; t.loading = false; t.netErr = null;
    const box = t.internal; box.textContent = ""; box.scrollTop = 0;
    t.title = INTERNAL_TITLES[url] || "New Tab";
    if (url === "nova://settings") renderSettings(box);
    else if (url === "nova://about") renderAbout(box);
    else if (url === "nova://history") renderHistory(box, t);
    else if (url === "nova://bookmarks") renderBookmarks(box, t);
    else { t.url = "nova://newtab"; t.title = "New Tab"; renderNewTab(box, t); }
    setMode(t, "internal");
    applyZoom(t);
    if (active === t) activate(t);
  }
  function rerenderInternal(name) {
    tabs.forEach((t) => {
      if (t.netErr && !name) { renderNetError(t); return; }
      if (t.mode === "internal" && !t.netErr && isInternal(t.url) && (!name || t.url === name)) {
        const keep = t.internal.scrollTop, q = t.internal.querySelector(".list-search input"), qv = q && q.value;
        showInternal(t, t.url);
        t.internal.scrollTop = keep;
        const q2 = t.internal.querySelector(".list-search input"); if (q2 && qv) { q2.value = qv; q2.dispatchEvent(new Event("input")); }
      }
    });
  }

  function greeting() { const h = new Date().getHours(); return h < 5 ? "Up late? 🌙" : h < 12 ? "Good morning ☀️" : h < 18 ? "Good afternoon 👋" : "Good evening 🌆"; }
  const timeStr = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const dateStr = (d) => d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });

  function wallpaperCss() {
    if (S.wallpaper === "custom") { const img = store.get("wpimg", null); return img ? `url("${img}") center/cover no-repeat` : ""; }
    return (WALLPAPERS[S.wallpaper] || WALLPAPERS.none).css;
  }

  function renderNewTab(box, t) {
    const tiles = S.showTiles ? S.tiles : [];
    const wp = wallpaperCss();
    const engine = esc((ENGINES[S.engine] || ENGINES.google).name);
    // modern
    const ntp = el("div", "ntp" + (wp ? " wp" : ""));
    if (wp) ntp.style.background = wp;
    const now = new Date();
    ntp.innerHTML = `${S.weather ? '<button class="ntp-weather" title="Weather settings"></button>' : ""}
      <div class="ntp-logo"><img src="/favicon.svg" alt=""><h1>Nova</h1></div>
      ${S.clock ? `<div class="ntp-clock" data-clock>${timeStr(now)}</div><div class="ntp-greet ntp-date"><span data-date>${dateStr(now)}</span> · ${greeting()}</div>` : `<div class="ntp-greet">${greeting()}</div>`}
      <form class="ntp-search">${ICON.search}<input name="q" placeholder="Search ${engine} or type a URL" autocomplete="off"></form>
      <div class="tiles"></div><form class="ntp-add" hidden><input name="n" placeholder="Name" required><input name="u" placeholder="Web address" required><button class="btn primary">Add</button><button type="button" class="btn cancel">Cancel</button></form>
      <div class="ntp-foot">Nova Browser · <a href="#" data-go="nova://settings" style="color:inherit">Customize</a></div>`;
    const grid = ntp.querySelector(".tiles");
    tiles.forEach((tile, i) => {
      const b = el("button", "tile"); b.title = tile.url;
      b.innerHTML = `<span class="ic" style="background:${colorFor(tile.name)}">${esc(tile.name.trim()[0] || "?").toUpperCase()}</span><span class="nm">${esc(tile.name)}</span><span class="rm" title="Remove">${ICON.close}</span>`;
      b.addEventListener("click", (e) => { if (e.target.closest(".rm")) { S.tiles = S.tiles.filter((_, j) => j !== i); saveSettings(); rerenderInternal("nova://newtab"); return; } navigate(t, tile.url); });
      b.addEventListener("auxclick", (e) => { if (e.button === 1) newTab(tile.url, { background: true, after: t }); });
      grid.appendChild(b);
    });
    // retro / xp
    const r = el("div", "ntp-retro" + (wp ? " wp" : ""));
    if (wp) r.style.background = wp;
    r.innerHTML = `<div class="r-win"><div class="r-title">Welcome to Nova Navigator!</div><div class="r-body">
        <div class="r-banner"><h1>Nova Navigator</h1><p>Your on-ramp to the Information Superhighway</p></div>
        ${S.clock ? `<div class="r-clock" data-clock>${timeStr(now)}</div>` : ""}
        <div class="marq"><span>★ Welcome, surfer! ★ ${esc(greeting())} ★ Type a web address or search below ★ Best viewed at 1024×768 ★</span></div>
        <form class="r-search"><b>Search:</b><input name="q" placeholder="Search ${engine} or type an address" autocomplete="off"><button class="r-btn">Go!</button></form>
        ${S.weather ? '<div class="ntp-r-weather"></div>' : ""}
      </div></div>
      <div class="r-win" ${S.showTiles ? "" : "hidden"}><div class="r-title">Favorite Places</div><div class="r-body"><div class="r-icons"></div>
        <form class="r-add" hidden><input name="n" placeholder="Name" required><input name="u" placeholder="Address" required><button class="r-btn">OK</button><button type="button" class="r-btn cancel">Cancel</button></form></div></div>
      <div class="r-counter">You are visitor number <b>${String(1337 + Math.floor((Date.now() / 86400000) % 9000)).padStart(6, "0")}</b></div>`;
    const icons = r.querySelector(".r-icons");
    tiles.forEach((tile, i) => {
      const b = el("button", "r-icon"); b.title = tile.url;
      b.innerHTML = `<span class="ic" style="background:${colorFor(tile.name)}">${esc(tile.name.trim()[0] || "?").toUpperCase()}</span><span class="nm">${esc(tile.name)}</span><span class="rm" title="Remove">${ICON.close}</span>`;
      b.addEventListener("click", (e) => { if (e.target.closest(".rm")) { S.tiles = S.tiles.filter((_, j) => j !== i); saveSettings(); rerenderInternal("nova://newtab"); return; } navigate(t, tile.url); });
      icons.appendChild(b);
    });
    if (S.showTiles && tiles.length < 20) {
      const add = el("button", "tile add", `<span class="ic">+</span><span class="nm">Add shortcut</span>`); grid.appendChild(add);
      const radd = el("button", "r-icon", `<span class="ic" style="background:#c0c0c0;color:#000">+</span><span class="nm">Add...</span>`); icons.appendChild(radd);
      const wire = (btn, form) => {
        btn.addEventListener("click", () => { form.hidden = false; form.n.focus(); });
        form.querySelector(".cancel").addEventListener("click", () => { form.hidden = true; });
        form.addEventListener("submit", (e) => { e.preventDefault(); const u = toUrl(form.u.value); if (!u || isInternal(u)) return; S.tiles = S.tiles.concat([{ name: form.n.value.trim().slice(0, 30), url: u }]); saveSettings(); rerenderInternal("nova://newtab"); });
      };
      wire(add, ntp.querySelector(".ntp-add")); wire(radd, r.querySelector(".r-add"));
    }
    for (const f of [ntp.querySelector(".ntp-search"), r.querySelector(".r-search")]) f.addEventListener("submit", (e) => { e.preventDefault(); navigate(t, f.q.value); });
    box.append(ntp, r);
    box.querySelectorAll("[data-go]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); navigate(t, a.dataset.go); }));
    if (S.weather) fillWeather(box);
    if (t === active && document.activeElement !== addr) setTimeout(() => { const i = box.querySelector(oldStyle() ? ".r-search input" : ".ntp-search input"); if (i && t === active && t.mode === "internal") i.focus({ preventScroll: true }); }, 30);
  }

  /* ---------------- weather (Open-Meteo, free, no key) ---------------- */
  const WX = (code, day) => {
    if (code === 0) return [day ? "☀️" : "🌙", "Clear"];
    if (code === 1) return [day ? "🌤️" : "🌙", "Mostly clear"];
    if (code === 2) return ["⛅", "Partly cloudy"];
    if (code === 3) return ["☁️", "Cloudy"];
    if (code === 45 || code === 48) return ["🌫️", "Foggy"];
    if (code >= 51 && code <= 57) return ["🌦️", "Drizzle"];
    if (code >= 61 && code <= 67) return ["🌧️", "Rain"];
    if (code >= 71 && code <= 77) return ["🌨️", "Snow"];
    if (code >= 80 && code <= 82) return ["🌦️", "Showers"];
    if (code === 85 || code === 86) return ["🌨️", "Snow showers"];
    if (code >= 95) return ["⛈️", "Thunderstorms"];
    return ["🌡️", "Weather"];
  };
  let wxCache = store.get("wx", null), wxPending = null;
  async function getWeather() {
    if (S.wxLat == null) return null;
    const key = S.wxLat + "," + S.wxLon + "," + S.units;
    if (wxCache && wxCache.key === key && Date.now() - wxCache.at < 20 * 60000) return wxCache.data;
    if (wxPending) return wxPending;
    wxPending = (async () => {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${S.wxLat}&longitude=${S.wxLon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&temperature_unit=${S.units === "c" ? "celsius" : "fahrenheit"}&timezone=auto&forecast_days=1`;
        const res = await fetch(u); if (!res.ok) throw new Error(res.status);
        const j = await res.json();
        const data = { temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, day: !!j.current.is_day, hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]) };
        wxCache = { key, at: Date.now(), data }; store.set("wx", wxCache);
        return data;
      } catch { return null; } finally { wxPending = null; }
    })();
    return wxPending;
  }
  async function fillWeather(box) {
    const chip = box.querySelector(".ntp-weather"), line = box.querySelector(".ntp-r-weather");
    const goSettings = () => openInternal("nova://settings", "#sec-weather");
    if (chip) chip.addEventListener("click", goSettings);
    if (S.wxLat == null) {
      if (chip) chip.innerHTML = `<span class="w-ic">🌤️</span><span><b style="font-size:14px">Weather</b><small>Click to set your city</small></span>`;
      if (line) { line.innerHTML = `🌤️ <a href="#">Set up the weather</a>`; line.querySelector("a").addEventListener("click", (e) => { e.preventDefault(); goSettings(); }); }
      return;
    }
    if (chip) chip.innerHTML = `<span class="w-ic">⏳</span><span><small>${esc(S.wxName)}</small></span>`;
    const w = await getWeather();
    const deg = S.units === "c" ? "°C" : "°F";
    if (!w) { if (chip) chip.innerHTML = `<span class="w-ic">🌡️</span><span><small>${esc(S.wxName)}<br>Weather unavailable</small></span>`; if (line) line.textContent = "Weather unavailable"; return; }
    const [ic, txt] = WX(w.code, w.day);
    if (chip) chip.innerHTML = `<span class="w-ic">${ic}</span><span><b>${w.temp}${deg}</b><small>${esc(S.wxName)} · ${txt}<br>H ${w.hi}° · L ${w.lo}°</small></span>`;
    if (line) line.textContent = `${ic} ${S.wxName}: ${w.temp}${deg}, ${txt} (High ${w.hi}°, Low ${w.lo}°)`;
  }

  /* ---------------- history page ---------------- */
  function dayLabel(ts) {
    const d = new Date(ts), today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    return diff === 0 ? "Today" : diff === 1 ? "Yesterday" : d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" });
  }
  function renderHistory(box, t) {
    const p = el("div", "page");
    p.innerHTML = `<h1><img src="/favicon.svg" alt="">History</h1>
      <div class="list-tools"><div class="list-search">${ICON.search}<input placeholder="Search history" autocomplete="off"></div><button class="btn danger" id="h-clear">Clear history</button></div>
      <div class="sec" id="h-list"></div>`;
    box.appendChild(p);
    const list = p.querySelector("#h-list"), input = p.querySelector("input");
    let limit = 200;
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      const items = history.map((h, i) => ({ h, i })).reverse().filter(({ h }) => !q || (h.title || "").toLowerCase().includes(q) || h.url.toLowerCase().includes(q));
      list.textContent = "";
      if (!items.length) { list.innerHTML = `<div class="empty">${q ? "No matches." : "Pages you visit will show up here."}</div>`; return; }
      let lastDay = "";
      for (const { h, i } of items.slice(0, limit)) {
        const day = dayLabel(h.time);
        if (day !== lastDay) { list.appendChild(el("h3", "day-h", esc(day))); lastDay = day; }
        const row = el("div", "item"); row.title = h.url;
        row.innerHTML = `<span class="t-time">${timeStr(new Date(h.time))}</span>${letterIcon(h.title, h.url)}<span class="t-title">${esc(h.title || h.url)}</span><span class="t-host">${esc(hostOf(h.url))}</span><button class="del" title="Remove from history">${ICON.close}</button>`;
        row.addEventListener("click", (e) => { if (e.target.closest(".del")) { history.splice(i, 1); saveHistory(); draw(); return; } if (e.ctrlKey || e.metaKey) newTab(h.url, { background: true, after: t }); else navigate(t, h.url); });
        row.addEventListener("auxclick", (e) => { if (e.button === 1) { e.preventDefault(); newTab(h.url, { background: true, after: t }); } });
        list.appendChild(row);
      }
      if (items.length > limit) { const more = el("div", "empty"); const b = el("button", "btn", "Show more"); b.addEventListener("click", () => { limit += 300; draw(); }); more.appendChild(b); list.appendChild(more); }
    };
    input.addEventListener("input", () => { limit = 200; draw(); });
    const clear = p.querySelector("#h-clear");
    clear.addEventListener("click", () => {
      if (clear.dataset.armed !== "1") { clear.dataset.armed = "1"; clear.textContent = "Click again to clear"; setTimeout(() => { clear.dataset.armed = ""; clear.textContent = "Clear history"; }, 4000); return; }
      history = []; store.set("history", history); draw(); toast("History cleared"); clear.dataset.armed = ""; clear.textContent = "Clear history";
    });
    draw();
  }

  /* ---------------- bookmarks page ---------------- */
  function renderBookmarks(box, t) {
    const p = el("div", "page");
    p.innerHTML = `<h1><img src="/favicon.svg" alt="">Bookmarks</h1>
      <div class="list-tools"><div class="list-search">${ICON.search}<input placeholder="Search bookmarks" autocomplete="off"></div><button class="btn" id="b-bar">${S.showBar ? "Hide" : "Show"} bookmarks bar</button></div>
      <div class="sec" id="b-list"></div>`;
    box.appendChild(p);
    const list = p.querySelector("#b-list"), input = p.querySelector("input");
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      const items = bookmarks.filter((b) => !q || (b.title || "").toLowerCase().includes(q) || b.url.toLowerCase().includes(q));
      list.textContent = "";
      if (!items.length) { list.innerHTML = `<div class="empty">${q ? "No matches." : "No bookmarks yet. Click the ☆ in the address bar on any page to save it here."}</div>`; return; }
      for (const b of items) {
        const row = el("div", "item"); row.title = b.url;
        row.innerHTML = `${letterIcon(b.title, b.url)}<span class="t-title">${esc(b.title || b.url)}</span><span class="t-host">${esc(prettyUrl(b.url))}</span><button class="del ren" title="Rename">${ICON.edit}</button><button class="del" title="Delete">${ICON.close}</button>`;
        row.addEventListener("click", (e) => {
          if (e.target.closest(".ren")) { renameBookmark(b); return; }
          if (e.target.closest(".del")) { bookmarks = bookmarks.filter((x) => x !== b); saveBookmarks(); renderBookbar(); renderBar(); draw(); return; }
          if (e.ctrlKey || e.metaKey) newTab(b.url, { background: true, after: t }); else navigate(t, b.url);
        });
        row.addEventListener("auxclick", (e) => { if (e.button === 1) { e.preventDefault(); newTab(b.url, { background: true, after: t }); } });
        row.addEventListener("contextmenu", (e) => { e.preventDefault(); bookmarkMenu(b, e.clientX, e.clientY); });
        list.appendChild(row);
      }
    };
    input.addEventListener("input", draw);
    p.querySelector("#b-bar").addEventListener("click", () => { S.showBar = !S.showBar; saveSettings(); renderBookbar(); rerenderInternal("nova://bookmarks"); });
    draw();
  }

  /* ---------------- settings page ---------------- */
  function renderSettings(box) {
    const opt = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${esc(n)}</option>`).join("");
    const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? "checked" : ""}><span></span></label>`;
    const customImg = store.get("wpimg", null);
    const p = el("div", "page");
    p.innerHTML = `<h1><img src="/favicon.svg" alt="">Settings</h1>
      <div class="sec"><h2>Appearance</h2>
        <div class="themes">${THEMES.map(([k, n]) => `<button class="theme-card ${S.theme === k ? "on" : ""}" data-theme="${k}"><div class="pv pv-${k}"></div><span class="nm">${n}</span></button>`).join("")}</div>
        <div class="row"><div class="lbl">Accent color<small>Used by the Chrome themes</small></div><div class="accents">${ACCENTS.map((c) => `<button style="background:${c}" data-accent="${c}" class="${S.accent === c ? "on" : ""}" title="${c}"></button>`).join("")}</div></div>
        <div class="row"><div class="lbl">Show bookmarks bar</div>${sw("s-bar", S.showBar)}</div>
      </div>
      <div class="sec"><h2>New tab page</h2>
        <p class="desc">Wallpaper</p>
        <div class="wp-picker">${Object.entries(WALLPAPERS).map(([k, w]) => `<button class="wp-sw ${k === "none" ? "none" : ""} ${S.wallpaper === k ? "on" : ""}" data-wp="${k}" style="${w.css ? "background:" + esc(w.css) : ""}"><span>${esc(w.name)}</span></button>`).join("")}
          <button class="wp-sw ${customImg ? "" : "upload"} ${S.wallpaper === "custom" ? "on" : ""}" data-wp="custom" style="${customImg ? `background:url('${customImg}') center/cover` : ""}"><span>${customImg ? "My picture" : "＋ Upload picture"}</span></button></div>
        <input type="file" id="s-wpfile" accept="image/*" hidden>
        ${customImg ? `<div class="row"><div class="lbl">Your picture</div><div style="display:flex;gap:8px"><button class="btn" id="s-wpchange">Change picture</button><button class="btn danger" id="s-wpremove">Remove</button></div></div>` : ""}
        <div class="row"><div class="lbl">Show clock</div>${sw("s-clock", S.clock)}</div>
        <div class="row"><div class="lbl">Show shortcuts</div>${sw("s-tiles", S.showTiles)}</div>
        <div class="row"><div class="lbl">Shortcuts</div><button class="btn" id="s-resettiles">Reset to default</button></div>
      </div>
      <div class="sec" id="sec-weather"><h2>Weather</h2>
        <div class="row"><div class="lbl">Show weather on the new tab page</div>${sw("s-weather", S.weather)}</div>
        <div class="row"><div class="lbl">Location<small id="s-wxnow">${S.wxName ? "Now showing: " + esc(S.wxName) : "Not set yet"}</small></div>
          <form id="s-wxform" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><input class="txt" id="s-wxcity" placeholder="City, e.g. Chicago" style="width:180px"><button class="btn">Find</button><button type="button" class="btn" id="s-wxgeo">📍 Use my location</button></form></div>
        <div class="row"><div class="lbl">Temperature</div><select id="s-units">${opt({ f: "Fahrenheit (°F)", c: "Celsius (°C)" }, S.units)}</select></div>
      </div>
      <div class="sec"><h2>Search & home</h2>
        <div class="row"><div class="lbl">Search engine<small>Used when you type words in the address bar</small></div><select id="s-engine">${opt(Object.fromEntries(Object.entries(ENGINES).map(([k, v]) => [k, v.name])), S.engine)}</select></div>
        <div class="row"><div class="lbl">Home button opens</div><select id="s-home">${opt({ newtab: "New tab page", url: "A web address" }, S.home)}</select></div>
        <div class="row" id="home-url-row" ${S.home === "url" ? "" : "hidden"}><div class="lbl">Home address</div><input class="txt" id="s-homeurl" placeholder="e.g. www.hoodamath.com" value="${esc(S.homeUrl)}"></div>
        <div class="row"><div class="lbl">On startup</div><select id="s-startup">${opt({ newtab: "Open the new tab page", restore: "Continue where you left off" }, S.startup)}</select></div>
      </div>
      <div class="sec"><h2>Pages & tabs</h2>
        <div class="row"><div class="lbl">Default zoom</div><select id="s-zoom">${opt(Object.fromEntries(ZOOMS.filter((z) => z >= 50 && z <= 200).map((z) => [z, z + "%"])), S.defaultZoom)}</select></div>
        <div class="row"><div class="lbl">Ask before closing the browser<small>Stops you losing all your tabs by accident</small></div>${sw("s-confirm", S.confirmClose)}</div>
      </div>
      <div class="sec"><h2>Privacy</h2>
        <div class="row"><div class="lbl">History<small>${history.length} page${history.length === 1 ? "" : "s"} saved in this browser</small></div><div style="display:flex;gap:8px"><button class="btn" data-go="nova://history">Open history</button><button class="btn danger" id="s-hclear">Clear history</button></div></div>
        <div class="row"><div class="lbl">Clear cookies<small>Signs you out of the sites you logged in to through Nova</small></div><button class="btn danger" id="s-cookies">Clear cookies</button></div>
        <div class="row"><div class="lbl">Reset everything<small>Clears cookies, site data, history, bookmarks and all Nova settings</small></div><button class="btn danger" id="s-reset">Reset Nova</button></div>
      </div>
      <div class="sec"><h2>Advanced</h2>
        <p class="desc">Nova loads websites through a small server called "wisp". Normally it uses the server this page came from — leave this empty unless you run your own.</p>
        <div class="row"><div class="lbl">Wisp server address<small>Default: ${esc(defaultWisp())}</small></div><input class="txt" id="s-wisp" placeholder="wss://your-server/wisp/" value="${esc(S.wisp)}"></div>
        <div class="row"><div class="lbl">Engine status</div><span id="s-status">${engineErr ? "⚠️ " + esc(engineErr.message) : scramjet && connection ? "✅ Ready" : "⏳ Starting…"}</span></div>
      </div>`;
    box.appendChild(p);
    const q = (s) => p.querySelector(s);
    const refreshNtp = () => rerenderInternal("nova://newtab");
    p.querySelectorAll("[data-theme]").forEach((b) => b.addEventListener("click", () => { S.theme = b.dataset.theme; saveSettings(); applyTheme(); rerenderInternal(); renderTabs(); renderBar(); renderBookbar(); }));
    p.querySelectorAll("[data-accent]").forEach((b) => b.addEventListener("click", () => { S.accent = b.dataset.accent; saveSettings(); applyTheme(); rerenderInternal("nova://settings"); }));
    p.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => openInternal(b.dataset.go)));
    q("#s-bar").addEventListener("change", (e) => { S.showBar = e.target.checked; saveSettings(); renderBookbar(); });
    const file = q("#s-wpfile");
    p.querySelectorAll("[data-wp]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.wp === "custom" && !store.get("wpimg", null)) { file.click(); return; }
      S.wallpaper = b.dataset.wp; saveSettings(); refreshNtp(); rerenderInternal("nova://settings");
    }));
    file.addEventListener("change", () => { const f = file.files && file.files[0]; if (f) loadWallpaper(f); });
    if (q("#s-wpchange")) q("#s-wpchange").addEventListener("click", () => file.click());
    if (q("#s-wpremove")) q("#s-wpremove").addEventListener("click", () => { try { localStorage.removeItem("nova:wpimg"); } catch { /* ignore */ } if (S.wallpaper === "custom") S.wallpaper = "none"; saveSettings(); refreshNtp(); rerenderInternal("nova://settings"); });
    q("#s-clock").addEventListener("change", (e) => { S.clock = e.target.checked; saveSettings(); refreshNtp(); });
    q("#s-tiles").addEventListener("change", (e) => { S.showTiles = e.target.checked; saveSettings(); refreshNtp(); });
    q("#s-resettiles").addEventListener("click", () => { S.tiles = DEFAULT_TILES; saveSettings(); refreshNtp(); toast("Shortcuts reset"); });
    q("#s-weather").addEventListener("change", (e) => { S.weather = e.target.checked; saveSettings(); refreshNtp(); });
    q("#s-units").addEventListener("change", (e) => { S.units = e.target.value; saveSettings(); refreshNtp(); });
    q("#s-wxform").addEventListener("submit", async (e) => {
      e.preventDefault(); const city = q("#s-wxcity").value.trim(); if (!city) return;
      q("#s-wxnow").textContent = "Searching…";
      try {
        const res = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=" + encodeURIComponent(city));
        const j = await res.json(); const r = j.results && j.results[0];
        if (!r) { q("#s-wxnow").textContent = "Couldn't find that city. Try another spelling."; return; }
        S.wxLat = r.latitude; S.wxLon = r.longitude; S.wxName = r.name + (r.admin1 ? ", " + r.admin1 : r.country ? ", " + r.country : "");
        saveSettings(); q("#s-wxnow").textContent = "Now showing: " + S.wxName; refreshNtp(); toast("Weather set to " + S.wxName);
      } catch { q("#s-wxnow").textContent = "Couldn't reach the weather service."; }
    });
    q("#s-wxgeo").addEventListener("click", () => {
      if (!navigator.geolocation) { toast("Location isn't available"); return; }
      q("#s-wxnow").textContent = "Asking for your location…";
      navigator.geolocation.getCurrentPosition((pos) => {
        S.wxLat = +pos.coords.latitude.toFixed(3); S.wxLon = +pos.coords.longitude.toFixed(3); S.wxName = "My location";
        saveSettings(); q("#s-wxnow").textContent = "Now showing: My location"; refreshNtp();
      }, () => { q("#s-wxnow").textContent = "Location was blocked. Type your city instead."; }, { timeout: 10000 });
    });
    q("#s-engine").addEventListener("change", (e) => { S.engine = e.target.value; saveSettings(); refreshNtp(); toast("Search engine: " + ENGINES[S.engine].name); });
    q("#s-home").addEventListener("change", (e) => { S.home = e.target.value; saveSettings(); q("#home-url-row").hidden = S.home !== "url"; });
    q("#s-homeurl").addEventListener("change", (e) => { S.homeUrl = e.target.value.trim(); saveSettings(); toast("Home page saved"); });
    q("#s-startup").addEventListener("change", (e) => { S.startup = e.target.value; saveSettings(); });
    q("#s-zoom").addEventListener("change", (e) => { S.defaultZoom = +e.target.value; saveSettings(); toast("Default zoom: " + S.defaultZoom + "% (for new tabs)"); });
    q("#s-confirm").addEventListener("change", (e) => { S.confirmClose = e.target.checked; saveSettings(); });
    const hclear = q("#s-hclear");
    hclear.addEventListener("click", () => {
      if (hclear.dataset.armed !== "1") { hclear.dataset.armed = "1"; hclear.textContent = "Click again to clear"; setTimeout(() => { hclear.dataset.armed = ""; hclear.textContent = "Clear history"; }, 4000); return; }
      history = []; store.set("history", history); toast("History cleared"); rerenderInternal("nova://settings"); rerenderInternal("nova://history");
    });
    q("#s-wisp").addEventListener("change", async (e) => { S.wisp = e.target.value.trim(); saveSettings(); try { await ready; await setTransport(true); toast("Server address saved"); } catch { toast("Couldn't switch server"); } });
    q("#s-cookies").addEventListener("click", async () => { try { await ready; const db = await scramjet.openIDB(); await db.clear("cookies"); toast("Cookies cleared"); } catch (err) { toast("Couldn't clear cookies"); } });
    const reset = q("#s-reset");
    reset.addEventListener("click", async () => {
      if (reset.dataset.armed !== "1") { reset.dataset.armed = "1"; reset.textContent = "Click again to confirm"; setTimeout(() => { reset.dataset.armed = ""; reset.textContent = "Reset Nova"; }, 4000); return; }
      try { localStorage.clear(); sessionStorage.clear(); } catch { /* ignore */ }
      try { const dbs = indexedDB.databases ? await indexedDB.databases() : []; for (const d of dbs) if (d.name) indexedDB.deleteDatabase(d.name); } catch { /* ignore */ }
      try { const regs = await navigator.serviceWorker.getRegistrations(); for (const r of regs) await r.unregister(); } catch { /* ignore */ }
      leaving = true; location.reload();
    });
  }

  function loadWallpaper(f) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1920, s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        let data = c.toDataURL("image/jpeg", 0.82);
        if (data.length > 3500000) data = c.toDataURL("image/jpeg", 0.6);
        if (!store.set("wpimg", data)) { toast("That picture is too big. Try a smaller one."); return; }
        S.wallpaper = "custom"; saveSettings(); rerenderInternal("nova://newtab"); rerenderInternal("nova://settings"); toast("Wallpaper set 🖼️");
      };
      img.onerror = () => toast("That file isn't a picture Nova can use");
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
  }

  function renderAbout(box) {
    const p = el("div", "page");
    let ver = ""; try { ver = $scramjetVersion ? " " + ($scramjetVersion.version || "") : ""; } catch { /* no version */ }
    p.innerHTML = `<h1><img src="/favicon.svg" alt="">About Nova</h1><div class="sec"><div class="about-box">
      <b>Nova Browser 1.1</b><br>A web browser that runs inside a web page. Websites are fetched by your own Nova server and shown here, so they load even when they won't open in a normal frame.<br><br>
      <b>Shortcuts</b><br>Alt+T new tab · Alt+W close tab · Alt+Shift+T reopen closed tab · Alt+1…9 switch tabs<br>
      Alt+L address bar · Alt+← / Alt+→ back / forward · F5 reload · F11 full screen<br>
      Ctrl+F find · Ctrl+D bookmark · Ctrl+H history · Ctrl+Shift+O bookmarks · Ctrl+Shift+B bookmarks bar<br>
      Ctrl + / Ctrl − / Ctrl+0 zoom · Ctrl+P print<br><br>
      Right-click a tab to pin, mute, duplicate or close tabs.<br><br>
      Powered by <a href="https://github.com/MercuryWorkshop/scramjet" target="_blank" rel="noopener">Scramjet${esc(ver)}</a> and wisp by Mercury Workshop (AGPL-3.0). Weather by <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a>. Screenshots by html2canvas.</div></div>`;
    box.appendChild(p);
  }

  function showError(t, e) {
    t.mode = "internal"; t.loading = false; t.title = "Can't load page";
    t.internal.innerHTML = `<div class="errpage"><h1>Nova couldn't start</h1><p>The part of Nova that loads websites didn't start, so web pages can't open yet.</p><pre>${esc(e && e.message || e)}</pre><p>Tip: open Nova from its https:// link (the one your host gave you), not as a file.</p></div>`;
    setMode(t, "internal"); if (active === t) activate(t); update(t);
  }

  /* ---------------- "can't reach this site" page + Star Jump game ---------------- */
  function showNetError(t, msg) {
    t.netErr = msg; t.loading = false; t.title = hostOf(t.url);
    renderNetError(t);
    setMode(t, "internal"); if (active === t) activate(t);
    update(t);
  }
  function renderNetError(t) {
    const box = t.internal; box.textContent = "";
    const host = hostOf(t.url);
    const d = el("div", "neterr");
    d.innerHTML = `<div class="ne-ic">${ICON.offline}</div><h1>This site can't be reached</h1>
      <p><b>${esc(host)}</b> didn't respond, or the address might be wrong.</p>
      <p>Check the spelling, try again in a moment, or play a round of Star Jump while you wait.</p>
      <div class="ne-code">${esc(t.netErr || "")}</div>
      <div class="ne-actions"><button class="btn primary" data-a="retry">Try again</button><button class="btn" data-a="search">Search for ${esc(host)}</button></div>
      <div class="runner"><canvas tabindex="0" aria-label="Star Jump game. Press space to jump."></canvas><div class="r-hint">⭐ Star Jump — press Space / ↑ or tap to jump over the crystals.</div></div>`;
    box.appendChild(d);
    d.querySelector('[data-a="retry"]').addEventListener("click", () => reload(t));
    d.querySelector('[data-a="search"]').addEventListener("click", () => navigate(t, host));
    startRunner(d.querySelector("canvas"), t);
  }

  function startRunner(cv, t) {
    const g = cv.getContext("2d");
    let W = 600, H = 160, dpr = 1, state = "ready", y = 0, vy = 0, obs = [], dist = 0, speed = 320, spawn = 0.8, last = 0, stars = [], blink = 0;
    let best = store.get("runnerBest", 0);
    const GROUND = () => H - 30, R = 13, PX = 64;
    for (let i = 0; i < 14; i++) stars.push({ x: Math.random() * 800, y: 10 + Math.random() * 80, s: Math.random() * 1.5 + 0.5 });
    const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(280, r.width || 600); H = 160; cv.width = W * dpr; cv.height = H * dpr; };
    const jump = () => {
      if (state === "ready" || state === "over") { state = "run"; obs = []; dist = 0; speed = 320; spawn = 0.8; y = 0; vy = 0; }
      if (y === 0) vy = 760;
    };
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); cv.focus(); jump(); });
    cv.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); jump(); } });
    const colors = () => {
      const cs = getComputedStyle(cv.closest(".neterr") || cv);
      return { fg: cs.color || "#333", dim: getComputedStyle(document.documentElement).getPropertyValue("--fg-dim").trim() || "#888", acc: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#1a73e8" };
    };
    const drawStar = (x, cy, r, rot, fill) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = fill; g.fill();
    };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    function frame(now) {
      if (!cv.isConnected) { ro.disconnect(); return; }
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (t !== active || t.mode !== "internal" || document.hidden) return;
      const c = colors(), gy = GROUND();
      if (state === "run") {
        dist += speed * dt; speed = Math.min(760, speed + 9 * dt);
        vy -= 2300 * dt; y = Math.max(0, y + vy * dt); if (y === 0 && vy < 0) vy = 0;
        spawn -= dt;
        if (spawn <= 0) { const h = 18 + Math.random() * 26, w = 12 + Math.random() * 14, twin = Math.random() < 0.25; obs.push({ x: W + 10, w, h }); if (twin) obs.push({ x: W + 10 + w + 2, w: w * 0.8, h: h * 0.7 }); spawn = (0.75 + Math.random() * 0.9) * (380 / speed) + 0.35; }
        for (const o of obs) o.x -= speed * dt;
        obs = obs.filter((o) => o.x + o.w > -20);
        const py = gy - y - R;
        for (const o of obs) {
          // crystal = triangle; check the star's circle against it with a little forgiveness
          const cx = PX, top = gy - o.h;
          if (cx + R * 0.7 > o.x && cx - R * 0.7 < o.x + o.w) {
            const rel = Math.abs(cx - (o.x + o.w / 2)) / (o.w / 2); const hAt = gy - o.h * Math.max(0, 1 - rel * 0.85);
            if (py + R * 0.75 > Math.max(top, hAt)) { state = "over"; const sc = Math.floor(dist / 10); if (sc > best) { best = sc; store.set("runnerBest", best); } }
          }
        }
      }
      blink += dt;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.fillStyle = c.dim; g.globalAlpha = 0.35;
      for (const s of stars) { const sx = ((s.x - dist * 0.08 * s.s) % (W + 40) + W + 40) % (W + 40) - 20; g.fillRect(sx, s.y, s.s * 1.5, s.s * 1.5); }
      g.globalAlpha = 1;
      g.strokeStyle = c.dim; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, gy + 0.5); g.lineTo(W, gy + 0.5); g.stroke();
      g.fillStyle = c.dim; for (let i = 0; i < W; i += 23) { const gx = ((i - dist) % W + W) % W; g.fillRect(gx, gy + 6 + (i % 3) * 4, 3 + (i % 5), 1.5); }
      for (const o of obs) { g.fillStyle = c.fg; g.beginPath(); g.moveTo(o.x, gy); g.lineTo(o.x + o.w / 2, gy - o.h); g.lineTo(o.x + o.w, gy); g.closePath(); g.fill(); }
      const rot = state === "run" ? dist / 40 : 0;
      drawStar(PX, gy - y - R, R, y > 0 ? rot : 0, c.acc);
      g.fillStyle = "#fff"; if (state !== "over") { g.fillRect(PX - 4, gy - y - R - 2, 2, 3); g.fillRect(PX + 2, gy - y - R - 2, 2, 3); } else { g.font = "bold 8px sans-serif"; g.textAlign = "center"; g.fillText("x x", PX, gy - y - R + 2); }
      g.fillStyle = c.fg; g.font = "bold 13px ui-monospace, Consolas, monospace"; g.textAlign = "right";
      g.fillText(`HI ${String(best).padStart(5, "0")}  ${String(Math.floor(dist / 10)).padStart(5, "0")}`, W - 12, 22);
      g.textAlign = "center"; g.font = "600 15px " + getComputedStyle(document.body).fontFamily;
      if (state === "ready") { g.fillText("Press Space or tap to play Star Jump", W / 2, H / 2 - 14); }
      if (state === "over") { g.fillText("Game over!", W / 2, H / 2 - 22); g.font = "13px " + getComputedStyle(document.body).fontFamily; if (Math.sin(blink * 5) > -0.3) g.fillText("Press Space or tap to try again", W / 2, H / 2); }
    }
    requestAnimationFrame(frame);
    if (t === active) setTimeout(() => cv.focus({ preventScroll: true }), 50);
  }

  /* ---------------- menu & toasts ---------------- */
  const menu = $("#menu");
  function showMenu() {
    hideCtx(); hidePreview();
    const b = $("#b-menu").getBoundingClientRect();
    $("#zoom-val").textContent = (active ? active.zoom : 100) + "%";
    menu.hidden = false;
    menu.style.top = b.bottom + 4 + "px";
    menu.style.left = Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, b.right - menu.offsetWidth)) + "px";
    const room = window.innerHeight - (b.bottom + 4) - 8; menu.style.maxHeight = room + "px";
  }
  function hideMenu() { menu.hidden = true; }
  function hidePopups() { hideMenu(); hideCtx(); hidePreview(); }
  function toast(msg) { const t = el("div", "toast"); t.textContent = msg; $("#toasts").appendChild(t); setTimeout(() => t.remove(), 2600); }
  function toggleFullscreen() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast("Full screen isn't allowed here")); } catch { toast("Full screen isn't available"); } }

  function doAction(act, keep) {
    if (!keep) hideMenu();
    const t = active;
    switch (act) {
      case "new-tab": newTab("nova://newtab"); break;
      case "reopen": reopenClosed(); break;
      case "dup-tab": if (t) newTab(t.url, { after: t }); break;
      case "settings": openInternal("nova://settings"); break;
      case "about": openInternal("nova://about"); break;
      case "history": openInternal("nova://history"); break;
      case "bookmarks": openInternal("nova://bookmarks"); break;
      case "toggle-bar": S.showBar = !S.showBar; saveSettings(); renderBookbar(); rerenderInternal("nova://settings"); break;
      case "fullscreen": toggleFullscreen(); break;
      case "close-tab": if (t) closeTab(t); break;
      case "zoom-in": if (t) zoomStep(t, 1); break;
      case "zoom-out": if (t) zoomStep(t, -1); break;
      case "find": openFind(); break;
      case "screenshot": screenshot(t); break;
      case "print": printPage(t); break;
      case "copy-link": copyLink(t); break;
      case "open-real": openReal(t); break;
      case "os": location.href = "/os/"; break;
      case "theme": { const i = THEMES.findIndex(([k]) => k === S.theme), n = THEMES[(i + 1) % THEMES.length]; S.theme = n[0]; saveSettings(); applyTheme(); rerenderInternal(); renderTabs(); renderBar(); toast("Theme: " + n[1]); break; }
    }
  }
  function openInternal(url, anchor) {
    const ex = tabs.find((t) => t.url === url && t.mode === "internal" && !t.netErr);
    let t;
    if (ex) { t = ex; activate(ex); }
    else if (active && active.url === "nova://newtab" && active.mode === "internal") { t = active; navigate(active, url); }
    else t = newTab(url, { after: active });
    if (anchor) setTimeout(() => { const a = t.internal.querySelector(anchor); if (a) a.scrollIntoView({ block: "start", behavior: "smooth" }); }, 60);
  }

  /* ---------------- keyboard ---------------- */
  function onKey(e) {
    const k = e.key, ctrl = e.ctrlKey || e.metaKey, lower = k.length === 1 ? k.toLowerCase() : k;
    let handled = true;
    if (e.altKey && e.shiftKey && lower === "t") reopenClosed();
    else if (e.altKey && !ctrl && lower === "t") newTab("nova://newtab");
    else if (e.altKey && !ctrl && lower === "w") { if (active) closeTab(active); }
    else if ((e.altKey && (lower === "l" || lower === "d")) || (ctrl && lower === "l")) { addr.focus(); addr.select(); }
    else if (e.altKey && k === "ArrowLeft") { if (active) goBack(active); }
    else if (e.altKey && k === "ArrowRight") { if (active) goForward(active); }
    else if (e.altKey && !ctrl && lower === "h") openInternal("nova://history");
    else if (k === "F5" || (ctrl && lower === "r")) { if (active) hardReload(active); }
    else if (k === "F11") toggleFullscreen();
    else if (e.altKey && /^[1-9]$/.test(k)) { const t = k === "9" ? tabs[tabs.length - 1] : tabs[+k - 1]; if (t) activate(t); }
    else if (ctrl && k === ",") openInternal("nova://settings");
    else if (ctrl && !e.shiftKey && lower === "f") openFind();
    else if (k === "F3" && findTab) gotoMark(markIdx + (e.shiftKey ? -1 : 1));
    else if (ctrl && !e.shiftKey && lower === "d") toggleBookmark(active);
    else if (ctrl && !e.shiftKey && lower === "h") openInternal("nova://history");
    else if (ctrl && e.shiftKey && lower === "o") openInternal("nova://bookmarks");
    else if (ctrl && e.shiftKey && lower === "b") doAction("toggle-bar");
    else if (ctrl && !e.shiftKey && lower === "p") printPage(active);
    else if (ctrl && (k === "=" || k === "+")) { if (active) zoomStep(active, 1); }
    else if (ctrl && (k === "-" || k === "_")) { if (active) zoomStep(active, -1); }
    else if (ctrl && k === "0") { if (active) setZoom(active, 100); }
    else if (k === "Escape" && (!menu.hidden || !ctx.hidden)) hidePopups();
    else if (k === "Escape" && findTab) closeFind();
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("wheel", (e) => { if ((e.ctrlKey || e.metaKey) && active && active.mode === "internal") { e.preventDefault(); zoomStep(active, e.deltaY < 0 ? 1 : -1); } }, { passive: false });

  /* ---------------- wiring ---------------- */
  $("#newtab").addEventListener("click", () => newTab("nova://newtab"));
  $("#tabstrip").addEventListener("dblclick", (e) => { if (e.target === e.currentTarget || e.target.classList.contains("strip-fill")) newTab("nova://newtab"); });
  $("#b-back").addEventListener("click", () => active && goBack(active));
  $("#b-fwd").addEventListener("click", () => active && goForward(active));
  $("#b-reload").addEventListener("click", () => active && reload(active));
  $("#b-home").addEventListener("click", () => active && navigate(active, homeUrl()));
  $("#b-menu").addEventListener("click", (e) => { e.stopPropagation(); if (menu.hidden) showMenu(); else hideMenu(); });
  star.addEventListener("click", () => toggleBookmark(active));
  zoomBtn.addEventListener("click", () => active && setZoom(active, 100));
  $("#b-go").addEventListener("click", () => { const v = addr.value; if (v.trim() && active) navigate(active, v); });
  menu.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) doAction(b.dataset.act, !!b.dataset.keep); });
  document.querySelectorAll(".winbtn[data-act]").forEach((b) => b.addEventListener("click", () => doAction(b.dataset.act)));
  document.addEventListener("pointerdown", (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !e.target.closest("#b-menu")) hideMenu();
    if (!ctx.hidden && !ctx.contains(e.target)) hideCtx();
  });
  document.addEventListener("contextmenu", (e) => { if (!e.target.closest(".tab, .bm, .item")) hideCtx(); });
  window.addEventListener("blur", () => setTimeout(() => { if (document.activeElement && document.activeElement.tagName === "IFRAME") hidePopups(); }, 0));
  let justFocused = false;
  addr.addEventListener("focus", () => { omni.classList.add("focus"); if (active && active.mode === "web") addr.value = active.url; addr.select(); justFocused = true; });
  addr.addEventListener("mouseup", (e) => { if (justFocused) { e.preventDefault(); justFocused = false; } });
  addr.addEventListener("input", () => { justFocused = false; });
  addr.addEventListener("blur", () => { omni.classList.remove("focus"); renderBar(); });
  addr.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); const v = addr.value; if (!v.trim()) return; addr.blur(); if (active) { if (e.altKey) newTab(v, { after: active }); else navigate(active, v); } }
    else if (e.key === "Escape") { addr.blur(); }
  });
  window.addEventListener("resize", () => { renderTabs(); renderBookbar(); if (findTab) findbar.style.top = views.getBoundingClientRect().top + 6 + "px"; });

  // keep titles, icons, sound icons and clocks fresh
  setInterval(() => {
    for (const t of tabs) {
      if (t.mode !== "web" || !t.frame) { if (t.playing) { t.playing = false; renderTabs(); } continue; }
      const before = t.title + "|" + t.fav + "|" + t.playing;
      readMeta(t);
      t.playing = checkPlaying(t);
      if (t.muted) applyMute(t);
      if (before !== t.title + "|" + t.fav + "|" + t.playing) update(t);
    }
    const now = new Date();
    document.querySelectorAll("[data-clock]").forEach((c) => { const s = timeStr(now); if (c.textContent !== s) c.textContent = s; });
    document.querySelectorAll("[data-date]").forEach((c) => { const s = dateStr(now); if (c.textContent !== s) c.textContent = s; });
  }, 1000);

  /* ---------------- session ---------------- */
  let leaving = false, saveT = 0;
  const sessionData = () => ({ tabs: tabs.map((t) => ({ url: t.url, pinned: t.pinned })), active: tabs.indexOf(active) });
  function saveSession() { if (EMBED) return; clearTimeout(saveT); saveT = setTimeout(() => store.set("session", sessionData()), 300); }
  window.addEventListener("beforeunload", (e) => {
    if (EMBED) return;
    store.set("session", sessionData());
    if (!leaving && S.confirmClose && tabs.some((t) => t.mode === "web" || t.netErr)) { e.preventDefault(); e.returnValue = ""; }
  });

  // start
  if (EMBED) $("#m-os").hidden = true;
  renderBookbar();
  const sess = store.get("session", null);
  const hashUrl = decodeURIComponent((location.hash || "").slice(1));
  const pinnedSaved = sess && sess.tabs ? sess.tabs.filter((x) => x && x.pinned) : [];
  if (EMBED) newTab(homeUrl());
  else if (S.startup === "restore" && sess && sess.tabs && sess.tabs.length) {
    sess.tabs.forEach((x) => { const u = typeof x === "string" ? x : x.url; newTab(u, { background: true, pinned: !!(x && x.pinned) }); });
    activate(tabs[Math.max(0, Math.min(tabs.length - 1, sess.active | 0))]);
  } else {
    // pinned tabs always come back, like in Chrome
    pinnedSaved.forEach((x) => newTab(x.url, { background: true, pinned: true }));
    newTab(homeUrl());
  }
  if (hashUrl) navigate(active, hashUrl);
  ready.catch((e) => tabs.forEach((t) => { if (t.mode === "web") showError(t, e); }));

  // small hook for automated tests
  window.__nova = { tabs, newTab, navigate, closeTab, goBack, goForward, get active() { return active; }, S, ready, get bookmarks() { return bookmarks; }, get history() { return history; }, doAction, setPinned, toggleMute, screenshot, capture, openFind, runFind, setZoom };
})();
