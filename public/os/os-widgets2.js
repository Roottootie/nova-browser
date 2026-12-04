/* ================= Nova OS 1.4: Widgets 2.0 + lock screen extras ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, save, FS, el, $, $$, esc, store, toast, ask, launch, on, WP } = N;
  const W = N.widgetTypes;

  /* ---------- To-do widget (shares lists with the To-Do app) ---------- */
  W.todo = { name: "to-do", w: 240, h: 250, resizable: true, render(box) {
    const draw = () => {
      const data = store.get("todo", { lists: [{ id: "main", name: "My tasks", items: [] }], cur: "main" }), L = data.lists.find((l) => l.id === data.cur) || data.lists[0];
      const items = L.items.slice().sort((a, b) => a.done - b.done).slice(0, 12);
      box.innerHTML = `<div class="wd-h">✅ ${esc(L.name)}<small>${L.items.filter((t) => !t.done).length} left</small></div><div class="wd-todo">${items.map((t) => `<label class="w-nodrag ${t.done ? "done" : ""}"><input type="checkbox" data-id="${t.id}" ${t.done ? "checked" : ""}><span>${esc(t.text)}</span></label>`).join("") || "<p>Nothing to do! 🎉</p>"}</div><form class="wd-add w-nodrag"><input class="txt" placeholder="Add a task…" maxlength="120"></form>`;
      $$("input[type=checkbox]", box).forEach((c) => c.addEventListener("change", () => { const t = L.items.find((x) => x.id === c.dataset.id); if (t) { t.done = c.checked; store.set("todo", data); if (t.done) N.sound("tick"); draw(); } }));
      $(".wd-add", box).addEventListener("submit", (e) => { e.preventDefault(); const v = e.target[0].value.trim(); if (!v) return; L.items.unshift({ id: Math.random().toString(36).slice(2), text: v, done: false, due: "", star: false }); store.set("todo", data); draw(); });
    };
    draw(); const iv = setInterval(() => { if (!box.contains(document.activeElement)) draw(); }, 5000); return () => clearInterval(iv);
  } };

  /* ---------- Music widget ---------- */
  W.music = { name: "music player", w: 260, h: 120, render(box) {
    const draw = () => {
      const m = N.music; const p = m && m.player, has = p && p.idx >= 0, playing = m && !m.audio.paused;
      box.innerHTML = `<div class="wd-music"><div class="wd-art ${playing ? "spin" : ""}">🎵</div><div class="wd-mi"><b>${has ? esc(m.trackName ? m.trackName() : "Song") : "Nothing playing"}</b><small>${has ? (playing ? "Playing" : "Paused") : "Open Music to pick songs"}</small><div class="wd-mb w-nodrag"><button data-m="prev">⏮</button><button data-m="play" class="big">${playing ? "⏸" : "▶"}</button><button data-m="next">⏭</button></div></div></div>`;
      $$("[data-m]", box).forEach((b) => b.addEventListener("click", () => { const mm = N.music; if (!mm || !has) { launch("music"); return; } if (b.dataset.m === "play") { if (mm.audio.paused) mm.audio.play(); else mm.audio.pause(); } else mm.playIdx(mm.player.idx + (b.dataset.m === "next" ? 1 : -1)); setTimeout(draw, 150); }));
    };
    draw(); const iv = setInterval(draw, 2000); on("music", draw); return () => clearInterval(iv);
  } };

  /* ---------- System stats widget ---------- */
  W.stats = { name: "system stats", w: 240, h: 190, render(box) {
    const t0 = performance.timeOrigin || Date.now(); let batt = null; try { navigator.getBattery && navigator.getBattery().then((b) => (batt = b)); } catch { /* ignore */ }
    const draw = async () => {
      const used = await FS.usage().catch(() => 0), est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate().catch(() => ({})) : {}, quota = Math.min(est.quota || 0, 2 * 1024 ** 3), mem = performance.memory, up = (Date.now() - t0) / 1000;
      const bar = (n, v, txt, c) => `<div class="wd-sb"><span>${n}</span><div><i style="width:${Math.max(2, Math.min(100, v))}%;background:${c}"></i></div><small>${txt}</small></div>`;
      box.innerHTML = `<div class="wd-h">📊 System<small>Nova OS</small></div>` + bar("Storage", quota ? used / quota * 100 : 3, N.fmtSize(used) + (quota ? " of " + N.fmtSize(quota) : ""), "#2fa8ff") + bar("Memory", mem ? mem.usedJSHeapSize / mem.jsHeapSizeLimit * 100 : 20, mem ? N.fmtSize(mem.usedJSHeapSize) : "OK", "#a855f7") + bar("Windows", N.wins.length * 10, N.wins.length + " open", "#22c55e") + (batt ? bar("Battery", batt.level * 100, Math.round(batt.level * 100) + "%" + (batt.charging ? " ⚡" : ""), batt.level < 0.2 ? "#ef4444" : "#facc15") : "") + `<div class="wd-up">Up for ${up < 3600 ? Math.floor(up / 60) + " min" : (up / 3600).toFixed(1) + " h"}</div>`;
    };
    draw(); const iv = setInterval(draw, 4000); return () => clearInterval(iv);
  } };

  /* ---------- Countdown widget ---------- */
  W.countdown = { name: "countdown", w: 230, h: 150, render(box, wd, saveW) {
    if (!wd.target) { const d = new Date(); d.setDate(d.getDate() + 7); wd.target = d.toISOString().slice(0, 10); wd.label = "Something fun"; saveW(); }
    const draw = () => {
      const end = new Date(wd.target + "T00:00"), ms = end - Date.now(), done = ms <= 0, d = Math.floor(Math.max(0, ms) / 864e5), h = Math.floor(Math.max(0, ms) % 864e5 / 36e5), m = Math.floor(Math.max(0, ms) % 36e5 / 6e4);
      box.innerHTML = `<div class="wd-h">⏳ ${esc(wd.label)}<button class="w-nodrag wd-edit" title="Change">✎</button></div><div class="wd-cd">${done ? "<b>🎉 It's here!</b>" : `<div><b>${d}</b><small>days</small></div><div><b>${h}</b><small>hours</small></div><div><b>${m}</b><small>min</small></div>`}</div><small class="wd-cdd">${end.toLocaleDateString([], { weekday: "short", month: "long", day: "numeric", year: "numeric" })}</small>`;
      $(".wd-edit", box).addEventListener("click", async () => { const l = await ask("What are you counting down to?", wd.label); if (l == null) return; const t = await ask("What date? (year-month-day, like 2026-12-25)", wd.target); if (t && !isNaN(new Date(t + "T00:00"))) wd.target = t; wd.label = (l || wd.label).slice(0, 30); saveW(); draw(); });
    };
    draw(); const iv = setInterval(draw, 30000); return () => clearInterval(iv);
  } };

  /* ---------- Photo frame widget ---------- */
  W.photos = { name: "photo frame", w: 240, h: 190, resizable: true, render(box) {
    let i = 0, url = null, pics = [];
    const show = async () => {
      pics = (await FS.list("/Pictures")).filter((x) => N.kindOf(x) === "image");
      if (!pics.length) { box.innerHTML = `<div class="wd-pf empty">🖼️<p>Put pictures in your <b>Pictures</b> folder and they'll show up here.</p></div>`; return; }
      const n = await FS.read(pics[i % pics.length].path); i++; if (!n) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(n.data);
      box.innerHTML = `<div class="wd-pf"><img src="${url}" alt=""><small>${esc(n.name)}</small></div>`;
      $("img", box).addEventListener("dblclick", () => N.openPath(n.path));
    };
    show(); const iv = setInterval(show, 8000); return () => { clearInterval(iv); if (url) URL.revokeObjectURL(url); };
  } };

  /* =====================================================================
     LOCK SCREEN EXTRAS: wallpaper of the day, notifications, music controls
     ===================================================================== */
  if (S.lockDaily === undefined) { S.lockDaily = true; save(); }
  const dailyWp = () => { const keys = Object.keys(WP).filter((k) => k !== "auto" && !WP[k].live && !/custom/.test(k) && WP[k].css); return keys.length ? keys[Math.floor(Date.now() / 864e5) % keys.length] : null; };
  N.lockExtras = (box, loginEl) => {
    if (S.lockDaily) { const k = dailyWp(); if (k) { loginEl.style.setProperty("--wp", WP[k].css); box.insertAdjacentHTML("beforeend", `<div class="lx-daily">🖼 Wallpaper of the day: ${esc(WP[k].name || k)}</div>`); } }
    const notes = (N.notes || []).slice(0, 3);
    if (notes.length) box.insertAdjacentHTML("beforeend", `<div class="lx-notes">${notes.map((n) => `<div><b>${esc(n.title || "Nova OS")}</b><span>${esc(n.msg || "")}</span><small>${new Date(n.t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small></div>`).join("")}</div>`);
    const m = N.music;
    if (m && m.player && m.player.idx >= 0) {
      const wrap = el("div", "lx-music"); box.appendChild(wrap);
      const draw = () => { const playing = !m.audio.paused; wrap.innerHTML = `<span class="lx-mart">🎵</span><div><b>${esc(m.trackName ? m.trackName() : "Song")}</b><small>${playing ? "Playing" : "Paused"}</small></div><button data-m="prev">⏮</button><button data-m="play">${playing ? "⏸" : "▶"}</button><button data-m="next">⏭</button>`; };
      wrap.addEventListener("click", (e) => { const b = e.target.closest("[data-m]"); if (!b) return; e.stopPropagation(); if (b.dataset.m === "play") { if (m.audio.paused) m.audio.play(); else m.audio.pause(); } else m.playIdx(m.player.idx + (b.dataset.m === "next" ? 1 : -1)); setTimeout(draw, 150); });
      draw(); const iv = setInterval(() => { if (!wrap.isConnected) clearInterval(iv); else draw(); }, 2000);
    }
  };
  N.settingsSections.push({ key: "lock", icon: "🔒", name: "Lock screen", render(main, redraw) {
    const k = dailyWp();
    main.innerHTML = `<h2>Lock screen</h2><div class="st-row"><span>Wallpaper of the day<small>A different wallpaper on the lock screen every day${k ? ` (today: ${esc(WP[k].name || k)})` : ""}</small></span><label class="switch"><input type="checkbox" id="lk-daily" ${S.lockDaily ? "checked" : ""}><span></span></label></div>
      <div class="st-row"><span>Notifications and music<small>Your latest notifications and music controls show on the lock screen</small></span><span class="chip">On</span></div>
      <div class="st-row"><span>Try it<small>Lock Nova OS now (or press Ctrl+Alt+L)</small></span><button class="btn" id="lk-now">Lock now</button></div>
      <h3>Desktop widgets</h3><p class="ac-note">Right-click the desktop to add widgets: clock, weather, calendar, sticky note, to-do, music player, system stats, countdown and photo frame.</p><div class="lk-wl">${Object.entries(N.widgetTypes).map(([id, t]) => `<button class="btn" data-w="${id}">➕ ${esc(t.name)}</button>`).join("")}</div>`;
    $("#lk-daily", main).addEventListener("change", (e) => { S.lockDaily = e.target.checked; save(); redraw(); });
    $("#lk-now", main).addEventListener("click", () => N.showLogin(true));
    $$("[data-w]", main).forEach((b) => b.addEventListener("click", () => { N.addWidget(b.dataset.w); toast("Widget added to your desktop"); }));
  } });
})();
