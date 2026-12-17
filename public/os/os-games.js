/* ================= Nova OS 1.3: Game Hub (fully customizable games) ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { APPS, I, el, $, $$, esc, store, launch, openWindow, toast, on, emit } = N;
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const segs = (s) => [...new Intl.Segmenter().segment(s)].map((x) => x.segment).filter((c) => c.trim() && c !== "️");
  const snd = (n) => { if (store.get("gameSound", true)) N.sound(n); };
  const best = (key, val, lower) => { const k = "best:" + key, old = store.get(k, null); if (val == null) return old; if (old == null || (lower ? val < old : val > old)) { store.set(k, val); emit("gamebest", key); return true; } return false; };
  const GRP = "Games";

  Object.assign(I, {
    neondash: '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="#0b0420"/><path d="M6 36h36" stroke="#00f3ff" stroke-width="2"/><path d="M27 36l5-9 5 9z" fill="#ff2bd6"/><rect x="11" y="20" width="11" height="11" rx="1.5" fill="#00f3ff" transform="rotate(-15 16.5 25.5)"/><path d="M6 24h4M5 28h4" stroke="#00f3ff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></svg>',
    battlegrounds: '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="#0b0420"/><path d="M8 36l10-14 6 8 5-6 11 12z" fill="#2a2f52"/><rect x="21" y="9" width="2" height="9" fill="#fff" opacity=".9"/><rect x="29" y="11" width="2" height="7" fill="#fff" opacity=".6"/><circle cx="24" cy="28" r="9" fill="none" stroke="#ff3b4e" stroke-width="2" opacity=".85"/><rect x="20" y="20" width="8" height="7" rx="1" fill="#f1c27d"/><rect x="19" y="27" width="10" height="8" fill="#3b6bff"/><rect x="19" y="31" width="10" height="1.5" fill="#2fd8ff"/><path d="M29 29l7-3" stroke="#ffd23b" stroke-width="2.5" stroke-linecap="round"/><circle cx="37" cy="25.5" r="2.5" fill="#ffd23b"/></svg>',
    arena: '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="#0b0420"/><circle cx="24" cy="24" r="15" fill="none" stroke="#7a5cff" stroke-width="1.5" opacity=".6"/><circle cx="24" cy="26" r="4.5" fill="#00f3ff"/><path d="M24 21V12" stroke="#ffe14d" stroke-width="2" stroke-linecap="round"/><path d="M13 14l4 4-4 4-4-4z" fill="#ff2bd6"/><path d="M36 30l3 5h-6z" fill="#ffe14d"/><rect x="32" y="12" width="6" height="6" fill="#a855f7" transform="rotate(20 35 15)"/></svg>',
  });

  /* =====================================================================
     SETTINGS SYSTEM
     Each game has a schema: {k, l (label), t: range|select|toggle|color|text, def, ...}
     ===================================================================== */
  const GAMES = {};
  const def = (id, cfg) => { GAMES[id] = Object.assign({ presets: {}, fmtBest: (v) => v, bestKey: () => id, color: "#7a5cff" }, cfg); };
  const rawExt = (G) => { try { return JSON.parse(localStorage.getItem(G.ext.key) || "{}") || {}; } catch { return {}; } };
  const opts = (id) => { const G = GAMES[id], o = {}, saved = G.ext ? G.ext.read(rawExt(G)) : store.get("gopt:" + id, {}); G.schema.forEach((f) => { o[f.k] = f.k in saved ? saved[f.k] : f.def; }); return o; };
  const saveOpts = (id, patch) => {
    const G = GAMES[id];
    if (G.ext) { const o = Object.assign(opts(id), patch); try { localStorage.setItem(G.ext.key, JSON.stringify(G.ext.write(o, rawExt(G)))); } catch { /* ignore */ } }
    else store.set("gopt:" + id, Object.assign(store.get("gopt:" + id, {}), patch));
    emit("gameopts", id);
  };
  const resetOpts = (id) => { const G = GAMES[id]; if (G.ext) { const d = {}; G.schema.forEach((f) => (d[f.k] = f.def)); saveOpts(id, d); } else { store.set("gopt:" + id, {}); emit("gameopts", id); } };
  N.gameOpts = opts; N.GAMES = GAMES;

  /* every game window gets a ⚙ button and restarts when its settings change */
  function gameWin(id, o) {
    const w = openWindow(Object.assign({ app: id, title: GAMES[id].name, icon: I[id] }, o));
    const gear = el("button", "wb wb-gear", "⚙"); gear.title = "Change this game's settings";
    gear.addEventListener("click", (e) => { e.stopPropagation(); launch("arcade", id); });
    w.el.querySelector(".win-btns").prepend(gear);
    on("gameopts", (gid) => { if (gid === id && w.el.isConnected && w.restart) w.restart(); });
    return w;
  }
  const hiddenKeys = new Set(); // keys currently held, for canvas games
  addEventListener("keyup", (e) => hiddenKeys.delete(e.code));
  addEventListener("blur", () => hiddenKeys.clear());

  /* =====================================================================
     GAME DEFINITIONS (schemas + presets)
     ===================================================================== */
  const THEMES4 = [["classic", "Classic"], ["dark", "Dark"], ["ocean", "Ocean"], ["candy", "Candy"], ["neon", "Neon"]];
  /* ---- Your full games (Neon Dash Online and Neon Arena). The hub edits the games' own saved settings. ---- */
  const DASH_TOG = ["autojump", "buffer", "autopause", "hitbox", "attempt", "pstats", "shake", "particles", "bgfx", "musicsync", "ghost", "vibrate", "fps", "muted"];
  def("neondash", { name: "Neon Dash", full: true, color: "#00f3ff", sub: "Your full game", desc: "Your Neon Dash Online: levels, the level editor, online leaderboards, characters and everything else.", controls: "Space, ↑ or click to jump · Esc to pause · settings are also inside the game",
    bestKey: () => "none",
    ext: { key: "neonDashSettings_v1",
      read: (raw) => { const o = {}; ["master", "sfx", "music"].forEach((k) => { if (isFinite(+raw[k]) && k in raw) o[k] = +raw[k]; }); DASH_TOG.forEach((k) => { if (k in raw) o[k] = !!+raw[k]; }); return o; },
      write: (o, raw) => { ["master", "sfx", "music"].forEach((k) => (raw[k] = +o[k])); DASH_TOG.forEach((k) => { raw[k] = k === "muted" ? !!o[k] : o[k] ? 1 : 0; }); return raw; } },
    schema: [
      { sec: "Sound", k: "master", l: "Master volume", t: "range", min: 0, max: 1, step: 0.05, def: 0.8, pct: true },
      { sec: "Sound", k: "sfx", l: "Sound effects", t: "range", min: 0, max: 1, step: 0.05, def: 1, pct: true },
      { sec: "Sound", k: "music", l: "Music", t: "range", min: 0, max: 1, step: 0.05, def: 0.35, pct: true },
      { sec: "Sound", k: "muted", l: "Mute everything", t: "toggle", def: false },
      { sec: "Gameplay", k: "autojump", l: "Hold to keep jumping", t: "toggle", def: true, hint: "Holding the button jumps again the moment you land" },
      { sec: "Gameplay", k: "buffer", l: "Jump buffer", t: "toggle", def: true, hint: "A tap just before landing still counts" },
      { sec: "Gameplay", k: "autopause", l: "Pause when the window loses focus", t: "toggle", def: true },
      { sec: "Gameplay", k: "hitbox", l: "Show hitboxes", t: "toggle", def: false, hint: "Handy in Practice mode" },
      { sec: "Gameplay", k: "attempt", l: "Attempt counter", t: "toggle", def: true },
      { sec: "Gameplay", k: "pstats", l: "Count me as a player", t: "toggle", def: true, hint: "Lets the game owner see how many people play" },
      { sec: "Visuals", k: "shake", l: "Screen shake", t: "toggle", def: true },
      { sec: "Visuals", k: "particles", l: "Particles", t: "toggle", def: true },
      { sec: "Visuals", k: "bgfx", l: "Background scenery", t: "toggle", def: true },
      { sec: "Visuals", k: "musicsync", l: "Screen pulses to the beat", t: "toggle", def: false },
      { sec: "Visuals", k: "ghost", l: "Ghost runner (race the fastest online run)", t: "toggle", def: true },
      { sec: "Visuals", k: "vibrate", l: "Controller vibration", t: "toggle", def: true },
      { sec: "Visuals", k: "fps", l: "Show FPS", t: "toggle", def: false },
    ],
    presets: { "Full effects": { shake: true, particles: true, bgfx: true, musicsync: true }, "Fast (school laptop)": { particles: false, bgfx: false, shake: false, musicsync: false }, "Practice helper": { hitbox: true, autojump: true, buffer: true, attempt: true }, Quiet: { music: 0, sfx: 0.5, muted: false } } });

  const AR_MODES = [["ffa", "Free-for-all"], ["tdm", "Team Deathmatch"], ["duel", "1v1 Duel"], ["koth", "Hardpoint"], ["dom", "Domination"], ["elim", "Team Elimination"], ["infect", "Infected"], ["jugg", "Juggernaut"], ["lms", "Last Man Standing"], ["gun", "Gun Game"], ["oitc", "One in the Chamber"], ["insta", "Instagib"], ["roulette", "Roulette"], ["snipe", "Snipers Only"], ["shotty", "Shotgun Mayhem"], ["sidearm", "Sidearms Only"], ["blades", "Blade Party"], ["rockets", "Rocket Arena"], ["lowgrav", "Low Gravity"], ["heads", "Headshots Only"], ["vamp", "Vampire"], ["speed", "Speed Demon"], ["grapple", "Grapple Frenzy"]];
  const AR_TOG = { invert: 0, showfps: 0, qa: 0, blood: 0, dmgn: 0, kc: 1, mev: 1, brk: 1, mveh: 1, mm: 0 };
  def("arena", { name: "Neon Arena", full: true, color: "#ff2bd6", sub: "Your full game", desc: "Your Neon Arena: the 3D shooter with online matches, all the maps, modes, vehicles, loadouts and campaign.", controls: "WASD to move · mouse to aim · click to shoot · Esc to pause · settings are also inside the game",
    bestKey: () => "none",
    ext: { key: "neonArena_v1",
      read: (raw) => { const o = {}; ["sens", "fov", "vol"].forEach((k) => { if (k in raw && isFinite(+raw[k])) o[k] = +raw[k]; }); if (raw.cross) o.cross = raw.cross; if (raw.mode) o.mode = raw.mode; if ("q" in raw || "lite" in raw) o.q = raw.lite ? -1 : +raw.q || 0; Object.keys(AR_TOG).forEach((k) => { if (k in raw) o[k] = !!+raw[k]; }); return o; },
      write: (o, raw) => { raw.sens = +o.sens; raw.fov = +o.fov; raw.vol = +o.vol; raw.cross = o.cross; raw.mode = o.mode; raw.lite = +o.q < 0 ? 1 : 0; raw.q = Math.max(0, +o.q); Object.keys(AR_TOG).forEach((k) => (raw[k] = o[k] ? 1 : 0)); return raw; } },
    schema: [
      { sec: "Controls", k: "sens", l: "Mouse sensitivity", t: "range", min: 0.2, max: 3, step: 0.05, def: 1 },
      { sec: "Controls", k: "fov", l: "Field of view", t: "range", min: 70, max: 110, step: 1, def: 90, u: "°" },
      { sec: "Controls", k: "invert", l: "Invert mouse Y", t: "toggle", def: false },
      { sec: "Controls", k: "vol", l: "Volume", t: "range", min: 0, max: 1, step: 0.05, def: 0.6, pct: true },
      { sec: "Match", k: "mode", l: "Quick Play mode", t: "select", def: "ffa", o: AR_MODES },
      { sec: "Match", k: "kc", l: "Killcam", t: "toggle", def: true },
      { sec: "Match", k: "mev", l: "Map events", t: "toggle", def: true },
      { sec: "Match", k: "brk", l: "Breakable crates", t: "toggle", def: true },
      { sec: "Match", k: "mveh", l: "Vehicles", t: "toggle", def: true },
      { sec: "Look", k: "cross", l: "Crosshair color", t: "color", def: "#00f3ff" },
      { sec: "Look", k: "mm", l: "Minimap", t: "toggle", def: false },
      { sec: "Look", k: "dmgn", l: "Damage numbers", t: "toggle", def: false },
      { sec: "Look", k: "blood", l: "Blood effects", t: "toggle", def: false },
      { sec: "Graphics", k: "q", l: "Graphics quality", t: "select", def: 0, o: [[-1, "Potato (fastest, for Chromebooks)"], [0, "Low"], [1, "Medium"], [2, "High"], [3, "Ultra"], [4, "Extreme"], [5, "MAX (gaming PC)"]] },
      { sec: "Graphics", k: "qa", l: "Lower graphics automatically if it gets laggy", t: "toggle", def: false },
      { sec: "Graphics", k: "showfps", l: "Show FPS", t: "toggle", def: false },
    ],
    presets: { Chromebook: { q: -1, qa: true, blood: false }, Balanced: { q: 1, qa: true }, Pretty: { q: 3, qa: false }, "Gaming PC": { q: 5, qa: false }, "Low gravity party": { mode: "lowgrav" }, "Snipers only": { mode: "snipe" } } });
  def("battlegrounds", { name: "Neon Battlegrounds", full: true, color: "#ff3b4e", sub: "Your full game", desc: "A 3D battlegrounds fighter: build your own avatar, pick Powerhouse, Brawler, Berserker or Shadow, and brawl bots across a giant mountain map.", controls: "WASD move · click M1 · 1-4 moves · F block · Q dash · G awaken · Esc pause",
    bestKey: () => "none",
    ext: { key: "neonBG_v1",
      read: (raw) => { const o = {}; ["gfx", "style", "diff"].forEach((k) => { if (raw[k]) o[k] = raw[k]; }); ["vol", "sens", "rscale", "bots", "goal"].forEach((k) => { if (k in raw && isFinite(+raw[k])) o[k] = +raw[k]; }); ["shake", "invY", "fps"].forEach((k) => { if (k in raw) o[k] = !!raw[k]; }); return o; },
      write: (o, raw) => { ["gfx", "style", "diff"].forEach((k) => (raw[k] = o[k])); ["vol", "sens", "rscale", "bots", "goal"].forEach((k) => (raw[k] = +o[k])); ["shake", "invY", "fps"].forEach((k) => (raw[k] = !!o[k])); if (o.gfx !== "auto") raw.autoPick = null; return raw; } },
    schema: [
      { sec: "Fighter", k: "style", l: "Fighting style", t: "select", def: "powerhouse", o: [["powerhouse", "Powerhouse"], ["brawler", "Brawler"], ["berserker", "Berserker"], ["shadow", "Shadow"], ["speedster", "Speedster"], ["astral", "Astral"], ["tectonic", "Tectonic"], ["frostbite", "Frostbite"], ["deadeye", "Deadeye"], ["ordinary", "Ordinary"], ["weaver", "Weaver"], ["gravity", "Gravity Warden"], ["tide", "Tidecaller"], ["blade", "Blade Dancer"], ["mech", "Mech Pilot"], ["verdant", "Verdant"], ["chrono", "Chronomancer"], ["magma", "Magma Golem"], ["prism", "Prism"], ["thief", "Phantom Thief"], ["beast", "Beastmaster"], ["sound", "Soundwave"], ["glacier", "Glacier Knight"], ["ink", "Inkblade"], ["comet", "Comet Knight"], ["sand", "Sandstorm"], ["plasma", "Plasma Ninja"]] },
      { sec: "Match", k: "bots", l: "Bots", t: "range", min: 1, max: 7, step: 1, def: 3 },
      { sec: "Match", k: "diff", l: "Bot difficulty", t: "select", def: "normal", o: [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]] },
      { sec: "Match", k: "goal", l: "KOs to win (0 = endless)", t: "range", min: 0, max: 30, step: 1, def: 10 },
      { sec: "Controls", k: "sens", l: "Mouse sensitivity", t: "range", min: 0.0005, max: 0.004, step: 0.0001, def: 0.0022 },
      { sec: "Controls", k: "invY", l: "Invert camera Y", t: "toggle", def: false },
      { sec: "Controls", k: "vol", l: "Volume", t: "range", min: 0, max: 1, step: 0.05, def: 0.7, pct: true },
      { sec: "Graphics", k: "gfx", l: "Graphics", t: "select", def: "auto", o: [["auto", "Auto"], ["low", "Low (Chromebook)"], ["medium", "Medium"], ["high", "High"], ["ultra", "Ultra"], ["insane", "Insane (gaming PC)"]] },
      { sec: "Graphics", k: "rscale", l: "Render scale", t: "range", min: 0.5, max: 1, step: 0.05, def: 1, pct: true },
      { sec: "Graphics", k: "shake", l: "Camera shake", t: "toggle", def: true },
      { sec: "Graphics", k: "fps", l: "Show FPS", t: "toggle", def: false },
    ],
    presets: { Chromebook: { gfx: "low", rscale: 0.8 }, Balanced: { gfx: "medium", rscale: 1 }, Pretty: { gfx: "high", rscale: 1 }, "Gaming PC": { gfx: "ultra", rscale: 1 }, "Max everything": { gfx: "insane", rscale: 1 } } });
  def("minesweeper", { name: "Minesweeper", color: "#64748b", desc: "Clear the field without digging up a mine. Numbers tell you how many mines touch that square.", controls: "Click to dig · right-click to flag · click a number to clear around it",
    fmtBest: (v) => v + "s", bestKey: (o) => "minesweeper:" + (o.level === "custom" ? `${o.rows}x${o.cols}x${o.mines}` : o.level),
    schema: [
      { sec: "Board", k: "level", l: "Size", t: "select", def: "easy", o: [["easy", "Easy · 9×9, 10 mines"], ["medium", "Medium · 16×16, 40 mines"], ["hard", "Hard · 16×30, 99 mines"], ["custom", "Custom…"]] },
      { sec: "Board", k: "rows", l: "Rows", t: "range", min: 5, max: 24, step: 1, def: 12, show: (o) => o.level === "custom" },
      { sec: "Board", k: "cols", l: "Columns", t: "range", min: 5, max: 40, step: 1, def: 16, show: (o) => o.level === "custom" },
      { sec: "Board", k: "mines", l: "Mines", t: "range", min: 1, max: 300, step: 1, def: 30, show: (o) => o.level === "custom" },
      { sec: "Board", k: "cell", l: "Square size", t: "range", min: 20, max: 48, step: 2, def: 32, u: "px" },
      { sec: "Rules", k: "safe", l: "First click is always safe", t: "toggle", def: true },
      { sec: "Rules", k: "chord", l: "Click a number to clear around it", t: "toggle", def: true },
      { sec: "Rules", k: "marks", l: "Question marks (right-click twice)", t: "toggle", def: false },
      { sec: "Look", k: "theme", l: "Theme", t: "select", def: "classic", o: THEMES4 },
      { sec: "Look", k: "mine", l: "Mine", t: "select", def: "💣", o: ["💣", "💥", "👾", "🐞", "🦠", "💀", "🍄"].map((x) => [x, x]) },
      { sec: "Look", k: "flag", l: "Flag", t: "select", def: "🚩", o: ["🚩", "⛳", "❌", "📍", "🏴", "⭐"].map((x) => [x, x]) },
    ],
    presets: { Beginner: { level: "easy" }, Intermediate: { level: "medium" }, Expert: { level: "hard", cell: 26 }, Giant: { level: "custom", rows: 24, cols: 40, mines: 200, cell: 22 } } });

  def("solitaire", { name: "Solitaire", color: "#17803d", desc: "Klondike solitaire. Build the four suit piles from Ace to King.", controls: "Click a card, then click where it goes · double-click to send to the top piles",
    fmtBest: (v) => fmtT(v), bestKey: (o) => "solitaire:" + o.draw,
    schema: [
      { sec: "Rules", k: "draw", l: "Draw", t: "select", def: 1, o: [[1, "1 card at a time"], [3, "3 cards at a time"]] },
      { sec: "Rules", k: "passes", l: "Trips through the deck", t: "select", def: 0, o: [[0, "Unlimited"], [3, "3"], [1, "1 (hardcore)"]] },
      { sec: "Rules", k: "undo", l: "Allow undo", t: "toggle", def: true },
      { sec: "Rules", k: "fromFound", l: "Allow taking cards back from the top piles", t: "toggle", def: true },
      { sec: "Rules", k: "timer", l: "Show timer", t: "toggle", def: true },
      { sec: "Look", k: "table", l: "Table color", t: "color", def: "#17803d" },
      { sec: "Look", k: "back", l: "Card back color", t: "color", def: "#2453b8" },
      { sec: "Look", k: "pattern", l: "Card back pattern", t: "select", def: "stripes", o: [["stripes", "Stripes"], ["dots", "Dots"], ["plain", "Plain"], ["stars", "Stars"]] },
      { sec: "Look", k: "four", l: "4-color suits (♦ blue, ♣ green)", t: "toggle", def: false },
      { sec: "Look", k: "size", l: "Card size", t: "select", def: 1, o: [[0.8, "Small"], [1, "Normal"], [1.2, "Large"]] },
    ],
    presets: { Relaxed: { draw: 1, passes: 0, undo: true }, Classic: { draw: 3, passes: 0, undo: true }, Vegas: { draw: 3, passes: 3, undo: false }, Hardcore: { draw: 3, passes: 1, undo: false, fromFound: false } } });

  def("snake", { name: "Snake", color: "#16a34a", desc: "Eat the food to grow longer. Don't crash into the walls or yourself!", controls: "Arrow keys or WASD · P to pause · Space to restart",
    bestKey: (o) => "snake:" + o.walls,
    schema: [
      { sec: "Board", k: "size", l: "Board size", t: "range", min: 10, max: 40, step: 1, def: 20, u: " squares" },
      { sec: "Board", k: "walls", l: "Walls", t: "select", def: "solid", o: [["solid", "Solid (crash)"], ["wrap", "Wrap around"]] },
      { sec: "Board", k: "rocks", l: "Rocks in the way", t: "range", min: 0, max: 30, step: 1, def: 0 },
      { sec: "Speed", k: "speed", l: "Speed", t: "range", min: 1, max: 10, step: 1, def: 5 },
      { sec: "Speed", k: "speedUp", l: "Speed up when you eat", t: "toggle", def: true },
      { sec: "Speed", k: "grow", l: "Grow per food", t: "range", min: 1, max: 5, step: 1, def: 1 },
      { sec: "Speed", k: "foods", l: "Food on the board", t: "range", min: 1, max: 5, step: 1, def: 1 },
      { sec: "Look", k: "color", l: "Snake color", t: "color", def: "#4ade80" },
      { sec: "Look", k: "food", l: "Food", t: "select", def: "🍎", o: ["🍎", "🍕", "⭐", "🍩", "💎", "🐭", "🍒", "🍪"].map((x) => [x, x]) },
      { sec: "Look", k: "board", l: "Board", t: "select", def: "forest", o: [["forest", "Forest"], ["night", "Night"], ["desert", "Desert"], ["neon", "Neon"], ["classic", "Classic phone"]] },
    ],
    presets: { Chill: { speed: 3, walls: "wrap", rocks: 0, speedUp: false }, Classic: { speed: 5, walls: "solid", rocks: 0, grow: 1, speedUp: true }, Fast: { speed: 8, walls: "solid", speedUp: true }, Insane: { speed: 10, rocks: 15, grow: 3, foods: 3 } } });

  def("g2048", { name: "2048", color: "#edc22e", desc: "Slide the tiles. When two tiles with the same number touch, they join into one!", controls: "Arrow keys, WASD or swipe",
    bestKey: (o) => "g2048:" + o.size,
    schema: [
      { sec: "Board", k: "size", l: "Board size", t: "range", min: 3, max: 6, step: 1, def: 4, u: "×" },
      { sec: "Board", k: "target", l: "Goal tile", t: "select", def: 2048, o: [256, 512, 1024, 2048, 4096, 8192].map((x) => [x, String(x)]) },
      { sec: "Board", k: "four", l: "Chance of a 4 tile", t: "range", min: 0, max: 50, step: 5, def: 10, u: "%" },
      { sec: "Board", k: "start", l: "Starting tiles", t: "range", min: 1, max: 4, step: 1, def: 2 },
      { sec: "Rules", k: "undo", l: "Undo button", t: "toggle", def: false },
      { sec: "Look", k: "theme", l: "Theme", t: "select", def: "classic", o: THEMES4 },
    ],
    presets: { Tiny: { size: 3, target: 256 }, Classic: { size: 4, target: 2048, undo: false }, Big: { size: 5, target: 4096 }, Huge: { size: 6, target: 8192 } } });

  def("tictactoe", { name: "Tic-Tac-Toe", color: "#2f6bff", desc: "Get a row before your opponent does. Play the computer or a friend.", controls: "Click a square (or press 1–9)",
    fmtBest: () => "", bestKey: () => "none",
    schema: [
      { sec: "Game", k: "mode", l: "Opponent", t: "select", def: "easy", o: [["easy", "Computer: Easy"], ["medium", "Computer: Medium"], ["hard", "Computer: Unbeatable"], ["2p", "2 players"]] },
      { sec: "Game", k: "size", l: "Board", t: "select", def: 3, o: [[3, "3×3 (3 in a row)"], [4, "4×4 (4 in a row)"], [5, "5×5 (4 in a row)"]] },
      { sec: "Game", k: "first", l: "Who goes first", t: "select", def: "you", o: [["you", "You / X"], ["cpu", "Computer / O"], ["alt", "Take turns"]] },
      { sec: "Look", k: "xs", l: "X symbol", t: "text", def: "✕", max: 3 },
      { sec: "Look", k: "os", l: "O symbol", t: "text", def: "◯", max: 3 },
      { sec: "Look", k: "xc", l: "X color", t: "color", def: "#e8336d" },
      { sec: "Look", k: "oc", l: "O color", t: "color", def: "#2f6bff" },
    ],
    presets: { Easy: { mode: "easy", size: 3 }, Unbeatable: { mode: "hard", size: 3 }, "2 players": { mode: "2p" }, "Big board": { size: 5, mode: "medium" }, "Cats vs Dogs": { xs: "🐱", os: "🐶" } } });

  def("memory", { name: "Memory Match", color: "#7c3aed", desc: "Flip two cards at a time and find all the matching pairs.", controls: "Click cards to flip them",
    fmtBest: (v) => v + " moves", bestKey: (o) => "memory:" + o.pairs,
    schema: [
      { sec: "Game", k: "pairs", l: "Pairs", t: "range", min: 4, max: 18, step: 1, def: 8 },
      { sec: "Game", k: "theme", l: "Pictures", t: "select", def: "Animals", o: ["Animals", "Food", "Space", "Sports", "Faces", "Numbers", "Custom"].map((x) => [x, x]) },
      { sec: "Game", k: "custom", l: "Your emojis", t: "text", def: "🍀🌈🔥💧⚡🎈🎁🎯", max: 80, show: (o) => o.theme === "Custom" },
      { sec: "Game", k: "peek", l: "Peek at the start", t: "range", min: 0, max: 5, step: 1, def: 0, u: "s" },
      { sec: "Game", k: "delay", l: "Time to see a wrong pair", t: "range", min: 300, max: 2000, step: 100, def: 800, u: "ms" },
      { sec: "Game", k: "limit", l: "Time limit", t: "range", min: 0, max: 300, step: 15, def: 0, u: "s", hint: "0 means no limit" },
      { sec: "Look", k: "c1", l: "Card color 1", t: "color", def: "#7c3aed" },
      { sec: "Look", k: "c2", l: "Card color 2", t: "color", def: "#db2777" },
      { sec: "Look", k: "card", l: "Card size", t: "range", min: 50, max: 110, step: 5, def: 80, u: "px" },
    ],
    presets: { Little: { pairs: 6, peek: 3 }, Normal: { pairs: 8, peek: 0, limit: 0 }, Big: { pairs: 12, card: 70 }, "Speed run": { pairs: 10, limit: 60, delay: 400 } } });

  def("breakout", { name: "Breakout", color: "#f87171", desc: "Bounce the ball off your paddle to smash every brick.", controls: "Mouse or ← → to move · click or Space to launch",
    schema: [
      { sec: "Game", k: "lives", l: "Lives", t: "range", min: 1, max: 9, step: 1, def: 3 },
      { sec: "Game", k: "ball", l: "Ball speed", t: "range", min: 2, max: 10, step: 0.2, def: 4.6 },
      { sec: "Game", k: "faster", l: "Faster each level", t: "toggle", def: true },
      { sec: "Game", k: "paddle", l: "Paddle width", t: "range", min: 40, max: 200, step: 5, def: 90, u: "px" },
      { sec: "Game", k: "rows", l: "Brick rows", t: "range", min: 1, max: 10, step: 1, def: 4 },
      { sec: "Game", k: "cols", l: "Bricks per row", t: "range", min: 5, max: 14, step: 1, def: 10 },
      { sec: "Game", k: "tough", l: "Tough bricks in later levels", t: "toggle", def: true },
      { sec: "Game", k: "power", l: "Power-ups", t: "toggle", def: true, hint: "Catch falling gifts: wide paddle, slow ball or an extra life" },
      { sec: "Look", k: "theme", l: "Brick colors", t: "select", def: "rainbow", o: [["rainbow", "Rainbow"], ["neon", "Neon"], ["ice", "Ice"], ["fire", "Fire"], ["mono", "Grey"]] },
      { sec: "Look", k: "bc", l: "Ball color", t: "color", def: "#ffffff" },
      { sec: "Look", k: "pc", l: "Paddle color", t: "color", def: "#e5e7eb" },
      { sec: "Look", k: "trail", l: "Ball trail", t: "toggle", def: false },
    ],
    presets: { Easy: { lives: 5, ball: 3.4, paddle: 140 }, Normal: { lives: 3, ball: 4.6, paddle: 90, rows: 4, cols: 10 }, Hard: { lives: 2, ball: 7, paddle: 60 }, "Brick wall": { rows: 10, cols: 14 } } });

  def("sudoku", { name: "Sudoku", color: "#2f6bff", desc: "Fill the grid so every row, column and 3×3 box has the numbers 1 to 9.", controls: "Click a square, then type 1–9 · arrow keys to move",
    fmtBest: (v) => fmtT(v), bestKey: (o) => "sudoku:" + o.diff,
    schema: [
      { sec: "Game", k: "diff", l: "Difficulty", t: "select", def: "easy", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["expert", "Expert"]] },
      { sec: "Game", k: "lives", l: "Mistakes allowed", t: "select", def: 0, o: [[0, "Unlimited"], [5, "5"], [3, "3"], [1, "1"]] },
      { sec: "Game", k: "hints", l: "Hint button", t: "toggle", def: true },
      { sec: "Help", k: "showBad", l: "Show mistakes in red", t: "toggle", def: true },
      { sec: "Help", k: "peers", l: "Highlight row, column and box", t: "toggle", def: true },
      { sec: "Help", k: "same", l: "Highlight matching numbers", t: "toggle", def: true },
      { sec: "Help", k: "timer", l: "Show timer", t: "toggle", def: true },
      { sec: "Look", k: "cell", l: "Square size", t: "range", min: 32, max: 54, step: 2, def: 40, u: "px" },
      { sec: "Look", k: "accent", l: "Color", t: "color", def: "#2f6bff" },
    ],
    presets: { Easy: { diff: "easy", lives: 0, hints: true, showBad: true }, Medium: { diff: "medium" }, Hard: { diff: "hard", lives: 5 }, Expert: { diff: "expert", lives: 3, hints: false, showBad: false } } });

  def("flap", { name: "Nova Flap", color: "#38bdf8", desc: "Flap through the gaps between the pipes. How far can you get?", controls: "Click, Space or ↑ to flap",
    schema: [
      { sec: "Physics", k: "gravity", l: "Gravity", t: "range", min: 0.15, max: 0.8, step: 0.01, def: 0.38 },
      { sec: "Physics", k: "power", l: "Flap power", t: "range", min: 4, max: 11, step: 0.1, def: 6.8 },
      { sec: "Physics", k: "speed", l: "Pipe speed", t: "range", min: 1.5, max: 6, step: 0.1, def: 2.4 },
      { sec: "Physics", k: "gap", l: "Gap size", t: "range", min: 100, max: 240, step: 5, def: 150, u: "px" },
      { sec: "Physics", k: "spacing", l: "Space between pipes", t: "range", min: 60, max: 170, step: 5, def: 95 },
      { sec: "Physics", k: "faster", l: "Get faster as you go", t: "toggle", def: false },
      { sec: "Look", k: "bird", l: "Bird color", t: "color", def: "#facc15" },
      { sec: "Look", k: "pipe", l: "Pipe color", t: "color", def: "#22c55e" },
      { sec: "Look", k: "sky", l: "Sky", t: "select", def: "day", o: [["day", "Day"], ["sunset", "Sunset"], ["night", "Night"], ["neon", "Neon"]] },
    ],
    presets: { Easy: { gravity: 0.3, gap: 200, speed: 2 }, Normal: { gravity: 0.38, power: 6.8, gap: 150, speed: 2.4 }, Hard: { gap: 120, speed: 3.5, faster: true }, Moon: { gravity: 0.18, power: 4.5 } } });

  /* =====================================================================
     NEON MINI GAMES LIBRARY (all 137 games, each opens in its own window)
     ===================================================================== */
  let MINI = null;
  const loadMini = () => (MINI ? Promise.resolve(MINI) : fetch("/games/list.json").then((r) => r.json()).then((l) => (MINI = l)).catch(() => (MINI = [])));
  N.loadMini = loadMini; N.miniList = () => MINI || [];
  APPS.minigame = { name: "Mini Game", icon: I.games, hidden: true, open(id) {
    const g = (MINI || []).find((x) => x.id === id);
    const w = openWindow({ app: "minigame", title: g ? g.name : "Neon Mini Games", icon: g ? `<img class="mg-ic" src="${g.icon}" alt="">` : I.games, w: 1040, h: 680, minW: 420, minH: 320 });
    w.body.classList.add("gframe");
    const f = el("iframe"); f.src = "/games/" + (id ? "#g=" + encodeURIComponent(id) : ""); f.allow = "fullscreen; autoplay; gamepad; clipboard-write"; f.title = g ? g.name : "Neon Mini Games";
    w.body.appendChild(f);
    w.onFocus = () => setTimeout(() => { try { f.contentWindow.focus(); } catch { /* ignore */ } }, 0);
    if (!g) loadMini().then(() => { const g2 = (MINI || []).find((x) => x.id === id); if (g2 && w.el.isConnected) w.setTitle(g2.name); });
    return w;
  } };
  loadMini();
  const MCATS = [["all", "All"], ["new", "✨ New"], ["board", "Board"], ["cards", "Cards"], ["arcade", "Arcade"], ["puzzle", "Puzzle"], ["math", "🧮 Math"], ["3d", "3D"], ["online", "🌐 2P online"]];

  /* =====================================================================
     GAME HUB
     ===================================================================== */
  const ORDER = ["neondash", "arena", "battlegrounds", "minesweeper", "solitaire", "snake", "g2048", "tictactoe", "memory", "breakout", "sudoku", "flap"];
  const bestText = (g) => { const G = GAMES[g], b = best(G.bestKey(opts(g))); if (G.bestKey(opts(g)) === "none") return G.sub || "Play a friend or the computer"; return b == null ? "Not played yet" : "Best: " + G.fmtBest(b); };
  APPS.arcade = { name: "Game Hub", icon: I.arcade, single: true, reuse(w, id) { if (id && w.select && (GAMES[id] || id === "mini")) w.select(id); }, open(id) {
    const w = openWindow({ app: "arcade", title: "Game Hub", icon: I.arcade, w: 980, h: 640, minW: 600, minH: 420 });
    w.body.classList.add("ghub");
    const okId = (x) => GAMES[x] || x === "mini"; let cur = okId(id) ? id : okId(store.get("ghCur", "")) ? store.get("ghCur") : "neondash", mcat = "all", mq = "";
    w.body.innerHTML = `<aside class="gh-side"><div class="gh-brand">🕹️ Game Hub</div><div class="gh-list"></div><button class="gh-item gh-more" data-g="mini">${I.games}<span>Neon Mini Games<small>137 more games</small></span></button><label class="gh-snd"><input type="checkbox" ${store.get("gameSound", true) ? "checked" : ""}> 🔊 Game sounds</label></aside><section class="gh-main"></section>`;
    const list = $(".gh-list", w.body), main = $(".gh-main", w.body);
    const drawList = () => { list.innerHTML = ORDER.map((g) => `<button class="gh-item ${g === cur ? "on" : ""}" data-g="${g}">${I[g]}<span>${esc(GAMES[g].name)}<small>${esc(bestText(g))}</small></span>${GAMES[g].full ? "<em class=\"full\">FULL</em>" : ""}</button>`).join(""); };
    const fmtVal = (f, v) => f.pct ? Math.round(v * 100) + "%" : (f.step && f.step < 1 ? (+v).toFixed(f.step < 0.1 ? 2 : 1) : v) + (f.u || "");
    function field(f, o) {
      const v = o[f.k], hint = f.hint ? `<small>${esc(f.hint)}</small>` : "";
      if (f.t === "range") return `<label class="gh-f"><span>${esc(f.l)}<b>${fmtVal(f, v)}</b>${hint}</span><input type="range" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}"></label>`;
      if (f.t === "select") return `<label class="gh-f"><span>${esc(f.l)}${hint}</span><select class="txt" data-k="${f.k}">${f.o.map(([val, l]) => `<option value="${esc(String(val))}" ${String(val) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
      if (f.t === "toggle") return `<label class="gh-f gh-tg"><span>${esc(f.l)}${hint}</span><span class="switch"><input type="checkbox" data-k="${f.k}" ${v ? "checked" : ""}><span></span></span></label>`;
      if (f.t === "color") return `<label class="gh-f"><span>${esc(f.l)}${hint}</span><input type="color" data-k="${f.k}" value="${esc(v)}"></label>`;
      return `<label class="gh-f"><span>${esc(f.l)}${hint}</span><input class="txt" data-k="${f.k}" maxlength="${f.max || 40}" value="${esc(v)}"></label>`;
    }
    function miniGrid() {
      const box = $(".mg-grid", main); if (!box) return; const q = mq.trim().toLowerCase();
      const list = (MINI || []).filter((g) => (mcat === "all" || (mcat === "new" ? g.isNew : mcat === "online" ? (g.modes || []).includes("online") : g.cat === mcat)) && (!q || (g.name + " " + g.keywords + " " + g.cat).toLowerCase().includes(q)));
      box.innerHTML = list.length ? list.map((g) => `<button class="mg-card" data-mg="${esc(g.id)}" title="${esc(g.desc)}" style="--mc:${esc(g.color || "#7a5cff")}"><img src="${g.icon}" alt="" loading="lazy"><b>${esc(g.name)}</b><small>${esc(g.cat === "3d" ? "3D" : g.cat[0].toUpperCase() + g.cat.slice(1))}${(g.modes || []).includes("online") ? " · 🌐 2P" : (g.modes || []).some((m) => m === "local" || m === "bot") ? " · 2P" : ""}</small>${g.isNew ? "<em>NEW</em>" : ""}</button>`).join("") : `<p class="mg-none">No games match “${esc(mq)}”.</p>`;
      const c = $(".mg-count", main); if (c) c.textContent = list.length + " game" + (list.length === 1 ? "" : "s");
    }
    function drawMini() {
      main.innerHTML = `<div class="gh-hero" style="--gc:#00f3ff">${I.games}<div class="gh-info"><h2>Neon Mini Games</h2><p>137 games made in code: board games, cards, arcade, puzzles, math and 3D. Many have online 2-player rooms. Each one opens in its own window.</p></div><div class="gh-play"><button class="btn primary gh-go" data-a="fullmini">▶ Open the arcade</button><small>All games in one window</small></div></div>
        <div class="mg-bar"><input class="txt mg-q" placeholder="🔍 Search games…" value="${esc(mq)}" spellcheck="false"><span class="mg-count"></span></div>
        <div class="gh-presets mg-cats">${MCATS.map(([k, n]) => `<button data-mc="${k}" class="${k === mcat ? "on" : ""}">${n}</button>`).join("")}</div>
        <div class="mg-grid">${MINI ? "" : '<p class="mg-none">Loading games…</p>'}</div>`;
      const inp = $(".mg-q", main); inp.addEventListener("input", () => { mq = inp.value; miniGrid(); });
      if (!MINI) loadMini().then(() => { if (cur === "mini" && w.el.isConnected) miniGrid(); }); else miniGrid();
    }
    function drawMain() {
      if (cur === "mini") return drawMini();
      const G = GAMES[cur], o = opts(cur), keep = main.scrollTop;
      const secs = {}; G.schema.forEach((f) => { if (f.show && !f.show(o)) return; (secs[f.sec] = secs[f.sec] || []).push(f); });
      const presetOn = (p) => Object.entries(G.presets[p]).every(([k, v]) => String(o[k]) === String(v));
      main.innerHTML = `<div class="gh-hero" style="--gc:${G.color}">${I[cur]}<div class="gh-info"><h2>${esc(G.name)}${G.full ? ' <em class="full">FULL GAME</em>' : ""}</h2><p>${esc(G.desc)}</p><p class="gh-ctrl">🎮 ${esc(G.controls)}</p></div><div class="gh-play"><button class="btn primary gh-go">▶ Play</button><small>${esc(bestText(cur))}</small></div></div>
        <div class="gh-presets"><span>Presets</span>${Object.keys(G.presets).map((p) => `<button data-p="${esc(p)}" class="${presetOn(p) ? "on" : ""}">${esc(p)}</button>`).join("")}</div>
        <div class="gh-form">${Object.entries(secs).map(([s, fs]) => `<fieldset><legend>${esc(s)}</legend>${fs.map((f) => field(f, o)).join("")}</fieldset>`).join("")}</div>
        <div class="gh-foot"><span>${G.full ? `These are ${esc(G.name)}'s own settings, the same ones in its settings menu. If the game is open, it will offer to reload.` : `Changes save right away. Any open ${esc(G.name)} window starts a new game with them.`}</span>${G.full ? "" : '<button class="btn" data-a="scores">Reset best scores</button>'}<button class="btn" data-a="defaults">Reset to defaults</button></div>`;
      main.scrollTop = keep;
    }
    function select(g) { cur = g; store.set("ghCur", g); drawList(); $(".gh-more", w.body).classList.toggle("on", g === "mini"); main.scrollTop = 0; drawMain(); }
    w.select = select;
    list.addEventListener("click", (e) => { const b = e.target.closest("[data-g]"); if (b) select(b.dataset.g); });
    list.addEventListener("dblclick", (e) => { const b = e.target.closest("[data-g]"); if (b) launch(b.dataset.g); });
    $(".gh-more", w.body).addEventListener("click", () => select("mini"));
    $(".gh-snd input", w.body).addEventListener("change", (e) => store.set("gameSound", e.target.checked));
    main.addEventListener("input", (e) => { const t = e.target; if (t.type === "range") { const f = GAMES[cur].schema.find((x) => x.k === t.dataset.k); t.closest(".gh-f").querySelector("b").textContent = fmtVal(f, t.value); } });
    main.addEventListener("change", (e) => {
      const t = e.target, k = t.dataset.k; if (!k) return; const f = GAMES[cur].schema.find((x) => x.k === k);
      let v = t.type === "checkbox" ? t.checked : t.value;
      if (f.t === "range") v = +v;
      if (f.t === "select" && typeof f.def === "number") v = +v;
      if (f.t === "text") v = v.trim() || f.def;
      saveOpts(cur, { [k]: v }); drawMain(); drawList();
    });
    main.addEventListener("click", async (e) => {
      const mg = e.target.closest("[data-mg]"); if (mg) return launch("minigame", mg.dataset.mg);
      const mc = e.target.closest("[data-mc]"); if (mc) { mcat = mc.dataset.mc; $$("[data-mc]", main).forEach((b) => b.classList.toggle("on", b === mc)); miniGrid(); return; }
      if (e.target.closest("[data-a='fullmini']")) return launch("games");
      if (e.target.closest(".gh-go")) return launch(cur);
      const p = e.target.closest("[data-p]"); if (p) { saveOpts(cur, GAMES[cur].presets[p.dataset.p]); drawMain(); drawList(); toast(`${p.dataset.p} settings on`, GAMES[cur].name); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "defaults") { resetOpts(cur); drawMain(); drawList(); toast("Back to the normal settings", GAMES[cur].name); }
      if (a.dataset.a === "scores") { if (!(await N.confirmBox(`Reset all best scores for ${GAMES[cur].name}?`, "Reset"))) return; Object.keys(localStorage).filter((x) => x.startsWith("novaos:best:" + cur)).forEach((x) => localStorage.removeItem(x)); drawMain(); drawList(); }
    });
    on("gamebest", () => { if (w.el.isConnected && cur !== "mini") { drawList(); const s = $(".gh-play small", main); if (s) s.textContent = bestText(cur); } });
    drawList(); $(".gh-more", w.body).classList.toggle("on", cur === "mini"); drawMain(); return w;
  } };

  /* =====================================================================
     YOUR FULL GAMES: Neon Dash Online and Neon Arena, run inside a window
     ===================================================================== */
  function fullGame(id, file, size) {
    APPS[id] = { name: GAMES[id].name, icon: I[id], group: GRP, single: true, open() {
      const w = gameWin(id, Object.assign({ minW: 520, minH: 360 }, size));
      w.body.classList.add("gframe");
      w.body.innerHTML = `<div class="gf-bar" hidden><span>⚙ You changed this game's settings.</span><button class="btn primary" data-a="reload">Reload game</button><button class="btn" data-a="later">Later</button></div><iframe src="${window.NOVA_VFS ? window.NOVA_VFS.url(file) || file : file}" allow="fullscreen; autoplay; gamepad; clipboard-read; clipboard-write" title="${esc(GAMES[id].name)}"></iframe>`;
      const f = $("iframe", w.body), bar = $(".gf-bar", w.body);
      bar.addEventListener("click", (e) => { const a = e.target.closest("[data-a]"); if (!a) return; bar.hidden = true; if (a.dataset.a === "reload") f.contentWindow.location.reload(); });
      w.restart = () => { bar.hidden = false; };
      w.onFocus = () => setTimeout(() => { try { f.contentWindow.focus(); } catch { /* ignore */ } }, 0);
      return w;
    } };
  }
  fullGame("neondash", "/games/neon-dash.html", { w: 1080, h: 680 });
  fullGame("arena", "/games/neon-arena.html", { w: 1180, h: 720 });
  fullGame("battlegrounds", "/games/neon-battlegrounds.html", { w: 1180, h: 720 });

  /* =====================================================================
     MINESWEEPER
     ===================================================================== */
  APPS.minesweeper = { name: "Minesweeper", icon: I.minesweeper, group: GRP, open() {
    const LV = { easy: [9, 9, 10], medium: [16, 16, 40], hard: [16, 30, 99] };
    const w = gameWin("minesweeper", { w: 420, h: 520, minW: 300, minH: 360 });
    w.body.classList.add("mines");
    let O, R, C, M, cells, started, over, flags, t0, iv, revealed, timing;
    function setup() {
      O = opts("minesweeper");
      [R, C, M] = O.level === "custom" ? [O.rows, O.cols, Math.max(1, Math.min(O.mines, O.rows * O.cols - 9))] : LV[O.level];
      cells = Array.from({ length: R * C }, () => ({ m: false, n: 0, open: false, mark: 0 })); started = false; over = false; flags = 0; revealed = 0; timing = false; clearInterval(iv); t0 = 0;
      w.body.dataset.theme = O.theme;
      w.body.innerHTML = `<div class="ms-top"><select class="txt ms-lv">${GAMES.minesweeper.schema[0].o.map(([k, n]) => `<option value="${k}" ${k === O.level ? "selected" : ""}>${n.split(" ·")[0]}</option>`).join("")}</select><span class="ms-count">${O.mine} ${M}</span><button class="ms-face" title="New game">🙂</button><span class="ms-time">⏱ 0</span></div><div class="ms-board" style="grid-template-columns:repeat(${C},var(--ms))"></div><div class="ms-help">Click to dig · Right-click to flag${O.chord ? " · Click a number to clear around it" : ""}</div>`;
      const sz = O.cell; w.body.style.setProperty("--ms", sz + "px");
      if (!w.max) { w.el.style.width = Math.min(innerWidth - 20, Math.max(C * (sz + 2) + 50, 320)) + "px"; w.el.style.height = Math.min(innerHeight - 70, R * (sz + 2) + 170) + "px"; }
      const board = w.body.querySelector(".ms-board");
      cells.forEach((c, i) => { const b = el("button", "ms-c"); b.dataset.i = i; board.appendChild(b); });
      board.addEventListener("click", (e) => { const b = e.target.closest(".ms-c"); if (b) clickCell(+b.dataset.i); });
      board.addEventListener("contextmenu", (e) => { e.preventDefault(); const b = e.target.closest(".ms-c"); if (b) mark(+b.dataset.i); });
      w.body.querySelector(".ms-face").addEventListener("click", setup);
      w.body.querySelector(".ms-lv").addEventListener("change", (e) => saveOpts("minesweeper", { level: e.target.value }));
      if (!O.safe) plant(-1);
    }
    const nb = (i) => { const r = Math.floor(i / C), c = i % C, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < R && cc >= 0 && cc < C) out.push(rr * C + cc); } return out; };
    function plant(safe) {
      const avoid = new Set(safe >= 0 ? [safe, ...nb(safe)] : []); let n = 0;
      while (n < M) { const i = rnd(R * C); if (avoid.has(i) || cells[i].m) continue; cells[i].m = true; n++; }
      cells.forEach((c, i) => { c.n = nb(i).filter((j) => cells[j].m).length; }); started = true;
    }
    function startTimer() { if (timing) return; timing = true; t0 = Date.now(); iv = setInterval(() => { const t = w.body.querySelector(".ms-time"); if (t) t.textContent = "⏱ " + Math.floor((Date.now() - t0) / 1000); }, 250); }
    function paint(i) {
      const c = cells[i], b = w.body.querySelectorAll(".ms-c")[i]; if (!b) return;
      b.className = "ms-c" + (c.open ? " open" : "") + (c.open && c.m ? " boom" : "");
      b.textContent = c.open ? (c.m ? O.mine : c.n || "") : c.mark === 1 ? O.flag : c.mark === 2 ? "?" : "";
      if (c.open && !c.m && c.n) b.dataset.n = c.n; else delete b.dataset.n;
    }
    function open(i) { const stack = [i]; while (stack.length) { const j = stack.pop(), c = cells[j]; if (c.open || c.mark === 1) continue; c.open = true; c.mark = 0; revealed++; paint(j); if (!c.m && c.n === 0) nb(j).forEach((k) => { if (!cells[k].open) stack.push(k); }); } }
    function clickCell(i) {
      if (over) return; const c = cells[i];
      if (!started) plant(i); startTimer();
      if (c.mark === 1) return;
      if (c.open) { if (O.chord && c.n && nb(i).filter((j) => cells[j].mark === 1).length === c.n) for (const j of nb(i)) { if (cells[j].mark !== 1 && !cells[j].open) { if (cells[j].m) return lose(j); open(j); } } }
      else { if (c.m) return lose(i); open(i); }
      if (!over && revealed === R * C - M) win();
    }
    function mark(i) { if (over || cells[i].open) return; const c = cells[i]; const was = c.mark; c.mark = (c.mark + 1) % (O.marks ? 3 : 2); flags += (c.mark === 1 ? 1 : 0) - (was === 1 ? 1 : 0); paint(i); w.body.querySelector(".ms-count").textContent = `${O.mine} ${M - flags}`; }
    function lose(i) { over = true; clearInterval(iv); cells.forEach((c, j) => { if (c.m) { c.open = true; paint(j); } }); w.body.querySelectorAll(".ms-c")[i].classList.add("hit"); w.body.querySelector(".ms-face").textContent = "😵"; snd("error"); }
    function win() { over = true; clearInterval(iv); const t = Math.floor((Date.now() - t0) / 1000); w.body.querySelector(".ms-face").textContent = "😎"; const nb2 = best(GAMES.minesweeper.bestKey(O), t, true); toast(`You cleared the field in ${t} seconds!${nb2 ? " New best! 🏆" : ""}`, "💣 Minesweeper"); snd("start"); }
    w.restart = setup; w.onClose = () => { clearInterval(iv); return true; };
    setup(); return w;
  } };

  /* =====================================================================
     SOLITAIRE
     ===================================================================== */
  const SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  APPS.solitaire = { name: "Solitaire", icon: I.solitaire, group: GRP, open() {
    const w = gameWin("solitaire", { w: 840, h: 620, minW: 520, minH: 420 });
    w.body.classList.add("soli");
    let O, st, sel = null, undo = [], moves = 0, t0 = 0, iv = 0, won = false;
    const red = (c) => c.s === 1 || c.s === 2;
    function deal() {
      O = opts("solitaire"); O.draw = +O.draw; O.passes = +O.passes;
      w.body.style.setProperty("--table", O.table); w.body.style.setProperty("--back", O.back);
      w.body.dataset.pattern = O.pattern; w.body.classList.toggle("four", !!O.four);
      const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ s: Math.floor(i / 13), r: i % 13, up: false })));
      st = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], recycles: 0 };
      for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) st.tab[j].push(deck.pop());
      st.tab.forEach((p) => (p[p.length - 1].up = true)); st.stock = deck; sel = null; undo = []; moves = 0; won = false; t0 = 0; clearInterval(iv);
      draw();
    }
    const snap = () => { if (!O.undo) return; undo.push(JSON.stringify(st)); if (undo.length > 200) undo.shift(); };
    const startClock = () => { if (!t0) { t0 = Date.now(); iv = setInterval(() => { const t = w.body.querySelector(".so-time"); if (t) t.textContent = fmtT((Date.now() - t0) / 1000); }, 500); } };
    const canFound = (card, fi) => { const f = st.found[fi]; return f.length ? f[f.length - 1].s === card.s && f[f.length - 1].r === card.r - 1 : card.r === 0; };
    const canTab = (card, ti) => { const p = st.tab[ti]; if (!p.length) return card.r === 12; const top = p[p.length - 1]; return top.up && red(top) !== red(card) && top.r === card.r + 1; };
    const take = (src) => src.p === "waste" ? [st.waste.pop()] : src.p === "found" ? [st.found[src.i].pop()] : st.tab[src.i].splice(src.k);
    const cardsAt = (src) => src.p === "waste" ? st.waste.slice(-1) : src.p === "found" ? st.found[src.i].slice(-1) : st.tab[src.i].slice(src.k);
    function tryMove(src, dst) {
      const cards = cardsAt(src); if (!cards.length) return false;
      if (dst.p === "found") { if (cards.length !== 1 || !canFound(cards[0], dst.i) || (src.p === "found")) return false; }
      else if (dst.p === "tab") { if (src.p === "tab" && src.i === dst.i) return false; if (!canTab(cards[0], dst.i)) return false; }
      else return false;
      snap(); startClock(); const moved = take(src);
      (dst.p === "found" ? st.found[dst.i] : st.tab[dst.i]).push(...moved);
      if (src.p === "tab") { const p = st.tab[src.i]; if (p.length && !p[p.length - 1].up) p[p.length - 1].up = true; }
      moves++; return true;
    }
    const autoFound = (src) => { if (cardsAt(src).length !== 1) return false; for (let f = 0; f < 4; f++) if (tryMove(src, { p: "found", i: f })) return true; return false; };
    function stockClick() {
      if (st.stock.length) { snap(); startClock(); for (let k = 0; k < O.draw && st.stock.length; k++) { const c = st.stock.pop(); c.up = true; st.waste.push(c); } }
      else if (st.waste.length) { if (O.passes && st.recycles >= O.passes - 1) { toast("No more trips through the deck", "Solitaire"); return; } snap(); st.stock = st.waste.reverse().map((c) => ({ ...c, up: false })); st.waste = []; st.recycles++; }
      sel = null; moves++; draw();
    }
    function checkWin() { if (!won && st.found.every((f) => f.length === 13)) { won = true; clearInterval(iv); const t = Math.round((Date.now() - t0) / 1000); const nb2 = best("solitaire:" + O.draw, t, true); toast(`You won in ${fmtT(t)} with ${moves} moves!${nb2 ? " New best! 🏆" : ""}`, "🃏 Solitaire"); snd("start"); const box = w.body.querySelector(".so-board"); for (let i = 0; i < 40; i++) { const c = el("div", "so-confetti"); c.style.left = rnd(100) + "%"; c.style.background = `hsl(${rnd(360)},90%,60%)`; c.style.animationDelay = Math.random() * 1.5 + "s"; box.appendChild(c); } } }
    const cardHtml = (c, extra = "") => c.up ? `<div class="so-card s${c.s} ${red(c) ? "red" : ""} ${extra}"><span class="tl">${RANKS[c.r]}<br>${SUITS[c.s]}</span><span class="mid">${SUITS[c.s]}</span><span class="br">${RANKS[c.r]}<br>${SUITS[c.s]}</span></div>` : `<div class="so-card back ${extra}"></div>`;
    function draw() {
      const W = w.body.clientWidth || 800, cw = Math.max(44, Math.min(110, (W - 60) / 7.4 * O.size)), gap = Math.max(4, (W - cw * 7) / 8);
      w.body.style.setProperty("--cw", cw + "px"); w.body.style.setProperty("--gap", gap + "px");
      const isSel = (p, i, k) => sel && sel.p === p && sel.i === i && (p !== "tab" || k >= sel.k);
      let h = `<div class="so-bar"><button class="tool txt" data-a="new">🆕 New game</button>${O.undo ? '<button class="tool txt" data-a="undo">↶ Undo</button>' : ""}<button class="tool txt" data-a="auto">⚡ Auto-finish</button><span>Moves: ${moves}</span>${O.timer ? `<span class="so-time">${t0 ? fmtT((Date.now() - t0) / 1000) : "0:00"}</span>` : ""}<span class="so-info">Draw ${O.draw}${O.passes ? ` · trip ${st.recycles + 1}/${O.passes}` : ""}</span></div><div class="so-board"><div class="so-row">`;
      h += `<div class="so-pile so-stock" data-p="stock">${st.stock.length ? `<div class="so-card back"></div>` : `<div class="so-empty">${O.passes && st.recycles >= O.passes - 1 ? "✕" : "↻"}</div>`}</div>`;
      const fan = st.waste.slice(-(O.draw === 3 ? 3 : 1));
      h += `<div class="so-pile so-waste" data-p="waste" data-i="0">${fan.length ? fan.map((c, k) => `<div class="so-fan" style="left:${k * 0.22 * cw}px">${cardHtml(c, k === fan.length - 1 && isSel("waste", 0) ? "sel" : "")}</div>`).join("") : `<div class="so-empty"></div>`}</div><div class="so-pile so-spacer"></div>`;
      st.found.forEach((f, i) => { h += `<div class="so-pile" data-p="found" data-i="${i}">${f.length ? cardHtml(f[f.length - 1], isSel("found", i) ? "sel" : "") : `<div class="so-empty">${SUITS[i]}</div>`}</div>`; });
      h += `</div><div class="so-row so-tabs">`;
      st.tab.forEach((p, i) => { let top = 0; h += `<div class="so-pile so-col" data-p="tab" data-i="${i}">${p.length ? p.map((c, k) => { const y = top; top += c.up ? 0.3 : 0.14; return `<div class="so-slot" data-k="${k}" style="top:${y * cw}px">${cardHtml(c, isSel("tab", i, k) ? "sel" : "")}</div>`; }).join("") : `<div class="so-empty">K</div>`}</div>`; });
      h += `</div></div>`;
      w.body.innerHTML = h; checkWin();
    }
    w.body.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]");
      if (a) { if (a.dataset.a === "new") deal(); if (a.dataset.a === "undo" && undo.length) { st = JSON.parse(undo.pop()); sel = null; moves++; draw(); } if (a.dataset.a === "auto") { let did = true; while (did) { did = false; if (st.waste.length && autoFound({ p: "waste", i: 0 })) did = true; for (let i = 0; i < 7; i++) { const p = st.tab[i]; if (p.length && autoFound({ p: "tab", i, k: p.length - 1 })) did = true; } } sel = null; draw(); } return; }
      const pile = e.target.closest(".so-pile"); if (!pile || won) return;
      const p = pile.dataset.p, i = +pile.dataset.i;
      if (p === "stock") return stockClick();
      const slot = e.target.closest(".so-slot"); const k = slot ? +slot.dataset.k : null;
      if (sel) { if (tryMove(sel, { p, i })) { sel = null; draw(); return; } if (sel.p === p && sel.i === i && (p !== "tab" || sel.k === k)) { sel = null; draw(); return; } }
      if (p === "waste" && st.waste.length) sel = { p, i: 0 };
      else if (p === "found" && st.found[i].length && O.fromFound) sel = { p, i };
      else if (p === "tab" && k != null && st.tab[i][k] && st.tab[i][k].up) sel = { p, i, k };
      else sel = null;
      draw();
    });
    w.body.addEventListener("dblclick", (e) => { const pile = e.target.closest(".so-pile"); if (!pile) return; const p = pile.dataset.p, i = +pile.dataset.i; let src = null; if (p === "waste" && st.waste.length) src = { p, i: 0 }; if (p === "tab" && st.tab[i].length) src = { p, i, k: st.tab[i].length - 1 }; if (src && autoFound(src)) { sel = null; draw(); } });
    w.onResize = () => draw(); w.restart = deal;
    w.onClose = () => { clearInterval(iv); return true; };
    deal(); return w;
  } };

  /* =====================================================================
     SNAKE
     ===================================================================== */
  const BOARDS = { forest: ["#0f2b1a", "#12331f"], night: ["#0b1020", "#0f1630"], desert: ["#e8c98a", "#e2bf7b"], neon: ["#07021a", "#0d0626"], classic: ["#9bbc0f", "#9bbc0f"] };
  APPS.snake = { name: "Snake", icon: I.snake, group: GRP, open() {
    const w = gameWin("snake", { w: 460, h: 540, resizable: false });
    w.body.classList.add("snakeg");
    let O, n, cs, snake, dir, nextDir, foods, rocks, score, iv = 0, alive = false, speed, grow, cv, g;
    function reset() {
      O = opts("snake"); n = O.size; cs = 400 / n; clearInterval(iv); alive = false;
      w.body.innerHTML = `<div class="sg-top"><span class="sg-score">Score: 0</span><span>Best: ${best("snake:" + O.walls) || 0}</span></div><canvas width="400" height="400"></canvas><div class="sg-msg">Press an arrow key or WASD to start</div>`;
      cv = w.body.querySelector("canvas"); g = cv.getContext("2d");
      const mid = Math.floor(n / 2); snake = [{ x: 3, y: mid }, { x: 2, y: mid }, { x: 1, y: mid }]; dir = { x: 1, y: 0 }; nextDir = dir; score = 0; grow = 0;
      speed = Math.round(205 - O.speed * 15);
      foods = []; rocks = []; for (let k = 0; k < O.rocks; k++) { let r, t = 0; do { r = { x: rnd(n), y: rnd(n) }; t++; } while (t < 50 && (r.y === mid || taken(r))); rocks.push(r); }
      for (let k = 0; k < O.foods; k++) place();
      paint();
    }
    const taken = (p) => snake.some((s) => s.x === p.x && s.y === p.y) || (rocks || []).some((s) => s.x === p.x && s.y === p.y) || (foods || []).some((s) => s.x === p.x && s.y === p.y);
    function place() { let f, t = 0; do { f = { x: rnd(n), y: rnd(n) }; t++; } while (taken(f) && t < 500); foods.push(f); }
    function paint() {
      const [a, b] = BOARDS[O.board]; g.fillStyle = a; g.fillRect(0, 0, 400, 400);
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if ((x + y) % 2) { g.fillStyle = b; g.fillRect(x * cs, y * cs, cs, cs); }
      g.fillStyle = O.board === "desert" ? "#8b6b3d" : "#6b7280"; rocks.forEach((r) => { g.beginPath(); g.roundRect(r.x * cs + 1, r.y * cs + 1, cs - 2, cs - 2, cs / 4); g.fill(); });
      g.font = `${cs * 0.85}px serif`; g.textAlign = "center"; g.textBaseline = "middle"; foods.forEach((f) => g.fillText(O.food, f.x * cs + cs / 2, f.y * cs + cs / 2 + 1));
      snake.forEach((p, i) => { g.fillStyle = O.color; g.globalAlpha = i ? Math.max(0.45, 1 - i * 0.02) : 1; g.beginPath(); g.roundRect(p.x * cs + 1, p.y * cs + 1, cs - 2, cs - 2, cs / 4); g.fill(); });
      g.globalAlpha = 1; const h = snake[0]; g.fillStyle = "#111"; g.beginPath(); g.arc(h.x * cs + cs / 2 + dir.x * cs / 5 - dir.y * cs / 5, h.y * cs + cs / 2 + dir.y * cs / 5 - dir.x * cs / 5, cs / 9, 0, 7); g.arc(h.x * cs + cs / 2 + dir.x * cs / 5 + dir.y * cs / 5, h.y * cs + cs / 2 + dir.y * cs / 5 + dir.x * cs / 5, cs / 9, 0, 7); g.fill();
      w.body.querySelector(".sg-score").textContent = "Score: " + score;
    }
    function step() {
      dir = nextDir; let h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (O.walls === "wrap") h = { x: (h.x + n) % n, y: (h.y + n) % n };
      if (h.x < 0 || h.y < 0 || h.x >= n || h.y >= n || snake.slice(0, -1).some((p) => p.x === h.x && p.y === h.y) || rocks.some((p) => p.x === h.x && p.y === h.y)) return die();
      snake.unshift(h);
      const fi = foods.findIndex((f) => f.x === h.x && f.y === h.y);
      if (fi >= 0) { score += 10; grow += O.grow - 1; snd("tick"); foods.splice(fi, 1); place(); if (O.speedUp && speed > 45) { speed -= 3; clearInterval(iv); iv = setInterval(step, speed); } }
      else if (grow > 0) grow--; else snake.pop();
      paint();
    }
    function die() { alive = false; clearInterval(iv); const nb2 = best("snake:" + O.walls, score); w.body.querySelector(".sg-msg").textContent = `Game over! Score ${score}${nb2 ? " · New best! 🏆" : ""} — press Space to play again`; snd("error"); w.dead = true; }
    function go() { if (w.dead) { w.dead = false; reset(); } alive = true; w.body.querySelector(".sg-msg").textContent = "Eat the food, don't crash!"; clearInterval(iv); iv = setInterval(step, speed); }
    w.onKey = (e) => {
      const m = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (m) { e.preventDefault(); if (w.dead) { reset(); w.dead = false; } if (m[0] !== -dir.x || m[1] !== -dir.y) nextDir = { x: m[0], y: m[1] }; if (!alive) go(); }
      if (e.key === " ") { e.preventDefault(); if (!alive) go(); }
      if (e.key.toLowerCase() === "p" && alive) { clearInterval(iv); alive = false; w.body.querySelector(".sg-msg").textContent = "Paused — press an arrow key to keep going"; }
    };
    w.restart = reset; w.onClose = () => { clearInterval(iv); return true; };
    reset(); return w;
  } };

  /* =====================================================================
     2048
     ===================================================================== */
  APPS.g2048 = { name: "2048", icon: I.g2048, group: GRP, open() {
    const w = gameWin("g2048", { w: 420, h: 560, resizable: false });
    w.body.classList.add("g2048");
    let O, n, b, score, done, prev = null, reached = false;
    function reset() { O = opts("g2048"); n = O.size; b = Array(n * n).fill(0); score = 0; done = false; prev = null; reached = false; w.body.dataset.theme = O.theme; for (let k = 0; k < O.start; k++) add(); draw(); }
    function add() { const e = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (e.length) b[e[rnd(e.length)]] = Math.random() * 100 < O.four ? 4 : 2; }
    function slide(row) { const a = row.filter(Boolean); for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); } while (a.length < n) a.push(0); return a; }
    function move(d) {
      if (done) return; const old = b.join(), save = { b: b.slice(), score };
      for (let k = 0; k < n; k++) { const idx = [...Array(n).keys()].map((j) => d === "L" ? k * n + j : d === "R" ? k * n + n - 1 - j : d === "U" ? j * n + k : (n - 1 - j) * n + k); const out = slide(idx.map((i) => b[i])); idx.forEach((i, j) => (b[i] = out[j])); }
      if (b.join() !== old) { prev = save; add(); if (!reached && b.some((v) => v >= O.target)) { reached = true; toast(`You made ${O.target}! 🎉 Keep going for a bigger tile.`, "2048"); snd("start"); } if (!canMove()) { done = true; snd("error"); } best("g2048:" + n, score); draw(); }
    }
    function canMove() { if (b.includes(0)) return true; for (let i = 0; i < n * n; i++) { if (i % n < n - 1 && b[i] === b[i + 1]) return true; if (i < n * (n - 1) && b[i] === b[i + n]) return true; } return false; }
    function draw() {
      const gap = n > 4 ? 8 : 10, ts = Math.floor((340 - gap * (n + 1)) / n);
      w.body.innerHTML = `<div class="g2-top"><div class="g2-box"><small>SCORE</small><b>${score}</b></div><div class="g2-box"><small>BEST</small><b>${best("g2048:" + n) || 0}</b></div><button class="btn" data-a="new">New game</button>${O.undo ? `<button class="btn" data-a="undo" ${prev ? "" : "disabled"}>↶ Undo</button>` : ""}</div><div class="g2-grid" style="grid-template-columns:repeat(${n},${ts}px);gap:${gap}px;padding:${gap}px">${b.map((v) => `<div class="g2-t v${Math.min(v, 8192)}" style="width:${ts}px;height:${ts}px;font-size:${Math.round(ts * (v >= 1000 ? 0.28 : v >= 100 ? 0.34 : 0.42))}px">${v || ""}</div>`).join("")}${done ? `<div class="g2-over"><b>Game over!</b><button class="btn primary" data-a="new">Try again</button></div>` : ""}</div><p class="g2-help">Goal: make a <b>${O.target}</b> tile. Use the arrow keys or swipe.</p>`;
      $$("[data-a='new']", w.body).forEach((x) => x.addEventListener("click", reset));
      w.body.querySelector("[data-a='undo']")?.addEventListener("click", () => { if (!prev) return; b = prev.b; score = prev.score; prev = null; done = false; draw(); });
    }
    w.onKey = (e) => { const d = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D", a: "L", d: "R", w: "U", s: "D" }[e.key]; if (d) { e.preventDefault(); move(d); } };
    let sx = 0, sy = 0; w.body.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
    w.body.addEventListener("pointerup", (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U"); });
    w.restart = reset; reset(); return w;
  } };

  /* =====================================================================
     TIC-TAC-TOE
     ===================================================================== */
  APPS.tictactoe = { name: "Tic-Tac-Toe", icon: I.tictactoe, group: GRP, open() {
    const w = gameWin("tictactoe", { w: 420, h: 560, resizable: false });
    w.body.classList.add("ttt");
    let O, n, need, LINES, b, turn, over, tally = store.get("tttTally", { x: 0, o: 0, d: 0 }), games = 0;
    function lines() { const L = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const cells = []; for (let k = 0; k < need; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || rr >= n || cc < 0 || cc >= n) break; cells.push(rr * n + cc); } if (cells.length === need) L.push(cells); } return L; }
    const winner = (bb) => { for (const l of LINES) if (bb[l[0]] && l.every((i) => bb[i] === bb[l[0]])) return { p: bb[l[0]], line: l }; return bb.every(Boolean) ? { p: "draw" } : null; };
    function minimax(bb, me) { const wv = winner(bb); if (wv) return { s: wv.p === "O" ? 10 : wv.p === "X" ? -10 : 0 }; let bm = null; for (let i = 0; i < bb.length; i++) if (!bb[i]) { bb[i] = me; const r = minimax(bb, me === "O" ? "X" : "O").s; bb[i] = null; if (!bm || (me === "O" ? r > bm.s : r < bm.s)) bm = { s: r, i }; } return bm; }
    function smart() { // win, block, then best-scored square
      const empty = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      for (const who of ["O", "X"]) for (const i of empty) { b[i] = who; const wv = winner(b); b[i] = null; if (wv && wv.p === who) return i; }
      if (n === 3) return minimax(b.slice(), "O").i;
      let bi = empty[0], bs = -1; for (const i of empty) { let s = 0; for (const l of LINES) if (l.includes(i)) { const vals = l.map((j) => b[j]); if (!vals.includes("X")) s += 1 + vals.filter((v) => v === "O").length * 2; if (!vals.includes("O")) s += vals.filter((v) => v === "X").length * 1.5; } s += Math.random() * 0.5; if (s > bs) { bs = s; bi = i; } } return bi;
    }
    function reset() {
      O = opts("tictactoe"); n = +O.size; need = n === 3 ? 3 : 4; LINES = lines(); b = Array(n * n).fill(null); over = false;
      const first = O.first === "alt" ? (games % 2 ? "O" : "X") : O.first === "cpu" ? "O" : "X"; turn = first; games++;
      w.body.style.setProperty("--xc", O.xc); w.body.style.setProperty("--oc", O.oc); draw(); cpu();
    }
    function cpu() { if (over || O.mode === "2p" || turn !== "O") return; setTimeout(() => { if (over) return; const empty = b.map((v, j) => (v ? -1 : j)).filter((j) => j >= 0); const j = O.mode === "hard" || (O.mode === "medium" && Math.random() < 0.7) ? smart() : empty[rnd(empty.length)]; b[j] = "O"; turn = "X"; draw(); check(); }, 350); }
    function play(i) { if (over || b[i] || (O.mode !== "2p" && turn === "O")) return; b[i] = turn; turn = turn === "X" ? "O" : "X"; snd("tick"); draw(); check(); cpu(); }
    function check() { const wv = winner(b); if (!wv) return; over = true; if (wv.p === "draw") tally.d++; else tally[wv.p.toLowerCase()]++; store.set("tttTally", tally); draw(wv); snd(wv.p === "X" || O.mode === "2p" ? "start" : "error"); }
    function draw(wv) {
      const sym = (p) => esc(p === "X" ? O.xs : O.os), cs = n === 3 ? 96 : n === 4 ? 76 : 62;
      const msg = wv ? (wv.p === "draw" ? "It's a draw! 🤝" : O.mode === "2p" ? `${sym(wv.p)} wins! 🎉` : wv.p === "X" ? "You win! 🎉" : "Computer wins! 🤖") : O.mode === "2p" ? `${sym(turn)}'s turn` : turn === "X" ? `Your turn (${sym("X")})` : "Computer is thinking…";
      w.body.innerHTML = `<div class="ttt-top"><select class="txt">${GAMES.tictactoe.schema[0].o.map(([k, nm]) => `<option value="${k}" ${k === O.mode ? "selected" : ""}>${nm}</option>`).join("")}</select><button class="btn" data-a="new">New game</button></div>
        <div class="ttt-msg">${msg}</div><div class="ttt-grid" style="grid-template-columns:repeat(${n},${cs}px)">${b.map((v, i) => `<button class="ttt-c ${v || ""} ${wv && wv.line && wv.line.includes(i) ? "win" : ""}" style="width:${cs}px;height:${cs}px;font-size:${cs * 0.48}px" data-i="${i}">${v ? sym(v) : ""}</button>`).join("")}</div>
        <div class="ttt-tally"><span>${sym("X")} ${O.mode === "2p" ? "" : "You"}: ${tally.x}</span><span>Draws: ${tally.d}</span><span>${sym("O")} ${O.mode === "2p" ? "" : "CPU"}: ${tally.o}</span></div>`;
      w.body.querySelector("select").addEventListener("change", (e) => saveOpts("tictactoe", { mode: e.target.value }));
      w.body.querySelector("[data-a='new']").addEventListener("click", reset);
      $$(".ttt-c", w.body).forEach((c) => c.addEventListener("click", () => play(+c.dataset.i)));
    }
    w.onKey = (e) => { const k = +e.key; if (n === 3 && k >= 1 && k <= 9) play(k - 1); };
    w.restart = reset; reset(); return w;
  } };

  /* =====================================================================
     MEMORY MATCH
     ===================================================================== */
  const MSETS = { Animals: "🐶🐱🦊🐼🐸🐵🦁🐙🦄🐢🐧🐨🐯🐰🐷🐮🦉🐝", Food: "🍕🍔🍩🍪🍉🍓🌮🍣🍿🧁🍎🍌🍇🥑🌭🍦🥨🍰", Space: "🚀🌍🌙⭐☄️🪐👽🛸🌟🔭🌞🌌🛰️🌠💫🌑🌕👾", Sports: "⚽🏀🏈⚾🎾🏐🏉🎱🏓🏸🥊⛳🏒🥏🛹🎳🏹🥌", Faces: "😀😂😍😎🤓🥳😱🤠😴🤯😇🤡👻🤖👽😈🥶🤑" };
  APPS.memory = { name: "Memory Match", icon: I.memory, group: GRP, open() {
    const w = gameWin("memory", { w: 480, h: 580, minW: 360, minH: 400 });
    w.body.classList.add("memg");
    let O, cards, open2, moves, matched, lock, t0, iv, cols, ended;
    function reset() {
      O = opts("memory"); clearInterval(iv);
      let em = O.theme === "Numbers" ? Array.from({ length: 18 }, (_, i) => String(i + 1)) : O.theme === "Custom" ? [...new Set(segs(O.custom))] : segs(MSETS[O.theme]);
      if (em.length < O.pairs) em = [...em, ...segs(MSETS.Animals).filter((x) => !em.includes(x))];
      em = shuffle(em).slice(0, O.pairs);
      cards = shuffle([...em, ...em].map((e, i) => ({ e, id: i, up: false, done: false }))); open2 = []; moves = 0; matched = 0; lock = false; t0 = 0; ended = false;
      { const t = cards.length; let bs = 1e9; for (let c = 3; c <= 8; c++) { const sc = (t % c ? c - t % c : 0) * 3 + Math.abs(c - Math.sqrt(t * 1.3)); if (sc < bs) { bs = sc; cols = c; } } }
      w.body.style.setProperty("--c1", O.c1); w.body.style.setProperty("--c2", O.c2); w.body.style.setProperty("--card", O.card + "px");
      if (!w.max) { const rows = Math.ceil(cards.length / cols); w.el.style.width = Math.min(innerWidth - 20, Math.max(380, cols * (O.card + 8) + 50)) + "px"; w.el.style.height = Math.min(innerHeight - 70, rows * (O.card + 8) + 170) + "px"; }
      if (O.peek) { cards.forEach((c) => (c.up = true)); lock = true; draw(); setTimeout(() => { if (!w.el.isConnected) return; cards.forEach((c) => (c.up = false)); lock = false; draw(); }, O.peek * 1000); }
      else draw();
    }
    const timeLeft = () => O.limit ? Math.max(0, O.limit - Math.floor((Date.now() - t0) / 1000)) : null;
    function draw() {
      const tl = t0 ? (O.limit ? timeLeft() : Math.floor((Date.now() - t0) / 1000)) : O.limit || 0;
      w.body.innerHTML = `<div class="mm-top"><select class="txt">${GAMES.memory.schema[1].o.map(([k]) => `<option ${k === O.theme ? "selected" : ""}>${k}</option>`).join("")}</select><span>Moves: ${moves}</span><span class="mm-t">${O.limit ? "⏳" : "⏱"} ${tl}s</span><button class="btn" data-a="new">New game</button></div><div class="mm-grid" style="grid-template-columns:repeat(${cols},var(--card))">${cards.map((c, i) => `<button class="mm-c ${c.up || c.done ? "up" : ""} ${c.done ? "done" : ""}" data-i="${i}"><span>${esc(c.e)}</span></button>`).join("")}</div><p class="mm-best">Best for ${O.pairs} pairs: ${best("memory:" + O.pairs) != null ? best("memory:" + O.pairs) + " moves" : "—"}</p>`;
      w.body.querySelector("select").addEventListener("change", (e) => saveOpts("memory", { theme: e.target.value }));
      w.body.querySelector("[data-a='new']").addEventListener("click", reset);
      $$(".mm-c", w.body).forEach((b) => b.addEventListener("click", () => flip(+b.dataset.i)));
    }
    function tick() { const t = w.body.querySelector(".mm-t"); if (!t) return; if (O.limit) { const l = timeLeft(); t.textContent = "⏳ " + l + "s"; if (l <= 0 && !ended) { ended = true; lock = true; clearInterval(iv); cards.forEach((c) => (c.up = true)); draw(); toast("Time's up! Try again.", "🧠 Memory Match"); snd("error"); } } else t.textContent = "⏱ " + Math.floor((Date.now() - t0) / 1000) + "s"; }
    function flip(i) {
      const c = cards[i]; if (lock || c.up || c.done || ended) return;
      if (!t0) { t0 = Date.now(); iv = setInterval(tick, 300); }
      c.up = true; open2.push(c); draw();
      if (open2.length === 2) {
        moves++; lock = true; const [a, b2] = open2;
        setTimeout(() => {
          if (!w.el.isConnected) return;
          if (a.e === b2.e) { a.done = b2.done = true; matched++; snd("tick"); } else { a.up = b2.up = false; }
          open2 = []; lock = false; draw();
          if (matched === O.pairs) { ended = true; clearInterval(iv); const nb2 = best("memory:" + O.pairs, moves, true); toast(`All pairs found in ${moves} moves!${nb2 ? " New best! 🏆" : ""}`, "🧠 Memory Match"); snd("start"); }
        }, a.e === b2.e ? 300 : O.delay);
      }
    }
    w.restart = reset; w.onClose = () => { clearInterval(iv); return true; };
    reset(); return w;
  } };

  /* =====================================================================
     BREAKOUT
     ===================================================================== */
  const BRICKS = { rainbow: ["#f87171", "#fb923c", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa"], neon: ["#ff2bd6", "#00f3ff", "#ffe14d", "#7a5cff", "#4ade80", "#fb7185"], ice: ["#e0f2fe", "#bae6fd", "#7dd3fc", "#38bdf8", "#0ea5e9", "#0284c7"], fire: ["#fef08a", "#fde047", "#facc15", "#f97316", "#ea580c", "#dc2626"], mono: ["#f3f4f6", "#d1d5db", "#9ca3af", "#6b7280", "#d1d5db", "#9ca3af"] };
  APPS.breakout = { name: "Breakout", icon: I.breakout, group: GRP, open() {
    const w = gameWin("breakout", { w: 520, h: 540, resizable: false });
    w.body.classList.add("brk");
    w.body.innerHTML = `<canvas width="480" height="440"></canvas><div class="brk-msg">Move the mouse or use ← → · Click or press Space to launch</div>`;
    const cv = w.body.querySelector("canvas"), g = cv.getContext("2d"), W = 480, H = 440;
    let O, px, pw, ball, bricks, lives, score, level, stuck, raf = 0, keys = {}, gifts, wideT, slowT, trail;
    function build() { bricks = []; const rows = Math.min(10, O.rows + level - 1), cols = O.cols, bw = (W - 16) / cols; const pal = BRICKS[O.theme]; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ x: 8 + c * bw + 2, y: 40 + r * 18, w: bw - 4, h: 14, c: pal[r % pal.length], hp: O.tough && r < level - 2 ? 2 : 1 }); }
    function reset(full) { if (full) { O = opts("breakout"); lives = O.lives; score = 0; level = 1; build(); gifts = []; wideT = 0; slowT = 0; } px = W / 2; stuck = true; ball = { x: px, y: H - 40, vx: 0, vy: 0, r: 6 }; trail = []; }
    const speedNow = () => (O.ball + (O.faster ? (level - 1) * 0.5 : 0)) * (slowT > 0 ? 0.65 : 1);
    function launchBall() { if (!stuck) return; stuck = false; const sp = speedNow(), a = (-Math.PI / 2) + (Math.random() - 0.5) * 0.8; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; }
    function frame() {
      raf = requestAnimationFrame(frame); if (!w.el.isConnected) return cancelAnimationFrame(raf);
      pw = O.paddle * (wideT > 0 ? 1.6 : 1); if (wideT > 0) wideT--; if (slowT > 0) slowT--;
      if (keys.ArrowLeft) px -= 7; if (keys.ArrowRight) px += 7; px = clamp(px, pw / 2, W - pw / 2);
      if (stuck) { ball.x = px; ball.y = H - 32; }
      else {
        const sp = Math.hypot(ball.vx, ball.vy), want = speedNow(); if (Math.abs(sp - want) > 0.05) { ball.vx *= want / sp; ball.vy *= want / sp; }
        ball.x += ball.vx; ball.y += ball.vy; if (O.trail) { trail.push({ x: ball.x, y: ball.y }); if (trail.length > 12) trail.shift(); }
        if (ball.x < ball.r || ball.x > W - ball.r) { ball.vx *= -1; ball.x = clamp(ball.x, ball.r, W - ball.r); }
        if (ball.y < ball.r) ball.vy = Math.abs(ball.vy);
        if (ball.y > H - 30 && ball.y < H - 16 && Math.abs(ball.x - px) < pw / 2 + 4 && ball.vy > 0) { const off = (ball.x - px) / (pw / 2), s2 = Math.hypot(ball.vx, ball.vy); ball.vx = off * s2 * 0.85; ball.vy = -Math.sqrt(Math.max(1, s2 * s2 - ball.vx * ball.vx)); snd("tick"); }
        for (const b of bricks) { if (b.hp > 0 && ball.x > b.x - ball.r && ball.x < b.x + b.w + ball.r && ball.y > b.y - ball.r && ball.y < b.y + b.h + ball.r) { b.hp--; score += 10; if (ball.x < b.x || ball.x > b.x + b.w) ball.vx *= -1; else ball.vy *= -1; if (b.hp <= 0 && O.power && Math.random() < 0.12) gifts.push({ x: b.x + b.w / 2, y: b.y, k: ["wide", "slow", "life"][rnd(3)] }); break; } }
        if (ball.y > H + 10) { lives--; if (lives <= 0) { cancelAnimationFrame(raf); raf = 0; const nb2 = best("breakout", score); w.body.querySelector(".brk-msg").textContent = `Game over! Score ${score}${nb2 ? " · New best! 🏆" : ""} · Click to play again`; snd("error"); paint(); return; } reset(false); }
        if (bricks.every((b) => b.hp <= 0)) { level++; build(); reset(false); toast(`Level ${level}!`, "🧱 Breakout"); }
      }
      for (const gf of gifts) { gf.y += 2.2; if (gf.y > H - 30 && gf.y < H - 10 && Math.abs(gf.x - px) < pw / 2 + 8) { gf.y = H + 50; snd("start"); if (gf.k === "wide") wideT = 600; if (gf.k === "slow") slowT = 600; if (gf.k === "life") lives++; } }
      gifts = gifts.filter((gf) => gf.y < H + 20);
      paint();
    }
    function paint() {
      g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H);
      for (const b of bricks) if (b.hp > 0) { g.fillStyle = b.c; g.globalAlpha = b.hp > 1 ? 1 : 0.88; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 3); g.fill(); g.globalAlpha = 1; if (b.hp > 1) { g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3); } }
      g.font = "18px serif"; g.textAlign = "center"; g.textBaseline = "middle"; for (const gf of gifts) g.fillText({ wide: "↔️", slow: "🐢", life: "❤️" }[gf.k], gf.x, gf.y);
      g.fillStyle = O.pc; g.beginPath(); g.roundRect(px - pw / 2, H - 24, pw, 10, 5); g.fill();
      trail.forEach((t, i) => { g.globalAlpha = i / trail.length * 0.4; g.fillStyle = O.bc; g.beginPath(); g.arc(t.x, t.y, ball.r * (i / trail.length), 0, 7); g.fill(); }); g.globalAlpha = 1;
      g.fillStyle = O.bc; g.beginPath(); g.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.font = "14px sans-serif"; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillText(`Score ${score}`, 10, 22); g.textAlign = "center"; g.fillText(`Level ${level}${wideT ? " · ↔️" : ""}${slowT ? " · 🐢" : ""}`, W / 2, 22); g.textAlign = "right"; g.fillText(lives > 5 ? `❤️ × ${lives}` : "❤️".repeat(Math.max(0, lives)), W - 10, 22);
    }
    cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * W / r.width; });
    cv.addEventListener("click", () => { if (!raf) { reset(true); w.body.querySelector(".brk-msg").textContent = "Break all the bricks!"; raf = requestAnimationFrame(frame); } launchBall(); });
    w.onKey = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); keys[e.key] = true; } if (e.key === " ") { e.preventDefault(); if (!raf) { reset(true); raf = requestAnimationFrame(frame); } launchBall(); } };
    const ku = (e) => { keys[e.key] = false; }; addEventListener("keyup", ku);
    w.restart = () => { cancelAnimationFrame(raf); reset(true); raf = requestAnimationFrame(frame); };
    w.onClose = () => { cancelAnimationFrame(raf); removeEventListener("keyup", ku); return true; };
    reset(true); raf = requestAnimationFrame(frame); return w;
  } };

  /* =====================================================================
     SUDOKU
     ===================================================================== */
  APPS.sudoku = { name: "Sudoku", icon: I.sudoku, group: GRP, open() {
    const w = gameWin("sudoku", { w: 480, h: 620, minW: 400, minH: 480 });
    w.body.classList.add("sdk");
    let O, sol, cur, given, selI = -1, t0, iv, mistakes, done;
    const ok = (g2, i, v) => { const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3; for (let k = 0; k < 9; k++) { if (g2[r * 9 + k] === v || g2[k * 9 + c] === v) return false; const rr = br + Math.floor(k / 3), cc = bc + k % 3; if (g2[rr * 9 + cc] === v) return false; } return true; };
    function fill(g2) { const i = g2.indexOf(0); if (i < 0) return true; for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) { if (ok(g2, i, v)) { g2[i] = v; if (fill(g2)) return true; g2[i] = 0; } } return false; }
    function newGame() {
      O = opts("sudoku"); O.lives = +O.lives;
      w.body.style.setProperty("--sc", O.cell + "px"); w.body.style.setProperty("--sa", O.accent);
      if (!w.max) { w.el.style.width = Math.max(400, O.cell * 9 + 60) + "px"; w.el.style.height = Math.min(innerHeight - 70, O.cell * 9 + 210) + "px"; }
      sol = Array(81).fill(0); fill(sol); const puz = sol.slice();
      const holes = { easy: 38, medium: 47, hard: 54, expert: 60 }[O.diff]; shuffle([...Array(81).keys()]).slice(0, holes).forEach((i) => (puz[i] = 0));
      cur = puz.slice(); given = puz.map(Boolean); selI = -1; mistakes = 0; done = false; clearInterval(iv); t0 = Date.now();
      iv = setInterval(() => { const t = w.body.querySelector(".sdk-t"); if (t) t.textContent = "⏱ " + fmtT((Date.now() - t0) / 1000); }, 500); draw();
    }
    function draw() {
      const selV = selI >= 0 ? cur[selI] : 0;
      w.body.innerHTML = `<div class="sdk-top"><select class="txt">${GAMES.sudoku.schema[0].o.map(([k, nm]) => `<option value="${k}" ${k === O.diff ? "selected" : ""}>${nm}</option>`).join("")}</select>${O.timer ? `<span class="sdk-t">⏱ ${fmtT((Date.now() - t0) / 1000)}</span>` : ""}<span>Mistakes: ${mistakes}${O.lives ? "/" + O.lives : ""}</span><button class="btn" data-a="new">New</button></div>
        <div class="sdk-grid">${cur.map((v, i) => { const r = Math.floor(i / 9), c = i % 9, s = selI; const peer = O.peers && s >= 0 && (Math.floor(s / 9) === r || s % 9 === c || (Math.floor(Math.floor(s / 9) / 3) === Math.floor(r / 3) && Math.floor((s % 9) / 3) === Math.floor(c / 3))); const bad = O.showBad && v && !given[i] && v !== sol[i]; return `<button class="sdk-c ${given[i] ? "given" : ""} ${i === s ? "sel" : peer ? "peer" : ""} ${O.same && v && v === selV ? "same" : ""} ${bad ? "bad" : ""} ${c % 3 === 2 && c < 8 ? "rb" : ""} ${r % 3 === 2 && r < 8 ? "bb" : ""}" data-i="${i}">${v || ""}</button>`; }).join("")}</div>
        <div class="sdk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((x) => `<button data-n="${x}">${x}</button>`).join("")}<button data-n="0" title="Erase">⌫</button>${O.hints ? '<button data-a="hint" title="Hint">💡</button>' : ""}</div>`;
      w.body.querySelector("select").addEventListener("change", (e) => saveOpts("sudoku", { diff: e.target.value }));
      w.body.querySelector("[data-a='new']").addEventListener("click", newGame);
      w.body.querySelector("[data-a='hint']")?.addEventListener("click", () => { if (done) return; const empties = cur.map((v, i) => (v !== sol[i] ? i : -1)).filter((i) => i >= 0); if (!empties.length) return; const i = selI >= 0 && cur[selI] !== sol[selI] ? selI : empties[rnd(empties.length)]; cur[i] = sol[i]; selI = i; draw(); checkDone(); });
      $$(".sdk-c", w.body).forEach((b) => b.addEventListener("click", () => { selI = +b.dataset.i; draw(); }));
      $$("[data-n]", w.body).forEach((b) => b.addEventListener("click", () => put(+b.dataset.n)));
    }
    function put(x) { if (done || selI < 0 || given[selI]) return; cur[selI] = x; if (x && x !== sol[selI]) { mistakes++; snd("error"); if (O.lives && mistakes >= O.lives) { done = true; clearInterval(iv); cur = sol.slice(); draw(); toast("Out of mistakes! Here's the answer. Try a new puzzle.", "🔢 Sudoku"); return; } } draw(); checkDone(); }
    function checkDone() { if (cur.every((v, i) => v === sol[i])) { done = true; clearInterval(iv); const t = Math.round((Date.now() - t0) / 1000); const nb2 = best("sudoku:" + O.diff, t, true); toast(`Solved in ${fmtT(t)}!${nb2 ? " New best! 🏆" : ""}`, "🔢 Sudoku"); snd("start"); } }
    w.onKey = (e) => { if (e.target.tagName === "SELECT") return; if (/^[1-9]$/.test(e.key)) put(+e.key); if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") put(0); const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (mv) { e.preventDefault(); selI = selI < 0 ? 0 : clamp(selI + mv, 0, 80); draw(); } };
    w.restart = newGame; w.onClose = () => { clearInterval(iv); return true; };
    newGame(); return w;
  } };

  /* =====================================================================
     NOVA FLAP
     ===================================================================== */
  const SKIES = { day: ["#38bdf8", "#bae6fd", "rgba(255,255,255,.8)"], sunset: ["#7c3aed", "#fb923c", "rgba(255,220,200,.6)"], night: ["#0b1026", "#1e3a8a", "rgba(200,210,255,.25)"], neon: ["#07021a", "#3b0764", "rgba(255,43,214,.35)"] };
  APPS.flap = { name: "Nova Flap", icon: I.flap, group: GRP, open() {
    const w = gameWin("flap", { w: 420, h: 600, resizable: false });
    w.body.classList.add("flapg"); w.body.innerHTML = `<canvas width="380" height="540"></canvas>`;
    const cv = w.body.querySelector("canvas"), g = cv.getContext("2d"), W = 380, H = 540;
    let O, y, vy, pipes, score, state = "ready", raf = 0, tick = 0, last = 0, since = 0;
    const reset = () => { O = opts("flap"); y = H / 2; vy = 0; pipes = []; score = 0; tick = 0; since = 0; state = "ready"; };
    const flap = () => { if (state === "over") { if (performance.now() - last < 500) return; reset(); } if (state === "ready") state = "play"; vy = -O.power; snd("tick"); };
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!w.el.isConnected) return cancelAnimationFrame(raf);
      tick++; const sp = O.speed * (O.faster ? 1 + Math.min(1, score / 40) : 1);
      if (state === "play") {
        vy += O.gravity; y += vy; since += sp;
        if (since >= O.spacing * 2.4) { since = 0; const gap = O.gap, top = 50 + rnd(Math.max(10, H - 150 - gap)); pipes.push({ x: W, top, gap, passed: false }); }
        for (const p of pipes) { p.x -= sp; if (!p.passed && p.x + 60 < 90) { p.passed = true; score++; } if (90 + 13 > p.x && 90 - 13 < p.x + 60 && (y - 11 < p.top || y + 11 > p.top + p.gap)) die(now); }
        pipes = pipes.filter((p) => p.x > -70);
        if (y > H - 52 || y < 0) die(now);
      } else if (state === "ready") y = H / 2 + Math.sin(tick / 15) * 8;
      const [s1, s2, cl] = SKIES[O.sky], sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, s1); sky.addColorStop(1, s2); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = cl; for (let i = 0; i < 4; i++) { const cx = ((i * 140 - tick * 0.4) % (W + 120) + W + 120) % (W + 120) - 60; g.beginPath(); g.ellipse(cx, 70 + i * 40, 40, 14, 0, 0, Math.PI * 2); g.fill(); }
      for (const p of pipes) { g.fillStyle = O.pipe; g.fillRect(p.x, 0, 60, p.top); g.fillRect(p.x, p.top + p.gap, 60, H - p.top - p.gap - 40); g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(p.x - 4, p.top - 18, 68, 18); g.fillRect(p.x - 4, p.top + p.gap, 68, 18); g.fillStyle = O.pipe; g.globalAlpha = 0.85; g.fillRect(p.x - 4, p.top - 18, 68, 18); g.fillRect(p.x - 4, p.top + p.gap, 68, 18); g.globalAlpha = 1; }
      g.fillStyle = O.sky === "neon" ? "#1e0b3b" : "#a16207"; g.fillRect(0, H - 40, W, 40); g.fillStyle = O.sky === "neon" ? "#ff2bd6" : "#65a30d"; g.fillRect(0, H - 44, W, 6);
      g.save(); g.translate(90, y); g.rotate(clamp(vy / 10, -0.5, 1.2)); g.fillStyle = O.bird; g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(5, -4, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(6, -4, 2.4, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f97316"; g.beginPath(); g.moveTo(12, 0); g.lineTo(21, 3); g.lineTo(12, 6); g.fill(); g.fillStyle = "rgba(0,0,0,.18)"; g.beginPath(); g.ellipse(-5, 3, 7, 4, Math.sin(tick / 3) * 0.6, 0, Math.PI * 2); g.fill(); g.restore();
      g.fillStyle = "#fff"; g.strokeStyle = "#0c4a6e"; g.lineWidth = 4; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.strokeText(score, W / 2, 70); g.fillText(score, W / 2, 70);
      g.font = "bold 18px sans-serif"; g.lineWidth = 3;
      const txt = (t, yy) => { g.strokeText(t, W / 2, yy); g.fillText(t, W / 2, yy); };
      if (state === "ready") txt("Click or press Space to flap", H / 2 + 70);
      if (state === "over") { txt(`Game over! Best: ${best("flap") || 0}`, H / 2 - 20); txt("Click to try again", H / 2 + 14); }
    }
    function die(now) { if (state !== "play") return; state = "over"; last = now; best("flap", score); snd("error"); }
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); flap(); });
    w.onKey = (e) => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); flap(); } };
    w.restart = reset; w.onClose = () => { cancelAnimationFrame(raf); return true; };
    reset(); raf = requestAnimationFrame(frame); return w;
  } };
})();
