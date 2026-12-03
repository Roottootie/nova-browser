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
  const THEMES = [["light", "Chrome Light"], ["dark", "Chrome Dark"], ["retro", "Retro 98"]];
  const DEFAULT_TILES = [
    { name: "Google", url: "https://www.google.com" },
    { name: "YouTube", url: "https://www.youtube.com" },
    { name: "Discord", url: "https://discord.com/app" },
    { name: "Hooda Math", url: "https://www.hoodamath.com" },
    { name: "Wikipedia", url: "https://en.wikipedia.org" },
    { name: "Reddit", url: "https://www.reddit.com" },
    { name: "Coolmath Games", url: "https://www.coolmathgames.com" },
  ];
  const DEFAULTS = { theme: "light", accent: ACCENTS[0], engine: "google", startup: "newtab", home: "newtab", homeUrl: "", showTiles: true, confirmClose: true, wisp: "", tiles: DEFAULT_TILES };
  const store = {
    get(k, d) { try { const v = localStorage.getItem("nova:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("nova:" + k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
  };
  const S = Object.assign({}, DEFAULTS, store.get("settings", {}));
  const saveSettings = () => store.set("settings", S);

  function applyTheme() {
    document.documentElement.dataset.theme = S.theme;
    document.documentElement.style.setProperty("--accent", S.theme === "retro" ? "#000080" : S.accent);
    document.documentElement.style.setProperty("--accent-fg", S.accent === ACCENTS[0] ? "#8ab4f8" : S.accent);
  }
  applyTheme();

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

  async function onDownload(ev) {
    const d = ev.download;
    try {
      const blob = await new Response(d.body).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([blob], { type: d.type || "application/octet-stream" }));
      let name = d.filename || "";
      if (!name || /[\/:]/.test(name)) { try { name = decodeURIComponent(new URL(d.url).pathname.split("/").pop()); } catch { name = ""; } }
      a.download = name || "download";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      toast("Downloaded " + a.download);
    } catch (e) { toast("Download failed"); }
  }

  async function saveUrl(real, name) {
    try {
      const res = await fetch(scramjet.encodeUrl(real));
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      if (!name) { try { name = decodeURIComponent(new URL(real).pathname.split("/").pop()); } catch { name = ""; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name || "download";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      toast("Downloaded " + a.download);
    } catch (err) { toast("Download failed"); }
  }

  /* ---------------- URL helpers ---------------- */
  const isInternal = (u) => /^nova:\/\//i.test(u);
  function toUrl(input) {
    input = input.trim();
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
  const colorFor = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `hsl(${h % 360} 62% 46%)`; };
  const homeUrl = () => (S.home === "url" && S.homeUrl ? toUrl(S.homeUrl) : "nova://newtab");

  /* ---------------- tabs ---------------- */
  const tabs = [];
  const badIcons = new Set();
  let active = null, nextId = 1;
  const views = $("#views");

  function Tab(url) {
    const t = { id: nextId++, url: "nova://newtab", title: "New Tab", fav: null, loading: false, hist: [], idx: -1, frame: null, internal: el("div", "view internal"), expect: -1, mode: "internal" };
    views.appendChild(t.internal);
    return t;
  }

  function newTab(url, { background = false, after = null } = {}) {
    const t = Tab();
    const at = after ? tabs.indexOf(after) + 1 : tabs.length;
    tabs.splice(at, 0, t);
    navigate(t, url || "nova://newtab");
    if (!background || !active) activate(t);
    else renderTabs();
    saveSession();
    return t;
  }

  function closeTab(t) {
    const i = tabs.indexOf(t); if (i < 0) return;
    tabs.splice(i, 1);
    t.internal.remove(); if (t.frame) t.frame.frame.remove();
    if (!tabs.length) { newTab(homeUrl()); return; }
    if (active === t) activate(tabs[Math.min(i, tabs.length - 1)]);
    else renderTabs();
    saveSession();
  }

  function activate(t) {
    active = t;
    for (const x of tabs) {
      const showFrame = x === t && x.mode === "web";
      x.internal.classList.toggle("show", x === t && x.mode === "internal");
      if (x.frame) x.frame.frame.classList.toggle("show", showFrame);
    }
    renderTabs(); renderBar();
  }

  function ensureFrame(t) {
    if (t.frame) return t.frame;
    const f = scramjet.createFrame();
    f.frame.className = "view";
    f.frame.setAttribute("allow", "fullscreen; autoplay; clipboard-write; encrypted-media; picture-in-picture");
    f.frame.setAttribute("allowfullscreen", "");
    views.appendChild(f.frame);
    f.addEventListener("urlchange", (e) => onUrlChange(t, e.url));
    f.addEventListener("navigate", () => { t.loading = true; t.fav = null; update(t); });
    f.addEventListener("contextInit", (e) => hookWindow(t, e.window));
    f.frame.addEventListener("load", () => {
      t.loading = false;
      // if the loader wasn't warmed up yet, quietly try again (up to twice)
      try {
        const d = f.frame.contentDocument;
        if (d && d.title === "Scramjet" && /load_wasm|wasm not loaded/.test(d.body ? d.body.innerHTML : "")) {
          if ((t.retries = (t.retries || 0) + 1) <= 2) { t.loading = true; update(t); setTimeout(() => f.reload(), 700 * t.retries); return; }
        } else t.retries = 0;
      } catch { /* not readable */ }
      readMeta(t); update(t);
    });
    t.frame = f;
    return f;
  }

  /* history helpers: our own list so internal pages (nova://) mix with real ones */
  function pushHist(t, url) {
    if (t.hist[t.idx] === url) return;
    t.hist = t.hist.slice(0, t.idx + 1); t.hist.push(url); t.idx = t.hist.length - 1;
  }

  async function navigate(t, input, { replace = false } = {}) {
    const url = toUrl(input); if (!url) return;
    if (isInternal(url)) {
      showInternal(t, url);
      if (replace && t.idx >= 0) t.hist[t.idx] = url; else pushHist(t, url);
      update(t); saveSession(); return;
    }
    t.url = url; t.title = hostOf(url); t.fav = null; t.loading = true; t.mode = "web";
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
    t.url = url;
    if (t.mode !== "web") setMode(t, "web");
    readMeta(t); update(t); saveSession();
  }
  const sameish = (a, b) => { try { const x = new URL(a), y = new URL(b); return x.hostname.replace(/^www\./, "") === y.hostname.replace(/^www\./, "") || x.pathname === "/"; } catch { return false; } };

  function goBack(t) {
    if (t.idx <= 0) return;
    const target = t.hist[t.idx - 1];
    if (isInternal(target)) { t.idx--; showInternal(t, target); update(t); return; }
    if (t.mode === "internal" && t.frame && t.frame.url && t.frame.url.href === target) { t.idx--; t.url = target; setMode(t, "web"); readMeta(t); update(t); return; }
    if (t.frame) { t.expect = t.idx - 1; t.loading = true; update(t); t.frame.back(); setMode(t, "web"); }
  }
  function goForward(t) {
    if (t.idx >= t.hist.length - 1) return;
    const target = t.hist[t.idx + 1];
    if (isInternal(target)) { t.idx++; showInternal(t, target); update(t); return; }
    if (t.mode === "internal" && t.frame && t.frame.url && t.frame.url.href === target) { t.idx++; t.url = target; setMode(t, "web"); readMeta(t); update(t); return; }
    if (t.frame) { t.expect = t.idx + 1; t.loading = true; update(t); t.frame.forward(); setMode(t, "web"); }
  }
  function reload(t) {
    if (t.mode === "internal") { showInternal(t, t.url); return; }
    if (t.loading && t.frame) { try { t.frame.frame.contentWindow.stop(); } catch { /* cross-origin */ } t.loading = false; update(t); return; }
    if (t.frame) { t.loading = true; update(t); t.frame.reload(); }
  }

  /* reading page title + icon from the proxied page (same origin, so allowed) */
  function readMeta(t) {
    if (!t.frame || t.mode !== "web") return;
    try {
      const doc = t.frame.frame.contentDocument; if (!doc) return;
      const title = (doc.title || "").trim();
      t.title = title === "Scramjet" ? "Couldn't load page" : title || hostOf(t.url);
      const link = doc.querySelector('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]');
      let href = link && link.getAttribute("href");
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
      win.addEventListener("pointerdown", () => hideMenu(), true);
      const realOpen = win.open;
      win.open = function (u, name, feats) {
        if (u == null || u === "" || u === "about:blank") return realOpen.apply(this, arguments);
        let real; try { real = new URL(String(u), t.url).href; } catch { return null; }
        if (real.startsWith(location.origin)) { try { real = scramjet.decodeUrl(real); } catch { /* keep */ } }
        if (!/^https?:/.test(real)) return realOpen.apply(this, arguments);
        newTab(real, { after: t });
        return null;
      };
    } catch (err) { console.warn("hook failed", err); }
  }
  function realHref(a, t) {
    let h = a.getAttribute("href"); if (!h || /^(javascript:|#)/i.test(h)) return null;
    try { h = new URL(h, t.url).href; } catch { return null; }
    if (h.startsWith(location.origin)) { try { h = scramjet.decodeUrl(h); } catch { /* keep */ } }
    return /^https?:/.test(h) ? h : null;
  }

  /* ---------------- rendering ---------------- */
  const tabsEl = $("#tabs");
  function renderTabs() {
    tabsEl.textContent = "";
    const ai = tabs.indexOf(active);
    const w = tabsEl.parentElement.clientWidth - 60;
    const narrow = tabs.length * 90 > w;
    tabs.forEach((t, i) => {
      const e = el("div", "tab" + (t === active ? " active" : "") + (i === ai - 1 ? " before-active" : "") + (narrow ? " narrow" : ""));
      e.title = t.title + (t.mode === "web" ? "\n" + prettyUrl(t.url) : "");
      const fav = el("span", "fav");
      if (t.loading) fav.appendChild(el("span", "spin"));
      else if (t.mode === "internal") fav.innerHTML = t.url === "nova://settings" ? `<span style="color:var(--fg-dim)">${ICON.gear}</span>` : ICON.nova;
      else if (t.fav) { const img = el("img"); img.alt = ""; img.src = t.fav; img.onerror = () => { badIcons.add(img.getAttribute("src")); t.fav = null; fav.innerHTML = `<span style="color:var(--fg-dim);width:16px">${ICON.globe}</span>`; }; fav.appendChild(img); }
      else fav.innerHTML = `<span style="color:var(--fg-dim);width:16px">${ICON.globe}</span>`;
      const title = el("span", "title"); title.textContent = t.title;
      const x = el("button", "x", ICON.close); x.title = "Close tab (Alt+W)";
      x.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      x.addEventListener("click", (ev) => { ev.stopPropagation(); closeTab(t); });
      e.append(fav, title, x);
      e.addEventListener("pointerdown", (ev) => { if (ev.button === 0) { activate(t); startDrag(ev, t); } });
      e.addEventListener("auxclick", (ev) => { if (ev.button === 1) { ev.preventDefault(); closeTab(t); } });
      e.addEventListener("mousedown", (ev) => { if (ev.button === 1) ev.preventDefault(); });
      tabsEl.appendChild(e);
    });
  }

  /* drag tabs to reorder */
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
      if (nb !== i && nb >= 0 && nb < tabs.length) { tabs.splice(i, 1); tabs.splice(nb, 0, t); renderTabs(); tabsEl.children[nb].classList.add("dragging"); }
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("blur", up); if (shield) shield.remove(); if (moved) { renderTabs(); saveSession(); } };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("blur", up);
  }

  const addr = $("#addr"), omni = $("#omni"), omniIco = $("#omni-ico");
  function renderBar() {
    const t = active; if (!t) return;
    $("#b-back").disabled = t.idx <= 0;
    $("#b-fwd").disabled = t.idx >= t.hist.length - 1;
    document.body.classList.toggle("loading", !!t.loading);
    if (document.activeElement !== addr) addr.value = t.mode === "internal" && t.url === "nova://newtab" ? "" : prettyUrl(t.url);
    omniIco.innerHTML = t.mode === "internal" ? ICON.nova : /^https:/.test(t.url) ? ICON.lock : ICON.info;
    omniIco.title = t.mode === "internal" ? "Nova page" : "Loaded through your Nova server";
    document.title = t.title + " – Nova";
    $("#titletext").textContent = t.title + " – Nova Navigator";
    $("#status-text").textContent = t.loading ? "Opening " + prettyUrl(t.url) + "…" : "Done";
  }
  function update(t) { renderTabs(); if (t === active) renderBar(); }

  /* ---------------- internal pages ---------------- */
  function showInternal(t, url) {
    t.url = url; t.loading = false;
    const box = t.internal; box.textContent = ""; box.scrollTop = 0;
    if (url === "nova://settings") { t.title = "Settings"; renderSettings(box); }
    else if (url === "nova://about") { t.title = "About Nova"; renderAbout(box); }
    else { t.url = "nova://newtab"; t.title = "New Tab"; renderNewTab(box, t); }
    setMode(t, "internal");
    if (active === t) activate(t);
  }
  function rerenderInternal(name) { tabs.forEach((t) => { if (t.mode === "internal" && (!name || t.url === name)) showInternal(t, t.url); }); }

  function greeting() { const h = new Date().getHours(); return h < 5 ? "Up late? 🌙" : h < 12 ? "Good morning ☀️" : h < 18 ? "Good afternoon 👋" : "Good evening 🌆"; }

  function renderNewTab(box, t) {
    const tiles = S.showTiles ? S.tiles : [];
    // modern
    const ntp = el("div", "ntp");
    ntp.innerHTML = `<div class="ntp-logo"><img src="/favicon.svg" alt=""><h1>Nova</h1></div><div class="ntp-greet">${greeting()}</div>
      <form class="ntp-search">${ICON.search}<input name="q" placeholder="Search ${esc((ENGINES[S.engine] || ENGINES.google).name)} or type a URL" autocomplete="off"></form>
      <div class="tiles"></div><form class="ntp-add" hidden><input name="n" placeholder="Name" required><input name="u" placeholder="Web address" required><button class="btn primary">Add</button><button type="button" class="btn cancel">Cancel</button></form>
      <div class="ntp-foot">Nova Browser · <a href="#" data-go="nova://settings" style="color:inherit">Settings</a></div>`;
    const grid = ntp.querySelector(".tiles");
    tiles.forEach((tile, i) => {
      const b = el("button", "tile"); b.title = tile.url;
      b.innerHTML = `<span class="ic" style="background:${colorFor(tile.name)}">${esc(tile.name.trim()[0] || "?").toUpperCase()}</span><span class="nm">${esc(tile.name)}</span><span class="rm" title="Remove">${ICON.close}</span>`;
      b.addEventListener("click", (e) => { if (e.target.closest(".rm")) { S.tiles = S.tiles.filter((_, j) => j !== i); saveSettings(); rerenderInternal("nova://newtab"); return; } navigate(t, tile.url); });
      b.addEventListener("auxclick", (e) => { if (e.button === 1) newTab(tile.url, { background: true, after: t }); });
      grid.appendChild(b);
    });
    // retro
    const r = el("div", "ntp-retro");
    r.innerHTML = `<div class="r-win"><div class="r-title">Welcome to Nova Navigator!</div><div class="r-body">
        <div class="r-banner"><h1>Nova Navigator</h1><p>Your on-ramp to the Information Superhighway</p></div>
        <div class="marq"><span>★ Welcome, surfer! ★ ${esc(greeting())} ★ Type a web address or search below ★ Best viewed at 1024×768 ★</span></div>
        <form class="r-search"><b>Search:</b><input name="q" placeholder="Search ${esc((ENGINES[S.engine] || ENGINES.google).name)} or type an address" autocomplete="off"><button class="r-btn">Go!</button></form>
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
    // add tile buttons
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
    if (t === active && document.activeElement !== addr) setTimeout(() => { const i = box.querySelector(S.theme === "retro" ? ".r-search input" : ".ntp-search input"); if (i && t === active && t.mode === "internal") i.focus({ preventScroll: true }); }, 30);
  }

  function renderSettings(box) {
    const opt = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(n)}</option>`).join("");
    const p = el("div", "page");
    p.innerHTML = `<h1><img src="/favicon.svg" alt="">Settings</h1>
      <div class="sec"><h2>Appearance</h2>
        <div class="themes">${THEMES.map(([k, n]) => `<button class="theme-card ${S.theme === k ? "on" : ""}" data-theme="${k}"><div class="pv pv-${k}"></div><span class="nm">${n}</span></button>`).join("")}</div>
        <div class="row"><div class="lbl">Accent color<small>Used by the Chrome themes</small></div><div class="accents">${ACCENTS.map((c) => `<button style="background:${c}" data-accent="${c}" class="${S.accent === c ? "on" : ""}" title="${c}"></button>`).join("")}</div></div>
        <div class="row"><div class="lbl">Show shortcuts on the new tab page</div><label class="switch"><input type="checkbox" id="s-tiles" ${S.showTiles ? "checked" : ""}><span></span></label></div>
      </div>
      <div class="sec"><h2>Search & home</h2>
        <div class="row"><div class="lbl">Search engine<small>Used when you type words in the address bar</small></div><select id="s-engine">${opt(Object.fromEntries(Object.entries(ENGINES).map(([k, v]) => [k, v.name])), S.engine)}</select></div>
        <div class="row"><div class="lbl">Home button opens</div><select id="s-home">${opt({ newtab: "New tab page", url: "A web address" }, S.home)}</select></div>
        <div class="row" id="home-url-row" ${S.home === "url" ? "" : "hidden"}><div class="lbl">Home address</div><input class="txt" id="s-homeurl" placeholder="e.g. www.hoodamath.com" value="${esc(S.homeUrl)}"></div>
        <div class="row"><div class="lbl">On startup</div><select id="s-startup">${opt({ newtab: "Open the new tab page", restore: "Continue where you left off" }, S.startup)}</select></div>
        <div class="row"><div class="lbl">Shortcuts</div><button class="btn" id="s-resettiles">Reset to default</button></div>
      </div>
      <div class="sec"><h2>Tabs</h2>
        <div class="row"><div class="lbl">Ask before closing the browser<small>Stops you losing all your tabs by accident</small></div><label class="switch"><input type="checkbox" id="s-confirm" ${S.confirmClose ? "checked" : ""}><span></span></label></div>
      </div>
      <div class="sec"><h2>Privacy</h2>
        <div class="row"><div class="lbl">Clear cookies<small>Signs you out of the sites you logged in to through Nova</small></div><button class="btn danger" id="s-cookies">Clear cookies</button></div>
        <div class="row"><div class="lbl">Reset everything<small>Clears cookies, site data and all Nova settings</small></div><button class="btn danger" id="s-reset">Reset Nova</button></div>
      </div>
      <div class="sec"><h2>Advanced</h2>
        <p class="desc">Nova loads websites through a small server called "wisp". Normally it uses the server this page came from — leave this empty unless you run your own.</p>
        <div class="row"><div class="lbl">Wisp server address<small>Default: ${esc(defaultWisp())}</small></div><input class="txt" id="s-wisp" placeholder="wss://your-server/wisp/" value="${esc(S.wisp)}"></div>
        <div class="row"><div class="lbl">Engine status</div><span id="s-status">${engineErr ? "⚠️ " + esc(engineErr.message) : scramjet && connection ? "✅ Ready" : "⏳ Starting…"}</span></div>
      </div>`;
    box.appendChild(p);
    const q = (s) => p.querySelector(s);
    p.querySelectorAll("[data-theme]").forEach((b) => b.addEventListener("click", () => { S.theme = b.dataset.theme; saveSettings(); applyTheme(); rerenderInternal(); renderTabs(); }));
    p.querySelectorAll("[data-accent]").forEach((b) => b.addEventListener("click", () => { S.accent = b.dataset.accent; saveSettings(); applyTheme(); rerenderInternal("nova://settings"); }));
    q("#s-tiles").addEventListener("change", (e) => { S.showTiles = e.target.checked; saveSettings(); rerenderInternal("nova://newtab"); });
    q("#s-engine").addEventListener("change", (e) => { S.engine = e.target.value; saveSettings(); rerenderInternal("nova://newtab"); toast("Search engine: " + ENGINES[S.engine].name); });
    q("#s-home").addEventListener("change", (e) => { S.home = e.target.value; saveSettings(); q("#home-url-row").hidden = S.home !== "url"; });
    q("#s-homeurl").addEventListener("change", (e) => { S.homeUrl = e.target.value.trim(); saveSettings(); toast("Home page saved"); });
    q("#s-startup").addEventListener("change", (e) => { S.startup = e.target.value; saveSettings(); });
    q("#s-confirm").addEventListener("change", (e) => { S.confirmClose = e.target.checked; saveSettings(); });
    q("#s-resettiles").addEventListener("click", () => { S.tiles = DEFAULT_TILES; saveSettings(); rerenderInternal("nova://newtab"); toast("Shortcuts reset"); });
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

  function renderAbout(box) {
    const p = el("div", "page");
    let ver = ""; try { ver = $scramjetVersion ? " " + ($scramjetVersion.version || "") : ""; } catch { /* no version */ }
    p.innerHTML = `<h1><img src="/favicon.svg" alt="">About Nova</h1><div class="sec"><div class="about-box">
      <b>Nova Browser 1.0</b><br>A web browser that runs inside a web page. Websites are fetched by your own Nova server and shown here, so they load even when they won't open in a normal frame.<br><br>
      <b>Shortcuts:</b> Alt+T new tab · Alt+W close tab · Alt+L address bar · Alt+← / Alt+→ back / forward · F5 reload · Alt+1…9 switch tabs<br><br>
      Powered by <a href="https://github.com/MercuryWorkshop/scramjet" target="_blank" rel="noopener">Scramjet${esc(ver)}</a> and wisp by Mercury Workshop (AGPL-3.0).</div></div>`;
    box.appendChild(p);
  }

  function showError(t, e) {
    t.mode = "internal"; t.loading = false; t.title = "Can't load page";
    t.internal.innerHTML = `<div class="errpage"><h1>Nova couldn't start</h1><p>The part of Nova that loads websites didn't start, so web pages can't open yet.</p><pre>${esc(e && e.message || e)}</pre><p>Tip: open Nova from its https:// link (the one your host gave you), not as a file.</p></div>`;
    setMode(t, "internal"); if (active === t) activate(t); update(t);
  }

  /* ---------------- menu & toasts ---------------- */
  const menu = $("#menu");
  function showMenu() {
    const b = $("#b-menu").getBoundingClientRect();
    menu.hidden = false;
    menu.style.top = b.bottom + 4 + "px";
    menu.style.left = Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, b.right - menu.offsetWidth)) + "px";
  }
  function hideMenu() { menu.hidden = true; }
  function toast(msg) { const t = el("div", "toast"); t.textContent = msg; $("#toasts").appendChild(t); setTimeout(() => t.remove(), 2600); }
  function toggleFullscreen() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast("Full screen isn't allowed here")); } catch { toast("Full screen isn't available"); } }

  function doAction(act) {
    hideMenu();
    if (act === "new-tab") newTab("nova://newtab");
    else if (act === "dup-tab" && active) newTab(active.url, { after: active });
    else if (act === "settings") openInternal("nova://settings");
    else if (act === "about") openInternal("nova://about");
    else if (act === "fullscreen") toggleFullscreen();
    else if (act === "close-tab" && active) closeTab(active);
    else if (act === "theme") { const i = THEMES.findIndex(([k]) => k === S.theme); S.theme = THEMES[(i + 1) % THEMES.length][0]; saveSettings(); applyTheme(); rerenderInternal(); renderTabs(); toast("Theme: " + THEMES[(i + 1) % THEMES.length][1]); }
  }
  function openInternal(url) { const ex = tabs.find((t) => t.url === url && t.mode === "internal"); if (ex) activate(ex); else if (active && active.url === "nova://newtab" && active.mode === "internal") navigate(active, url); else newTab(url, { after: active }); }

  /* ---------------- keyboard ---------------- */
  function onKey(e) {
    const k = e.key;
    let handled = true;
    if (e.altKey && !e.ctrlKey && (k === "t" || k === "T")) newTab("nova://newtab");
    else if (e.altKey && !e.ctrlKey && (k === "w" || k === "W")) { if (active) closeTab(active); }
    else if ((e.altKey && (k === "l" || k === "L" || k === "d" || k === "D")) || ((e.ctrlKey || e.metaKey) && (k === "l" || k === "L"))) { addr.focus(); addr.select(); }
    else if (e.altKey && k === "ArrowLeft") { if (active) goBack(active); }
    else if (e.altKey && k === "ArrowRight") { if (active) goForward(active); }
    else if (k === "F5" || ((e.ctrlKey || e.metaKey) && (k === "r" || k === "R"))) { if (active) { if (active.mode === "web" && active.frame) { active.loading = true; update(active); active.frame.reload(); } else reload(active); } }
    else if (k === "F11") toggleFullscreen();
    else if (e.altKey && /^[1-9]$/.test(k)) { const t = k === "9" ? tabs[tabs.length - 1] : tabs[+k - 1]; if (t) activate(t); }
    else if ((e.ctrlKey || e.metaKey) && k === ",") openInternal("nova://settings");
    else handled = false;
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }
  window.addEventListener("keydown", onKey, true);

  /* ---------------- wiring ---------------- */
  $("#newtab").addEventListener("click", () => newTab("nova://newtab"));
  $("#tabstrip").addEventListener("dblclick", (e) => { if (e.target === e.currentTarget || e.target.classList.contains("strip-fill")) newTab("nova://newtab"); });
  $("#b-back").addEventListener("click", () => active && goBack(active));
  $("#b-fwd").addEventListener("click", () => active && goForward(active));
  $("#b-reload").addEventListener("click", () => active && reload(active));
  $("#b-home").addEventListener("click", () => active && navigate(active, homeUrl()));
  $("#b-menu").addEventListener("click", (e) => { e.stopPropagation(); if (menu.hidden) showMenu(); else hideMenu(); });
  menu.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) doAction(b.dataset.act); });
  document.querySelectorAll(".winbtn[data-act]").forEach((b) => b.addEventListener("click", () => doAction(b.dataset.act)));
  document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest("#b-menu")) hideMenu(); });
  window.addEventListener("blur", () => setTimeout(() => { if (document.activeElement && document.activeElement.tagName === "IFRAME") hideMenu(); }, 0));
  let justFocused = false;
  addr.addEventListener("focus", () => { omni.classList.add("focus"); if (active && active.mode === "web") addr.value = active.url; addr.select(); justFocused = true; });
  addr.addEventListener("mouseup", (e) => { if (justFocused) { e.preventDefault(); justFocused = false; } });
  addr.addEventListener("input", () => { justFocused = false; });
  addr.addEventListener("blur", () => { omni.classList.remove("focus"); renderBar(); });
  addr.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); const v = addr.value; if (!v.trim()) return; addr.blur(); if (active) { if (e.altKey) newTab(v, { after: active }); else navigate(active, v); } }
    else if (e.key === "Escape") { addr.blur(); }
  });
  window.addEventListener("resize", () => renderTabs());

  // keep titles/icons fresh (pages often change their title after loading)
  setInterval(() => {
    for (const t of tabs) {
      if (t.mode !== "web" || !t.frame) continue;
      const before = t.title + "|" + t.fav;
      readMeta(t);
      if (before !== t.title + "|" + t.fav) update(t);
    }
  }, 1000);

  /* ---------------- session ---------------- */
  let leaving = false, saveT = 0;
  function saveSession() {
    clearTimeout(saveT);
    saveT = setTimeout(() => store.set("session", { tabs: tabs.map((t) => t.url), active: tabs.indexOf(active) }), 300);
  }
  window.addEventListener("beforeunload", (e) => {
    store.set("session", { tabs: tabs.map((t) => t.url), active: tabs.indexOf(active) });
    if (!leaving && S.confirmClose && tabs.some((t) => t.mode === "web")) { e.preventDefault(); e.returnValue = ""; }
  });

  // start
  const sess = store.get("session", null);
  const hashUrl = decodeURIComponent((location.hash || "").slice(1));
  if (S.startup === "restore" && sess && sess.tabs && sess.tabs.length) {
    sess.tabs.forEach((u) => newTab(u, { background: true }));
    activate(tabs[Math.max(0, Math.min(tabs.length - 1, sess.active | 0))]);
  } else newTab(homeUrl());
  if (hashUrl) navigate(active, hashUrl);
  ready.catch((e) => tabs.forEach((t) => { if (t.mode === "web") showError(t, e); }));

  // small hook for automated tests
  window.__nova = { tabs, newTab, navigate, closeTab, goBack, goForward, get active() { return active; }, S, ready };
})();
