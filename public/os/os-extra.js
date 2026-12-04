/* ================= Nova OS: extra apps & widgets ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, save, FS, APPS, I, el, $, $$, esc, store, launch, openWindow, toast, notify, kindOf, iconFor, fmtSize, timeStr, fileDialog, ask, confirmBox, menu, on } = N;

  /* ---------------- extra icons ---------------- */
  Object.assign(I, {
    paint: '<svg viewBox="0 0 48 48"><path d="M24 5C13 5 5 13 5 23c0 9 7 16 15 16 3 0 4-2 4-4 0-3 2-4 5-4h4c6 0 10-4 10-10C43 12 35 5 24 5z" fill="#fff4dc" stroke="#c9a46a" stroke-width="1.5"/><circle cx="15" cy="21" r="3.5" fill="#e8336d"/><circle cx="21" cy="13" r="3.5" fill="#ffb800"/><circle cx="30" cy="13" r="3.5" fill="#39c46b"/><circle cx="36" cy="21" r="3.5" fill="#2f6bff"/><path d="M33 30l10 12" stroke="#7a4a1d" stroke-width="3.5" stroke-linecap="round"/></svg>',
    music: '<svg viewBox="0 0 48 48"><defs><linearGradient id="im" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5c8a"/><stop offset="1" stop-color="#9b5cff"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="10" fill="url(#im)"/><path d="M32 12v17.5a5 5 0 1 1-3-4.6V18l-10 3v12.5a5 5 0 1 1-3-4.6V16z" fill="#fff"/></svg>',
    chat: '<svg viewBox="0 0 48 48"><path d="M8 10h32a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H22l-9 7v-7H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#2fbf71"/><circle cx="16" cy="22.5" r="2.6" fill="#fff"/><circle cx="24" cy="22.5" r="2.6" fill="#fff"/><circle cx="32" cy="22.5" r="2.6" fill="#fff"/></svg>',
    weather: '<svg viewBox="0 0 48 48"><circle cx="19" cy="18" r="9" fill="#ffc83d"/><path d="M14 40h21a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 0 13z" fill="#fff" stroke="#9fb8d8" stroke-width="1.5"/></svg>',
    calendar: '<svg viewBox="0 0 48 48"><rect x="6" y="9" width="36" height="33" rx="4" fill="#fff" stroke="#9aa7b8" stroke-width="1.5"/><path d="M6 13a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v6H6z" fill="#e8336d"/><path d="M15 5v8M33 5v8" stroke="#5b6476" stroke-width="3" stroke-linecap="round"/><text x="24" y="37" text-anchor="middle" font-family="Segoe UI, Arial" font-weight="700" font-size="15" fill="#1d2433">' + new Date().getDate() + '</text></svg>',
    notes: '<svg viewBox="0 0 48 48"><path d="M8 6h32v26L30 42H8z" fill="#ffe66d"/><path d="M30 42V32h10z" fill="#e6c83a"/><path d="M14 16h20M14 22h20M14 28h12" stroke="#b39a1a" stroke-width="2" stroke-linecap="round"/></svg>',
    taskmgr: '<svg viewBox="0 0 48 48"><rect x="4" y="7" width="40" height="34" rx="4" fill="#1f2937"/><path d="M8 32l7-8 6 5 7-12 6 9 6-6" fill="none" stroke="#39ff88" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  });

  /* =====================================================================
     PAINT
     ===================================================================== */
  const PALETTE = ["#000000", "#7f7f7f", "#880015", "#ed1c24", "#ff7f27", "#fff200", "#22b14c", "#00a2e8", "#3f48cc", "#a349a4", "#ffffff", "#c3c3c3", "#b97a57", "#ffaec9", "#ffc90e", "#efe4b0", "#b5e61d", "#99d9ea", "#7092be", "#c8bfe7"];
  APPS.paint = { name: "Paint", icon: I.paint, open(path) {
    const w = openWindow({ app: "paint", title: "Untitled – Paint", icon: I.paint, w: 940, h: 640, minW: 520, minH: 380 });
    w.body.classList.add("paint");
    const tools = [["pencil", "✏️", "Pencil"], ["brush", "🖌️", "Brush"], ["eraser", "🧽", "Eraser"], ["line", "╱", "Line"], ["rect", "▭", "Rectangle"], ["ellipse", "◯", "Ellipse"], ["fill", "🪣", "Fill"], ["picker", "💧", "Color picker"], ["text", "T", "Text"]];
    w.body.innerHTML = `<div class="pt-bar"><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><span class="sep"></span>
        <button class="tool" data-a="undo" title="Undo (Ctrl+Z)">↶</button><button class="tool" data-a="redo" title="Redo (Ctrl+Y)">↷</button><span class="sep"></span>
        ${tools.map(([k, ic, n]) => `<button class="tool pt-tool" data-t="${k}" title="${n}">${ic}</button>`).join("")}<span class="sep"></span>
        <label class="pt-size" title="Size">Size <input type="range" min="1" max="60" value="6"><b>6</b></label><label class="pt-fillchk"><input type="checkbox"> Filled shapes</label></div>
      <div class="pt-colors"><input type="color" value="#000000" class="pt-c1" title="Color"><div class="pt-pal">${PALETTE.map((c) => `<button style="background:${c}" data-c="${c}" title="${c}"></button>`).join("")}</div><span class="pt-info"></span></div>
      <div class="pt-stage"><div class="pt-wrap"><canvas class="pt-cv"></canvas><canvas class="pt-ov"></canvas></div></div>`;
    const q = (s) => w.body.querySelector(s);
    const cv = q(".pt-cv"), ov = q(".pt-ov"), g = cv.getContext("2d", { willReadFrequently: true }), og = ov.getContext("2d");
    let tool = "brush", color = "#000000", size = 6, filled = false, file = null, dirty = false, undo = [], redo = [];
    function setSize(W, H, keep) {
      const old = keep ? g.getImageData(0, 0, cv.width, cv.height) : null;
      cv.width = ov.width = W; cv.height = ov.height = H;
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); if (old) g.putImageData(old, 0, 0);
      q(".pt-wrap").style.width = W + "px"; q(".pt-wrap").style.height = H + "px";
      info();
    }
    const info = (p) => { q(".pt-info").textContent = `${cv.width} × ${cv.height} px` + (p ? `  ·  ${p.x}, ${p.y}` : ""); };
    const title = () => w.setTitle((dirty ? "*" : "") + (file ? FS.nameOf(file) : "Untitled") + " – Paint");
    const snapshot = () => { undo.push(g.getImageData(0, 0, cv.width, cv.height)); if (undo.length > 30) undo.shift(); redo = []; };
    const setTool = (t) => { tool = t; $$(".pt-tool", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === t)); cv.style.cursor = t === "picker" ? "copy" : t === "fill" ? "cell" : t === "text" ? "text" : "crosshair"; };
    const setColor = (c) => { color = c; q(".pt-c1").value = c; };
    setSize(800, 520); setTool("brush");
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: Math.round((e.clientX - r.left) * cv.width / r.width), y: Math.round((e.clientY - r.top) * cv.height / r.height) }; };
    function floodFill(x, y, hex) {
      const W = cv.width, H = cv.height, img = g.getImageData(0, 0, W, H), d = img.data;
      const i0 = (y * W + x) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
      const nr = parseInt(hex.slice(1, 3), 16), ng = parseInt(hex.slice(3, 5), 16), nb = parseInt(hex.slice(5, 7), 16);
      if (tr === nr && tg === ng && tb === nb && ta === 255) return;
      const tol = 32, match = (i) => Math.abs(d[i] - tr) <= tol && Math.abs(d[i + 1] - tg) <= tol && Math.abs(d[i + 2] - tb) <= tol && Math.abs(d[i + 3] - ta) <= tol;
      const stack = [[x, y]], seen = new Uint8Array(W * H);
      while (stack.length) {
        let [cx, cy] = stack.pop(); let i = cy * W + cx;
        while (cx >= 0 && !seen[i] && match(i * 4)) { cx--; i--; } cx++; i++;
        let up = false, dn = false;
        while (cx < W && !seen[i] && match(i * 4)) {
          seen[i] = 1; d[i * 4] = nr; d[i * 4 + 1] = ng; d[i * 4 + 2] = nb; d[i * 4 + 3] = 255;
          if (cy > 0) { const u = i - W; if (!seen[u] && match(u * 4)) { if (!up) { stack.push([cx, cy - 1]); up = true; } } else up = false; }
          if (cy < H - 1) { const v = i + W; if (!seen[v] && match(v * 4)) { if (!dn) { stack.push([cx, cy + 1]); dn = true; } } else dn = false; }
          cx++; i++;
        }
      }
      g.putImageData(img, 0, 0);
    }
    function shape(c, a, b) {
      c.strokeStyle = color; c.fillStyle = color; c.lineWidth = size; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath();
      if (tool === "line") { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); return; }
      if (tool === "rect") { if (filled) c.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); else c.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y)); return; }
      if (tool === "ellipse") { c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2 || 1, Math.abs(b.y - a.y) / 2 || 1, 0, 0, Math.PI * 2); if (filled) c.fill(); else c.stroke(); }
    }
    let down = null, last = null;
    cv.addEventListener("pointerdown", async (e) => {
      if (e.button !== 0) return; const p = pos(e);
      if (tool === "picker") { const d = g.getImageData(p.x, p.y, 1, 1).data; setColor("#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join("")); setTool("brush"); return; }
      if (tool === "fill") { snapshot(); floodFill(p.x, p.y, color); dirty = true; title(); return; }
      if (tool === "text") { const t = await ask("Text to add:", "", "Text"); if (!t) return; snapshot(); g.fillStyle = color; g.font = `${Math.max(12, size * 3)}px "Segoe UI", sans-serif`; g.textBaseline = "top"; t.split("\n").forEach((ln, i) => g.fillText(ln, p.x, p.y + i * size * 3.4)); dirty = true; title(); return; }
      snapshot(); down = p; last = p; cv.setPointerCapture(e.pointerId);
      if (["pencil", "brush", "eraser"].includes(tool)) { stroke(p, p); }
    });
    function stroke(a, b) {
      g.strokeStyle = tool === "eraser" ? "#ffffff" : color; g.lineCap = "round"; g.lineJoin = "round";
      g.lineWidth = tool === "pencil" ? Math.max(1, size / 4) : tool === "eraser" ? size * 2 : size;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    cv.addEventListener("pointermove", (e) => {
      const p = pos(e); info(p); if (!down) return;
      if (["pencil", "brush", "eraser"].includes(tool)) { stroke(last, p); last = p; }
      else { og.clearRect(0, 0, ov.width, ov.height); shape(og, down, p); }
    });
    const end = (e) => { if (!down) return; const p = pos(e); if (["line", "rect", "ellipse"].includes(tool)) { og.clearRect(0, 0, ov.width, ov.height); shape(g, down, p); } down = null; dirty = true; title(); };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    cv.addEventListener("pointerleave", () => info());
    async function saveTo(p) {
      const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
      try { await FS.write(p, blob, "image/png"); file = p; dirty = false; title(); toast("Saved " + FS.nameOf(p) + " to " + FS.parentOf(p)); return true; } catch { toast("Couldn't save (out of space?)"); return false; }
    }
    async function saveFile() { if (file && /\.png$/i.test(file)) return saveTo(file); const p = await fileDialog({ mode: "save", dir: "/Pictures", name: (file ? FS.nameOf(file).replace(/\.[^.]+$/, "") : "My drawing") + ".png", kinds: ["image"], ext: "png" }); return p ? saveTo(p.replace(/\.(jpe?g|gif|webp|bmp)$/i, ".png")) : false; }
    async function load(p) {
      const n = await FS.read(p); if (!n) return;
      const blob = typeof n.data === "string" ? new Blob([n.data], { type: n.mime || "image/svg+xml" }) : n.data;
      const url = URL.createObjectURL(blob), img = new Image();
      img.onload = () => { setSize(Math.min(2400, img.naturalWidth || 800), Math.min(2400, img.naturalHeight || 520)); g.drawImage(img, 0, 0); URL.revokeObjectURL(url); file = p; dirty = false; undo = []; redo = []; title(); };
      img.onerror = () => toast("Paint can't open that picture"); img.src = url;
    }
    async function askSave() { if (!dirty) return true; const r = await N.dialog({ title: "Paint", message: "Save your drawing first?", buttons: [{ label: "Save", value: "save", primary: true }, { label: "Don't save", value: "no" }, { label: "Cancel", value: null }] }); if (r === "save") return saveFile(); return r === "no"; }
    w.body.querySelector(".pt-bar").addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.t) return setTool(b.dataset.t);
      const a = b.dataset.a;
      if (a === "undo" && undo.length) { redo.push(g.getImageData(0, 0, cv.width, cv.height)); g.putImageData(undo.pop(), 0, 0); dirty = true; title(); }
      if (a === "redo" && redo.length) { undo.push(g.getImageData(0, 0, cv.width, cv.height)); g.putImageData(redo.pop(), 0, 0); dirty = true; title(); }
      if (a === "save") saveFile();
      if (a === "open") { if (await askSave()) { const p = await fileDialog({ mode: "open", dir: "/Pictures", kinds: ["image"] }); if (p) load(p); } }
      if (a === "new") {
        if (!(await askSave())) return;
        const sz = await ask("Canvas size (width × height):", `${cv.width} x ${cv.height}`, "New picture"); if (!sz) return;
        const m = sz.match(/(\d+)\s*[x×*, ]\s*(\d+)/i); const W = m ? Math.max(16, Math.min(2400, +m[1])) : 800, H = m ? Math.max(16, Math.min(2400, +m[2])) : 520;
        setSize(W, H); file = null; dirty = false; undo = []; redo = []; title();
      }
    });
    const sizeIn = q(".pt-size input"); sizeIn.addEventListener("input", () => { size = +sizeIn.value; q(".pt-size b").textContent = size; });
    q(".pt-fillchk input").addEventListener("change", (e) => { filled = e.target.checked; });
    q(".pt-c1").addEventListener("input", (e) => { color = e.target.value; });
    q(".pt-pal").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (b) setColor(b.dataset.c); });
    q(".pt-pal").addEventListener("contextmenu", (e) => e.preventDefault());
    w.onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); w.body.querySelector('[data-a="undo"]').click(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); w.body.querySelector('[data-a="redo"]').click(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveFile(); }
      const map = { p: "pencil", b: "brush", e: "eraser", l: "line", r: "rect", o: "ellipse", f: "fill", i: "picker", t: "text" };
      if (!e.ctrlKey && !e.metaKey && !e.altKey && map[e.key]) setTool(map[e.key]);
    };
    w.onClose = askSave;
    if (path) load(path);
    return w;
  } };

  /* =====================================================================
     MUSIC PLAYER (one shared player so music keeps going when minimized)
     ===================================================================== */
  const audio = new Audio(); audio.preload = "auto";
  const player = { list: [], idx: -1, url: null, shuffle: store.get("mShuffle", false), repeat: store.get("mRepeat", "all"), vol: store.get("mVol", 0.9), ctx: null, analyser: null };
  const applyVol = () => { audio.volume = Math.max(0, Math.min(1, player.vol * (S.volume / 100))); };
  applyVol(); on("volume", applyVol);
  async function playIdx(i) {
    if (!player.list.length) return;
    player.idx = (i + player.list.length) % player.list.length;
    const n = await FS.read(player.list[player.idx]); if (!n) return;
    if (player.url) URL.revokeObjectURL(player.url);
    player.url = URL.createObjectURL(typeof n.data === "string" ? new Blob([n.data]) : n.data);
    audio.src = player.url;
    try {
      if (!player.ctx) { player.ctx = new (window.AudioContext || window.webkitAudioContext)(); const src = player.ctx.createMediaElementSource(audio); player.analyser = player.ctx.createAnalyser(); player.analyser.fftSize = 128; src.connect(player.analyser).connect(player.ctx.destination); }
      if (player.ctx.state === "suspended") player.ctx.resume();
    } catch { /* visualizer not available */ }
    audio.play().catch(() => toast("Couldn't play that file"));
    N.emit("music");
  }
  audio.addEventListener("ended", () => {
    if (player.repeat === "one") return playIdx(player.idx);
    if (player.shuffle && player.list.length > 1) { let j; do j = Math.floor(Math.random() * player.list.length); while (j === player.idx); return playIdx(j); }
    if (player.idx < player.list.length - 1 || player.repeat === "all") playIdx(player.idx + 1); else N.emit("music");
  });
  ["play", "pause", "loadedmetadata"].forEach((ev) => audio.addEventListener(ev, () => N.emit("music")));
  const trackName = (p) => FS.nameOf(p || "").replace(/\.[^.]+$/, "");
  APPS.music = { name: "Music", icon: I.music, single: true, open(path) {
    const w = openWindow({ app: "music", title: "Music", icon: I.music, w: 760, h: 500, minW: 460, minH: 360 });
    w.body.classList.add("music");
    w.body.innerHTML = `<div class="mu-side"><div class="mu-h"><b>My Music</b><button class="tool txt mu-up">⬆️ Add songs</button></div><div class="mu-list"></div><input type="file" accept="audio/*" multiple hidden class="mu-file"></div>
      <div class="mu-main"><div class="mu-art"><canvas class="mu-vis"></canvas><span>♪</span></div><div class="mu-title">Nothing playing</div><div class="mu-sub">Add songs to your Music folder to get started</div>
        <div class="mu-seek"><span class="mu-t1">0:00</span><input type="range" min="0" max="1000" value="0" class="mu-pos"><span class="mu-t2">0:00</span></div>
        <div class="mu-ctrl"><button class="tool mu-shuf" title="Shuffle">🔀</button><button class="tool mu-prev" title="Previous">⏮</button><button class="mu-play" title="Play">▶</button><button class="tool mu-next" title="Next">⏭</button><button class="tool mu-rep" title="Repeat">🔁</button></div>
        <label class="mu-vol">🔈<input type="range" min="0" max="100" value="${Math.round(player.vol * 100)}">🔊</label></div>`;
    const q = (s) => w.body.querySelector(s);
    const fmt = (t) => isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : "0:00";
    async function refresh() {
      const items = (await FS.list("/Music")).filter((x) => kindOf(x) === "audio");
      const cur = player.list[player.idx];
      player.list = items.map((x) => x.path); player.idx = cur ? player.list.indexOf(cur) : -1;
      const l = q(".mu-list"); l.textContent = "";
      if (!items.length) l.appendChild(el("div", "mu-empty", "No songs yet.<br>Click “Add songs” to upload music files (MP3, WAV, OGG, M4A) from your computer."));
      items.forEach((it, i) => {
        const b = el("button", "mu-item" + (i === player.idx ? " on" : ""), `<span>${i === player.idx && !audio.paused ? "🔊" : String(i + 1).padStart(2, "0")}</span><span>${esc(trackName(it.path))}</span><small>${fmtSize(it.size || 0)}</small>`);
        b.addEventListener("dblclick", () => playIdx(i)); b.addEventListener("click", (e) => { if (e.detail === 1 && player.idx === -1) playIdx(i); });
        b.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([{ label: "Play", act: () => playIdx(i) }, { label: "Move to Recycle Bin", act: () => FS.trash(it.path) }], e.clientX, e.clientY); });
        l.appendChild(b);
      });
      ui();
    }
    function ui() {
      const p = player.list[player.idx];
      q(".mu-title").textContent = p ? trackName(p) : "Nothing playing";
      q(".mu-sub").textContent = p ? `Track ${player.idx + 1} of ${player.list.length}` : player.list.length ? "Double-click a song to play it" : "Add songs to your Music folder to get started";
      q(".mu-play").textContent = audio.paused ? "▶" : "⏸";
      q(".mu-shuf").classList.toggle("on", player.shuffle);
      q(".mu-rep").classList.toggle("on", player.repeat !== "off"); q(".mu-rep").textContent = player.repeat === "one" ? "🔂" : "🔁";
      q(".mu-rep").title = "Repeat: " + player.repeat;
      $$(".mu-item", w.body).forEach((b, i) => { b.classList.toggle("on", i === player.idx); b.firstChild.textContent = i === player.idx && !audio.paused ? "🔊" : String(i + 1).padStart(2, "0"); });
      w.setTitle(p ? trackName(p) + " – Music" : "Music");
    }
    const vis = q(".mu-vis"), vg = vis.getContext("2d"); let raf = 0;
    function draw() {
      raf = requestAnimationFrame(draw);
      if (!w.el.isConnected) return cancelAnimationFrame(raf);
      const pos = q(".mu-pos");
      if (document.activeElement !== pos) pos.value = audio.duration ? Math.round(audio.currentTime / audio.duration * 1000) : 0;
      q(".mu-t1").textContent = fmt(audio.currentTime); q(".mu-t2").textContent = fmt(audio.duration);
      const W = vis.width = vis.clientWidth, H = vis.height = vis.clientHeight; vg.clearRect(0, 0, W, H);
      if (!player.analyser || audio.paused) return;
      const data = new Uint8Array(player.analyser.frequencyBinCount); player.analyser.getByteFrequencyData(data);
      const n = 32, bw = W / n;
      for (let i = 0; i < n; i++) { const v = data[i] / 255, h = v * H * 0.9; vg.fillStyle = `hsla(${300 - i * 6},90%,70%,.85)`; vg.fillRect(i * bw + 2, H - h, bw - 4, h); }
    }
    draw();
    q(".mu-play").addEventListener("click", () => { if (player.idx < 0) return playIdx(0); if (audio.paused) { player.ctx && player.ctx.resume(); audio.play(); } else audio.pause(); });
    q(".mu-next").addEventListener("click", () => playIdx(player.shuffle ? Math.floor(Math.random() * player.list.length) : player.idx + 1));
    q(".mu-prev").addEventListener("click", () => { if (audio.currentTime > 3) audio.currentTime = 0; else playIdx(player.idx - 1); });
    q(".mu-shuf").addEventListener("click", () => { player.shuffle = !player.shuffle; store.set("mShuffle", player.shuffle); ui(); });
    q(".mu-rep").addEventListener("click", () => { player.repeat = { all: "one", one: "off", off: "all" }[player.repeat]; store.set("mRepeat", player.repeat); ui(); });
    q(".mu-pos").addEventListener("input", (e) => { if (audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration; });
    q(".mu-vol input").addEventListener("input", (e) => { player.vol = e.target.value / 100; store.set("mVol", player.vol); applyVol(); });
    const fileIn = q(".mu-file");
    q(".mu-up").addEventListener("click", () => fileIn.click());
    fileIn.addEventListener("change", async () => { await N.uploadFiles(fileIn.files, "/Music"); fileIn.value = ""; });
    const onFs = (e) => { if (e.detail === "/Music" && w.el.isConnected) refresh(); };
    const onMusic = () => { if (w.el.isConnected) ui(); };
    N.bus.addEventListener("fs", onFs); N.bus.addEventListener("music", onMusic);
    w.onKey = (e) => { if (e.key === " " && e.target.tagName !== "INPUT") { e.preventDefault(); q(".mu-play").click(); } };
    w.onClose = () => { audio.pause(); N.bus.removeEventListener("fs", onFs); N.bus.removeEventListener("music", onMusic); cancelAnimationFrame(raf); return true; };
    APPS.music.reuse = async (win, p) => { if (p) { await refresh(); const i = player.list.indexOf(p); if (i >= 0) playIdx(i); } };
    refresh().then(() => { if (path) { const i = player.list.indexOf(path); if (i >= 0) playIdx(i); } });
    return w;
  } };

  /* =====================================================================
     WEATHER (Open-Meteo: free, no key)
     ===================================================================== */
  const WXC = (code, day = true) => {
    if (code === 0) return [day ? "☀️" : "🌙", "Clear"]; if (code === 1) return [day ? "🌤️" : "🌙", "Mostly clear"]; if (code === 2) return ["⛅", "Partly cloudy"]; if (code === 3) return ["☁️", "Cloudy"];
    if (code === 45 || code === 48) return ["🌫️", "Foggy"]; if (code >= 51 && code <= 57) return ["🌦️", "Drizzle"]; if (code >= 61 && code <= 67) return ["🌧️", "Rain"]; if (code >= 71 && code <= 77) return ["🌨️", "Snow"];
    if (code >= 80 && code <= 82) return ["🌦️", "Showers"]; if (code === 85 || code === 86) return ["🌨️", "Snow showers"]; if (code >= 95) return ["⛈️", "Thunderstorms"]; return ["🌡️", "—"];
  };
  if (!S.wx) S.wx = null; if (!S.units) S.units = "f";
  let wxCache = store.get("wxcache", null), wxPending = null;
  async function weather(force) {
    if (!S.wx) return null;
    const key = S.wx.lat + "," + S.wx.lon + S.units;
    if (!force && wxCache && wxCache.key === key && Date.now() - wxCache.at < 15 * 60000) return wxCache.data;
    if (wxPending) return wxPending;
    wxPending = (async () => {
      try {
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${S.wx.lat}&longitude=${S.wx.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=${S.units === "c" ? "celsius" : "fahrenheit"}&wind_speed_unit=${S.units === "c" ? "kmh" : "mph"}&timezone=auto&forecast_days=7`;
        const r = await fetch(u); if (!r.ok) throw 0; const data = await r.json();
        wxCache = { key, at: Date.now(), data }; store.set("wxcache", wxCache); N.emit("weather"); return data;
      } catch { return null; } finally { wxPending = null; }
    })();
    return wxPending;
  }
  async function findCity(name) {
    const r = await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=" + encodeURIComponent(name));
    const j = await r.json(); const c = j.results && j.results[0]; if (!c) return null;
    return { name: c.name + (c.admin1 ? ", " + c.admin1 : c.country ? ", " + c.country : ""), lat: c.latitude, lon: c.longitude };
  }
  APPS.weather = { name: "Weather", icon: I.weather, single: true, open() {
    const w = openWindow({ app: "weather", title: "Weather", icon: I.weather, w: 720, h: 560, minW: 420, minH: 380 });
    w.body.classList.add("weatherapp");
    w.body.innerHTML = `<form class="wx-search"><input class="txt" placeholder="Search for a city" spellcheck="false"><button class="btn primary">Search</button><button type="button" class="btn wx-geo">📍 My location</button><select class="txt wx-units"><option value="f">°F</option><option value="c">°C</option></select></form><div class="wx-body"></div>`;
    const body = w.body.querySelector(".wx-body"), units = w.body.querySelector(".wx-units"); units.value = S.units;
    async function draw(force) {
      if (!S.wx) { body.innerHTML = `<div class="wx-empty"><div style="font-size:64px">🌤️</div><p>Search for your city above to see the weather.</p></div>`; return; }
      body.innerHTML = `<div class="wx-empty">Loading weather for ${esc(S.wx.name)}…</div>`;
      const d = await weather(force);
      if (!d) { body.innerHTML = `<div class="wx-empty"><p>Couldn't get the weather right now. Check your internet and try again.</p><button class="btn wx-retry">Try again</button></div>`; body.querySelector(".wx-retry").addEventListener("click", () => draw(true)); return; }
      const c = d.current, [ic, txt] = WXC(c.weather_code, c.is_day), deg = "°";
      const nowH = d.hourly.time.findIndex((t) => new Date(t) >= new Date(Date.now() - 3600000));
      const hours = d.hourly.time.slice(nowH, nowH + 12).map((t, i) => { const j = nowH + i; return `<div><small>${i ? new Date(t).toLocaleTimeString([], { hour: "numeric" }) : "Now"}</small><span>${WXC(d.hourly.weather_code[j], d.hourly.is_day[j])[0]}</span><b>${Math.round(d.hourly.temperature_2m[j])}${deg}</b></div>`; }).join("");
      const lo = Math.min(...d.daily.temperature_2m_min), hi = Math.max(...d.daily.temperature_2m_max);
      const days = d.daily.time.map((t, i) => { const a = d.daily.temperature_2m_min[i], b = d.daily.temperature_2m_max[i]; return `<div class="wx-day"><span>${i ? new Date(t + "T12:00").toLocaleDateString([], { weekday: "short" }) : "Today"}</span><span class="wx-di">${WXC(d.daily.weather_code[i])[0]}</span><small>💧${d.daily.precipitation_probability_max[i] ?? 0}%</small><span class="wx-lo">${Math.round(a)}${deg}</span><div class="wx-bar"><i style="left:${(a - lo) / (hi - lo || 1) * 100}%;right:${100 - (b - lo) / (hi - lo || 1) * 100}%"></i></div><span>${Math.round(b)}${deg}</span></div>`; }).join("");
      body.innerHTML = `<div class="wx-now"><div class="wx-ic">${ic}</div><div><div class="wx-temp">${Math.round(c.temperature_2m)}${deg}${S.units.toUpperCase()}</div><div class="wx-txt">${txt}</div><div class="wx-place">📍 ${esc(S.wx.name)}</div></div>
          <div class="wx-facts"><div>Feels like <b>${Math.round(c.apparent_temperature)}${deg}</b></div><div>Humidity <b>${c.relative_humidity_2m}%</b></div><div>Wind <b>${Math.round(c.wind_speed_10m)} ${S.units === "c" ? "km/h" : "mph"}</b></div><div>High / low <b>${Math.round(d.daily.temperature_2m_max[0])}° / ${Math.round(d.daily.temperature_2m_min[0])}°</b></div></div></div>
        <h4>Next 12 hours</h4><div class="wx-hours">${hours}</div><h4>7-day forecast</h4><div class="wx-days">${days}</div><p class="wx-credit">Weather data by Open-Meteo.com</p>`;
    }
    w.body.querySelector(".wx-search").addEventListener("submit", async (e) => { e.preventDefault(); const v = e.target[0].value.trim(); if (!v) return; body.innerHTML = `<div class="wx-empty">Searching…</div>`; try { const c = await findCity(v); if (!c) { body.innerHTML = `<div class="wx-empty">Couldn't find “${esc(v)}”. Try another spelling.</div>`; return; } S.wx = c; save(); e.target[0].value = ""; draw(true); } catch { body.innerHTML = `<div class="wx-empty">Couldn't reach the weather service.</div>`; } });
    w.body.querySelector(".wx-geo").addEventListener("click", () => { if (!navigator.geolocation) return toast("Location isn't available"); navigator.geolocation.getCurrentPosition((p) => { S.wx = { name: "My location", lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }; save(); draw(true); }, () => toast("Location was blocked. Search for your city instead."), { timeout: 10000 }); });
    units.addEventListener("change", () => { S.units = units.value; save(); draw(true); });
    draw();
    return w;
  } };

  /* =====================================================================
     CALENDAR with reminders
     ===================================================================== */
  let events = store.get("events", []);
  const saveEvents = () => { store.set("events", events); N.emit("events"); };
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  setInterval(() => {
    const now = Date.now(); let changed = false;
    for (const ev of events) { if (ev.remind && ev.time && !ev.done) { const at = new Date(ev.date + "T" + ev.time).getTime(); if (now >= at && now - at < 6 * 3600000) { ev.done = true; changed = true; notify("📅 " + ev.title, `It's ${timeStr(new Date(at))}${ev.note ? " · " + ev.note : ""}`, { app: "calendar" }); N.beep(2); } } }
    if (changed) saveEvents();
  }, 15000);
  APPS.calendar = { name: "Calendar", icon: I.calendar, single: true, open() {
    const w = openWindow({ app: "calendar", title: "Calendar", icon: I.calendar, w: 860, h: 560, minW: 520, minH: 400 });
    w.body.classList.add("calapp");
    let view = new Date(); view.setDate(1); let sel = ymd(new Date());
    w.body.innerHTML = `<div class="cal-main"><div class="cal-head"><button class="tool" data-m="-1">◀</button><b class="cal-title"></b><button class="tool" data-m="1">▶</button><button class="btn cal-today">Today</button></div><div class="cal-dow">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<span>${d}</span>`).join("")}</div><div class="cal-grid"></div></div>
      <div class="cal-side"><h3 class="cal-seltitle"></h3><div class="cal-evs"></div><form class="cal-add"><input class="txt" placeholder="New event, e.g. Soccer practice" maxlength="60" required><div><input type="time" class="txt"><label><input type="checkbox" checked> Remind me</label></div><button class="btn primary">Add event</button></form><p class="cal-note">Reminders pop up while Nova OS is open.</p></div>`;
    const q = (s) => w.body.querySelector(s);
    function draw() {
      q(".cal-title").textContent = view.toLocaleDateString([], { month: "long", year: "numeric" });
      const g = q(".cal-grid"); g.textContent = "";
      const first = new Date(view), startDay = first.getDay(), today = ymd(new Date());
      const start = new Date(first); start.setDate(1 - startDay);
      for (let i = 0; i < 42; i++) {
        const d = new Date(start); d.setDate(start.getDate() + i); const k = ymd(d);
        const evs = events.filter((e) => e.date === k).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
        const c = el("button", "cal-day" + (d.getMonth() !== view.getMonth() ? " other" : "") + (k === today ? " today" : "") + (k === sel ? " sel" : ""), `<span class="cal-n">${d.getDate()}</span>${evs.slice(0, 2).map((e) => `<span class="cal-ev">${e.time ? e.time.replace(/^0/, "") + " " : ""}${esc(e.title)}</span>`).join("")}${evs.length > 2 ? `<span class="cal-more">+${evs.length - 2} more</span>` : ""}`);
        c.addEventListener("click", () => { sel = k; draw(); }); g.appendChild(c);
      }
      const sd = new Date(sel + "T12:00"); q(".cal-seltitle").textContent = sd.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
      const list = q(".cal-evs"); list.textContent = "";
      const evs = events.filter((e) => e.date === sel).sort((a, b) => (a.time || "").localeCompare(b.time || ""));
      if (!evs.length) list.appendChild(el("div", "cal-empty", "Nothing planned"));
      for (const e of evs) { const r = el("div", "cal-item", `<span>${e.time ? timeStr(new Date(sel + "T" + e.time)) : "All day"}</span><b>${esc(e.title)}</b>${e.remind && e.time ? "<i title='Reminder on'>🔔</i>" : ""}<button class="tool" title="Delete">${I.close}</button>`); r.querySelector("button").addEventListener("click", () => { events = events.filter((x) => x !== e); saveEvents(); draw(); }); list.appendChild(r); }
    }
    w.body.addEventListener("click", (e) => { const m = e.target.closest("[data-m]"); if (m) { view.setMonth(view.getMonth() + +m.dataset.m); draw(); } });
    q(".cal-today").addEventListener("click", () => { view = new Date(); view.setDate(1); sel = ymd(new Date()); draw(); });
    q(".cal-add").addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; events.push({ id: Math.random().toString(36).slice(2), date: sel, title: f[0].value.trim(), time: f[1].value, remind: f[2].checked && !!f[1].value, done: false }); saveEvents(); f[0].value = ""; f[1].value = ""; draw(); toast("Event added"); });
    w.onKey = (e) => { if (e.target.tagName === "INPUT") return; if (e.key === "ArrowLeft") { view.setMonth(view.getMonth() - 1); draw(); } if (e.key === "ArrowRight") { view.setMonth(view.getMonth() + 1); draw(); } };
    draw(); return w;
  } };

  /* =====================================================================
     STICKY NOTES + TASK MANAGER
     ===================================================================== */
  APPS.notes = { name: "Sticky Notes", icon: I.notes, open() { N.addWidget("note"); toast("New sticky note added to your desktop. Drag it anywhere!"); return null; } };

  APPS.taskmgr = { name: "Task Manager", icon: I.taskmgr, single: true, open() {
    const w = openWindow({ app: "taskmgr", title: "Task Manager", icon: I.taskmgr, w: 640, h: 480, minW: 420, minH: 320 });
    w.body.classList.add("taskmgr");
    w.body.innerHTML = `<div class="ck-tabs"><button data-t="proc" class="on">Apps</button><button data-t="perf">Performance</button></div><div class="tm-page"></div>`;
    const page = w.body.querySelector(".tm-page"); let tab = "proc", iv = 0;
    const base = { browser: 160, games: 210, chat: 45, music: 38, paint: 52 };
    const memFor = (win) => (base[win.app] || 22) + (win.id.charCodeAt(0) % 9);
    const cpuHist = Array(60).fill(0); let lagT = performance.now(), busy = 0;
    const lagIv = setInterval(() => { const now = performance.now(), lag = Math.max(0, now - lagT - 100); lagT = now; busy = Math.min(100, Math.round(lag / 1.2 + 2 + Math.random() * 3)); }, 100);
    function draw() {
      if (tab === "proc") {
        page.innerHTML = `<div class="tm-row tm-head"><span>App</span><span>Status</span><span>Memory</span><span></span></div>` +
          N.wins.map((x) => `<div class="tm-row" data-id="${x.id}"><span class="tm-name">${x.icon}<span>${esc(x.title)}</span></span><span>${x.min ? "Minimized" : "Running"}</span><span>≈${memFor(x)} MB</span><span><button class="btn tm-go">Switch</button><button class="btn danger tm-end">End task</button></span></div>`).join("") +
          `<p class="tm-foot">${N.wins.length} app${N.wins.length === 1 ? "" : "s"} running</p>`;
        $$(".tm-row[data-id]", page).forEach((r) => {
          const x = N.wins.find((o) => o.id === r.dataset.id);
          r.querySelector(".tm-go").addEventListener("click", () => N.focusWin(x));
          r.querySelector(".tm-end").addEventListener("click", () => { N.closeWin(x, true); setTimeout(draw, 150); });
        });
      } else {
        if (!page.querySelector("canvas")) page.innerHTML = `<div class="tm-perf"><div><h4>Activity</h4><canvas class="tm-cv"></canvas><div class="tm-big"></div></div><div class="tm-stats"></div></div>`;
        cpuHist.push(busy); cpuHist.shift();
        const cvs = page.querySelector("canvas"), c = cvs.getContext("2d"), W = cvs.width = cvs.clientWidth, H = cvs.height = cvs.clientHeight;
        c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(127,127,127,.25)"; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, H * i / 4); c.lineTo(W, H * i / 4); c.stroke(); }
        c.beginPath(); cpuHist.forEach((v, i) => { const x = i / 59 * W, y = H - v / 100 * H; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.strokeStyle = "#2f6bff"; c.lineWidth = 2; c.stroke();
        c.lineTo(W, H); c.lineTo(0, H); c.fillStyle = "rgba(47,107,255,.15)"; c.fill();
        page.querySelector(".tm-big").textContent = busy + "% busy";
        const mem = performance.memory ? fmtSize(performance.memory.usedJSHeapSize) : "not available in this browser";
        FS.usage().then((u) => { const st = page.querySelector(".tm-stats"); if (st) st.innerHTML = `<div><small>Apps running</small><b>${N.wins.length}</b></div><div><small>Page memory</small><b>${mem}</b></div><div><small>Files stored</small><b>${fmtSize(u)}</b></div><div><small>Up time</small><b>${Math.floor(performance.now() / 60000)} min</b></div><div><small>Screen</small><b>${screen.width} × ${screen.height}</b></div><div><small>CPU threads</small><b>${navigator.hardwareConcurrency || "?"}</b></div>`; });
      }
    }
    w.body.querySelector(".ck-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (!b) return; tab = b.dataset.t; $$(".ck-tabs button", w.body).forEach((x) => x.classList.toggle("on", x === b)); page.textContent = ""; draw(); });
    iv = setInterval(() => { if (tab === "perf" || !page.querySelector(":hover")) draw(); }, 1000);
    w.onClose = () => { clearInterval(iv); clearInterval(lagIv); return true; };
    draw(); return w;
  } };

  /* =====================================================================
     CHAT WITH FRIENDS (Supabase Realtime: broadcast + presence, no database)
     ===================================================================== */
  const SUPA = Object.assign({ url: "https://zgkcyahphwwujvjwxgtr.supabase.co", key: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpna2N5YWhwaHd3dWp2and4Z3RyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNTI2NTYsImV4cCI6MjExMTgyODY1Nn0.KJYtgBZR1jddW1hTLhujMQxA8X9PBvJk-da03mkvqPE" }, store.get("supa", {}));
  let supa = null;
  const client = () => { if (supa) return supa; if (!window.supabase || !window.supabase.createClient) throw new Error("Chat couldn't load. Refresh and try again."); supa = window.supabase.createClient(SUPA.url, SUPA.key, { auth: { persistSession: false, autoRefreshToken: false }, realtime: Object.assign({ params: { eventsPerSecond: 10 } }, SUPA.vsn ? { vsn: SUPA.vsn } : {}) }); return supa; };
  const myId = store.get("chatId", null) || (() => { const id = Math.random().toString(36).slice(2, 10); store.set("chatId", id); return id; })();
  const CODE_CH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const newCode = () => Array.from({ length: 6 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join("");
  let rooms = store.get("chatRooms", []);
  const saveRooms = () => store.set("chatRooms", rooms);
  const EMOJI = ["😀", "😂", "😍", "😎", "🤔", "😭", "😡", "👍", "👎", "🎉", "🔥", "❤️", "💯", "🙏", "👋", "🎮", "⚽", "🍕", "🐶", "🚀"];
  APPS.chat = { name: "Chat", icon: I.chat, single: true, open() {
    const w = openWindow({ app: "chat", title: "Chat", icon: I.chat, w: 820, h: 560, minW: 480, minH: 360 });
    w.body.classList.add("chatapp");
    w.body.innerHTML = `<div class="ch-side"><div class="ch-me"><span class="avatar">${esc(S.avatar)}</span><b>${esc(S.user)}</b></div>
        <div class="ch-actions"><button class="btn primary ch-new">＋ New room</button><form class="ch-join"><input class="txt" placeholder="Room code" maxlength="6" spellcheck="false"><button class="btn">Join</button></form></div>
        <div class="ch-rooms"></div><p class="ch-safe">🛡️ Only share room codes with friends you know in real life. Never share your address, school or passwords.</p></div>
      <div class="ch-main"><div class="ch-top"><div><b class="ch-name">No room open</b><small class="ch-online"></small></div><div class="ch-topbtns"></div></div>
        <div class="ch-msgs"><div class="ch-hello"><div style="font-size:54px">💬</div><h3>Chat with your friends</h3><p>Make a new room and send the code to a friend, or join a room with a code they gave you. Everyone needs to open Nova OS on your Nova link.</p></div></div>
        <div class="ch-typing"></div>
        <form class="ch-send" hidden><button type="button" class="tool ch-emo" title="Emoji">😊</button><input class="txt" placeholder="Type a message" maxlength="500" spellcheck="true"><button class="btn primary">Send</button></form>
        <div class="ch-emojis" hidden>${EMOJI.map((e) => `<button type="button">${e}</button>`).join("")}</div></div>`;
    const q = (s) => w.body.querySelector(s);
    let ch = null, room = null, msgs = [], typers = {}, lastSend = 0, lastTyping = 0, online = [];
    const histKey = (c) => "chat:" + c;
    function drawRooms() {
      const l = q(".ch-rooms"); l.textContent = "";
      if (!rooms.length) l.appendChild(el("div", "ch-empty", "No rooms yet"));
      for (const r of rooms) {
        const b = el("button", "ch-room" + (room && room.code === r.code ? " on" : ""), `<span class="ch-rav" style="background:hsl(${[...r.code].reduce((a, c) => a + c.charCodeAt(0), 0) * 37 % 360} 60% 50%)">${esc((r.name || r.code)[0].toUpperCase())}</span><span><b>${esc(r.name || "Room " + r.code)}</b><small>${r.code}${r.unread ? ` · <i>${r.unread} new</i>` : ""}</small></span>`);
        b.addEventListener("click", () => openRoom(r));
        b.addEventListener("contextmenu", (e) => { e.preventDefault(); menu([{ label: "Rename room", act: async () => { const n = await ask("Room name (only you see this):", r.name || "", "Rename"); if (n != null) { r.name = n.trim().slice(0, 30); saveRooms(); drawRooms(); if (room === r) header(); } } }, { label: "Copy room code", act: () => copy(r.code) }, { label: "Clear my chat history", act: () => { store.set(histKey(r.code), []); if (room === r) { msgs = []; drawMsgs(); } } }, "-", { label: "Leave room", act: () => { rooms = rooms.filter((x) => x !== r); saveRooms(); if (room === r) closeRoom(); drawRooms(); } }], e.clientX, e.clientY); });
        l.appendChild(b);
      }
    }
    function copy(t) { navigator.clipboard.writeText(t).then(() => toast("Copied " + t), () => toast("Room code: " + t)); }
    function header() {
      q(".ch-name").textContent = room ? (room.name || "Room " + room.code) : "No room open";
      q(".ch-online").textContent = room ? (online.length ? `${online.length} online: ${online.map((o) => o.name).join(", ")}` : "Connecting…") : "";
      q(".ch-topbtns").innerHTML = room ? `<button class="btn ch-code" title="Copy code">Code: <b>${room.code}</b> 📋</button>` : "";
      q(".ch-code")?.addEventListener("click", () => copy(room.code));
    }
    function drawMsgs() {
      const box = q(".ch-msgs"); box.textContent = "";
      if (!msgs.length) box.appendChild(el("div", "ch-hello", `<div style="font-size:42px">👋</div><p>No messages yet. Say hi!<br>Send your friend the code <b>${room.code}</b> so they can join.</p>`));
      let lastDay = "";
      for (const m of msgs) {
        const day = new Date(m.t).toDateString(); if (day !== lastDay) { box.appendChild(el("div", "ch-day", new Date(m.t).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }))); lastDay = day; }
        const mine = m.uid === myId;
        if (m.sys) { box.appendChild(el("div", "ch-sys", esc(m.text))); continue; }
        box.appendChild(el("div", "ch-msg" + (mine ? " me" : ""), `${mine ? "" : `<span class="avatar">${esc(m.av || "🙂")}</span>`}<div class="ch-bub">${mine ? "" : `<b>${esc(m.name)}</b>`}<span>${esc(m.text)}</span><small>${timeStr(new Date(m.t))}</small></div>`));
      }
      box.scrollTop = box.scrollHeight;
    }
    function addMsg(m, quiet) {
      if (!m || !m.id || msgs.some((x) => x.id === m.id)) return false;
      msgs.push(m); msgs.sort((a, b) => a.t - b.t); if (msgs.length > 300) msgs = msgs.slice(-300);
      store.set(histKey(room.code), msgs);
      if (!quiet) drawMsgs();
      return true;
    }
    function closeRoom() { if (ch) { try { client().removeChannel(ch); } catch { /* ignore */ } } ch = null; room = null; online = []; header(); q(".ch-send").hidden = true; q(".ch-msgs").innerHTML = `<div class="ch-hello"><div style="font-size:54px">💬</div><h3>Pick a room</h3></div>`; }
    async function openRoom(r) {
      if (room && room.code === r.code) return;
      closeRoom(); room = r; r.unread = 0; saveRooms(); drawRooms();
      msgs = store.get(histKey(r.code), []); drawMsgs(); header(); q(".ch-send").hidden = false; q(".ch-send input").focus();
      let c; try { c = client(); } catch (e) { q(".ch-online").textContent = "⚠️ " + e.message; return; }
      ch = c.channel("novaos-chat-" + r.code, { config: { broadcast: { self: false }, presence: { key: myId } } });
      ch.on("broadcast", { event: "msg" }, ({ payload }) => {
        if (addMsg(payload) && (N.focused !== w || w.min)) notify("💬 " + payload.name, payload.text.slice(0, 120), { app: "chat" });
        delete typers[payload.uid]; drawTyping();
      });
      ch.on("broadcast", { event: "typing" }, ({ payload }) => { typers[payload.uid] = { name: payload.name, t: Date.now() }; drawTyping(); });
      ch.on("broadcast", { event: "hist-req" }, ({ payload }) => { if (payload.uid === myId || !msgs.length) return; setTimeout(() => ch && ch.send({ type: "broadcast", event: "hist-res", payload: { to: payload.uid, msgs: msgs.filter((m) => !m.sys).slice(-40) } }), 150 + Math.random() * 600); });
      ch.on("broadcast", { event: "hist-res" }, ({ payload }) => { if (payload.to !== myId || !Array.isArray(payload.msgs)) return; let added = 0; for (const m of payload.msgs) if (m && typeof m.text === "string" && addMsg(m, true)) added++; if (added) drawMsgs(); });
      ch.on("presence", { event: "sync" }, () => {
        const st = ch.presenceState(); const before = online.map((o) => o.uid).join();
        online = Object.values(st).map((arr) => arr[0]).filter(Boolean);
        header();
        if (before && before !== online.map((o) => o.uid).join()) { /* someone joined/left: header shows it */ }
      });
      ch.subscribe(async (status) => {
        if (status === "SUBSCRIBED") { await ch.track({ uid: myId, name: S.user, av: S.avatar, at: Date.now() }); ch.send({ type: "broadcast", event: "hist-req", payload: { uid: myId } }); }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") q(".ch-online").textContent = "⚠️ Couldn't connect to chat. Check your internet.";
      });
    }
    function drawTyping() {
      const now = Date.now(); const names = Object.entries(typers).filter(([, v]) => now - v.t < 3500).map(([, v]) => v.name);
      q(".ch-typing").textContent = names.length ? `${names.join(", ")} ${names.length > 1 ? "are" : "is"} typing…` : "";
    }
    setInterval(() => { if (w.el.isConnected) drawTyping(); }, 1000);
    q(".ch-new").addEventListener("click", async () => {
      const name = await ask("Name your room (only you see this name):", "My room", "New chat room"); if (name == null) return;
      const r = { code: newCode(), name: name.trim().slice(0, 30) }; rooms.unshift(r); saveRooms(); openRoom(r);
      toast(`Room made! Send your friend the code ${r.code}`);
    });
    q(".ch-join").addEventListener("submit", (e) => {
      e.preventDefault(); const code = e.target[0].value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length !== 6) return toast("Room codes have 6 letters and numbers");
      let r = rooms.find((x) => x.code === code); if (!r) { r = { code, name: "" }; rooms.unshift(r); saveRooms(); }
      e.target[0].value = ""; openRoom(r);
    });
    const input = q(".ch-send input");
    q(".ch-send").addEventListener("submit", (e) => {
      e.preventDefault(); const text = input.value.trim(); if (!text || !room) return;
      if (Date.now() - lastSend < 400) return; lastSend = Date.now();
      const m = { id: myId + Date.now().toString(36), uid: myId, name: S.user, av: S.avatar, text: text.slice(0, 500), t: Date.now() };
      addMsg(m); input.value = ""; q(".ch-emojis").hidden = true; lastTyping = 0;
      if (ch) ch.send({ type: "broadcast", event: "msg", payload: m });
    });
    input.addEventListener("input", () => { if (ch && Date.now() - lastTyping > 2000) { lastTyping = Date.now(); ch.send({ type: "broadcast", event: "typing", payload: { uid: myId, name: S.user } }); } });
    q(".ch-emo").addEventListener("click", () => { q(".ch-emojis").hidden = !q(".ch-emojis").hidden; });
    q(".ch-emojis").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { input.value += b.textContent; input.focus(); } });
    w.onFocus = () => { if (room) { room.unread = 0; saveRooms(); } };
    w.onClose = () => { closeRoom(); return true; };
    drawRooms();
    if (rooms[0]) openRoom(rooms[0]);
    return w;
  } };

  /* =====================================================================
     DESKTOP WIDGETS
     ===================================================================== */
  N.widgetTypes.clock = { name: "clock", w: 170, h: 196, render(box) {
    box.innerHTML = `<canvas class="wc-cv" width="300" height="300"></canvas><div class="wc-time"></div><div class="wc-date"></div>`;
    const cv = box.querySelector("canvas"), g = cv.getContext("2d");
    const tick = () => {
      const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      g.clearRect(0, 0, 300, 300); g.save(); g.translate(150, 150);
      g.beginPath(); g.arc(0, 0, 138, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.88)"; g.fill(); g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.12)"; g.stroke();
      for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * Math.PI / 30); g.beginPath(); g.moveTo(0, -126); g.lineTo(0, i % 5 ? -120 : -108); g.lineWidth = i % 5 ? 2 : 6; g.strokeStyle = "#333"; g.stroke(); g.restore(); }
      const hand = (a, len, wdt, col) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 16); g.lineTo(0, -len); g.lineWidth = wdt; g.lineCap = "round"; g.strokeStyle = col; g.stroke(); g.restore(); };
      hand(h * Math.PI / 6, 70, 11, "#1d2433"); hand(m * Math.PI / 30, 102, 7, "#1d2433"); hand(s * Math.PI / 30, 112, 3, "#e8336d");
      g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fillStyle = "#e8336d"; g.fill(); g.restore();
      box.querySelector(".wc-time").textContent = timeStr(d); box.querySelector(".wc-date").textContent = d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    };
    tick(); const iv = setInterval(tick, 250);
    box.addEventListener("dblclick", () => launch("clock"));
    return () => clearInterval(iv);
  } };
  N.widgetTypes.weather = { name: "weather", w: 230, h: 120, render(box) {
    const draw = async () => {
      if (!S.wx) { box.innerHTML = `<div class="ww-set">🌤️<span>Double-click to set up weather</span></div>`; return; }
      const d = await weather();
      if (!d) { box.innerHTML = `<div class="ww-set">🌡️<span>${esc(S.wx.name)}<br>Weather unavailable</span></div>`; return; }
      const [ic, txt] = WXC(d.current.weather_code, d.current.is_day);
      box.innerHTML = `<div class="ww"><span class="ww-ic">${ic}</span><div><b>${Math.round(d.current.temperature_2m)}°</b><span>${txt}</span><small>📍 ${esc(S.wx.name)}</small><small>H ${Math.round(d.daily.temperature_2m_max[0])}° · L ${Math.round(d.daily.temperature_2m_min[0])}°</small></div></div>`;
    };
    draw(); const iv = setInterval(draw, 10 * 60000); const off = () => draw(); N.bus.addEventListener("weather", off);
    box.addEventListener("dblclick", () => launch("weather"));
    return () => { clearInterval(iv); N.bus.removeEventListener("weather", off); };
  } };
  N.widgetTypes.calendar = { name: "calendar", w: 230, h: 214, render(box) {
    const draw = () => {
      const d = new Date(), first = new Date(d.getFullYear(), d.getMonth(), 1), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      const evDays = new Set(events.filter((e) => e.date.startsWith(ymd(d).slice(0, 7))).map((e) => +e.date.slice(8)));
      let cells = ""; for (let i = 0; i < first.getDay(); i++) cells += "<span></span>";
      for (let i = 1; i <= days; i++) cells += `<span class="${i === d.getDate() ? "t" : ""} ${evDays.has(i) ? "e" : ""}">${i}</span>`;
      const next = events.filter((e) => e.date >= ymd(d)).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")))[0];
      box.innerHTML = `<div class="wk-h">${d.toLocaleDateString([], { month: "long", year: "numeric" })}</div><div class="wk-g">${["S", "M", "T", "W", "T", "F", "S"].map((x) => `<b>${x}</b>`).join("")}${cells}</div><div class="wk-next">${next ? `Next: ${esc(next.title)} · ${new Date(next.date + "T12:00").toLocaleDateString([], { month: "short", day: "numeric" })}` : "No upcoming events"}</div>`;
    };
    draw(); const off = () => draw(); N.bus.addEventListener("events", off); const iv = setInterval(draw, 60000);
    box.addEventListener("dblclick", () => launch("calendar"));
    return () => { N.bus.removeEventListener("events", off); clearInterval(iv); };
  } };
  const NOTE_COLORS = { yellow: "#fff3a3", pink: "#ffc6dd", green: "#c8f5c0", blue: "#c3e4ff", purple: "#e1d1ff" };
  N.widgetTypes.note = { name: "sticky note", w: 210, h: 200, resizable: true, render(body, wd, saveW, box) {
    wd.color = wd.color || "yellow";
    box.style.background = NOTE_COLORS[wd.color];
    body.innerHTML = `<div class="wn-bar">${Object.entries(NOTE_COLORS).map(([k, c]) => `<button class="wn-c ${wd.color === k ? "on" : ""}" data-c="${k}" style="background:${c}" title="${k}"></button>`).join("")}</div><textarea class="wn-text" placeholder="Write a note…" spellcheck="true"></textarea>`;
    const ta = body.querySelector("textarea"); ta.value = wd.text || "";
    let t = 0; ta.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { wd.text = ta.value; saveW(); }, 400); });
    body.querySelector(".wn-bar").addEventListener("click", (e) => { const b = e.target.closest("[data-c]"); if (!b) return; wd.color = b.dataset.c; box.style.background = NOTE_COLORS[wd.color]; $$(".wn-c", body).forEach((x) => x.classList.toggle("on", x === b)); saveW(); });
    if (!wd.text) setTimeout(() => ta.focus(), 50);
    return () => clearTimeout(t);
  } };

  // shared with os-more.js and the terminal
  N.weather = weather; N.wxText = (c) => WXC(c)[1]; N.wxIcon = (c, d) => WXC(c, d)[0];
  N.music = { audio, player, playIdx, trackName };

  // show widgets now if the desktop is already up (e.g. this file loaded after sign-in)
  if (N.widgets) N.renderWidgets();
})();
