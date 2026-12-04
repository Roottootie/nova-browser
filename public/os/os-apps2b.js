/* ================= Nova OS 1.4: Fun + Tools packs ================= */
"use strict";
(() => {
  const N = window.NOS; if (!N) return;
  const { S, FS, APPS, I, el, $, $$, esc, store, openWindow, toast, fileDialog, ask, confirmBox, launch, notify } = N;
  const ic = (bg, inner) => `<svg viewBox="0 0 48 48"><rect x="4" y="4" width="40" height="40" rx="10" fill="${bg}"/>${inner}</svg>`;
  const emo = (bg, e) => ic(bg, `<text x="24" y="33" text-anchor="middle" font-size="22">${e}</text>`);
  Object.assign(I, {
    vpet: emo("#ffb84d", "🐣"), soundboard: emo("#7a3cff", "🔊"), fortune: emo("#3b1f6e", "🔮"), drawguess: emo("#0ea5a4", "🎨"),
    screenrec: ic("#c81e3a", '<rect x="9" y="12" width="30" height="20" rx="2.5" fill="#fff"/><circle cx="24" cy="22" r="5" fill="#c81e3a"/><path d="M18 38h12M24 32v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
    qr: ic("#111827", '<rect x="11" y="11" width="10" height="10" fill="#fff"/><rect x="27" y="11" width="10" height="10" fill="#fff"/><rect x="11" y="27" width="10" height="10" fill="#fff"/><rect x="14" y="14" width="4" height="4" fill="#111827"/><rect x="30" y="14" width="4" height="4" fill="#111827"/><rect x="14" y="30" width="4" height="4" fill="#111827"/><g fill="#00f3ff"><rect x="27" y="27" width="4" height="4"/><rect x="33" y="31" width="4" height="4"/><rect x="29" y="33" width="3" height="4"/></g>'),
    dictionary: ic("#7c2d12", '<rect x="12" y="9" width="24" height="30" rx="2" fill="#fde7c7"/><rect x="12" y="9" width="5" height="30" rx="1.5" fill="#c2410c"/><text x="27" y="30" text-anchor="middle" font-size="14" font-weight="900" font-family="Georgia" fill="#7c2d12">Aa</text>'),
    worldclock: ic("#0b3d91", '<circle cx="24" cy="24" r="14" fill="#5fb3ff"/><path d="M14 20c4 2 7 0 9 3s-1 6 2 8 5-1 7 1M20 11c1 3 4 3 5 6" fill="none" stroke="#2fbf71" stroke-width="3" stroke-linecap="round"/><path d="M24 15v9l6 3" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>'),
    pdf: ic("#b91c1c", '<path d="M14 9h14l7 7v23H14z" fill="#fff"/><path d="M28 9v7h7" fill="#fecaca"/><text x="24.5" y="33" text-anchor="middle" font-size="9" font-weight="900" font-family="Arial" fill="#b91c1c">PDF</text>'),
  });
  const FUN = "Fun", TOOLS = "Tools";
  let actx = null; const ac = () => { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); return actx; };
  const vol = () => S.volume / 100;

  /* =====================================================================
     VIRTUAL PET
     ===================================================================== */
  const PETS = [["🐱", "Kitty"], ["🐶", "Puppy"], ["🐲", "Dragon"], ["👾", "Alien"], ["🐰", "Bunny"], ["🐼", "Panda"], ["🦊", "Fox"], ["🐸", "Froggy"]];
  APPS.vpet = { name: "Virtual Pet", icon: I.vpet, group: FUN, store: true, single: true, cat: "Fun", desc: "Adopt a pet! Feed it, play with it, keep it clean and watch it grow up.", open() {
    const w = openWindow({ app: "vpet", title: "Virtual Pet", icon: I.vpet, w: 520, h: 600, minW: 400, minH: 480 });
    w.body.classList.add("vpapp");
    let pet = store.get("vpet", null), anim = "", animT = 0, bubble = "", ball = null;
    const now = () => Date.now();
    function decay() { if (!pet) return; const hrs = (now() - pet.t) / 3600000; if (hrs <= 0) return; const sleep = pet.sleeping; pet.food = Math.max(0, pet.food - hrs * 6); pet.fun = Math.max(0, pet.fun - hrs * 8); pet.clean = Math.max(0, pet.clean - hrs * 4); pet.energy = sleep ? Math.min(100, pet.energy + hrs * 30) : Math.max(0, pet.energy - hrs * 5); if (sleep && pet.energy >= 100) pet.sleeping = false; pet.t = now(); pet.age += hrs; store.set("vpet", pet); }
    const mood = () => { const avg = (pet.food + pet.fun + pet.clean + pet.energy) / 4; return pet.sleeping ? ["Sleeping", "😴"] : avg > 75 ? ["Super happy", "😄"] : avg > 50 ? ["Happy", "🙂"] : avg > 25 ? ["A bit grumpy", "😕"] : ["Sad", "😢"]; };
    const stage = () => (pet.age < 24 ? ["Baby", 0.8] : pet.age < 24 * 7 ? ["Kid", 1] : ["Grown-up", 1.2]);
    function adopt() {
      w.body.innerHTML = `<div class="vp-adopt"><h2>Adopt a pet!</h2><p>Pick a friend. Pets get hungry, bored and sleepy even when the app is closed, so come back to visit!</p><div class="vp-pick">${PETS.map(([e, n], i) => `<button data-i="${i}"><span>${e}</span>${n}</button>`).join("")}</div></div>`;
      $$("[data-i]", w.body).forEach((b) => b.addEventListener("click", async () => { const [e, kind] = PETS[+b.dataset.i]; const name = ((await ask(`What will you name your ${kind.toLowerCase()}?`, kind)) || kind).slice(0, 16); pet = { e, kind, name, food: 80, fun: 80, clean: 90, energy: 90, age: 0, t: now(), xp: 0, sleeping: false }; store.set("vpet", pet); draw(); }));
    }
    function act(k) {
      decay(); if (pet.sleeping && k !== "wake") { bubble = "Shh… " + pet.name + " is sleeping 💤"; return draw(); }
      const say = { feed: ["Yum! 🍎", "Nom nom 🍕", "Delicious! 🍩"], play: ["Wheee! ⚽", "Again! 🎾", "So fun! 🎈"], clean: ["Squeaky clean! 🫧", "Splish splash 🛁"], sleep: ["Good night 🌙"], pet: ["❤️", "Purr… 💕", "Hehe 😊"] };
      if (k === "feed") { if (pet.food > 95) bubble = pet.name + " is full!"; else { pet.food = Math.min(100, pet.food + 25); pet.clean = Math.max(0, pet.clean - 4); bubble = pick(say.feed); anim = "bounce"; N.sound("tick"); } }
      if (k === "play") { if (pet.energy < 15) bubble = pet.name + " is too tired to play"; else { ball = { x: 0, t: 0 }; pet.fun = Math.min(100, pet.fun + 22); pet.energy = Math.max(0, pet.energy - 10); pet.food = Math.max(0, pet.food - 5); bubble = pick(say.play); anim = "jump"; } }
      if (k === "clean") { pet.clean = 100; bubble = pick(say.clean); anim = "wiggle"; }
      if (k === "sleep") { pet.sleeping = true; bubble = pick(say.sleep); }
      if (k === "wake") { pet.sleeping = false; bubble = "Good morning! ☀️"; }
      if (k === "pet") { pet.fun = Math.min(100, pet.fun + 4); bubble = pick(say.pet); anim = "wiggle"; }
      pet.xp = (pet.xp || 0) + 1; animT = 0.8; store.set("vpet", pet); draw();
    }
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    function draw() {
      if (!pet) return adopt(); decay(); const [m, face] = mood(), [stg, sc] = stage();
      const bar = (n, v, c) => `<div class="vp-stat"><span>${n}</span><div><i style="width:${v}%;background:${v < 25 ? "#ef4444" : c}"></i></div><b>${Math.round(v)}</b></div>`;
      w.body.innerHTML = `<div class="vp-top"><b>${esc(pet.name)}</b><span>${esc(stg)} ${esc(pet.kind.toLowerCase())} · ${face} ${m}</span></div>
        <div class="vp-room ${pet.sleeping ? "night" : ""}"><div class="vp-bubble" ${bubble ? "" : "hidden"}>${esc(bubble)}</div><div class="vp-pet ${anim}" style="--sc:${sc}">${pet.e}</div>${pet.clean < 40 ? '<div class="vp-dirt">💩</div>' : ""}${ball ? '<div class="vp-ball">⚽</div>' : ""}${pet.sleeping ? '<div class="vp-zzz">💤</div>' : ""}</div>
        <div class="vp-stats">${bar("🍎 Food", pet.food, "#f59e0b")}${bar("🎈 Fun", pet.fun, "#ec4899")}${bar("🫧 Clean", pet.clean, "#06b6d4")}${bar("⚡ Energy", pet.energy, "#22c55e")}</div>
        <div class="vp-acts">${pet.sleeping ? `<button class="btn primary" data-k="wake">☀️ Wake up</button>` : `<button class="btn" data-k="feed">🍎 Feed</button><button class="btn" data-k="play">⚽ Play</button><button class="btn" data-k="clean">🛁 Bath</button><button class="btn" data-k="sleep">🌙 Sleep</button>`}</div>
        <div class="vp-foot">Age: ${pet.age < 1 ? Math.round(pet.age * 60) + " minutes" : pet.age < 48 ? Math.round(pet.age) + " hours" : Math.round(pet.age / 24) + " days"} · Love points: ${pet.xp || 0} <button class="tool txt" data-k="rehome">Adopt a new pet</button></div>`;
      $$("[data-k]", w.body).forEach((b) => b.addEventListener("click", async () => { if (b.dataset.k === "rehome") { if (await confirmBox(`Say goodbye to ${pet.name} and adopt a new pet?`, "New pet")) { pet = null; store.del("vpet"); adopt(); } return; } act(b.dataset.k); }));
      $(".vp-pet", w.body).addEventListener("click", () => act("pet"));
      setTimeout(() => { anim = ""; ball = null; const p = $(".vp-pet", w.body); if (p) p.className = "vp-pet"; const bb = $(".vp-ball", w.body); if (bb) bb.remove(); }, 900);
    }
    const iv = setInterval(() => { if (!w.el.isConnected) return clearInterval(iv); if (pet) { const before = mood()[0]; decay(); if (mood()[0] !== before) { bubble = ""; draw(); } else $$(".vp-stat b", w.body).forEach((b, i) => { const v = [pet.food, pet.fun, pet.clean, pet.energy][i]; b.textContent = Math.round(v); b.previousElementSibling.firstElementChild.style.width = v + "%"; }); } }, 20000);
    draw(); return w;
  } };
  // gentle reminder when the pet is hungry
  N.on("ready", () => setTimeout(() => { const p = store.get("vpet", null); if (!p || !APPS.vpet || APPS.vpet.hidden) return; const hrs = (Date.now() - p.t) / 3600000; if (p.food - hrs * 6 < 25) notify(`${p.name} is hungry! 🍎`, "Virtual Pet", { app: "vpet" }); }, 8000));

  /* =====================================================================
     SOUNDBOARD
     ===================================================================== */
  APPS.soundboard = { name: "Soundboard", icon: I.soundboard, group: FUN, store: true, single: true, cat: "Fun", desc: "16 silly sound effects plus 4 pads you can record your own sounds on.", open() {
    const w = openWindow({ app: "soundboard", title: "Soundboard", icon: I.soundboard, w: 640, h: 560, minW: 420, minH: 420 });
    w.body.classList.add("sbapp");
    const T = (f, d, type, v, f2, delay) => { const c = ac(), t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime((v || 0.3) * vol(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05); };
    const Nz = (d, hp, v, delay, lp) => { const c = ac(), t = c.currentTime + (delay || 0), b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = lp ? "lowpass" : "highpass"; f.frequency.value = hp; g.gain.setValueAtTime((v || 0.3) * vol(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f).connect(g).connect(c.destination); s.start(t); };
    const SOUNDS = [
      ["📯", "Air horn", () => { [0, 0.25].forEach((d) => { T(440, 0.22, "sawtooth", 0.25, 0, d); T(554, 0.22, "sawtooth", 0.18, 0, d); }); T(440, 0.7, "sawtooth", 0.25, 0, 0.5); T(554, 0.7, "sawtooth", 0.18, 0, 0.5); }],
      ["🥁", "Drum roll", () => { for (let i = 0; i < 24; i++) Nz(0.06, 800, 0.2 + i / 60, i * 0.045); Nz(0.5, 300, 0.6, 1.1); T(70, 0.5, "sine", 0.6, 40, 1.1); }],
      ["👏", "Applause", () => { for (let i = 0; i < 60; i++) Nz(0.04, 1500, Math.random() * 0.3, Math.random() * 2); }],
      ["🔫", "Laser", () => T(1800, 0.3, "square", 0.15, 120)],
      ["🤸", "Boing", () => { const c = ac(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.frequency.value = 220; l.frequency.value = 18; lg.gain.value = 60; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0.3 * vol(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8); o.frequency.exponentialRampToValueAtTime(440, t + 0.8); o.connect(g).connect(c.destination); o.start(t); l.start(t); o.stop(t + 0.85); l.stop(t + 0.85); }],
      ["💨", "Whoosh", () => Nz(0.6, 400, 0.4)],
      ["🔔", "Ding", () => { T(1320, 1.2, "sine", 0.3); T(2640, 0.6, "sine", 0.08); }],
      ["🎺", "Sad trombone", () => [392, 370, 349, 330].forEach((f, i) => T(f, i === 3 ? 1 : 0.4, "sawtooth", 0.18, i === 3 ? 300 : 0, i * 0.42))],
      ["🪙", "Coin", () => { T(988, 0.08, "square", 0.15); T(1319, 0.4, "square", 0.15, 0, 0.08); }],
      ["⬆️", "Jump", () => T(300, 0.25, "square", 0.15, 900)],
      ["💥", "Explosion", () => { Nz(1.4, 60, 0.9, 0, true); T(80, 1, "sine", 0.6, 30); }],
      ["🚨", "Siren", () => { for (let i = 0; i < 4; i++) T(i % 2 ? 900 : 600, 0.45, "triangle", 0.2, i % 2 ? 600 : 900, i * 0.45); }],
      ["💓", "Heartbeat", () => { for (let i = 0; i < 3; i++) { T(60, 0.15, "sine", 0.7, 40, i * 0.8); T(55, 0.15, "sine", 0.5, 35, i * 0.8 + 0.22); } }],
      ["🥁", "Ba dum tss", () => { T(120, 0.15, "sine", 0.5, 60); T(160, 0.15, "sine", 0.5, 80, 0.15); Nz(0.6, 6000, 0.35, 0.32); }],
      ["🐱", "Meow", () => { const c = ac(), t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(500, t); o.frequency.linearRampToValueAtTime(900, t + 0.15); o.frequency.linearRampToValueAtTime(450, t + 0.6); f.type = "bandpass"; f.frequency.setValueAtTime(1200, t); f.frequency.linearRampToValueAtTime(2500, t + 0.2); f.Q.value = 6; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.4 * vol(), t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65); o.connect(f).connect(g).connect(c.destination); o.start(t); o.stop(t + 0.7); }],
      ["🎉", "Ta-da!", () => { [523, 659, 784].forEach((f, i) => T(f, 0.15, "triangle", 0.25, 0, i * 0.1)); [523, 659, 784, 1047].forEach((f) => T(f, 0.9, "triangle", 0.15, 0, 0.35)); }],
    ];
    const custom = store.get("sb:custom", [null, null, null, null]);
    let rec = null;
    function draw() {
      w.body.innerHTML = `<div class="sb-grid">${SOUNDS.map(([e, n], i) => `<button class="sb-pad" data-i="${i}"><span>${e}</span>${n}</button>`).join("")}</div><h4>🎙 Your sounds <small>Click to play · right-click to record (3 seconds)</small></h4><div class="sb-grid four">${custom.map((p, i) => `<button class="sb-pad mine ${p ? "" : "empty"} ${rec === i ? "rec" : ""}" data-c="${i}"><span>${rec === i ? "🔴" : p ? "🎵" : "➕"}</span>${rec === i ? "Recording…" : p ? "Sound " + (i + 1) : "Record"}</button>`).join("")}</div>`;
    }
    async function record(i) {
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast("Allow microphone access to record your own sounds"); }
      const mr = new MediaRecorder(stream), chunks = []; rec = i; draw(); mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => { stream.getTracks().forEach((t) => t.stop()); const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" }); const p = "/Music/Soundboard/Sound " + (i + 1) + ".webm"; await FS.write(p, blob, blob.type); custom[i] = p; store.set("sb:custom", custom); rec = null; draw(); toast("Saved your sound to Music/Soundboard"); };
      mr.start(); setTimeout(() => mr.state === "recording" && mr.stop(), 3000);
    }
    w.body.addEventListener("click", async (e) => { const b = e.target.closest(".sb-pad"); if (!b) return; b.classList.add("hit"); setTimeout(() => b.classList.remove("hit"), 150);
      if (b.dataset.i) SOUNDS[+b.dataset.i][2]();
      else { const i = +b.dataset.c; if (!custom[i]) return record(i); const n = await FS.read(custom[i]); if (!n) { custom[i] = null; store.set("sb:custom", custom); return draw(); } const a = new Audio(URL.createObjectURL(n.data)); a.volume = vol(); a.play(); } });
    w.body.addEventListener("contextmenu", (e) => { const b = e.target.closest("[data-c]"); if (!b) return; e.preventDefault(); record(+b.dataset.c); });
    w.onKey = (e) => { const k = "1234567890qwerty".indexOf(e.key.toLowerCase()); if (k >= 0 && !e.ctrlKey && !e.altKey) SOUNDS[k][2](); };
    draw(); return w;
  } };

  /* =====================================================================
     FORTUNE TELLER
     ===================================================================== */
  APPS.fortune = { name: "Fortune Teller", icon: I.fortune, group: FUN, store: true, single: true, cat: "Fun", desc: "Ask the Magic 8-Ball, crack a fortune cookie, or flip a coin and roll dice.", open() {
    const w = openWindow({ app: "fortune", title: "Fortune Teller", icon: I.fortune, w: 560, h: 580, minW: 420, minH: 480 });
    w.body.classList.add("ftapp");
    const EIGHT = ["It is certain.", "Without a doubt.", "Yes, definitely!", "You may rely on it.", "Most likely.", "Outlook good.", "Signs point to yes.", "Reply hazy, try again.", "Ask again later.", "Better not tell you now.", "Cannot predict now.", "Concentrate and ask again.", "Don't count on it.", "My reply is no.", "Outlook not so good.", "Very doubtful."];
    const COOKIES = ["A fun surprise is coming your way.", "Your kindness will come back to you.", "Today is a great day to try something new.", "You will make someone smile today.", "Big things start with small steps.", "An old friend is thinking of you.", "You are braver than you think.", "Your hard work will pay off soon.", "Laughter is your superpower.", "Adventure is just around the corner.", "Good news will arrive from far away.", "You will learn something amazing this week.", "Share your snacks and gain a friend.", "Believe in yourself and others will too.", "A clever idea is about to pop into your head."];
    let tab = "8ball";
    function draw() {
      w.body.innerHTML = `<div class="ft-tabs">${[["8ball", "🎱 Magic 8-Ball"], ["cookie", "🥠 Fortune Cookie"], ["luck", "🪙 Coin & Dice"]].map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${n}</button>`).join("")}</div><div class="ft-body"></div><p class="ft-note">Just for fun! 🔮 Real life is up to you.</p>`;
      const b = $(".ft-body", w.body);
      if (tab === "8ball") { b.innerHTML = `<input class="txt ft-q" placeholder="Ask a yes-or-no question…" maxlength="80"><div class="ft-ball"><div class="ft-win"><span>8</span></div></div><button class="btn primary ft-go">Shake the ball</button>`; const go = () => { const ball = $(".ft-ball", b); ball.classList.remove("shake"); void ball.offsetWidth; ball.classList.add("shake"); N.sound("tick"); setTimeout(() => { $(".ft-win", b).innerHTML = `<div class="ft-tri">${esc(EIGHT[Math.floor(Math.random() * EIGHT.length)])}</div>`; }, 700); }; $(".ft-go", b).addEventListener("click", go); $(".ft-q", b).addEventListener("keydown", (e) => { if (e.key === "Enter") go(); }); }
      if (tab === "cookie") { b.innerHTML = `<div class="ft-cookie">🥠</div><button class="btn primary ft-crack">Crack it open</button><div class="ft-paper" hidden></div>`; $(".ft-crack", b).addEventListener("click", () => { const c = $(".ft-cookie", b); c.classList.add("crack"); N.sound("tick"); const nums = Array.from({ length: 6 }, () => 1 + Math.floor(Math.random() * 49)).sort((x, y) => x - y); setTimeout(() => { c.classList.remove("crack"); const p = $(".ft-paper", b); p.hidden = false; p.innerHTML = `<p>“${esc(COOKIES[Math.floor(Math.random() * COOKIES.length)])}”</p><small>Lucky numbers: ${nums.join(" · ")}</small>`; }, 500); }); }
      if (tab === "luck") { b.innerHTML = `<div class="ft-coin" title="Click to flip">🪙</div><div class="ft-res">Heads or tails?</div><button class="btn primary ft-flip">Flip a coin</button><div class="ft-dice"></div><div class="ft-drow"><button class="btn" data-d="1">Roll 1 die</button><button class="btn" data-d="2">Roll 2 dice</button><button class="btn" data-d="3">Roll 3 dice</button></div>`;
        const flip = () => { const c = $(".ft-coin", b); c.classList.remove("flip"); void c.offsetWidth; c.classList.add("flip"); N.sound("tick"); setTimeout(() => { $(".ft-res", b).textContent = Math.random() < 0.5 ? "Heads! 👑" : "Tails! 🦅"; }, 800); };
        $(".ft-flip", b).addEventListener("click", flip); $(".ft-coin", b).addEventListener("click", flip);
        $$("[data-d]", b).forEach((x) => x.addEventListener("click", () => { const n = +x.dataset.d, F = "⚀⚁⚂⚃⚄⚅"; const r = Array.from({ length: n }, () => Math.floor(Math.random() * 6)); $(".ft-dice", b).innerHTML = r.map((v) => `<span>${F[v]}</span>`).join("") + `<small>Total: ${r.reduce((s, v) => s + v + 1, 0)}</small>`; N.sound("tick"); })); }
      $$("[data-tab]", w.body).forEach((x) => x.addEventListener("click", () => { tab = x.dataset.tab; draw(); }));
    }
    draw(); return w;
  } };

  /* =====================================================================
     DRAW & GUESS (pass-and-play)
     ===================================================================== */
  const WORDS = { Animals: "cat dog fish bird snake elephant giraffe lion turtle rabbit spider octopus penguin shark monkey horse cow pig frog bee butterfly owl whale crab".split(" "), Food: "pizza apple banana burger ice cream cake cookie carrot sandwich taco donut egg cheese grapes popcorn hot dog watermelon cupcake".split(" "), Things: "house car tree sun moon star rocket phone book chair umbrella clock guitar bicycle airplane boat castle robot rainbow kite ladder balloon".split(" "), Actions: "running swimming sleeping dancing jumping reading singing flying fishing skiing laughing cooking".split(" ") };
  APPS.drawguess = { name: "Draw & Guess", icon: I.drawguess, group: FUN, store: true, single: true, cat: "Fun", desc: "A drawing party game for friends: one person draws a secret word, everyone else guesses!", open() {
    const w = openWindow({ app: "drawguess", title: "Draw & Guess", icon: I.drawguess, w: 900, h: 640, minW: 600, minH: 460 });
    w.body.classList.add("dgapp");
    let teams = [{ n: "Team 1", s: 0 }, { n: "Team 2", s: 0 }], turn = 0, word = "", cat = "Animals", time = 60, state = "setup", tick = 0, color = "#111827", size = 6, used = new Set();
    function setup() {
      state = "setup"; clearInterval(tick);
      w.body.innerHTML = `<div class="dg-setup"><h2>🎨 Draw & Guess</h2><p>Get your friends together! One person draws a secret word and their team guesses out loud. No letters or numbers allowed!</p>
        <label>Team names<div class="dg-teams"><input class="txt" value="${esc(teams[0].n)}" maxlength="16"><input class="txt" value="${esc(teams[1].n)}" maxlength="16"></div></label>
        <label>Words<select class="txt dg-cat">${Object.keys(WORDS).map((k) => `<option ${k === cat ? "selected" : ""}>${k}</option>`).join("")}<option>Mixed</option></select></label>
        <label>Time to draw<select class="txt dg-time"><option value="45">45 seconds</option><option value="60" selected>60 seconds</option><option value="90">90 seconds</option></select></label>
        <button class="btn primary dg-start">Start playing</button></div>`;
      $(".dg-start", w.body).addEventListener("click", () => { const ins = $$(".dg-teams input", w.body); teams[0].n = ins[0].value || "Team 1"; teams[1].n = ins[1].value || "Team 2"; cat = $(".dg-cat", w.body).value; time = +$(".dg-time", w.body).value; ready(); });
    }
    function newWord() { const pool = cat === "Mixed" ? Object.values(WORDS).flat() : WORDS[cat]; let wd, g = 0; do { wd = pool[Math.floor(Math.random() * pool.length)]; } while (used.has(wd) && g++ < 50); used.add(wd); return wd; }
    function ready() {
      state = "ready"; word = newWord();
      w.body.innerHTML = `<div class="dg-ready"><div class="dg-score">${teams.map((t, i) => `<span class="${i === turn ? "on" : ""}">${esc(t.n)}: ${t.s}</span>`).join("")}</div><h2>${esc(teams[turn].n)}, pick your artist!</h2><p>Only the artist should look at the screen now.</p><button class="btn primary dg-show">👀 Show the secret word</button><div class="dg-word" hidden><small>Draw this:</small><b>${esc(word)}</b><button class="btn primary dg-go">I'm ready, start the timer!</button><button class="tool txt dg-skip">Give me a different word</button></div></div>`;
      $(".dg-show", w.body).addEventListener("click", (e) => { e.target.hidden = true; $(".dg-word", w.body).hidden = false; });
      $(".dg-skip", w.body).addEventListener("click", () => { word = newWord(); $(".dg-word b", w.body).textContent = word; });
      $(".dg-go", w.body).addEventListener("click", draw);
    }
    function draw() {
      state = "draw"; let left = time;
      w.body.innerHTML = `<div class="dg-top"><span class="dg-time">⏱ ${left}</span><span class="dg-who">${esc(teams[turn].n)} is guessing!</span><button class="btn primary dg-got">✅ They got it!</button><button class="btn dg-pass">⏭ Give up</button></div>
        <div class="dg-tools">${["#111827", "#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#8b5a2b", "#ffffff"].map((c) => `<button data-col="${c}" style="background:${c}" class="${c === color ? "on" : ""}"></button>`).join("")}<span class="sep"></span>${[3, 6, 12, 24].map((s) => `<button data-sz="${s}" class="dg-sz ${s === size ? "on" : ""}"><i style="width:${s}px;height:${s}px"></i></button>`).join("")}<button class="tool txt" data-col="#ffffff">🧽 Eraser</button><button class="tool txt dg-clear">🗑 Clear</button></div>
        <canvas class="dg-cv"></canvas>`;
      const cv = $(".dg-cv", w.body), g = cv.getContext("2d"); const fit = () => { const r = cv.getBoundingClientRect(); const img = cv.width ? g.getImageData(0, 0, cv.width, cv.height) : null; cv.width = r.width; cv.height = r.height; g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); if (img) g.putImageData(img, 0, 0); }; setTimeout(fit, 0);
      let last = null; cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); const r = cv.getBoundingClientRect(); last = { x: e.clientX - r.left, y: e.clientY - r.top }; g.fillStyle = color; g.beginPath(); g.arc(last.x, last.y, size / 2, 0, 7); g.fill(); });
      cv.addEventListener("pointermove", (e) => { if (!last) return; const r = cv.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top }; g.strokeStyle = color; g.lineWidth = size; g.lineCap = "round"; g.beginPath(); g.moveTo(last.x, last.y); g.lineTo(p.x, p.y); g.stroke(); last = p; });
      cv.addEventListener("pointerup", () => { last = null; });
      $(".dg-tools", w.body).addEventListener("click", (e) => { const c = e.target.closest("[data-col]"); if (c) { color = c.dataset.col; $$("[data-col]", w.body).forEach((x) => x.classList.toggle("on", x === c)); } const s = e.target.closest("[data-sz]"); if (s) { size = +s.dataset.sz; $$("[data-sz]", w.body).forEach((x) => x.classList.toggle("on", x === s)); } if (e.target.closest(".dg-clear")) { g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); } });
      $(".dg-got", w.body).addEventListener("click", () => end(true)); $(".dg-pass", w.body).addEventListener("click", () => end(false));
      clearInterval(tick); tick = setInterval(() => { if (!w.el.isConnected) return clearInterval(tick); left--; const t = $(".dg-time", w.body); if (t) { t.textContent = "⏱ " + left; t.classList.toggle("low", left <= 10); } if (left <= 10 && left > 0) N.sound("tick"); if (left <= 0) end(false); }, 1000);
    }
    function end(got) {
      clearInterval(tick); if (got) teams[turn].s++; N.sound(got ? "start" : "error");
      w.body.innerHTML = `<div class="dg-ready"><h2>${got ? "🎉 Point for " + esc(teams[turn].n) + "!" : "⏰ Time's up!"}</h2><p>The word was <b>${esc(word)}</b>.</p><div class="dg-score big">${teams.map((t) => `<span>${esc(t.n)}: ${t.s}</span>`).join("")}</div><button class="btn primary dg-next">Next turn: ${esc(teams[1 - turn].n)}</button><button class="tool txt dg-new">New game</button></div>`;
      $(".dg-next", w.body).addEventListener("click", () => { turn = 1 - turn; ready(); }); $(".dg-new", w.body).addEventListener("click", () => { teams.forEach((t) => (t.s = 0)); used.clear(); turn = 0; setup(); });
    }
    w.onClose = () => { clearInterval(tick); return true; };
    setup(); return w;
  } };

  /* =====================================================================
     SCREEN RECORDER
     ===================================================================== */
  APPS.screenrec = { name: "Screen Recorder", icon: I.screenrec, group: TOOLS, store: true, single: true, cat: "Tools", desc: "Record your screen, a window or a tab (with your voice if you like) and save it to Videos.", open() {
    const w = openWindow({ app: "screenrec", title: "Screen Recorder", icon: I.screenrec, w: 620, h: 520, minW: 420, minH: 400 });
    w.body.classList.add("srapp");
    let mr = null, stream = null, chunks = [], t0 = 0, iv = 0;
    w.body.innerHTML = `<div class="sr-prev"><video muted playsinline></video><div class="sr-msg">🎬<p>Press <b>Start recording</b>, then pick the screen, window or tab you want to record.</p></div></div>
      <div class="sr-ctrl"><label><input type="checkbox" class="sr-mic"> Record my voice too</label><span class="sr-time">0:00</span><button class="btn primary sr-go">⏺ Start recording</button></div><p class="sr-tip">Tip: recordings are saved in your <b>Videos</b> folder. Your browser will always show you what is being recorded.</p>`;
    const v = $("video", w.body), go = $(".sr-go", w.body);
    async function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return toast("Your browser can't record the screen");
      try { stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true }); } catch { return toast("Recording was cancelled"); }
      if ($(".sr-mic", w.body).checked) { try { const mic = await navigator.mediaDevices.getUserMedia({ audio: true }); mic.getAudioTracks().forEach((t) => stream.addTrack(t)); } catch { toast("Couldn't use the microphone, recording without it"); } }
      v.srcObject = stream; v.play().catch(() => {}); $(".sr-msg", w.body).hidden = true; chunks = [];
      mr = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm" });
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data); mr.onstop = finish; mr.start(1000);
      stream.getVideoTracks()[0].addEventListener("ended", () => mr && mr.state === "recording" && mr.stop());
      t0 = Date.now(); iv = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $(".sr-time", w.body).textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 500);
      go.textContent = "⏹ Stop recording"; go.classList.add("rec");
    }
    async function finish() {
      clearInterval(iv); stream && stream.getTracks().forEach((t) => t.stop()); v.srcObject = null; go.textContent = "⏺ Start recording"; go.classList.remove("rec"); mr = null;
      const blob = new Blob(chunks, { type: "video/webm" }); if (!blob.size) return; const d = new Date(); const p = await FS.unique("/Videos", `Screen recording ${d.toLocaleDateString().replace(/\//g, "-")}.webm`); await FS.write(p, blob, "video/webm");
      $(".sr-msg", w.body).hidden = false; $(".sr-msg", w.body).innerHTML = `✅<p>Saved to Videos as <b>${esc(FS.nameOf(p))}</b></p><button class="btn primary sr-open">▶ Watch it</button>`; $(".sr-open", w.body).addEventListener("click", () => N.openPath(p));
    }
    go.addEventListener("click", () => (mr ? mr.stop() : start()));
    w.onClose = () => { if (mr) mr.stop(); return true; };
    return w;
  } };

  /* =====================================================================
     QR CODE MAKER
     ===================================================================== */
  let qrLib = null; const loadQR = () => qrLib || (qrLib = new Promise((res, rej) => { if (window.qrcode) return res(window.qrcode); const s = document.createElement("script"); s.src = "/vendor/qrcode/qrcode.js"; s.onload = () => res(window.qrcode); s.onerror = rej; document.head.appendChild(s); }));
  APPS.qr = { name: "QR Code Maker", icon: I.qr, group: TOOLS, store: true, single: true, cat: "Tools", desc: "Turn links, messages and Wi-Fi details into QR codes you can scan with a phone.", open() {
    const w = openWindow({ app: "qr", title: "QR Code Maker", icon: I.qr, w: 720, h: 520, minW: 520, minH: 420 });
    w.body.classList.add("qrapp");
    let kind = "link";
    w.body.innerHTML = `<div class="qr-side"><div class="qr-tabs">${[["link", "🔗 Link"], ["text", "💬 Text"], ["wifi", "📶 Wi-Fi"], ["contact", "👤 Contact"]].map(([k, n]) => `<button data-k="${k}" class="${k === kind ? "on" : ""}">${n}</button>`).join("")}</div><div class="qr-form"></div>
      <label>Color <input type="color" class="qr-fg" value="#111827"></label><label>Background <input type="color" class="qr-bg" value="#ffffff"></label></div>
      <div class="qr-out"><canvas class="qr-cv" width="300" height="300"></canvas><div class="qr-msg"></div><button class="btn primary qr-save">💾 Save to Pictures</button></div>`;
    const cv = $(".qr-cv", w.body), g = cv.getContext("2d");
    function form() { const f = $(".qr-form", w.body); f.innerHTML = kind === "link" ? `<input class="txt" data-f="url" placeholder="https://example.com" value="https://">` : kind === "text" ? `<textarea class="txt" data-f="text" rows="4" placeholder="Type a message"></textarea>` : kind === "wifi" ? `<input class="txt" data-f="ssid" placeholder="Network name"><input class="txt" data-f="pass" placeholder="Password"><select class="txt" data-f="sec"><option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">No password</option></select>` : `<input class="txt" data-f="name" placeholder="Name"><input class="txt" data-f="phone" placeholder="Phone"><input class="txt" data-f="email" placeholder="Email">`; make(); }
    const val = (k) => ($(`[data-f="${k}"]`, w.body) || {}).value || "";
    const escW = (s) => s.replace(/([\\;,":])/g, "\\$1");
    async function make() {
      const q = await loadQR().catch(() => null); if (!q) { $(".qr-msg", w.body).textContent = "Couldn't load the QR maker."; return; }
      const text = kind === "link" ? val("url") : kind === "text" ? val("text") : kind === "wifi" ? `WIFI:T:${val("sec")};S:${escW(val("ssid"))};${val("sec") === "nopass" ? "" : "P:" + escW(val("pass")) + ";"};` : `BEGIN:VCARD\nVERSION:3.0\nFN:${val("name")}\nTEL:${val("phone")}\nEMAIL:${val("email")}\nEND:VCARD`;
      g.fillStyle = $(".qr-bg", w.body).value; g.fillRect(0, 0, 300, 300);
      if (!text.trim() || text === "https://") { $(".qr-msg", w.body).textContent = "Type something to make a QR code"; return; }
      try { q.stringToBytes = q.stringToBytesFuncs["UTF-8"]; const qr = q(0, "M"); qr.addData(text, "Byte"); qr.make(); const n = qr.getModuleCount(), cs = Math.floor(276 / n), off = Math.floor((300 - cs * n) / 2); g.fillStyle = $(".qr-fg", w.body).value; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(off + c * cs, off + r * cs, cs, cs); $(".qr-msg", w.body).textContent = "Point a phone camera at it to scan ✨"; }
      catch { $(".qr-msg", w.body).textContent = "That's too much text for one QR code"; }
    }
    w.body.addEventListener("input", (e) => { if (e.target.closest(".qr-side")) make(); });
    w.body.addEventListener("click", async (e) => { const t = e.target.closest("[data-k]"); if (t) { kind = t.dataset.k; $$("[data-k]", w.body).forEach((b) => b.classList.toggle("on", b === t)); form(); } if (e.target.closest(".qr-save")) { const blob = await new Promise((r) => cv.toBlob(r, "image/png")); const p = await FS.unique("/Pictures", "QR code.png"); await FS.write(p, blob, "image/png"); toast("Saved to Pictures as " + FS.nameOf(p), "QR Code Maker"); } });
    form(); return w;
  } };

  /* =====================================================================
     DICTIONARY
     ===================================================================== */
  const WOTD = ["serendipity", "curious", "gigantic", "whimsical", "luminous", "brave", "nimble", "galaxy", "kindness", "puzzle", "voyage", "harmony", "radiant", "cozy", "thunder", "invent", "ponder", "zephyr", "jubilant", "marvel"];
  APPS.dictionary = { name: "Dictionary", icon: I.dictionary, group: TOOLS, store: true, single: true, cat: "Tools", desc: "Look up what words mean, how to say them, examples and words that mean the same.", open(word) {
    const w = openWindow({ app: "dictionary", title: "Dictionary", icon: I.dictionary, w: 680, h: 600, minW: 440, minH: 400 });
    w.body.classList.add("dcapp");
    const hist = store.get("dict:hist", []);
    w.body.innerHTML = `<form class="dc-top"><input class="txt dc-q" placeholder="Type a word…" spellcheck="true" autocomplete="off"><button class="btn primary">Look up</button></form><div class="dc-body"></div>`;
    const body = $(".dc-body", w.body);
    function home() { const wd = WOTD[Math.floor(Date.now() / 864e5) % WOTD.length]; body.innerHTML = `<div class="dc-home"><small>Word of the day</small><button class="dc-wotd" data-w="${wd}">${wd}</button>${hist.length ? `<small>Recent</small><div class="dc-hist">${hist.map((h) => `<button data-w="${esc(h)}">${esc(h)}</button>`).join("")}</div>` : ""}</div>`; }
    async function look(q) {
      q = String(q || "").trim().toLowerCase(); if (!q) return home(); $(".dc-q", w.body).value = q; body.innerHTML = `<p class="dc-wait">Looking up “${esc(q)}”…</p>`;
      try {
        const r = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(q)); if (r.status === 404) { body.innerHTML = `<p class="dc-wait">Hmm, “${esc(q)}” isn't in the dictionary. Check the spelling?</p>`; return; } if (!r.ok) throw new Error();
        const data = await r.json(), e0 = data[0], audio = data.flatMap((d) => d.phonetics || []).find((p) => p.audio), phon = (data.flatMap((d) => d.phonetics || []).find((p) => p.text) || {}).text || e0.phonetic || "";
        const i2 = hist.indexOf(q); if (i2 >= 0) hist.splice(i2, 1); hist.unshift(q); hist.length = Math.min(hist.length, 12); store.set("dict:hist", hist);
        body.innerHTML = `<div class="dc-word"><h1>${esc(e0.word)}</h1><span>${esc(phon)}</span>${audio ? `<button class="tool dc-say" title="Hear it">🔊</button>` : `<button class="tool dc-tts" title="Hear it">🔊</button>`}</div>` + data.flatMap((d) => d.meanings).slice(0, 6).map((m) => `<div class="dc-mean"><h3>${esc(m.partOfSpeech)}</h3><ol>${m.definitions.slice(0, 4).map((d) => `<li>${esc(d.definition)}${d.example ? `<em>“${esc(d.example)}”</em>` : ""}</li>`).join("")}</ol>${m.synonyms && m.synonyms.length ? `<div class="dc-syn">Similar: ${m.synonyms.slice(0, 8).map((s) => `<button data-w="${esc(s)}">${esc(s)}</button>`).join("")}</div>` : ""}</div>`).join("") + `<p class="dc-src">Definitions from the Free Dictionary API (Wiktionary).</p>`;
        $(".dc-say", body)?.addEventListener("click", () => { const a = new Audio(audio.audio); a.volume = vol(); a.play(); });
        $(".dc-tts", body)?.addEventListener("click", () => { if (window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(e0.word)); });
      } catch { body.innerHTML = `<p class="dc-wait">Couldn't reach the dictionary. Check your internet connection and try again.</p>`; }
    }
    $(".dc-top", w.body).addEventListener("submit", (e) => { e.preventDefault(); look($(".dc-q", w.body).value); });
    body.addEventListener("click", (e) => { const b = e.target.closest("[data-w]"); if (b) look(b.dataset.w); });
    APPS.dictionary.reuse = (win, wd) => wd && look(wd);
    if (word) look(word); else home(); setTimeout(() => $(".dc-q", w.body).focus(), 60); return w;
  } };

  /* =====================================================================
     WORLD CLOCK
     ===================================================================== */
  const ZONES = [["New York", "America/New_York"], ["Chicago", "America/Chicago"], ["Denver", "America/Denver"], ["Los Angeles", "America/Los_Angeles"], ["Anchorage", "America/Anchorage"], ["Honolulu", "Pacific/Honolulu"], ["Toronto", "America/Toronto"], ["Mexico City", "America/Mexico_City"], ["São Paulo", "America/Sao_Paulo"], ["Buenos Aires", "America/Argentina/Buenos_Aires"], ["London", "Europe/London"], ["Paris", "Europe/Paris"], ["Berlin", "Europe/Berlin"], ["Madrid", "Europe/Madrid"], ["Rome", "Europe/Rome"], ["Athens", "Europe/Athens"], ["Moscow", "Europe/Moscow"], ["Istanbul", "Europe/Istanbul"], ["Cairo", "Africa/Cairo"], ["Lagos", "Africa/Lagos"], ["Nairobi", "Africa/Nairobi"], ["Johannesburg", "Africa/Johannesburg"], ["Dubai", "Asia/Dubai"], ["Mumbai", "Asia/Kolkata"], ["Bangkok", "Asia/Bangkok"], ["Singapore", "Asia/Singapore"], ["Hong Kong", "Asia/Hong_Kong"], ["Beijing", "Asia/Shanghai"], ["Seoul", "Asia/Seoul"], ["Tokyo", "Asia/Tokyo"], ["Manila", "Asia/Manila"], ["Jakarta", "Asia/Jakarta"], ["Sydney", "Australia/Sydney"], ["Perth", "Australia/Perth"], ["Auckland", "Pacific/Auckland"], ["Reykjavík", "Atlantic/Reykjavik"]];
  APPS.worldclock = { name: "World Clock", icon: I.worldclock, group: TOOLS, store: true, single: true, cat: "Tools", desc: "See what time it is in cities around the world, and plan calls across time zones.", open() {
    const w = openWindow({ app: "worldclock", title: "World Clock", icon: I.worldclock, w: 760, h: 560, minW: 460, minH: 400 });
    w.body.classList.add("wcapp");
    let mine = store.get("wc:cities", ["London", "Tokyo", "Sydney", "New York"]), shift = 0;
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const parts = (tz, d) => { const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: !S.use24, weekday: "short" }).formatToParts(d); const h24 = +new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hour12: false }).format(d) % 24; return { time: f.filter((p) => ["hour", "minute", "literal", "dayPeriod"].includes(p.type)).map((p) => p.value).join("").replace(/^\s+|,/g, "").trim(), day: (f.find((p) => p.type === "weekday") || {}).value, h: h24 }; };
    const offset = (tz) => { const d = new Date(), a = new Date(d.toLocaleString("en-US", { timeZone: tz })), b = new Date(d.toLocaleString("en-US", { timeZone: local })); return Math.round((a - b) / 36e5 * 2) / 2; };
    function draw() {
      const d = new Date(Date.now() + shift * 36e5), me = parts(local, d);
      w.body.innerHTML = `<div class="wc-here"><small>Your time (${esc(local.split("/").pop().replace(/_/g, " "))})</small><b>${esc(me.time)}</b><span>${esc(d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }))}</span></div>
        <div class="wc-shift"><span>Plan ahead:</span><input type="range" min="-12" max="12" step="0.5" value="${shift}" class="wc-sl"><b>${shift === 0 ? "Now" : (shift > 0 ? "+" : "") + shift + " h"}</b>${shift ? '<button class="tool txt wc-now">Back to now</button>' : ""}</div>
        <div class="wc-list">${mine.map((c) => { const z = ZONES.find((x) => x[0] === c); if (!z) return ""; const p = parts(z[1], d), off = offset(z[1]), night = p.h < 6 || p.h >= 20; return `<div class="wc-card ${night ? "night" : ""}"><span class="wc-ico">${night ? "🌙" : p.h < 9 ? "🌅" : p.h >= 17 ? "🌇" : "☀️"}</span><div><b>${esc(c)}</b><small>${off === 0 ? "Same time as you" : (off > 0 ? off + " h ahead" : -off + " h behind")}${p.day !== me.day ? " · " + esc(p.day) : ""}</small></div><span class="wc-t">${esc(p.time)}</span><button class="tool wc-rm" data-rm="${esc(c)}" title="Remove">✕</button></div>`; }).join("")}</div>
        <div class="wc-add"><select class="txt wc-sel"><option value="">➕ Add a city…</option>${ZONES.filter((z) => !mine.includes(z[0])).map((z) => `<option>${esc(z[0])}</option>`).join("")}</select></div>`;
      $(".wc-sl", w.body).addEventListener("input", (e) => { shift = +e.target.value; draw(); });
      $(".wc-now", w.body)?.addEventListener("click", () => { shift = 0; draw(); });
      $(".wc-sel", w.body).addEventListener("change", (e) => { if (e.target.value) { mine.push(e.target.value); store.set("wc:cities", mine); draw(); } });
      $$("[data-rm]", w.body).forEach((b) => b.addEventListener("click", () => { mine = mine.filter((x) => x !== b.dataset.rm); store.set("wc:cities", mine); draw(); }));
    }
    const iv = setInterval(() => { if (!w.el.isConnected) return clearInterval(iv); if (!w.body.contains(document.activeElement) || document.activeElement.tagName !== "SELECT") draw(); }, 15000);
    draw(); return w;
  } };

  /* =====================================================================
     PDF VIEWER
     ===================================================================== */
  APPS.pdf = { name: "PDF Viewer", icon: I.pdf, group: TOOLS, store: true, cat: "Tools", desc: "Open and read PDF files from your computer or your Nova files.", open(path) {
    const w = openWindow({ app: "pdf", title: "PDF Viewer", icon: I.pdf, w: 900, h: 680, minW: 420, minH: 360 });
    w.body.classList.add("pdfapp");
    w.body.innerHTML = `<div class="pd-bar"><button class="tool txt" data-a="open">📂 Open from Files</button><button class="tool txt" data-a="up">⬆️ Open from my computer</button><span class="pd-name"></span></div><div class="pd-view"><div class="pd-empty">📄<p>Open a PDF to read it here.</p></div></div><input type="file" accept="application/pdf,.pdf" hidden>`;
    let url = null;
    const show = (blob, name) => { if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" })); $(".pd-view", w.body).innerHTML = `<iframe src="${url}" title="${esc(name)}"></iframe>`; $(".pd-name", w.body).textContent = name; w.setTitle(name + " – PDF Viewer"); };
    async function load(p) { const n = await FS.read(p); if (!n) return; show(n.data, n.name); N.addRecent(p); }
    const fi = $("input[type=file]", w.body);
    fi.addEventListener("change", async () => { const f = fi.files[0]; if (!f) return; await N.uploadFiles([f], "/Documents"); show(f, f.name); toast("Also saved a copy in Documents"); fi.value = ""; });
    w.body.addEventListener("click", async (e) => { const a = e.target.closest("[data-a]"); if (!a) return; if (a.dataset.a === "up") fi.click(); if (a.dataset.a === "open") { const p = await fileDialog({ mode: "open", dir: "/Documents", kinds: ["any"] }); if (p) { if (!/\.pdf$/i.test(p)) return toast("That isn't a PDF file"); load(p); } } });
    w.onClose = () => { if (url) URL.revokeObjectURL(url); return true; };
    if (path) load(path); return w;
  } };
})();
