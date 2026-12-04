/* ================= Nova OS 1.2: games, accessories & system extras ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, save, FS, APPS, I, el, $, $$, esc, store, launch, openWindow, toast, notify, timeStr, fileDialog, ask, menu, on } = N;
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const best = (key, val, lower) => { const k = "best:" + key, old = store.get(k, null); if (val == null) return old; if (old == null || (lower ? val < old : val > old)) { store.set(k, val); return true; } return false; };
  const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  /* ---------------- icons ---------------- */
  const ic = (bg, inner) => `<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="${bg}"/>${inner}</svg>`;
  Object.assign(I, {
    arcade: ic("#2b1a6b", '<rect x="12" y="14" width="24" height="16" rx="3" fill="#00f3ff"/><circle cx="18" cy="36" r="3" fill="#ff2bd6"/><circle cx="30" cy="36" r="3" fill="#ffe14d"/><path d="M18 20l4 2-4 2z" fill="#2b1a6b"/>'),
    minesweeper: ic("#c9d3e0", '<circle cx="24" cy="25" r="10" fill="#1d2433"/><path d="M24 11v6M24 33v6M10 25h6M32 25h6M14 15l4 4M30 31l4 4M34 15l-4 4M18 31l-4 4" stroke="#1d2433" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="21" r="3" fill="#fff"/>'),
    solitaire: ic("#17803d", '<rect x="11" y="12" width="17" height="24" rx="2.5" fill="#fff" transform="rotate(-10 19 24)"/><rect x="20" y="12" width="17" height="24" rx="2.5" fill="#fff" stroke="#ccc"/><text x="28.5" y="30" text-anchor="middle" font-size="13" font-family="Arial" fill="#e0243a">♥</text>'),
    snake: ic("#14532d", '<path d="M12 32h10v-10h10v-6h4" fill="none" stroke="#4ade80" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35" cy="16" r="1.4" fill="#14532d"/><circle cx="16" cy="16" r="3" fill="#f87171"/>'),
    g2048: ic("#edc22e", '<text x="24" y="30" text-anchor="middle" font-size="14" font-weight="800" font-family="Arial" fill="#fff">2048</text>'),
    tictactoe: ic("#fff", '<path d="M19 10v28M29 10v28M10 19h28M10 29h28" stroke="#9aa7b8" stroke-width="2"/><path d="M11 11l6 6M17 11l-6 6" stroke="#e8336d" stroke-width="2.6" stroke-linecap="round"/><circle cx="34" cy="34" r="3.5" fill="none" stroke="#2f6bff" stroke-width="2.6"/><circle cx="24" cy="24" r="3.5" fill="none" stroke="#2f6bff" stroke-width="2.6"/>'),
    memory: ic("#7c3aed", '<rect x="10" y="10" width="12" height="12" rx="2" fill="#fff"/><rect x="26" y="10" width="12" height="12" rx="2" fill="#c4b5fd"/><rect x="10" y="26" width="12" height="12" rx="2" fill="#c4b5fd"/><rect x="26" y="26" width="12" height="12" rx="2" fill="#fff"/><text x="16" y="20" text-anchor="middle" font-size="9">⭐</text><text x="32" y="36" text-anchor="middle" font-size="9">⭐</text>'),
    breakout: ic("#111827", '<rect x="9" y="11" width="9" height="4" fill="#f87171"/><rect x="20" y="11" width="9" height="4" fill="#fbbf24"/><rect x="31" y="11" width="9" height="4" fill="#34d399"/><rect x="14" y="18" width="9" height="4" fill="#60a5fa"/><rect x="25" y="18" width="9" height="4" fill="#a78bfa"/><circle cx="26" cy="30" r="2.5" fill="#fff"/><rect x="16" y="36" width="16" height="3" rx="1.5" fill="#fff"/>'),
    sudoku: ic("#fff", '<path d="M10 10h28v28H10zM19.3 10v28M28.6 10v28M10 19.3h28M10 28.6h28" fill="none" stroke="#1d2433" stroke-width="1.6"/><text x="14.6" y="17.4" text-anchor="middle" font-size="7" font-family="Arial" fill="#2f6bff">5</text><text x="24" y="26.6" text-anchor="middle" font-size="7" font-family="Arial">3</text><text x="33.3" y="36" text-anchor="middle" font-size="7" font-family="Arial" fill="#2f6bff">9</text>'),
    flap: ic("#38bdf8", '<rect x="30" y="4" width="8" height="14" fill="#22c55e"/><rect x="30" y="30" width="8" height="14" fill="#22c55e"/><circle cx="19" cy="24" r="6" fill="#facc15"/><circle cx="21" cy="22" r="1.4" fill="#1d2433"/><path d="M24 24l4 1-4 1z" fill="#f97316"/>'),
    code: ic("#1e1e2e", '<path d="M18 16l-7 8 7 8M30 16l7 8-7 8" fill="none" stroke="#89b4fa" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 13l-4 22" stroke="#f38ba8" stroke-width="3" stroke-linecap="round"/>'),
    todo: ic("#2563eb", '<rect x="12" y="12" width="7" height="7" rx="1.5" fill="#fff"/><path d="M13.5 15.5l1.6 1.6 3-3" fill="none" stroke="#2563eb" stroke-width="1.8"/><rect x="12" y="23" width="7" height="7" rx="1.5" fill="#fff"/><path d="M23 15.5h13M23 26.5h13M23 36h9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><rect x="12" y="32.5" width="7" height="7" rx="1.5" fill="none" stroke="#fff" stroke-width="1.6"/>'),
    piano: ic("#1f2937", '<rect x="9" y="13" width="30" height="22" rx="2" fill="#fff"/><path d="M15 13v22M21 13v22M27 13v22M33 13v22" stroke="#9aa7b8" stroke-width="1"/><rect x="13" y="13" width="4" height="13" fill="#111"/><rect x="19" y="13" width="4" height="13" fill="#111"/><rect x="31" y="13" width="4" height="13" fill="#111"/>'),
    camera: ic("#334155", '<rect x="9" y="16" width="30" height="20" rx="4" fill="#e2e8f0"/><rect x="18" y="12" width="12" height="6" rx="2" fill="#e2e8f0"/><circle cx="24" cy="26" r="6.5" fill="#334155"/><circle cx="24" cy="26" r="3.5" fill="#60a5fa"/>'),
    recorder: ic("#dc2626", '<rect x="19" y="10" width="10" height="18" rx="5" fill="#fff"/><path d="M14 24a10 10 0 0 0 20 0M24 34v5M19 39h10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
    converter: ic("#0d9488", '<path d="M13 18h20l-5-5M35 30H15l5 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    passgen: ic("#f59e0b", '<rect x="12" y="21" width="24" height="16" rx="3" fill="#fff"/><path d="M17 21v-4a7 7 0 0 1 14 0v4" fill="none" stroke="#fff" stroke-width="3"/><text x="24" y="33" text-anchor="middle" font-size="8" font-weight="700" font-family="monospace" fill="#b45309">***</text>'),
    typing: ic("#4f46e5", '<rect x="8" y="16" width="32" height="18" rx="3" fill="#fff"/><g fill="#4f46e5"><rect x="11" y="19" width="4" height="3" rx=".6"/><rect x="17" y="19" width="4" height="3" rx=".6"/><rect x="23" y="19" width="4" height="3" rx=".6"/><rect x="29" y="19" width="4" height="3" rx=".6"/><rect x="14" y="24" width="4" height="3" rx=".6"/><rect x="20" y="24" width="4" height="3" rx=".6"/><rect x="26" y="24" width="4" height="3" rx=".6"/><rect x="16" y="29" width="16" height="2.6" rx=".6"/></g>'),
    narrator: ic("#0891b2", '<path d="M12 20v8h6l7 6V14l-7 6z" fill="#fff"/><path d="M29 18a8 8 0 0 1 0 12M33 14a13 13 0 0 1 0 20" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
    charmap: ic("#db2777", '<text x="16" y="22" text-anchor="middle" font-size="11">😀</text><text x="32" y="22" text-anchor="middle" font-size="11" fill="#fff" font-family="Arial">Ω</text><text x="16" y="38" text-anchor="middle" font-size="11" fill="#fff" font-family="Arial">★</text><text x="32" y="38" text-anchor="middle" font-size="11">🎉</text>'),
    video: ic("#7a5cff", '<rect x="9" y="14" width="30" height="20" rx="3" fill="#fff"/><path d="M21 19v10l9-5z" fill="#7a5cff"/>'),
    run: ic("#475569", '<rect x="9" y="13" width="30" height="22" rx="3" fill="#f1f5f9"/><rect x="9" y="13" width="30" height="5" rx="2" fill="#2f6bff"/><path d="M14 27h14" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/><path d="M30 24l4 3-4 3" fill="none" stroke="#475569" stroke-width="2.2" stroke-linecap="round"/>'),
    shortcuts: ic("#64748b", '<rect x="9" y="17" width="13" height="13" rx="3" fill="#fff"/><rect x="26" y="17" width="13" height="13" rx="3" fill="#fff"/><text x="15.5" y="27" text-anchor="middle" font-size="7.5" font-weight="700" font-family="Arial" fill="#475569">Ctrl</text><text x="32.5" y="27" text-anchor="middle" font-size="9" font-weight="700" font-family="Arial" fill="#475569">K</text>'),
  });
  const G = "Games", A = "Accessories";

  /* =====================================================================
     ARCADE (launcher for the built-in games)
     ===================================================================== */
  const GAME_IDS = ["minesweeper", "solitaire", "snake", "g2048", "tictactoe", "memory", "breakout", "sudoku", "flap"];
  APPS.arcade = { name: "Arcade", icon: I.arcade, single: true, open() {
    const w = openWindow({ app: "arcade", title: "Arcade", icon: I.arcade, w: 720, h: 520, minW: 380, minH: 300 });
    w.body.classList.add("arcade");
    const draw = () => {
      w.body.innerHTML = `<div class="ar-head"><b>🕹️ Arcade</b><span>Classic games that run right here in Nova OS. Want more? Open Neon Mini Games!</span></div><div class="ar-grid">${GAME_IDS.map((id) => { const a = APPS[id]; const b = best(id); return `<button class="ar-tile" data-g="${id}">${a.icon}<b>${esc(a.name)}</b><small>${b != null ? "Best: " + esc(a.fmtBest ? a.fmtBest(b) : b) : "Not played yet"}</small></button>`; }).join("")}
        <button class="ar-tile" data-g="games">${I.games}<b>Neon Mini Games</b><small>87 more games</small></button></div>`;
      $$(".ar-tile", w.body).forEach((b) => b.addEventListener("click", () => launch(b.dataset.g)));
    };
    w.onFocus = draw; draw(); return w;
  } };

  /* ---- Minesweeper ---- */
  APPS.minesweeper = { name: "Minesweeper", icon: I.minesweeper, group: G, fmtBest: (v) => v + "s", open() {
    const LV = { easy: [9, 9, 10], medium: [16, 16, 40], hard: [16, 30, 99] };
    let lv = store.get("msLevel", "easy");
    const w = openWindow({ app: "minesweeper", title: "Minesweeper", icon: I.minesweeper, w: 420, h: 520, minW: 300, minH: 360 });
    w.body.classList.add("mines");
    let R, C, M, cells, started, over, flags, t0, iv, revealed;
    function setup() {
      [R, C, M] = LV[lv]; cells = Array.from({ length: R * C }, () => ({ m: false, n: 0, open: false, flag: false })); started = false; over = false; flags = 0; revealed = 0; clearInterval(iv); t0 = 0;
      w.body.innerHTML = `<div class="ms-top"><select class="txt ms-lv">${Object.keys(LV).map((k) => `<option ${k === lv ? "selected" : ""}>${k}</option>`).join("")}</select><span class="ms-count">💣 ${M}</span><button class="ms-face" title="New game">🙂</button><span class="ms-time">⏱ 0</span></div><div class="ms-board" style="grid-template-columns:repeat(${C},var(--ms))"></div><div class="ms-help">Click to dig · Right-click to flag · Click a number to clear around it</div>`;
      const sz = lv === "hard" ? 26 : lv === "medium" ? 28 : 34; w.body.style.setProperty("--ms", sz + "px");
      const needW = C * sz + 40, needH = R * sz + 130; if (!w.max) { w.el.style.width = Math.min(innerWidth - 20, Math.max(needW, 300)) + "px"; w.el.style.height = Math.min(innerHeight - 70, needH + 40) + "px"; }
      const board = w.body.querySelector(".ms-board");
      cells.forEach((c, i) => { const b = el("button", "ms-c"); b.dataset.i = i; board.appendChild(b); });
      board.addEventListener("click", (e) => { const b = e.target.closest(".ms-c"); if (b) clickCell(+b.dataset.i); });
      board.addEventListener("contextmenu", (e) => { e.preventDefault(); const b = e.target.closest(".ms-c"); if (b) flag(+b.dataset.i); });
      w.body.querySelector(".ms-face").addEventListener("click", setup);
      w.body.querySelector(".ms-lv").addEventListener("change", (e) => { lv = e.target.value; store.set("msLevel", lv); setup(); });
    }
    const nb = (i) => { const r = Math.floor(i / C), c = i % C, out = []; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < R && cc >= 0 && cc < C) out.push(rr * C + cc); } return out; };
    function plant(safe) {
      const avoid = new Set([safe, ...nb(safe)]); let n = 0;
      while (n < M) { const i = rnd(R * C); if (avoid.has(i) || cells[i].m) continue; cells[i].m = true; n++; }
      cells.forEach((c, i) => { c.n = nb(i).filter((j) => cells[j].m).length; });
      started = true; t0 = Date.now(); iv = setInterval(() => { const t = w.body.querySelector(".ms-time"); if (t) t.textContent = "⏱ " + Math.floor((Date.now() - t0) / 1000); }, 250);
    }
    function paint(i) {
      const c = cells[i], b = w.body.querySelectorAll(".ms-c")[i]; if (!b) return;
      b.className = "ms-c" + (c.open ? " open" : "") + (c.flag ? " flag" : "") + (c.open && c.m ? " boom" : "");
      b.textContent = c.open ? (c.m ? "💣" : c.n || "") : c.flag ? "🚩" : "";
      if (c.open && !c.m && c.n) b.dataset.n = c.n; else delete b.dataset.n;
    }
    function open(i) {
      const stack = [i];
      while (stack.length) { const j = stack.pop(), c = cells[j]; if (c.open || c.flag) continue; c.open = true; revealed++; paint(j); if (!c.m && c.n === 0) nb(j).forEach((k) => { if (!cells[k].open) stack.push(k); }); }
    }
    function clickCell(i) {
      if (over) return; const c = cells[i];
      if (!started) plant(i);
      if (c.flag) return;
      if (c.open) { if (c.n && nb(i).filter((j) => cells[j].flag).length === c.n) nb(i).forEach((j) => { if (!cells[j].flag && !cells[j].open) { if (cells[j].m) return lose(j); open(j); } }); }
      else { if (c.m) return lose(i); open(i); }
      if (!over && revealed === R * C - M) win();
    }
    function flag(i) { if (over || cells[i].open) return; cells[i].flag = !cells[i].flag; flags += cells[i].flag ? 1 : -1; paint(i); w.body.querySelector(".ms-count").textContent = "💣 " + (M - flags); }
    function lose(i) { over = true; clearInterval(iv); cells.forEach((c, j) => { if (c.m) { c.open = true; paint(j); } }); w.body.querySelectorAll(".ms-c")[i].classList.add("hit"); w.body.querySelector(".ms-face").textContent = "😵"; N.sound("error"); }
    function win() { over = true; clearInterval(iv); const t = Math.floor((Date.now() - t0) / 1000); w.body.querySelector(".ms-face").textContent = "😎"; const nb2 = best("minesweeper:" + lv, t, true); if (lv === "easy" || nb2) best("minesweeper", t, true); toast(`You cleared the field in ${t} seconds!${nb2 ? " New best! 🏆" : ""}`, "💣 Minesweeper"); N.sound("start"); }
    w.onClose = () => { clearInterval(iv); return true; };
    setup(); return w;
  } };

  /* ---- Solitaire (Klondike, draw 1) ---- */
  const SUITS = ["♠", "♥", "♦", "♣"], RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  APPS.solitaire = { name: "Solitaire", icon: I.solitaire, group: G, fmtBest: (v) => fmtT(v), open() {
    const w = openWindow({ app: "solitaire", title: "Solitaire", icon: I.solitaire, w: 820, h: 600, minW: 520, minH: 420 });
    w.body.classList.add("soli");
    let st, sel = null, undo = [], moves = 0, t0 = 0, iv = 0, won = false;
    const red = (c) => c.s === 1 || c.s === 2;
    function deal() {
      const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ s: Math.floor(i / 13), r: i % 13, up: false })));
      st = { stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []] };
      for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) st.tab[j].push(deck.pop());
      st.tab.forEach((p) => (p[p.length - 1].up = true)); st.stock = deck; sel = null; undo = []; moves = 0; won = false; t0 = 0; clearInterval(iv);
      draw();
    }
    const snap = () => { undo.push(JSON.stringify(st)); if (undo.length > 200) undo.shift(); };
    const startClock = () => { if (!t0) { t0 = Date.now(); iv = setInterval(() => { const t = w.body.querySelector(".so-time"); if (t) t.textContent = fmtT((Date.now() - t0) / 1000); }, 500); } };
    function canFound(card, fi) { const f = st.found[fi]; return f.length ? f[f.length - 1].s === card.s && f[f.length - 1].r === card.r - 1 : card.r === 0; }
    function canTab(card, ti) { const p = st.tab[ti]; if (!p.length) return card.r === 12; const top = p[p.length - 1]; return top.up && red(top) !== red(card) && top.r === card.r + 1; }
    function take(src) { // returns array of cards (removed) for a selection
      if (src.p === "waste") return [st.waste.pop()];
      if (src.p === "found") return [st.found[src.i].pop()];
      return st.tab[src.i].splice(src.k);
    }
    function cardsAt(src) { return src.p === "waste" ? st.waste.slice(-1) : src.p === "found" ? st.found[src.i].slice(-1) : st.tab[src.i].slice(src.k); }
    function tryMove(src, dst) {
      const cards = cardsAt(src); if (!cards.length) return false;
      if (dst.p === "found") { if (cards.length !== 1 || !canFound(cards[0], dst.i)) return false; }
      else if (dst.p === "tab") { if (src.p === "tab" && src.i === dst.i) return false; if (!canTab(cards[0], dst.i)) return false; }
      else return false;
      snap(); startClock(); const moved = take(src);
      (dst.p === "found" ? st.found[dst.i] : st.tab[dst.i]).push(...moved);
      if (src.p === "tab") { const p = st.tab[src.i]; if (p.length && !p[p.length - 1].up) p[p.length - 1].up = true; }
      moves++; return true;
    }
    function autoFound(src) { const cards = cardsAt(src); if (cards.length !== 1) return false; for (let f = 0; f < 4; f++) if (tryMove(src, { p: "found", i: f })) return true; return false; }
    function stockClick() {
      snap(); startClock();
      if (st.stock.length) { const c = st.stock.pop(); c.up = true; st.waste.push(c); }
      else { st.stock = st.waste.reverse().map((c) => ({ ...c, up: false })); st.waste = []; }
      sel = null; moves++; draw();
    }
    function checkWin() { if (!won && st.found.every((f) => f.length === 13)) { won = true; clearInterval(iv); const t = Math.round((Date.now() - t0) / 1000); const nb2 = best("solitaire", t, true); toast(`You won in ${fmtT(t)} with ${moves} moves!${nb2 ? " New best! 🏆" : ""}`, "🃏 Solitaire"); N.sound("start"); celebrate(); } }
    function celebrate() { const box = w.body.querySelector(".so-board"); for (let i = 0; i < 40; i++) { const c = el("div", "so-confetti"); c.style.left = rnd(100) + "%"; c.style.background = `hsl(${rnd(360)},90%,60%)`; c.style.animationDelay = Math.random() * 1.5 + "s"; box.appendChild(c); } }
    const cardHtml = (c, extra = "") => c.up ? `<div class="so-card ${red(c) ? "red" : ""} ${extra}"><span class="tl">${RANKS[c.r]}<br>${SUITS[c.s]}</span><span class="mid">${SUITS[c.s]}</span><span class="br">${RANKS[c.r]}<br>${SUITS[c.s]}</span></div>` : `<div class="so-card back ${extra}"></div>`;
    function draw() {
      const W = w.body.clientWidth || 800, cw = Math.max(48, Math.min(96, (W - 60) / 7.4)), gap = (W - cw * 7) / 8;
      w.body.style.setProperty("--cw", cw + "px"); w.body.style.setProperty("--gap", gap + "px");
      const isSel = (p, i, k) => sel && sel.p === p && sel.i === i && (p !== "tab" || k >= sel.k);
      let h = `<div class="so-bar"><button class="tool txt" data-a="new">🆕 New game</button><button class="tool txt" data-a="undo">↶ Undo</button><button class="tool txt" data-a="auto">⚡ Auto-finish</button><span>Moves: ${moves}</span><span class="so-time">${t0 ? fmtT((Date.now() - t0) / 1000) : "0:00"}</span></div><div class="so-board"><div class="so-row">`;
      h += `<div class="so-pile so-stock" data-p="stock">${st.stock.length ? `<div class="so-card back"></div>` : `<div class="so-empty">↻</div>`}</div>`;
      h += `<div class="so-pile" data-p="waste" data-i="0">${st.waste.length ? cardHtml(st.waste[st.waste.length - 1], isSel("waste", 0) ? "sel" : "") : `<div class="so-empty"></div>`}</div><div class="so-pile so-spacer"></div>`;
      st.found.forEach((f, i) => { h += `<div class="so-pile" data-p="found" data-i="${i}">${f.length ? cardHtml(f[f.length - 1], isSel("found", i) ? "sel" : "") : `<div class="so-empty">${SUITS[i]}</div>`}</div>`; });
      h += `</div><div class="so-row so-tabs">`;
      st.tab.forEach((p, i) => { h += `<div class="so-pile so-col" data-p="tab" data-i="${i}">${p.length ? p.map((c, k) => `<div class="so-slot" data-k="${k}" style="top:${p.slice(0, k).reduce((t, x) => t + (x.up ? 0.3 : 0.14), 0)}em">${cardHtml(c, isSel("tab", i, k) ? "sel" : "")}</div>`).join("") : `<div class="so-empty">K</div>`}</div>`; });
      h += `</div></div>`;
      w.body.innerHTML = h;
      checkWin();
    }
    w.body.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]");
      if (a) { if (a.dataset.a === "new") deal(); if (a.dataset.a === "undo" && undo.length) { st = JSON.parse(undo.pop()); sel = null; moves++; draw(); } if (a.dataset.a === "auto") { let did = true; while (did) { did = false; if (st.waste.length && autoFound({ p: "waste", i: 0 })) did = true; for (let i = 0; i < 7; i++) { const p = st.tab[i]; if (p.length && autoFound({ p: "tab", i, k: p.length - 1 })) did = true; } } sel = null; draw(); } return; }
      const pile = e.target.closest(".so-pile"); if (!pile || won) return;
      const p = pile.dataset.p, i = +pile.dataset.i;
      if (p === "stock") return stockClick();
      const slot = e.target.closest(".so-slot"); const k = slot ? +slot.dataset.k : null;
      if (sel) {
        const dst = { p, i };
        if (tryMove(sel, dst)) { sel = null; draw(); return; }
        if (sel.p === p && sel.i === i && (p !== "tab" || sel.k === k)) { sel = null; draw(); return; }
      }
      // pick something up
      if (p === "waste" && st.waste.length) sel = { p, i: 0 };
      else if (p === "found" && st.found[i].length) sel = { p, i };
      else if (p === "tab" && k != null && st.tab[i][k] && st.tab[i][k].up) sel = { p, i, k };
      else sel = null;
      draw();
    });
    w.body.addEventListener("dblclick", (e) => {
      const pile = e.target.closest(".so-pile"); if (!pile) return; const p = pile.dataset.p, i = +pile.dataset.i;
      let src = null; if (p === "waste" && st.waste.length) src = { p, i: 0 }; if (p === "tab" && st.tab[i].length) src = { p, i, k: st.tab[i].length - 1 };
      if (src && autoFound(src)) { sel = null; draw(); }
    });
    w.onResize = () => draw();
    w.onClose = () => { clearInterval(iv); return true; };
    deal(); return w;
  } };

  /* ---- Snake ---- */
  APPS.snake = { name: "Snake", icon: I.snake, group: G, open() {
    const w = openWindow({ app: "snake", title: "Snake", icon: I.snake, w: 460, h: 540, resizable: false });
    w.body.classList.add("snakeg");
    w.body.innerHTML = `<div class="sg-top"><span class="sg-score">Score: 0</span><span>Best: ${best("snake") || 0}</span></div><canvas width="400" height="400"></canvas><div class="sg-msg">Press an arrow key or WASD to start</div>`;
    const cv = w.body.querySelector("canvas"), g = cv.getContext("2d"), N2 = 20, S2 = 20;
    let snake, dir, nextDir, food, score, iv = 0, alive = false, speed;
    const place = () => { do food = { x: rnd(N2), y: rnd(N2) }; while (snake.some((p) => p.x === food.x && p.y === food.y)); };
    function reset() { snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }]; dir = { x: 1, y: 0 }; nextDir = dir; score = 0; speed = 120; place(); paint(); }
    function paint() {
      g.fillStyle = "#0f2b1a"; g.fillRect(0, 0, 400, 400);
      for (let x = 0; x < N2; x++) for (let y = 0; y < N2; y++) if ((x + y) % 2) { g.fillStyle = "#12331f"; g.fillRect(x * S2, y * S2, S2, S2); }
      g.font = "16px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("🍎", food.x * S2 + 10, food.y * S2 + 11);
      snake.forEach((p, i) => { g.fillStyle = i ? `hsl(140,70%,${55 - Math.min(25, i)}%)` : "#86efac"; g.beginPath(); g.roundRect(p.x * S2 + 1, p.y * S2 + 1, S2 - 2, S2 - 2, 5); g.fill(); });
      w.body.querySelector(".sg-score").textContent = "Score: " + score;
    }
    function step() {
      dir = nextDir; const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (h.x < 0 || h.y < 0 || h.x >= N2 || h.y >= N2 || snake.some((p) => p.x === h.x && p.y === h.y)) return die();
      snake.unshift(h);
      if (h.x === food.x && h.y === food.y) { score += 10; N.sound("tick"); place(); if (speed > 60) { speed -= 3; clearInterval(iv); iv = setInterval(step, speed); } } else snake.pop();
      paint();
    }
    function die() { alive = false; clearInterval(iv); const nb2 = best("snake", score); w.body.querySelector(".sg-msg").textContent = `Game over! Score ${score}${nb2 ? " · New best! 🏆" : ""} — press Space to play again`; N.sound("error"); }
    w.onKey = (e) => {
      const m = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (m) { e.preventDefault(); if (m[0] !== -dir.x || m[1] !== -dir.y) nextDir = { x: m[0], y: m[1] }; if (!alive) { if (!snake || score || snake.length !== 3) reset(); alive = true; w.body.querySelector(".sg-msg").textContent = "Eat the apples, don't hit the walls!"; clearInterval(iv); iv = setInterval(step, speed); } }
      if (e.key === " " && !alive) { e.preventDefault(); reset(); alive = true; clearInterval(iv); iv = setInterval(step, speed); w.body.querySelector(".sg-msg").textContent = "Go!"; }
      if (e.key === "p" && alive) { clearInterval(iv); alive = false; w.body.querySelector(".sg-msg").textContent = "Paused — press an arrow key to keep going"; }
    };
    w.onClose = () => { clearInterval(iv); return true; };
    reset(); return w;
  } };

  /* ---- 2048 ---- */
  APPS.g2048 = { name: "2048", icon: I.g2048, group: G, open() {
    const w = openWindow({ app: "g2048", title: "2048", icon: I.g2048, w: 420, h: 540, resizable: false });
    w.body.classList.add("g2048");
    let b, score, done;
    function reset() { b = Array(16).fill(0); score = 0; done = false; add(); add(); draw(); }
    function add() { const e = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (e.length) b[e[rnd(e.length)]] = Math.random() < 0.9 ? 2 : 4; }
    function slide(row) { const a = row.filter(Boolean); for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; score += a[i]; a.splice(i + 1, 1); } while (a.length < 4) a.push(0); return a; }
    function move(d) {
      if (done) return; const old = b.join();
      for (let k = 0; k < 4; k++) {
        const idx = [0, 1, 2, 3].map((j) => d === "L" ? k * 4 + j : d === "R" ? k * 4 + 3 - j : d === "U" ? j * 4 + k : (3 - j) * 4 + k);
        const out = slide(idx.map((i) => b[i])); idx.forEach((i, j) => (b[i] = out[j]));
      }
      if (b.join() !== old) { add(); draw(); if (b.includes(2048) && !w.won) { w.won = true; toast("You made 2048! 🎉 Keep going for a bigger tile.", "2048"); N.sound("start"); } if (!canMove()) { done = true; best("g2048", score); draw(); N.sound("error"); } }
    }
    function canMove() { if (b.includes(0)) return true; for (let i = 0; i < 16; i++) { if (i % 4 < 3 && b[i] === b[i + 1]) return true; if (i < 12 && b[i] === b[i + 4]) return true; } return false; }
    function draw() {
      best("g2048", score);
      w.body.innerHTML = `<div class="g2-top"><div class="g2-box"><small>SCORE</small><b>${score}</b></div><div class="g2-box"><small>BEST</small><b>${best("g2048") || 0}</b></div><button class="btn" data-a="new">New game</button></div><div class="g2-grid">${b.map((v) => `<div class="g2-t v${Math.min(v, 4096)}">${v || ""}</div>`).join("")}${done ? `<div class="g2-over"><b>Game over!</b><button class="btn primary" data-a="new">Try again</button></div>` : ""}</div><p class="g2-help">Use the arrow keys (or swipe) to slide the tiles. Matching numbers join together!</p>`;
      $$("[data-a='new']", w.body).forEach((x) => x.addEventListener("click", reset));
    }
    w.onKey = (e) => { const d = { ArrowLeft: "L", ArrowRight: "R", ArrowUp: "U", ArrowDown: "D", a: "L", d: "R", w: "U", s: "D" }[e.key]; if (d) { e.preventDefault(); move(d); } };
    let sx = 0, sy = 0; w.body.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; });
    w.body.addEventListener("pointerup", (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U"); });
    reset(); return w;
  } };

  /* ---- Tic-Tac-Toe ---- */
  APPS.tictactoe = { name: "Tic-Tac-Toe", icon: I.tictactoe, group: G, open() {
    const w = openWindow({ app: "tictactoe", title: "Tic-Tac-Toe", icon: I.tictactoe, w: 380, h: 520, resizable: false });
    w.body.classList.add("ttt");
    let b, turn, over, mode = store.get("tttMode", "easy"), tally = store.get("tttTally", { x: 0, o: 0, d: 0 });
    const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const winner = (bb) => { for (const [a, c, d] of LINES) if (bb[a] && bb[a] === bb[c] && bb[a] === bb[d]) return { p: bb[a], line: [a, c, d] }; return bb.every(Boolean) ? { p: "draw" } : null; };
    function minimax(bb, me) { const wv = winner(bb); if (wv) return { s: wv.p === "O" ? 10 : wv.p === "X" ? -10 : 0 }; let bestM = null; for (let i = 0; i < 9; i++) if (!bb[i]) { bb[i] = me; const r = minimax(bb, me === "O" ? "X" : "O").s; bb[i] = null; if (!bestM || (me === "O" ? r > bestM.s : r < bestM.s)) bestM = { s: r, i }; } return bestM; }
    function reset() { b = Array(9).fill(null); turn = "X"; over = false; draw(); }
    function play(i) {
      if (over || b[i] || (mode !== "2p" && turn === "O")) return; b[i] = turn; turn = turn === "X" ? "O" : "X"; draw(); check();
      if (!over && mode !== "2p" && turn === "O") setTimeout(() => { const empty = b.map((v, j) => (v ? -1 : j)).filter((j) => j >= 0); const j = mode === "hard" || (mode === "medium" && Math.random() < 0.7) ? minimax(b.slice(), "O").i : empty[rnd(empty.length)]; b[j] = "O"; turn = "X"; draw(); check(); }, 350);
    }
    function check() { const wv = winner(b); if (!wv) return; over = true; if (wv.p === "draw") tally.d++; else tally[wv.p.toLowerCase()]++; store.set("tttTally", tally); draw(wv); }
    function draw(wv) {
      const msg = wv ? (wv.p === "draw" ? "It's a draw! 🤝" : mode === "2p" ? `${wv.p} wins! 🎉` : wv.p === "X" ? "You win! 🎉" : "Computer wins! 🤖") : mode === "2p" ? `${turn}'s turn` : turn === "X" ? "Your turn (X)" : "Computer is thinking…";
      w.body.innerHTML = `<div class="ttt-top"><select class="txt">${[["easy", "vs Computer: Easy"], ["medium", "vs Computer: Medium"], ["hard", "vs Computer: Unbeatable"], ["2p", "2 players"]].map(([k, n]) => `<option value="${k}" ${k === mode ? "selected" : ""}>${n}</option>`).join("")}</select><button class="btn" data-a="new">New game</button></div>
        <div class="ttt-msg">${msg}</div><div class="ttt-grid">${b.map((v, i) => `<button class="ttt-c ${v || ""} ${wv && wv.line && wv.line.includes(i) ? "win" : ""}" data-i="${i}">${v === "X" ? "✕" : v === "O" ? "◯" : ""}</button>`).join("")}</div>
        <div class="ttt-tally"><span>✕ ${mode === "2p" ? "X" : "You"}: ${tally.x}</span><span>Draws: ${tally.d}</span><span>◯ ${mode === "2p" ? "O" : "CPU"}: ${tally.o}</span></div>`;
      w.body.querySelector("select").addEventListener("change", (e) => { mode = e.target.value; store.set("tttMode", mode); reset(); });
      w.body.querySelector("[data-a='new']").addEventListener("click", reset);
      $$(".ttt-c", w.body).forEach((c) => c.addEventListener("click", () => play(+c.dataset.i)));
    }
    w.onKey = (e) => { const n = +e.key; if (n >= 1 && n <= 9) play(n - 1); };
    reset(); return w;
  } };

  /* ---- Memory Match ---- */
  APPS.memory = { name: "Memory Match", icon: I.memory, group: G, fmtBest: (v) => v + " moves", open() {
    const w = openWindow({ app: "memory", title: "Memory Match", icon: I.memory, w: 480, h: 560, resizable: false });
    w.body.classList.add("memg");
    const SETS = { Animals: "🐶🐱🦊🐼🐸🐵🦁🐙🦄🐢", Food: "🍕🍔🍩🍪🍉🍓🌮🍣🍿🧁", Space: "🚀🌍🌙⭐☄️🪐👽🛸🌟🔭" };
    let theme = store.get("memTheme", "Animals"), cards, open2, moves, matched, lock, t0, iv;
    function reset() {
      const em = [...SETS[theme]].filter((c) => c.trim() && c !== "️").slice(0, 8);
      cards = shuffle([...em, ...em].map((e, i) => ({ e, id: i, up: false, done: false }))); open2 = []; moves = 0; matched = 0; lock = false; t0 = 0; clearInterval(iv); draw();
    }
    function draw() {
      w.body.innerHTML = `<div class="mm-top"><select class="txt">${Object.keys(SETS).map((k) => `<option ${k === theme ? "selected" : ""}>${k}</option>`).join("")}</select><span>Moves: ${moves}</span><span class="mm-t">⏱ ${t0 ? Math.floor((Date.now() - t0) / 1000) : 0}s</span><button class="btn" data-a="new">New game</button></div><div class="mm-grid">${cards.map((c, i) => `<button class="mm-c ${c.up || c.done ? "up" : ""} ${c.done ? "done" : ""}" data-i="${i}"><span>${c.e}</span></button>`).join("")}</div><p class="mm-best">Best: ${best("memory") != null ? best("memory") + " moves" : "—"}</p>`;
      w.body.querySelector("select").addEventListener("change", (e) => { theme = e.target.value; store.set("memTheme", theme); reset(); });
      w.body.querySelector("[data-a='new']").addEventListener("click", reset);
      $$(".mm-c", w.body).forEach((b) => b.addEventListener("click", () => flip(+b.dataset.i)));
    }
    function flip(i) {
      const c = cards[i]; if (lock || c.up || c.done) return;
      if (!t0) { t0 = Date.now(); iv = setInterval(() => { const t = w.body.querySelector(".mm-t"); if (t) t.textContent = "⏱ " + Math.floor((Date.now() - t0) / 1000) + "s"; }, 500); }
      c.up = true; open2.push(c); draw();
      if (open2.length === 2) {
        moves++; lock = true;
        const [a, b2] = open2;
        setTimeout(() => {
          if (a.e === b2.e) { a.done = b2.done = true; matched++; N.sound("tick"); } else { a.up = b2.up = false; }
          open2 = []; lock = false; draw();
          if (matched === 8) { clearInterval(iv); const nb2 = best("memory", moves, true); toast(`All pairs found in ${moves} moves!${nb2 ? " New best! 🏆" : ""}`, "🧠 Memory Match"); N.sound("start"); }
        }, a.e === b2.e ? 300 : 800);
      }
    }
    w.onClose = () => { clearInterval(iv); return true; };
    reset(); return w;
  } };

  /* ---- Breakout ---- */
  APPS.breakout = { name: "Breakout", icon: I.breakout, group: G, open() {
    const w = openWindow({ app: "breakout", title: "Breakout", icon: I.breakout, w: 520, h: 520, resizable: false });
    w.body.classList.add("brk");
    w.body.innerHTML = `<canvas width="480" height="440"></canvas><div class="brk-msg">Move the mouse or use ← → · Click or press Space to launch</div>`;
    const cv = w.body.querySelector("canvas"), g = cv.getContext("2d"), W = 480, H = 440;
    let px, ball, bricks, lives, score, level, stuck, raf = 0, keys = {};
    const COLORS = ["#f87171", "#fb923c", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa"];
    function build() { bricks = []; const rows = Math.min(6, 3 + level); for (let r = 0; r < rows; r++) for (let c = 0; c < 10; c++) bricks.push({ x: 8 + c * 46.4, y: 40 + r * 20, w: 42, h: 15, c: COLORS[r % 6], hp: r < level - 2 ? 2 : 1 }); }
    function reset(full) { if (full) { lives = 3; score = 0; level = 1; build(); } px = W / 2; stuck = true; ball = { x: px, y: H - 40, vx: 0, vy: 0, r: 6 }; }
    function launchBall() { if (!stuck) return; stuck = false; const sp = 4.2 + level * 0.4, a = (-Math.PI / 2) + (Math.random() - 0.5) * 0.8; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; }
    function frame() {
      raf = requestAnimationFrame(frame); if (!w.el.isConnected) return cancelAnimationFrame(raf);
      if (keys.ArrowLeft) px -= 7; if (keys.ArrowRight) px += 7; px = Math.max(45, Math.min(W - 45, px));
      if (stuck) { ball.x = px; ball.y = H - 32; }
      else {
        ball.x += ball.vx; ball.y += ball.vy;
        if (ball.x < ball.r || ball.x > W - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(W - ball.r, ball.x)); }
        if (ball.y < ball.r) { ball.vy = Math.abs(ball.vy); }
        if (ball.y > H - 30 && ball.y < H - 18 && Math.abs(ball.x - px) < 48 && ball.vy > 0) { const off = (ball.x - px) / 48, sp = Math.hypot(ball.vx, ball.vy); ball.vx = off * sp * 0.9; ball.vy = -Math.sqrt(Math.max(1, sp * sp - ball.vx * ball.vx)); N.sound("tick"); }
        for (const b of bricks) { if (b.hp > 0 && ball.x > b.x - ball.r && ball.x < b.x + b.w + ball.r && ball.y > b.y - ball.r && ball.y < b.y + b.h + ball.r) { b.hp--; score += 10; const fromSide = ball.x < b.x || ball.x > b.x + b.w; if (fromSide) ball.vx *= -1; else ball.vy *= -1; break; } }
        if (ball.y > H + 10) { lives--; if (lives <= 0) { cancelAnimationFrame(raf); raf = 0; best("breakout", score); w.body.querySelector(".brk-msg").textContent = `Game over! Score ${score} · Click to play again`; N.sound("error"); paint(); return; } reset(false); }
        if (bricks.every((b) => b.hp <= 0)) { level++; build(); reset(false); toast(`Level ${level}!`, "🧱 Breakout"); }
      }
      paint();
    }
    function paint() {
      g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H);
      for (const b of bricks) if (b.hp > 0) { g.fillStyle = b.c; g.globalAlpha = b.hp > 1 ? 1 : 0.85; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 3); g.fill(); g.globalAlpha = 1; if (b.hp > 1) { g.strokeStyle = "#fff"; g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); } }
      g.fillStyle = "#e5e7eb"; g.beginPath(); g.roundRect(px - 45, H - 24, 90, 10, 5); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); g.fill();
      g.font = "14px sans-serif"; g.textAlign = "left"; g.fillText(`Score ${score}`, 10, 22); g.textAlign = "center"; g.fillText(`Level ${level}`, W / 2, 22); g.textAlign = "right"; g.fillText("❤️".repeat(Math.max(0, lives)), W - 10, 22);
    }
    cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * W / r.width; });
    cv.addEventListener("click", () => { if (!raf) { reset(true); w.body.querySelector(".brk-msg").textContent = "Break all the bricks!"; raf = requestAnimationFrame(frame); } launchBall(); });
    w.onKey = (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); keys[e.key] = true; } if (e.key === " ") { e.preventDefault(); if (!raf) { reset(true); raf = requestAnimationFrame(frame); } launchBall(); } };
    const ku = (e) => { keys[e.key] = false; }; addEventListener("keyup", ku);
    w.onClose = () => { cancelAnimationFrame(raf); removeEventListener("keyup", ku); return true; };
    reset(true); raf = requestAnimationFrame(frame); return w;
  } };

  /* ---- Sudoku ---- */
  APPS.sudoku = { name: "Sudoku", icon: I.sudoku, group: G, fmtBest: (v) => fmtT(v), open() {
    const w = openWindow({ app: "sudoku", title: "Sudoku", icon: I.sudoku, w: 460, h: 600, resizable: false });
    w.body.classList.add("sdk");
    let sol, puz, cur, given, selI = -1, diff = store.get("sdkDiff", "easy"), t0, iv, mistakes;
    const ok = (g2, i, v) => { const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3; for (let k = 0; k < 9; k++) { if (g2[r * 9 + k] === v || g2[k * 9 + c] === v) return false; const rr = br + Math.floor(k / 3), cc = bc + k % 3; if (g2[rr * 9 + cc] === v) return false; } return true; };
    function fill(g2) { const i = g2.indexOf(0); if (i < 0) return true; for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) { if (ok(g2, i, v)) { g2[i] = v; if (fill(g2)) return true; g2[i] = 0; } } return false; }
    function newGame() {
      sol = Array(81).fill(0); fill(sol); puz = sol.slice();
      const holes = { easy: 38, medium: 47, hard: 54 }[diff]; shuffle([...Array(81).keys()]).slice(0, holes).forEach((i) => (puz[i] = 0));
      cur = puz.slice(); given = puz.map(Boolean); selI = -1; mistakes = 0; clearInterval(iv); t0 = Date.now(); iv = setInterval(() => { const t = w.body.querySelector(".sdk-t"); if (t) t.textContent = "⏱ " + fmtT((Date.now() - t0) / 1000); }, 500); draw();
    }
    function draw() {
      const selV = selI >= 0 ? cur[selI] : 0;
      w.body.innerHTML = `<div class="sdk-top"><select class="txt">${["easy", "medium", "hard"].map((k) => `<option ${k === diff ? "selected" : ""}>${k}</option>`).join("")}</select><span class="sdk-t">⏱ ${fmtT((Date.now() - t0) / 1000)}</span><span>Mistakes: ${mistakes}</span><button class="btn" data-a="new">New</button></div>
        <div class="sdk-grid">${cur.map((v, i) => { const r = Math.floor(i / 9), c = i % 9, s = selI; const peer = s >= 0 && (Math.floor(s / 9) === r || s % 9 === c || (Math.floor(Math.floor(s / 9) / 3) === Math.floor(r / 3) && Math.floor((s % 9) / 3) === Math.floor(c / 3))); const bad = v && !given[i] && v !== sol[i]; return `<button class="sdk-c ${given[i] ? "given" : ""} ${i === s ? "sel" : peer ? "peer" : ""} ${v && v === selV ? "same" : ""} ${bad ? "bad" : ""} ${c % 3 === 2 && c < 8 ? "rb" : ""} ${r % 3 === 2 && r < 8 ? "bb" : ""}" data-i="${i}">${v || ""}</button>`; }).join("")}</div>
        <div class="sdk-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-n="${n}">${n}</button>`).join("")}<button data-n="0" title="Erase">⌫</button><button data-a="hint" title="Hint">💡</button></div>`;
      w.body.querySelector("select").addEventListener("change", (e) => { diff = e.target.value; store.set("sdkDiff", diff); newGame(); });
      w.body.querySelector("[data-a='new']").addEventListener("click", newGame);
      w.body.querySelector("[data-a='hint']").addEventListener("click", () => { const empties = cur.map((v, i) => (v !== sol[i] ? i : -1)).filter((i) => i >= 0); if (!empties.length) return; const i = selI >= 0 && cur[selI] !== sol[selI] ? selI : empties[rnd(empties.length)]; cur[i] = sol[i]; selI = i; draw(); checkDone(); });
      $$(".sdk-c", w.body).forEach((b) => b.addEventListener("click", () => { selI = +b.dataset.i; draw(); }));
      $$("[data-n]", w.body).forEach((b) => b.addEventListener("click", () => put(+b.dataset.n)));
    }
    function put(n) { if (selI < 0 || given[selI]) return; cur[selI] = n; if (n && n !== sol[selI]) { mistakes++; N.sound("error"); } draw(); checkDone(); }
    function checkDone() { if (cur.every((v, i) => v === sol[i])) { clearInterval(iv); const t = Math.round((Date.now() - t0) / 1000); const nb2 = best("sudoku", t, true); toast(`Solved in ${fmtT(t)}!${nb2 ? " New best! 🏆" : ""}`, "🔢 Sudoku"); N.sound("start"); } }
    w.onKey = (e) => {
      if (/^[1-9]$/.test(e.key)) put(+e.key); if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") put(0);
      const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (mv) { e.preventDefault(); selI = selI < 0 ? 0 : Math.max(0, Math.min(80, selI + mv)); draw(); }
    };
    w.onClose = () => { clearInterval(iv); return true; };
    newGame(); return w;
  } };

  /* ---- Nova Flap ---- */
  APPS.flap = { name: "Nova Flap", icon: I.flap, group: G, open() {
    const w = openWindow({ app: "flap", title: "Nova Flap", icon: I.flap, w: 420, h: 600, resizable: false });
    w.body.classList.add("flapg");
    w.body.innerHTML = `<canvas width="380" height="540"></canvas>`;
    const cv = w.body.querySelector("canvas"), g = cv.getContext("2d"), W = 380, H = 540;
    let y, vy, pipes, score, state = "ready", raf = 0, tick = 0, last = 0;
    const reset = () => { y = H / 2; vy = 0; pipes = []; score = 0; tick = 0; };
    const flap = () => { if (state === "over") { if (performance.now() - last < 500) return; reset(); state = "ready"; } if (state === "ready") state = "play"; vy = -6.8; N.sound("tick"); };
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!w.el.isConnected) return cancelAnimationFrame(raf);
      tick++;
      if (state === "play") {
        vy += 0.38; y += vy;
        if (tick % 95 === 0) { const gap = 150, top = 60 + rnd(H - 180 - gap); pipes.push({ x: W, top, gap, passed: false }); }
        for (const p of pipes) { p.x -= 2.4; if (!p.passed && p.x + 60 < 90) { p.passed = true; score++; } if (90 + 14 > p.x && 90 - 14 < p.x + 60 && (y - 12 < p.top || y + 12 > p.top + p.gap)) die(now); }
        pipes = pipes.filter((p) => p.x > -70);
        if (y > H - 50 || y < 0) die(now);
      } else if (state === "ready") y = H / 2 + Math.sin(tick / 15) * 8;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#38bdf8"); sky.addColorStop(1, "#bae6fd"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 4; i++) { const cx = ((i * 140 - tick * 0.4) % (W + 120) + W + 120) % (W + 120) - 60; g.beginPath(); g.ellipse(cx, 70 + i * 40, 40, 14, 0, 0, Math.PI * 2); g.fill(); }
      for (const p of pipes) { g.fillStyle = "#22c55e"; g.fillRect(p.x, 0, 60, p.top); g.fillRect(p.x, p.top + p.gap, 60, H - p.top - p.gap - 40); g.fillStyle = "#16a34a"; g.fillRect(p.x - 4, p.top - 18, 68, 18); g.fillRect(p.x - 4, p.top + p.gap, 68, 18); }
      g.fillStyle = "#a16207"; g.fillRect(0, H - 40, W, 40); g.fillStyle = "#65a30d"; g.fillRect(0, H - 44, W, 6);
      g.save(); g.translate(90, y); g.rotate(Math.max(-0.5, Math.min(1.2, vy / 10))); g.fillStyle = "#facc15"; g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(5, -4, 5, 0, Math.PI * 2); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(6, -4, 2.4, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f97316"; g.beginPath(); g.moveTo(12, 0); g.lineTo(21, 3); g.lineTo(12, 6); g.fill(); g.fillStyle = "#eab308"; g.beginPath(); g.ellipse(-5, 3, 7, 4, Math.sin(tick / 3) * 0.6, 0, Math.PI * 2); g.fill(); g.restore();
      g.fillStyle = "#fff"; g.strokeStyle = "#0c4a6e"; g.lineWidth = 4; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.strokeText(score, W / 2, 70); g.fillText(score, W / 2, 70);
      g.font = "bold 18px sans-serif"; g.lineWidth = 3;
      if (state === "ready") { g.strokeText("Click or press Space to flap", W / 2, H / 2 + 70); g.fillText("Click or press Space to flap", W / 2, H / 2 + 70); }
      if (state === "over") { const t = `Game over! Best: ${best("flap") || 0}`; g.strokeText(t, W / 2, H / 2 - 20); g.fillText(t, W / 2, H / 2 - 20); g.strokeText("Click to try again", W / 2, H / 2 + 14); g.fillText("Click to try again", W / 2, H / 2 + 14); }
    }
    function die(now) { if (state !== "play") return; state = "over"; last = now; best("flap", score); N.sound("error"); }
    cv.addEventListener("pointerdown", (e) => { e.preventDefault(); flap(); });
    w.onKey = (e) => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); flap(); } };
    w.onClose = () => { cancelAnimationFrame(raf); return true; };
    reset(); raf = requestAnimationFrame(frame); return w;
  } };

  /* =====================================================================
     ACCESSORIES
     ===================================================================== */
  /* ---- Code Editor ---- */
  const CODE_START = { html: `<h1>Hello! 👋</h1>\n<p>Edit the code on the left and watch this change.</p>\n<button id="btn">Click me</button>`, css: `body {\n  font-family: system-ui, sans-serif;\n  padding: 20px;\n  background: linear-gradient(135deg, #e0f2ff, #f5e1ff);\n}\nh1 { color: #6d28d9; }\nbutton { padding: 10px 18px; border-radius: 8px; border: 0; background: #6d28d9; color: white; }`, js: `document.getElementById("btn").addEventListener("click", () => {\n  console.log("Button clicked!");\n  alert("You clicked the button 🎉");\n});` };
  APPS.code = { name: "Code Editor", icon: I.code, group: A, open(path) {
    const w = openWindow({ app: "code", title: "Code Editor", icon: I.code, w: 1000, h: 640, minW: 560, minH: 380 });
    w.body.classList.add("codeapp");
    let doc = store.get("codeDraft", CODE_START), tab = "html", file = null, auto = true, rt = 0;
    w.body.innerHTML = `<div class="ce-bar"><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><span class="sep"></span><button class="btn primary ce-run" data-a="run">▶ Run</button><label class="ce-auto"><input type="checkbox" checked> Auto-run</label><span class="sep"></span><select class="txt ce-tpl"><option value="">Templates…</option><option value="hello">Hello page</option><option value="game">Click game</option><option value="anim">Bouncing ball</option></select></div>
      <div class="ce-main"><div class="ce-left"><div class="ce-tabs"><button data-t="html" class="on">HTML</button><button data-t="css">CSS</button><button data-t="js">JavaScript</button></div><textarea class="ce-ed" spellcheck="false"></textarea></div>
      <div class="ce-right"><iframe class="ce-out" sandbox="allow-scripts allow-modals" title="Preview"></iframe><div class="ce-con"><b>Console</b><div class="ce-log"></div></div></div></div>`;
    const ed = w.body.querySelector(".ce-ed"), out = w.body.querySelector(".ce-out"), log = w.body.querySelector(".ce-log");
    const TPL = {
      hello: CODE_START,
      game: { html: `<h1>Click the target! 🎯</h1>\n<p>Score: <b id="s">0</b></p>\n<div id="t"></div>`, css: `body{font-family:system-ui;text-align:center;background:#0f172a;color:#fff;height:100vh;margin:0;overflow:hidden}\n#t{position:absolute;width:50px;height:50px;border-radius:50%;background:radial-gradient(#f43f5e 30%,#fff 31% 45%,#f43f5e 46%);cursor:pointer}`, js: `let score = 0; const t = document.getElementById("t");\nfunction move(){ t.style.left = Math.random()*(innerWidth-60)+"px"; t.style.top = 80+Math.random()*(innerHeight-140)+"px"; }\nt.onclick = () => { score++; document.getElementById("s").textContent = score; move(); console.log("Score:", score); };\nmove();` },
      anim: { html: `<canvas id="c" width="400" height="300"></canvas>`, css: `body{margin:0;display:grid;place-items:center;height:100vh;background:#111}\ncanvas{background:#1e293b;border-radius:10px}`, js: `const c = document.getElementById("c"), g = c.getContext("2d");\nlet x = 50, y = 50, vx = 3, vy = 2;\nfunction loop(){\n  g.fillStyle = "rgba(30,41,59,.3)"; g.fillRect(0,0,400,300);\n  x += vx; y += vy; if (x<15||x>385) vx*=-1; if (y<15||y>285) vy*=-1;\n  g.fillStyle = "hsl(" + (x+y) + ",90%,60%)"; g.beginPath(); g.arc(x,y,15,0,7); g.fill();\n  requestAnimationFrame(loop);\n}\nloop();` },
    };
    const build = () => `<!doctype html><html><head><meta charset="utf-8"><style>${doc.css}</style><script>(function(){const send=(t,a)=>parent.postMessage({novaCode:1,t,a:[...a].map(x=>{try{return typeof x==="object"?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(" ")},"*");["log","warn","error","info"].forEach(k=>{const o=console[k];console[k]=function(){send(k,arguments);o.apply(console,arguments)}});addEventListener("error",e=>send("error",[e.message+" (line "+e.lineno+")"]));})();<\/script></head><body>${doc.html}<script>${doc.js.replace(/<\/script/gi, "<\\/script")}<\/script></body></html>`;
    const run = () => { log.textContent = ""; out.srcdoc = build(); store.set("codeDraft", doc); };
    const onMsg = (e) => { if (e.source !== out.contentWindow || !e.data || !e.data.novaCode) return; const d = el("div", "ce-" + e.data.t); d.textContent = (e.data.t === "error" ? "⛔ " : e.data.t === "warn" ? "⚠️ " : "› ") + e.data.a; log.appendChild(d); log.scrollTop = log.scrollHeight; };
    addEventListener("message", onMsg);
    const showTab = (t) => { tab = t; ed.value = doc[t]; $$(".ce-tabs button", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === t)); };
    const title = () => w.setTitle((file ? FS.nameOf(file) : "Untitled") + " – Code Editor");
    w.body.querySelector(".ce-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (b) showTab(b.dataset.t); });
    ed.addEventListener("input", () => { doc[tab] = ed.value; if (auto) { clearTimeout(rt); rt = setTimeout(run, 700); } });
    ed.addEventListener("keydown", (e) => {
      if (e.key === "Tab") { e.preventDefault(); ed.setRangeText("  ", ed.selectionStart, ed.selectionEnd, "end"); doc[tab] = ed.value; }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); run(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveIt(); }
      const pairs = { "(": ")", "{": "}", "[": "]", '"': '"', "'": "'", "`": "`" };
      if (pairs[e.key] && ed.selectionStart === ed.selectionEnd && !e.ctrlKey) { e.preventDefault(); const p = ed.selectionStart; ed.setRangeText(e.key + pairs[e.key], p, p, "start"); ed.setSelectionRange(p + 1, p + 1); doc[tab] = ed.value; }
    });
    w.body.querySelector(".ce-auto input").addEventListener("change", (e) => { auto = e.target.checked; });
    w.body.querySelector(".ce-tpl").addEventListener("change", (e) => { const t = TPL[e.target.value]; e.target.value = ""; if (!t) return; doc = { ...t }; showTab("html"); run(); });
    async function saveIt() {
      let p = file;
      if (!p) { p = await fileDialog({ mode: "save", dir: "/Documents", name: "My page.html", kinds: ["text"], ext: "html" }); if (!p) return; }
      const html = `<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${FS.nameOf(p).replace(/\.html?$/, "")}</title>\n<style>\n${doc.css}\n</style>\n</head>\n<body>\n${doc.html}\n<script>\n${doc.js}\n</script>\n</body>\n</html>\n`;
      await FS.write(p, html, "text/html"); file = p; title(); toast("Saved " + FS.nameOf(p));
    }
    async function load(p) {
      const t = await FS.readText(p); if (t == null) return;
      const css = (t.match(/<style[^>]*>([\s\S]*?)<\/style>/i) || [, ""])[1].trim();
      const js = [...t.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].trim()).join("\n");
      let body = (t.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || [, t])[1].replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "").trim();
      if (/\.css$/i.test(p)) doc = { html: "", css: t, js: "" }; else if (/\.js$/i.test(p)) doc = { html: "", css: "", js: t }; else doc = { html: body, css, js };
      file = p; title(); showTab(/\.css$/i.test(p) ? "css" : /\.js$/i.test(p) ? "js" : "html"); run(); N.addRecent(p);
    }
    w.body.querySelector(".ce-bar").addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "run") run();
      if (a.dataset.a === "save") saveIt();
      if (a.dataset.a === "new") { doc = { html: "", css: "", js: "" }; file = null; title(); showTab("html"); run(); }
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["text"] }); if (p) load(p); }
    });
    w.onClose = () => { removeEventListener("message", onMsg); store.set("codeDraft", doc); return true; };
    showTab("html"); title();
    if (path) load(path); else run();
    return w;
  } };

  /* ---- To-Do ---- */
  APPS.todo = { name: "To-Do", icon: I.todo, group: A, single: true, open() {
    const w = openWindow({ app: "todo", title: "To-Do", icon: I.todo, w: 640, h: 520, minW: 400, minH: 320 });
    w.body.classList.add("todoapp");
    let data = store.get("todo", { lists: [{ id: "main", name: "My tasks", items: [] }], cur: "main" }), filter = "all";
    const saveT = () => store.set("todo", data);
    const list = () => data.lists.find((l) => l.id === data.cur) || data.lists[0];
    function draw() {
      const L = list(); const items = L.items.filter((t) => filter === "all" || (filter === "done" ? t.done : !t.done));
      const left = L.items.filter((t) => !t.done).length;
      w.body.innerHTML = `<div class="td-side">${data.lists.map((l) => `<button class="${l.id === L.id ? "on" : ""}" data-l="${l.id}">📋 ${esc(l.name)}<small>${l.items.filter((t) => !t.done).length || ""}</small></button>`).join("")}<button class="td-newl">＋ New list</button></div>
        <div class="td-main"><h2>${esc(L.name)}</h2><form class="td-add"><input class="txt" placeholder="Add a task, e.g. Finish homework" maxlength="120" required><input type="date" class="txt td-due"><button class="btn primary">Add</button></form>
          <div class="td-filter">${["all", "active", "done"].map((f) => `<button class="${f === filter ? "on" : ""}" data-f="${f}">${f[0].toUpperCase() + f.slice(1)}</button>`).join("")}<span>${left} left</span>${L.items.some((t) => t.done) ? '<button class="td-clear">Clear done</button>' : ""}</div>
          <div class="td-list">${items.length ? items.map((t) => { const overdue = t.due && !t.done && t.due < new Date().toISOString().slice(0, 10); return `<div class="td-item ${t.done ? "done" : ""}" data-id="${t.id}"><label><input type="checkbox" ${t.done ? "checked" : ""}><span>${esc(t.text)}</span></label>${t.due ? `<small class="${overdue ? "late" : ""}">📅 ${new Date(t.due + "T12:00").toLocaleDateString([], { month: "short", day: "numeric" })}</small>` : ""}<button class="tool" title="Star">${t.star ? "⭐" : "☆"}</button><button class="tool td-del" title="Delete">✕</button></div>`; }).join("") : `<div class="td-empty">${filter === "done" ? "Nothing finished yet." : "Nothing to do! 🎉"}</div>`}</div></div>`;
      $$("[data-l]", w.body).forEach((b) => { b.addEventListener("click", () => { data.cur = b.dataset.l; saveT(); draw(); }); b.addEventListener("contextmenu", (e) => { e.preventDefault(); const l = data.lists.find((x) => x.id === b.dataset.l); menu([{ label: "Rename list", act: async () => { const n = await ask("List name:", l.name); if (n) { l.name = n.slice(0, 30); saveT(); draw(); } } }, { label: "Delete list", disabled: data.lists.length < 2, act: () => { data.lists = data.lists.filter((x) => x !== l); data.cur = data.lists[0].id; saveT(); draw(); } }], e.clientX, e.clientY); }); });
      w.body.querySelector(".td-newl").addEventListener("click", async () => { const n = await ask("Name your new list:", "School"); if (!n) return; const id = Math.random().toString(36).slice(2); data.lists.push({ id, name: n.slice(0, 30), items: [] }); data.cur = id; saveT(); draw(); });
      w.body.querySelector(".td-add").addEventListener("submit", (e) => { e.preventDefault(); const t = e.target[0].value.trim(); if (!t) return; L.items.unshift({ id: Math.random().toString(36).slice(2), text: t, done: false, due: e.target[1].value || "", star: false }); saveT(); draw(); w.body.querySelector(".td-add input").focus(); });
      $$("[data-f]", w.body).forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; draw(); }));
      w.body.querySelector(".td-clear")?.addEventListener("click", () => { L.items = L.items.filter((t) => !t.done); saveT(); draw(); });
      $$(".td-item", w.body).forEach((r) => {
        const t = L.items.find((x) => x.id === r.dataset.id);
        r.querySelector("input").addEventListener("change", (e) => { t.done = e.target.checked; if (t.done) N.sound("tick"); saveT(); draw(); });
        r.querySelector(".tool:not(.td-del)").addEventListener("click", () => { t.star = !t.star; L.items.sort((a, b) => (b.star - a.star)); saveT(); draw(); });
        r.querySelector(".td-del").addEventListener("click", () => { L.items = L.items.filter((x) => x !== t); saveT(); draw(); });
        r.querySelector("span").addEventListener("dblclick", async () => { const n = await ask("Edit task:", t.text); if (n) { t.text = n.slice(0, 120); saveT(); draw(); } });
      });
    }
    draw(); setTimeout(() => w.body.querySelector(".td-add input")?.focus(), 50); return w;
  } };

  /* ---- Piano ---- */
  APPS.piano = { name: "Piano", icon: I.piano, group: A, single: true, open() {
    const w = openWindow({ app: "piano", title: "Piano", icon: I.piano, w: 820, h: 400, minW: 560, minH: 320 });
    w.body.classList.add("pianoapp");
    const KEYMAP = "awsedftgyhujkolp;'".split(""), NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    let ctx = null, inst = store.get("pianoInst", "piano"), oct = 4, rec = null, recStart = 0, song = store.get("pianoSong", null);
    const keys = []; for (let i = 0; i < 25; i++) keys.push({ n: NOTES[i % 12], o: oct + Math.floor(i / 12), black: NOTES[i % 12].includes("#"), i });
    w.body.innerHTML = `<div class="pi-bar"><select class="txt pi-inst">${[["piano", "🎹 Piano"], ["organ", "⛪ Organ"], ["synth", "🎛️ Synth"], ["bell", "🔔 Bells"], ["guitar", "🎸 Pluck"]].map(([k, n]) => `<option value="${k}" ${k === inst ? "selected" : ""}>${n}</option>`).join("")}</select>
        <button class="tool txt" data-a="down">◀ Lower</button><span class="pi-oct">Octave 4</span><button class="tool txt" data-a="up">Higher ▶</button><span class="sep"></span>
        <button class="tool txt pi-rec" data-a="rec">⏺ Record</button><button class="tool txt" data-a="play">▶ Play recording</button><button class="tool txt" data-a="demo">🎵 Demo: Ode to Joy</button></div>
      <div class="pi-keys"></div><p class="pi-help">Play with your mouse or keyboard: A W S E D F T G Y H U J K O L P ; '</p>`;
    const kb = w.body.querySelector(".pi-keys");
    function drawKeys() {
      kb.innerHTML = ""; const whites = keys.filter((k) => !k.black); const ww = 100 / whites.length; let wi = 0;
      keys.forEach((k) => { const b = el("button", "pi-k " + (k.black ? "blk" : "wht")); b.dataset.i = k.i; if (k.black) { b.style.left = `calc(${wi * ww}% - ${ww * 0.3}%)`; b.style.width = ww * 0.6 + "%"; } else { b.style.left = wi * ww + "%"; b.style.width = ww + "%"; wi++; } b.innerHTML = `<span>${KEYMAP[k.i] ? KEYMAP[k.i].toUpperCase() : ""}</span>${!k.black ? `<small>${k.n}${oct + Math.floor(k.i / 12)}</small>` : ""}`; kb.appendChild(b); });
      w.body.querySelector(".pi-oct").textContent = "Octave " + oct;
    }
    const freq = (i) => 440 * Math.pow(2, (i + (oct - 4) * 12 - 9) / 12);
    function play(i, at) {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume();
      const t = at || ctx.currentTime, f = freq(i), vol = (S.volume / 100) * 0.35, g = ctx.createGain(); g.connect(ctx.destination);
      const mk = (type, mult, gain) => { const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = type; o.frequency.value = f * mult; gg.gain.value = gain; o.connect(gg).connect(g); o.start(t); o.stop(t + 2.2); };
      if (inst === "piano") { mk("triangle", 1, 1); mk("sine", 2, 0.25); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.6); }
      else if (inst === "organ") { mk("sine", 1, 0.8); mk("sine", 2, 0.4); mk("sine", 3, 0.2); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(vol * 0.8, t + 0.05); g.gain.setValueAtTime(vol * 0.8, t + 0.5); g.gain.linearRampToValueAtTime(0.001, t + 0.9); }
      else if (inst === "synth") { mk("sawtooth", 1, 0.5); mk("square", 0.5, 0.2); g.gain.setValueAtTime(vol * 0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8); }
      else if (inst === "bell") { mk("sine", 1, 1); mk("sine", 2.76, 0.4); mk("sine", 5.4, 0.15); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2); }
      else { mk("triangle", 1, 1); mk("sawtooth", 1, 0.15); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); }
      const b = kb.querySelector(`[data-i="${i}"]`); if (b && !at) { b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 180); }
      if (rec && !at) rec.push({ i, t: performance.now() - recStart, o: oct });
    }
    kb.addEventListener("pointerdown", (e) => { const b = e.target.closest(".pi-k"); if (b) play(+b.dataset.i); });
    kb.addEventListener("pointerover", (e) => { if (e.buttons !== 1) return; const b = e.target.closest(".pi-k"); if (b) play(+b.dataset.i); });
    const held = new Set();
    w.onKey = (e) => { if (e.repeat || e.ctrlKey || e.altKey || e.target.tagName === "SELECT") return; const i = KEYMAP.indexOf(e.key.toLowerCase()); if (i >= 0 && !held.has(i)) { e.preventDefault(); held.add(i); play(i); } };
    const up = (e) => held.delete(KEYMAP.indexOf(e.key.toLowerCase())); addEventListener("keyup", up);
    w.body.querySelector(".pi-inst").addEventListener("change", (e) => { inst = e.target.value; store.set("pianoInst", inst); });
    function playSeq(seq) { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ctx.currentTime + 0.1, saveO = oct; seq.forEach((n) => { setTimeout(() => { oct = n.o; const b = kb.querySelector(`[data-i="${n.i}"]`); if (b) { b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 200); } play(n.i, ctx.currentTime); oct = saveO; }, n.t); }); void t0; }
    w.body.querySelector(".pi-bar").addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "up" && oct < 6) { oct++; drawKeys(); } if (a.dataset.a === "down" && oct > 2) { oct--; drawKeys(); }
      if (a.dataset.a === "rec") { if (rec) { song = rec; store.set("pianoSong", song); rec = null; a.textContent = "⏺ Record"; a.classList.remove("on"); toast(`Saved your recording (${song.length} notes)`); } else { rec = []; recStart = performance.now(); a.textContent = "⏹ Stop"; a.classList.add("on"); } }
      if (a.dataset.a === "play") { if (!song || !song.length) return toast("Record something first!"); playSeq(song); }
      if (a.dataset.a === "demo") { const ode = [4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 4, 2, 2, -1, 4, 4, 5, 7, 7, 5, 4, 2, 0, 0, 2, 4, 2, 0, 0]; let t = 0; playSeq(ode.map((i, k) => { const n = { i: i < 0 ? 2 : i, t, o: 4 }; t += (k === 12 || k === 28) ? 600 : k === 13 || k === 29 ? 200 : 400; return n; }).filter((_, k) => ode[k] >= 0)); }
    });
    w.onClose = () => { removeEventListener("keyup", up); return true; };
    drawKeys(); return w;
  } };

  /* ---- Camera ---- */
  APPS.camera = { name: "Camera", icon: I.camera, group: A, single: true, open() {
    const w = openWindow({ app: "camera", title: "Camera", icon: I.camera, w: 720, h: 560, minW: 420, minH: 360 });
    w.body.classList.add("camapp");
    w.body.innerHTML = `<div class="cam-stage"><video autoplay playsinline muted></video><div class="cam-msg">Starting the camera… your browser may ask for permission.</div><div class="cam-count"></div><div class="cam-flash"></div></div>
      <div class="cam-bar"><select class="txt cam-fx"><option value="none">No filter</option><option value="grayscale(1)">Black & white</option><option value="sepia(1)">Old photo</option><option value="saturate(2.2)">Vivid</option><option value="invert(1)">Negative</option><option value="hue-rotate(160deg) saturate(1.5)">Alien</option><option value="blur(2px)">Dreamy</option></select>
        <label><input type="checkbox" class="cam-mirror" checked> Mirror</label><label><input type="checkbox" class="cam-timer"> 3s timer</label><button class="cam-shot" title="Take photo">📸</button><span class="cam-last"></span></div>`;
    const v = w.body.querySelector("video"), msg = w.body.querySelector(".cam-msg"), fx = w.body.querySelector(".cam-fx"), mir = w.body.querySelector(".cam-mirror");
    let stream = null;
    const style = () => { v.style.filter = fx.value === "none" ? "" : fx.value; v.style.transform = mir.checked ? "scaleX(-1)" : ""; };
    fx.addEventListener("change", style); mir.addEventListener("change", style); style();
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); v.srcObject = stream; msg.hidden = true; }
      catch (e) { msg.textContent = "Couldn't open the camera. Make sure your computer has one and that you allowed camera access for this site (check the camera icon in the address bar)."; }
    })();
    async function shoot() {
      if (!stream) return toast("The camera isn't on");
      if (w.body.querySelector(".cam-timer").checked) { const c = w.body.querySelector(".cam-count"); for (let n = 3; n > 0; n--) { c.textContent = n; N.sound("tick"); await new Promise((r) => setTimeout(r, 1000)); } c.textContent = ""; }
      const cv = document.createElement("canvas"); cv.width = v.videoWidth; cv.height = v.videoHeight; const g = cv.getContext("2d");
      g.filter = fx.value === "none" ? "none" : fx.value; if (mir.checked) { g.translate(cv.width, 0); g.scale(-1, 1); } g.drawImage(v, 0, 0);
      const fl = w.body.querySelector(".cam-flash"); fl.classList.add("go"); setTimeout(() => fl.classList.remove("go"), 300); N.sound("tick");
      const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.92));
      const d = new Date(), p = await FS.unique("/Pictures", `Photo ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}.jpg`);
      await FS.write(p, blob, "image/jpeg");
      const last = w.body.querySelector(".cam-last"); last.innerHTML = `<img alt=""><span>Saved to Pictures</span>`; last.querySelector("img").src = URL.createObjectURL(blob); last.onclick = () => N.openPath(p);
    }
    w.body.querySelector(".cam-shot").addEventListener("click", shoot);
    w.onKey = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); shoot(); } };
    w.onClose = () => { if (stream) stream.getTracks().forEach((t) => t.stop()); return true; };
    return w;
  } };

  /* ---- Voice Recorder ---- */
  APPS.recorder = { name: "Voice Recorder", icon: I.recorder, group: A, single: true, open() {
    const w = openWindow({ app: "recorder", title: "Voice Recorder", icon: I.recorder, w: 520, h: 520, minW: 380, minH: 380 });
    w.body.classList.add("recapp");
    w.body.innerHTML = `<div class="rc-top"><canvas class="rc-meter" width="400" height="80"></canvas><div class="rc-time">0:00</div><button class="rc-btn" title="Record">⏺</button><div class="rc-msg">Click the red button to start recording</div></div><div class="rc-list"></div>`;
    const btn = w.body.querySelector(".rc-btn"), cv = w.body.querySelector(".rc-meter"), g = cv.getContext("2d");
    let mr = null, chunks = [], stream = null, t0 = 0, raf = 0, an = null, actx = null, audioEl = null;
    async function list() {
      const items = (await FS.list("/Music")).filter((x) => /^Recording/.test(x.name));
      const L = w.body.querySelector(".rc-list"); L.innerHTML = `<h4>Your recordings</h4>` + (items.length ? "" : `<p class="rc-empty">No recordings yet.</p>`);
      items.sort((a, b) => b.mtime - a.mtime).forEach((it) => { const r = el("div", "rc-item", `<button class="tool" title="Play">▶</button><span>${esc(it.name.replace(/\.[^.]+$/, ""))}</span><small>${new Date(it.mtime).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small><button class="tool" title="Rename">✎</button><button class="tool" title="Delete">✕</button>`);
        const [pb, rn, dl] = r.querySelectorAll("button");
        pb.addEventListener("click", async () => { const n = await FS.read(it.path); if (audioEl) { audioEl.pause(); } audioEl = new Audio(URL.createObjectURL(n.data)); audioEl.volume = S.volume / 100; audioEl.play(); });
        rn.addEventListener("click", async () => { const nm = await ask("Name this recording:", it.name.replace(/\.[^.]+$/, "")); if (nm) FS.move(it.path, FS.join("/Music", "Recording – " + nm.replace(/[\\/]/g, "-") + "." + N.extOf(it.name))).then(list).catch((e) => toast(e.message)); });
        dl.addEventListener("click", () => FS.trash(it.path).then(list));
        L.appendChild(r); });
    }
    function meter() {
      raf = requestAnimationFrame(meter); if (!an) return; const d = new Uint8Array(an.fftSize); an.getByteTimeDomainData(d);
      g.clearRect(0, 0, 400, 80); g.strokeStyle = "#dc2626"; g.lineWidth = 2; g.beginPath(); d.forEach((v, i) => { const x = i / d.length * 400, y = v / 255 * 80; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
      w.body.querySelector(".rc-time").textContent = fmtT((Date.now() - t0) / 1000);
    }
    btn.addEventListener("click", async () => {
      if (mr) { mr.stop(); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { w.body.querySelector(".rc-msg").textContent = "Couldn't use the microphone. Allow microphone access for this site and try again."; return; }
      actx = new (window.AudioContext || window.webkitAudioContext)(); an = actx.createAnalyser(); an.fftSize = 512; actx.createMediaStreamSource(stream).connect(an);
      chunks = []; mr = new MediaRecorder(stream); mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); actx.close(); an = null; btn.classList.remove("on"); btn.textContent = "⏺";
        const type = mr.mimeType || "audio/webm", blob = new Blob(chunks, { type }); mr = null;
        const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm"; const p = await FS.unique("/Music", `Recording ${new Date().toLocaleDateString().replace(/\//g, "-")}.${ext}`);
        await FS.write(p, blob, type); w.body.querySelector(".rc-msg").textContent = "Saved to your Music folder 🎙️"; list(); };
      mr.start(); t0 = Date.now(); btn.classList.add("on"); btn.textContent = "⏹"; w.body.querySelector(".rc-msg").textContent = "Recording… click to stop"; meter();
    });
    w.onClose = () => { if (mr) mr.stop(); if (audioEl) audioEl.pause(); cancelAnimationFrame(raf); return true; };
    list(); return w;
  } };

  /* ---- Unit Converter ---- */
  const UNITS = {
    Length: { Millimeters: 0.001, Centimeters: 0.01, Meters: 1, Kilometers: 1000, Inches: 0.0254, Feet: 0.3048, Yards: 0.9144, Miles: 1609.344 },
    Weight: { Grams: 1, Kilograms: 1000, Ounces: 28.349523, Pounds: 453.59237, Stones: 6350.29, "Metric tons": 1e6 },
    Temperature: { Celsius: "c", Fahrenheit: "f", Kelvin: "k" },
    Volume: { Milliliters: 1, Liters: 1000, Teaspoons: 4.92892, Tablespoons: 14.7868, Cups: 236.588, Pints: 473.176, Quarts: 946.353, Gallons: 3785.41 },
    Speed: { "Meters/second": 1, "Kilometers/hour": 0.277778, "Miles/hour": 0.44704, Knots: 0.514444 },
    Area: { "Square meters": 1, "Square feet": 0.092903, Acres: 4046.86, Hectares: 10000, "Square kilometers": 1e6, "Square miles": 2.59e6 },
    Time: { Seconds: 1, Minutes: 60, Hours: 3600, Days: 86400, Weeks: 604800, Years: 31557600 },
    Data: { Bytes: 1, Kilobytes: 1024, Megabytes: 1048576, Gigabytes: 1073741824, Terabytes: 1099511627776 },
  };
  APPS.converter = { name: "Unit Converter", icon: I.converter, group: A, open() {
    const w = openWindow({ app: "converter", title: "Unit Converter", icon: I.converter, w: 520, h: 420, minW: 380, minH: 340 });
    w.body.classList.add("convapp");
    let cat = store.get("convCat", "Length");
    function draw() {
      const u = Object.keys(UNITS[cat]);
      w.body.innerHTML = `<div class="cv-cats">${Object.keys(UNITS).map((c) => `<button class="${c === cat ? "on" : ""}" data-c="${c}">${c}</button>`).join("")}</div>
        <div class="cv-row"><input class="txt cv-a" type="number" value="1" step="any"><select class="txt cv-ua">${u.map((x, i) => `<option ${i === (cat === "Temperature" ? 0 : 2 % u.length) ? "selected" : ""}>${x}</option>`).join("")}</select></div>
        <button class="cv-swap" title="Swap">⇅</button>
        <div class="cv-row"><input class="txt cv-b" type="number" step="any"><select class="txt cv-ub">${u.map((x, i) => `<option ${i === (cat === "Temperature" ? 1 : 3 % u.length) ? "selected" : ""}>${x}</option>`).join("")}</select></div><p class="cv-formula"></p>`;
      const a = w.body.querySelector(".cv-a"), b = w.body.querySelector(".cv-b"), ua = w.body.querySelector(".cv-ua"), ub = w.body.querySelector(".cv-ub");
      const conv = (v, from, to) => {
        if (cat === "Temperature") { const k = UNITS[cat]; let c = k[from] === "c" ? v : k[from] === "f" ? (v - 32) * 5 / 9 : v - 273.15; return k[to] === "c" ? c : k[to] === "f" ? c * 9 / 5 + 32 : c + 273.15; }
        return v * UNITS[cat][from] / UNITS[cat][to];
      };
      const fmt = (n) => !isFinite(n) ? "" : Math.abs(n) >= 1e9 || (Math.abs(n) < 1e-6 && n) ? n.toExponential(6) : String(+n.toPrecision(10));
      const fwd = () => { b.value = a.value === "" ? "" : fmt(conv(+a.value, ua.value, ub.value)); w.body.querySelector(".cv-formula").textContent = a.value !== "" ? `${a.value} ${ua.value} = ${b.value} ${ub.value}` : ""; };
      const back = () => { a.value = b.value === "" ? "" : fmt(conv(+b.value, ub.value, ua.value)); w.body.querySelector(".cv-formula").textContent = b.value !== "" ? `${a.value} ${ua.value} = ${b.value} ${ub.value}` : ""; };
      a.addEventListener("input", fwd); b.addEventListener("input", back); ua.addEventListener("change", fwd); ub.addEventListener("change", fwd);
      w.body.querySelector(".cv-swap").addEventListener("click", () => { const t = ua.value; ua.value = ub.value; ub.value = t; fwd(); });
      $$("[data-c]", w.body).forEach((x) => x.addEventListener("click", () => { cat = x.dataset.c; store.set("convCat", cat); draw(); }));
      fwd();
    }
    draw(); return w;
  } };

  /* ---- Password Generator ---- */
  APPS.passgen = { name: "Password Generator", icon: I.passgen, group: A, open() {
    const w = openWindow({ app: "passgen", title: "Password Generator", icon: I.passgen, w: 520, h: 480, minW: 380, minH: 380 });
    w.body.classList.add("pwapp");
    const o = store.get("pwOpts", { len: 16, up: true, low: true, num: true, sym: true, similar: true });
    w.body.innerHTML = `<div class="pw-out"><input class="pw-val" readonly><button class="btn primary pw-copy">Copy</button><button class="btn pw-new" title="New password">↻</button></div><div class="pw-meter"><i></i></div><div class="pw-str"></div>
      <label class="pw-len">Length: <b>${o.len}</b><input type="range" min="6" max="64" value="${o.len}"></label>
      <div class="pw-opts">${[["up", "Capital letters (A–Z)"], ["low", "Small letters (a–z)"], ["num", "Numbers (0–9)"], ["sym", "Symbols (!@#$…)"], ["similar", "Avoid look-alikes (l, 1, O, 0)"]].map(([k, n]) => `<label><input type="checkbox" data-o="${k}" ${o[k] ? "checked" : ""}> ${n}</label>`).join("")}</div>
      <p class="pw-tip">💡 Tip: a long password is a strong password. Use a different one for every site, and never share it with anyone (except a parent or guardian).</p>`;
    const val = w.body.querySelector(".pw-val");
    function gen() {
      let sets = []; if (o.up) sets.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ"); if (o.low) sets.push("abcdefghijklmnopqrstuvwxyz"); if (o.num) sets.push("0123456789"); if (o.sym) sets.push("!@#$%^&*()-_=+[]{};:,.?");
      if (o.similar) sets = sets.map((s) => s.replace(/[lI1O0o]/g, ""));
      if (!sets.length) { val.value = ""; return; }
      const all = sets.join(""), r = new Uint32Array(o.len); crypto.getRandomValues(r);
      let p = [...r].map((x) => all[x % all.length]);
      sets.forEach((s, i) => { if (i < p.length) { const x = new Uint32Array(2); crypto.getRandomValues(x); p[x[0] % p.length] = s[x[1] % s.length]; } });
      val.value = p.join("");
      const bits = Math.log2(all.length) * o.len, pct = Math.min(100, bits / 1.28);
      const lvl = bits < 40 ? ["Weak", "#ef4444"] : bits < 64 ? ["Okay", "#f59e0b"] : bits < 90 ? ["Strong", "#22c55e"] : ["Super strong", "#10b981"];
      const m = w.body.querySelector(".pw-meter i"); m.style.width = pct + "%"; m.style.background = lvl[1]; w.body.querySelector(".pw-str").textContent = lvl[0];
      store.set("pwOpts", o);
    }
    w.body.querySelector(".pw-len input").addEventListener("input", (e) => { o.len = +e.target.value; w.body.querySelector(".pw-len b").textContent = o.len; gen(); });
    $$("[data-o]", w.body).forEach((c) => c.addEventListener("change", () => { o[c.dataset.o] = c.checked; gen(); }));
    w.body.querySelector(".pw-new").addEventListener("click", gen);
    w.body.querySelector(".pw-copy").addEventListener("click", () => { navigator.clipboard.writeText(val.value).then(() => toast("Password copied"), () => { val.select(); toast("Press Ctrl+C to copy"); }); });
    gen(); return w;
  } };

  /* ---- Typing Test ---- */
  const TEXTS = ["The quick brown fox jumps over the lazy dog while the sleepy cat watches from the warm windowsill.", "Learning to type quickly takes practice, so keep your fingers on the home row and try not to look at the keys.", "A rocket roared into the night sky, leaving a bright trail of fire as it climbed toward the shining stars.", "My favorite part of the weekend is playing games with friends and eating pizza until we cannot move.", "The library was quiet except for the soft sound of pages turning and someone typing on a keyboard.", "Every morning the little robot watered the plants, fed the goldfish, and then made itself a cup of oil.", "Ocean waves crashed against the rocks as seagulls floated above the beach, searching for lunch.", "If you want to build something amazing, start small, keep learning, and never be afraid to make mistakes."];
  APPS.typing = { name: "Typing Test", icon: I.typing, group: A, fmtBest: (v) => v + " WPM", open() {
    const w = openWindow({ app: "typing", title: "Typing Test", icon: I.typing, w: 720, h: 460, minW: 460, minH: 360 });
    w.body.classList.add("typeapp");
    let text, pos, errs, t0, iv, done;
    function reset() {
      text = TEXTS[rnd(TEXTS.length)] + " " + TEXTS[rnd(TEXTS.length)]; pos = 0; errs = 0; t0 = 0; done = false; clearInterval(iv);
      w.body.innerHTML = `<div class="ty-stats"><div><small>WPM</small><b class="ty-wpm">0</b></div><div><small>Accuracy</small><b class="ty-acc">100%</b></div><div><small>Time</small><b class="ty-time">0:00</b></div><div><small>Best</small><b>${best("typing") || 0} WPM</b></div></div>
        <div class="ty-text" tabindex="0">${[...text].map((c) => `<span>${c === " " ? " " : esc(c)}</span>`).join("")}</div><div class="ty-help">Click the text and start typing. The timer starts on your first key.</div><button class="btn ty-new">New text</button>`;
      w.body.querySelector(".ty-new").addEventListener("click", reset);
      paint(); setTimeout(() => w.body.querySelector(".ty-text").focus(), 50);
    }
    function paint() { const sp = w.body.querySelectorAll(".ty-text span"); sp.forEach((s, i) => { s.className = i < pos ? (s.dataset.bad ? "bad" : "ok") : i === pos ? "cur" : ""; }); }
    function stats() { const mins = Math.max(1 / 60, (Date.now() - t0) / 60000), wpm = Math.round(pos / 5 / mins), acc = pos + errs ? Math.round(pos / (pos + errs) * 100) : 100; w.body.querySelector(".ty-wpm").textContent = wpm; w.body.querySelector(".ty-acc").textContent = acc + "%"; w.body.querySelector(".ty-time").textContent = fmtT((Date.now() - t0) / 1000); return { wpm, acc }; }
    w.onKey = (e) => {
      if (done || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Backspace") { e.preventDefault(); if (pos > 0) { pos--; delete w.body.querySelectorAll(".ty-text span")[pos].dataset.bad; paint(); } return; }
      if (e.key.length !== 1) return; e.preventDefault();
      if (!t0) { t0 = Date.now(); iv = setInterval(stats, 250); }
      const sp = w.body.querySelectorAll(".ty-text span")[pos];
      if (e.key === text[pos]) { pos++; } else { errs++; sp.dataset.bad = "1"; pos++; N.sound("error"); }
      paint();
      if (pos >= text.length) { done = true; clearInterval(iv); const { wpm, acc } = stats(); const nb2 = acc >= 80 && best("typing", wpm); w.body.querySelector(".ty-help").innerHTML = `<b>Done! ${wpm} words per minute with ${acc}% accuracy.${nb2 ? " New best! 🏆" : ""}</b>`; N.sound("start"); }
    };
    w.onClose = () => { clearInterval(iv); return true; };
    reset(); return w;
  } };

  /* ---- Narrator (text to speech) ---- */
  APPS.narrator = { name: "Narrator", icon: I.narrator, group: A, single: true, open() {
    const w = openWindow({ app: "narrator", title: "Narrator", icon: I.narrator, w: 620, h: 480, minW: 420, minH: 340 });
    w.body.classList.add("narrapp");
    const synth = window.speechSynthesis;
    w.body.innerHTML = `<div class="na-bar"><select class="txt na-voice"></select><label>Speed <input type="range" min="0.5" max="2" step="0.1" value="1" class="na-rate"></label><label>Pitch <input type="range" min="0.5" max="2" step="0.1" value="1" class="na-pitch"></label></div>
      <textarea class="na-text" spellcheck="true" placeholder="Type or paste something and Nova will read it out loud!">${esc(store.get("naText", "Hello! I'm the Nova OS narrator. Type anything here and press Speak to hear me read it."))}</textarea>
      <div class="na-ctrl"><button class="btn primary" data-a="speak">🔊 Speak</button><button class="btn" data-a="pause">⏸ Pause</button><button class="btn" data-a="stop">⏹ Stop</button><button class="btn" data-a="open">📂 Read a text file…</button></div><div class="na-now"></div>`;
    const vs = w.body.querySelector(".na-voice"), ta = w.body.querySelector(".na-text"), now = w.body.querySelector(".na-now");
    if (!synth) { now.textContent = "Your browser can't speak text."; return w; }
    const fillVoices = () => { const v = synth.getVoices(); if (!v.length) return; const pick = store.get("naVoice", ""); vs.innerHTML = v.map((x, i) => `<option value="${i}" ${x.name === pick ? "selected" : ""}>${esc(x.name)} (${esc(x.lang)})</option>`).join(""); };
    fillVoices(); synth.onvoiceschanged = fillVoices;
    vs.addEventListener("change", () => { const v = synth.getVoices()[+vs.value]; if (v) store.set("naVoice", v.name); });
    ta.addEventListener("input", () => store.set("naText", ta.value));
    w.body.querySelector(".na-ctrl").addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "speak") {
        synth.cancel(); const u = new SpeechSynthesisUtterance(ta.value.slice(0, 32000)); const v = synth.getVoices()[+vs.value]; if (v) u.voice = v;
        u.rate = +w.body.querySelector(".na-rate").value; u.pitch = +w.body.querySelector(".na-pitch").value; u.volume = S.volume / 100;
        u.onboundary = (ev) => { if (ev.name !== "word") return; const s = ev.charIndex, end = ta.value.slice(s).search(/\s|$/) + s; ta.focus(); ta.setSelectionRange(s, end); now.textContent = "Reading: " + ta.value.slice(s, end); };
        u.onend = () => { now.textContent = "Finished ✓"; }; synth.speak(u); now.textContent = "Speaking…";
      }
      if (a.dataset.a === "pause") { if (synth.paused) { synth.resume(); a.textContent = "⏸ Pause"; } else { synth.pause(); a.textContent = "▶ Resume"; } }
      if (a.dataset.a === "stop") { synth.cancel(); now.textContent = ""; }
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["text"] }); if (p) { ta.value = await FS.readText(p); store.set("naText", ta.value); } }
    });
    w.onClose = () => { synth.cancel(); return true; };
    return w;
  } };

  /* ---- Character Map (emoji & symbols) ---- */
  const CHARS = {
    "😀 Smileys": "😀😃😄😁😆😅🤣😂🙂😉😊😇🥰😍🤩😘😋😛😜🤪😝🤑🤗🤭🤫🤔🤐🤨😐😑😶😏😒🙄😬😌😔😪🤤😴😷🤒🤕🤢🤮🥵🥶🥴😵🤯🤠🥳😎🤓🧐😕😟🙁😮😯😲😳🥺😦😧😨😰😥😢😭😱😖😣😞😓😩😫🥱😤😡😠🤬😈👿💀💩🤡👹👺👻👽👾🤖",
    "👍 People": "👋🤚🖐✋🖖👌🤏✌🤞🤟🤘🤙👈👉👆🖕👇☝👍👎✊👊🤛🤜👏🙌👐🤲🤝🙏✍💅🤳💪🦾🦵🦶👂🦻👃🧠🫀🫁🦷🦴👀👁👅👄👶🧒👦👧🧑👱👨🧔👩🧓👴👵🙍🙎🙅🙆💁🙋🧏🙇🤦🤷👮🕵💂🥷👷🤴👸👳👲🧕🤵👰🤰🤱👼🎅🤶🦸🦹🧙🧚🧛🧜🧝🧞🧟",
    "🐶 Animals": "🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🙈🙉🙊🐒🐔🐧🐦🐤🦆🦅🦉🦇🐺🐗🐴🦄🐝🐛🦋🐌🐞🐜🦟🦗🕷🦂🐢🐍🦎🦖🦕🐙🦑🦐🦞🦀🐡🐠🐟🐬🐳🐋🦈🐊🐅🐆🦓🦍🦧🐘🦛🦏🐪🐫🦒🦘🐃🐂🐄🐎🐖🐏🐑🦙🐐🦌🐕🐩🦮🐈🐓🦃🦚🦜🦢🦩🕊🐇🦝🦨🦡🦦🦥🐁🐀🐿🦔🌵🎄🌲🌳🌴🌱🌿☘🍀🍁🍂🍃🌺🌸🌼🌻🌞🌝🌛⭐🌟✨⚡🔥🌈☀⛅☁🌧⛈❄☃🌊",
    "🍕 Food": "🍏🍎🍐🍊🍋🍌🍉🍇🍓🫐🍈🍒🍑🥭🍍🥥🥝🍅🍆🥑🥦🥬🥒🌶🌽🥕🧄🧅🥔🍠🥐🥯🍞🥖🥨🧀🥚🍳🧈🥞🧇🥓🥩🍗🍖🌭🍔🍟🍕🥪🥙🧆🌮🌯🥗🥘🥫🍝🍜🍲🍛🍣🍱🥟🍤🍙🍚🍘🍥🥠🥮🍢🍡🍧🍨🍦🥧🧁🍰🎂🍮🍭🍬🍫🍿🍩🍪🌰🥜🍯🥛🍼☕🍵🧃🥤🧋🍶🍺🧊",
    "⚽ Activities": "⚽🏀🏈⚾🥎🎾🏐🏉🥏🎱🪀🏓🏸🏒🏑🥍🏏🥅⛳🪁🏹🎣🤿🥊🥋🎽🛹🛼🛷⛸🥌🎿⛷🏂🪂🏋🤼🤸⛹🤺🤾🏌🏇🧘🏄🏊🤽🚣🧗🚵🚴🏆🥇🥈🥉🏅🎖🎗🎫🎟🎪🤹🎭🩰🎨🎬🎤🎧🎼🎹🥁🎷🎺🎸🪕🎻🎲♟🎯🎳🎮🎰🧩",
    "🚀 Travel": "🚗🚕🚙🚌🚎🏎🚓🚑🚒🚐🛻🚚🚛🚜🏍🛵🚲🛴🚨🚔🚍🚘🚖🚡🚠🚟🚃🚋🚞🚝🚄🚅🚈🚂🚆🚇🚊🚉✈🛫🛬🛩💺🛰🚀🛸🚁🛶⛵🚤🛥🛳⛴🚢⚓🗺🗿🗽🗼🏰🏯🏟🎡🎢🎠⛲⛱🏖🏝🏜🌋⛰🏔🗻🏕⛺🏠🏡🏘🏚🏗🏭🏢🏬🏣🏤🏥🏦🏨🏪🏫🏩💒🏛⛪🕌🕍🛕🕋⛩",
    "❤️ Symbols": "❤🧡💛💚💙💜🖤🤍🤎💔❣💕💞💓💗💖💘💝💟☮✝☪🕉☸✡🔯🕎☯☦🛐⛎♈♉♊♋♌♍♎♏♐♑♒♓🆔⚛🉑☢☣📴📳🈶🈚🈸🈺🈷✴🆚💮🉐㊙㊗🈴🈵🈹🈲🅰🅱🆎🆑🅾🆘❌⭕🛑⛔📛🚫💯💢♨🚷🚯🚳🚱🔞📵🚭❗❕❓❔‼⁉🔅🔆〽⚠🚸🔱⚜🔰♻✅🈯💹❇✳❎🌐💠Ⓜ🌀💤🏧🚾♿🅿🛗🈳🈂🛂🛃🛄🛅",
    "Ω Math & text": "±×÷≠≈≤≥∞√∑∏∫∂∆∇πΩαβγδεθλμσφψω°′″‰€£¥¢₹₩₽©®™§¶†‡•…–—«»‹›“”‘’¿¡←↑→↓↔↕⇐⇒⇔↺↻★☆✓✔✗✘☐☑☒♠♣♥♦♪♫☀☁☂☃☎☏✉✂✏✒⌘⌥⇧⏎⌫⌨",
  };
  APPS.charmap = { name: "Character Map", icon: I.charmap, group: A, single: true, open() {
    const w = openWindow({ app: "charmap", title: "Character Map", icon: I.charmap, w: 640, h: 520, minW: 420, minH: 360 });
    w.body.classList.add("charapp");
    let cat = store.get("cmCat", Object.keys(CHARS)[0]), recent = store.get("cmRecent", []);
    function draw() {
      const chars = [...new Intl.Segmenter().segment(CHARS[cat])].map((s) => s.segment).filter((c) => c.trim());
      w.body.innerHTML = `<div class="cm-cats">${Object.keys(CHARS).map((c) => `<button class="${c === cat ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>
        ${recent.length ? `<div class="cm-recent"><small>Recently used</small>${recent.map((c) => `<button data-ch="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}
        <div class="cm-grid">${chars.map((c) => `<button data-ch="${esc(c)}">${esc(c)}</button>`).join("")}</div><div class="cm-foot"><input class="txt cm-box" placeholder="Click characters to build text here"><button class="btn primary cm-copy">Copy</button></div>`;
      $$("[data-c]", w.body).forEach((b) => b.addEventListener("click", () => { cat = b.dataset.c; store.set("cmCat", cat); draw(); }));
      const box = w.body.querySelector(".cm-box"); box.value = w.boxText || "";
      $$("[data-ch]", w.body).forEach((b) => b.addEventListener("click", () => { const c = b.dataset.ch; box.value += c; w.boxText = box.value; recent = [c, ...recent.filter((x) => x !== c)].slice(0, 16); store.set("cmRecent", recent); navigator.clipboard.writeText(c).then(() => toast(`Copied ${c}`), () => {}); }));
      box.addEventListener("input", () => { w.boxText = box.value; });
      w.body.querySelector(".cm-copy").addEventListener("click", () => navigator.clipboard.writeText(box.value).then(() => toast("Copied!"), () => { box.select(); toast("Press Ctrl+C to copy"); }));
    }
    draw(); return w;
  } };

  /* ---- Video player ---- */
  APPS.video = { name: "Videos", icon: I.video, group: A, open(path) {
    const w = openWindow({ app: "video", title: "Videos", icon: I.video, w: 800, h: 520, minW: 420, minH: 300 });
    w.body.classList.add("vidapp");
    w.body.innerHTML = `<div class="vd-stage"><video controls playsinline></video><div class="vd-empty">🎬<p>Open a video from your Videos folder, or upload one.</p><div><button class="btn primary" data-a="open">Open…</button><button class="btn" data-a="up">Upload video</button></div></div></div>
      <div class="vd-bar"><button class="tool txt" data-a="open">📂 Open</button><button class="tool txt" data-a="up">⬆️ Upload</button><span class="sep"></span><button class="tool" data-a="prev" title="Previous">⏮</button><button class="tool" data-a="next" title="Next">⏭</button><select class="txt vd-speed">${[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => `<option value="${s}" ${s === 1 ? "selected" : ""}>${s}×</option>`).join("")}</select><label><input type="checkbox" class="vd-loop"> Loop</label><span class="vd-name"></span></div><input type="file" accept="video/*" multiple hidden>`;
    const v = w.body.querySelector("video"); let url = null, cur = null, list = [];
    v.volume = S.volume / 100;
    async function show(p) {
      const n = await FS.read(p); if (!n) return; cur = p; if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(n.data); v.src = url; v.play().catch(() => {});
      w.body.querySelector(".vd-empty").hidden = true; w.body.querySelector(".vd-name").textContent = n.name; w.setTitle(n.name + " – Videos"); N.addRecent(p);
      list = (await FS.list(FS.parentOf(p))).filter((x) => N.kindOf(x) === "video").map((x) => x.path);
    }
    const fileIn = w.body.querySelector("input[type=file]");
    fileIn.addEventListener("change", async () => { const files = [...fileIn.files]; await N.uploadFiles(files, "/Videos"); fileIn.value = ""; const vids = (await FS.list("/Videos")).filter((x) => N.kindOf(x) === "video").sort((a, b) => b.mtime - a.mtime); if (vids[0]) show(vids[0].path); });
    w.body.addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return; const i = list.indexOf(cur);
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Videos", kinds: ["video"] }); if (p) show(p); }
      if (a.dataset.a === "up") fileIn.click();
      if (a.dataset.a === "prev" && list.length) show(list[(i - 1 + list.length) % list.length]);
      if (a.dataset.a === "next" && list.length) show(list[(i + 1) % list.length]);
    });
    w.body.querySelector(".vd-speed").addEventListener("change", (e) => { v.playbackRate = +e.target.value; });
    w.body.querySelector(".vd-loop").addEventListener("change", (e) => { v.loop = e.target.checked; });
    w.onKey = (e) => { if (e.target.tagName === "SELECT") return; if (e.key === " ") { e.preventDefault(); v.paused ? v.play() : v.pause(); } if (e.key === "ArrowRight") v.currentTime += 5; if (e.key === "ArrowLeft") v.currentTime -= 5; if (e.key === "f") v.requestFullscreen && v.requestFullscreen().catch(() => {}); };
    w.onClose = () => { v.pause(); if (url) URL.revokeObjectURL(url); return true; };
    if (path) show(path);
    return w;
  } };

  /* =====================================================================
     SYSTEM
     ===================================================================== */
  /* ---- Run box ---- */
  APPS.run = { name: "Run", icon: I.run, single: true, open() {
    const w = openWindow({ app: "run", title: "Run", icon: I.run, w: 420, h: 220, resizable: false });
    w.body.classList.add("runapp");
    const hist = store.get("runHist", []);
    w.body.innerHTML = `<div class="rn-row">${I.run}<p>Type the name of an app, a folder, a file or a website, and Nova OS will open it for you.</p></div><label class="rn-in">Open: <input class="txt" list="rn-hist" spellcheck="false" autocomplete="off"><datalist id="rn-hist">${hist.map((h) => `<option value="${esc(h)}">`).join("")}</datalist></label><div class="rn-btns"><button class="btn primary" data-a="ok">OK</button><button class="btn" data-a="cancel">Cancel</button></div>`;
    const inp = w.body.querySelector("input"); inp.value = hist[0] || "";
    const aliases = { calc: "calculator", cmd: "terminal", explorer: "files", notepad: "notepad", mspaint: "paint", paint: "paint", taskmgr: "taskmgr", control: "settings", winver: "settings", browser: "browser", chrome: "browser", music: "music", snake: "snake", mines: "minesweeper", cards: "solitaire" };
    async function go() {
      const v = inp.value.trim(); if (!v) return;
      store.set("runHist", [v, ...hist.filter((h) => h !== v)].slice(0, 15));
      const low = v.toLowerCase();
      const id = aliases[low] || Object.keys(APPS).find((k) => k === low || APPS[k].name.toLowerCase() === low);
      if (id) { w.close(); launch(id, id === "settings" && low === "winver" ? "about" : undefined); return; }
      const asPath = FS.norm(v.startsWith("/") ? v : "/" + v.replace(/^~\/?/, ""));
      if (await FS.get(asPath)) { w.close(); N.openPath(asPath); return; }
      if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(v) || /^https?:\/\//i.test(v)) { w.close(); launch("browser", v); return; }
      N.dialog({ title: "Run", message: `Nova OS can't find "${v}". Make sure you typed the name correctly, then try again.`, icon: I.run });
    }
    w.body.querySelector("[data-a='ok']").addEventListener("click", go);
    w.body.querySelector("[data-a='cancel']").addEventListener("click", () => w.close());
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); if (e.key === "Escape") w.close(); });
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
    return w;
  } };

  /* ---- Keyboard shortcuts guide ---- */
  APPS.shortcuts = { name: "Keyboard Shortcuts", icon: I.shortcuts, single: true, open() {
    const w = openWindow({ app: "shortcuts", title: "Keyboard Shortcuts", icon: I.shortcuts, w: 600, h: 560, minW: 400, minH: 320 });
    w.body.classList.add("keysapp");
    const K = (k) => k.split("+").map((x) => `<kbd>${esc(x)}</kbd>`).join("+");
    const sec = [
      ["Nova OS", [["Ctrl+Alt+S", "Open the Start menu"], ["Ctrl+Alt+R", "Run box"], ["Ctrl+Alt+E", "Open Files"], ["Ctrl+Alt+V", "Task View (see all windows)"], ["Ctrl+Alt+[ / ]", "Previous / next desktop"], ["Ctrl+Alt+M", "Minimize everything"], ["Ctrl+Alt+L", "Lock Nova OS"], ["Ctrl+Alt+K", "This list"], ["Esc", "Close menus"]]],
      ["Windows", [["Ctrl+Alt+←", "Snap window to the left half"], ["Ctrl+Alt+→", "Snap window to the right half"], ["Ctrl+Alt+↑", "Maximize (or snap to a top corner)"], ["Ctrl+Alt+↓", "Restore / minimize"], ["Drag to an edge", "Snap to half or a corner"], ["Double-click title", "Maximize / restore"]]],
      ["Files", [["Ctrl+C / Ctrl+X", "Copy / cut the selected file"], ["Ctrl+V", "Paste"], ["Delete", "Move to the Recycle Bin"], ["F2", "Rename"], ["Alt+Enter", "Properties"], ["Backspace", "Go back"]]],
      ["Notepad & Code Editor", [["Ctrl+S", "Save"], ["Ctrl+F", "Find"], ["Ctrl+H", "Find and replace"], ["F3", "Find next"], ["F5", "Insert time and date"], ["Ctrl+Enter", "Run code (Code Editor)"]]],
      ["Games", [["Arrow keys / WASD", "Move (Snake, 2048, Breakout)"], ["Space", "Flap / launch / restart"], ["1–9", "Fill a square (Sudoku, Tic-Tac-Toe)"], ["Right-click", "Flag a mine (Minesweeper)"]]],
    ];
    w.body.innerHTML = sec.map(([t, rows]) => `<h3>${t}</h3><div class="ks-list">${rows.map(([k, d]) => `<div><span>${K(k)}</span><span>${esc(d)}</span></div>`).join("")}</div>`).join("") + `<p class="ks-note">Shortcuts use Ctrl+Alt because your real browser keeps keys like Ctrl+T, Ctrl+W and the Windows key for itself.</p>`;
    return w;
  } };

  /* ---- Live wallpapers ---- */
  Object.assign(N.WP, {
    "live-stars": { name: "✨ Live: Starfield", css: "#03030c", live: "stars" },
    "live-bubbles": { name: "✨ Live: Bubbles", css: "linear-gradient(160deg,#0b2a4a,#123e6b)", live: "bubbles" },
    "live-aurora": { name: "✨ Live: Aurora", css: "#04101e", live: "aurora" },
    "live-rain": { name: "✨ Live: Neon Rain", css: "#07021a", live: "rain" },
  });
  let liveRaf = 0, liveCv = null;
  function liveWallpaper() {
    const wp = N.WP[S.wallpaper]; const kind = wp && wp.live;
    if (!kind) { if (liveCv) { cancelAnimationFrame(liveRaf); liveCv.remove(); liveCv = null; } return; }
    if (liveCv && liveCv.dataset.kind === kind) return;
    if (liveCv) { cancelAnimationFrame(liveRaf); liveCv.remove(); }
    liveCv = el("canvas", "live-wp"); liveCv.dataset.kind = kind; $("#wallpaper").appendChild(liveCv);
    const g = liveCv.getContext("2d"); let W = 0, H = 0;
    const size = () => { W = liveCv.width = innerWidth; H = liveCv.height = innerHeight; }; size(); addEventListener("resize", size);
    const P = Array.from({ length: kind === "stars" ? 350 : kind === "bubbles" ? 40 : kind === "rain" ? 160 : 5 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, z: Math.random(), r: 8 + Math.random() * 40, v: 0.3 + Math.random() * 1.2, h: Math.random() * 360 }));
    let t = 0;
    const frame = () => {
      liveRaf = requestAnimationFrame(frame); if (document.hidden) return; t += 1;
      if (kind === "stars") { g.fillStyle = "#03030c"; g.fillRect(0, 0, W, H); for (const p of P) { p.x -= p.z * 0.6; if (p.x < 0) { p.x = W; p.y = Math.random() * H; } g.fillStyle = `rgba(255,255,255,${0.3 + p.z * 0.7})`; const s = 0.5 + p.z * 1.8; g.fillRect(p.x, p.y, s, s); } }
      else if (kind === "bubbles") { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#0b2a4a"); gr.addColorStop(1, "#123e6b"); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (const p of P) { p.y -= p.v * 0.6; p.x += Math.sin((t + p.h) / 60) * 0.3; if (p.y < -p.r) { p.y = H + p.r; p.x = Math.random() * W; } g.strokeStyle = `hsla(${190 + p.h / 6},90%,75%,.35)`; g.fillStyle = `hsla(${190 + p.h / 6},90%,70%,.08)`; g.lineWidth = 1.5; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); g.stroke(); } }
      else if (kind === "aurora") { g.fillStyle = "#04101e"; g.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { g.beginPath(); const hue = [150, 175, 280, 200][i]; for (let x = 0; x <= W; x += 20) { const y = H * (0.25 + i * 0.08) + Math.sin(x / 180 + t / 90 + i) * 40 + Math.sin(x / 70 + t / 50) * 12; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineTo(W, H); g.lineTo(0, H); g.closePath(); const gr = g.createLinearGradient(0, H * 0.2, 0, H * 0.8); gr.addColorStop(0, `hsla(${hue},90%,60%,.25)`); gr.addColorStop(1, "transparent"); g.fillStyle = gr; g.fill(); } }
      else { g.fillStyle = "rgba(7,2,26,.35)"; g.fillRect(0, 0, W, H); for (const p of P) { p.y += 4 + p.v * 5; if (p.y > H) { p.y = -20; p.x = Math.random() * W; } g.strokeStyle = `hsla(${p.h > 180 ? 310 : 185},100%,65%,.7)`; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y + 18); g.stroke(); } }
    };
    frame();
  }
  on("theme", liveWallpaper);
  /* ---- Wallpaper slideshow ---- */
  let slideT = 0;
  function slideshow() {
    clearInterval(slideT); if (!S.slideMin) return;
    slideT = setInterval(() => { const keys = Object.keys(N.WP).filter((k) => !N.WP[k].live); const i = keys.indexOf(S.wallpaper); S.wallpaper = keys[(i + 1) % keys.length]; save(); N.applyTheme(); }, S.slideMin * 60000);
  }

  /* ---- Desktop pet ---- */
  let petEl = null, petRaf = 0;
  function pet() {
    if (petEl) { cancelAnimationFrame(petRaf); petEl.remove(); petEl = null; }
    if (!S.pet) return;
    petEl = el("div", "nova-pet", `<span>${esc(S.petType || "🐈")}</span>`); $("#os").appendChild(petEl);
    let x = 80, dir = 1, pause = 0, jump = 0;
    const frame = () => {
      petRaf = requestAnimationFrame(frame); if (!petEl) return;
      if (pause > 0) pause--; else { x += dir * 0.9; if (x > innerWidth - 60 || x < 10 || Math.random() < 0.003) { dir *= -1; if (Math.random() < 0.5) pause = 90 + rnd(200); } }
      if (jump > 0) jump--;
      const hop = jump ? Math.sin(jump / 30 * Math.PI) * 30 : Math.abs(Math.sin(x / 8)) * (pause ? 0 : 3);
      petEl.style.transform = `translate(${x}px, ${-hop}px)`; petEl.firstChild.style.transform = dir > 0 ? "scaleX(-1)" : "";
    };
    petEl.addEventListener("click", () => { jump = 30; const h = el("i", "pet-heart", "❤️"); petEl.appendChild(h); setTimeout(() => h.remove(), 900); N.sound("tick"); });
    frame();
  }
  on("pet", pet);

  /* ---- Settings: "More" section ---- */
  N.settingsSections.push({ key: "more", icon: "✨", name: "More", render(main, redraw) {
    const lives = Object.entries(N.WP).filter(([, w]) => w.live);
    main.innerHTML = `<h2>More</h2>
      <h3>Animated wallpapers</h3><div class="st-wps">${lives.map(([k, w]) => `<button class="st-wp ${S.wallpaper === k ? "on" : ""}" data-wp="${k}" style="background:${esc(w.css)}"><span>${esc(w.name)}</span></button>`).join("")}</div>
      <div class="st-row"><span>Wallpaper slideshow<small>Switch to the next wallpaper every few minutes</small></span><select class="txt" id="mo-slide">${[[0, "Off"], [1, "Every minute"], [5, "Every 5 minutes"], [15, "Every 15 minutes"], [30, "Every 30 minutes"], [60, "Every hour"]].map(([v, n]) => `<option value="${v}" ${S.slideMin == v ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <h3>Virtual desktops</h3><div class="st-row"><span>Desktops<small>You have ${S.desks || 1} desktop${(S.desks || 1) > 1 ? "s" : ""}. Use the Task View button on the taskbar (or Ctrl+Alt+V) to switch and add more.</small></span><button class="btn" id="mo-tv">Open Task View</button></div>
      <h3>Help</h3><div class="st-row"><span>Keyboard shortcuts<small>All the shortcuts Nova OS knows</small></span><button class="btn" id="mo-keys">Show shortcuts</button></div>
      <div class="st-row"><span>Game scores<small>Best scores and times for the Arcade games</small></span><button class="btn danger" id="mo-reset">Reset scores</button></div>`;
    $$("[data-wp]", main).forEach((b) => b.addEventListener("click", () => { S.wallpaper = b.dataset.wp; save(); N.applyTheme(); redraw(); }));
    main.querySelector("#mo-slide").addEventListener("change", (e) => { S.slideMin = +e.target.value; save(); slideshow(); toast(S.slideMin ? "Slideshow on" : "Slideshow off"); });
    main.querySelector("#mo-tv").addEventListener("click", () => N.taskView());
    main.querySelector("#mo-keys").addEventListener("click", () => launch("shortcuts"));
    main.querySelector("#mo-reset").addEventListener("click", async () => { if (!(await N.confirmBox("Reset all your best game scores?", "Reset"))) return; Object.keys(localStorage).filter((k) => k.startsWith("novaos:best:")).forEach((k) => localStorage.removeItem(k)); toast("Scores reset"); });
  } });

  // start the extras
  liveWallpaper(); slideshow(); pet();
})();
