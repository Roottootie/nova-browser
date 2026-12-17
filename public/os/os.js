/* ================= Nova OS ================= */
"use strict";
(() => {
  /* ---------------- helpers ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* ---------------- user accounts: every user has their own settings, app data and file system ---------------- */
  const UID = (() => { try { return localStorage.getItem("novaos-active") || "default"; } catch { return "default"; } })();
  const PFX = UID === "default" ? "novaos:" : "novaos:u:" + UID + ":";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(PFX + k); } catch { /* ignore */ } },
    keys() { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PFX) && (UID !== "default" || !k.startsWith("novaos:u:"))) out.push(k.slice(PFX.length)); } } catch { /* ignore */ } return out; },
  };
  const ACCOUNTS = {
    uid: UID, prefix: PFX,
    ids() { try { return JSON.parse(localStorage.getItem("novaos-users") || "[]"); } catch { return []; } },
    setIds(a) { try { localStorage.setItem("novaos-users", JSON.stringify(a)); } catch { /* ignore */ } },
    info(id) { let s = {}; try { s = JSON.parse(localStorage.getItem((id === "default" ? "novaos:" : "novaos:u:" + id + ":") + "settings") || "{}") || {}; } catch { /* ignore */ } return { id, name: s.user || "User", avatar: s.avatar || "🦊", pass: !!s.pass }; },
    all() { return ["default", ...this.ids()].map((id) => this.info(id)); },
    switchTo(id) { try { localStorage.setItem("novaos-active", id); sessionStorage.setItem("novaos-fastboot", "1"); } catch { /* ignore */ } location.reload(); },
  };
  const OS = $("#os");
  const DEFAULTS = { theme: "modern", wallpaper: "auto", user: "User", pass: "", avatar: "🦊", skipBoot: false, use24: false, volume: 70, bright: 100, night: false, dnd: false, sounds: true, accent: null, ssType: "none", ssMin: 5, pet: false, petType: "🐈", iconSize: "m", autoArrange: true, desk: 0, desks: 1, pins: ["browser", "files", "games", "chat", "music"], startupApps: [], slideMin: 0, live: true };
  const S = Object.assign({}, DEFAULTS, store.get("settings", {}));
  const save = () => store.set("settings", S);
  const isXP = () => S.theme === "xp";
  const classic = () => S.theme === "xp" || S.theme === "retro";
  const THEMES = [["modern", "Modern Light"], ["modern-dark", "Modern Dark"], ["win11", "Windows 11"], ["macos", "macOS"], ["chromeos", "Chromebook"], ["win10", "Windows 10"], ["xp", "Windows XP"], ["retro", "Retro 98"], ["neon", "Neon"]];
  const DEFAULT_WP = { win11: "bloom", macos: "sonoma", chromeos: "crosy", modern: "bloom", "modern-dark": "night", xp: "hill", retro: "teal", neon: "neongrid", win10: "beams" };
  const isW10 = () => S.theme === "win10";
  const isMac = () => S.theme === "macos", isCros = () => S.theme === "chromeos", isW11 = () => S.theme === "win11";
  const ACCENTS = ["#2f6bff", "#0078d7", "#8e44ff", "#e8336d", "#e8710a", "#10a37f", "#00b7c3", "#ca5010", "#6b69d6", "#2d7d9a"];
  const browserTheme = () => ({ xp: "xp", retro: "retro", "modern-dark": "dark", neon: "dark" })[S.theme] || "light";
  const timeStr = (d, sec) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: sec ? "2-digit" : undefined, hour12: !S.use24 });
  const fmtSize = (n) => n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KB" : (n / 1048576).toFixed(1) + " MB";
  const bus = new EventTarget();
  const emit = (name, detail) => bus.dispatchEvent(new CustomEvent(name, { detail }));
  const on = (name, fn) => bus.addEventListener(name, (e) => fn(e.detail));

  /* ---------------- icons (original drawings) ---------------- */
  const I = {
    browser: '<svg viewBox="0 0 48 48"><defs><linearGradient id="ib" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset="1" stop-color="#9b5cff"/></linearGradient></defs><circle cx="24" cy="24" r="21" fill="url(#ib)"/><path d="M24 9l3.8 11.2L39 24l-11.2 3.8L24 39l-3.8-11.2L9 24l11.2-3.8z" fill="#fff"/></svg>',
    games: '<svg viewBox="0 0 48 48"><rect x="3" y="3" width="42" height="42" rx="11" fill="#1a1150"/><path d="M14 18h20a7 7 0 0 1 6.8 8.6l-1.6 6.6a3.6 3.6 0 0 1-6 1.7L29 31H19l-4.2 3.9a3.6 3.6 0 0 1-6-1.7l-1.6-6.6A7 7 0 0 1 14 18z" fill="#2be0ff"/><path d="M15 22v6M12 25h6" stroke="#1a1150" stroke-width="2.4" stroke-linecap="round"/><circle cx="31" cy="23.5" r="1.8" fill="#ff2bd6"/><circle cx="34.5" cy="27" r="1.8" fill="#ffe14d"/></svg>',
    folder: '<svg viewBox="0 0 48 48"><path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v3H4z" fill="#e8a317"/><path d="M4 17h40v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#ffc83d"/><path d="M4 17h40v3H4z" fill="#ffd970"/></svg>',
    files: '<svg viewBox="0 0 48 48"><path d="M4 12a3 3 0 0 1 3-3h11l4 4h19a3 3 0 0 1 3 3v3H4z" fill="#e8a317"/><path d="M4 17h40v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#ffc83d"/><rect x="15" y="23" width="18" height="11" rx="2" fill="#2f6bff"/><path d="M19 27h10M19 30h7" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    notepad: '<svg viewBox="0 0 48 48"><rect x="9" y="5" width="30" height="38" rx="3" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><rect x="9" y="5" width="30" height="8" rx="3" fill="#3d8bfd"/><path d="M15 20h18M15 25.5h18M15 31h18M15 36.5h11" stroke="#9aa7b8" stroke-width="2" stroke-linecap="round"/></svg>',
    terminal: '<svg viewBox="0 0 48 48"><rect x="4" y="7" width="40" height="34" rx="5" fill="#16181d"/><rect x="4" y="7" width="40" height="6" rx="3" fill="#3a3f4b"/><path d="M11 21l7 5-7 5" fill="none" stroke="#39ff88" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 33h12" stroke="#39ff88" stroke-width="3" stroke-linecap="round"/></svg>',
    calculator: '<svg viewBox="0 0 48 48"><rect x="9" y="4" width="30" height="40" rx="5" fill="#3b4252"/><rect x="13" y="8" width="22" height="9" rx="2" fill="#c8f7c5"/><g fill="#e5e9f0"><rect x="13" y="21" width="5.5" height="5" rx="1.2"/><rect x="21.2" y="21" width="5.5" height="5" rx="1.2"/><rect x="13" y="29" width="5.5" height="5" rx="1.2"/><rect x="21.2" y="29" width="5.5" height="5" rx="1.2"/><rect x="13" y="37" width="13.7" height="4" rx="1.2"/></g><rect x="29.5" y="21" width="5.5" height="20" rx="1.2" fill="#ff8a2b"/></svg>',
    clock: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#fff" stroke="#2f6bff" stroke-width="4"/><path d="M24 12v12l8 5" fill="none" stroke="#1d2433" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="2" fill="#e8336d"/></svg>',
    settings: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#6b7385" stroke-width="8" stroke-dasharray="5.5 5.5"/><circle cx="24" cy="24" r="12" fill="#8a93a6"/><circle cx="24" cy="24" r="5" fill="#eef1f6"/></svg>',
    viewer: '<svg viewBox="0 0 48 48"><rect x="5" y="8" width="38" height="32" rx="4" fill="#e8f2ff" stroke="#3d8bfd" stroke-width="2"/><circle cx="17" cy="18" r="4" fill="#ffc83d"/><path d="M7 36l11-11 7 7 6-5 10 9z" fill="#34a853"/></svg>',
    txt: '<svg viewBox="0 0 48 48"><path d="M11 4h18l9 9v31H11z" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><path d="M29 4v9h9" fill="#e3e8ef" stroke="#9aa7b8" stroke-width="1.5"/><path d="M16 21h16M16 26h16M16 31h16M16 36h10" stroke="#3d8bfd" stroke-width="2" stroke-linecap="round"/></svg>',
    image: '<svg viewBox="0 0 48 48"><path d="M11 4h18l9 9v31H11z" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><path d="M29 4v9h9" fill="#e3e8ef" stroke="#9aa7b8" stroke-width="1.5"/><circle cx="20" cy="22" r="3" fill="#ffc83d"/><path d="M13 40l8-9 5 5 4-3 7 7z" fill="#34a853"/></svg>',
    file: '<svg viewBox="0 0 48 48"><path d="M11 4h18l9 9v31H11z" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><path d="M29 4v9h9" fill="#e3e8ef" stroke="#9aa7b8" stroke-width="1.5"/></svg>',
    audio: '<svg viewBox="0 0 48 48"><path d="M11 4h18l9 9v31H11z" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><path d="M29 4v9h9" fill="#e3e8ef" stroke="#9aa7b8" stroke-width="1.5"/><path d="M28 18v13.5a3.5 3.5 0 1 1-2-3.2V21l-7 2v10.5a3.5 3.5 0 1 1-2-3.2V20z" fill="#e8336d"/></svg>',
    video: '<svg viewBox="0 0 48 48"><path d="M11 4h18l9 9v31H11z" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><path d="M29 4v9h9" fill="#e3e8ef" stroke="#9aa7b8" stroke-width="1.5"/><rect x="15" y="22" width="18" height="13" rx="2" fill="#7a5cff"/><path d="M22 25.5v6l5-3z" fill="#fff"/></svg>',
    recycle: '<svg viewBox="0 0 48 48"><path d="M12 14h24l-2.5 28a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#d7e3f4" stroke="#6b84a8" stroke-width="1.6"/><rect x="9" y="9" width="30" height="5" rx="2" fill="#a9bcd8" stroke="#6b84a8" stroke-width="1.4"/><path d="M19 20v18M24 20v18M29 20v18" stroke="#6b84a8" stroke-width="1.6" stroke-linecap="round"/></svg>',
    recycleFull: '<svg viewBox="0 0 48 48"><path d="M12 14h24l-2.5 28a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#d7e3f4" stroke="#6b84a8" stroke-width="1.6"/><path d="M14 13l6-7 4 4 5-5 5 8z" fill="#fff" stroke="#9aa7b8" stroke-width="1.2"/><path d="M15 12l4-3 6 3" fill="#ffd970"/><rect x="9" y="11" width="30" height="5" rx="2" fill="#a9bcd8" stroke="#6b84a8" stroke-width="1.4" transform="rotate(-8 24 13)"/><path d="M19 20v18M24 20v18M29 20v18" stroke="#6b84a8" stroke-width="1.6" stroke-linecap="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    pc: '<svg viewBox="0 0 48 48"><rect x="5" y="8" width="38" height="26" rx="3" fill="#2f6bff"/><rect x="8" y="11" width="32" height="20" rx="1.5" fill="#8ec5ff"/><path d="M18 40h12M24 34v6" stroke="#5b6476" stroke-width="3" stroke-linecap="round"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    logo: '<svg viewBox="0 0 48 48"><g fill="#4f8cff"><rect x="4" y="4" width="19" height="19" rx="3"/></g><g fill="#7a6cff"><rect x="25" y="4" width="19" height="19" rx="3"/></g><g fill="#9b5cff"><rect x="4" y="25" width="19" height="19" rx="3"/></g><g fill="#c45cff"><rect x="25" y="25" width="19" height="19" rx="3"/></g></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    max: '<svg viewBox="0 0 12 12"><rect x="2" y="2" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    restore: '<svg viewBox="0 0 12 12"><rect x="2" y="4" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M4 4V2.5h5.5V8H8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    min: '<svg viewBox="0 0 12 12"><path d="M2 6.5h8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
  };

  /* ---------------- wallpapers ---------------- */
  const WP = {
    sonoma: { name: "Sonoma Sunset", css: "radial-gradient(120% 80% at 20% 110%, #ff8a3d 0%, transparent 55%), radial-gradient(90% 70% at 85% 100%, #e3427d 0%, transparent 60%), radial-gradient(80% 60% at 50% 0%, #4b3fd6 0%, transparent 70%), linear-gradient(180deg, #2a1f7a, #7b2f8f 55%, #f0745a)" },
    crosy: { name: "Pastel Waves", css: "radial-gradient(60% 50% at 15% 85%, #8ab4f8, transparent 70%), radial-gradient(60% 55% at 85% 20%, #f6aea9, transparent 70%), radial-gradient(50% 50% at 70% 85%, #a8dab5, transparent 70%), linear-gradient(135deg, #e8f0fe, #fce8e6)" },
    bloom: { name: "Bloom", css: "radial-gradient(ellipse 42% 60% at 50% 62%, rgba(150,200,255,.95), transparent 60%), radial-gradient(ellipse 30% 46% at 38% 55%, rgba(60,120,255,.9), transparent 62%), radial-gradient(ellipse 30% 46% at 62% 55%, rgba(80,90,255,.85), transparent 62%), radial-gradient(ellipse 22% 36% at 50% 40%, rgba(120,170,255,.9), transparent 64%), linear-gradient(160deg, #cfe3ff 0%, #8fb7f5 45%, #4f7fe0 100%)" },
    night: { name: "Night Bloom", css: "radial-gradient(ellipse 42% 60% at 50% 62%, rgba(90,120,255,.8), transparent 60%), radial-gradient(ellipse 30% 46% at 38% 55%, rgba(120,60,255,.75), transparent 62%), radial-gradient(ellipse 30% 46% at 62% 55%, rgba(40,90,220,.8), transparent 62%), linear-gradient(160deg, #0b1028 0%, #141a44 50%, #05070f 100%)" },
    hill: { name: "Green Hill", css: "radial-gradient(ellipse 30% 9% at 25% 20%, rgba(255,255,255,.85), transparent 70%), radial-gradient(ellipse 22% 7% at 70% 13%, rgba(255,255,255,.7), transparent 70%), url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='none'%3E%3Cdefs%3E%3ClinearGradient id='h' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%2384cc42'/%3E%3Cstop offset='1' stop-color='%23306f17'/%3E%3C/linearGradient%3E%3C/defs%3E%3Cpath d='M0 600 C300 450 700 430 1000 520 C1250 590 1450 540 1600 500 V900 H0Z' fill='url(%23h)'/%3E%3C/svg%3E\") bottom/100% 100% no-repeat, linear-gradient(180deg, #2468d8 0%, #5b9ff0 45%, #b2d8fc 72%)" },
    aurora: { name: "Aurora", css: "linear-gradient(160deg,#0b1d3a 0%,#133a5c 35%,#1fb6a1 60%,#7c3aed 85%,#0b1d3a 100%)" },
    sunset: { name: "Sunset", css: "linear-gradient(180deg,#2b1055 0%,#7597de 25%,#f7b267 60%,#f4845f 78%,#6a2c70 100%)" },
    mountains: { name: "Mountains", css: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMax slice'%3E%3Cdefs%3E%3ClinearGradient id='s' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0' stop-color='%23ff9a8b'/%3E%3Cstop offset='.55' stop-color='%23ffc3a0'/%3E%3Cstop offset='1' stop-color='%23ffe0c2'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='1600' height='900' fill='url(%23s)'/%3E%3Ccircle cx='1150' cy='330' r='90' fill='%23fff3d6'/%3E%3Cpath d='M0 620 L220 400 L380 540 L560 330 L760 560 L950 380 L1130 560 L1320 360 L1600 600 V900 H0Z' fill='%23a86b8f'/%3E%3Cpath d='M0 720 L180 560 L360 680 L560 520 L780 700 L1000 540 L1220 700 L1420 560 L1600 680 V900 H0Z' fill='%236d4a7a'/%3E%3Cpath d='M0 820 L240 690 L470 800 L720 680 L980 810 L1240 690 L1600 800 V900 H0Z' fill='%23402e5c'/%3E%3C/svg%3E\") center bottom/cover" },
    space: { name: "Space", css: "radial-gradient(1px 1px at 20px 30px,#fff,transparent) 0 0/320px 220px,radial-gradient(1px 1px at 90px 120px,#fff,transparent) 0 0/320px 220px,radial-gradient(1.5px 1.5px at 160px 60px,#cdf,transparent) 0 0/320px 220px,radial-gradient(1px 1px at 230px 170px,#fff,transparent) 0 0/320px 220px,radial-gradient(2px 2px at 300px 90px,#fff,transparent) 0 0/320px 220px,radial-gradient(ellipse at 75% 30%,rgba(120,60,255,.45),transparent 50%),radial-gradient(ellipse at 20% 80%,rgba(0,180,255,.3),transparent 45%),#05030f" },
    synth: { name: "Synthwave", css: "linear-gradient(transparent 0 calc(100% - 1px),rgba(255,0,200,.35) 0) 0 0/40px 40px,linear-gradient(90deg,transparent 0 calc(100% - 1px),rgba(0,240,255,.3) 0) 0 0/40px 40px,linear-gradient(180deg,#0d0221 0%,#2b0a4a 60%,#ff2bd6 140%)" },
    teal: { name: "Classic Teal", css: "#008080" },
    slate: { name: "Slate", css: "linear-gradient(135deg,#3a4152,#1f2430)" },
    beams: { name: "Light Beams", css: "linear-gradient(115deg, transparent 38%, rgba(140,200,255,.55) 45%, rgba(255,255,255,.9) 47%, rgba(140,200,255,.5) 49%, transparent 56%), linear-gradient(64deg, transparent 40%, rgba(80,160,255,.35) 47%, rgba(200,230,255,.6) 49%, transparent 55%), radial-gradient(ellipse 30% 40% at 47% 52%, rgba(160,210,255,.8), transparent 70%), linear-gradient(180deg, #0a1a3d 0%, #0d3b8c 55%, #0a2a66 100%)" },
    lagoon: { name: "Lagoon", css: "radial-gradient(ellipse at 20% 80%, #3ee8c4 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, #3ea6ff 0%, transparent 55%), linear-gradient(135deg, #0b6e8a, #0a3d62)" },
    lavender: { name: "Lavender", css: "radial-gradient(ellipse at 30% 30%, #ffd6f5 0%, transparent 55%), radial-gradient(ellipse at 75% 70%, #b9a7ff 0%, transparent 60%), linear-gradient(160deg, #e9d8ff, #9d8cf0)" },
    city: { name: "Night City", css: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 900' preserveAspectRatio='xMidYMax slice'%3E%3Crect width='1600' height='900' fill='%230b0b2a'/%3E%3Ccircle cx='1250' cy='180' r='60' fill='%23fff6d5'/%3E%3Cg fill='%2315153f'%3E%3Crect x='0' y='520' width='120' height='380'/%3E%3Crect x='130' y='430' width='90' height='470'/%3E%3Crect x='230' y='560' width='140' height='340'/%3E%3Crect x='380' y='380' width='110' height='520'/%3E%3Crect x='500' y='600' width='160' height='300'/%3E%3Crect x='670' y='450' width='100' height='450'/%3E%3Crect x='780' y='330' width='130' height='570'/%3E%3Crect x='920' y='540' width='120' height='360'/%3E%3Crect x='1050' y='420' width='150' height='480'/%3E%3Crect x='1210' y='580' width='110' height='320'/%3E%3Crect x='1330' y='470' width='140' height='430'/%3E%3Crect x='1480' y='560' width='120' height='340'/%3E%3C/g%3E%3Cg fill='%23ffd76a' opacity='.8'%3E%3Crect x='150' y='460' width='10' height='14'/%3E%3Crect x='175' y='500' width='10' height='14'/%3E%3Crect x='400' y='420' width='10' height='14'/%3E%3Crect x='430' y='470' width='10' height='14'/%3E%3Crect x='800' y='370' width='10' height='14'/%3E%3Crect x='850' y='430' width='10' height='14'/%3E%3Crect x='830' y='520' width='10' height='14'/%3E%3Crect x='1080' y='460' width='10' height='14'/%3E%3Crect x='1130' y='520' width='10' height='14'/%3E%3Crect x='1360' y='510' width='10' height='14'/%3E%3Crect x='1400' y='570' width='10' height='14'/%3E%3Crect x='700' y='490' width='10' height='14'/%3E%3C/g%3E%3C/svg%3E\") center bottom/cover" },
    coral: { name: "Coral", css: "linear-gradient(160deg, #ff9a8b 0%, #ff6a88 45%, #ff99ac 100%)" },
    neongrid: { name: "Neon Grid", css: "radial-gradient(ellipse 60% 40% at 50% 100%, rgba(255,43,214,.45), transparent 70%), radial-gradient(ellipse 50% 35% at 50% 0%, rgba(0,243,255,.25), transparent 70%), linear-gradient(transparent 0 calc(100% - 1px), rgba(0,243,255,.18) 0) 0 0/48px 48px, linear-gradient(90deg, transparent 0 calc(100% - 1px), rgba(255,43,214,.14) 0) 0 0/48px 48px, linear-gradient(180deg, #07021a 0%, #120533 60%, #1d0640 100%)" },
  };
  function wallpaperCss() {
    if (S.wallpaper === "custom") { const img = store.get("wpimg", null); if (img) return `url("${img}") center/cover no-repeat`; }
    const key = S.wallpaper === "auto" || !WP[S.wallpaper] ? DEFAULT_WP[S.theme] || "bloom" : S.wallpaper;
    return WP[key].css;
  }
  function applyAccent() {
    if (S.accent && !classic()) OS.style.setProperty("--accent", S.accent); else OS.style.removeProperty("--accent");
  }
  function applyTheme() {
    OS.dataset.theme = S.theme;
    applyAccent();
    applyScreen();
    $("#wallpaper").style.background = wallpaperCss();
    renderTaskbar(); renderIcons();
    emit("theme");
  }

  /* ---------------- file system (IndexedDB) ---------------- */
  const FS = (() => {
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open(UID === "default" ? "novaos-fs" : "novaos-fs-" + UID, 1);
      r.onupgradeneeded = () => { const s = r.result.createObjectStore("files", { keyPath: "path" }); s.createIndex("parent", "parent"); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    }));
    const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction("files", mode); const st = t.objectStore("files"); let out; Promise.resolve(fn(st)).then((v) => { out = v; }); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
    const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const norm = (p) => { const parts = []; for (const s of String(p).split("/")) { if (!s || s === ".") continue; if (s === "..") parts.pop(); else parts.push(s); } return "/" + parts.join("/"); };
    const parentOf = (p) => { p = norm(p); if (p === "/") return null; const i = p.lastIndexOf("/"); return i === 0 ? "/" : p.slice(0, i); };
    const nameOf = (p) => norm(p).split("/").pop() || "/";
    const join = (a, b) => norm(a + "/" + b);
    const get = async (p) => { p = norm(p); if (p === "/") return { path: "/", name: "This PC", type: "dir" }; const d = await db(); return req(d.transaction("files").objectStore("files").get(p)).then((v) => v || null); };
    const list = async (p, hidden) => { const d = await db(); const items = (await req(d.transaction("files").objectStore("files").index("parent").getAll(norm(p)))).filter((x) => hidden || !x.name.startsWith(".")); return items.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.type === "dir" ? -1 : 1)); };
    const all = async () => { const d = await db(); return req(d.transaction("files").objectStore("files").getAll()); };
    async function mkdir(p) { p = norm(p); if (p === "/" || await get(p)) return; const par = parentOf(p); if (par !== "/" && !(await get(par))) await mkdir(par); await tx("readwrite", (st) => st.put({ path: p, parent: par, name: nameOf(p), type: "dir", mtime: Date.now() })); emit("fs", par); }
    async function write(p, data, mime) {
      p = norm(p); const par = parentOf(p);
      if (par !== "/" && !(await get(par))) await mkdir(par);
      const size = typeof data === "string" ? new Blob([data]).size : data.size || 0;
      await tx("readwrite", (st) => st.put({ path: p, parent: par, name: nameOf(p), type: "file", data, mime: mime || (typeof data === "string" ? "text/plain" : data.type || ""), size, mtime: Date.now() }));
      emit("fs", par);
    }
    async function read(p) { const f = await get(p); if (!f || f.type !== "file") return null; return f; }
    async function readText(p) { const f = await read(p); if (!f) return null; return typeof f.data === "string" ? f.data : await f.data.text(); }
    async function remove(p) {
      p = norm(p); const items = (await all()).filter((x) => x.path === p || x.path.startsWith(p + "/"));
      await tx("readwrite", (st) => { for (const x of items) st.delete(x.path); }); emit("fs", parentOf(p));
    }
    async function move(from, to) {
      from = norm(from); to = norm(to); if (from === to) return;
      if (to.startsWith(from + "/")) throw new Error("Can't move a folder into itself");
      if (await get(to)) throw new Error("Something with that name already exists");
      const items = (await all()).filter((x) => x.path === from || x.path.startsWith(from + "/"));
      await tx("readwrite", (st) => { for (const x of items) { st.delete(x.path); const np = to + x.path.slice(from.length); st.put(Object.assign({}, x, { path: np, parent: parentOf(np), name: nameOf(np), mtime: Date.now() })); } });
      emit("fs", parentOf(from)); emit("fs", parentOf(to));
    }
    async function copy(from, to) {
      from = norm(from); to = norm(to);
      if (await get(to)) throw new Error("Something with that name already exists");
      const items = (await all()).filter((x) => x.path === from || x.path.startsWith(from + "/"));
      await tx("readwrite", (st) => { for (const x of items) { const np = to + x.path.slice(from.length); st.put(Object.assign({}, x, { path: np, parent: parentOf(np), name: nameOf(np), mtime: Date.now() })); } });
      emit("fs", parentOf(to));
    }
    async function unique(dir, name) {
      const dot = name.lastIndexOf("."), base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : "";
      let n = name, i = 2; while (await get(join(dir, n))) n = `${base} (${i++})${ext}`; return join(dir, n);
    }
    // Recycle Bin: deleted things move to /.Trash and remember where they came from
    async function trash(p) {
      p = norm(p); const n = await get(p); if (!n || p === "/" || p.startsWith("/.Trash")) return remove(p);
      if (!(await get("/.Trash"))) await tx("readwrite", (st) => st.put({ path: "/.Trash", parent: "/", name: ".Trash", type: "dir", mtime: Date.now() }));
      const dest = "/.Trash/" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await move(p, dest);
      const top = await get(dest);
      await tx("readwrite", (st) => st.put(Object.assign(top, { orig: p, origName: n.name, deleted: Date.now() })));
      emit("fs", "/.Trash"); return dest;
    }
    async function restore(tp) {
      const n = await get(tp); if (!n || !n.orig) return null;
      const dir = parentOf(n.orig); if (dir !== "/" && !(await get(dir))) await mkdir(dir);
      const dest = (await get(n.orig)) ? await unique(dir, n.origName) : n.orig;
      await move(tp, dest);
      const top = await get(dest); delete top.orig; delete top.origName; delete top.deleted;
      await tx("readwrite", (st) => st.put(top)); emit("fs", dir); emit("fs", "/.Trash"); return dest;
    }
    const listTrash = async () => (await list("/.Trash", true)).sort((a, b) => (b.deleted || 0) - (a.deleted || 0));
    async function emptyTrash() { await remove("/.Trash"); emit("fs", "/.Trash"); }
    async function usage() { const a = await all(); return a.reduce((s, x) => s + (x.size || 0), 0); }
    async function seed() {
      if (await get("/Desktop")) { if (!(await get("/Videos"))) await mkdir("/Videos"); return; }
      for (const d of ["/Desktop", "/Documents", "/Pictures", "/Downloads", "/Music", "/Videos"]) await mkdir(d);
      await write("/Desktop/Welcome.txt", `Welcome to Nova OS! 🚀\n\nThings to try:\n• Double-click Nova Browser to surf the web (it loads sites through your Nova server).\n• Open Neon Mini Games to play all your games.\n• Files lets you make folders, write notes and upload your own files.\n• Terminal: type "help" to see what it can do.\n• Right-click the desktop to make new files or change the wallpaper.\n• Settings lets you switch between the Modern and Windows XP looks.\n\nEverything you save stays in this browser on this computer.\n`);
      await write("/Documents/Ideas.txt", "My ideas:\n- \n");
    }
    // used by online sync: store a node exactly as given (keeps its original modified time)
    async function put(node) { const p = norm(node.path), par = parentOf(p); if (par && par !== "/" && !(await get(par))) await mkdir(par); await tx("readwrite", (st) => st.put(Object.assign({}, node, { path: p, parent: par, name: nameOf(p) }))); emit("fs", par); }
    return { norm, parentOf, nameOf, join, get, list, all, mkdir, write, read, readText, remove, move, copy, unique, usage, seed, trash, restore, listTrash, emptyTrash, put };
  })();
  const extOf = (n) => { const i = n.lastIndexOf("."); return i > 0 ? n.slice(i + 1).toLowerCase() : ""; };
  const TEXT_EXT = ["txt", "md", "js", "json", "html", "htm", "css", "csv", "log", "py", "xml", "ini", "cfg", "bat", "sh", "ts"];
  const IMG_EXT = ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "ico", "avif"];
  const VIDEO_EXT = ["mp4", "webm", "mov", "m4v", "ogv", "mkv"];
  const AUDIO_EXT = ["mp3", "wav", "ogg", "oga", "m4a", "aac", "flac", "opus", "weba"];
  const kindOf = (node) => node.type === "dir" ? "dir" : VIDEO_EXT.includes(extOf(node.name)) || /^video\//.test(node.mime || "") ? "video" : AUDIO_EXT.includes(extOf(node.name)) || /^audio\//.test(node.mime || "") ? "audio" : IMG_EXT.includes(extOf(node.name)) || /^image\//.test(node.mime || "") ? "image" : TEXT_EXT.includes(extOf(node.name)) || /^text\//.test(node.mime || "") ? "text" : "file";
  const iconFor = (node) => ({ dir: I.folder, image: I.image, text: I.txt, file: I.file, audio: I.audio, video: I.video })[kindOf(node)];
  async function downloadNode(node) {
    const blob = typeof node.data === "string" ? new Blob([node.data], { type: node.mime || "text/plain" }) : node.data;
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = node.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function uploadFiles(fileList, dir) {
    let n = 0;
    for (const f of fileList) { const p = await FS.unique(dir, f.name); try { await FS.write(p, f, f.type); n++; } catch { toast("Couldn't save " + f.name + " (out of space?)"); } }
    if (n) toast(`Saved ${n} file${n > 1 ? "s" : ""} to ${FS.nameOf(dir) === "/" ? "This PC" : FS.nameOf(dir)}`);
  }
  let recent = store.get("recent", []);
  function addRecent(path) { if (!path || path.startsWith("/.")) return; recent = [path, ...recent.filter((p) => p !== path)].slice(0, 12); store.set("recent", recent); }
  async function openPath(path) {
    const node = await FS.get(path); if (!node) { toast("That file doesn't exist anymore"); return; }
    if (/\.html?$/i.test(node.name) && APPS.htmlplayer) { addRecent(path); return launch("htmlplayer", path); } // HTML Player (os-html.js)
    const k = kindOf(node);
    if (k !== "dir") addRecent(path);
    if (k === "video" && APPS.video) return launch("video", path);
    if (k === "dir") launch("files", path);
    else if (k === "text") launch("notepad", path);
    else if (k === "image") launch("viewer", path);
    else if (k === "audio" && APPS.music) launch("music", path);
    else downloadNode(node);
  }

  /* ---------------- toasts, menus, dialogs ---------------- */
  function toast(msg, title, opts = {}) {
    if (S.dnd && opts.notify) return;
    const t = el("div", "toast" + (opts.icon ? " has-ic" : ""), (opts.icon ? `<span class="t-ic">${opts.icon}</span>` : "") + `<div class="t-txt">${title ? `<b>${esc(title)}</b>` : ""}<span>${esc(msg)}</span></div>`);
    if (opts.action) { const b = el("button", "t-act", esc(opts.action.label)); b.addEventListener("click", () => { opts.action.fn(); t.remove(); }); t.appendChild(b); }
    if (opts.onClick) { t.classList.add("click"); t.addEventListener("click", (e) => { if (!e.target.closest(".t-act")) { opts.onClick(); t.remove(); } }); }
    $("#toasts").appendChild(t); setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, opts.time || 4200);
  }
  // notifications are kept in the action center
  let notes = store.get("notes", []);
  function notify(title, msg, opts = {}) {
    notes.unshift({ title, msg, app: opts.app || null, t: Date.now(), id: Math.random().toString(36).slice(2) });
    notes = notes.slice(0, 40); store.set("notes", notes);
    if (!S.dnd) { toast(msg, title, Object.assign({ notify: false, icon: opts.app && APPS[opts.app] ? APPS[opts.app].icon : null, onClick: opts.app ? () => launch(opts.app, opts.arg) : null }, opts)); sound("ding"); }
    renderTaskbar(); emit("notes");
  }
  let sndCtx = null;
  function sound(kind) {
    if (!S.sounds || !S.volume) return;
    try {
      sndCtx = sndCtx || new (window.AudioContext || window.webkitAudioContext)();
      const v = (S.volume / 100) * 0.18, t0 = sndCtx.currentTime;
      const notesHz = kind === "start" ? [523, 659, 784, 1047] : kind === "ding" ? [880, 1320] : kind === "error" ? [220, 180] : kind === "trash" ? [600, 300] : [660];
      notesHz.forEach((f, i) => { const o = sndCtx.createOscillator(), g = sndCtx.createGain(), st = t0 + i * (kind === "start" ? 0.16 : 0.09); o.type = kind === "error" ? "square" : "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(v, st + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, st + (kind === "start" ? 0.9 : 0.35)); o.connect(g).connect(sndCtx.destination); o.start(st); o.stop(st + 1); });
    } catch { /* no audio */ }
  }
  let beepCtx = null;
  function beep(times = 3) {
    try {
      beepCtx = beepCtx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < times; i++) {
        const o = beepCtx.createOscillator(), g = beepCtx.createGain(), t0 = beepCtx.currentTime + i * 0.35;
        o.type = "sine"; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.3 * (S.volume / 100)), t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        o.connect(g).connect(beepCtx.destination); o.start(t0); o.stop(t0 + 0.3);
      }
    } catch { /* no audio */ }
  }
  const ctx = $("#ctx");
  function menu(items, x, y) {
    ctx.textContent = "";
    for (const it of items) {
      if (it === "-") { ctx.appendChild(el("hr")); continue; }
      const b = el("button", "", (it.icon ? `<span class="mi">${it.icon}</span>` : '<span class="mi"></span>') + `<span>${esc(it.label)}</span>`);
      if (it.disabled) b.disabled = true;
      b.addEventListener("click", () => { hideMenu(); it.act(); });
      ctx.appendChild(b);
    }
    ctx.hidden = false;
    ctx.style.left = Math.max(4, Math.min(innerWidth - ctx.offsetWidth - 4, x)) + "px";
    ctx.style.top = Math.max(4, Math.min(innerHeight - ctx.offsetHeight - 4, y)) + "px";
  }
  const hideMenu = () => { ctx.hidden = true; };

  function dialog({ title = "Nova OS", message = "", input = null, buttons = [{ label: "OK", value: true, primary: true }], icon = null }) {
    return new Promise((resolve) => {
      const layer = el("div", "modal-layer");
      const d = el("div", "dialog");
      d.innerHTML = `<div class="dlg-title"><span>${esc(title)}</span><button class="dlg-x">${I.close}</button></div><div class="dlg-body">${icon ? `<div class="dlg-ic">${icon}</div>` : ""}<div class="dlg-main"><div class="dlg-msg">${esc(message)}</div>${input != null ? `<input class="dlg-in" spellcheck="false">` : ""}</div></div><div class="dlg-btns"></div>`;
      const inp = d.querySelector(".dlg-in"); if (inp) inp.value = input;
      const done = (v) => { layer.remove(); resolve(v); };
      buttons.forEach((b) => { const bt = el("button", "btn" + (b.primary ? " primary" : ""), esc(b.label)); bt.addEventListener("click", () => done(inp && b.value === true ? inp.value : b.value)); d.querySelector(".dlg-btns").appendChild(bt); });
      d.querySelector(".dlg-x").addEventListener("click", () => done(null));
      d.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); done(null); } if (e.key === "Enter") { e.preventDefault(); const p = buttons.find((b) => b.primary) || buttons[0]; done(inp && p.value === true ? inp.value : p.value); } });
      layer.appendChild(d); $("#modals").appendChild(layer);
      setTimeout(() => { if (inp) { inp.focus(); const dot = inp.value.lastIndexOf("."); inp.setSelectionRange(0, dot > 0 ? dot : inp.value.length); } else d.querySelector(".btn.primary, .btn")?.focus(); }, 20);
    });
  }
  const ask = (message, def, title) => dialog({ title: title || "Nova OS", message, input: def || "", buttons: [{ label: "OK", value: true, primary: true }, { label: "Cancel", value: null }] });
  const confirmBox = (message, yes = "Yes", title) => dialog({ title: title || "Nova OS", message, buttons: [{ label: yes, value: true, primary: true }, { label: "Cancel", value: false }] });

  /* file picker used by Notepad (open / save as) */
  function fileDialog({ mode = "open", dir = "/Documents", name = "", title, kinds = ["text"], ext = "txt" }) {
    return new Promise(async (resolve) => {
      const layer = el("div", "modal-layer"), d = el("div", "dialog filedlg");
      d.innerHTML = `<div class="dlg-title"><span>${esc(title || (mode === "open" ? "Open" : "Save as"))}</span><button class="dlg-x">${I.close}</button></div>
        <div class="fd-bar"><button class="tool fd-up" title="Up">${I.up}</button><span class="fd-path"></span></div>
        <div class="fd-side"></div><div class="fd-list"></div>
        <div class="fd-foot">${mode === "save" ? '<label>File name: <input class="dlg-in fd-name" spellcheck="false"></label>' : ""}<div class="dlg-btns"><button class="btn primary fd-ok">${mode === "open" ? "Open" : "Save"}</button><button class="btn fd-cancel">Cancel</button></div></div>`;
      layer.appendChild(d); $("#modals").appendChild(layer);
      let cwd = FS.norm(dir), picked = null;
      const nameIn = d.querySelector(".fd-name"); if (nameIn) nameIn.value = name;
      const done = (v) => { layer.remove(); resolve(v); };
      const side = d.querySelector(".fd-side");
      for (const [p, n] of [["/Desktop", "Desktop"], ["/Documents", "Documents"], ["/Pictures", "Pictures"], ["/Downloads", "Downloads"], ["/", "This PC"]]) { const b = el("button", "", `${p === "/" ? I.pc : I.folder}<span>${n}</span>`); b.addEventListener("click", () => draw(p)); side.appendChild(b); }
      async function draw(p) {
        cwd = FS.norm(p); picked = null;
        d.querySelector(".fd-path").textContent = cwd === "/" ? "This PC" : cwd;
        const list = d.querySelector(".fd-list"); list.textContent = "";
        const items = await FS.list(cwd);
        if (!items.length) list.appendChild(el("div", "fd-empty", "This folder is empty"));
        for (const it of items) {
          if (mode === "save" && it.type !== "dir" && !kinds.includes(kindOf(it))) continue;
          if (mode === "open" && it.type !== "dir" && kinds.length && kinds[0] !== "any" && !kinds.includes(kindOf(it))) continue;
          const row = el("button", "fd-item", `${iconFor(it)}<span>${esc(it.name)}</span>`);
          row.addEventListener("click", () => { $$(".fd-item.sel", list).forEach((x) => x.classList.remove("sel")); row.classList.add("sel"); picked = it; if (nameIn && it.type !== "dir") nameIn.value = it.name; });
          row.addEventListener("dblclick", () => { if (it.type === "dir") draw(it.path); else if (mode === "open") done(it.path); else ok(); });
          list.appendChild(row);
        }
      }
      async function ok() {
        if (mode === "open") { if (picked && picked.type === "dir") return draw(picked.path); if (picked) done(picked.path); return; }
        let n = (nameIn.value || "").trim().replace(/[\\/]/g, "-"); if (!n) { nameIn.focus(); return; }
        if (!/\.[a-z0-9]+$/i.test(n)) n += "." + ext;
        if (cwd === "/") { toast("Pick a folder to save in, like Documents"); return; }
        const p = FS.join(cwd, n);
        if (await FS.get(p)) { const yes = await confirmBox(`"${n}" already exists. Replace it?`, "Replace"); if (!yes) return; }
        done(p);
      }
      d.querySelector(".fd-up").addEventListener("click", () => { const par = FS.parentOf(cwd); if (par) draw(par); });
      d.querySelector(".fd-ok").addEventListener("click", ok);
      d.querySelector(".fd-cancel").addEventListener("click", () => done(null));
      d.querySelector(".dlg-x").addEventListener("click", () => done(null));
      d.addEventListener("keydown", (e) => { if (e.key === "Escape") done(null); if (e.key === "Enter") { e.preventDefault(); ok(); } });
      await draw(cwd);
      if (nameIn) { nameIn.focus(); const dot = nameIn.value.lastIndexOf("."); nameIn.setSelectionRange(0, dot > 0 ? dot : nameIn.value.length); }
    });
  }

  /* ---------------- window manager ---------------- */
  const wins = []; let zTop = 10, cascade = 0, focused = null;
  const winLayer = $("#windows");
  function openWindow({ app, title, icon, w = 760, h = 500, minW = 320, minH = 220, resizable = true }) {
    const area = winLayer.getBoundingClientRect();
    w = Math.min(w, area.width - 20); h = Math.min(h, area.height - 20);
    const x = Math.max(0, (area.width - w) / 2 - 120 + (cascade % 8) * 28), y = Math.max(0, (area.height - h) / 2 - 80 + (cascade % 8) * 28); cascade++;
    const node = el("div", "win");
    node.innerHTML = `<div class="win-title"><span class="win-ic">${icon || ""}</span><span class="win-t">${esc(title)}</span><div class="win-btns"><button class="wb wb-min" title="Minimize">${I.min}</button>${resizable ? `<button class="wb wb-max" title="Maximize">${I.max}</button>` : ""}<button class="wb wb-close" title="Close">${I.close}</button></div></div><div class="win-body"></div>` +
      (resizable ? ["n", "s", "e", "w", "ne", "nw", "se", "sw"].map((d) => `<div class="rz rz-${d}" data-d="${d}"></div>`).join("") : "");
    Object.assign(node.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    winLayer.appendChild(node);
    const win = {
      id: Math.random().toString(36).slice(2), app, el: node, body: node.querySelector(".win-body"), title, icon, min: false, max: false, prev: null, minW, minH,
      onClose: null, onKey: null, onFocus: null, onResize: null,
      setTitle(t) { this.title = t; node.querySelector(".win-t").textContent = t; renderTaskbar(); },
      focus() { focusWin(this); }, close: (force) => closeWin(win, force),
    };
    win.desk = S.desk || 0;
    wins.push(win);
    const tb = node.querySelector(".win-title");
    tb.addEventListener("pointerdown", (e) => { if (e.target.closest(".wb") || e.button !== 0) return; startMove(win, e); });
    tb.addEventListener("dblclick", (e) => { if (!e.target.closest(".wb") && resizable) toggleMax(win); });
    tb.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([{ label: win.max ? "Restore" : "Maximize", disabled: !resizable, act: () => toggleMax(win) }, { label: "Minimize", act: () => minimize(win) }, "-", { label: "Close", act: () => closeWin(win) }], e.clientX, e.clientY); });
    node.querySelector(".wb-min").addEventListener("click", () => minimize(win));
    node.querySelector(".wb-max")?.addEventListener("click", () => toggleMax(win));
    node.querySelector(".wb-close").addEventListener("click", () => closeWin(win));
    node.addEventListener("pointerdown", () => focusWin(win), true);
    $$(".rz", node).forEach((h) => h.addEventListener("pointerdown", (e) => startResize(win, e, h.dataset.d)));
    focusWin(win);
    return win;
  }
  function focusWin(win) {
    if (!win) { focused = null; wins.forEach((w) => w.el.classList.remove("active")); renderTaskbar(); return; }
    if (win.desk !== (S.desk || 0)) { setDesk(win.desk, true); }
    if (win.min) { win.min = false; win.el.classList.remove("min"); }
    if (focused !== win || +win.el.style.zIndex !== zTop) win.el.style.zIndex = ++zTop;
    focused = win; wins.forEach((w) => w.el.classList.toggle("active", w === win));
    if (win.onFocus) win.onFocus();
    renderTaskbar(); hideStart();
  }
  function minimize(win) { win.min = true; win.el.classList.add("min"); if (focused === win) { const next = wins.filter((w) => !w.min && w.desk === (S.desk || 0)).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; focused = null; if (next) focusWin(next); else focusWin(null); } renderTaskbar(); }
  function toggleMax(win) {
    if (!win.max && win.snap) unsnap(win);
    win.max = !win.max; win.el.classList.toggle("max", win.max);
    const b = win.el.querySelector(".wb-max"); if (b) { b.innerHTML = win.max ? I.restore : I.max; b.title = win.max ? "Restore" : "Maximize"; }
    if (win.onResize) setTimeout(() => win.onResize(), 50);
  }
  async function closeWin(win, force) {
    if (!force && win.onClose) { const ok = await win.onClose(); if (ok === false) return; }
    win.el.classList.add("closing");
    setTimeout(() => win.el.remove(), 120);
    wins.splice(wins.indexOf(win), 1);
    if (focused === win) { focused = null; const next = wins.filter((w) => !w.min && w.desk === (S.desk || 0)).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; if (next) focusWin(next); }
    renderTaskbar();
  }
  function setDesk(i, quiet) {
    S.desk = Math.max(0, Math.min((S.desks || 1) - 1, i)); save();
    wins.forEach((w) => w.el.classList.toggle("offdesk", w.desk !== S.desk));
    if (!quiet) { const top = wins.filter((w) => w.desk === S.desk && !w.min).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0]; focused = null; if (top) focusWin(top); else focusWin(null); toast(`Desktop ${S.desk + 1}`); }
    renderTaskbar();
  }
  /* Task View: every window on this desktop as a card, plus the list of desktops */
  function taskView() {
    hideStart(); hideMenu(); hideAction();
    let tv = $("#taskview"); if (tv) { tv.remove(); return; }
    tv = el("div", ""); tv.id = "taskview"; OS.appendChild(tv);
    const draw = () => {
      const mine = wins.filter((w) => w.desk === S.desk);
      tv.innerHTML = `<div class="tv-cards">${mine.length ? mine.map((w) => `<div class="tv-card ${focused === w ? "on" : ""}" data-id="${w.id}"><div class="tv-h">${w.icon}<span>${esc(w.title)}</span><button class="tv-x" title="Close">${I.close}</button></div><div class="tv-prev">${w.icon}</div></div>`).join("") : '<div class="tv-none">No windows open on this desktop</div>'}</div>
        <div class="tv-desks">${Array.from({ length: S.desks || 1 }, (_, i) => `<button class="tv-desk ${i === S.desk ? "on" : ""}" data-d="${i}"><div class="tv-mini">${wins.filter((w) => w.desk === i).slice(0, 6).map((w) => w.icon).join("")}</div><span>Desktop ${i + 1}</span></button>`).join("")}${(S.desks || 1) < 4 ? '<button class="tv-desk tv-new"><div class="tv-mini">＋</div><span>New desktop</span></button>' : ""}</div><div class="tv-hint">Right-click a window to move it to another desktop · Esc to close</div>`;
      $$(".tv-card", tv).forEach((c) => {
        const w = wins.find((x) => x.id === c.dataset.id);
        c.addEventListener("click", (e) => { if (e.target.closest(".tv-x")) { closeWin(w).then(draw); return; } tv.remove(); focusWin(w); });
        c.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([...Array.from({ length: S.desks || 1 }, (_, i) => i).filter((i) => i !== w.desk).map((i) => ({ label: "Move to Desktop " + (i + 1), act: () => { w.desk = i; w.el.classList.toggle("offdesk", w.desk !== S.desk); if (focused === w) focused = null; renderTaskbar(); draw(); } })), ...(S.desks < 4 ? [{ label: "Move to a new desktop", act: () => { S.desks++; save(); w.desk = S.desks - 1; w.el.classList.add("offdesk"); renderTaskbar(); draw(); } }] : []), "-", { label: "Close", act: () => closeWin(w).then(draw) }], e.clientX, e.clientY); });
      });
      $$(".tv-desk[data-d]", tv).forEach((d) => {
        d.addEventListener("click", () => { tv.remove(); setDesk(+d.dataset.d); });
        d.addEventListener("contextmenu", (e) => { e.preventDefault(); if ((S.desks || 1) < 2) return; const i = +d.dataset.d; menu([{ label: "Remove Desktop " + (i + 1), act: () => { wins.forEach((w) => { if (w.desk === i) w.desk = 0; else if (w.desk > i) w.desk--; }); S.desks--; if (S.desk >= S.desks) S.desk = S.desks - 1; save(); setDesk(S.desk, true); draw(); } }], e.clientX, e.clientY); });
      });
      tv.querySelector(".tv-new")?.addEventListener("click", () => { S.desks = (S.desks || 1) + 1; save(); draw(); });
    };
    tv.addEventListener("click", (e) => { if (e.target === tv || e.target.classList.contains("tv-cards")) tv.remove(); });
    draw();
  }
  /* snapping: drag a window to an edge (or Ctrl+Alt+arrows) to fill half / a quarter / the whole screen */
  const snapEl = $("#snap");
  function snapRect(zone) {
    const W = winLayer.clientWidth, H = winLayer.clientHeight, hw = Math.round(W / 2), hh = Math.round(H / 2);
    return { left: [0, 0, hw, H], right: [hw, 0, W - hw, H], tl: [0, 0, hw, hh], tr: [hw, 0, W - hw, hh], bl: [0, hh, hw, H - hh], br: [hw, hh, W - hw, H - hh], max: [0, 0, W, H] }[zone];
  }
  function zoneAt(x, y) {
    const r = winLayer.getBoundingClientRect(), lx = x - r.left, ly = y - r.top, edge = 8, corner = 90;
    if (ly <= edge && lx > corner && lx < r.width - corner) return "max";
    if (lx <= edge) return ly < corner ? "tl" : ly > r.height - corner ? "bl" : "left";
    if (lx >= r.width - edge) return ly < corner ? "tr" : ly > r.height - corner ? "br" : "right";
    return null;
  }
  function applySnap(win, zone) {
    if (zone === "max") { if (win.snap) unsnap(win, true); if (!win.max) toggleMax(win); return; }
    if (win.max) toggleMax(win);
    if (!win.snap) win.pre = { l: win.el.offsetLeft, t: win.el.offsetTop, w: win.el.offsetWidth, h: win.el.offsetHeight };
    const [l, t, w, h] = snapRect(zone);
    Object.assign(win.el.style, { left: l + "px", top: t + "px", width: w + "px", height: h + "px" });
    win.snap = zone; win.el.classList.add("snapped");
    if (win.onResize) setTimeout(() => win.onResize(), 30);
  }
  function unsnap(win, keepPos) {
    if (!win.snap || !win.pre) { win.snap = null; return; }
    win.el.style.width = win.pre.w + "px"; win.el.style.height = win.pre.h + "px";
    if (!keepPos) { win.el.style.left = win.pre.l + "px"; win.el.style.top = win.pre.t + "px"; }
    win.snap = null; win.el.classList.remove("snapped");
    if (win.onResize) setTimeout(() => win.onResize(), 30);
  }
  function startMove(win, e) {
    const start = { x: e.clientX, y: e.clientY, l: win.el.offsetLeft, t: win.el.offsetTop };
    const tb = e.currentTarget; tb.setPointerCapture(e.pointerId); OS.classList.add("dragging");
    let moved = false, zone = null;
    const move = (ev) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return; moved = true;
      if (win.max || win.snap) { // pull a maximized / snapped window back to its normal size under the cursor
        const ratio = (start.x - win.el.getBoundingClientRect().left) / win.el.offsetWidth;
        if (win.max) toggleMax(win); else unsnap(win, true);
        start.l = ev.clientX - winLayer.getBoundingClientRect().left - win.el.offsetWidth * ratio; start.t = Math.max(0, win.el.offsetTop); start.x = ev.clientX; start.y = ev.clientY;
      }
      const area = winLayer.getBoundingClientRect();
      const l = Math.max(-win.el.offsetWidth + 80, Math.min(area.width - 80, start.l + ev.clientX - start.x));
      const t = Math.max(0, Math.min(area.height - 30, start.t + ev.clientY - start.y));
      win.el.style.left = l + "px"; win.el.style.top = t + "px";
      const z = win.el.querySelector(".wb-max") ? zoneAt(ev.clientX, ev.clientY) : null;
      if (z !== zone) {
        zone = z;
        if (z) { const [sl, st, sw, sh] = snapRect(z); Object.assign(snapEl.style, { left: sl + "px", top: st + "px", width: sw + "px", height: sh + "px" }); snapEl.hidden = false; }
        else snapEl.hidden = true;
      }
    };
    const up = () => {
      tb.removeEventListener("pointermove", move); tb.removeEventListener("pointerup", up); tb.removeEventListener("pointercancel", up); OS.classList.remove("dragging");
      snapEl.hidden = true; if (moved && zone) applySnap(win, zone);
    };
    tb.addEventListener("pointermove", move); tb.addEventListener("pointerup", up); tb.addEventListener("pointercancel", up);
  }
  function startResize(win, e, d) {
    if (win.max) return;
    e.preventDefault(); e.stopPropagation();
    const h = e.currentTarget; h.setPointerCapture(e.pointerId); OS.classList.add("dragging");
    const s = { x: e.clientX, y: e.clientY, l: win.el.offsetLeft, t: win.el.offsetTop, w: win.el.offsetWidth, h: win.el.offsetHeight };
    const move = (ev) => {
      const dx = ev.clientX - s.x, dy = ev.clientY - s.y; let { l, t, w, h: hh } = s;
      if (d.includes("e")) w = Math.max(win.minW, s.w + dx);
      if (d.includes("s")) hh = Math.max(win.minH, s.h + dy);
      if (d.includes("w")) { w = Math.max(win.minW, s.w - dx); l = s.l + (s.w - w); }
      if (d.includes("n")) { hh = Math.max(win.minH, s.h - dy); t = Math.max(0, s.t + (s.h - hh)); }
      Object.assign(win.el.style, { left: l + "px", top: t + "px", width: w + "px", height: hh + "px" });
      if (win.onResize) win.onResize();
    };
    const up = () => { h.removeEventListener("pointermove", move); h.removeEventListener("pointerup", up); OS.classList.remove("dragging"); };
    h.addEventListener("pointermove", move); h.addEventListener("pointerup", up);
  }
  // clicking inside an app that lives in an iframe doesn't reach us, so watch focus instead
  window.addEventListener("blur", () => setTimeout(() => {
    const a = document.activeElement; if (a && a.tagName === "IFRAME") { const w = wins.find((x) => x.el.contains(a)); if (w && focused !== w) focusWin(w); hideMenu(); hideStart(); }
  }, 0));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { hideMenu(); hideStart(); hideAction(); }
    if (e.ctrlKey && e.altKey && $("#login").hidden && $("#boot").hidden) {
      const k = e.key.toLowerCase(); let did = true;
      if (k === "v") taskView();
      else if (k === "[" || k === "{") setDesk((S.desk || 0) - 1);
      else if (k === "]" || k === "}") { if ((S.desk || 0) >= (S.desks || 1) - 1) { S.desks = (S.desks || 1) + 1; save(); } setDesk((S.desk || 0) + 1); }
      else if (k === "r" && APPS.run) launch("run");
      else if (k === "l") showLogin(true);
      else if (k === "e") launch("files");
      else if (k === "s") toggleStart();
      else if (k === "k" && APPS.shortcuts) launch("shortcuts");
      else if (k === "m") { wins.filter((w) => w.desk === (S.desk || 0)).forEach((w) => minimize(w)); }
      else did = false;
      if (did) { e.preventDefault(); return; }
    }
    if (e.ctrlKey && e.altKey && focused && !focused.min && focused.el.querySelector(".wb-max") && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault(); const w = focused, z = w.snap;
      if (e.key === "ArrowLeft") applySnap(w, z === "tr" ? "tl" : z === "br" ? "bl" : "left");
      if (e.key === "ArrowRight") applySnap(w, z === "tl" ? "tr" : z === "bl" ? "br" : "right");
      if (e.key === "ArrowUp") { if (z === "left") applySnap(w, "tl"); else if (z === "right") applySnap(w, "tr"); else if (z === "bl" || z === "br") applySnap(w, z === "bl" ? "left" : "right"); else applySnap(w, "max"); }
      if (e.key === "ArrowDown") { if (w.max) toggleMax(w); else if (z === "left") applySnap(w, "bl"); else if (z === "right") applySnap(w, "br"); else if (z === "tl" || z === "tr") applySnap(w, z === "tl" ? "left" : "right"); else if (z) unsnap(w); else minimize(w); }
      return;
    }
    if (!$("#login").hidden || !$("#boot").hidden || $(".modal-layer")) return;
    if (focused && focused.onKey && !focused.min) focused.onKey(e);
  });

  /* ---------------- apps ---------------- */
  const APPS = {};
  function launch(id, arg) { const a = APPS[id]; if (!a) return; hideStart(); hideMenu(); if (a.single) { const ex = wins.find((w) => w.app === id); if (ex) { focusWin(ex); if (a.reuse) a.reuse(ex, arg); return ex; } } return a.open(arg); }
  const PINNED = ["browser", "files", "games", "chat", "music", "notepad", "terminal", "settings"];

  /* ---- Nova Browser ---- */
  APPS.browser = { name: "Nova Browser", icon: I.browser, open(url) {
    const w = openWindow({ app: "browser", title: "Nova Browser", icon: I.browser, w: 1080, h: 680, minW: 420, minH: 300 });
    const f = el("iframe", "app-frame"); f.src = `/?embed=1&theme=${browserTheme()}` + (url ? "#" + encodeURIComponent(url) : ""); f.allow = "fullscreen; autoplay; clipboard-read; clipboard-write; encrypted-media; picture-in-picture; geolocation";
    w.body.appendChild(f);
    const iv = setInterval(() => { try { const t = f.contentDocument && f.contentDocument.title; if (t && t !== w.title) w.setTitle(t.replace(/ – Nova$/, " – Nova Browser")); } catch { /* not ready */ } }, 1000);
    w.onClose = () => { clearInterval(iv); return true; };
    return w;
  } };

  /* ---- Neon Mini Games ---- */
  APPS.games = { name: "Neon Mini Games", icon: I.games, single: true, open() {
    const w = openWindow({ app: "games", title: "Neon Mini Games", icon: I.games, w: 1100, h: 700, minW: 420, minH: 320 });
    const f = el("iframe", "app-frame"); f.src = "/games/"; f.allow = "fullscreen; autoplay; gamepad";
    w.body.appendChild(f);
    return w;
  } };

  /* file clipboard (cut / copy / paste between folders) */
  let fileClip = null;
  async function pasteInto(dir) {
    if (!fileClip || !fileClip.paths.length) return toast("Nothing to paste. Copy or cut a file first.");
    if (!dir || dir === "/") return toast("Open a folder to paste into");
    let n = 0;
    for (const p of fileClip.paths) {
      if (!(await FS.get(p))) continue;
      if (fileClip.mode === "cut") { if (FS.parentOf(p) !== dir && !dir.startsWith(p + "/")) { await moveInto(p, dir); n++; } }
      else { if (dir.startsWith(p + "/")) { toast("Can't copy a folder into itself"); continue; } await FS.copy(p, await FS.unique(dir, FS.nameOf(p))); n++; }
    }
    if (fileClip.mode === "cut") fileClip = null;
    if (n) toast(`Pasted ${n} item${n > 1 ? "s" : ""}`);
  }
  async function properties(path) {
    const n = await FS.get(path); if (!n) return;
    let size = n.size || 0, count = 0;
    if (n.type === "dir") { const all = (await FS.all()).filter((x) => x.path.startsWith(path === "/" ? "/" : path + "/") && !x.path.startsWith("/.")); size = all.reduce((t, x) => t + (x.size || 0), 0); count = all.length; }
    const kindName = { dir: "Folder", image: "Picture", text: "Text document", audio: "Song / sound", video: "Video", file: "File" }[kindOf(n)];
    dialog({ title: n.name + " – Properties", icon: iconFor(n), message: `Name: ${n.name}\nType: ${kindName}${n.type === "file" && extOf(n.name) ? " (." + extOf(n.name) + ")" : ""}\nLocation: ${FS.parentOf(path) || "/"}\nSize: ${fmtSize(size)}${n.type === "dir" ? `\nContains: ${count} item${count === 1 ? "" : "s"}` : ""}\nModified: ${n.mtime ? new Date(n.mtime).toLocaleString() : "—"}`, buttons: [{ label: "OK", value: true, primary: true }] });
  }

  /* drag & drop moving + "Open with" */
  async function moveInto(path, dir) {
    if (!path || !dir || FS.parentOf(path) === dir || dir === path || dir.startsWith(path + "/")) return;
    try { const dest = (await FS.get(FS.join(dir, FS.nameOf(path)))) ? await FS.unique(dir, FS.nameOf(path)) : FS.join(dir, FS.nameOf(path)); await FS.move(path, dest); toast(`Moved ${FS.nameOf(path)} to ${FS.nameOf(dir)}`); } catch (e) { toast(e.message); }
  }
  function dropTarget(node, dirFn) {
    node.addEventListener("dragover", (e) => { if (!e.dataTransfer.types.includes("text/x-nova-path") || !dirFn()) return; e.preventDefault(); e.stopPropagation(); node.classList.add("droph"); });
    node.addEventListener("dragleave", () => node.classList.remove("droph"));
    node.addEventListener("drop", (e) => { const p = e.dataTransfer.getData("text/x-nova-path"); node.classList.remove("droph"); if (!p || !dirFn()) return; e.preventDefault(); e.stopPropagation(); moveInto(p, dirFn()); });
  }
  const OPEN_WITH = { text: ["notepad", "code"], image: ["viewer", "paint"], audio: ["music"], video: ["video"], file: ["notepad"] };
  function openWithItems(it) {
    if (it.type === "dir") return [];
    const ids = OPEN_WITH[kindOf(it)] || [];
    return ids.filter((id) => APPS[id]).map((id) => ({ label: "Open with: " + APPS[id].name, act: () => { addRecent(it.path); launch(id, it.path); } }));
  }

  /* ---- Files ---- */
  APPS.files = { name: "Files", icon: I.files, open(start) {
    const w = openWindow({ app: "files", title: "Files", icon: I.files, w: 820, h: 520, minW: 420, minH: 280 });
    w.body.classList.add("files");
    w.body.innerHTML = `<div class="f-bar"><button class="tool f-back" title="Back">${I.back}</button><button class="tool f-up" title="Up one folder">${I.up}</button><div class="f-path"></div>
        <input class="txt f-search" placeholder="🔍 Search" spellcheck="false">
        <div class="f-actions"><button class="tool txt f-newdir">📁 New folder</button><button class="tool txt f-newfile">📝 New file</button><button class="tool txt f-upload">⬆️ Upload</button><button class="tool txt f-viewbtn" title="View and sort">☰ View</button></div></div>
      <div class="f-main"><div class="f-side"></div><div class="f-grid" tabindex="0"></div></div><div class="f-status"></div><input type="file" multiple hidden class="f-file">`;
    const q = (s) => w.body.querySelector(s);
    let cwd = "/Documents", back = [], sel = null, view = store.get("fView", "grid"), sortBy = store.get("fSort", "name"), query = "";
    const side = q(".f-side");
    for (const [p, n, ic] of [["/Desktop", "Desktop", I.folder], ["/Documents", "Documents", I.folder], ["/Pictures", "Pictures", I.folder], ["/Downloads", "Downloads", I.folder], ["/Music", "Music", I.folder], ["/Videos", "Videos", I.folder], ["/", "This PC", I.pc]]) {
      const b = el("button", "", `${ic}<span>${n}</span>`); b.dataset.p = p; b.addEventListener("click", () => go(p)); side.appendChild(b);
      dropTarget(b, () => p === "/" ? null : p);
    }
    q(".f-search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); draw(); });
    q(".f-viewbtn").addEventListener("click", (e) => { const r = e.currentTarget.getBoundingClientRect(); menu([
      { label: (view === "grid" ? "✓ " : "") + "Large icons", act: () => { view = "grid"; store.set("fView", view); draw(); } },
      { label: (view === "list" ? "✓ " : "") + "Details list", act: () => { view = "list"; store.set("fView", view); draw(); } }, "-",
      ...[["name", "Name"], ["date", "Date modified"], ["size", "Size"], ["type", "Type"]].map(([k, n]) => ({ label: (sortBy === k ? "✓ " : "") + "Sort by " + n, act: () => { sortBy = k; store.set("fSort", k); draw(); } })),
    ], r.left, r.bottom + 4); });
    async function go(p, noHist) {
      p = FS.norm(p); const node = await FS.get(p); if (!node || node.type !== "dir") { toast("That folder doesn't exist"); return; }
      if (!noHist && p !== cwd) back.push(cwd);
      cwd = p; sel = null; draw();
    }
    async function draw() {
      let items = await FS.list(cwd);
      if (query) items = query.length > 1 ? (await FS.all()).filter((x) => !x.path.startsWith("/.") && (cwd === "/" || x.path.startsWith(cwd + "/")) && x.name.toLowerCase().includes(query)) : items.filter((x) => x.name.toLowerCase().includes(query));
      const cmp = { name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), date: (a, b) => (b.mtime || 0) - (a.mtime || 0), size: (a, b) => (b.size || 0) - (a.size || 0), type: (a, b) => extOf(a.name).localeCompare(extOf(b.name)) || a.name.localeCompare(b.name) }[sortBy];
      items.sort((a, b) => (a.type === b.type ? cmp(a, b) : a.type === "dir" ? -1 : 1));
      const name = cwd === "/" ? "This PC" : FS.nameOf(cwd);
      w.setTitle(name + " – Files");
      $$("button", side).forEach((b) => b.classList.toggle("on", b.dataset.p === cwd));
      const path = q(".f-path"); path.textContent = "";
      const parts = cwd === "/" ? [] : cwd.slice(1).split("/");
      const crumb = (label, p) => { const b = el("button", "", esc(label)); b.addEventListener("click", () => go(p)); path.appendChild(b); };
      crumb("This PC", "/"); let acc = ""; for (const pt of parts) { acc += "/" + pt; path.appendChild(el("span", "", "›")); crumb(pt, acc); }
      const grid = q(".f-grid"); grid.textContent = ""; grid.classList.toggle("list", view === "list"); grid.dataset.cwd = cwd;
      if (!items.length) grid.appendChild(el("div", "f-empty", query ? "No files match your search." : cwd === "/" ? "" : "This folder is empty. Drag files here or use New file / Upload."));
      if (view === "list" && items.length) grid.appendChild(el("div", "f-lhead", "<span></span><span>Name</span><span>Date modified</span><span>Type</span><span>Size</span>"));
      for (const it of items) {
        const b = el("button", "f-item", `<span class="ic">${iconFor(it)}</span><span class="nm">${esc(it.name)}</span>` + (view === "list" ? `<span class="f-d">${new Date(it.mtime || Date.now()).toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span><span class="f-d">${it.type === "dir" ? "Folder" : (extOf(it.name) || "file").toUpperCase() + " file"}</span><span class="f-d">${it.type === "dir" ? "" : fmtSize(it.size || 0)}</span>` : ""));
        b.draggable = true;
        b.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/x-nova-path", it.path); e.dataTransfer.effectAllowed = "move"; });
        if (it.type === "dir") dropTarget(b, () => it.path);
        b.title = it.name + (it.type === "file" ? "\n" + fmtSize(it.size || 0) + " · " + new Date(it.mtime).toLocaleString() : "");
        b.addEventListener("click", () => { $$(".f-item.sel", grid).forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); sel = it; status(); });
        b.addEventListener("dblclick", () => it.type === "dir" ? go(it.path) : openPath(it.path));
        b.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); b.click(); itemMenu(it, e.clientX, e.clientY); });
        b.addEventListener("keydown", (e) => { if (e.key === "Enter") b.dispatchEvent(new MouseEvent("dblclick")); if (e.key === "Delete") del(it); if (e.key === "F2") rename(it); });
        grid.appendChild(b);
      }
      status(items.length);
    }
    let count = 0;
    function status(n) { if (n != null) count = n; q(".f-status").textContent = `${count} item${count === 1 ? "" : "s"}` + (sel ? ` · selected: ${sel.name}${sel.type === "file" ? " (" + fmtSize(sel.size || 0) + ")" : ""}` : ""); }
    async function rename(it) {
      const n = await ask("New name:", it.name, "Rename"); if (!n || n === it.name) return;
      try { await FS.move(it.path, FS.join(FS.parentOf(it.path), n.replace(/[\\/]/g, "-"))); } catch (e) { toast(e.message); }
    }
    async function del(it) { const tp = await FS.trash(it.path); sound("trash"); toast(`"${it.name}" moved to the Recycle Bin`, null, { action: { label: "Undo", fn: () => FS.restore(tp) } }); }
    async function dup(it) { const p = await FS.unique(FS.parentOf(it.path), it.name); await FS.copy(it.path, p); }
    function itemMenu(it, x, y) {
      menu([
        { label: "Open", act: () => it.type === "dir" ? go(it.path) : openPath(it.path) },
        ...openWithItems(it),
        "-",
        { label: "Cut", act: () => { fileClip = { mode: "cut", paths: [it.path] }; toast(`Cut "${it.name}". Open a folder and paste.`); } },
        { label: "Copy", act: () => { fileClip = { mode: "copy", paths: [it.path] }; toast(`Copied "${it.name}"`); } },
        ...(it.type === "dir" && fileClip ? [{ label: "Paste into this folder", act: () => pasteInto(it.path) }] : []),
        "-",
        { label: "Rename", act: () => rename(it) },
        { label: "Make a copy", act: () => dup(it) },
        { label: "Delete", act: () => del(it) },
        ...(it.type === "file" ? [{ label: "Download to my computer", act: async () => downloadNode(await FS.read(it.path)) }] : []),
        "-",
        { label: "Properties", act: () => properties(it.path) },
      ], x, y);
    }
    async function newDir() { if (cwd === "/") return toast("Open a folder first, like Documents"); const n = await ask("Folder name:", "New folder", "New folder"); if (n) { const p = await FS.unique(cwd, n.replace(/[\\/]/g, "-")); await FS.mkdir(p); } }
    async function newFile() { if (cwd === "/") return toast("Open a folder first, like Documents"); let n = await ask("File name:", "New text file.txt", "New file"); if (!n) return; n = n.replace(/[\\/]/g, "-"); if (!/\.[a-z0-9]+$/i.test(n)) n += ".txt"; const p = await FS.unique(cwd, n); await FS.write(p, ""); launch("notepad", p); }
    q(".f-back").addEventListener("click", () => { const p = back.pop(); if (p) go(p, true); });
    q(".f-up").addEventListener("click", () => { const p = FS.parentOf(cwd); if (p) go(p); });
    q(".f-newdir").addEventListener("click", newDir);
    q(".f-newfile").addEventListener("click", newFile);
    const fileIn = q(".f-file");
    q(".f-upload").addEventListener("click", () => { if (cwd === "/") return toast("Open a folder first, like Documents"); fileIn.click(); });
    fileIn.addEventListener("change", () => { uploadFiles(fileIn.files, cwd); fileIn.value = ""; });
    const grid = q(".f-grid");
    grid.addEventListener("click", (e) => { if (e.target === grid) { sel = null; $$(".f-item.sel", grid).forEach((x) => x.classList.remove("sel")); status(); } });
    grid.addEventListener("contextmenu", (e) => { if (e.target.closest(".f-item")) return; e.preventDefault(); if (cwd === "/") return; menu([{ label: "New folder", act: newDir }, { label: "New text file", act: newFile }, { label: "Upload files…", act: () => fileIn.click() }, "-", { label: "Paste" + (fileClip ? ` (${fileClip.paths.length})` : ""), disabled: !fileClip, act: () => pasteInto(cwd) }, { label: "Refresh", act: draw }, { label: "Folder properties", act: () => properties(cwd) }], e.clientX, e.clientY); });
    grid.addEventListener("dragover", (e) => { e.preventDefault(); grid.classList.add("drop"); });
    grid.addEventListener("dragleave", () => grid.classList.remove("drop"));
    grid.addEventListener("drop", (e) => { e.preventDefault(); grid.classList.remove("drop"); if (cwd === "/") return toast("Open a folder first"); const np = e.dataTransfer.getData("text/x-nova-path"); if (np) { if (FS.parentOf(np) !== cwd) moveInto(np, cwd); return; } if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files, cwd); });
    const onFs = () => { if (w.el.isConnected) draw(); };
    bus.addEventListener("fs", onFs);
    w.onClose = () => { bus.removeEventListener("fs", onFs); return true; };
    w.onKey = (e) => {
      if (document.activeElement.tagName === "INPUT") return;
      if (e.key === "Backspace") { e.preventDefault(); const p = back.pop(); if (p) go(p, true); }
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && (k === "c" || k === "x") && sel) { e.preventDefault(); fileClip = { mode: k === "x" ? "cut" : "copy", paths: [sel.path] }; toast(`${k === "x" ? "Cut" : "Copied"} "${sel.name}"`); }
      if ((e.ctrlKey || e.metaKey) && k === "v") { e.preventDefault(); pasteInto(cwd); }
      if (e.altKey && e.key === "Enter" && sel) { e.preventDefault(); properties(sel.path); }
    };
    go(start || "/Documents", true);
    return w;
  } };

  /* ---- Notepad ---- */
  APPS.notepad = { name: "Notepad", icon: I.notepad, open(path) {
    const w = openWindow({ app: "notepad", title: "Untitled – Notepad", icon: I.notepad, w: 700, h: 480, minW: 340, minH: 220 });
    w.body.classList.add("notepad");
    w.body.innerHTML = `<div class="np-bar"><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><button class="tool txt" data-a="saveas">Save as…</button><span class="sep"></span>
      <button class="tool txt" data-a="find" title="Find and replace (Ctrl+F)">🔍 Find</button><button class="tool txt" data-a="wrap">Word wrap ✓</button><button class="tool txt" data-a="smaller" title="Smaller text">A−</button><button class="tool txt" data-a="bigger" title="Bigger text">A+</button><button class="tool txt" data-a="time" title="Insert time and date (F5)">🕒</button></div>
      <div class="np-find" hidden><input class="txt np-f" placeholder="Find" spellcheck="false"><input class="txt np-r" placeholder="Replace with" spellcheck="false"><label><input type="checkbox" class="np-case"> Match case</label><button class="tool txt" data-f="next">Next</button><button class="tool txt" data-f="prev">Previous</button><button class="tool txt" data-f="rep">Replace</button><button class="tool txt" data-f="all">Replace all</button><span class="np-fc"></span><button class="tool" data-f="close" title="Close">✕</button></div>
      <textarea class="np-text" spellcheck="false"></textarea><div class="np-status"><span class="np-pos">Ln 1, Col 1</span><span class="np-count">0 characters</span></div>`;
    const ta = w.body.querySelector("textarea"), q = (s) => w.body.querySelector(s);
    let file = null, dirty = false, size = store.get("npSize", 15), wrap = store.get("npWrap", true);
    const name = () => file ? FS.nameOf(file) : "Untitled";
    const upd = () => { w.setTitle((dirty ? "*" : "") + name() + " – Notepad"); const v = ta.value, pos = ta.selectionStart, before = v.slice(0, pos); const ln = before.split("\n").length, col = pos - before.lastIndexOf("\n"); q(".np-pos").textContent = `Ln ${ln}, Col ${col}`; q(".np-count").textContent = `${v.length} character${v.length === 1 ? "" : "s"}`; };
    const style = () => { ta.style.fontSize = size + "px"; ta.style.whiteSpace = wrap ? "pre-wrap" : "pre"; ta.style.overflowX = wrap ? "hidden" : "auto"; q('[data-a="wrap"]').textContent = "Word wrap" + (wrap ? " ✓" : ""); };
    async function load(p) { const t = await FS.readText(p); if (t == null) { toast("Couldn't open that file"); return; } file = p; ta.value = t; dirty = false; upd(); ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; }
    async function saveTo(p) { try { await FS.write(p, ta.value, "text/plain"); file = p; dirty = false; upd(); toast("Saved " + FS.nameOf(p)); return true; } catch { toast("Couldn't save (out of space?)"); return false; } }
    async function saveFile() { if (file) return saveTo(file); return saveAs(); }
    async function saveAs() { const p = await fileDialog({ mode: "save", dir: file ? FS.parentOf(file) : "/Documents", name: file ? FS.nameOf(file) : "Untitled.txt" }); return p ? saveTo(p) : false; }
    async function askSave() { if (!dirty) return true; const r = await dialog({ title: "Notepad", message: `Do you want to save changes to ${name()}?`, buttons: [{ label: "Save", value: "save", primary: true }, { label: "Don't save", value: "no" }, { label: "Cancel", value: null }] }); if (r === "save") return saveFile(); return r === "no"; }
    w.body.querySelector(".np-bar").addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      const act = a.dataset.a;
      if (act === "new") { if (await askSave()) { file = null; ta.value = ""; dirty = false; upd(); ta.focus(); } }
      else if (act === "open") { if (await askSave()) { const p = await fileDialog({ mode: "open", dir: file ? FS.parentOf(file) : "/Documents", kinds: ["any"] }); if (p) { const n = await FS.get(p); if (kindOf(n) === "text") load(p); else openPath(p); } } }
      else if (act === "save") saveFile();
      else if (act === "saveas") saveAs();
      else if (act === "wrap") { wrap = !wrap; store.set("npWrap", wrap); style(); }
      else if (act === "smaller") { size = Math.max(10, size - 1); store.set("npSize", size); style(); }
      else if (act === "bigger") { size = Math.min(36, size + 1); store.set("npSize", size); style(); }
      else if (act === "find") openFind();
      else if (act === "time") insertTime();
    });
    const fbar = q(".np-find"), fIn = q(".np-f"), rIn = q(".np-r"), fCase = q(".np-case"), fCount = q(".np-fc");
    function openFind() { fbar.hidden = false; const selTxt = ta.value.slice(ta.selectionStart, ta.selectionEnd); if (selTxt && !selTxt.includes("\n")) fIn.value = selTxt; fIn.focus(); fIn.select(); countHits(); }
    const norm = (t) => fCase.checked ? t : t.toLowerCase();
    function countHits() { const f = fIn.value; if (!f) { fCount.textContent = ""; return; } let n = 0, i = -1; const hay = norm(ta.value), nd = norm(f); while ((i = hay.indexOf(nd, i + 1)) >= 0) n++; fCount.textContent = n ? `${n} found` : "Not found"; }
    function findNext(back) {
      const f = fIn.value; if (!f) return false; const hay = norm(ta.value), nd = norm(f);
      let i = back ? hay.lastIndexOf(nd, Math.max(0, ta.selectionStart - 1)) : hay.indexOf(nd, ta.selectionEnd);
      if (i < 0) i = back ? hay.lastIndexOf(nd) : hay.indexOf(nd);
      if (i < 0) { fCount.textContent = "Not found"; return false; }
      ta.focus(); ta.setSelectionRange(i, i + f.length);
      const line = ta.value.slice(0, i).split("\n").length; ta.scrollTop = Math.max(0, (line - 4) * size * 1.5); upd(); return true;
    }
    function replaceOne() { const f = fIn.value; if (!f) return; const cur = ta.value.slice(ta.selectionStart, ta.selectionEnd); if (norm(cur) === norm(f) && cur.length) { ta.setRangeText(rIn.value, ta.selectionStart, ta.selectionEnd, "end"); dirty = true; upd(); } findNext(); countHits(); }
    function replaceAll() { const f = fIn.value; if (!f) return; const re = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), fCase.checked ? "g" : "gi"); const n = (ta.value.match(re) || []).length; if (!n) return toast("Nothing to replace"); ta.value = ta.value.replace(re, () => rIn.value); dirty = true; upd(); countHits(); toast(`Replaced ${n} time${n > 1 ? "s" : ""}`); }
    function insertTime() { ta.focus(); ta.setRangeText(new Date().toLocaleString(), ta.selectionStart, ta.selectionEnd, "end"); dirty = true; upd(); }
    fbar.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; const f = b.dataset.f; if (f === "next") findNext(); if (f === "prev") findNext(true); if (f === "rep") replaceOne(); if (f === "all") replaceAll(); if (f === "close") { fbar.hidden = true; ta.focus(); } });
    fIn.addEventListener("input", countHits); fCase.addEventListener("change", countHits);
    fIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); findNext(e.shiftKey); } if (e.key === "Escape") { fbar.hidden = true; ta.focus(); } });
    rIn.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); replaceOne(); } if (e.key === "Escape") { fbar.hidden = true; ta.focus(); } });
    ta.addEventListener("input", () => { if (!dirty) { dirty = true; } upd(); });
    ta.addEventListener("keyup", upd); ta.addEventListener("click", upd);
    ta.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (e.shiftKey) saveAs(); else saveFile(); }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "h")) { e.preventDefault(); openFind(); if (e.key.toLowerCase() === "h") setTimeout(() => rIn.focus(), 0); }
      if (e.key === "F3") { e.preventDefault(); findNext(e.shiftKey); }
      if (e.key === "F5") { e.preventDefault(); insertTime(); }
      if (e.key === "Tab") { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText("    ", s, ta.selectionEnd, "end"); dirty = true; upd(); }
    });
    w.onClose = askSave;
    w.onFocus = () => setTimeout(() => { if (focused === w && !$(".modal-layer")) ta.focus({ preventScroll: true }); }, 0);
    style(); upd();
    if (path) load(path); else setTimeout(() => ta.focus(), 50);
    return w;
  } };

  /* ---- Picture viewer ---- */
  APPS.viewer = { name: "Pictures", icon: I.viewer, hidden: true, open(path) {
    const w = openWindow({ app: "viewer", title: "Pictures", icon: I.viewer, w: 760, h: 540, minW: 320, minH: 240 });
    w.body.classList.add("viewer");
    w.body.innerHTML = `<div class="v-stage"><img alt=""></div><div class="v-bar"><button class="tool" data-a="prev" title="Previous">◀</button><span class="v-name"></span><button class="tool" data-a="next" title="Next">▶</button><span class="sep"></span><button class="tool txt" data-a="fit">Fit</button><button class="tool txt" data-a="full">100%</button><span class="sep"></span><button class="tool" data-a="rotl" title="Rotate left">⟲</button><button class="tool" data-a="rotr" title="Rotate right">⟳</button><button class="tool" data-a="flip" title="Flip">⇋</button><select class="txt v-filter" title="Filter"><option value="">No filter</option><option value="grayscale(1)">Black & white</option><option value="sepia(1)">Sepia</option><option value="brightness(1.3)">Brighter</option><option value="contrast(1.5)">More contrast</option><option value="saturate(2)">Vivid</option><option value="invert(1)">Invert</option><option value="hue-rotate(180deg)">Color swap</option><option value="blur(3px)">Blur</option></select><button class="tool txt" data-a="savecopy">💾 Save copy</button><span class="sep"></span><button class="tool txt" data-a="wall">Set as wallpaper</button><button class="tool txt" data-a="dl">Download</button></div>`;
    const img = w.body.querySelector("img"); let url = null, cur = path, list = [], rot = 0, flip = 1;
    const filt = w.body.querySelector(".v-filter");
    const applyFx = () => { img.style.transform = `rotate(${rot}deg) scaleX(${flip})`; img.style.filter = filt.value; };
    filt.addEventListener("change", applyFx);
    async function show(p) {
      const n = await FS.read(p); if (!n) return; cur = p;
      if (url) URL.revokeObjectURL(url);
      const blob = typeof n.data === "string" ? new Blob([n.data], { type: n.mime || "image/svg+xml" }) : n.data;
      url = URL.createObjectURL(blob); img.src = url;
      w.setTitle(n.name + " – Pictures"); w.body.querySelector(".v-name").textContent = n.name; rot = 0; flip = 1; filt.value = ""; applyFx(); addRecent(p);
      list = (await FS.list(FS.parentOf(p))).filter((x) => kindOf(x) === "image").map((x) => x.path);
    }
    w.body.querySelector(".v-bar").addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return; const i = list.indexOf(cur);
      if (a.dataset.a === "prev" && list.length) show(list[(i - 1 + list.length) % list.length]);
      if (a.dataset.a === "next" && list.length) show(list[(i + 1) % list.length]);
      if (a.dataset.a === "fit") img.classList.remove("full");
      if (a.dataset.a === "full") img.classList.add("full");
      if (a.dataset.a === "dl") downloadNode(await FS.read(cur));
      if (a.dataset.a === "rotl") { rot -= 90; applyFx(); }
      if (a.dataset.a === "rotr") { rot += 90; applyFx(); }
      if (a.dataset.a === "flip") { flip *= -1; applyFx(); }
      if (a.dataset.a === "savecopy") {
        const iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
        const side = Math.abs(rot % 180) === 90, c = document.createElement("canvas"); c.width = side ? ih : iw; c.height = side ? iw : ih;
        const g = c.getContext("2d"); g.filter = filt.value || "none"; g.translate(c.width / 2, c.height / 2); g.rotate(rot * Math.PI / 180); g.scale(flip, 1); g.drawImage(img, -iw / 2, -ih / 2);
        const blob = await new Promise((r) => c.toBlob(r, "image/png"));
        const np = await FS.unique(FS.parentOf(cur), FS.nameOf(cur).replace(/\.[^.]+$/, "") + " (edited).png");
        await FS.write(np, blob, "image/png"); toast("Saved " + FS.nameOf(np)); show(np);
      }
      if (a.dataset.a === "wall") { const n = await FS.read(cur); setCustomWallpaper(typeof n.data === "string" ? new Blob([n.data], { type: "image/svg+xml" }) : n.data); }
    });
    w.onKey = (e) => { if (e.key === "ArrowLeft") w.body.querySelector('[data-a="prev"]').click(); if (e.key === "ArrowRight") w.body.querySelector('[data-a="next"]').click(); };
    w.onClose = () => { if (url) URL.revokeObjectURL(url); return true; };
    show(path);
    return w;
  } };

  /* ---- Calculator ---- */
  APPS.calculator = { name: "Calculator", icon: I.calculator, open() {
    const w = openWindow({ app: "calculator", title: "Calculator", icon: I.calculator, w: 330, h: 500, resizable: false });
    w.body.classList.add("calc");
    const keys = [["%", "pct"], ["CE", "ce"], ["C", "c"], ["⌫", "bs"], ["¹⁄ₓ", "inv"], ["x²", "sq"], ["√x", "sqrt"], ["÷", "/"], ["7"], ["8"], ["9"], ["×", "*"], ["4"], ["5"], ["6"], ["−", "-"], ["1"], ["2"], ["3"], ["+", "+"], ["±", "neg"], ["0"], ["."], ["=", "="]];
    const sciKeys = [["sin", "sin"], ["cos", "cos"], ["tan", "tan"], ["xʸ", "^"], ["ln", "ln"], ["log", "log"], ["n!", "fact"], ["|x|", "abs"], ["π", "pi"], ["e", "e"], ["10ˣ", "pow10"], ["x³", "cube"]];
    w.body.innerHTML = `<div class="c-mode"><button class="tool txt c-sci-t">🧪 Scientific</button><span class="c-deg">DEG</span></div><div class="c-disp"><div class="c-hist"></div><div class="c-val">0</div></div><div class="c-sci" hidden>${sciKeys.map(([l, k]) => `<button class="c-k" data-k="${k}">${l}</button>`).join("")}</div><div class="c-keys">${keys.map(([l, k]) => `<button class="c-k ${/^\d$/.test(l) || l === "." ? "num" : ""} ${k === "=" ? "eq" : ""}" data-k="${k || l}">${l}</button>`).join("")}</div>`;
    let cur = "0", acc = null, op = null, fresh = true, histTxt = "";
    const sym = { "/": "÷", "*": "×", "-": "−", "+": "+", "^": "^" };
    const rad = (x) => x * Math.PI / 180;
    const fact = (n) => { if (n < 0 || n !== Math.floor(n) || n > 170) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
    w.body.querySelector(".c-sci-t").addEventListener("click", () => { const sc = w.body.querySelector(".c-sci"); sc.hidden = !sc.hidden; w.body.querySelector(".c-sci-t").classList.toggle("on", !sc.hidden); w.el.style.height = (w.el.offsetHeight + (sc.hidden ? -150 : 150)) + "px"; });
    const fmt = (n) => { if (!isFinite(n)) return "Can't divide by zero"; const s = String(+n.toPrecision(14)); return s.length > 16 ? n.toExponential(8) : s; };
    const show = () => { const v = w.body.querySelector(".c-val"); v.textContent = cur; v.style.fontSize = cur.length > 12 ? "26px" : cur.length > 9 ? "34px" : ""; w.body.querySelector(".c-hist").textContent = histTxt; };
    const calc = (a, b, o) => o === "+" ? a + b : o === "-" ? a - b : o === "*" ? a * b : o === "/" ? a / b : o === "^" ? Math.pow(a, b) : b;
    function press(k) {
      if (isNaN(+cur)) { cur = "0"; fresh = true; acc = null; op = null; histTxt = ""; }
      if (/^\d$/.test(k)) { cur = fresh || cur === "0" ? k : cur.length < 16 ? cur + k : cur; fresh = false; }
      else if (k === ".") { if (fresh) { cur = "0."; fresh = false; } else if (!cur.includes(".")) cur += "."; }
      else if (["sin", "cos", "tan", "ln", "log", "fact", "abs", "pow10", "cube"].includes(k)) {
        const x = +cur, f = { sin: () => Math.sin(rad(x)), cos: () => Math.cos(rad(x)), tan: () => Math.abs(Math.cos(rad(x))) < 1e-12 ? NaN : Math.tan(rad(x)), ln: () => x <= 0 ? NaN : Math.log(x), log: () => x <= 0 ? NaN : Math.log10(x), fact: () => fact(x), abs: () => Math.abs(x), pow10: () => Math.pow(10, x), cube: () => x ** 3 }[k]();
        histTxt = `${k === "fact" ? cur + "!" : k === "cube" ? "cube(" + cur + ")" : k === "pow10" ? "10^" + cur : k + "(" + cur + ")"}`; cur = isNaN(f) ? "Invalid input" : fmt(Math.abs(f) < 1e-14 ? 0 : f); fresh = true;
      }
      else if (k === "pi" || k === "e") { cur = fmt(k === "pi" ? Math.PI : Math.E); fresh = true; }
      else if ("+-*/^".includes(k)) { if (op && !fresh) { acc = calc(acc, +cur, op); cur = fmt(acc); } else if (acc === null || !op || !fresh) acc = +cur; op = k; fresh = true; histTxt = fmt(acc) + " " + sym[k]; }
      else if (k === "=") { if (op) { const b = +cur; histTxt = fmt(acc) + " " + sym[op] + " " + fmt(b) + " ="; acc = calc(acc, b, op); cur = fmt(acc); op = null; acc = null; fresh = true; } }
      else if (k === "c") { cur = "0"; acc = null; op = null; fresh = true; histTxt = ""; }
      else if (k === "ce") { cur = "0"; fresh = true; }
      else if (k === "bs") { if (!fresh) cur = cur.length > 1 ? cur.slice(0, -1) : "0"; if (cur === "-") cur = "0"; }
      else if (k === "neg") { if (cur !== "0") cur = cur.startsWith("-") ? cur.slice(1) : "-" + cur; }
      else if (k === "pct") { cur = fmt(acc !== null ? acc * (+cur) / 100 : +cur / 100); fresh = true; }
      else if (k === "inv") { histTxt = `1/(${cur})`; cur = fmt(1 / +cur); fresh = true; }
      else if (k === "sq") { histTxt = `sqr(${cur})`; cur = fmt((+cur) ** 2); fresh = true; }
      else if (k === "sqrt") { histTxt = `√(${cur})`; cur = +cur < 0 ? "Invalid input" : fmt(Math.sqrt(+cur)); fresh = true; }
      show();
    }
    w.body.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) press(b.dataset.k); });
    w.onKey = (e) => {
      const map = { Enter: "=", "=": "=", Backspace: "bs", Escape: "c", Delete: "ce", "%": "pct", "*": "*", x: "*", "/": "/", "+": "+", "-": "-", ".": ".", ",": ".", "^": "^", "!": "fact", p: "pi" };
      const k = /^\d$/.test(e.key) ? e.key : map[e.key];
      if (k) { e.preventDefault(); press(k); const b = w.body.querySelector(`[data-k="${CSS.escape(k)}"]`); if (b) { b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 100); } }
    };
    show();
    return w;
  } };

  /* ---- Terminal ---- */
  APPS.terminal = { name: "Terminal", icon: I.terminal, open() {
    const w = openWindow({ app: "terminal", title: "Terminal", icon: I.terminal, w: 720, h: 440, minW: 360, minH: 200 });
    w.body.classList.add("term");
    w.body.innerHTML = `<div class="t-out"></div><div class="t-line"><span class="t-prompt"></span><input class="t-in" spellcheck="false" autocomplete="off"></div>`;
    const out = w.body.querySelector(".t-out"), inp = w.body.querySelector(".t-in"), prompt = w.body.querySelector(".t-prompt");
    let cwd = "/", hist = store.get("termHist", []), hi = hist.length, busy = false;
    const user = () => (S.user || "user").toLowerCase().replace(/[^a-z0-9]/g, "") || "user";
    const pp = () => (cwd === "/" ? "~" : "~" + cwd);
    const setPrompt = () => { prompt.textContent = `${user()}@nova:${pp()}$ `; };
    const print = (t, cls) => { const d = el("div", cls || ""); d.textContent = t; out.appendChild(d); w.body.scrollTop = w.body.scrollHeight; };
    const printHtml = (h) => { const d = el("div", "", h); out.appendChild(d); w.body.scrollTop = w.body.scrollHeight; };
    const resolve = (p) => !p || p === "~" ? "/" : FS.norm(p.startsWith("~") ? p.slice(1) : p.startsWith("/") ? p : cwd + "/" + p);
    const appNames = { browser: "browser", nova: "browser", files: "files", explorer: "files", notepad: "notepad", calc: "calculator", calculator: "calculator", clock: "clock", settings: "settings", games: "games", terminal: "terminal", paint: "paint", music: "music", weather: "weather", calendar: "calendar", chat: "chat", notes: "notes", taskmgr: "taskmgr", recycle: "recycle", trash: "recycle" };
    const C = {
      help: () => print(`Nova OS terminal — commands:
  ls [folder]        list files            cd <folder>      change folder
  pwd                show current folder   cat <file>       show a text file
  echo <text>        print text (use > file.txt to save it)
  mkdir <name>       make a folder         touch <file>     make an empty file
  rm [-r] <path>     delete                mv <from> <to>   move / rename
  cp <from> <to>     copy                  open <app|file>  open an app or file
  browse <website>   open Nova Browser     calc <math>      do math, e.g. calc 12*(3+4)
  theme <modern|dark|xp|retro|neon>        date, whoami, neofetch, history, clear, exit
  tree [folder]      folder tree           find <name>      search all files
  grep <text> <file> lines containing text wc <file>        count lines/words
  head <file> [n]    first lines           weather          weather for your city
  color <green|amber|white|blue|pink>      history -c       clear history
  fun: cowsay <text>, fortune, joke, rps <rock|paper|scissors>, matrix, flip, roll`),
      clear: () => { out.textContent = ""; },
      cls: () => { out.textContent = ""; },
      pwd: () => print(cwd),
      whoami: () => print(user()),
      hostname: () => print("nova"),
      date: () => print(new Date().toString()),
      echo: async (args, raw) => {
        const m = raw.match(/^(.*?)\s*(>>?)\s*(\S+)\s*$/);
        if (m) { const p = resolve(m[3]); const prev = m[2] === ">>" ? (await FS.readText(p)) || "" : ""; await FS.write(p, prev + m[1].replace(/^["']|["']$/g, "") + "\n"); }
        else print(raw.replace(/^["']|["']$/g, ""));
      },
      ls: async (args) => {
        const p = resolve(args.filter((a) => !a.startsWith("-"))[0] || cwd); const n = await FS.get(p);
        if (!n) return print(`ls: ${args[0]}: no such file or folder`, "err");
        if (n.type === "file") return print(n.name);
        const items = await FS.list(p);
        if (!items.length) return print("(empty)", "dim");
        printHtml(items.map((it) => it.type === "dir" ? `<span class="t-dir">${esc(it.name)}/</span>` : `<span>${esc(it.name)}</span>`).join("&nbsp;&nbsp;&nbsp;"));
      },
      dir: (a) => C.ls(a),
      cd: async (args) => { const p = resolve(args[0]); const n = await FS.get(p); if (!n || n.type !== "dir") return print(`cd: ${args[0]}: no such folder`, "err"); cwd = p; },
      cat: async (args) => { if (!args[0]) return print("usage: cat <file>", "err"); const p = resolve(args[0]); const n = await FS.get(p); if (!n || n.type !== "file") return print(`cat: ${args[0]}: no such file`, "err"); if (kindOf(n) !== "text") return print("cat: that's not a text file (try: open " + args[0] + ")", "err"); print(await FS.readText(p)); },
      type: (a) => C.cat(a),
      mkdir: async (args) => { if (!args[0]) return print("usage: mkdir <name>", "err"); for (const a of args) await FS.mkdir(resolve(a)); },
      touch: async (args) => { if (!args[0]) return print("usage: touch <file>", "err"); for (const a of args) { const p = resolve(a); if (!(await FS.get(p))) await FS.write(p, ""); } },
      rm: async (args) => {
        const rec = args.includes("-r") || args.includes("-rf"); const targets = args.filter((a) => !a.startsWith("-"));
        if (!targets.length) return print("usage: rm [-r] <path>", "err");
        for (const a of targets) { const p = resolve(a); const n = await FS.get(p); if (!n || p === "/") { print(`rm: ${a}: no such file`, "err"); continue; } if (n.type === "dir" && !rec) { print(`rm: ${a} is a folder (use rm -r)`, "err"); continue; } await FS.trash(p); print(`moved ${n.name} to the Recycle Bin`, "dim"); }
      },
      del: (a) => C.rm(a),
      mv: async (args) => { if (args.length < 2) return print("usage: mv <from> <to>", "err"); let to = resolve(args[1]); const tn = await FS.get(to); if (tn && tn.type === "dir") to = FS.join(to, FS.nameOf(resolve(args[0]))); try { await FS.move(resolve(args[0]), to); } catch (e) { print("mv: " + e.message, "err"); } },
      cp: async (args) => { if (args.length < 2) return print("usage: cp <from> <to>", "err"); let to = resolve(args[1]); const tn = await FS.get(to); if (tn && tn.type === "dir") to = FS.join(to, FS.nameOf(resolve(args[0]))); try { await FS.copy(resolve(args[0]), to); } catch (e) { print("cp: " + e.message, "err"); } },
      open: async (args) => {
        if (!args[0]) return print("usage: open <app or file>  (apps: browser, files, notepad, calc, clock, settings, games)", "err");
        const a = appNames[args[0].toLowerCase()]; if (a) { launch(a); return print("Opening " + APPS[a].name + "…", "dim"); }
        const p = resolve(args.join(" ")); if (await FS.get(p)) { openPath(p); return; } print(`open: ${args[0]}: not an app or file`, "err");
      },
      start: (a) => C.open(a),
      browse: (args) => { launch("browser", args.join(" ") || undefined); print("Opening Nova Browser…", "dim"); },
      calc: (args) => { const ex = args.join("").replace(/x/gi, "*").replace(/\^/g, "**"); if (!/^[\d+\-*/().%\s*]+$/.test(ex)) return print("calc: only numbers and + - * / ^ ( ) please", "err"); try { const v = Function(`"use strict";return (${ex})`)(); print(String(+(+v).toPrecision(14))); } catch { print("calc: that math doesn't make sense", "err"); } },
      theme: (args) => { const m = { modern: "modern", light: "modern", dark: "modern-dark", xp: "xp", retro: "retro", "98": "retro", neon: "neon" }[(args[0] || "").toLowerCase()]; if (!m) return print("usage: theme <modern|dark|xp|retro|neon>", "err"); S.theme = m; save(); applyTheme(); print("Theme changed.", "dim"); },
      history: (args) => { if (args[0] === "-c") { hist = []; hi = 0; store.set("termHist", hist); return print("history cleared", "dim"); } print(hist.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n") || "(no history)"); },
      exit: () => w.close(),
      neofetch: async () => {
        const used = await FS.usage();
        printHtml(`<pre class="t-neo"><span class="t-a">    ▄▄▄▄   ▄▄▄▄ </span>   <b>${esc(user())}@nova</b>
<span class="t-a">    ████   ████ </span>   ---------------
<span class="t-b">    ████   ████ </span>   <span class="t-a">OS:</span> Nova OS 1.4
<span class="t-b">               </span>   <span class="t-a">Theme:</span> ${esc((THEMES.find((x) => x[0] === S.theme) || [0, ""])[1])}
<span class="t-c">    ████   ████ </span>   <span class="t-a">Browser:</span> Nova Browser (Scramjet)
<span class="t-c">    ████   ████ </span>   <span class="t-a">Shell:</span> novash
<span class="t-d">    ▀▀▀▀   ▀▀▀▀ </span>   <span class="t-a">Storage used:</span> ${fmtSize(used)}
                    <span class="t-a">Uptime:</span> ${Math.round(performance.now() / 60000)} min
                    <span class="t-a">Windows open:</span> ${wins.length}</pre>`);
      },
      cowsay: (args) => { const t = args.join(" ") || "Moo!"; const line = "-".repeat(t.length + 2); print(` ${line.replace(/-/g, "_")}\n< ${t} >\n ${line}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||`); },
      tree: async (args) => {
        const root = resolve(args[0] || cwd); const n = await FS.get(root); if (!n || n.type !== "dir") return print("tree: no such folder", "err");
        const lines = [root === "/" ? "~" : FS.nameOf(root) + "/"]; let count = 0;
        const walk = async (p, pre) => { const items = await FS.list(p); for (let i = 0; i < items.length && count < 300; i++) { const it = items[i], last = i === items.length - 1; count++; lines.push(pre + (last ? "└── " : "├── ") + it.name + (it.type === "dir" ? "/" : "")); if (it.type === "dir") await walk(it.path, pre + (last ? "    " : "│   ")); } };
        await walk(root, ""); print(lines.join("\n"));
      },
      find: async (args) => { if (!args[0]) return print("usage: find <name>", "err"); const q = args.join(" ").toLowerCase(); const hits = (await FS.all()).filter((f) => !f.path.startsWith("/.") && f.name.toLowerCase().includes(q)); print(hits.length ? hits.map((f) => f.path + (f.type === "dir" ? "/" : "")).join("\n") : "nothing found", hits.length ? "" : "dim"); },
      grep: async (args) => { if (args.length < 2) return print("usage: grep <text> <file>", "err"); const t = await FS.readText(resolve(args[args.length - 1])); if (t == null) return print("grep: no such file", "err"); const needle = args.slice(0, -1).join(" ").toLowerCase(); const lines = t.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => l.toLowerCase().includes(needle)); print(lines.length ? lines.map(([i, l]) => `${i}: ${l}`).join("\n") : "(no matches)", lines.length ? "" : "dim"); },
      wc: async (args) => { const t = await FS.readText(resolve(args[0] || "")); if (t == null) return print("usage: wc <file>", "err"); print(`${t.split("\n").length} lines, ${(t.match(/\S+/g) || []).length} words, ${t.length} characters`); },
      head: async (args) => { const t = await FS.readText(resolve(args[0] || "")); if (t == null) return print("usage: head <file> [lines]", "err"); print(t.split("\n").slice(0, +args[1] || 10).join("\n")); },
      weather: async () => { if (!NOS.weather) return print("weather: not available", "err"); if (!S.wx) return print("Set your city in the Weather app first.", "dim"); const d = await NOS.weather(); if (!d) return print("weather: couldn't reach the weather service", "err"); const deg = S.units === "c" ? "°C" : "°F"; print(`${S.wx.name}: ${Math.round(d.current.temperature_2m)}${deg}, ${NOS.wxText(d.current.weather_code)} · high ${Math.round(d.daily.temperature_2m_max[0])}°, low ${Math.round(d.daily.temperature_2m_min[0])}°`); },
      color: (args) => { const c = (args[0] || "").toLowerCase(); const ok = ["green", "amber", "white", "blue", "pink"]; if (!ok.includes(c)) return print("usage: color <" + ok.join("|") + ">", "err"); ok.forEach((k) => w.body.classList.remove("tc-" + k)); w.body.classList.add("tc-" + c); store.set("termColor", c); },
      joke: () => print(["Why did the computer go to the doctor? It had a virus! 🤒", "Why was the math book sad? It had too many problems.", "What do you call a computer that sings? A Dell. 🎤", "Why did the robot go on vacation? To recharge its batteries. 🔋", "How does a computer get drunk? It takes screenshots.", "Why don't keyboards sleep? Because they have two shifts.", "What's a computer's favorite snack? Microchips! 🍟", "Why did the PowerPoint presentation cross the road? To get to the other slide."][Math.floor(Math.random() * 8)]),
      rps: (args) => { const opts = ["rock", "paper", "scissors"], me = (args[0] || "").toLowerCase(); if (!opts.includes(me)) return print("usage: rps <rock|paper|scissors>", "err"); const cpu = opts[Math.floor(Math.random() * 3)], em = { rock: "🪨", paper: "📄", scissors: "✂️" }; const res = me === cpu ? "It's a tie!" : (opts.indexOf(me) - opts.indexOf(cpu) + 3) % 3 === 1 ? "You win! 🎉" : "I win! 😎"; print(`You: ${em[me]}  Me: ${em[cpu]}  →  ${res}`); },
      roll: (args) => { const n = Math.max(2, Math.min(1000, +args[0] || 6)); print(`🎲 You rolled ${1 + Math.floor(Math.random() * n)} (1–${n})`); },
      fortune: () => print(["You will find a bug. Then you will fix it. 🐛", "Today is a great day to make something new.", "The best way to predict the future is to build it.", "A clean desktop is a happy desktop.", "Error 404: fortune not found. Just kidding.", "Have you tried turning it off and on again?", "Somewhere, a semicolon is missing."][Math.floor(Math.random() * 7)]),
      flip: () => print(Math.random() < 0.5 ? "🪙 Heads!" : "🪙 Tails!"),
      matrix: () => new Promise((res) => {
        busy = true; const cv = el("canvas", "t-matrix"); cv.width = w.body.clientWidth; cv.height = 180; out.appendChild(cv);
        const g = cv.getContext("2d"), cols = Math.floor(cv.width / 12), drops = Array(cols).fill(0).map(() => Math.random() * -20); let n = 0;
        const iv = setInterval(() => { g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#39ff88"; g.font = "12px monospace"; drops.forEach((d, i) => { g.fillText(String.fromCharCode(0x30a0 + Math.random() * 96), i * 12, d * 12); drops[i] = d * 12 > cv.height && Math.random() > 0.95 ? 0 : d + 1; }); if (++n > 90) { clearInterval(iv); busy = false; res(); } }, 40);
        w.body.scrollTop = w.body.scrollHeight;
      }),
    };
    async function run(line) {
      print(prompt.textContent + line, "t-echo");
      const raw = line.trim(); if (!raw) return;
      hist.push(raw); if (hist.length > 200) hist = hist.slice(-200); store.set("termHist", hist); hi = hist.length;
      const parts = raw.match(/"[^"]*"|'[^']*'|\S+/g) || [];
      const cmd = parts[0].toLowerCase(), args = parts.slice(1).map((a) => a.replace(/^["']|["']$/g, ""));
      const rest = raw.slice(parts[0].length).trim();
      if (C[cmd]) { try { await C[cmd](args, rest); } catch (e) { print("error: " + e.message, "err"); } }
      else if (appNames[cmd]) { launch(appNames[cmd]); }
      else print(`${cmd}: command not found. Type "help" to see the commands.`, "err");
    }
    inp.addEventListener("keydown", async (e) => {
      if (e.key === "Enter") { if (busy) return; const v = inp.value; inp.value = ""; inp.disabled = true; await run(v); inp.disabled = false; setPrompt(); inp.focus(); w.body.scrollTop = w.body.scrollHeight; }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (hi > 0) { hi--; inp.value = hist[hi]; } }
      else if (e.key === "ArrowDown") { e.preventDefault(); if (hi < hist.length - 1) { hi++; inp.value = hist[hi]; } else { hi = hist.length; inp.value = ""; } }
      else if (e.key === "Tab") {
        e.preventDefault(); const parts = inp.value.split(" "); const last = parts.pop();
        if (!parts.length) { const m = Object.keys(C).filter((c) => c.startsWith(last)); if (m.length === 1) inp.value = m[0] + " "; else if (m.length) print(m.join("  "), "dim"); return; }
        const slash = last.lastIndexOf("/"), dirPart = slash >= 0 ? last.slice(0, slash + 1) : "", base = slash >= 0 ? last.slice(slash + 1) : last;
        const items = (await FS.list(resolve(dirPart || "."))).filter((x) => x.name.toLowerCase().startsWith(base.toLowerCase()));
        if (items.length === 1) { const nm = items[0].name.includes(" ") ? `"${dirPart}${items[0].name}"` : dirPart + items[0].name; inp.value = [...parts, nm + (items[0].type === "dir" ? "/" : "")].join(" "); }
        else if (items.length) print(items.map((x) => x.name).join("  "), "dim");
      }
      else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); out.textContent = ""; }
    });
    w.body.addEventListener("mouseup", () => { if (!window.getSelection().toString()) inp.focus(); });
    w.onFocus = () => setTimeout(() => { if (focused === w) inp.focus({ preventScroll: true }); }, 0);
    if (store.get("termColor", null)) w.body.classList.add("tc-" + store.get("termColor"));
    print(`Nova OS terminal — type "help" to see what you can do.`, "dim");
    setPrompt(); setTimeout(() => inp.focus(), 50);
    return w;
  } };

  /* ---- Clock (clock, alarm, timer, stopwatch) ---- */
  let alarms = store.get("alarms", []);
  const timerState = { end: 0, left: 0, running: false, total: 0 };
  setInterval(() => {
    const now = new Date(), hm = now.getHours() * 60 + now.getMinutes();
    for (const a of alarms) { if (a.on && a.min === hm && a.last !== now.toDateString() + hm) { a.last = now.toDateString() + hm; store.set("alarms", alarms); toast(a.label || "Alarm", "⏰ " + timeStr(now)); beep(6); } }
    if (timerState.running && Date.now() >= timerState.end) { timerState.running = false; timerState.left = 0; toast("Your timer is done!", "⏲️ Timer"); beep(5); emit("timer"); }
  }, 1000);
  APPS.clock = { name: "Clock", icon: I.clock, single: true, open(tab) {
    const w = openWindow({ app: "clock", title: "Clock", icon: I.clock, w: 560, h: 460, minW: 380, minH: 340 });
    w.body.classList.add("clockapp");
    w.body.innerHTML = `<div class="ck-tabs"><button data-t="clock" class="on">🕒 Clock</button><button data-t="alarm">⏰ Alarm</button><button data-t="timer">⏲️ Timer</button><button data-t="sw">⏱️ Stopwatch</button></div><div class="ck-page"></div>`;
    const page = w.body.querySelector(".ck-page");
    let iv = null, swStart = 0, swAcc = 0, swRun = false, laps = [];
    const pad = (n) => String(n).padStart(2, "0");
    function show(t) {
      clearInterval(iv); $$(".ck-tabs button", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === t)); page.textContent = "";
      if (t === "clock") {
        page.innerHTML = `<div class="ck-big"></div><div class="ck-date"></div><div class="ck-world"></div>`;
        const zones = [["New York", "America/New_York"], ["London", "Europe/London"], ["Tokyo", "Asia/Tokyo"], ["Sydney", "Australia/Sydney"]];
        const tick = () => { const d = new Date(); page.querySelector(".ck-big").textContent = timeStr(d, true); page.querySelector(".ck-date").textContent = d.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" });
          page.querySelector(".ck-world").innerHTML = zones.map(([n, z]) => `<div><b>${n}</b><span>${d.toLocaleTimeString([], { timeZone: z, hour: "numeric", minute: "2-digit", hour12: !S.use24 })}</span></div>`).join(""); };
        tick(); iv = setInterval(tick, 1000);
      } else if (t === "alarm") {
        page.innerHTML = `<form class="ck-add"><input type="time" required value="07:00"><input class="ck-label" placeholder="Label (optional)" maxlength="40"><button class="btn primary">Add alarm</button></form><div class="ck-list"></div><p class="ck-note">Alarms ring while Nova OS is open.</p>`;
        const draw = () => { const l = page.querySelector(".ck-list"); l.textContent = ""; if (!alarms.length) l.appendChild(el("div", "ck-empty", "No alarms yet"));
          alarms.forEach((a, i) => { const r = el("div", "ck-alarm", `<span class="ck-at">${timeStr(new Date(2000, 0, 1, Math.floor(a.min / 60), a.min % 60))}</span><span class="ck-al">${esc(a.label || "Alarm")}</span><label class="switch"><input type="checkbox" ${a.on ? "checked" : ""}><span></span></label><button class="tool" title="Delete">${I.close}</button>`);
            r.querySelector("input").addEventListener("change", (e) => { a.on = e.target.checked; store.set("alarms", alarms); }); r.querySelector("button").addEventListener("click", () => { alarms.splice(i, 1); store.set("alarms", alarms); draw(); }); l.appendChild(r); }); };
        page.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const [h, m] = e.target[0].value.split(":").map(Number); alarms.push({ min: h * 60 + m, label: e.target[1].value.trim(), on: true }); store.set("alarms", alarms); draw(); toast("Alarm set for " + timeStr(new Date(2000, 0, 1, h, m))); });
        draw();
      } else if (t === "timer") {
        page.innerHTML = `<div class="ck-big ck-timer">00:05:00</div><div class="ck-set"><label>h <input type="number" min="0" max="23" value="0" data-u="h"></label><label>m <input type="number" min="0" max="59" value="5" data-u="m"></label><label>s <input type="number" min="0" max="59" value="0" data-u="s"></label></div>
          <div class="ck-presets">${[1, 3, 5, 10, 15, 30].map((m) => `<button class="btn" data-p="${m}">${m} min</button>`).join("")}</div><div class="ck-btns"><button class="btn primary" data-a="start">Start</button><button class="btn" data-a="reset">Reset</button></div>`;
        const disp = page.querySelector(".ck-timer"), inputs = $$("input", page);
        const secsFromInputs = () => (+inputs[0].value || 0) * 3600 + (+inputs[1].value || 0) * 60 + (+inputs[2].value || 0);
        const fmtT = (s) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
        const tick = () => { const left = timerState.running ? Math.max(0, Math.ceil((timerState.end - Date.now()) / 1000)) : timerState.left || secsFromInputs(); disp.textContent = fmtT(left); page.querySelector('[data-a="start"]').textContent = timerState.running ? "Pause" : timerState.left ? "Resume" : "Start"; disp.classList.toggle("run", timerState.running); };
        inputs.forEach((i) => i.addEventListener("input", () => { if (!timerState.running) { timerState.left = 0; tick(); } }));
        page.querySelector(".ck-presets").addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (!b) return; timerState.running = false; timerState.left = 0; inputs[0].value = 0; inputs[1].value = b.dataset.p; inputs[2].value = 0; tick(); });
        page.querySelector('[data-a="start"]').addEventListener("click", () => {
          if (timerState.running) { timerState.left = Math.max(0, Math.ceil((timerState.end - Date.now()) / 1000)); timerState.running = false; }
          else { const s = timerState.left || secsFromInputs(); if (!s) return; timerState.end = Date.now() + s * 1000; timerState.running = true; timerState.left = 0; }
          tick();
        });
        page.querySelector('[data-a="reset"]').addEventListener("click", () => { timerState.running = false; timerState.left = 0; tick(); });
        tick(); iv = setInterval(tick, 250);
      } else {
        page.innerHTML = `<div class="ck-big ck-sw">00:00.00</div><div class="ck-btns"><button class="btn primary" data-a="go">Start</button><button class="btn" data-a="lap">Lap</button><button class="btn" data-a="reset">Reset</button></div><div class="ck-laps"></div>`;
        const disp = page.querySelector(".ck-sw");
        const el2 = () => swAcc + (swRun ? Date.now() - swStart : 0);
        const fmtS = (ms) => `${Math.floor(ms / 3600000) ? Math.floor(ms / 3600000) + ":" : ""}${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(Math.floor(ms / 10) % 100)}`;
        const drawLaps = () => { page.querySelector(".ck-laps").innerHTML = laps.map((l, i) => `<div><span>Lap ${laps.length - i}</span><span>${fmtS(l)}</span></div>`).join(""); };
        const tick = () => { disp.textContent = fmtS(el2()); page.querySelector('[data-a="go"]').textContent = swRun ? "Stop" : swAcc ? "Resume" : "Start"; };
        page.querySelector('[data-a="go"]').addEventListener("click", () => { if (swRun) { swAcc += Date.now() - swStart; swRun = false; } else { swStart = Date.now(); swRun = true; } tick(); });
        page.querySelector('[data-a="lap"]').addEventListener("click", () => { if (swRun || swAcc) { laps.unshift(el2()); drawLaps(); } });
        page.querySelector('[data-a="reset"]').addEventListener("click", () => { swRun = false; swAcc = 0; laps = []; drawLaps(); tick(); });
        drawLaps(); tick(); iv = setInterval(tick, 50);
      }
    }
    w.body.querySelector(".ck-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) show(b.dataset.t); });
    const onTimer = () => { if (w.el.isConnected) show("timer"); };
    bus.addEventListener("timer", onTimer);
    w.onClose = () => { clearInterval(iv); bus.removeEventListener("timer", onTimer); return true; };
    APPS.clock.reuse = (win, t) => { if (t) show(t); };
    show(tab || "clock");
    return w;
  } };

  /* ---- Recycle Bin ---- */
  APPS.recycle = { name: "Recycle Bin", icon: I.recycle, single: true, open() {
    const w = openWindow({ app: "recycle", title: "Recycle Bin", icon: I.recycle, w: 720, h: 460, minW: 420, minH: 260 });
    w.body.classList.add("recycle");
    w.body.innerHTML = `<div class="f-bar"><button class="tool txt" data-a="restore">↩️ Restore</button><button class="tool txt" data-a="delete">❌ Delete forever</button><span class="sep"></span><button class="tool txt" data-a="restoreall">Restore all</button><button class="tool txt" data-a="empty">🗑️ Empty Recycle Bin</button></div>
      <div class="rb-list"></div><div class="f-status"></div>`;
    const list = w.body.querySelector(".rb-list"); let sel = null;
    async function draw() {
      const items = await FS.listTrash(); list.textContent = ""; sel = null;
      if (!items.length) list.appendChild(el("div", "f-empty", "The Recycle Bin is empty"));
      list.insertAdjacentHTML("afterbegin", items.length ? `<div class="rb-row rb-head"><span></span><span>Name</span><span>Was in</span><span>Deleted</span></div>` : "");
      for (const it of items) {
        const row = el("button", "rb-row", `<span class="ic">${iconFor(Object.assign({}, it, { name: it.origName || it.name }))}</span><span>${esc(it.origName || it.name)}</span><span>${esc(FS.parentOf(it.orig || "/") || "/")}</span><span>${new Date(it.deleted || it.mtime).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>`);
        row.addEventListener("click", () => { $$(".rb-row.sel", list).forEach((x) => x.classList.remove("sel")); row.classList.add("sel"); sel = it; });
        row.addEventListener("dblclick", () => restoreOne(it));
        row.addEventListener("contextmenu", (e) => { e.preventDefault(); row.click(); menu([{ label: "Restore", act: () => restoreOne(it) }, { label: "Delete forever", act: () => killOne(it) }], e.clientX, e.clientY); });
        list.appendChild(row);
      }
      w.body.querySelector(".f-status").textContent = `${items.length} item${items.length === 1 ? "" : "s"}`;
    }
    async function restoreOne(it) { const p = await FS.restore(it.path); if (p) toast(`Restored to ${FS.parentOf(p)}`); }
    async function killOne(it) { if (await confirmBox(`Delete "${it.origName}" forever? This can't be undone.`, "Delete")) await FS.remove(it.path); }
    w.body.querySelector(".f-bar").addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "restore") { if (sel) restoreOne(sel); else toast("Pick something to restore first"); }
      if (a.dataset.a === "delete") { if (sel) killOne(sel); else toast("Pick something first"); }
      if (a.dataset.a === "restoreall") { for (const it of await FS.listTrash()) await FS.restore(it.path); }
      if (a.dataset.a === "empty") { const n = (await FS.listTrash()).length; if (!n) return toast("The Recycle Bin is already empty"); if (await confirmBox(`Permanently delete ${n} item${n === 1 ? "" : "s"}?`, "Empty")) { await FS.emptyTrash(); sound("trash"); } }
    });
    const onFs = (e) => { if (w.el.isConnected && (!e.detail || e.detail === "/.Trash")) draw(); };
    bus.addEventListener("fs", onFs);
    w.onClose = () => { bus.removeEventListener("fs", onFs); return true; };
    draw(); return w;
  } };

  /* ---- Settings ---- */
  async function hashPass(p) {
    try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("novaos:" + p)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
    catch { let h = 0; for (const c of "novaos:" + p) h = (h * 31 + c.charCodeAt(0)) >>> 0; return "x" + h.toString(16); }
  }
  function setCustomWallpaper(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 1920 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        let data = c.toDataURL("image/jpeg", 0.85); if (data.length > 3500000) data = c.toDataURL("image/jpeg", 0.6);
        if (!store.set("wpimg", data)) { toast("That picture is too big. Try a smaller one."); return; }
        S.wallpaper = "custom"; save(); applyTheme(); toast("Wallpaper changed 🖼️");
      };
      img.onerror = () => toast("That file isn't a picture Nova OS can use");
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  const AVATARS = ["🦊", "🐱", "🐶", "🐼", "🐸", "🦄", "🐙", "🚀", "⭐", "🎮", "⚽", "🌈"];
  APPS.settings = { name: "Settings", icon: I.settings, single: true, open(section) {
    const w = openWindow({ app: "settings", title: "Settings", icon: I.settings, w: 860, h: 580, minW: 480, minH: 360 });
    w.body.classList.add("settings");
    const sections = [["personal", "🎨", "Personalize"], ["account", "👤", "Account"], ["system", "💻", "System"], ...NOS.settingsSections.map((x) => [x.key, x.icon, x.name]), ["about", "ℹ️", "About"]];
    w.body.innerHTML = `<div class="st-side">${sections.map(([k, ic, n]) => `<button data-s="${k}"><span>${ic}</span>${n}</button>`).join("")}</div><div class="st-main"></div>`;
    const main = w.body.querySelector(".st-main");
    async function show(sec) {
      $$(".st-side button", w.body).forEach((b) => b.classList.toggle("on", b.dataset.s === sec));
      main.textContent = ""; main.scrollTop = 0;
      const extra = NOS.settingsSections.find((x) => x.key === sec);
      if (extra) { extra.render(main, () => show(sec)); return; }
      if (sec === "personal") {
        const custom = store.get("wpimg", null);
        main.innerHTML = `<h2>Personalize</h2><h3>Theme</h3><div class="st-themes">${THEMES.map(([k, n]) => `<button class="st-theme ${S.theme === k ? "on" : ""}" data-theme="${k}"><div class="pv pv-${k}"><i></i><b></b></div><span>${n}</span></button>`).join("")}</div>
          <h3>Wallpaper</h3><div class="st-wps"><button class="st-wp ${S.wallpaper === "auto" ? "on" : ""}" data-wp="auto" style="background:${esc(WP[DEFAULT_WP[S.theme] || "bloom"].css)}"><span>Theme default</span></button>${Object.entries(WP).map(([k, v]) => `<button class="st-wp ${S.wallpaper === k ? "on" : ""}" data-wp="${k}" style="background:${esc(v.css)}"><span>${esc(v.name)}</span></button>`).join("")}
          <button class="st-wp ${S.wallpaper === "custom" ? "on" : ""} ${custom ? "" : "up"}" data-wp="custom" style="${custom ? `background:url('${custom}') center/cover` : ""}"><span>${custom ? "My picture" : "＋ Upload picture"}</span></button></div>
          <div class="st-row"><span>Use your own picture</span><button class="btn" id="st-up">Choose picture…</button></div><input type="file" accept="image/*" hidden id="st-file">
          <div class="st-row"><span>24-hour clock</span><label class="switch"><input type="checkbox" id="st-24" ${S.use24 ? "checked" : ""}><span></span></label></div>
          <h3>Accent color</h3><div class="st-accents ${classic() ? "off" : ""}"><button class="${!S.accent ? "on" : ""}" data-ac="" title="Theme default">✨</button>${ACCENTS.map((c) => `<button style="background:${c}" class="${S.accent === c ? "on" : ""}" data-ac="${c}" title="${c}"></button>`).join("")}<label title="Pick any color"><input type="color" value="${S.accent || "#2f6bff"}" id="st-acpick"></label></div>${classic() ? '<p class="st-note">Accent colors are for the Modern, Windows 10 and Neon looks.</p>' : ""}
          <h3>Screensaver</h3><div class="st-row"><span>Screensaver<small>Shows after you stop using Nova OS for a while. Move the mouse to come back.</small></span><span style="display:flex;gap:6px"><select class="txt" id="st-ss">${[["none", "None"], ["stars", "Starfield"], ["bubbles", "Bubbles"], ["matrix", "Matrix"], ["clock", "Floating clock"]].map(([k, n]) => `<option value="${k}" ${S.ssType === k ? "selected" : ""}>${n}</option>`).join("")}</select><select class="txt" id="st-ssmin">${[1, 2, 5, 10, 15, 30].map((m) => `<option value="${m}" ${S.ssMin === m ? "selected" : ""}>${m} min</option>`).join("")}</select><button class="btn" id="st-sstry">Preview</button></span></div>`;
        $$("[data-theme]", main).forEach((b) => b.addEventListener("click", () => { S.theme = b.dataset.theme; save(); applyTheme(); show("personal"); }));
        $$("[data-wp]", main).forEach((b) => b.addEventListener("click", () => { if (b.dataset.wp === "custom" && !store.get("wpimg", null)) return main.querySelector("#st-file").click(); S.wallpaper = b.dataset.wp; save(); applyTheme(); show("personal"); }));
        main.querySelector("#st-up").addEventListener("click", () => main.querySelector("#st-file").click());
        main.querySelector("#st-file").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) { setCustomWallpaper(f); setTimeout(() => show("personal"), 600); } });
        main.querySelector("#st-24").addEventListener("change", (e) => { S.use24 = e.target.checked; save(); renderTaskbar(); });
        $$("[data-ac]", main).forEach((b) => b.addEventListener("click", () => { S.accent = b.dataset.ac || null; save(); applyAccent(); show("personal"); }));
        main.querySelector("#st-acpick").addEventListener("change", (e) => { S.accent = e.target.value; save(); applyAccent(); show("personal"); });
        main.querySelector("#st-ss").addEventListener("change", (e) => { S.ssType = e.target.value; save(); });
        main.querySelector("#st-ssmin").addEventListener("change", (e) => { S.ssMin = +e.target.value; save(); });
        main.querySelector("#st-sstry").addEventListener("click", () => startSaver(true));
      } else if (sec === "account") {
        main.innerHTML = `<h2>Account</h2><div class="st-user"><div class="avatar big">${esc(S.avatar)}</div><div><b>${esc(S.user)}</b><small>Local account on this computer</small></div></div>
          <div class="st-row"><span>Your name</span><form id="st-name"><input class="txt" maxlength="24" value="${esc(S.user)}"><button class="btn">Save</button></form></div>
          <h3>Picture</h3><div class="st-avatars">${AVATARS.map((a) => `<button class="${S.avatar === a ? "on" : ""}" data-av="${a}">${a}</button>`).join("")}</div>
          <h3>Password</h3><p class="st-note">${S.pass ? "Your account has a password. You'll need it on the sign-in screen." : "No password yet. Anyone can sign in by clicking your name."} This password only protects the Nova OS screen on this computer. It isn't strong security.</p>
          <form id="st-pass" class="st-row"><input class="txt" type="password" placeholder="${S.pass ? "New password" : "Choose a password"}" autocomplete="new-password"><button class="btn primary">${S.pass ? "Change" : "Set password"}</button>${S.pass ? '<button type="button" class="btn danger" id="st-nopass">Remove password</button>' : ""}</form>`;
        main.querySelector("#st-name").addEventListener("submit", (e) => { e.preventDefault(); const v = e.target[0].value.trim(); if (v) { S.user = v; save(); renderTaskbar(); toast("Name saved"); show("account"); } });
        $$("[data-av]", main).forEach((b) => b.addEventListener("click", () => { S.avatar = b.dataset.av; save(); show("account"); }));
        main.querySelector("#st-pass").addEventListener("submit", async (e) => { e.preventDefault(); const v = e.target[0].value; if (v.length < 1) return; S.pass = await hashPass(v); save(); toast("Password saved 🔒"); show("account"); });
        main.querySelector("#st-nopass")?.addEventListener("click", async () => { if (await confirmBox("Remove your password?", "Remove")) { S.pass = ""; save(); show("account"); } });
      } else if (sec === "system") {
        const used = await FS.usage();
        let quota = ""; try { const est = await navigator.storage.estimate(); quota = ` of about ${fmtSize(est.quota)} available`; } catch { /* no estimate */ }
        main.innerHTML = `<h2>System</h2>
          <div class="st-row"><span>Startup apps<small>Apps that open by themselves when you sign in</small></span><span class="st-chips">${Object.entries(APPS).filter(([, a]) => !a.hidden).map(([id, a]) => `<label class="chip"><input type="checkbox" data-sa="${id}" ${(S.startupApps || []).includes(id) ? "checked" : ""}>${esc(a.name)}</label>`).join("")}</span></div>
          <div class="st-row"><span>System sounds<small>Startup chime, notification and recycle sounds</small></span><label class="switch"><input type="checkbox" id="st-snd" ${S.sounds ? "checked" : ""}><span></span></label></div>
          <div class="st-row"><span>Desktop pet<small>A little friend that walks along your taskbar. Click it to pet it!</small></span><span style="display:flex;gap:8px;align-items:center"><select class="txt" id="st-pettype">${["🐈", "🐕", "🐇", "🦆", "🐢", "🦖"].map((p) => `<option ${S.petType === p ? "selected" : ""}>${p}</option>`).join("")}</select><label class="switch"><input type="checkbox" id="st-pet" ${S.pet ? "checked" : ""}><span></span></label></span></div>
          <div class="st-row"><span>Skip the startup animation</span><label class="switch"><input type="checkbox" id="st-skip" ${S.skipBoot ? "checked" : ""}><span></span></label></div>
          <div class="st-row"><span>Files stored<small>${fmtSize(used)} used${quota}</small></span><button class="btn" id="st-files">Open Files</button></div>
          <div class="st-row"><span>Open Nova Browser full screen<small>Use the browser on its own, outside Nova OS</small></span><a class="btn" href="/" target="_top">Go to Nova Browser</a></div>
          <h3>System info</h3><div class="st-info">
            <div><small>Nova OS</small><b>Version 1.2</b></div><div><small>Browser</small><b>${esc((navigator.userAgentData && navigator.userAgentData.brands ? navigator.userAgentData.brands.filter((b) => !/Not|Chromium/.test(b.brand)).map((b) => b.brand + " " + b.version).join(", ") : "") || navigator.userAgent.match(/(Firefox|Edg|Chrome|Safari)\/[\d.]+/)?.[0] || "Unknown")}</b></div>
            <div><small>Screen</small><b>${screen.width} × ${screen.height}</b></div><div><small>Window</small><b>${innerWidth} × ${innerHeight}</b></div>
            <div><small>CPU threads</small><b>${navigator.hardwareConcurrency || "?"}</b></div><div><small>Device memory</small><b>${navigator.deviceMemory ? "≈" + navigator.deviceMemory + " GB" : "not shared"}</b></div>
            <div><small>Language</small><b>${esc(navigator.language)}</b></div><div><small>Time zone</small><b>${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</b></div>
            <div><small>Online</small><b>${navigator.onLine ? "Yes" : "No"}</b></div><div><small>Up time</small><b>${Math.floor(performance.now() / 60000)} min</b></div></div>
          <h3>Reset</h3><div class="st-row"><span>Reset Nova OS<small>Deletes all your files, settings and wallpaper in Nova OS</small></span><button class="btn danger" id="st-reset">Reset…</button></div>`;
        main.querySelector("#st-skip").addEventListener("change", (e) => { S.skipBoot = e.target.checked; save(); });
        main.querySelector("#st-snd").addEventListener("change", (e) => { S.sounds = e.target.checked; save(); });
        $$("[data-sa]", main).forEach((c) => c.addEventListener("change", () => { const id = c.dataset.sa; S.startupApps = c.checked ? [...new Set([...(S.startupApps || []), id])] : (S.startupApps || []).filter((x) => x !== id); save(); }));
        main.querySelector("#st-pet").addEventListener("change", (e) => { S.pet = e.target.checked; save(); emit("pet"); });
        main.querySelector("#st-pettype").addEventListener("change", (e) => { S.petType = e.target.value; save(); emit("pet"); });
        main.querySelector("#st-files").addEventListener("click", () => launch("files", "/"));
        main.querySelector("#st-reset").addEventListener("click", async () => {
          const typed = await ask('This deletes ALL your Nova OS files and settings. Type RESET to confirm.', "", "Reset Nova OS");
          if (typed !== "RESET") return;
          try { Object.keys(localStorage).filter((k) => k.startsWith("novaos:")).forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
          indexedDB.deleteDatabase("novaos-fs"); setTimeout(() => location.reload(), 300);
        });
      } else {
        main.innerHTML = `<h2>About</h2><div class="st-about">${I.logo}<div><b>Nova OS 1.4</b><p>A desktop that runs in your web browser, on your own Nova server.</p><p>Apps: Nova Browser, Neon Mini Games, Files, Notepad, Paint, Music, Chat, Weather, Calendar, Sticky Notes, Pictures, Calculator, Terminal, Clock, Task Manager and Settings.</p><p>Your files and settings are saved in this browser on this computer, so they won't follow you to other devices.</p><p class="st-note">Nova Browser is powered by Scramjet and wisp by Mercury Workshop (AGPL-3.0).</p></div></div>`;
      }
    }
    w.body.querySelector(".st-side").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b) show(b.dataset.s); });
    APPS.settings.reuse = (win, s) => { if (s) show(s); };
    const onTheme = () => { if (w.el.isConnected && main.querySelector(".st-themes")) show("personal"); };
    bus.addEventListener("theme", onTheme);
    w.onClose = () => { bus.removeEventListener("theme", onTheme); return true; };
    show(section || "personal");
    return w;
  } };

  /* ---------------- desktop icons ---------------- */
  const iconsEl = $("#icons");
  const DESK_APPS = ["browser", "games", "arcade", "files", "recycle", "chat", "paint", "music", "notepad", "code", "weather", "calendar", "terminal", "calculator", "clock", "settings"];
  let deskSel = null, iconPos = store.get("iconPos", {}), iconOrder = store.get("iconOrder", null);
  const ICON_CELL = { s: [70, 70], m: [88, 92], l: [108, 116] };
  async function renderIcons() {
    const files = await FS.list("/Desktop").catch(() => []);
    const trashFull = (await FS.listTrash().catch(() => [])).length > 0;
    let items = [...DESK_APPS.filter((id) => APPS[id] && !APPS[id].hidden).map((id) => ({ kind: "app", id, name: APPS[id].name, icon: id === "recycle" && trashFull ? I.recycleFull : APPS[id].icon, key: "app:" + id })), ...files.map((f) => ({ kind: "file", node: f, name: f.name, icon: iconFor(f), key: f.path }))];
    if (iconOrder === "name") items.sort((x, y) => x.name.localeCompare(y.name, undefined, { numeric: true }));
    iconsEl.textContent = ""; iconsEl.className = "icons-" + (S.iconSize || "m");
    const [cw, chh] = ICON_CELL[S.iconSize] || ICON_CELL.m, cellW = classic() ? cw - 4 : cw, cellH = classic() ? chh - 10 : chh;
    const rows = Math.max(1, Math.floor((iconsEl.clientHeight - 8) / cellH));
    const taken = new Set();
    if (!S.autoArrange) items.forEach((it) => { const p = iconPos[it.key]; if (p) taken.add(p.c + "," + p.r); });
    let auto = 0;
    items.forEach((it) => {
      const b = el("button", "dicon", `<span class="ic">${it.icon}</span><span class="nm">${esc(it.name)}</span>`);
      let c, r; const p = !S.autoArrange && iconPos[it.key];
      if (p) { c = p.c; r = p.r; } else { while (true) { c = Math.floor(auto / rows); r = auto % rows; auto++; if (S.autoArrange || !taken.has(c + "," + r)) break; } taken.add(c + "," + r); }
      b.style.left = 6 + c * cellW + "px"; b.style.top = 6 + r * cellH + "px"; b.dataset.key = it.key;
      if (it.kind === "app" && it.id === "recycle") b.dataset.recycle = "1";
      if (it.kind === "file" && it.node.type === "dir") b.dataset.dir = it.node.path;
      if (deskSel === it.key) b.classList.add("sel");
      const open = () => it.kind === "app" ? launch(it.id) : openPath(it.node.path);
      b.addEventListener("click", () => { deskSel = it.key; $$(".dicon.sel", iconsEl).forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); });
      b.addEventListener("dblclick", open);
      b.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); if (e.key === "Delete" && it.kind === "file") delDesk(it.node); });
      b.addEventListener("pointerdown", (e) => startIconDrag(e, b, it, cellW, cellH));
      // things dragged from a Files window can be dropped on the Recycle Bin or a folder icon
      if (b.dataset.recycle || b.dataset.dir) {
        b.addEventListener("dragover", (e) => { if (e.dataTransfer.types.includes("text/x-nova-path")) { e.preventDefault(); e.stopPropagation(); b.classList.add("droph"); } });
        b.addEventListener("dragleave", () => b.classList.remove("droph"));
        b.addEventListener("drop", (e) => { const np = e.dataTransfer.getData("text/x-nova-path"); b.classList.remove("droph"); if (!np) return; e.preventDefault(); e.stopPropagation(); if (b.dataset.recycle) FS.trash(np).then(() => { sound("trash"); toast(FS.nameOf(np) + " moved to the Recycle Bin"); }); else moveInto(np, b.dataset.dir); });
      }
      b.addEventListener("contextmenu", (e) => {
        e.preventDefault(); e.stopPropagation(); b.click();
        if (it.kind === "app") menu([{ label: "Open", act: open }, ...(it.id === "recycle" ? [{ label: "Empty Recycle Bin", act: async () => { if ((await FS.listTrash()).length && await confirmBox("Permanently delete everything in the Recycle Bin?", "Empty")) { await FS.emptyTrash(); sound("trash"); } } }] : [])], e.clientX, e.clientY);
        else menu([{ label: "Open", act: open }, ...openWithItems(it.node), "-", { label: "Rename", act: async () => { const n = await ask("New name:", it.name, "Rename"); if (n && n !== it.name) { try { await FS.move(it.node.path, FS.join("/Desktop", n.replace(/[\\/]/g, "-"))); } catch (er) { toast(er.message); } } } }, { label: "Delete", act: () => delDesk(it.node) }, ...(it.node.type === "file" ? [{ label: "Download to my computer", act: async () => downloadNode(await FS.read(it.node.path)) }] : [])], e.clientX, e.clientY);
      });
      iconsEl.appendChild(b);
    });
  }
  function startIconDrag(e, b, it, cellW, cellH) {
    if (e.button !== 0) return;
    const sx = e.clientX, sy = e.clientY, l0 = b.offsetLeft, t0 = b.offsetTop; let moved = false;
    b.setPointerCapture(e.pointerId);
    const mv = (ev) => {
      if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return;
      moved = true; b.classList.add("dragging");
      b.style.left = l0 + ev.clientX - sx + "px"; b.style.top = t0 + ev.clientY - sy + "px";
      const under = hitUnder(ev, b); $$(".dicon.droph").forEach((x) => x !== under && x.classList.remove("droph"));
      if (under && it.kind === "file" && under !== b && (under.dataset.recycle || under.dataset.dir)) under.classList.add("droph");
    };
    const up = async (ev) => {
      b.removeEventListener("pointermove", mv); b.removeEventListener("pointerup", up); b.classList.remove("dragging"); $$(".droph").forEach((x) => x.classList.remove("droph"));
      if (!moved) return;
      const under = hitUnder(ev, b);
      if (it.kind === "file" && under && under !== b && under.dataset.recycle) { delDesk(it.node); return; }
      if (it.kind === "file" && under && under !== b && under.dataset.dir) { moveInto(it.node.path, under.dataset.dir); return; }
      const grid = under && under.closest && under.closest(".f-grid");
      if (it.kind === "file" && grid && grid.dataset.cwd && grid.dataset.cwd !== "/") { moveInto(it.node.path, grid.dataset.cwd); return; }
      // put it in the nearest free spot
      const c = Math.max(0, Math.round((b.offsetLeft - 6) / cellW)), r = Math.max(0, Math.round((b.offsetTop - 6) / cellH));
      if (S.autoArrange) { $$(".dicon", iconsEl).forEach((x) => { iconPos[x.dataset.key] = { c: Math.round((x.offsetLeft - 6) / cellW), r: Math.round((x.offsetTop - 6) / cellH) }; }); S.autoArrange = false; save(); }
      for (const [k, p] of Object.entries(iconPos)) if (k !== it.key && p.c === c && p.r === r) { iconPos[k] = iconPos[it.key] || { c: 0, r: 0 }; }
      iconPos[it.key] = { c, r }; store.set("iconPos", iconPos); renderIcons();
    };
    b.addEventListener("pointermove", mv); b.addEventListener("pointerup", up);
  }
  function hitUnder(ev, self) { self.style.visibility = "hidden"; const u = document.elementFromPoint(ev.clientX, ev.clientY); self.style.visibility = ""; return u && (u.closest(".dicon") || u); }
  async function delDesk(node) { const tp = await FS.trash(node.path); sound("trash"); toast(`"${node.name}" moved to the Recycle Bin`, null, { action: { label: "Undo", fn: () => FS.restore(tp) } }); }
  on("fs", (dir) => { if (dir === "/Desktop" || dir === "/" || dir === "/.Trash") renderIcons(); });
  const deskFile = el("input"); deskFile.type = "file"; deskFile.multiple = true; deskFile.hidden = true; document.body.appendChild(deskFile);
  deskFile.addEventListener("change", () => { uploadFiles(deskFile.files, "/Desktop"); deskFile.value = ""; });
  $("#desktop").addEventListener("contextmenu", (e) => {
    if (e.target.closest(".win")) return;
    e.preventDefault();
    menu([
      { label: "New folder", act: async () => { const n = await ask("Folder name:", "New folder", "New folder"); if (n) FS.mkdir(await FS.unique("/Desktop", n.replace(/[\\/]/g, "-"))); } },
      { label: "New text document", act: async () => { let n = await ask("File name:", "New text file.txt", "New file"); if (!n) return; if (!/\.[a-z0-9]+$/i.test(n)) n += ".txt"; const p = await FS.unique("/Desktop", n.replace(/[\\/]/g, "-")); await FS.write(p, ""); launch("notepad", p); } },
      { label: "Upload files to desktop…", act: () => deskFile.click() },
      ...(fileClip ? [{ label: `Paste (${fileClip.paths.length})`, act: () => pasteInto("/Desktop") }] : []),
      "-",
      ...(NOS.widgetTypes.note ? [{ label: "New sticky note", act: () => NOS.addWidget("note", e.clientX, e.clientY) }] : []),
      ...Object.entries(NOS.widgetTypes).filter(([k]) => k !== "note").map(([k, t]) => ({ label: "Add " + t.name + " widget", act: () => NOS.addWidget(k, e.clientX, e.clientY) })),
      "-",
      { label: "Icons: " + ["s", "m", "l"].map((z) => (S.iconSize === z ? "●" : "○") + " " + { s: "Small", m: "Medium", l: "Large" }[z]).join("  "), act: () => { S.iconSize = { s: "m", m: "l", l: "s" }[S.iconSize || "m"]; save(); renderIcons(); } },
      { label: (S.autoArrange ? "✓ " : "") + "Auto arrange icons", act: () => { S.autoArrange = !S.autoArrange; save(); renderIcons(); } },
      { label: (iconOrder === "name" ? "✓ " : "") + "Sort icons by name", act: () => { iconOrder = iconOrder === "name" ? null : "name"; store.set("iconOrder", iconOrder); S.autoArrange = true; save(); renderIcons(); } },
      "-",
      { label: "Task View", act: () => taskView() },
      { label: "Change wallpaper", act: () => launch("settings", "personal") },
      { label: "Open Terminal", act: () => launch("terminal") },
      { label: "Refresh", act: renderIcons },
    ], e.clientX, e.clientY);
  });
  $("#desktop").addEventListener("pointerdown", (e) => { if (e.target === iconsEl || e.target.id === "wallpaper") { deskSel = null; $$(".dicon.sel", iconsEl).forEach((x) => x.classList.remove("sel")); } hideStart(); if (!ctx.contains(e.target)) hideMenu(); });
  $("#desktop").addEventListener("dragover", (e) => { if (!e.target.closest(".win")) e.preventDefault(); });
  $("#desktop").addEventListener("drop", (e) => { if (e.target.closest(".win")) return; e.preventDefault(); const np = e.dataTransfer.getData("text/x-nova-path"); if (np) { moveInto(np, "/Desktop"); return; } if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files, "/Desktop"); });
  document.addEventListener("pointerdown", (e) => { if (!ctx.hidden && !ctx.contains(e.target)) hideMenu(); });
  window.addEventListener("resize", () => renderIcons());

  /* ---------------- taskbar & start menu ---------------- */
  const tbar = $("#taskbar"), startEl = $("#startmenu"), actionEl = $("#action");
  function taskClick(id) {
    const list = wins.filter((w) => w.app === id && w.desk === (S.desk || 0));
    if (!list.length) return launch(id);
    const top = list.sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
    if (focused === top && !top.min) { if (list.length > 1) { const next = list.find((w) => w !== top); focusWin(next); } else minimize(top); }
    else focusWin(top);
  }
  const unread = () => notes.filter((n) => !n.read).length;
  const pinned = (id) => (S.pins || []).includes(id);
  function togglePin(id) { S.pins = pinned(id) ? S.pins.filter((x) => x !== id) : [...(S.pins || []), id].slice(0, 12); save(); renderTaskbar(); toast(pinned(id) ? `${APPS[id].name} pinned to the taskbar` : `${APPS[id].name} unpinned`); }
  let batt = null;
  if (navigator.getBattery) navigator.getBattery().then((b) => { const upd = () => { batt = (b.level < 1 || !b.charging) && b.level != null ? { level: b.level, charging: b.charging } : null; renderTaskbar(); }; ["levelchange", "chargingchange"].forEach((ev) => b.addEventListener(ev, upd)); upd(); }).catch(() => {});
  window.addEventListener("online", () => renderTaskbar()); window.addEventListener("offline", () => { renderTaskbar(); toast("You're offline. Websites won't load until you reconnect."); });
  function trayHtml(now, cls) {
    const n = unread();
    return `<button class="tr-quick" title="Quick settings & notifications${batt ? ` · Battery ${Math.round(batt.level * 100)}%${batt.charging ? " (charging)" : ""}` : ""}"><span class="tr-ic" title="${navigator.onLine ? "Connected to the internet" : "Offline"}">${navigator.onLine ? "🌐" : "⚠️"}</span>${batt ? `<span class="tr-ic tr-batt">${batt.charging ? "⚡" : "🔋"}${Math.round(batt.level * 100)}%</span>` : ""}<span class="tr-ic">${S.volume == 0 ? "🔇" : S.volume < 40 ? "🔈" : "🔊"}</span>${S.dnd ? '<span class="tr-ic" title="Do not disturb">🌙</span>' : ""}${n ? `<span class="tr-badge">${n > 9 ? "9+" : n}</span>` : ""}</button>` +
      (cls === "classic" ? `<span class="tr-time">${timeStr(now)}</span>` : `<button class="tr-clock"><span>${timeStr(now)}</span><span>${now.toLocaleDateString()}</span></button>`);
  }
  function renderTaskbar() {
    tbar.textContent = "";
    if (!isMac()) $("#menubar")?.remove();
    const now = new Date();
    if (classic()) {
      const start = el("button", "xp-start", S.theme === "retro" ? `${I.logo}<b>Start</b>` : `${I.logo}<i>start</i>`); start.addEventListener("click", toggleStart); tbar.appendChild(start);
      const ql = el("div", "xp-quick"); for (const id of (S.pins || ["browser", "files", "games"]).filter((x) => APPS[x] && !APPS[x].hidden).slice(0, 4)) { const b = el("button", "", APPS[id].icon); b.title = APPS[id].name; b.addEventListener("click", () => launch(id)); ql.appendChild(b); } tbar.appendChild(ql);
      const tasks = el("div", "xp-tasks");
      for (const w of wins.filter((x) => x.desk === (S.desk || 0))) {
        const b = el("button", "xp-task" + (focused === w && !w.min ? " on" : ""), `${w.icon}<span>${esc(w.title)}</span>`); b.title = w.title;
        b.addEventListener("click", () => { if (focused === w && !w.min) minimize(w); else focusWin(w); });
        b.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([{ label: w.min ? "Restore" : "Minimize", act: () => w.min ? focusWin(w) : minimize(w) }, { label: "Close", act: () => closeWin(w) }], e.clientX, e.clientY - 60); });
        tasks.appendChild(b);
      }
      tbar.appendChild(tasks);
      const tray = el("div", "xp-tray", trayHtml(now, "classic"));
      tbar.appendChild(tray);
    } else if (isMac()) {
      const dock = el("div", "dock");
      const dbtn = (id, icon, title, fn, cls) => { const b = el("button", "dk-btn " + (cls || ""), icon); b.title = title; b.addEventListener("click", fn); dock.appendChild(b); return b; };
      dbtn("lp", '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="11" fill="#e8e8ef"/><g fill="#8b8b9a">' + [0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${11 + c * 10}" y="${11 + r * 10}" width="6" height="6" rx="1.5"/>`).join("")).join("") + '</g></svg>', "Launchpad", () => toggleStart(), "tb-start");
      const pins = (S.pins || PINNED.slice(0, 5)).filter((id) => APPS[id] && !APPS[id].hidden), dw = wins.filter((w) => w.desk === (S.desk || 0));
      const ids = ["files", ...pins.filter((x) => x !== "files"), ...[...new Set(dw.map((w) => w.app))].filter((a) => a !== "files" && !pins.includes(a))];
      for (const id of ids) { if (!APPS[id]) continue; const mine = dw.filter((w) => w.app === id); const b = dbtn(id, APPS[id].icon, APPS[id].name, () => taskClick(id), mine.length ? "run" : ""); b.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([{ label: "Open", act: () => taskClick(id) }, { label: pinned(id) ? "Remove from Dock" : "Keep in Dock", act: () => togglePin(id) }, ...(mine.length ? [{ label: "Quit", act: () => mine.forEach((w) => closeWin(w)) }] : [])], e.clientX, e.clientY - 80); }); }
      dock.appendChild(el("span", "dk-sep"));
      if (APPS.recycle) dbtn("recycle", APPS.recycle.icon, "Trash", () => launch("recycle"));
      tbar.appendChild(dock);
      let mb = $("#menubar"); if (!mb) { mb = el("div"); mb.id = "menubar"; OS.appendChild(mb); }
      const appName = focused && !focused.min && APPS[focused.app] ? APPS[focused.app].name : "Finder";
      mb.innerHTML = `<button class="mb-logo" title="Nova menu">${I.logo}</button><button class="mb-app" data-mb="app">${esc(appName)}</button><button data-mb="file">File</button><button data-mb="view">View</button><button data-mb="go">Go</button><button data-mb="help">Help</button><span class="mb-sp"></span>` + trayHtml(now, "mac");
      mb.onclick = (e) => {
        const b = e.target.closest("button"); if (!b || b.classList.contains("tr-quick") || b.classList.contains("tr-clock")) return; e.stopPropagation(); const r = b.getBoundingClientRect(), x = r.left, y = r.bottom + 4;
        if (b.classList.contains("mb-logo")) return menu([{ label: "About Nova OS", act: () => launch("settings", "about") }, "-", { label: "System Settings…", act: () => launch("settings") }, ...(APPS.appstore ? [{ label: "App Store…", act: () => launch("appstore") }] : []), "-", { label: "Sleep", act: () => startSaver(true) }, { label: "Restart…", act: restart }, "-", { label: "Lock Screen", act: () => showLogin(true) }, { label: "Log Out " + S.user + "…", act: signOut }], x, y);
        const m = b.dataset.mb, fw = focused && !focused.min ? focused : null;
        if (m === "app") return menu([{ label: "About " + appName, act: () => toast(appName + " · part of Nova OS") }, "-", { label: "Hide " + appName, act: () => fw && minimize(fw), disabled: !fw }, { label: "Quit " + appName, act: () => fw && wins.filter((w) => w.app === fw.app).forEach((w) => closeWin(w)), disabled: !fw }], x, y);
        if (m === "file") return menu([{ label: "New Finder Window", act: () => launch("files") }, { label: "New Note", act: () => launch("notepad") }, "-", { label: "Close Window", act: () => fw && closeWin(fw), disabled: !fw }], x, y);
        if (m === "view") return menu([{ label: "Mission Control", act: () => taskView() }, { label: "Show Desktop", act: () => wins.forEach((w) => !w.min && minimize(w)) }, { label: fw && fw.max ? "Exit Full Size" : "Enter Full Size", act: () => fw && toggleMax(fw), disabled: !fw }], x, y);
        if (m === "go") return menu(["Desktop", "Documents", "Pictures", "Music", "Videos"].map((n) => ({ label: n, act: () => launch("files", "/" + n) })).concat(["-", { label: "Computer", act: () => launch("files", "/") }]), x, y);
        if (m === "help") return menu([{ label: "Keyboard Shortcuts", act: () => launch("shortcuts") }, { label: "Nova OS Help", act: () => launch("settings", "about") }], x, y);
      };
    } else {
      const mid = el("div", "tb-mid" + (isW10() ? " w10" : ""));
      const start = el("button", "tb-btn tb-start", I.logo); start.title = "Start"; start.addEventListener("click", toggleStart); mid.appendChild(start);
      if (isW10()) { const sb = el("button", "w10-search", `${I.search}<span>Type here to search</span>`); sb.addEventListener("click", () => { toggleStart(true); setTimeout(() => startEl.querySelector("input")?.focus(), 30); }); mid.appendChild(sb); }
      else if (isW11()) { const sb = el("button", "w11-search", `${I.search}<span>Search</span>`); sb.addEventListener("click", () => { toggleStart(true); setTimeout(() => startEl.querySelector("input")?.focus(), 30); }); mid.appendChild(sb); }
      else if (isCros()) { mid.removeChild(start); start.className = "tb-btn tb-start cros-launcher"; start.title = "Launcher"; start.innerHTML = "<i></i>"; tbar.appendChild(start); }
      else { const search = el("button", "tb-btn tb-search", I.search); search.title = "Search"; search.addEventListener("click", () => { toggleStart(true); setTimeout(() => startEl.querySelector("input")?.focus(), 30); }); mid.appendChild(search); }
      const tvb = el("button", "tb-btn tb-tv", '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="8" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="5" width="8" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="3" y="13" width="8" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="13" y="13" width="8" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'); tvb.title = "Task View"; tvb.addEventListener("click", taskView); mid.appendChild(tvb);
      const pins = (S.pins || PINNED.slice(0, 5)).filter((id) => APPS[id] && !APPS[id].hidden);
      const dw = wins.filter((w) => w.desk === (S.desk || 0));
      const ids = [...pins, ...[...new Set(dw.map((w) => w.app))].filter((a) => !pins.includes(a))];
      for (const id of ids) {
        const mine = dw.filter((w) => w.app === id), act = focused && focused.app === id && !focused.min;
        const b = el("button", "tb-btn tb-app" + (mine.length ? " run" : "") + (act ? " act" : ""), (APPS[id] || {}).icon || ""); b.title = (APPS[id] || {}).name + (mine.length > 1 ? ` (${mine.length} windows)` : "");
        b.addEventListener("click", () => taskClick(id));
        b.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([{ label: "Open new window", act: () => APPS[id].single ? taskClick(id) : APPS[id].open() }, { label: pinned(id) ? "Unpin from taskbar" : "Pin to taskbar", act: () => togglePin(id) }, ...(mine.length ? [{ label: mine.length > 1 ? "Close all windows" : "Close window", act: () => mine.forEach((w) => closeWin(w)) }] : [])], e.clientX, e.clientY - 100); });
        mid.appendChild(b);
      }
      tbar.appendChild(mid);
      const tray = el("div", "tb-tray", trayHtml(now, "modern"));
      tbar.appendChild(tray);
    }
    OS.querySelector("#taskbar .tr-quick, #menubar .tr-quick").addEventListener("click", (e) => { e.stopPropagation(); toggleAction(); });
    OS.querySelector("#taskbar .tr-clock, #taskbar .tr-time, #menubar .tr-clock").addEventListener("click", () => launch("clock"));
  }
  setInterval(() => { const t = $(".tr-time, .tr-clock span"); if (t && t.textContent !== timeStr(new Date())) renderTaskbar(); }, 1000);

  /* ---------------- action center (quick settings + notifications) ---------------- */
  function applyScreen() {
    let ov = $("#screen");
    ov.style.background = `rgba(0,0,0,${(100 - (S.bright || 100)) / 100 * 0.75})`;
    $("#nightlight").style.opacity = S.night ? "1" : "0";
  }
  function toggleAction(force) {
    if (!actionEl.hidden && force !== true) return hideAction();
    hideStart(); hideMenu(); renderAction(); actionEl.hidden = false;
    notes.forEach((n) => (n.read = true)); store.set("notes", notes); renderTaskbar();
  }
  function hideAction() { actionEl.hidden = true; }
  function renderAction() {
    const darkOk = ["modern", "modern-dark"].includes(S.theme);
    const tile = (id, ic, label, on, dis) => `<button class="qa-tile ${on ? "on" : ""}" data-q="${id}" ${dis ? "disabled" : ""}><span>${ic}</span>${label}</button>`;
    actionEl.innerHTML = `<div class="ac-notes"><div class="ac-h"><b>Notifications</b>${notes.length ? '<button class="ac-clear">Clear all</button>' : ""}</div>
        <div class="ac-list">${notes.length ? notes.map((n) => `<div class="ac-n" data-id="${n.id}"><span class="ac-ic">${n.app && APPS[n.app] ? APPS[n.app].icon : I.bell}</span><div><b>${esc(n.title)}</b><span>${esc(n.msg)}</span><small>${new Date(n.t).toLocaleString([], { hour: "numeric", minute: "2-digit", month: "short", day: "numeric" })}</small></div><button class="ac-x" title="Dismiss">${I.close}</button></div>`).join("") : '<div class="ac-empty">No new notifications</div>'}</div></div>
      <div class="ac-quick"><div class="qa-tiles">
        ${tile("dark", "🌗", "Dark mode", S.theme === "modern-dark", !darkOk)}${tile("dnd", "🌙", "Do not disturb", S.dnd)}${tile("night", "🔆", "Night light", S.night)}${tile("snd", "🔔", "Sounds", S.sounds)}
        ${tile("wp", "🖼️", "Next wallpaper", false)}${tile("set", "⚙️", "All settings", false)}</div>
        <label class="qa-slider"><span>${S.volume == 0 ? "🔇" : "🔊"}</span><input type="range" min="0" max="100" value="${S.volume}" data-s="volume"><b>${S.volume}</b></label>
        <label class="qa-slider"><span>☀️</span><input type="range" min="35" max="100" value="${S.bright}" data-s="bright"><b>${S.bright}</b></label>
        <div class="qa-foot"><span>${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</span></div></div>`;
    actionEl.querySelector(".ac-clear")?.addEventListener("click", () => { notes = []; store.set("notes", notes); renderAction(); renderTaskbar(); });
    $$(".ac-n", actionEl).forEach((n) => n.addEventListener("click", (e) => {
      const it = notes.find((x) => x.id === n.dataset.id);
      if (e.target.closest(".ac-x")) { notes = notes.filter((x) => x !== it); store.set("notes", notes); renderAction(); return; }
      if (it && it.app && APPS[it.app]) { hideAction(); launch(it.app); }
    }));
    $$("[data-q]", actionEl).forEach((b) => b.addEventListener("click", () => {
      const q = b.dataset.q;
      if (q === "dark") { S.theme = S.theme === "modern-dark" ? "modern" : "modern-dark"; save(); applyTheme(); }
      if (q === "dnd") { S.dnd = !S.dnd; save(); renderTaskbar(); }
      if (q === "night") { S.night = !S.night; save(); applyScreen(); }
      if (q === "snd") { S.sounds = !S.sounds; save(); }
      if (q === "wp") { const keys = Object.keys(WP), i = keys.indexOf(S.wallpaper); S.wallpaper = keys[(i + 1) % keys.length]; save(); applyTheme(); }
      if (q === "set") { hideAction(); launch("settings"); return; }
      renderAction();
    }));
    $$("[data-s]", actionEl).forEach((r) => r.addEventListener("input", () => {
      S[r.dataset.s] = +r.value; r.nextElementSibling.textContent = r.value; save();
      if (r.dataset.s === "bright") applyScreen();
      if (r.dataset.s === "volume") { emit("volume"); r.previousElementSibling.textContent = S.volume == 0 ? "🔇" : "🔊"; }
    }));
    $$("[data-s='volume']", actionEl).forEach((r) => r.addEventListener("change", () => { renderTaskbar(); sound("ding"); }));
  }
  document.addEventListener("pointerdown", (e) => { if (!actionEl.hidden && !actionEl.contains(e.target) && !e.target.closest(".tr-quick")) hideAction(); });

  function toggleStart(forceOpen) {
    if (!startEl.hidden && forceOpen !== true) return hideStart();
    hideMenu(); hideAction(); renderStart(); startEl.hidden = false; OS.classList.add("start-open");
  }
  function hideStart() { if (startEl.hidden) return; startEl.hidden = true; OS.classList.remove("start-open"); }
  function powerMenu(x, y) { menu([{ label: "Sleep", act: () => startSaver(true) }, { label: "Lock", act: () => showLogin(true) }, { label: "Switch user", act: signOut }, { label: "Sign out", act: signOut }, "-", { label: "Restart", act: restart }], x, y); }
  const FAVS = ["browser", "games", "files", "chat", "music", "paint", "notepad", "minesweeper", "solitaire", "calculator"];
  function renderStart() {
    const apps = Object.entries(APPS).filter(([, a]) => !a.hidden);
    if (isW10()) {
      const byLetter = {}; apps.slice().sort((a, b) => a[1].name.localeCompare(b[1].name)).forEach(([id, a]) => { const L = a.name[0].toUpperCase(); (byLetter[L] = byLetter[L] || []).push([id, a]); });
      const now = new Date();
      const tile = (id, size, extra) => APPS[id] ? `<button class="w10-tile ${size}" data-app="${id}">${APPS[id].icon}${extra || ""}<span>${esc(APPS[id].name)}</span></button>` : "";
      startEl.innerHTML = `<div class="w10-rail"><button data-app="settings" data-sec="account" title="${esc(S.user)}"><span class="avatar">${esc(S.avatar)}</span></button><button data-dir="/Documents" title="Documents">${I.folder}</button><button data-dir="/Pictures" title="Pictures">${I.image}</button><button data-app="settings" title="Settings">${I.settings}</button><button class="w10-power" title="Power">${I.power}</button></div>
        <div class="w10-apps"><input class="w10-find" placeholder="Search apps and files" spellcheck="false"><div class="w10-list">${Object.entries(byLetter).map(([L, arr]) => `<div class="w10-letter">${L}</div>` + arr.map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("")).join("")}</div><div class="ms-results w10-res" hidden></div></div>
        <div class="w10-tiles"><div class="w10-group">Create</div><div class="w10-grid">${tile("browser", "wide")}${tile("files", "med")}${tile("paint", "med")}${tile("notepad", "med")}${tile("code", "med")}${tile("calendar", "med", `<b class="w10-live">${now.toLocaleDateString([], { weekday: "long" })}<br><big>${now.getDate()}</big></b>`)}${tile("clock", "med", `<b class="w10-live"><big>${timeStr(now)}</big></b>`)}</div>
          <div class="w10-group">Play</div><div class="w10-grid">${tile("games", "wide")}${tile("chat", "med")}${tile("music", "med")}${tile("minesweeper", "med")}${tile("solitaire", "med")}${tile("weather", "med")}${tile("camera", "med")}</div></div>`;
      const find = startEl.querySelector(".w10-find");
      find.addEventListener("input", async () => {
        const qq = find.value.trim().toLowerCase(), res = startEl.querySelector(".w10-res"), list = startEl.querySelector(".w10-list");
        res.hidden = !qq; list.hidden = !!qq; if (!qq) return;
        const appHits = apps.filter(([, a]) => a.name.toLowerCase().includes(qq));
        const miniHits = (window.NOS && NOS.miniList ? NOS.miniList() : []).filter((g) => g.name.toLowerCase().includes(qq)).slice(0, 8), miniBtn = (g) => `<button data-app="minigame" data-sec="${esc(g.id)}"><img class="mg-ic" src="${g.icon}" alt="" style="width:28px;height:28px;flex:none"><span>${esc(g.name)}<small>Neon Mini Games</small></span></button>`;
        const fileHits = (await FS.all()).filter((f) => !f.path.startsWith("/.") && f.name.toLowerCase().includes(qq)).slice(0, 10);
        res.innerHTML = appHits.map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("") + miniHits.map(miniBtn).join("") + fileHits.map((f) => `<button data-path="${esc(f.path)}">${iconFor(f)}<span>${esc(f.name)}<small>${esc(f.path)}</small></span></button>`).join("") || `<div class="ms-none">Press Enter to search the web for “${esc(find.value)}”.</div>`;
      });
      find.addEventListener("keydown", (e) => { if (e.key === "Enter") { const first = startEl.querySelector(".w10-res button"); if (first) first.click(); else if (find.value.trim()) launch("browser", find.value.trim()); } });
      startEl.querySelector(".w10-power").addEventListener("click", (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); powerMenu(r.left, r.top - 140); });
    } else if (S.theme === "retro") {
      startEl.innerHTML = `<div class="rs-band"><span>Nova<b>98</b></span></div><div class="rs-items">
        <button class="rs-progs">📂<span>Programs ▸</span></button><div class="rs-all" hidden>${apps.map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("")}</div>${apps.filter(([id]) => FAVS.includes(id)).map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("")}<hr>
        <button data-dir="/Documents">${I.folder}<span>Documents</span></button><button data-app="settings">${I.settings}<span>Settings</span></button><button data-app="terminal">${I.terminal}<span>Run…</span></button><hr>
        <button data-p="lock">🔑<span>Log Off ${esc(S.user)}…</span></button><button data-p="restart">⏻<span>Shut Down…</span></button></div>`;
    } else if (isXP()) {
      startEl.innerHTML = `<div class="xs-head"><div class="avatar">${esc(S.avatar)}</div><b>${esc(S.user)}</b></div>
        <div class="xs-cols"><div class="xs-left">${apps.filter(([id]) => FAVS.includes(id)).map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("")}<hr><button class="xs-all">All Programs ▶</button></div>
        <div class="xs-right"><button data-dir="/Documents">${I.folder}<span>My Documents</span></button><button data-dir="/Pictures">${I.folder}<span>My Pictures</span></button><button data-dir="/Music">${I.folder}<span>My Music</span></button><button data-dir="/">${I.pc}<span>My Computer</span></button><button data-app="recycle">${I.recycle}<span>Recycle Bin</span></button><hr><button data-app="settings">${I.settings}<span>Control Panel</span></button><button data-app="terminal">${I.terminal}<span>Command Prompt</span></button></div></div>
        <div class="xs-foot"><button data-p="lock">🔒 Log Off</button><button data-p="restart">⏻ Turn Off</button></div>`;
    } else {
      startEl.innerHTML = `<div class="ms-search">${I.search}<input placeholder="Search apps and files" spellcheck="false"></div>
        <div class="ms-body"><div class="ms-h">Pinned</div><div class="ms-grid">${apps.filter(([, a]) => !a.group).map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("")}</div>${[...new Set(apps.map(([, a]) => a.group).filter(Boolean))].map((gname) => `<div class="ms-h">${esc(gname)}</div><div class="ms-grid ms-sub">${apps.filter(([, a]) => a.group === gname).map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("")}</div>`).join("")}
        ${recent.length ? `<div class="ms-h">Recent</div><div class="ms-recent">${recent.slice(0, 6).map((p) => `<button data-path="${esc(p)}">${iconFor({ name: FS.nameOf(p), type: "file" })}<span>${esc(FS.nameOf(p))}<small>${esc(FS.parentOf(p))}</small></span></button>`).join("")}</div>` : ""}
        <div class="ms-h">Folders</div><div class="ms-folders">${["Desktop", "Documents", "Pictures", "Music"].map((n) => `<button data-dir="/${n}">${I.folder}<span>${n}</span></button>`).join("")}</div><div class="ms-results" hidden></div></div>
        <div class="ms-foot"><button class="ms-user" data-app="settings" data-sec="account"><span class="avatar">${esc(S.avatar)}</span>${esc(S.user)}</button><button class="ms-power" title="Power">${I.power}</button></div>`;
      const input = startEl.querySelector("input");
      input.addEventListener("input", async () => {
        const q = input.value.trim().toLowerCase(), res = startEl.querySelector(".ms-results");
        const show = !!q; res.hidden = !show; $$(".ms-grid, .ms-h, .ms-folders, .ms-recent", startEl).forEach((x) => (x.hidden = show && !x.closest(".ms-results")));
        if (!show) return;
        const appHits = apps.filter(([, a]) => a.name.toLowerCase().includes(q));
        const miniHits = (window.NOS && NOS.miniList ? NOS.miniList() : []).filter((g) => g.name.toLowerCase().includes(q)).slice(0, 8), miniBtn = (g) => `<button data-app="minigame" data-sec="${esc(g.id)}"><img class="mg-ic" src="${g.icon}" alt="" style="width:28px;height:28px;flex:none"><span>${esc(g.name)}<small>Neon Mini Games</small></span></button>`;
        const fileHits = (await FS.all()).filter((f) => !f.path.startsWith("/.") && f.name.toLowerCase().includes(q)).slice(0, 12);
        res.innerHTML = (appHits.length ? `<div class="ms-h">Apps</div>` + appHits.map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join("") : "") +
          (miniHits.length ? `<div class="ms-h">Games</div>` + miniHits.map(miniBtn).join("") : "") +
          (fileHits.length ? `<div class="ms-h">Files</div>` + fileHits.map((f) => `<button data-path="${esc(f.path)}">${iconFor(f)}<span>${esc(f.name)}<small>${esc(f.path)}</small></span></button>`).join("") : "") +
          (!appHits.length && !fileHits.length && !miniHits.length ? `<div class="ms-none">Nothing found. Press Enter to search the web for “${esc(input.value)}”.</div>` : "");
      });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { const first = startEl.querySelector(".ms-results button"); if (first) first.click(); else if (input.value.trim()) launch("browser", input.value.trim()); } });
      startEl.querySelector(".ms-power").addEventListener("click", (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); powerMenu(r.left - 40, r.top - 140); });
    }
    startEl.onclick = (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.classList.contains("rs-progs")) { const a = startEl.querySelector(".rs-all"); a.hidden = !a.hidden; return; }
      if (b.classList.contains("xs-all")) { const left = startEl.querySelector(".xs-left"); left.innerHTML = `<button class="xs-back">◀ Back</button><hr>` + apps.slice().sort((x, y) => x[1].name.localeCompare(y[1].name)).map(([id, a]) => `<button data-app="${id}">${a.icon}<span>${esc(a.name)}</span></button>`).join(""); return; }
      if (b.classList.contains("xs-back")) { renderStart(); return; }
      if (b.dataset.app) launch(b.dataset.app, b.dataset.sec);
      else if (b.dataset.dir) launch("files", b.dataset.dir);
      else if (b.dataset.path) openPath(b.dataset.path);
      else if (b.dataset.p === "lock") { hideStart(); signOut(); }
      else if (b.dataset.p === "restart") { hideStart(); restart(); }
    };
  }
  document.addEventListener("pointerdown", (e) => { if (!startEl.hidden && !startEl.contains(e.target) && !e.target.closest(".tb-start, .xp-start, .tb-search, .w10-search, .w11-search") && !ctx.contains(e.target)) hideStart(); });
  startEl.addEventListener("contextmenu", (e) => {
    const b = e.target.closest("[data-app]"); if (!b) return; e.preventDefault(); const id = b.dataset.app; if (!APPS[id] || APPS[id].hidden) return;
    const st = (S.startupApps || []).includes(id);
    menu([{ label: "Open", act: () => launch(id) }, { label: pinned(id) ? "Unpin from taskbar" : "Pin to taskbar", act: () => togglePin(id) },
      { label: st ? "Don't open at startup" : "Open at startup", act: () => { S.startupApps = st ? S.startupApps.filter((x) => x !== id) : [...(S.startupApps || []), id]; save(); toast(st ? `${APPS[id].name} won't open at startup` : `${APPS[id].name} will open when you sign in`); } }], e.clientX, e.clientY);
  });

  /* ---------------- screensaver ---------------- */
  let lastInput = Date.now(), saverOn = false;
  ["pointermove", "pointerdown", "keydown", "wheel"].forEach((ev) => document.addEventListener(ev, () => { lastInput = Date.now(); }, true));
  setInterval(() => {
    if (saverOn || S.ssType === "none" || !$("#login").hidden || !$("#boot").hidden) return;
    if (document.activeElement && document.activeElement.tagName === "IFRAME") { lastInput = Date.now(); return; } // busy in the browser or games
    if (Date.now() - lastInput > (S.ssMin || 5) * 60000) startSaver();
  }, 5000);
  function startSaver(sleep) {
    if (saverOn) return; saverOn = true; hideStart(); hideMenu(); hideAction();
    const type = S.ssType && S.ssType !== "none" ? S.ssType : sleep ? "black" : "stars";
    const cv = el("canvas", ""); cv.id = "saver"; OS.appendChild(cv);
    const g = cv.getContext("2d"); let W, H, raf = 0, t0 = performance.now();
    const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; size();
    const stars = Array.from({ length: 400 }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() }));
    const bubbles = Array.from({ length: 26 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 20 + Math.random() * 60, vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6, h: Math.random() * 360 }));
    const cols = Math.ceil(innerWidth / 16), drops = Array.from({ length: cols }, () => Math.random() * -50);
    let cx = innerWidth / 3, cy = innerHeight / 3, cvx = 1.2, cvy = 0.9;
    const frame = (now) => {
      raf = requestAnimationFrame(frame); const t = (now - t0) / 1000;
      if (type === "black") { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); return; }
      if (type === "stars") { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 0, W, H); for (const s of stars) { s.z -= 0.006; if (s.z <= 0.01) { s.z = 1; s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; } const px = W / 2 + s.x / s.z * W / 2, py = H / 2 + s.y / s.z * H / 2, r = (1 - s.z) * 2.6; g.fillStyle = `rgba(255,255,255,${1 - s.z})`; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); } }
      if (type === "bubbles") { g.fillStyle = "#050818"; g.fillRect(0, 0, W, H); for (const b of bubbles) { b.x += b.vx; b.y += b.vy; if (b.x < b.r || b.x > W - b.r) b.vx *= -1; if (b.y < b.r || b.y > H - b.r) b.vy *= -1; const gr = g.createRadialGradient(b.x - b.r / 3, b.y - b.r / 3, 2, b.x, b.y, b.r); gr.addColorStop(0, `hsla(${b.h + t * 20},90%,85%,.9)`); gr.addColorStop(1, `hsla(${b.h + t * 20},90%,55%,.15)`); g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } }
      if (type === "matrix") { g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(0, 0, W, H); g.fillStyle = "#39ff88"; g.font = "15px monospace"; drops.forEach((d, i) => { g.fillText(String.fromCharCode(0x30a0 + Math.random() * 96), i * 16, d * 16); drops[i] = d * 16 > H && Math.random() > 0.975 ? 0 : d + 0.5; }); }
      if (type === "clock") { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); cx += cvx; cy += cvy; const tw = 360, th = 150; if (cx < 0 || cx > W - tw) cvx *= -1; if (cy < 0 || cy > H - th) cvy *= -1; g.fillStyle = `hsl(${t * 15 % 360},80%,70%)`; g.font = "300 96px Segoe UI, sans-serif"; g.fillText(timeStr(new Date()), cx, cy + 96); g.font = "22px Segoe UI, sans-serif"; g.fillStyle = "#aaa"; g.fillText(new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }), cx + 4, cy + 136); }
    };
    raf = requestAnimationFrame(frame);
    const armed = Date.now() + 700;
    const stop = (e) => { if (Date.now() < armed) return; if (e.type === "pointermove" && Math.abs(e.movementX) + Math.abs(e.movementY) < 4) return; cancelAnimationFrame(raf); cv.remove(); saverOn = false; lastInput = Date.now(); ["pointermove", "pointerdown", "keydown"].forEach((ev) => removeEventListener(ev, stop, true)); if (S.pass) showLogin(true); };
    ["pointermove", "pointerdown", "keydown"].forEach((ev) => addEventListener(ev, stop, true));
    addEventListener("resize", size);
  }

  /* ---------------- boot & login ---------------- */
  const bootEl = $("#boot"), loginEl = $("#login");
  function boot() {
    return new Promise((res) => {
      bootEl.hidden = false;
      bootEl.className = S.theme === "retro" ? "boot-retro" : isXP() ? "boot-xp" : "boot-modern" + (S.theme === "neon" ? " neon" : "");
      bootEl.innerHTML = S.theme === "retro"
        ? `<div class="br-sky"></div><div class="br-logo">${I.logo}<div>Nova<b>98</b></div></div><div class="br-bar"></div>`
        : isXP()
        ? `<div class="bx-logo">${I.logo}<div><b>Nova</b><span>OS</span><sup>xp</sup></div></div><div class="bx-bar"><i></i><i></i><i></i></div><div class="bx-copy">Nova OS · runs in your browser</div>`
        : `<div class="bm-logo">${I.logo}</div><div class="bm-dots">${"<i></i>".repeat(5)}</div>`;
      let fast = false; try { fast = sessionStorage.getItem("novaos-fastboot") === "1"; sessionStorage.removeItem("novaos-fastboot"); } catch { /* ignore */ }
      const time = S.skipBoot || fast ? 400 : classic() ? 3200 : 2400;
      setTimeout(() => { bootEl.classList.add("fade"); setTimeout(() => { bootEl.hidden = true; bootEl.classList.remove("fade"); res(); }, 450); }, time);
    });
  }
  function showLogin(lock) {
    hideStart(); hideMenu();
    return new Promise((res) => {
      loginEl.hidden = false; loginEl.className = S.theme === "retro" ? "login-retro" : isXP() ? "login-xp" : "login-modern" + (S.theme === "neon" ? " neon" : isW10() ? " w10" : isMac() ? " mac" : isCros() ? " cros" : isW11() ? " w11" : "");
      loginEl.style.setProperty("--wp", wallpaperCss());
      const needPass = !!S.pass;
      const others = ACCOUNTS.all(); const userList = others.length > 1 ? `<div class="lg-users">${others.map((u) => `<button class="${u.id === UID ? "on" : ""}" data-uid="${u.id}"><span class="avatar">${esc(u.avatar)}</span><span>${esc(u.name)}</span></button>`).join("")}</div>` : "";
      const pickUser = (e) => { const b = e.target.closest("[data-uid]"); if (!b) return false; e.stopPropagation(); if (b.dataset.uid !== UID) ACCOUNTS.switchTo(b.dataset.uid); return true; };
      const finish = () => { loginEl.classList.add("fade"); setTimeout(() => { loginEl.hidden = true; loginEl.classList.remove("fade"); res(); }, 350); if (!lock) { sound("start"); setTimeout(() => toast(`Welcome, ${S.user}! 👋`), 600); } };
      const tryPass = async (input, err) => { if (!needPass) return finish(); if ((await hashPass(input.value)) === S.pass) finish(); else { err.textContent = "That password isn't right. Try again."; input.value = ""; input.focus(); loginEl.querySelector(".lg-card, .lx-user, .lr-dlg")?.classList.add("shake"); setTimeout(() => loginEl.querySelector(".shake")?.classList.remove("shake"), 400); } };
      if (S.theme === "retro") {
        loginEl.innerHTML = `<div class="lr-dlg"><div class="lr-title">Welcome to Nova 98</div><div class="lr-body"><div class="lr-ic">🔑</div><div class="lr-form"><p>Type your password to log on to Nova.</p>
          <label>User name: ${others.length > 1 ? `<select class="lr-user">${others.map((u) => `<option value="${u.id}" ${u.id === UID ? "selected" : ""}>${esc(u.name)}</option>`).join("")}</select>` : `<input value="${esc(S.user)}" readonly>`}</label><label>Password: <input type="password" class="lr-pass" ${needPass ? "" : 'placeholder="(no password)"'} autocomplete="current-password"></label><small class="lr-err"></small></div>
          <div class="lr-btns"><button class="lr-ok">OK</button><button class="lr-cancel">Restart</button></div></div></div>`;
        const inp = loginEl.querySelector(".lr-pass");
        loginEl.querySelector(".lr-user")?.addEventListener("change", (e) => ACCOUNTS.switchTo(e.target.value));
        loginEl.querySelector(".lr-ok").addEventListener("click", () => tryPass(inp, loginEl.querySelector(".lr-err")));
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") tryPass(inp, loginEl.querySelector(".lr-err")); });
        loginEl.querySelector(".lr-cancel").addEventListener("click", () => { loginEl.hidden = true; restart(); });
        setTimeout(() => inp.focus(), 50);
      } else if (isXP()) {
        loginEl.innerHTML = `<div class="lx-top"></div><div class="lx-mid"><div class="lx-left"><div class="bx-logo small">${I.logo}<div><b>Nova</b><span>OS</span><sup>xp</sup></div></div><p>To begin, click your user name</p></div><div class="lx-sep"></div>
          <div class="lx-right">${others.filter((u) => u.id !== UID).map((u) => `<button class="lx-user lx-other" data-uid="${u.id}"><div class="avatar">${esc(u.avatar)}</div><div><b>${esc(u.name)}</b></div></button>`).join("")}<button class="lx-user lx-me"><div class="avatar">${esc(S.avatar)}</div><div><b>${esc(S.user)}</b>${needPass ? `<form class="lx-pass" hidden><small>Type your password</small><div><input type="password" autocomplete="current-password"><button class="lx-go" title="Go">➜</button></div><small class="lx-err"></small></form>` : ""}</div></button></div></div>
          <div class="lx-bot"><button class="lx-off">⏻ Restart Nova OS</button><span>After you sign in, you can add or change your password in Settings.</span></div>`;
        const user = loginEl.querySelector(".lx-me"), form = loginEl.querySelector(".lx-pass");
        loginEl.querySelectorAll(".lx-other").forEach((b) => b.addEventListener("click", pickUser));
        user.addEventListener("click", (e) => { if (!needPass) return finish(); if (form.hidden) { form.hidden = false; user.classList.add("on"); form.querySelector("input").focus(); } if (e.target.closest(".lx-go")) e.preventDefault(); });
        form?.addEventListener("submit", (e) => { e.preventDefault(); tryPass(form.querySelector("input"), form.querySelector(".lx-err")); });
        loginEl.querySelector(".lx-off").addEventListener("click", () => { loginEl.hidden = true; restart(); });
      } else {
        const now = new Date();
        loginEl.innerHTML = `<div class="lg-bg"></div><div class="lg-lock"><div class="lg-time">${timeStr(now)}</div><div class="lg-date">${now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div><div class="lg-hint">Click or press any key to sign in</div><div class="lg-extras"></div></div>
          <div class="lg-card" hidden><div class="avatar huge">${esc(S.avatar)}</div><div class="lg-name">${esc(S.user)}</div>${needPass ? `<form class="lg-form"><input type="password" placeholder="Password" autocomplete="current-password"><button title="Sign in">➜</button></form><div class="lg-err"></div>` : `<button class="btn primary lg-sign">Sign in</button>`}</div>${userList}`;
        const lock2 = loginEl.querySelector(".lg-lock"), card = loginEl.querySelector(".lg-card");
        if (NOS.lockExtras) try { NOS.lockExtras(loginEl.querySelector(".lg-extras"), loginEl, lock); } catch (e) { console.warn(e); }
        const tick = setInterval(() => { if (loginEl.hidden) return clearInterval(tick); const d = new Date(); const t = loginEl.querySelector(".lg-time"); if (t) t.textContent = timeStr(d); }, 1000);
        const reveal = () => { if (!card.hidden) return; lock2.classList.add("up"); card.hidden = false; loginEl.classList.add("blur"); setTimeout(() => (card.querySelector("input") || card.querySelector("button")).focus(), 50); };
        loginEl.onclick = (e) => { if (pickUser(e)) return; reveal(); }; loginEl.onkeydown = (e) => { if (card.hidden) { e.preventDefault(); reveal(); } };
        card.querySelector(".lg-sign")?.addEventListener("click", (e) => { e.stopPropagation(); finish(); });
        card.querySelector(".lg-form")?.addEventListener("submit", (e) => { e.preventDefault(); tryPass(card.querySelector("input"), card.querySelector(".lg-err")); });
        setTimeout(() => loginEl.focus(), 50); loginEl.tabIndex = -1;
      }
    });
  }
  async function signOut() {
    for (const w of [...wins]) { if (w.onClose) { focusWin(w); const ok = await w.onClose(); if (ok === false) return; } closeWin(w, true); }
    await showLogin();
  }
  async function restart() {
    for (const w of [...wins]) { if (w.onClose) { focusWin(w); const ok = await w.onClose(); if (ok === false) return; } closeWin(w, true); }
    hideStart(); await boot(); await showLogin();
  }

  /* ---------------- desktop widgets ---------------- */
  const widgetLayer = $("#widgets");
  const widgetTypes = {}; // registered by os-extra.js: { name, w, h, resizable, render(box, data, save) -> cleanup }
  let widgets = store.get("widgets", null);
  const saveWidgets = () => store.set("widgets", widgets || []);
  const cleanups = new Map();
  function renderWidgets() {
    for (const fn of cleanups.values()) { try { fn && fn(); } catch { /* ignore */ } }
    cleanups.clear(); widgetLayer.textContent = "";
    for (const wd of widgets || []) {
      const t = widgetTypes[wd.type]; if (!t) continue;
      const box = el("div", "widget w-" + wd.type + (t.resizable ? " resizable" : ""));
      const W = widgetLayer.clientWidth || innerWidth, H = widgetLayer.clientHeight || innerHeight;
      wd.x = Math.max(0, Math.min(W - 60, wd.x)); wd.y = Math.max(0, Math.min(H - 40, wd.y));
      Object.assign(box.style, { left: wd.x + "px", top: wd.y + "px", width: (wd.w || t.w) + "px", height: (wd.h || t.h) + "px" });
      const body = el("div", "w-body"); box.appendChild(body);
      const x = el("button", "w-close", I.close); x.title = "Remove widget"; box.appendChild(x);
      x.addEventListener("click", () => { widgets = widgets.filter((o) => o !== wd); saveWidgets(); renderWidgets(); });
      box.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || e.target.closest("textarea, input, button, select, a, .w-nodrag")) return;
        const r = box.getBoundingClientRect(); if (t.resizable && e.clientX > r.right - 16 && e.clientY > r.bottom - 16) return;
        e.preventDefault(); box.setPointerCapture(e.pointerId); box.classList.add("drag");
        const s0 = { x: e.clientX, y: e.clientY, l: wd.x, t: wd.y };
        const mv = (ev) => { wd.x = Math.max(0, s0.l + ev.clientX - s0.x); wd.y = Math.max(0, s0.t + ev.clientY - s0.y); box.style.left = wd.x + "px"; box.style.top = wd.y + "px"; };
        const up = () => { box.removeEventListener("pointermove", mv); box.removeEventListener("pointerup", up); box.classList.remove("drag"); saveWidgets(); };
        box.addEventListener("pointermove", mv); box.addEventListener("pointerup", up);
      });
      if (t.resizable) { let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (!box.isConnected) return; wd.w = box.offsetWidth; wd.h = box.offsetHeight; saveWidgets(); }, 300); }).observe(box); }
      widgetLayer.appendChild(box);
      cleanups.set(wd, t.render(body, wd, saveWidgets, box));
    }
  }
  function addWidget(type, x, y, extra) {
    const t = widgetTypes[type]; if (!t) return;
    const r = widgetLayer.getBoundingClientRect();
    let px = x == null ? null : Math.max(0, x - r.left - t.w / 2), py = y == null ? null : Math.max(0, y - r.top - 20);
    if (px == null) { // find a free spot, filling columns from the right edge
      const th = t.h || 160, boxes = (widgets || []).map((o) => { const ot = widgetTypes[o.type] || {}; return [o.x, o.y, o.w || ot.w || 200, o.h || ot.h || 160]; });
      const free = (cx, cy) => !boxes.some(([bx, by, bw, bh]) => cx < bx + bw + 12 && cx + t.w + 12 > bx && cy < by + bh + 12 && cy + th + 12 > by);
      outer: for (let cx = r.width - t.w - 24; cx >= 120; cx -= 40) for (let cy = 20; cy + th <= r.height - 10; cy += 20) if (free(cx, cy)) { px = cx; py = cy; break outer; }
      if (px == null) { px = Math.max(0, r.width / 2 - t.w / 2); py = Math.max(0, r.height / 3 - 20); }
    }
    const wd = Object.assign({ id: Math.random().toString(36).slice(2), type, x: px, y: py }, extra || {});
    widgets = (widgets || []).concat([wd]); saveWidgets(); renderWidgets();
    return wd;
  }
  window.addEventListener("resize", () => renderWidgets());

  /* ---------------- shared API for os-extra.js ---------------- */
  const NOS = {
    S, save, FS, APPS, I, WP, el, $, $$, esc, store, launch, openWindow, focusWin, minimize, closeWin, wins, get focused() { return focused; },
    menu, hideMenu, dialog, ask, confirmBox, fileDialog, toast, notify, sound, beep, kindOf, iconFor, fmtSize, timeStr, openPath, downloadNode, uploadFiles,
    on, emit, bus, widgetTypes, addWidget, renderWidgets, classic, isXP, isW10, applyTheme, setCustomWallpaper, extOf, get widgets() { return widgets; },
    addRecent, moveInto, setDesk, taskView, startSaver, openWithItems, ACCENTS, showLogin: (l) => showLogin(l), renderTaskbar: () => renderTaskbar(), hideStart: () => hideStart(), togglePin, settingsSections: [], DEFAULT_WP,
    ACCOUNTS, hashPass, DESK_APPS, isMac, isCros, isW11, applySnap: (w, z) => applySnap(w, z), toggleMax: (w) => toggleMax(w), get notes() { return notes; }, renderIcons: () => renderIcons(), signOut: () => signOut(), toggleStart: (f) => toggleStart(f), get startEl() { return startEl; }, trayHtml: (d, k) => trayHtml(d, k),
    get recent() { return recent; }, wallpaperCss: () => wallpaperCss(), get clip() { return fileClip; }, set clip(v) { fileClip = v; },
  };
  window.NOS = NOS;

  /* ---------------- start up ---------------- */
  (async () => {
    OS.dataset.theme = S.theme;
    $("#wallpaper").style.background = wallpaperCss();
    applyScreen();
    try { await FS.seed(); } catch (e) { console.warn("file system unavailable", e); }
    renderTaskbar();
    await boot();
    renderIcons();
    await showLogin();
    renderIcons();
    if (widgets === null) { widgets = []; if (widgetTypes.clock) addWidget("clock", innerWidth - 150, 90); }
    renderWidgets();
    (S.startupApps || []).filter((id) => APPS[id] && !APPS[id].hidden).forEach((id, i) => setTimeout(() => launch(id), 300 + i * 250));
    emit("ready");
  })();

  // hook for automated tests
  window.__novaos = { S, FS, APPS, launch, wins, applyTheme, save, openPath, notify, addWidget, applySnap, setDesk, taskView, startSaver, renderIcons, get focused() { return focused; }, get widgets() { return widgets; } };
})();
