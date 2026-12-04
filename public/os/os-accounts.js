/* ================= Nova OS 1.4: user accounts + online sync ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, save, FS, el, $, $$, esc, store, toast, ask, confirmBox, on, emit, ACCOUNTS } = N;
  const SUPA_URL = "https://zgkcyahphwwujvjwxgtr.supabase.co";
  const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpna2N5YWhwaHd3dWp2and4Z3RyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyNTI2NTYsImV4cCI6MjExMTgyODY1Nn0.KJYtgBZR1jddW1hTLhujMQxA8X9PBvJk-da03mkvqPE"; // public anon key (safe to ship)
  const EMAIL_DOMAIN = "users.nova-os.app";
  const MAX_FILE = 10 * 1024 * 1024;
  const AVATARS = ["🦊", "🐼", "🐯", "🐸", "🦄", "🐙", "🐧", "🦁", "🐶", "🐱", "🚀", "⚽", "🎮", "🌈", "🍕", "👾"];

  /* =====================================================================
     LOCAL USERS
     ===================================================================== */
  function addUser(name, avatar) {
    const id = "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    try { localStorage.setItem("novaos:u:" + id + ":settings", JSON.stringify({ user: name, avatar, theme: S.theme, skipBoot: false })); } catch { return null; }
    ACCOUNTS.setIds([...ACCOUNTS.ids(), id]); return id;
  }
  async function removeUser(id) {
    if (id === "default" || id === ACCOUNTS.uid) return;
    const pre = "novaos:u:" + id + ":"; const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(pre)) keys.push(k); } keys.forEach((k) => localStorage.removeItem(k));
    try { indexedDB.deleteDatabase("novaos-fs-" + id); } catch { /* ignore */ }
    ACCOUNTS.setIds(ACCOUNTS.ids().filter((x) => x !== id));
  }

  /* =====================================================================
     ONLINE SYNC (Supabase)
     ===================================================================== */
  let sb = null, session = null, syncing = false, dirty = false, lastSync = store.get("sync:last", 0), status = "", timer = 0, debounce = 0;
  const client = () => { if (sb) return sb; if (!window.supabase || !window.supabase.createClient) throw new Error("Online sync couldn't load. Check your internet connection."); sb = window.supabase.createClient(SUPA_URL, SUPA_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "novaos-sync-" + ACCOUNTS.uid } }); return sb; };
  const cleanName = (u) => String(u || "").trim().toLowerCase();
  const validName = (u) => /^[a-z0-9_]{3,20}$/.test(u);
  const b64url = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const objKey = (uid, path) => uid + "/" + b64url(path);
  const username = () => (session && session.user && (session.user.user_metadata || {}).username) || store.get("sync:user", "");
  const setStatus = (t) => { status = t; emit("syncstatus", t); };

  // remember deletions and changes so sync knows what happened while offline
  const tomb = () => store.get("sync:deleted", {});
  const addTomb = (p) => { if (!session || p.startsWith("/.")) return; const t = tomb(); t[p] = Date.now(); store.set("sync:deleted", t); markDirty(); };
  const origRemove = FS.remove, origMove = FS.move, origWrite = FS.write;
  FS.remove = async (p) => { const n = FS.norm(p); const items = (await FS.all()).filter((x) => x.path === n || x.path.startsWith(n + "/")); await origRemove(p); items.forEach((x) => addTomb(x.path)); };
  FS.move = async (a, b) => { const n = FS.norm(a); const items = (await FS.all()).filter((x) => x.path === n || x.path.startsWith(n + "/")); await origMove(a, b); items.forEach((x) => addTomb(x.path)); markDirty(); };
  FS.write = async (...args) => { await origWrite(...args); markDirty(); };
  const origTrash = FS.trash; FS.trash = async (p) => { const n = FS.norm(p); const items = n.startsWith("/.") ? [] : (await FS.all()).filter((x) => x.path === n || x.path.startsWith(n + "/")); const r = await origTrash(p); items.forEach((x) => addTomb(x.path)); return r; };
  function markDirty() { if (!session) return; dirty = true; clearTimeout(debounce); debounce = setTimeout(() => sync(), 15000); }

  // app data to sync (settings + everything apps saved), minus sync's own bookkeeping
  function bundleNow() { const kv = {}; for (const k of store.keys()) { if (k.startsWith("sync:") || k === "settings") continue; try { const raw = localStorage.getItem(ACCOUNTS.prefix + k); if (raw && raw.length < 200000) kv[k] = JSON.parse(raw); } catch { /* skip */ } } return { settings: S, kv }; }
  const hash = (o) => { const s = JSON.stringify(o); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  function applyBundle(b) {
    if (!b || !b.settings) return;
    const keepLocal = { pass: S.pass }; Object.assign(S, b.settings, b.settings.pass ? {} : keepLocal); save();
    for (const [k, v] of Object.entries(b.kv || {})) store.set(k, v);
    N.applyTheme(); N.renderIcons(); N.renderTaskbar(); if (N.renderWidgets) N.renderWidgets();
  }

  async function signUp(user, pass) {
    user = cleanName(user); if (!validName(user)) throw new Error("Usernames are 3–20 letters, numbers or _ (no spaces).");
    if (String(pass).length < 6) throw new Error("Passwords need at least 6 characters.");
    const c = client(); const { data, error } = await c.auth.signUp({ email: user + "@" + EMAIL_DOMAIN, password: pass, options: { data: { username: user } } });
    if (error) throw new Error(/registered|exists/i.test(error.message) ? "That username is taken. Try another one." : error.message);
    if (!data.session) throw new Error("Your account was made, but the Nova OS owner needs to turn off “Confirm email” in Supabase (Authentication → Sign In / Providers → Email) before you can sign in.");
    session = data.session; store.set("sync:user", user);
    await c.from("nova_profiles").upsert({ user_id: session.user.id, username: user, bundle: bundleNow(), files: {}, deleted: {}, updated_at: new Date().toISOString() });
    store.set("sync:bundleHash", ""); store.set("sync:remoteAt", "");
    await sync(true); startTimer(); return user;
  }
  async function signIn(user, pass) {
    user = cleanName(user); if (!validName(user)) throw new Error("That doesn't look like a username.");
    const c = client(); const { data, error } = await c.auth.signInWithPassword({ email: user + "@" + EMAIL_DOMAIN, password: pass });
    if (error) throw new Error(/confirm/i.test(error.message) ? "This account isn't confirmed yet. The Nova OS owner needs to turn off “Confirm email” in Supabase." : "Wrong username or password.");
    session = data.session; store.set("sync:user", user);
    const { data: prof } = await c.from("nova_profiles").select("username,updated_at,bundle").eq("user_id", session.user.id).maybeSingle();
    if (!prof) await c.from("nova_profiles").insert({ user_id: session.user.id, username: user, bundle: bundleNow() });
    else if (!store.get("sync:remoteAt", "")) { // first time on this computer: take the cloud copy of settings
      const useCloud = await confirmBox(`Welcome back, ${user}! Load your settings and app data from the cloud onto this computer?\n(Your files will be combined either way.)`, "Load from cloud");
      if (useCloud) { applyBundle(prof.bundle); store.set("sync:bundleHash", hash(bundleNow())); store.set("sync:remoteAt", prof.updated_at); }
    }
    await sync(true); startTimer(); return user;
  }
  async function signOutSync() { try { await client().auth.signOut(); } catch { /* ignore */ } session = null; clearInterval(timer); store.del("sync:user"); store.del("sync:remoteAt"); store.del("sync:bundleHash"); setStatus("Signed out"); }
  function startTimer() { clearInterval(timer); timer = setInterval(() => sync(), 3 * 60 * 1000); }

  async function sync(loud) {
    if (!session || syncing) return; syncing = true; dirty = false; setStatus("Syncing…");
    const c = client(), uid = session.user.id; let up = 0, down = 0, del = 0;
    try {
      const { data: prof, error } = await c.from("nova_profiles").select("bundle,files,deleted,updated_at").eq("user_id", uid).single(); if (error) throw error;
      const R = prof.files || {}, RD = prof.deleted || {}, LD = tomb(), all = (await FS.all()).filter((x) => !x.path.startsWith("/.") && x.path !== "/");
      const L = {}; for (const n of all) L[n.path] = n;
      const newR = Object.assign({}, R), newRD = Object.assign({}, RD);
      const paths = new Set([...Object.keys(L), ...Object.keys(R), ...Object.keys(LD)]);
      for (const p of paths) {
        const l = L[p], r = R[p];
        if (l && r) {
          if (l.type === "dir" || r.d) continue;
          if (l.mtime > r.m + 1500) { if (await upload(c, uid, l)) { newR[p] = meta(l); up++; } }
          else if (r.m > l.mtime + 1500) { if (await download(c, uid, p, r)) down++; }
        } else if (l && !r) {
          if (RD[p] && RD[p] > l.mtime) { await origRemove(p); del++; }
          else if (l.type === "dir") { newR[p] = meta(l); delete newRD[p]; }
          else if (l.size <= MAX_FILE) { if (await upload(c, uid, l)) { newR[p] = meta(l); delete newRD[p]; up++; } }
        } else if (!l && r) {
          if (LD[p] && LD[p] >= r.m) { if (!r.d) await c.storage.from("nova-files").remove([objKey(uid, p)]); delete newR[p]; newRD[p] = LD[p]; del++; }
          else if (r.d) { await FS.mkdir(p); down++; }
          else if (await download(c, uid, p, r)) down++;
        }
      }
      // settings + app data
      const b = bundleNow(), lh = hash(b), localChanged = lh !== store.get("sync:bundleHash", ""), remoteChanged = prof.updated_at !== store.get("sync:remoteAt", "");
      let bundle = prof.bundle;
      if (remoteChanged && !localChanged && prof.bundle && prof.bundle.settings) { applyBundle(prof.bundle); }
      else if (localChanged || !prof.bundle || !prof.bundle.settings) bundle = b;
      const now = new Date().toISOString();
      const { error: e2 } = await c.from("nova_profiles").update({ bundle, files: newR, deleted: pruneOld(newRD), updated_at: now }).eq("user_id", uid); if (e2) throw e2;
      store.set("sync:deleted", {}); store.set("sync:bundleHash", hash(bundleNow())); store.set("sync:remoteAt", now);
      lastSync = Date.now(); store.set("sync:last", lastSync);
      setStatus(`Synced ${new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` + (up + down + del ? ` · ↑${up} ↓${down}${del ? " ✕" + del : ""}` : ""));
      if (loud || up + down + del) toast(up + down + del ? `Synced: ${up} up, ${down} down${del ? ", " + del + " removed" : ""}` : "Everything is up to date", "☁️ Online sync");
    } catch (e) { setStatus("Sync problem: " + (e.message || e)); if (loud) toast(e.message || String(e), "☁️ Sync problem"); }
    finally { syncing = false; if (dirty) markDirty(); }
  }
  const meta = (n) => (n.type === "dir" ? { d: 1, m: n.mtime || 0 } : { m: n.mtime || 0, s: n.size || 0, t: n.mime || "" });
  const pruneOld = (o) => { const cut = Date.now() - 60 * 864e5, out = {}; for (const [k, v] of Object.entries(o)) if (v > cut) out[k] = v; return out; };
  async function upload(c, uid, n) {
    const blob = typeof n.data === "string" ? new Blob([n.data], { type: n.mime || "text/plain" }) : n.data; if (!blob) return false;
    const { error } = await c.storage.from("nova-files").upload(objKey(uid, n.path), blob, { upsert: true, contentType: n.mime || blob.type || "application/octet-stream" });
    if (error) { console.warn("upload failed", n.path, error); return false; } return true;
  }
  async function download(c, uid, p, r) {
    const { data, error } = await c.storage.from("nova-files").download(objKey(uid, p)); if (error || !data) { console.warn("download failed", p, error); return false; }
    const isText = /^text\/|json|javascript|xml/.test(r.t || "") ; const body = isText ? await data.text() : new Blob([data], { type: r.t || data.type });
    await FS.put({ path: p, type: "file", data: body, mime: r.t || data.type, size: r.s || data.size, mtime: r.m }); return true;
  }

  // restore a saved session for this user
  async function resume() {
    if (!store.get("sync:user", "")) return;
    try { const { data } = await client().auth.getSession(); if (data && data.session) { session = data.session; setStatus("Signed in"); startTimer(); setTimeout(() => sync(), 4000); } } catch { /* offline */ }
  }
  on("ready", resume);
  addEventListener("beforeunload", () => { if (dirty && session) sync(); });
  N.sync = { sync: () => sync(true), get user() { return session ? username() : ""; }, get status() { return status; } };

  /* =====================================================================
     SETTINGS → ACCOUNTS
     ===================================================================== */
  N.settingsSections.push({ key: "accounts", icon: "👥", name: "Accounts", render(main, redraw) {
    const users = ACCOUNTS.all(), me = ACCOUNTS.uid, signed = !!session;
    main.innerHTML = `<h2>Accounts</h2>
      <h3>People who use this computer</h3>
      <div class="ac-users">${users.map((u) => `<div class="ac-user ${u.id === me ? "me" : ""}"><span class="avatar">${esc(u.avatar)}</span><div><b>${esc(u.name)}</b><small>${u.id === me ? "Signed in now" : u.pass ? "🔒 Has a password" : "No password"}</small></div>${u.id === me ? "" : `<button class="btn" data-sw="${u.id}">Switch</button>${u.id !== "default" ? `<button class="btn danger" data-rm="${u.id}">Remove</button>` : ""}`}</div>`).join("")}</div>
      <button class="btn primary" id="ac-add">➕ Add a person</button>
      <p class="ac-note">Each person gets their own files, wallpaper, settings, game scores and password. Change your own name, picture and password in <b>Settings → Account</b>.</p>
      <h3>☁️ Online sync</h3>
      ${signed ? `<div class="ac-cloud"><span class="avatar">☁️</span><div><b>Signed in as ${esc(username())}</b><small class="ac-status">${esc(status || "Ready")}${lastSync ? " · last sync " + new Date(lastSync).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : ""}</small></div><button class="btn primary" id="ac-sync">Sync now</button><button class="btn" id="ac-out">Sign out</button></div>
        <p class="ac-note">Your files, settings and app data sync automatically every few minutes. Sign in with the same username on another computer to get them there too. Files over 10 MB stay on this computer.</p>`
      : `<p class="ac-note">Make a free Nova account to keep your files and settings in the cloud and use them on any computer. You only need a username and password, no email.</p>
        <form class="ac-form"><input class="txt" name="u" placeholder="Username" autocomplete="username" maxlength="20" required><input class="txt" name="p" type="password" placeholder="Password (6+ characters)" autocomplete="current-password" required>
        <button class="btn primary" name="in">Sign in</button><button class="btn" name="up">Create account</button></form><div class="ac-err"></div>
        <p class="ac-note">🔒 Pick a password you don't use anywhere else, and never share it with anyone except a parent or guardian.</p>`}`;
    $$("[data-sw]", main).forEach((b) => b.addEventListener("click", () => ACCOUNTS.switchTo(b.dataset.sw)));
    $$("[data-rm]", main).forEach((b) => b.addEventListener("click", async () => { const u = ACCOUNTS.info(b.dataset.rm); if (!(await confirmBox(`Remove ${u.name}? Their files and settings on this computer will be deleted.`, "Remove"))) return; await removeUser(u.id); toast(u.name + " was removed"); redraw(); }));
    $("#ac-add", main).addEventListener("click", async () => {
      const name = await ask("What's the new person's name?", ""); if (!name) return;
      const av = AVATARS[Math.floor(Math.random() * AVATARS.length)]; const id = addUser(name.slice(0, 24), av); if (!id) return toast("Couldn't add a person (storage is full)");
      if (await confirmBox(`${name} was added! Switch to ${name} now?`, "Switch")) ACCOUNTS.switchTo(id); else redraw();
    });
    const form = $(".ac-form", main);
    if (form) {
      const err = $(".ac-err", main); let mode = "in";
      form.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) mode = b.name; });
      form.addEventListener("submit", async (e) => {
        e.preventDefault(); err.textContent = ""; const btns = $$("button", form); btns.forEach((b) => (b.disabled = true)); err.textContent = mode === "up" ? "Creating your account…" : "Signing in…";
        try { const u = mode === "up" ? await signUp(form.u.value, form.p.value) : await signIn(form.u.value, form.p.value); toast(`Signed in as ${u}`, "☁️ Online sync"); redraw(); }
        catch (x) { err.textContent = x.message || String(x); btns.forEach((b) => (b.disabled = false)); }
      });
    }
    $("#ac-sync", main)?.addEventListener("click", async () => { await sync(true); redraw(); });
    $("#ac-out", main)?.addEventListener("click", async () => { await signOutSync(); toast("Signed out of online sync"); redraw(); });
    const st = (t) => { const x = $(".ac-status", main); if (x) x.textContent = t; }; on("syncstatus", st);
  } });
})();
