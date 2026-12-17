/* ================= Nova OS: HTML Player (open .html files in a Nova OS window) ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { FS, APPS, I, el, $, esc, store, openWindow, toast, launch } = N;
  I.htmlplayer = '<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="#e8541e"/><rect x="10" y="12" width="28" height="24" rx="3" fill="#fff"/><path d="M10 17h28" stroke="#e8541e" stroke-width="2"/><path d="M19 23l-4 4 4 4M29 23l4 4-4 4M26 21l-4 12" stroke="#e8541e" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const DIR = "/Documents/HTML Files";
  const MAX_SAVE = 60 * 1024 * 1024; // bigger files still run, they just aren't copied into Nova OS
  const isHtml = (name) => /\.html?$/i.test(name || "");

  // Files run in a sandbox (their own private space), so a file can't read or change your Nova OS files.
  // Sandboxed pages can't use the browser's storage, so this little helper gives each file its own saved storage instead.
  const shim = (id, saved) => `<script>(function(){try{window.localStorage.length;return}catch(e){}var K=${JSON.stringify(id)},D=${JSON.stringify(saved || {})},M=new Map(Object.entries(D));
function send(){try{parent.postMessage({__novaHtmlStore:K,data:Object.fromEntries(M)},"*")}catch(e){}}
function mk(m,p){return{get length(){return m.size},key:function(i){return Array.from(m.keys())[i]||null},getItem:function(k){k=String(k);return m.has(k)?m.get(k):null},setItem:function(k,v){m.set(String(k),String(v));if(p)send()},removeItem:function(k){m.delete(String(k));if(p)send()},clear:function(){m.clear();if(p)send()}}}
try{Object.defineProperty(window,"localStorage",{value:mk(M,true),configurable:true})}catch(e){}try{Object.defineProperty(window,"sessionStorage",{value:mk(new Map(),false),configurable:true})}catch(e){}})();<\/script>`;
  const withShim = (html, id) => {
    const s = shim(id, store.get("htmlStore:" + id, {}));
    const m = /^\s*<!doctype[^>]*>/i.exec(html);
    return m ? html.slice(0, m[0].length) + s + html.slice(m[0].length) : s + html;
  };
  addEventListener("message", (e) => { const d = e.data; if (d && typeof d.__novaHtmlStore === "string" && d.data && typeof d.data === "object") { try { store.set("htmlStore:" + d.__novaHtmlStore.slice(0, 200), d.data); } catch (err) { /* storage full */ } } });

  APPS.htmlplayer = { name: "HTML Player", icon: I.htmlplayer, cat: "Tools", desc: "Open .html files (games, projects and pages you made) in a Nova OS window.", open(path) {
    const w = openWindow({ app: "htmlplayer", title: "HTML Player", icon: I.htmlplayer, w: 1000, h: 660, minW: 420, minH: 300 });
    w.body.classList.add("htmlp");
    w.body.innerHTML = `<div class="hp-bar"><button class="btn" data-a="open">📂 Open file</button><button class="btn" data-a="reload" disabled>↻ Reload</button><button class="btn" data-a="full" disabled>⛶ Full screen</button><span class="hp-name"></span></div>
      <div class="hp-home"><div class="hp-drop"><div style="font-size:42px">📄</div><b>Open an HTML file</b><span>Click <b>Open file</b> or drag a .html file here. Games and projects you made work great.</span><small>Each file runs in its own safe space, so it can't change your Nova OS files.</small></div><div class="hp-recent"></div></div>
      <iframe class="hp-frame" hidden allow="fullscreen; autoplay; gamepad; clipboard-write" sandbox="allow-scripts allow-forms allow-modals allow-pointer-lock allow-popups allow-downloads"></iframe>
      <input type="file" accept=".html,.htm,text/html" hidden>`;
    const frame = $(".hp-frame", w.body), home = $(".hp-home", w.body), input = $("input[type=file]", w.body), nameEl = $(".hp-name", w.body);
    let url = null, cur = null;
    const run = (html, name, id) => {
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob([withShim(html, id)], { type: "text/html" }));
      cur = { html, name, id }; frame.src = url; frame.hidden = false; home.hidden = true;
      nameEl.textContent = name; w.setTitle(name + " · HTML Player");
      w.body.querySelectorAll("[data-a=reload],[data-a=full]").forEach((b) => (b.disabled = false));
      setTimeout(() => { try { frame.focus(); } catch (e) { /* ignore */ } }, 50);
    };
    const openNova = async (p) => { const txt = await FS.readText(p); if (txt == null) return toast("That file doesn't exist anymore"); N.addRecent(p); run(txt, FS.nameOf ? FS.nameOf(p) : p.split("/").pop(), p); };
    const openLocal = async (file) => {
      if (!file) return; if (!isHtml(file.name) && !/html/.test(file.type)) return toast("Pick a .html file");
      const txt = await file.text();
      if (file.size <= MAX_SAVE) { try { const p = DIR + "/" + file.name; await FS.write(p, txt, "text/html"); N.addRecent(p); run(txt, file.name, p); drawRecent(); return; } catch (e) { /* storage full: just run it */ } }
      run(txt, file.name, "local:" + file.name);
    };
    const drawRecent = async () => {
      const list = (await FS.list(DIR).catch(() => [])).filter((x) => x.type === "file" && isHtml(x.name)).sort((a, b) => (b.mtime || 0) - (a.mtime || 0)).slice(0, 12);
      $(".hp-recent", w.body).innerHTML = list.length ? `<h4>Your HTML files</h4>${list.map((x) => `<button class="hp-item" data-p="${esc(x.path)}">📄 <span>${esc(x.name)}</span><small>${N.fmtSize ? N.fmtSize(x.size || 0) : ""}</small></button>`).join("")}` : "";
    };
    w.body.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]"), it = e.target.closest("[data-p]");
      if (it) return openNova(it.dataset.p);
      if (!a || a.disabled) return;
      if (a.dataset.a === "open") input.click();
      if (a.dataset.a === "reload" && cur) run(cur.html, cur.name, cur.id);
      if (a.dataset.a === "full") { try { frame.requestFullscreen(); } catch (err) { /* not allowed */ } }
    });
    input.addEventListener("change", () => { openLocal(input.files[0]); input.value = ""; });
    w.body.addEventListener("dragover", (e) => { e.preventDefault(); w.body.classList.add("drag"); });
    w.body.addEventListener("dragleave", () => w.body.classList.remove("drag"));
    w.body.addEventListener("drop", (e) => { e.preventDefault(); w.body.classList.remove("drag"); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) openLocal(f); });
    const close0 = w.onClose; w.onClose = () => { if (url) URL.revokeObjectURL(url); if (close0) close0(); };
    w.onFocus = () => setTimeout(() => { try { if (!frame.hidden) frame.focus(); } catch (e) { /* ignore */ } }, 0);
    drawRecent();
    if (path) openNova(path);
    return w;
  } };


  const css = document.createElement("style");
  css.textContent = `.htmlp{display:flex;flex-direction:column;background:var(--win-bg,#1b1d2a)}
.htmlp .hp-bar{display:flex;gap:6px;align-items:center;padding:6px 8px;border-bottom:1px solid rgba(127,127,127,.25)}
.htmlp .hp-bar .btn{padding:5px 10px;font-size:13px}.htmlp .hp-name{margin-left:8px;opacity:.75;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.htmlp .hp-home{flex:1;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:16px}
.htmlp .hp-drop{border:2px dashed rgba(127,127,127,.45);border-radius:14px;padding:28px;text-align:center;display:flex;flex-direction:column;gap:6px;align-items:center}
.htmlp.drag .hp-drop{border-color:var(--accent,#4ff0c8);background:rgba(79,240,200,.08)}
.htmlp .hp-drop small{opacity:.65}.htmlp .hp-recent h4{margin:0 0 8px}
.htmlp .hp-item{display:flex;gap:8px;align-items:center;width:100%;text-align:left;padding:8px 10px;border-radius:8px;background:rgba(127,127,127,.12);border:0;color:inherit;margin-bottom:4px;cursor:pointer}
.htmlp .hp-item span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.htmlp .hp-item small{opacity:.6}
.htmlp .hp-frame{flex:1;width:100%;border:0;background:#fff}`;
  document.head.appendChild(css);

  // the single-file Nova OS has no server, so the web browser app (which needs one) is hidden there
  if (window.NOVA_STANDALONE && APPS.browser) { APPS.browser.hidden = true; APPS.browser._baseHidden = true; APPS.browser.open = () => toast("The web browser isn't part of the single-file Nova OS."); }
})();
