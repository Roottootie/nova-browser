/* ================= Nova OS 1.4: App Store (loads last: decides which apps are installed) ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, save, APPS, I, el, $, $$, esc, store, openWindow, toast, confirmBox, launch } = N;
  I.appstore = '<svg viewBox="0 0 48 48"><defs><linearGradient id="ias" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2fa8ff"/><stop offset="1" stop-color="#7a5cff"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="11" fill="url(#ias)"/><path d="M15 19h18l-2 17H17z" fill="#fff"/><path d="M19 19v-2a5 5 0 0 1 10 0v2" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M21 27l3 3 5-6" fill="none" stroke="#7a5cff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const CORE = new Set(["settings", "files", "recycle", "appstore", "run", "shortcuts", "minigame", "taskmgr"]);
  const SYS = new Set(["minigame"]);
  const INFO = {
    browser: ["Internet", "Browse the web inside Nova OS, with tabs, bookmarks and history."], chat: ["Internet", "Chat with friends in rooms using a secret room code."], weather: ["Internet", "Today's weather and the forecast for your town."],
    games: ["Games", "137 neon mini games: board games, cards, arcade, puzzles, math and 3D."], arcade: ["Games", "All the built-in games in one place, with settings for every game."],
    minesweeper: ["Games", "Clear the field without hitting a mine."], solitaire: ["Games", "Classic Klondike solitaire."], snake: ["Games", "Eat, grow and don't crash!"], g2048: ["Games", "Slide tiles to make 2048."], tictactoe: ["Games", "Three in a row vs a friend or the computer."], memory: ["Games", "Find all the matching pairs."], breakout: ["Games", "Smash every brick with your paddle."], sudoku: ["Games", "The classic number puzzle."], flap: ["Games", "Flap through the pipes."], neondash: ["Games", "Your full Neon Dash Online game."], arena: ["Games", "Your full Neon Arena 3D shooter."], battlegrounds: ["Games", "3D battlegrounds fighter: build your avatar and brawl with 4 fighting styles."],
    paint: ["Creative", "Draw and paint with brushes, shapes and colors."], music: ["Creative", "Play the songs in your Music folder."], video: ["Creative", "Watch the videos in your Videos folder."], camera: ["Creative", "Take photos with your webcam and fun filters."], recorder: ["Creative", "Record your voice."], piano: ["Creative", "Play piano with your mouse or keyboard."], code: ["Creative", "Make web pages with HTML, CSS and JavaScript."],
    notepad: ["Office", "Write and edit plain text files."], calendar: ["Office", "See the month and add events."], todo: ["Office", "Keep lists of things to do."], notes: ["Office", "Sticky notes for your desktop."], calculator: ["Office", "A calculator with a scientific mode."],
    terminal: ["Tools", "Type commands like a real hacker."], clock: ["Tools", "Clock, alarms, stopwatch and timer."], converter: ["Tools", "Convert lengths, weights, temperatures and more."], passgen: ["Tools", "Make strong passwords."], typing: ["Tools", "Test how fast you can type."], narrator: ["Tools", "Have text read out loud."], charmap: ["Tools", "Find emoji and special symbols."], viewer: ["Tools", "Look at your pictures."], taskmgr: ["Tools", "See and close running apps."], settings: ["Tools", "Change how Nova OS looks and works."], files: ["Tools", "Browse and organize your files."], recycle: ["Tools", "Things you deleted."], run: ["Tools", "Open anything by typing its name."], shortcuts: ["Tools", "All the keyboard shortcuts."],
  };
  const CATS = ["Office", "Creative", "Fun", "Tools", "Games", "Internet"];
  const catOf = (id) => APPS[id].cat || (INFO[id] || [])[0] || "Tools";
  const descOf = (id) => APPS[id].desc || (INFO[id] || [])[1] || "";
  const ids = () => Object.keys(APPS).filter((id) => !SYS.has(id));
  const installed = (id) => (APPS[id].store ? (S.installed || []).includes(id) : !(S.uninstalled || []).includes(id));
  const removable = (id) => !CORE.has(id);

  // apply install state everywhere (menus, desktop, taskbar) by hiding uninstalled apps
  function applyInstalls() {
    for (const id of Object.keys(APPS)) { const a = APPS[id]; if (a._baseHidden === undefined) a._baseHidden = !!a.hidden; a.hidden = a._baseHidden || (removable(id) && !installed(id)); }
    for (const id of S.deskAdd || []) if (APPS[id] && !N.DESK_APPS.includes(id)) N.DESK_APPS.push(id);
  }
  applyInstalls(); N.applyInstalls = applyInstalls;
  N.on("ready", () => { applyInstalls(); N.renderIcons(); N.renderTaskbar(); });

  function install(id) { if (APPS[id].store) S.installed = [...new Set([...(S.installed || []), id])]; else S.uninstalled = (S.uninstalled || []).filter((x) => x !== id); S.deskAdd = [...new Set([...(S.deskAdd || []), id])]; save(); applyInstalls(); N.renderIcons(); N.renderTaskbar(); toast(`${APPS[id].name} is installed. Find it on your desktop and in the Start menu.`, "App Store", { action: { label: "Open", fn: () => launch(id) } }); }
  function uninstall(id) { for (const w of [...N.wins]) if (w.app === id) N.closeWin(w, true); if (APPS[id].store) S.installed = (S.installed || []).filter((x) => x !== id); else S.uninstalled = [...new Set([...(S.uninstalled || []), id])]; S.pins = (S.pins || []).filter((x) => x !== id); S.deskAdd = (S.deskAdd || []).filter((x) => x !== id); const di = N.DESK_APPS.indexOf(id); if (di >= 0 && APPS[id].store) N.DESK_APPS.splice(di, 1); save(); applyInstalls(); N.renderIcons(); N.renderTaskbar(); toast(`${APPS[id].name} was uninstalled`, "App Store"); }

  APPS.appstore = { name: "App Store", icon: I.appstore, single: true, cat: "Tools", desc: "Find, install and remove apps.", reuse(w, id) { if (id && w.show) w.show(id); }, open(target) {
    const w = openWindow({ app: "appstore", title: "App Store", icon: I.appstore, w: 1000, h: 660, minW: 600, minH: 420 });
    w.body.classList.add("asapp");
    let view = "home", q = "", detail = null, busy = null;
    const ratings = () => store.get("store:ratings", {});
    w.body.innerHTML = `<aside class="as-side"><div class="as-brand">${I.appstore}<b>App Store</b></div><input class="txt as-q" placeholder="🔍 Search apps"><nav>${[["home", "🏠 Discover"], ...CATS.map((c) => [c, ({ Office: "📝", Creative: "🎨", Fun: "🎈", Tools: "🧰", Games: "🎮", Internet: "🌐" })[c] + " " + c]), ["installed", "✅ Installed"]].map(([k, n]) => `<button data-v="${k}">${n}</button>`).join("")}</nav></aside><section class="as-main"></section>`;
    const main = $(".as-main", w.body);
    const stars = (n, id) => `<span class="as-stars" ${id ? `data-rate="${id}"` : ""}>${[1, 2, 3, 4, 5].map((k) => `<i data-n="${k}" class="${k <= n ? "on" : ""}">★</i>`).join("")}</span>`;
    const btn = (id) => busy === id ? `<button class="btn as-btn busy" disabled><i class="as-prog"></i>Installing…</button>` : !installed(id) ? `<button class="btn primary as-btn" data-ins="${id}">Get</button>` : `<button class="btn as-btn" data-open="${id}">Open</button>`;
    const card = (id) => `<div class="as-card" data-d="${id}">${APPS[id].icon}<div><b>${esc(APPS[id].name)}</b><small>${esc(catOf(id))}${APPS[id].store ? " · New" : ""}</small></div>${btn(id)}</div>`;
    function draw() {
      $$(".as-side [data-v]", w.body).forEach((b) => b.classList.toggle("on", !detail && !q && b.dataset.v === view));
      if (detail) return drawDetail(detail);
      const all = ids().filter((id) => id !== "appstore");
      if (q) { const m = all.filter((id) => (APPS[id].name + " " + descOf(id) + " " + catOf(id)).toLowerCase().includes(q.toLowerCase())); main.innerHTML = `<h2>Results for “${esc(q)}”</h2><div class="as-grid">${m.map(card).join("") || "<p class='as-none'>No apps found.</p>"}</div>`; return; }
      if (view === "home") {
        const fresh = all.filter((id) => APPS[id].store), feat = fresh[Math.floor(Date.now() / 6e4) % Math.max(1, fresh.length)];
        main.innerHTML = (feat ? `<div class="as-hero" data-d="${feat}"><div class="as-hero-ic">${APPS[feat].icon}</div><div><small>✨ Featured</small><h1>${esc(APPS[feat].name)}</h1><p>${esc(descOf(feat))}</p>${btn(feat)}</div></div>` : "") +
          `<h2>New in Nova OS 1.4</h2><div class="as-grid">${fresh.map(card).join("")}</div>` + CATS.map((c) => { const list = all.filter((id) => catOf(id) === c && !APPS[id].store).slice(0, 6); return list.length ? `<h2>${c} <button class="as-more" data-v="${c}">See all</button></h2><div class="as-grid">${list.map(card).join("")}</div>` : ""; }).join("");
      } else if (view === "installed") {
        const list = all.filter(installed); main.innerHTML = `<h2>Installed apps (${list.length})</h2><div class="as-list">${list.map((id) => `<div class="as-row" data-d="${id}">${APPS[id].icon}<div><b>${esc(APPS[id].name)}</b><small>${esc(catOf(id))}</small></div><button class="btn" data-open="${id}">Open</button>${removable(id) ? `<button class="btn danger" data-un="${id}">Uninstall</button>` : `<span class="as-built">Built in</span>`}</div>`).join("")}</div>`;
      } else { const list = all.filter((id) => catOf(id) === view); main.innerHTML = `<h2>${esc(view)}</h2><div class="as-grid">${list.map(card).join("")}</div>`; }
    }
    function drawDetail(id) {
      const a = APPS[id], my = ratings()[id] || 0;
      main.innerHTML = `<button class="tool txt as-back">← Back</button><div class="as-det"><div class="as-det-ic">${a.icon}</div><div><h1>${esc(a.name)}</h1><small>${esc(catOf(id))}${a.store ? " · New in 1.4" : ""}${!removable(id) ? " · Built into Nova OS" : ""}</small><div class="as-acts">${btn(id)}${installed(id) && removable(id) ? `<button class="btn danger" data-un="${id}">Uninstall</button>` : ""}</div></div></div>
        <div class="as-about"><h3>About this app</h3><p>${esc(descOf(id))}</p><h3>Your rating</h3>${stars(my, id)}<small class="as-rhint">${my ? "Thanks! Click a star to change it." : "Click a star to rate this app (only you can see this)."}</small></div>`;
      $(".as-back", main).addEventListener("click", () => { detail = null; draw(); });
    }
    w.show = (id) => { if (APPS[id]) { detail = id; q = ""; draw(); } };
    w.body.addEventListener("click", async (e) => {
      const ins = e.target.closest("[data-ins]"); if (ins) { e.stopPropagation(); const id = ins.dataset.ins; busy = id; draw(); setTimeout(() => { busy = null; install(id); if (w.el.isConnected) draw(); }, 1200); return; }
      const op = e.target.closest("[data-open]"); if (op) { e.stopPropagation(); launch(op.dataset.open); return; }
      const un = e.target.closest("[data-un]"); if (un) { e.stopPropagation(); const id = un.dataset.un; if (await confirmBox(`Uninstall ${APPS[id].name}? Your files stay safe in Files.`, "Uninstall")) { uninstall(id); draw(); } return; }
      const st = e.target.closest("[data-rate] i"); if (st) { const r = ratings(); r[st.parentElement.dataset.rate] = +st.dataset.n; store.set("store:ratings", r); draw(); return; }
      const v = e.target.closest("[data-v]"); if (v) { view = v.dataset.v; detail = null; q = ""; $(".as-q", w.body).value = ""; main.scrollTop = 0; draw(); return; }
      const d = e.target.closest("[data-d]"); if (d) { detail = d.dataset.d; main.scrollTop = 0; draw(); }
    });
    $(".as-q", w.body).addEventListener("input", (e) => { q = e.target.value.trim(); detail = null; draw(); });
    if (target && APPS[target]) detail = target;
    draw(); return w;
  } };
  if (!N.DESK_APPS.includes("appstore")) N.DESK_APPS.splice(Math.max(0, N.DESK_APPS.indexOf("files") + 1), 0, "appstore");
  // a hidden app launched by name (Run box, links) offers to install instead
  const origLaunch = N.launch;
  N.launch = (id, arg) => { const a = APPS[id]; if (a && a.hidden && !a._baseHidden && removable(id) && !installed(id)) { return origLaunch("appstore", id); } return origLaunch(id, arg); };
})();
