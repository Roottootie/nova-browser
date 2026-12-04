/* ================= Nova OS 1.4: theme extras (Windows 11 snap layouts, macOS dock magnify) ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, el, $, $$ } = N;
  const winsLayer = $("#windows");
  /* ---- Windows 11: hover the maximize button for snap layouts ---- */
  let fly = null, flyT = 0;
  const LAYOUTS = [[["left", 0, 0, 50, 100], ["right", 50, 0, 50, 100]], [["left", 0, 0, 50, 100], ["tr", 50, 0, 50, 50], ["br", 50, 50, 50, 50]], [["tl", 0, 0, 50, 50], ["tr", 50, 0, 50, 50], ["bl", 0, 50, 50, 50], ["br", 50, 50, 50, 50]], [["tl", 0, 0, 50, 50], ["bl", 0, 50, 50, 50], ["right", 50, 0, 50, 100]]];
  const hideFly = () => { clearTimeout(flyT); flyT = setTimeout(() => { if (fly) { fly.remove(); fly = null; } }, 250); };
  winsLayer.addEventListener("mouseover", (e) => {
    if (S.theme !== "win11") return; const b = e.target.closest(".wb-max"); if (!b) return;
    clearTimeout(flyT); if (fly && fly._btn === b) return; if (fly) fly.remove();
    const winEl = b.closest(".win"), w = N.wins.find((x) => x.el === winEl); if (!w) return;
    fly = el("div", "w11-snap", `<small>Snap layouts</small><div>${LAYOUTS.map((L, i) => `<div class="w11-lay">${L.map(([z, x, y, ww, hh]) => `<button data-z="${z}" style="left:${x}%;top:${y}%;width:${ww}%;height:${hh}%"></button>`).join("")}</div>`).join("")}</div>`); fly._btn = b;
    document.body.appendChild(fly); const r = b.getBoundingClientRect(); fly.style.left = Math.max(8, Math.min(innerWidth - fly.offsetWidth - 8, r.left + r.width / 2 - fly.offsetWidth / 2)) + "px"; fly.style.top = r.bottom + 6 + "px";
    fly.addEventListener("mouseenter", () => clearTimeout(flyT)); fly.addEventListener("mouseleave", hideFly);
    fly.addEventListener("click", (ev) => { const z = ev.target.closest("[data-z]"); if (!z) return; N.applySnap(w, z.dataset.z); N.focusWin(w); fly.remove(); fly = null; });
  });
  winsLayer.addEventListener("mouseout", (e) => { if (e.target.closest(".wb-max")) hideFly(); });

  /* ---- macOS: dock icons grow when the mouse is near ---- */
  document.addEventListener("pointermove", (e) => {
    if (S.theme !== "macos") return; const dock = $("#taskbar .dock"); if (!dock) return;
    const r = dock.getBoundingClientRect(), near = e.clientY > r.top - 60;
    $$(".dk-btn", dock).forEach((b) => { if (!near) { b.style.setProperty("--mag", 1); return; } const br = b.getBoundingClientRect(), d = Math.abs(e.clientX - (br.left + br.width / 2)); b.style.setProperty("--mag", (1 + Math.max(0, 1 - d / 150) * 0.55).toFixed(3)); });
  });
  /* ---- macOS: double-click a title bar zooms the window (same as the green button) ---- */
})();
