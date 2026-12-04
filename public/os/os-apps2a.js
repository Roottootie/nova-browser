/* ================= Nova OS 1.4: Office + Creative packs ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, FS, APPS, I, el, $, $$, esc, store, openWindow, toast, fileDialog, ask, confirmBox, launch } = N;
  const ic = (bg, inner) => `<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="${bg}"/>${inner}</svg>`;
  Object.assign(I, {
    writer: ic("#2b5bd7", '<rect x="13" y="10" width="22" height="28" rx="2" fill="#fff"/><path d="M17 17h14M17 22h14M17 27h10" stroke="#2b5bd7" stroke-width="2.2" stroke-linecap="round"/><text x="33" y="40" font-size="13" font-weight="900" font-family="Arial" fill="#ffd34d">W</text>'),
    sheets: ic("#14864a", '<rect x="11" y="11" width="26" height="26" rx="2" fill="#fff"/><path d="M11 19h26M11 27h26M20 11v26M29 11v26" stroke="#14864a" stroke-width="1.6"/><rect x="20.8" y="19.8" width="7.4" height="6.4" fill="#7ee2a8"/>'),
    slides: ic("#d9541e", '<rect x="9" y="12" width="30" height="20" rx="2" fill="#fff"/><path d="M24 32v5M18 39h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><rect x="13" y="16" width="12" height="3" rx="1" fill="#d9541e"/><rect x="13" y="22" width="22" height="2" rx="1" fill="#f3a17e"/><rect x="13" y="26" width="16" height="2" rx="1" fill="#f3a17e"/>'),
    photo: ic("#0f9fb0", '<rect x="9" y="13" width="30" height="22" rx="3" fill="#e9fbff"/><circle cx="18" cy="21" r="3.5" fill="#ffd34d"/><path d="M11 33l9-9 6 6 4-3 7 6z" fill="#0f9fb0"/><path d="M33 9l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff"/>'),
    pixel: ic("#262040", '<g fill="#ff2bd6"><rect x="12" y="12" width="6" height="6"/><rect x="30" y="12" width="6" height="6"/></g><g fill="#00f3ff"><rect x="18" y="18" width="12" height="6"/><rect x="12" y="24" width="24" height="6"/></g><g fill="#ffe14d"><rect x="12" y="30" width="6" height="6"/><rect x="30" y="30" width="6" height="6"/></g>'),
    beat: ic("#1d1b3a", '<g fill="#ff2bd6"><rect x="10" y="12" width="5" height="5" rx="1"/><rect x="22" y="12" width="5" height="5" rx="1"/></g><g fill="#00f3ff"><rect x="16" y="20" width="5" height="5" rx="1"/><rect x="34" y="20" width="5" height="5" rx="1"/></g><g fill="#ffe14d"><rect x="10" y="28" width="5" height="5" rx="1"/><rect x="28" y="28" width="5" height="5" rx="1"/></g><g fill="#39ff88"><rect x="22" y="36" width="5" height="3" rx="1"/></g>'),
  });
  const OFF = "Office", CRE = "Creative";
  const saveFile = async (cur, def, ext, kinds, data, mime) => { let p = cur; if (!p) { p = await fileDialog({ mode: "save", dir: "/Documents", name: def, kinds, ext }); if (!p) return null; } await FS.write(p, data, mime); N.addRecent(p); toast("Saved " + FS.nameOf(p)); return p; };

  /* =====================================================================
     WRITER (word processor)
     ===================================================================== */
  APPS.writer = { name: "Nova Writer", icon: I.writer, group: OFF, store: true, cat: "Office", desc: "Write essays, stories and letters with fonts, colors, lists, tables and pictures.", open(path) {
    const w = openWindow({ app: "writer", title: "Untitled – Nova Writer", icon: I.writer, w: 900, h: 640, minW: 480, minH: 360 });
    w.body.classList.add("wrapp");
    const FONTS = ["Calibri, Segoe UI, sans-serif", "Georgia, serif", "Times New Roman, serif", "Arial, sans-serif", "Verdana, sans-serif", "Comic Sans MS, Comic Neue, cursive", "Courier New, monospace", "Trebuchet MS, sans-serif"];
    const tb = (cmd, label, title, val) => `<button class="tool" data-c="${cmd}" ${val ? `data-v="${val}"` : ""} title="${title}">${label}</button>`;
    w.body.innerHTML = `<div class="wr-bar"><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><button class="tool txt" data-a="saveas">Save as…</button><span class="sep"></span>
      <select class="txt wr-style" title="Style"><option value="p">Normal</option><option value="h1">Title</option><option value="h2">Heading</option><option value="h3">Subheading</option><option value="blockquote">Quote</option></select>
      <select class="txt wr-font" title="Font">${FONTS.map((f) => `<option value="${esc(f)}">${esc(f.split(",")[0])}</option>`).join("")}</select>
      <select class="txt wr-size" title="Size">${[[1, "Tiny"], [2, "Small"], [3, "Normal"], [4, "Big"], [5, "Bigger"], [6, "Huge"], [7, "Giant"]].map(([v, n]) => `<option value="${v}" ${v === 3 ? "selected" : ""}>${n}</option>`).join("")}</select><span class="sep"></span>
      ${tb("bold", "<b>B</b>", "Bold (Ctrl+B)")}${tb("italic", "<i>I</i>", "Italic (Ctrl+I)")}${tb("underline", "<u>U</u>", "Underline (Ctrl+U)")}${tb("strikeThrough", "<s>S</s>", "Strikethrough")}
      <label class="tool wr-col" title="Text color">A<input type="color" value="#e8336d" data-cc="foreColor"></label><label class="tool wr-col" title="Highlight">🖍<input type="color" value="#fff176" data-cc="hiliteColor"></label><span class="sep"></span>
      ${tb("justifyLeft", "⯇", "Align left")}${tb("justifyCenter", "≡", "Center")}${tb("justifyRight", "⯈", "Align right")}${tb("insertUnorderedList", "•", "Bullet list")}${tb("insertOrderedList", "1.", "Numbered list")}<span class="sep"></span>
      <button class="tool" data-a="img" title="Insert picture">🖼</button><button class="tool" data-a="table" title="Insert table">▦</button><button class="tool" data-a="emoji" title="Insert emoji">😀</button><button class="tool" data-c="insertHorizontalRule" title="Line">―</button>${tb("undo", "↶", "Undo")}${tb("redo", "↷", "Redo")}</div>
      <div class="wr-scroll"><div class="wr-page" contenteditable="true" spellcheck="true"><h1>My document</h1><p>Start typing here…</p></div></div><div class="wr-status"><span class="wr-count">0 words</span><span>Saved files go to your Documents folder</span></div>`;
    const page = $(".wr-page", w.body); let file = null, changed = false;
    document.execCommand("styleWithCSS", false, true);
    const title = () => w.setTitle((changed ? "• " : "") + (file ? FS.nameOf(file) : "Untitled") + " – Nova Writer");
    const count = () => { const t = page.innerText.trim(); $(".wr-count", w.body).textContent = (t ? t.split(/\s+/).length : 0) + " words · " + t.length + " characters"; };
    page.addEventListener("input", () => { changed = true; title(); count(); });
    const exec = (c, v) => { page.focus(); document.execCommand(c, false, v); changed = true; title(); };
    const html = () => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(file ? FS.nameOf(file) : "Document")}</title><style>body{font-family:Calibri,Segoe UI,sans-serif;max-width:800px;margin:40px auto;line-height:1.5}table{border-collapse:collapse}td{border:1px solid #999;padding:6px 10px}img{max-width:100%}</style></head><body>${page.innerHTML}</body></html>`;
    async function load(p) { const t = await FS.readText(p); if (t == null) return; const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(t); page.innerHTML = /\.html?$/i.test(p) ? (body ? body[1] : t) : esc(t).replace(/\n/g, "<br>"); file = p; changed = false; title(); count(); N.addRecent(p); }
    w.body.addEventListener("click", async (e) => {
      const c = e.target.closest("[data-c]"); if (c) { exec(c.dataset.c, c.dataset.v); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "new") { if (changed && !(await confirmBox("Start a new document? Unsaved changes will be lost.", "New"))) return; page.innerHTML = "<p><br></p>"; file = null; changed = false; title(); count(); }
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["text"] }); if (p) load(p); }
      if (a.dataset.a === "save" || a.dataset.a === "saveas") { const p = await saveFile(a.dataset.a === "save" ? file && /\.html?$/i.test(file) ? file : null : null, "My document.html", "html", ["text"], html(), "text/html"); if (p) { file = p; changed = false; title(); } }
      if (a.dataset.a === "img") { const p = await fileDialog({ mode: "open", dir: "/Pictures", kinds: ["image"] }); if (!p) return; const n = await FS.read(p); const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(n.data); }); exec("insertHTML", `<img src="${url}" alt="" style="max-width:100%">`); }
      if (a.dataset.a === "table") { const r = +(await ask("How many rows?", "3")) || 3, c2 = +(await ask("How many columns?", "3")) || 3; exec("insertHTML", `<table>${Array.from({ length: Math.min(30, r) }, () => `<tr>${"<td>&nbsp;</td>".repeat(Math.min(12, c2))}</tr>`).join("")}</table><p><br></p>`); }
      if (a.dataset.a === "emoji") { const em = ["😀", "😂", "😍", "🤔", "👍", "🎉", "❤️", "⭐", "🔥", "✅", "📌", "🚀"]; N.menu(em.map((x) => ({ label: x, act: () => exec("insertText", x) })), e.clientX, e.clientY); }
    });
    $(".wr-style", w.body).addEventListener("change", (e) => exec("formatBlock", e.target.value));
    $(".wr-font", w.body).addEventListener("change", (e) => exec("fontName", e.target.value));
    $(".wr-size", w.body).addEventListener("change", (e) => exec("fontSize", e.target.value));
    $$("[data-cc]", w.body).forEach((inp) => inp.addEventListener("input", () => exec(inp.dataset.cc, inp.value)));
    w.onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); w.body.querySelector("[data-a='save']").click(); } };
    w.onClose = async () => (!changed || await confirmBox("Close without saving your changes?", "Close"));
    count(); if (path) load(path); setTimeout(() => page.focus(), 60); return w;
  } };

  /* =====================================================================
     SHEETS (spreadsheet with formulas)
     ===================================================================== */
  const COLS = 26, ROWS = 60, colName = (c) => String.fromCharCode(65 + c), cellId = (c, r) => colName(c) + (r + 1);
  const parseRef = (s) => { const m = /^([A-Z])(\d+)$/i.exec(s); return m ? { c: m[1].toUpperCase().charCodeAt(0) - 65, r: +m[2] - 1 } : null; };
  function formulaEngine(getRaw) {
    const cache = new Map(), busy = new Set();
    function val(id) {
      id = id.toUpperCase(); if (cache.has(id)) return cache.get(id); if (busy.has(id)) return "#LOOP"; busy.add(id);
      const raw = getRaw(id); let v;
      if (raw == null || raw === "") v = ""; else if (String(raw).startsWith("=")) { try { v = evalExpr(String(raw).slice(1)); } catch (e) { v = "#ERROR"; } } else { const n = Number(raw); v = raw !== "" && !isNaN(n) ? n : raw; }
      busy.delete(id); cache.set(id, v); return v;
    }
    function range(a, b) { const A = parseRef(a), B = parseRef(b), out = []; if (!A || !B) throw new Error("ref"); for (let r = Math.min(A.r, B.r); r <= Math.max(A.r, B.r); r++) for (let c = Math.min(A.c, B.c); c <= Math.max(A.c, B.c); c++) out.push(val(cellId(c, r))); return out; }
    const FN = {
      SUM: (a) => a.flat().filter((x) => typeof x === "number").reduce((s, x) => s + x, 0),
      AVERAGE: (a) => { const n = a.flat().filter((x) => typeof x === "number"); return n.length ? n.reduce((s, x) => s + x, 0) / n.length : 0; },
      MIN: (a) => Math.min(...a.flat().filter((x) => typeof x === "number")), MAX: (a) => Math.max(...a.flat().filter((x) => typeof x === "number")),
      COUNT: (a) => a.flat().filter((x) => typeof x === "number").length, ROUND: (a) => { const p = 10 ** (a[1] || 0); return Math.round(a[0] * p) / p; },
      ABS: (a) => Math.abs(a[0]), SQRT: (a) => Math.sqrt(a[0]), IF: (a) => (a[0] ? a[1] : a[2] ?? ""), CONCAT: (a) => a.flat().join(""), LEN: (a) => String(a[0]).length,
      UPPER: (a) => String(a[0]).toUpperCase(), LOWER: (a) => String(a[0]).toLowerCase(), RAND: () => Math.random(), PI: () => Math.PI, TODAY: () => new Date().toLocaleDateString(),
    };
    function evalExpr(src) {
      const toks = src.match(/\s*("[^"]*"|\d+\.?\d*|[A-Za-z]+\d*|<=|>=|<>|[-+*/^(),:<>=&%])/g); if (!toks) throw new Error("empty"); let i = 0;
      const peek = () => (toks[i] || "").trim(), next = () => (toks[i++] || "").trim();
      const cmp = () => { let l = add(); while (["<", ">", "=", "<=", ">=", "<>"].includes(peek())) { const o = next(), r = add(); l = o === "<" ? l < r : o === ">" ? l > r : o === "=" ? l == r : o === "<=" ? l <= r : o === ">=" ? l >= r : l != r; } return l; };
      const add = () => { let l = mul(); while (["+", "-", "&"].includes(peek())) { const o = next(), r = mul(); l = o === "&" ? String(l) + String(r) : o === "+" ? Number(l) + Number(r) : Number(l) - Number(r); } return l; };
      const mul = () => { let l = pow(); while (["*", "/"].includes(peek())) { const o = next(), r = pow(); l = o === "*" ? l * r : r === 0 ? (() => { throw new Error("div0"); })() : l / r; } return l; };
      const pow = () => { let l = unary(); while (peek() === "^") { next(); l = l ** unary(); } return l; };
      const unary = () => { if (peek() === "-") { next(); return -unary(); } if (peek() === "+") { next(); return unary(); } return prim(); };
      function prim() {
        const t = next(); if (!t) throw new Error("end");
        if (t === "(") { const v = cmp(); next(); return v; }
        if (/^"/.test(t)) return t.slice(1, -1);
        if (/^\d/.test(t)) { let v = Number(t); if (peek() === "%") { next(); v /= 100; } return v; }
        if (/^[A-Za-z]+$/.test(t) && peek() === "(") { next(); const args = []; while (peek() !== ")" && i < toks.length) { args.push(arg()); if (peek() === ",") next(); } next(); const f = FN[t.toUpperCase()]; if (!f) throw new Error("fn"); return f(args); }
        if (/^[A-Za-z]\d+$/.test(t)) { const v = val(t); return v === "" ? 0 : v; }
        if (/^true$/i.test(t)) return true; if (/^false$/i.test(t)) return false;
        throw new Error("bad");
      }
      function arg() { if (/^[A-Za-z]\d+$/.test(peek()) && (toks[i + 1] || "").trim() === ":") { const a = next(); next(); const b = next(); return range(a, b); } return cmp(); }
      const v = cmp(); if (i < toks.length) throw new Error("extra"); return v;
    }
    return { val, clear: () => cache.clear() };
  }
  APPS.sheets = { name: "Nova Sheets", icon: I.sheets, group: OFF, store: true, cat: "Office", desc: "A spreadsheet with formulas like =SUM(A1:A10), colors and CSV import/export.", open(path) {
    const w = openWindow({ app: "sheets", title: "Untitled – Nova Sheets", icon: I.sheets, w: 980, h: 620, minW: 520, minH: 340 });
    w.body.classList.add("shapp");
    let data = {}, fmt = {}, sel = { c: 0, r: 0 }, file = null, changed = false, editing = false;
    w.body.innerHTML = `<div class="sh-bar"><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><button class="tool txt" data-a="csv">Export CSV</button><span class="sep"></span><button class="tool" data-f="b" title="Bold"><b>B</b></button><button class="tool" data-f="i" title="Italic"><i>I</i></button><label class="tool wr-col" title="Fill color">🎨<input type="color" value="#fff3a3" data-f="bg"></label><label class="tool wr-col" title="Text color">A<input type="color" value="#d12f2f" data-f="fg"></label><button class="tool" data-f="clear" title="Clear formatting">⌫</button><span class="sep"></span><button class="tool txt" data-a="sum" title="Add a SUM below the selected cell">Σ Sum</button><button class="tool txt" data-a="help">? Formulas</button></div>
      <div class="sh-fx"><b class="sh-ref">A1</b><span>fx</span><input class="txt sh-in" spellcheck="false" placeholder="Type a value or a formula like =A1+B1"></div>
      <div class="sh-wrap"><table class="sh-grid"><thead><tr><th></th>${Array.from({ length: COLS }, (_, c) => `<th>${colName(c)}</th>`).join("")}</tr></thead><tbody>${Array.from({ length: ROWS }, (_, r) => `<tr><th>${r + 1}</th>${Array.from({ length: COLS }, (_, c) => `<td data-c="${c}" data-r="${r}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    const grid = $(".sh-grid", w.body), fx = $(".sh-in", w.body), refEl = $(".sh-ref", w.body);
    const td = (c, r) => grid.tBodies[0].rows[r].cells[c + 1];
    let eng = formulaEngine((id) => data[id]);
    function paint() { eng = formulaEngine((id) => data[id]); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const id = cellId(c, r), cell = td(c, r), f = fmt[id] || {}; const has = data[id] != null && data[id] !== ""; let v = has ? eng.val(id) : ""; if (typeof v === "number" && !Number.isInteger(v)) v = Math.round(v * 1e6) / 1e6; cell.textContent = v === true ? "TRUE" : v === false ? "FALSE" : v; cell.className = (typeof v === "number" ? "num" : "") + (String(v).startsWith("#") ? " err" : ""); cell.style.fontWeight = f.b ? "700" : ""; cell.style.fontStyle = f.i ? "italic" : ""; cell.style.background = f.bg || ""; cell.style.color = f.fg || ""; } select(sel.c, sel.r, true); }
    function select(c, r, quiet) { $$(".sel", grid).forEach((x) => x.classList.remove("sel")); sel = { c: Math.max(0, Math.min(COLS - 1, c)), r: Math.max(0, Math.min(ROWS - 1, r)) }; const cell = td(sel.c, sel.r); cell.classList.add("sel"); if (!quiet) cell.scrollIntoView({ block: "nearest", inline: "nearest" }); refEl.textContent = cellId(sel.c, sel.r); fx.value = data[cellId(sel.c, sel.r)] ?? ""; }
    function commit(v) { const id = cellId(sel.c, sel.r); if (v === "" || v == null) delete data[id]; else data[id] = v; changed = true; w.setTitle("• " + (file ? FS.nameOf(file) : "Untitled") + " – Nova Sheets"); paint(); }
    grid.addEventListener("mousedown", (e) => { const cell = e.target.closest("td"); if (!cell) return; if (editing) { commit(fx.value); editing = false; } select(+cell.dataset.c, +cell.dataset.r); });
    grid.addEventListener("dblclick", (e) => { if (e.target.closest("td")) { editing = true; fx.focus(); fx.select(); } });
    fx.addEventListener("input", () => { editing = true; });
    fx.addEventListener("keydown", (e) => { if (["Enter", "Tab", "Escape"].includes(e.key)) e.stopPropagation(); if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); commit(fx.value); editing = false; select(sel.c + (e.key === "Tab" ? 1 : 0), sel.r + (e.key === "Enter" ? 1 : 0)); w.body.focus(); } if (e.key === "Escape") { editing = false; select(sel.c, sel.r); w.body.focus(); } });
    w.body.tabIndex = -1;
    w.onKey = (e) => {
      if (document.activeElement === fx) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); $("[data-a='save']", w.body).click(); return; }
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Enter: [0, 1], Tab: [1, 0] }[e.key];
      if (mv) { e.preventDefault(); select(sel.c + mv[0], sel.r + mv[1]); return; }
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); commit(""); return; }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { e.preventDefault(); editing = true; fx.focus(); fx.value = e.key; }
    };
    w.body.addEventListener("click", async (e) => {
      const f = e.target.closest("[data-f]"); if (f && f.tagName === "BUTTON") { const id = cellId(sel.c, sel.r), o = fmt[id] = fmt[id] || {}; if (f.dataset.f === "clear") delete fmt[id]; else o[f.dataset.f] = !o[f.dataset.f]; changed = true; paint(); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "new") { if (changed && !(await confirmBox("Start a new sheet? Unsaved changes will be lost.", "New"))) return; data = {}; fmt = {}; file = null; changed = false; w.setTitle("Untitled – Nova Sheets"); paint(); }
      if (a.dataset.a === "save") { const p = await saveFile(file, "My sheet.nsheet", "nsheet", ["file"], JSON.stringify({ data, fmt }), "application/json"); if (p) { file = p; changed = false; w.setTitle(FS.nameOf(p) + " – Nova Sheets"); } }
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["any"] }); if (p) load(p); }
      if (a.dataset.a === "csv") { let maxR = 0, maxC = 0; for (const id of Object.keys(data)) { const rf = parseRef(id); maxR = Math.max(maxR, rf.r); maxC = Math.max(maxC, rf.c); } const rows = []; for (let r = 0; r <= maxR; r++) { const row = []; for (let c = 0; c <= maxC; c++) { const v = data[cellId(c, r)] != null ? eng.val(cellId(c, r)) : ""; row.push(/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v); } rows.push(row.join(",")); } await saveFile(null, (file ? FS.nameOf(file).replace(/\.\w+$/, "") : "My sheet") + ".csv", "csv", ["text"], rows.join("\n"), "text/csv"); }
      if (a.dataset.a === "sum") { let r = sel.r; while (r > 0 && data[cellId(sel.c, r - 1)] != null) r--; const top = r, below = sel.r + 1; if (below >= ROWS) return; const p0 = sel; select(sel.c, below); commit(`=SUM(${cellId(p0.c, top)}:${cellId(p0.c, p0.r)})`); }
      if (a.dataset.a === "help") N.dialog({ title: "Formulas", message: "Start with = to make a formula.\n\n=A1+B1   =A1*2   =(A1+A2)/2\n=SUM(A1:A10)   =AVERAGE(B1:B5)\n=MIN(...)  =MAX(...)  =COUNT(...)\n=ROUND(A1, 2)   =IF(A1>10, \"big\", \"small\")\n=CONCAT(A1, \" \", B1)   =LEN(A1)   =TODAY()", icon: I.sheets });
    });
    async function load(p) {
      const t = await FS.readText(p); if (t == null) return; data = {}; fmt = {};
      if (/\.csv$/i.test(p)) { t.split(/\r?\n/).forEach((line, r) => { const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []; cells.forEach((v, c) => { v = v.replace(/,$/, ""); if (v.startsWith('"')) v = v.slice(1, -1).replace(/""/g, '"'); if (v !== "" && r < ROWS && c < COLS) data[cellId(c, r)] = v; }); }); }
      else { try { const o = JSON.parse(t); data = o.data || {}; fmt = o.fmt || {}; } catch { return toast("That file isn't a sheet"); } }
      file = /\.nsheet$/i.test(p) ? p : null; changed = false; w.setTitle(FS.nameOf(p) + " – Nova Sheets"); paint(); N.addRecent(p);
    }
    w.onClose = async () => (!changed || await confirmBox("Close without saving your changes?", "Close"));
    paint(); if (path) load(path); setTimeout(() => w.body.focus(), 60); return w;
  } };

  /* =====================================================================
     SLIDES (presentation maker)
     ===================================================================== */
  const SLIDE_BGS = ["linear-gradient(135deg,#1e3c72,#2a5298)", "linear-gradient(135deg,#ff6a88,#ff99ac)", "linear-gradient(135deg,#11998e,#38ef7d)", "linear-gradient(135deg,#0f0c29,#302b63,#24243e)", "linear-gradient(135deg,#f7971e,#ffd200)", "#ffffff", "#111827", "linear-gradient(135deg,#8e2de2,#4a00e0)"];
  APPS.slides = { name: "Nova Slides", icon: I.slides, group: OFF, store: true, cat: "Office", desc: "Make slideshows with text, pictures and colorful backgrounds, then present them full screen.", open(path) {
    const w = openWindow({ app: "slides", title: "Untitled – Nova Slides", icon: I.slides, w: 1040, h: 660, minW: 600, minH: 400 });
    w.body.classList.add("slapp");
    const blank = (title) => ({ bg: SLIDE_BGS[0], els: title ? [{ t: "text", x: 8, y: 30, w: 84, h: 22, html: "<b>My Presentation</b>", size: 7, color: "#ffffff", align: "center" }, { t: "text", x: 15, y: 56, w: 70, h: 12, html: "by " + esc(S.user), size: 3.4, color: "#e5e7eb", align: "center" }] : [{ t: "text", x: 6, y: 6, w: 88, h: 14, html: "<b>Slide title</b>", size: 5, color: "#ffffff", align: "left" }, { t: "text", x: 6, y: 24, w: 88, h: 60, html: "• Your first point<br>• Another point", size: 3.4, color: "#f3f4f6", align: "left" }] });
    let deck = [blank(true)], cur = 0, selEl = -1, file = null, changed = false;
    w.body.innerHTML = `<div class="sl-bar"><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><span class="sep"></span><button class="tool txt" data-a="add">➕ Slide</button><button class="tool txt" data-a="dup">⧉ Copy</button><button class="tool txt" data-a="del">🗑 Delete</button><span class="sep"></span><button class="tool txt" data-a="text">🔤 Text</button><button class="tool txt" data-a="img">🖼 Picture</button><button class="tool txt" data-a="emoji">😀 Emoji</button><span class="sep"></span><label class="tool txt">Text color <input type="color" class="sl-col" value="#ffffff"></label><button class="tool" data-a="bigger" title="Bigger text">A+</button><button class="tool" data-a="smaller" title="Smaller text">A−</button><button class="tool txt" data-a="rm">Remove item</button><span class="sep"></span><button class="btn primary sl-play" data-a="play">▶ Present</button></div>
      <div class="sl-main"><div class="sl-thumbs"></div><div class="sl-stage-wrap"><div class="sl-stage"></div><div class="sl-bgs">${SLIDE_BGS.map((b, i) => `<button data-bg="${i}" style="background:${b}"></button>`).join("")}<label title="Custom color"><input type="color" class="sl-bgc"></label></div></div></div>`;
    const stage = $(".sl-stage", w.body), thumbs = $(".sl-thumbs", w.body);
    const mark = () => { changed = true; w.setTitle("• " + (file ? FS.nameOf(file) : "Untitled") + " – Nova Slides"); };
    const elHtml = (e, i, edit) => e.t === "img" ? `<div class="sl-el img ${i === selEl && edit ? "sel" : ""}" data-i="${i}" style="left:${e.x}%;top:${e.y}%;width:${e.w}%;height:${e.h}%"><img src="${e.src}" alt="" draggable="false">${edit ? '<i class="sl-rz"></i>' : ""}</div>` : e.t === "emoji" ? `<div class="sl-el emo ${i === selEl && edit ? "sel" : ""}" data-i="${i}" style="left:${e.x}%;top:${e.y}%;width:${e.w}%;height:${e.h}%;font-size:${e.size}cqw">${e.html}${edit ? '<i class="sl-rz"></i>' : ""}</div>` : `<div class="sl-el ${i === selEl && edit ? "sel" : ""}" data-i="${i}" style="left:${e.x}%;top:${e.y}%;width:${e.w}%;height:${e.h}%;font-size:${e.size}cqw;color:${e.color};text-align:${e.align}"><div class="sl-txt" ${edit ? 'contenteditable="true"' : ""}>${e.html}</div>${edit ? '<i class="sl-rz"></i>' : ""}</div>`;
    function draw() {
      const s = deck[cur]; stage.style.background = s.bg; stage.innerHTML = s.els.map((e, i) => elHtml(e, i, true)).join("");
      thumbs.innerHTML = deck.map((d, i) => `<button class="sl-th ${i === cur ? "on" : ""}" data-s="${i}"><span>${i + 1}</span><div class="sl-mini" style="background:${d.bg}">${d.els.map((e, k) => elHtml(e, k, false)).join("")}</div></button>`).join("");
      $$(".sl-txt", stage).forEach((t) => t.addEventListener("input", () => { s.els[+t.parentElement.dataset.i].html = t.innerHTML; mark(); }));
    }
    stage.addEventListener("pointerdown", (e) => {
      const box = e.target.closest(".sl-el"); if (!box) { selEl = -1; draw(); return; }
      const i = +box.dataset.i, item = deck[cur].els[i]; if (selEl !== i) { selEl = i; draw(); } const r = stage.getBoundingClientRect();
      const rz = e.target.classList.contains("sl-rz"); if (!rz && e.target.closest(".sl-txt") && e.detail > 1) return;
      if (!rz && e.target.closest(".sl-txt") && document.activeElement === e.target.closest(".sl-txt")) return;
      e.preventDefault(); const s0 = { x: e.clientX, y: e.clientY, ix: item.x, iy: item.y, iw: item.w, ih: item.h };
      const mv = (ev) => { const dx = (ev.clientX - s0.x) / r.width * 100, dy = (ev.clientY - s0.y) / r.height * 100; if (rz) { item.w = Math.max(5, s0.iw + dx); item.h = Math.max(5, s0.ih + dy); } else { item.x = Math.max(-10, Math.min(100, s0.ix + dx)); item.y = Math.max(-10, Math.min(100, s0.iy + dy)); } const b2 = stage.querySelector(`[data-i="${i}"]`); Object.assign(b2.style, { left: item.x + "%", top: item.y + "%", width: item.w + "%", height: item.h + "%" }); };
      const up = (ev) => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); if (Math.abs(ev.clientX - s0.x) + Math.abs(ev.clientY - s0.y) > 2) { mark(); draw(); } else if (item.t === "text") { const t = stage.querySelector(`[data-i="${i}"] .sl-txt`); t && t.focus(); } };
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    });
    thumbs.addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b) { cur = +b.dataset.s; selEl = -1; draw(); } });
    $(".sl-bgs", w.body).addEventListener("click", (e) => { const b = e.target.closest("[data-bg]"); if (b) { deck[cur].bg = SLIDE_BGS[+b.dataset.bg]; mark(); draw(); } });
    $(".sl-bgc", w.body).addEventListener("input", (e) => { deck[cur].bg = e.target.value; mark(); draw(); });
    $(".sl-col", w.body).addEventListener("input", (e) => { const it = deck[cur].els[selEl]; if (it && it.t === "text") { it.color = e.target.value; mark(); draw(); } });
    w.body.querySelector(".sl-bar").addEventListener("click", async (e) => {
      const a = e.target.closest("[data-a]"); if (!a) return; const s = deck[cur], it = s.els[selEl];
      switch (a.dataset.a) {
        case "add": deck.splice(cur + 1, 0, Object.assign(blank(false), { bg: s.bg })); cur++; selEl = -1; break;
        case "dup": deck.splice(cur + 1, 0, JSON.parse(JSON.stringify(s))); cur++; break;
        case "del": if (deck.length > 1) { deck.splice(cur, 1); cur = Math.max(0, cur - 1); selEl = -1; } break;
        case "text": s.els.push({ t: "text", x: 20, y: 40, w: 60, h: 14, html: "New text", size: 3.4, color: /#fff|#ffffff/i.test(s.bg) ? "#111827" : "#ffffff", align: "center" }); selEl = s.els.length - 1; break;
        case "emoji": s.els.push({ t: "emoji", x: 40, y: 35, w: 20, h: 25, html: (await ask("Type or paste an emoji:", "🚀")) || "⭐", size: 12 }); selEl = s.els.length - 1; break;
        case "img": { const p = await fileDialog({ mode: "open", dir: "/Pictures", kinds: ["image"] }); if (!p) return; const n = await FS.read(p); const src = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(n.data); }); s.els.push({ t: "img", x: 30, y: 25, w: 40, h: 50, src }); selEl = s.els.length - 1; break; }
        case "bigger": case "smaller": if (it && it.size) it.size = Math.max(1, it.size * (a.dataset.a === "bigger" ? 1.2 : 0.83)); break;
        case "rm": if (it) { s.els.splice(selEl, 1); selEl = -1; } break;
        case "new": if (changed && !(await confirmBox("Start a new presentation? Unsaved changes will be lost.", "New"))) return; deck = [blank(true)]; cur = 0; file = null; changed = false; w.setTitle("Untitled – Nova Slides"); break;
        case "save": { const p = await saveFile(file, "My slides.nslides", "nslides", ["file"], JSON.stringify(deck), "application/json"); if (p) { file = p; changed = false; w.setTitle(FS.nameOf(p) + " – Nova Slides"); } return; }
        case "open": { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["any"] }); if (p) load(p); return; }
        case "play": present(); return;
      }
      mark(); draw();
    });
    function present() {
      let i = cur; const ov = el("div", "sl-show"); document.body.appendChild(ov);
      const show = () => { const s = deck[i]; ov.innerHTML = `<div class="sl-stage play" style="background:${s.bg}">${s.els.map((e, k) => elHtml(e, k, false)).join("")}</div><div class="sl-pg">${i + 1} / ${deck.length} · ← → to move · Esc to stop</div>`; };
      const key = (e) => { if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); if (i < deck.length - 1) { i++; show(); } else close(); } if (["ArrowLeft", "PageUp"].includes(e.key)) { i = Math.max(0, i - 1); show(); } if (e.key === "Escape") close(); };
      const close = () => { removeEventListener("keydown", key, true); ov.remove(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
      ov.addEventListener("click", (e) => { if (e.clientX < innerWidth / 3) { i = Math.max(0, i - 1); show(); } else if (i < deck.length - 1) { i++; show(); } else close(); });
      addEventListener("keydown", key, true); show(); ov.requestFullscreen && ov.requestFullscreen().catch(() => {});
    }
    async function load(p) { const t = await FS.readText(p); try { const d = JSON.parse(t); if (!Array.isArray(d)) throw 0; deck = d; cur = 0; selEl = -1; file = p; changed = false; w.setTitle(FS.nameOf(p) + " – Nova Slides"); draw(); N.addRecent(p); } catch { toast("That file isn't a slideshow"); } }
    w.onClose = async () => (!changed || await confirmBox("Close without saving your changes?", "Close"));
    draw(); if (path) load(path); return w;
  } };

  /* =====================================================================
     PHOTO EDITOR
     ===================================================================== */
  APPS.photo = { name: "Photo Editor", icon: I.photo, group: CRE, store: true, cat: "Creative", desc: "Brighten, crop, rotate and add filters, text and stickers to your pictures.", open(path) {
    const w = openWindow({ app: "photo", title: "Photo Editor", icon: I.photo, w: 1000, h: 660, minW: 560, minH: 400 });
    w.body.classList.add("phapp");
    const ADJ = [["brightness", "☀️ Brightness", 0, 200, 100, "%"], ["contrast", "◐ Contrast", 0, 200, 100, "%"], ["saturate", "🎨 Color", 0, 300, 100, "%"], ["hue", "🌈 Hue", -180, 180, 0, "deg"], ["blur", "💧 Blur", 0, 10, 0, "px"], ["sepia", "📜 Sepia", 0, 100, 0, "%"], ["gray", "⚫ Black & white", 0, 100, 0, "%"]];
    const PRESETS = { None: {}, Warm: { sepia: 25, saturate: 130, brightness: 105 }, Cool: { hue: 15, saturate: 110, brightness: 103 }, Vintage: { sepia: 60, contrast: 90, saturate: 80 }, Noir: { gray: 100, contrast: 140 }, Pop: { saturate: 220, contrast: 120 }, Dream: { blur: 1.5, brightness: 115, saturate: 120 }, Alien: { hue: 150, saturate: 160 } };
    let img = null, adj = {}, stack = [], file = null, tool = "move", crop = null, stickers = [];
    w.body.innerHTML = `<div class="ph-bar"><button class="tool txt" data-a="open">📂 Open</button><button class="tool txt" data-a="save">💾 Save copy</button><span class="sep"></span><button class="tool" data-a="rotl" title="Rotate left">⟲</button><button class="tool" data-a="rotr" title="Rotate right">⟳</button><button class="tool" data-a="flip" title="Flip">⇋</button><button class="tool txt" data-t="crop">✂ Crop</button><button class="tool txt" data-t="text">🔤 Text</button><button class="tool txt" data-t="sticker">⭐ Sticker</button><button class="tool txt" data-a="undo">↶ Undo</button><button class="tool txt" data-a="reset">Reset</button></div>
      <div class="ph-main"><div class="ph-side"><h4>Filters</h4><div class="ph-presets">${Object.keys(PRESETS).map((k) => `<button data-p="${k}">${k}</button>`).join("")}</div><h4>Adjust</h4>${ADJ.map(([k, n, mn, mx, d]) => `<label>${n}<input type="range" min="${mn}" max="${mx}" value="${d}" step="${k === "blur" ? 0.5 : 1}" data-k="${k}"></label>`).join("")}<h4>Sticker</h4><div class="ph-stk">${["⭐", "❤️", "😎", "🔥", "🌈", "👑", "🎉", "🐱", "💯", "✨", "😂", "🦄"].map((s) => `<button data-s="${s}">${s}</button>`).join("")}</div></div>
      <div class="ph-stage"><canvas></canvas><div class="ph-empty">🖼️<p>Open a picture from your files to start editing.</p><button class="btn primary" data-a="open">Open a picture</button></div><div class="ph-crop" hidden><button class="btn primary" data-a="docrop">✂ Crop</button><button class="btn" data-a="nocrop">Cancel</button></div></div></div>`;
    const cv = $("canvas", w.body), g = cv.getContext("2d"), stageEl = $(".ph-stage", w.body); let sticker = "⭐";
    const filterStr = () => `brightness(${adj.brightness ?? 100}%) contrast(${adj.contrast ?? 100}%) saturate(${adj.saturate ?? 100}%) hue-rotate(${adj.hue ?? 0}deg) blur(${adj.blur ?? 0}px) sepia(${adj.sepia ?? 0}%) grayscale(${adj.gray ?? 0}%)`;
    function render(final) {
      if (!img) return; cv.width = img.width; cv.height = img.height; g.filter = filterStr(); g.drawImage(img, 0, 0); g.filter = "none";
      for (const s of stickers) { g.font = `${s.bold ? "800 " : ""}${s.size}px ${s.t === "text" ? "Arial, sans-serif" : "serif"}`; g.textAlign = "center"; g.textBaseline = "middle"; if (s.t === "text") { g.lineWidth = s.size / 8; g.strokeStyle = "#000"; g.strokeText(s.v, s.x, s.y); g.fillStyle = s.color || "#fff"; } g.fillText(s.v, s.x, s.y); }
      if (crop && !final) { g.fillStyle = "rgba(0,0,0,0.5)"; const { x, y, w: cw, h: ch } = normCrop(); g.fillRect(0, 0, cv.width, y); g.fillRect(0, y + ch, cv.width, cv.height - y - ch); g.fillRect(0, y, x, ch); g.fillRect(x + cw, y, cv.width - x - cw, ch); g.strokeStyle = "#fff"; g.lineWidth = Math.max(2, cv.width / 400); g.setLineDash([10, 6]); g.strokeRect(x, y, cw, ch); g.setLineDash([]); }
    }
    const normCrop = () => ({ x: Math.min(crop.x0, crop.x1), y: Math.min(crop.y0, crop.y1), w: Math.abs(crop.x1 - crop.x0), h: Math.abs(crop.y1 - crop.y0) });
    const pushUndo = () => { stack.push({ src: img.src, adj: { ...adj }, stickers: JSON.parse(JSON.stringify(stickers)) }); if (stack.length > 20) stack.shift(); };
    const flatten = () => new Promise((res) => { render(true); const im = new Image(); im.onload = () => { img = im; adj = {}; stickers = []; syncSliders(); render(); res(); }; im.src = cv.toDataURL("image/png"); });
    const syncSliders = () => $$("[data-k]", w.body).forEach((s) => (s.value = adj[s.dataset.k] ?? ADJ.find((a) => a[0] === s.dataset.k)[4]));
    async function load(p) { const n = await FS.read(p); if (!n) return; const url = URL.createObjectURL(n.data); const im = new Image(); im.onload = () => { img = im; file = p; adj = {}; stickers = []; stack = []; syncSliders(); $(".ph-empty", w.body).hidden = true; w.setTitle(n.name + " – Photo Editor"); render(); }; im.src = url; }
    const toImg = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
    cv.addEventListener("pointerdown", async (e) => {
      if (!img) return; const p = toImg(e);
      if (tool === "crop") { crop = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; const mv = (ev) => { const q = toImg(ev); crop.x1 = Math.max(0, Math.min(cv.width, q.x)); crop.y1 = Math.max(0, Math.min(cv.height, q.y)); render(); }; const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); $(".ph-crop", w.body).hidden = false; }; addEventListener("pointermove", mv); addEventListener("pointerup", up); return; }
      if (tool === "sticker") { pushUndo(); stickers.push({ t: "s", v: sticker, x: p.x, y: p.y, size: Math.max(40, cv.width / 8) }); render(); return; }
      if (tool === "text") { const t = await ask("What should the text say?", "Hello!"); if (!t) return; pushUndo(); stickers.push({ t: "text", v: t, x: p.x, y: p.y, size: Math.max(28, cv.width / 14), color: "#ffffff", bold: true }); render(); }
    });
    w.body.addEventListener("input", (e) => { const k = e.target.dataset.k; if (!k) return; adj[k] = +e.target.value; render(); });
    w.body.addEventListener("change", (e) => { if (e.target.dataset.k && img) { /* one undo step per slider drag */ } });
    w.body.addEventListener("click", async (e) => {
      const t = e.target.closest("[data-t]"); if (t) { tool = tool === t.dataset.t ? "move" : t.dataset.t; $$("[data-t]", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === tool)); crop = null; $(".ph-crop", w.body).hidden = true; render(); return; }
      const st = e.target.closest("[data-s]"); if (st) { sticker = st.dataset.s; tool = "sticker"; $$("[data-t]", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === tool)); return; }
      const pr = e.target.closest("[data-p]"); if (pr && img) { pushUndo(); adj = { ...PRESETS[pr.dataset.p] }; syncSliders(); render(); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Pictures", kinds: ["image"] }); if (p) load(p); return; }
      if (!img) return;
      if (a.dataset.a === "rotl" || a.dataset.a === "rotr" || a.dataset.a === "flip") { pushUndo(); await flatten(); const c2 = document.createElement("canvas"), g2 = c2.getContext("2d"), flip = a.dataset.a === "flip"; c2.width = flip ? img.width : img.height; c2.height = flip ? img.height : img.width; if (flip) { g2.translate(c2.width, 0); g2.scale(-1, 1); } else { g2.translate(c2.width / 2, c2.height / 2); g2.rotate(a.dataset.a === "rotr" ? Math.PI / 2 : -Math.PI / 2); g2.translate(-img.width / 2, -img.height / 2); } g2.drawImage(img, 0, 0); const im = new Image(); im.onload = () => { img = im; render(); }; im.src = c2.toDataURL(); }
      if (a.dataset.a === "docrop" && crop) { const c = normCrop(); if (c.w < 5 || c.h < 5) return; pushUndo(); crop = null; await flatten(); const c2 = document.createElement("canvas"); c2.width = c.w; c2.height = c.h; c2.getContext("2d").drawImage(img, c.x, c.y, c.w, c.h, 0, 0, c.w, c.h); const im = new Image(); im.onload = () => { img = im; render(); }; im.src = c2.toDataURL(); $(".ph-crop", w.body).hidden = true; tool = "move"; $$("[data-t]", w.body).forEach((b) => b.classList.remove("on")); }
      if (a.dataset.a === "nocrop") { crop = null; $(".ph-crop", w.body).hidden = true; render(); }
      if (a.dataset.a === "undo" && stack.length) { const u = stack.pop(); const im = new Image(); im.onload = () => { img = im; adj = u.adj; stickers = u.stickers; syncSliders(); render(); }; im.src = u.src; }
      if (a.dataset.a === "reset" && file) load(file);
      if (a.dataset.a === "save") { render(true); const blob = await new Promise((r) => cv.toBlob(r, "image/png")); const base = file ? FS.nameOf(file).replace(/\.\w+$/, "") : "Photo"; const p = await FS.unique("/Pictures", base + " (edited).png"); await FS.write(p, blob, "image/png"); render(); toast("Saved to Pictures as " + FS.nameOf(p), "🖼️ Photo Editor"); }
    });
    if (path) load(path); return w;
  } };

  /* =====================================================================
     PIXEL ART
     ===================================================================== */
  APPS.pixel = { name: "Pixel Art", icon: I.pixel, group: CRE, store: true, cat: "Creative", desc: "Draw retro pixel art and little animations, then save them as pictures.", open(path) {
    const w = openWindow({ app: "pixel", title: "Pixel Art", icon: I.pixel, w: 900, h: 640, minW: 560, minH: 440 });
    w.body.classList.add("pxapp");
    const PAL = ["#000000", "#ffffff", "#7f7f7f", "#c3c3c3", "#ff2bd6", "#ff3b5c", "#ff8a2b", "#ffe14d", "#39ff88", "#16a34a", "#00f3ff", "#2f6bff", "#7a5cff", "#8b4513", "#ffc0cb", "#1d1b3a"];
    let n = 16, frames = [new Array(16 * 16).fill(null)], fi = 0, color = PAL[4], tool = "pen", mirror = false, onion = true, file = null, playT = 0, hist = [];
    w.body.innerHTML = `<div class="px-bar"><select class="txt px-size"><option value="8">8×8</option><option value="16" selected>16×16</option><option value="24">24×24</option><option value="32">32×32</option></select><button class="tool txt" data-a="new">New</button><button class="tool txt" data-a="open">Open…</button><button class="tool txt" data-a="save">Save</button><button class="tool txt" data-a="png">🖼 Save picture</button><span class="sep"></span>${[["pen", "✏️ Pen"], ["erase", "🧽 Eraser"], ["fill", "🪣 Fill"], ["pick", "💉 Pick"]].map(([k, l]) => `<button class="tool txt ${k === "pen" ? "on" : ""}" data-t="${k}">${l}</button>`).join("")}<label class="tool txt"><input type="checkbox" class="px-mir"> Mirror</label><button class="tool txt" data-a="undo">↶ Undo</button><button class="tool txt" data-a="clear">Clear</button></div>
      <div class="px-main"><div class="px-pal">${PAL.map((c) => `<button data-c="${c}" style="background:${c}"></button>`).join("")}<label title="Any color"><input type="color" class="px-cc" value="#ff2bd6"></label></div><div class="px-stage"><canvas class="px-cv"></canvas></div>
      <div class="px-side"><h4>Frames</h4><div class="px-frames"></div><div class="px-fbtn"><button class="tool txt" data-a="addf">➕</button><button class="tool txt" data-a="dupf">⧉</button><button class="tool txt" data-a="delf">🗑</button></div><label class="tool txt"><input type="checkbox" class="px-onion" checked> Onion skin</label><h4>Preview</h4><canvas class="px-prev" width="96" height="96"></canvas><label>Speed <input type="range" min="1" max="12" value="5" class="px-fps"></label></div></div>`;
    const cv = $(".px-cv", w.body), g = cv.getContext("2d"), prev = $(".px-prev", w.body), pg = prev.getContext("2d");
    const cell = () => { const st = $(".px-stage", w.body); return Math.max(4, Math.floor(Math.min((st.clientWidth - 28) / n, (st.clientHeight - 28) / n)) || 16); };
    function draw() {
      const cs = cell(); cv.width = cv.height = cs * n; const f = frames[fi];
      for (let i = 0; i < n * n; i++) { const x = (i % n) * cs, y = Math.floor(i / n) * cs; g.fillStyle = (i % n + Math.floor(i / n)) % 2 ? "#2a2850" : "#22203f"; g.fillRect(x, y, cs, cs); if (onion && fi > 0 && frames[fi - 1][i] && !f[i]) { g.globalAlpha = 0.25; g.fillStyle = frames[fi - 1][i]; g.fillRect(x, y, cs, cs); g.globalAlpha = 1; } if (f[i]) { g.fillStyle = f[i]; g.fillRect(x, y, cs, cs); } }
      if (cs >= 10) { g.strokeStyle = "rgba(255,255,255,0.06)"; for (let k = 0; k <= n; k++) { g.beginPath(); g.moveTo(k * cs, 0); g.lineTo(k * cs, n * cs); g.moveTo(0, k * cs); g.lineTo(n * cs, k * cs); g.stroke(); } }
      if (mirror) { g.strokeStyle = "rgba(0,243,255,0.5)"; g.beginPath(); g.moveTo(n * cs / 2, 0); g.lineTo(n * cs / 2, n * cs); g.stroke(); }
      $(".px-frames", w.body).innerHTML = frames.map((fr, k) => `<button class="${k === fi ? "on" : ""}" data-f="${k}">${thumb(fr)}</button>`).join("");
    }
    const thumb = (fr) => { const c = document.createElement("canvas"); c.width = c.height = n; const gg = c.getContext("2d"); fr.forEach((v, i) => { if (v) { gg.fillStyle = v; gg.fillRect(i % n, Math.floor(i / n), 1, 1); } }); return `<img src="${c.toDataURL()}" alt="">`; };
    const snap = () => { hist.push(JSON.stringify({ frames, fi })); if (hist.length > 40) hist.shift(); };
    function paintAt(e) {
      const r = cv.getBoundingClientRect(), cs = r.width / n, x = Math.floor((e.clientX - r.left) / cs), y = Math.floor((e.clientY - r.top) / cs); if (x < 0 || y < 0 || x >= n || y >= n) return; const f = frames[fi], i = y * n + x;
      if (tool === "pick") { if (f[i]) { color = f[i]; tool = "pen"; $$("[data-t]", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === "pen")); } return; }
      if (tool === "fill") { const t0 = f[i], nv = color; if (t0 === nv) return; const q = [i]; while (q.length) { const k = q.pop(); if (f[k] !== t0) continue; f[k] = nv; const kx = k % n, ky = Math.floor(k / n); if (kx > 0) q.push(k - 1); if (kx < n - 1) q.push(k + 1); if (ky > 0) q.push(k - n); if (ky < n - 1) q.push(k + n); } draw(); return; }
      const v = tool === "erase" ? null : color; f[i] = v; if (mirror) f[y * n + (n - 1 - x)] = v; draw();
    }
    cv.addEventListener("pointerdown", (e) => { snap(); paintAt(e); if (tool === "fill" || tool === "pick") return; cv.setPointerCapture(e.pointerId); const mv = (ev) => paintAt(ev); const up = () => { cv.removeEventListener("pointermove", mv); cv.removeEventListener("pointerup", up); }; cv.addEventListener("pointermove", mv); cv.addEventListener("pointerup", up); });
    w.body.addEventListener("click", async (e) => {
      const c = e.target.closest("[data-c]"); if (c) { color = c.dataset.c; if (tool === "erase" || tool === "pick") { tool = "pen"; $$("[data-t]", w.body).forEach((b) => b.classList.toggle("on", b.dataset.t === "pen")); } return; }
      const t = e.target.closest("[data-t]"); if (t) { tool = t.dataset.t; $$("[data-t]", w.body).forEach((b) => b.classList.toggle("on", b === t)); return; }
      const f = e.target.closest("[data-f]"); if (f) { fi = +f.dataset.f; draw(); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "undo" && hist.length) { const h = JSON.parse(hist.pop()); frames = h.frames; fi = Math.min(h.fi, frames.length - 1); draw(); }
      if (a.dataset.a === "clear") { snap(); frames[fi] = new Array(n * n).fill(null); draw(); }
      if (a.dataset.a === "addf") { snap(); frames.splice(fi + 1, 0, new Array(n * n).fill(null)); fi++; draw(); }
      if (a.dataset.a === "dupf") { snap(); frames.splice(fi + 1, 0, frames[fi].slice()); fi++; draw(); }
      if (a.dataset.a === "delf" && frames.length > 1) { snap(); frames.splice(fi, 1); fi = Math.max(0, fi - 1); draw(); }
      if (a.dataset.a === "new") { if (!(await confirmBox("Start a new drawing?", "New"))) return; frames = [new Array(n * n).fill(null)]; fi = 0; file = null; draw(); }
      if (a.dataset.a === "save") { const p = await saveFile(file, "My pixel art.npix", "npix", ["file"], JSON.stringify({ n, frames }), "application/json"); if (p) file = p; }
      if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["any"] }); if (!p) return; try { const o = JSON.parse(await FS.readText(p)); n = o.n; frames = o.frames; fi = 0; file = p; $(".px-size", w.body).value = n; draw(); } catch { toast("That file isn't pixel art"); } }
      if (a.dataset.a === "png") { const sc = Math.max(1, Math.floor(512 / n)), c2 = document.createElement("canvas"); c2.width = c2.height = n * sc; const g2 = c2.getContext("2d"); frames[fi].forEach((v, i) => { if (v) { g2.fillStyle = v; g2.fillRect((i % n) * sc, Math.floor(i / n) * sc, sc, sc); } }); const blob = await new Promise((r) => c2.toBlob(r, "image/png")); const p = await FS.unique("/Pictures", "Pixel art.png"); await FS.write(p, blob, "image/png"); toast("Saved to Pictures as " + FS.nameOf(p), "👾 Pixel Art"); }
    });
    $(".px-cc", w.body).addEventListener("input", (e) => { color = e.target.value; });
    $(".px-mir", w.body).addEventListener("change", (e) => { mirror = e.target.checked; draw(); });
    $(".px-onion", w.body).addEventListener("change", (e) => { onion = e.target.checked; draw(); });
    $(".px-size", w.body).addEventListener("change", async (e) => { if (frames.some((f) => f.some(Boolean)) && !(await confirmBox("Changing the size clears your drawing. Continue?", "Change"))) { e.target.value = n; return; } n = +e.target.value; frames = [new Array(n * n).fill(null)]; fi = 0; draw(); });
    let pf = 0; const tick = setInterval(() => { if (!w.el.isConnected) return clearInterval(tick); const fps = +$(".px-fps", w.body).value; playT++; if (playT % Math.max(1, Math.round(12 / fps)) !== 0) return; pf = (pf + 1) % frames.length; pg.clearRect(0, 0, 96, 96); pg.fillStyle = "#1d1b3a"; pg.fillRect(0, 0, 96, 96); const s = 96 / n; frames[pf].forEach((v, i) => { if (v) { pg.fillStyle = v; pg.fillRect((i % n) * s, Math.floor(i / n) * s, Math.ceil(s), Math.ceil(s)); } }); }, 83);
    w.onResize = draw; draw(); setTimeout(draw, 60); return w;
  } };

  /* =====================================================================
     BEAT MAKER
     ===================================================================== */
  APPS.beat = { name: "Beat Maker", icon: I.beat, group: CRE, store: true, cat: "Creative", desc: "Make your own beats on a 16-step drum machine with bass and synth.", open() {
    const w = openWindow({ app: "beat", title: "Beat Maker", icon: I.beat, w: 900, h: 520, minW: 620, minH: 380 });
    w.body.classList.add("btapp");
    const TR = [["Kick", "#ff2bd6"], ["Snare", "#00f3ff"], ["Hi-hat", "#ffe14d"], ["Open hat", "#ffb84d"], ["Clap", "#39ff88"], ["Tom", "#7a5cff"], ["Bass", "#ff3b5c"], ["Synth", "#2fa8ff"]], STEPS = 16;
    const NOTES = [130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6];
    let grid = store.get("beat:cur", null) || TR.map((_, t) => Array(STEPS).fill(t === 0 ? 0 : 0)), bpm = store.get("beat:bpm", 110), playing = false, step = -1, ctx = null, timerId = 0, nextT = 0, swing = 0;
    if (!grid.some((r) => r.some(Boolean))) { grid[0] = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; grid[1] = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]; grid[2] = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]; }
    w.body.innerHTML = `<div class="bt-bar"><button class="btn primary bt-play">▶ Play</button><label>Tempo <input type="range" min="60" max="180" value="${bpm}" class="bt-bpm"> <b class="bt-bpmv">${bpm}</b> BPM</label><label>Swing <input type="range" min="0" max="50" value="0" class="bt-sw"></label><span class="sep"></span><button class="tool txt" data-a="clear">Clear</button><button class="tool txt" data-a="rand">🎲 Random</button>${[1, 2, 3, 4].map((k) => `<button class="tool txt" data-slot="${k}" title="Click to load · right-click to save">Slot ${k}</button>`).join("")}</div>
      <div class="bt-grid">${TR.map(([n, c], t) => `<div class="bt-row"><button class="bt-name" data-hear="${t}" style="--c:${c}">${n}</button>${Array.from({ length: STEPS }, (_, s) => `<button class="bt-cell ${s % 4 === 0 ? "beat" : ""}" data-t="${t}" data-s="${s}" style="--c:${c}"></button>`).join("")}</div>`).join("")}</div><p class="bt-help">Click squares to add sounds. Right-click a slot to save your beat there. For Bass and Synth, click a square again to change the note.</p>`;
    const cells = $$(".bt-cell", w.body);
    const paint = () => cells.forEach((c) => { const v = grid[c.dataset.t][c.dataset.s]; c.classList.toggle("on", !!v); c.textContent = v && +c.dataset.t >= 6 ? v : ""; c.classList.toggle("now", +c.dataset.s === step); });
    const ac = () => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; };
    function noise(t, dur, hp, vol) { const c = ac(), b = c.createBuffer(1, c.sampleRate * dur, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "highpass"; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(c.destination); s.start(t); }
    function osc(t, type, f0, f1, dur, vol) { const c = ac(), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02); }
    function hit(tr, t, v) {
      const vol = (S.volume / 100) * 0.8;
      if (tr === 0) osc(t, "sine", 150, 45, 0.35, vol); if (tr === 1) { noise(t, 0.18, 1200, vol * 0.6); osc(t, "triangle", 220, 120, 0.1, vol * 0.4); } if (tr === 2) noise(t, 0.05, 7000, vol * 0.35); if (tr === 3) noise(t, 0.3, 6000, vol * 0.3);
      if (tr === 4) { [0, 0.012, 0.024].forEach((d) => noise(t + d, 0.08, 1500, vol * 0.4)); } if (tr === 5) osc(t, "sine", 200, 90, 0.3, vol * 0.7);
      if (tr === 6) osc(t, "sawtooth", NOTES[(v || 1) - 1] / 2, 0, 0.28, vol * 0.35); if (tr === 7) { osc(t, "square", NOTES[(v || 1) - 1] * 2, 0, 0.22, vol * 0.18); osc(t, "triangle", NOTES[(v || 1) - 1] * 4, 0, 0.18, vol * 0.12); }
    }
    function schedule() { const c = ac(); while (nextT < c.currentTime + 0.12) { step = (step + 1) % STEPS; const st = step, sw = st % 2 ? swing / 100 * (60 / bpm / 4) : 0; TR.forEach((_, t) => { if (grid[t][st]) hit(t, nextT + sw, grid[t][st]); }); setTimeout(paint, Math.max(0, (nextT - c.currentTime) * 1000)); nextT += 60 / bpm / 4; } }
    const play = () => { if (playing) { playing = false; clearInterval(timerId); step = -1; paint(); $(".bt-play", w.body).textContent = "▶ Play"; return; } playing = true; nextT = ac().currentTime + 0.05; step = -1; timerId = setInterval(schedule, 25); $(".bt-play", w.body).textContent = "⏹ Stop"; };
    $(".bt-play", w.body).addEventListener("click", play);
    $(".bt-bpm", w.body).addEventListener("input", (e) => { bpm = +e.target.value; $(".bt-bpmv", w.body).textContent = bpm; store.set("beat:bpm", bpm); });
    $(".bt-sw", w.body).addEventListener("input", (e) => { swing = +e.target.value; });
    w.body.addEventListener("click", (e) => {
      const c = e.target.closest(".bt-cell"); if (c) { const t = +c.dataset.t, s = +c.dataset.s; if (t >= 6) grid[t][s] = grid[t][s] >= 8 ? 0 : (grid[t][s] || 0) + 1; else grid[t][s] = grid[t][s] ? 0 : 1; if (grid[t][s]) hit(t, ac().currentTime, grid[t][s]); store.set("beat:cur", grid); paint(); return; }
      const h = e.target.closest("[data-hear]"); if (h) { hit(+h.dataset.hear, ac().currentTime, 3); return; }
      const sl = e.target.closest("[data-slot]"); if (sl) { const g2 = store.get("beat:slot" + sl.dataset.slot, null); if (!g2) return toast("This slot is empty. Right-click it to save your beat there."); grid = g2; store.set("beat:cur", grid); paint(); toast("Loaded slot " + sl.dataset.slot); return; }
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "clear") grid = TR.map(() => Array(STEPS).fill(0));
      if (a.dataset.a === "rand") grid = TR.map((_, t) => Array.from({ length: STEPS }, (_, s) => { const p = [s % 4 === 0 ? 0.8 : 0.1, s % 8 === 4 ? 0.9 : 0.05, 0.55, 0.08, s % 8 === 4 ? 0.3 : 0.03, 0.08, s % 4 === 0 ? 0.5 : 0.12, 0.15][t]; return Math.random() < p ? (t >= 6 ? 1 + Math.floor(Math.random() * 8) : 1) : 0; }));
      store.set("beat:cur", grid); paint();
    });
    w.body.addEventListener("contextmenu", (e) => { const sl = e.target.closest("[data-slot]"); if (!sl) return; e.preventDefault(); store.set("beat:slot" + sl.dataset.slot, grid); toast("Saved your beat in slot " + sl.dataset.slot, "🥁 Beat Maker"); });
    w.onKey = (e) => { if (e.key === " ") { e.preventDefault(); play(); } };
    w.onClose = () => { clearInterval(timerId); return true; };
    paint(); return w;
  } };
})();
