// Neon Battlegrounds — game loop, renderer + graphics modes, camera, input and match flow.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { GRAPHICS, STYLES, STYLE_IDS, DEFAULT_AVATAR, randomAvatar, BOT_NAMES, DIFFICULTY, ASCENSIONS, ASCENSIONS2, ASCENSIONS3, ASTRAL_REQ, styleDef } from "./config.js";
import "./ascend.js"; // registers the ascended movesets
import "./astral.js"; // registers the Astral style
import "./newstyles.js"; // registers Tectonic, Frostbite and Deadeye
import "./styles2.js"; // registers Ordinary and Weaver
import { Extras } from "./extras.js";
import "./asc3.js"; // Ascension III: Liberty, Tachyon, Undisputed, Void Emperor
import "./revolver.js"; // Liberty's revolver (press E)
import "./void-army.js"; // E abilities: Void Claim (army), Rewind, Between Rounds
import "./stormfire.js"; // Stormfire: secret fire + lightning style
import "./umbra.js"; // Umbra: secret dark-energy style
import "./styles-a.js"; // Gravity Warden, Tidecaller, Blade Dancer, Mech Pilot
import "./styles-b.js"; // Verdant, Chronomancer, Magma Golem, Prism
import "./styles-c.js"; // Phantom Thief, Beastmaster, Soundwave, Glacier Knight
import "./styles-d.js"; // Inkblade, Comet Knight, Sandstorm, Plasma Ninja
import { Fun, SKIN_IDS, TITLE_IDS } from "./fun.js";
import { Music } from "./music.js"; // your own battle songs
import { Levels } from "./levels.js"; // XP + level rewards
import { koFx, applyGunSkin, AURAS, PETS, KOFX, BANNERS, GUNSKINS, cosById } from "./cosmetics.js"; // auras, pets, KO effects, banners, revolver skins
import { Online, RANKS } from "./online.js"; // ranked, quick chat, room settings, rounds, spectators
import { Pad, applyColourblind } from "./polish.js"; // controller + colourblind mode
import { PERS } from "./ai.js";
import { Feel } from "./feel.js"; // parry, wall-run, hazards, throwable props, combo trials, move customizer
import { Progress } from "./progress.js"; // coins, challenges, mastery, shop, achievements, reward track, prestige
import { MusicUI } from "./songmaker.js"; // My Songs, Song Maker, Workshop
import { KillCam } from "./killcam.js"; // weather + day/night, ult skins, combo counter + finishers, Tournament
import { Modes, TEAM_NAME } from "./modes.js"; // Team Battles, Survival, victory poses, Photo mode
import { Story } from "./story.js"; // Story Mode: The Blackout
import { Weather } from "./weather.js"; // weather events in matches vs bots
import { Modes2 } from "./modes2.js"; // King of the Hill, Capture the Flag, Last Fighter Standing, Boss Rush, Gauntlet, Mirror Match, Chaos
import { STYLE_HOOKS, A3 } from "./combat.js";
A3.gunSkin = (f, rv) => applyGunSkin(f, rv);
import { T } from "./tiers.js";
import "./tiers.js"; // awakened move sets + Ascension II
import { World, ARENA, GROUND } from "./world.js";
import { FX } from "./fx.js";
import { Sfx } from "./audio.js";
import { Fighter, emptyInput } from "./combat.js";
import { Brain } from "./ai.js";
import { UI } from "./ui.js";
import { Destruct } from "./destruct.js";
import { Net } from "./net.js";
import { Space, SPACE_Y, EARTH, MOON, BH, EARTH_C } from "./space.js";
const PRACTICE_OK = ["space", "moon", "bh"]; // ascension tasks that also count in Training / Free Roam
import { AV } from "./config.js";
import { Avatar, POSE, EMOTES } from "./avatar.js";

const $ = (s) => document.querySelector(s);
const SKEY = "neonBG_v1";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const params = new URLSearchParams(location.search);

const DistortShader = {
  uniforms: { tDiffuse: { value: null }, uAmt: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.5) }, uTime: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt, uTime; uniform vec2 uCenter; varying vec2 vUv;
    void main(){ vec2 d = vUv - uCenter; float r = length(d); float wave = sin(r*40. - uTime*30.) * exp(-r*3.) * 0.012 * uAmt;
      vec2 uv = vUv + normalize(d + 1e-5) * wave; float ca = 0.004 * uAmt;
      gl_FragColor = vec4(texture2D(tDiffuse, uv + d*ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d*ca).b, 1.); }`,
};

class Game {
  constructor() {
    this.canvas = $("#c");
    this.save = this.load(); this.fp = !!this.save.fp; // first person
    this.sfx = new Sfx(); this.sfx.setVolume(this.save.vol);
    this.state = "loading"; this.time = 0; this.fighters = []; this.projectiles = []; this.mood = 0; this.moodV = 0; this.timeStop = 0;
    this.player = null; this.mode = { name: "", respawn: true }; this.lockTarget = null;
    this.touch = matchMedia("(pointer: coarse)").matches || params.has("touch");
    document.body.classList.toggle("touch", this.touch); // phone/tablet layout tweaks
    this.ctl = { yaw: Math.PI / 2, pitch: 0.28, dist: 16, locked: false, rmb: false, keys: new Set(), m1Held: false, pressed: new Set() };
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.4, 11000);
    this.camera.position.set(ARENA.x - 30, 10, ARENA.z);
    this.camera.layers.enable(1); // layer 1 = effects (kept out of ambient occlusion)
    this.aoCam = new THREE.PerspectiveCamera();
    this.world = new World(this.scene);
    this.gfxKey = this.pickGfx();
    this.gfx = GRAPHICS[this.gfxKey];
    this.fx = new FX(this.scene, this.camera, this.world, this.gfx);
    this.music = new Music(this); // before the UI, which lists your songs in Settings
    this.levels = new Levels(this); this.progress = new Progress(this); this.feel = new Feel(this); this.online = new Online(this); this.pad = new Pad(this); applyColourblind(this.save.cb || "off"); if (this.save.avatar) this.save.avatar.lv = this.levels.lv;
    this.ui = new UI(this);
    this.musicUI = new MusicUI(this);
    this.destruct = new Destruct(this);
    this.space = new Space(this);
    this.extras = new Extras(this); // cutscenes, beam clashes, trails, Free Roam cars + guns
    this.fun = new Fun(this);
    this.modes = new Modes(this); this.modes2 = new Modes2(this); this.weather = new Weather(this); this.story = new Story(this);
    this.killcam = new KillCam(this); // after the ult-skin wrappers, so replays keep their colours
    this.net = null; this.netApplying = false; this.simRemote = false;
    this.fx.skipCrater = () => this.simRemote;
    this.world.onEdit = (op) => { if (this.net && this.mode.online && !this.netApplying && !this._inBlast && !this.simRemote) this.net.queue(op.map((v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v))); };
    this.fx.onBlast = (p, size, color) => {
      if (this.net && this.mode.online && !this.netApplying) this.net.queue(["c", Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100, Math.round(p.z * 100) / 100, Math.round(size * 100) / 100, color ?? 0xffffff]);
      this._inBlast = true;
      const carved = this.world.deform(p.x, p.z, size * 0.95, size * 0.5);
      this._inBlast = false;
      this.destruct.blast(p, size * 1.3, 25 + size * 2.5);
      if (size >= 7) this.destruct.rupture(p, size);
      if (carved > 0) this.destruct.chunks(p, Math.min(16, 2 + size * 0.6), 10 + size * 1.4);
      return carved > 0;
    };
    this.speedCv = $("#speed"); this.speedCtx = this.speedCv.getContext("2d"); this.speedK = 0;
    this.fpsAcc = 0; this.fpsN = 0; this.fps = 60; this.autoT = 0; this.autoSteps = 0;
    // avatar preview scene
    this.avScene = new THREE.Scene();
    this.avScene.background = new THREE.Color(0x0e0b26);
    this.avScene.add(new THREE.HemisphereLight(0xb0a8ff, 0x302040, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 10); this.avScene.add(key);
    const rim = new THREE.DirectionalLight(0xff5ab8, 1.6); rim.position.set(-6, 4, -8); this.avScene.add(rim);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.2, 48), new THREE.MeshStandardMaterial({ color: 0x1a1640, roughness: 0.6 }));
    disc.position.y = -0.1; this.avScene.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.06, 6, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2fd8ff).multiplyScalar(2) }));
    ring.rotation.x = Math.PI / 2; this.avScene.add(ring);
    this.avCam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    this.avYaw = 0.5;
    this.bindInput();
    addEventListener("resize", () => this.resize());
  }

  // ---------------- save ----------------
  load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(SKEY) || "{}"); } catch (e) { s = {}; }
    return Object.assign({ avatar: Object.assign({}, DEFAULT_AVATAR), style: "powerhouse", bots: 3, diff: "normal", goal: 10, gfx: "auto", autoPick: null, rscale: 1, sens: 0.0022, vol: 0.7, shake: true, invY: false, fps: false, flash: true, earth: "auto", cutscenes: true, killcam: true, ragdoll: true, spectate: true, music: true, musicVol: 0.6, musicLoop: false, musicShuffle: false }, s, { avatar: this.fixAvatar(Object.assign({}, DEFAULT_AVATAR, s.avatar || {})) });
  }
  persist() { try { localStorage.setItem(SKEY, JSON.stringify(this.save)); } catch (e) { /* ignore */ } }

  // ---------------- ascensions ----------------
  ascState(style) {
    const A = this.save.asc || (this.save.asc = {});
    const st = A[style] || (A[style] = { p: {}, done: false, on: false });
    if (!st.p || typeof st.p !== "object") st.p = {};
    if (!st.p2 || typeof st.p2 !== "object") st.p2 = {};
    return st;
  }
  // which form a style is played in: 0 base, 1 Ascension I, 2 Ascension II
  ascOn(style) {
    if (!ASCENSIONS[style]) { const st = ASCENSIONS3[style] && this.ascState(style); return st && st.done3 && (st.sel ?? 3) === 3 ? 3 : 0; } // Umbra: base or its code-only form
    const st = this.ascState(style); let sel = st.sel ?? (st.on ? 1 : 0);
    if (sel === 3) return st.done3 && ASCENSIONS3[style] ? 3 : (st.done2 ? 2 : st.done ? 1 : 0); // Ascension III comes from a code only
    if (sel >= 2 && !st.done2) sel = 1;
    if (sel >= 1 && !st.done) sel = 0;
    return sel;
  }
  setForm(style, lvl) { const st = this.ascState(style); st.sel = lvl; st.on = lvl > 0; this.persist(); }
  // the secret style unlocks once every style has its first Ascension
  styleUnlocked(id) { if (STYLES[id] && STYLES[id].secret) return (this.save.secrets || []).includes(id); return id !== "astral" || ASTRAL_REQ.every((k) => this.ascState(k).done); }
  pickStyles(forPlayer) { return STYLE_IDS.filter((id) => this.styleUnlocked(id) && (forPlayer || !STYLES[id].secret)); } // bots never get secret styles
  // count progress toward the player's current style's ascension task
  ascProgress(k, n, onlyStyle) {
    const P = this.player; if (!P || this.state !== "play" || P.asc >= 2) return;
    const style = P.style; if (onlyStyle && style !== onlyStyle) return;
    const tier = P.asc ? 2 : 1, A = (tier === 1 ? ASCENSIONS : ASCENSIONS2)[style]; if (!A) return; // base form works on Ascension I, Ascension I works on II
    const st = this.ascState(style), prog = tier === 1 ? st.p : st.p2;
    if (tier === 1 ? st.done : st.done2) return;
    const goal = A.task.find((t) => t.k === k); if (!goal) return;
    if (!PRACTICE_OK.includes(k) && (this.mode.training || this.mode.attract)) return; // practice modes don't count (except reaching places)
    const before = prog[k] || 0; if (before >= goal.n) return;
    prog[k] = Math.min(goal.n, before + n);
    if (prog[k] >= goal.n) {
      this.ui.toast("Task done: " + goal.l, A.color, 2.2);
      if (A.task.every((t) => (prog[t.k] || 0) >= t.n)) {
        const secretBefore = this.styleUnlocked("astral");
        if (tier === 1) st.done = true; else st.done2 = true;
        st.sel = tier; st.on = true;
        setTimeout(() => { this.ui.toast((tier === 2 ? "ASCENSION II UNLOCKED: " : "ASCENSION UNLOCKED: ") + A.name.toUpperCase(), A.color, 3.5); this.fx.flash = 0.6; this.fx.flashColor = A.color; this.sfx.play("awaken"); }, 2300);
        setTimeout(() => this.state === "play" && this.ui.toast("It's on for your next match (change it in Styles)", "#9fd8ff", 3), 6000);
        if (!secretBefore && this.styleUnlocked("astral")) setTimeout(() => { this.ui.toast("SECRET STYLE UNLOCKED: ASTRAL", "#8f9bff", 4); this.sfx.play("awaken"); }, 9500);
      }
    }
    if (k === "run" || k === "back") { this._ascSave = (this._ascSave || 0) + 1; if (this._ascSave % 40 && st.p[k] < goal.n) return; }
    this.persist();
  }
  ascTick(dt) {
    const P = this.player; if (!P || P.asc || this.state !== "play") return;
    if (P.style === "powerhouse" && P.pos.y > SPACE_Y) this.ascProgress("space", 1);
    if (P.style === "brawler" && P.combo >= 20) this.ascProgress("combo", 1);
    if (P.style === "brawler" && P.combo >= 40) this.ascProgress("combo40", 1);
    if (P.style === "powerhouse" && P.grounded && this.space.nearMoon(P.pos)) this.ascProgress("moon", 1);
    if (P.style === "speedster" && P.pos.distanceTo(BH.c) < 30000) this.ascProgress("bh", 1);
    if (P.style === "speedster" && P.momentum > 0.95 && P.grounded) { this._runAcc = (this._runAcc || 0) + Math.hypot(P.vel.x, P.vel.z) * dt; if (this._runAcc >= 10) { this.ascProgress("run", Math.floor(this._runAcc)); this._runAcc %= 1; } }
  }
  // secret codes typed on the Styles page
  redeemCode(raw) {
    const c = String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c === "ASCENDALL") {
      for (const id of Object.keys(ASCENSIONS)) { const st = this.ascState(id); st.done = true; st.done2 = true; st.sel = 2; st.on = true; for (const t of ASCENSIONS[id].task) st.p[t.k] = t.n; for (const t of ASCENSIONS2[id].task) st.p2[t.k] = t.n; }
      this.persist();
      return { ok: true, msg: "Every Ascension (I and II) unlocked, plus the secret style! Pick a form on each card." };
    }
    if (c === "BEATDROP") { const had = (this.save.secrets || []).includes("music"); this.save.secrets = [...new Set([...(this.save.secrets || []), "music"])]; this.persist(); this.ui.musicLock(); return { ok: true, msg: had ? "The Song Maker is already unlocked. Find it in 🎵 Music on the menu." : "SECRET UNLOCKED: 🎵 Music & Song Maker! It's on the main menu and the pause menu." }; }
    if (c === "DARKENERGY") { const had = (this.save.secrets || []).includes("umbra"); this.save.secrets = [...new Set([...(this.save.secrets || []), "umbra"])]; this.save.style = "umbra"; this.persist(); return { ok: true, msg: had ? "Umbra is already yours. Switched you to it." : "SECRET STYLE UNLOCKED: Umbra!" }; }
    if (c === "STORMFIRE") { const had = (this.save.secrets || []).includes("stormfire"); this.save.secrets = [...new Set([...(this.save.secrets || []), "stormfire"])]; this.save.style = "stormfire"; this.persist(); return { ok: true, msg: had ? "Stormfire is already yours. Switched you to it." : "SECRET STYLE UNLOCKED: Stormfire!" }; }
    for (const id of Object.keys(ASCENSIONS3)) if (c === ASCENSIONS3[id].code) { // each secret form has its own code
      const st = this.ascState(id), A = ASCENSIONS3[id]; const had = st.done3;
      st.done3 = true; st.sel = 3; st.on = true; this.save.style = id;
      if (STYLES[id].secret) this.save.secrets = [...new Set([...(this.save.secrets || []), id])]; // the code unlocks the secret style too
      this.persist();
      return { ok: true, msg: had ? `${A.name} is already yours. Switched you to it.` : `${ASCENSIONS[id] ? "ASCENSION III" : "ASCENSION"} UNLOCKED: ${A.name}! It's now your ${STYLES[id].name} form.` };
    }
    if (c === "RELOCK") {
      this.save.asc = {}; this.persist();
      return { ok: true, msg: "Ascensions locked again. Progress reset." };
    }
    return { ok: false, msg: c ? "That code doesn't work." : "Type a code first." };
  }
  botAsc(diff) { const r = Math.random(); return diff === "hard" ? (r < 0.15 ? 2 : r < 0.45 ? 1 : 0) : diff === "normal" ? (r < 0.12 ? 1 : 0) : 0; }
  playerName() {
    if (this.save.avatar.name) return this.save.avatar.name;
    try { const n = localStorage.getItem("neonDashAcct_v1"); if (n && /^[A-Za-z0-9_]{3,16}$/.test(n)) return n; } catch (e) { /* ignore */ }
    return "You";
  }

  // ---------------- graphics ----------------
  pickGfx() {
    const q = params.get("gfx");
    if (q && GRAPHICS[q]) return q;
    if (this.save.gfx !== "auto") return this.save.gfx;
    if (this.save.autoPick && GRAPHICS[this.save.autoPick]) return this.save.autoPick;
    const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    if (this.touch || cores <= 4 || mem <= 4 || /CrOS/.test(navigator.userAgent)) return "low";
    if (cores <= 8) return "medium";
    return "high";
  }

  setupPipeline() {
    const g = this.gfx, r = this.renderer;
    r.shadowMap.enabled = g.shadows > 0;
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    this.aoPass = null;
    if (g.bloom) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: g.msaa || 0 });
      const c = new EffectComposer(r, rt);
      c.addPass(new RenderPass(this.scene, this.camera));
      if (g.ao) {
        this.aoPass = new GTAOPass(this.scene, this.aoCam, 256, 256);
        this.aoPass.updateGtaoMaterial({ radius: 3.5, distanceExponent: 2, thickness: 3, distanceFallOff: 1, scale: 1.2, samples: 16 });
        this.aoPass.blendIntensity = 0.9;
        c.addPass(this.aoPass);
      }
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), this.gfxKey === "ultra" ? 0.7 : 0.55, 0.4, 0.88);
      c.addPass(this.bloom);
      if (g.distort) { this.distortPass = new ShaderPass(DistortShader); c.addPass(this.distortPass); } else this.distortPass = null;
      c.addPass(new OutputPass());
      if (g.smaa) c.addPass(new SMAAPass(256, 256));
      this.composer = c;
    }
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    const pr = Math.min(devicePixelRatio || 1, this.gfx.scale) * (this.save.rscale || 1) * (this.gfx.ss || 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.setPixelRatio(pr); this.composer.setSize(w, h);
      if (this.bloom) { const k = this.gfxKey === "medium" ? 0.5 : 1; this.bloom.resolution.set(w * pr * k, h * pr * k); }
    }
    this.fx.setPixelScale(h * pr);
    this.avCam.aspect = w / h; this.avCam.updateProjectionMatrix();
  }

  async applyGraphics() {
    const key = this.pickGfx();
    if (key === this.gfxKey && this.world.map) return;
    this.gfxKey = key; this.gfx = GRAPHICS[key];
    this.fx.setQuality(this.gfx);
    this.world.buildLights(this.gfx); this.world.buildSky(this.gfx);
    if (this.state === "play") this.ui.toast("Building " + this.gfx.label + " graphics…", "#9fd8ff", 1);
    await new Promise((r) => setTimeout(r, 30));
    await this.world.loadMap(this.gfx.map, this.gfx);
    this.destruct.bindBars();
    this.setupPipeline();
    this.space.build(this.gfx); this.space.captureMap(this.renderer, this.world);
    this.applyEarth();
    for (const f of this.fighters) f.av.root.traverse((o) => { if (o.isMesh) o.castShadow = this.gfx.shadows > 0; });
    this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
  }

  // which Earth texture set to use in space
  earthKey() {
    let k = this.save.earth && EARTH[this.save.earth] ? this.save.earth : { low: "1k", medium: "1k", high: "4k", ultra: "8k", insane: "8k" }[this.gfxKey] || "4k";
    if (k === "8k" && this.renderer.capabilities.maxTextureSize < 8192) k = "4k"; // older graphics chips can't hold 8K textures
    return k;
  }
  applyEarth() { const k = this.earthKey(); this.space.loadEarth(k, this.renderer); this.space.loadMoon(k === "1k" ? "1k" : "2k"); }

  applySettings() {
    this.sfx.setVolume(this.save.vol);
    $("#hud .fps").hidden = !this.save.fps; const fpb = document.querySelector('#touch [data-t="fp"]'); if (fpb) fpb.textContent = this.fp ? "3rd" : "1st";
    this.resize();
  }

  // auto mode: step down if this computer can't keep up
  autoTune(dt) {
    if (this.save.gfx !== "auto" || this.state !== "play" || params.get("gfx")) return;
    this.autoT += dt;
    if (this.autoT < 5) return;
    this.autoT = 0;
    const order = ["low", "medium", "high", "ultra"], i = order.indexOf(this.gfxKey);
    if (this.fps < 38 && i > 0 && this.autoSteps < 3) { this.save.autoPick = order[i - 1]; this.autoSteps++; this.persist(); this.applyGraphics(); this.ui.toast("Graphics: " + GRAPHICS[order[i - 1]].label + " (auto)", "#9fd8ff", 1.6); }
    else if (this.fps > 58 && i < 2 && this.autoSteps === 0 && this.fpsStable > 3) { this.save.autoPick = order[i + 1]; this.autoSteps++; this.persist(); this.applyGraphics(); }
    this.fpsStable = (this.fpsStable || 0) + 1;
  }

  // ---------------- boot ----------------
  async boot() {
    const bar = $("#loading .bar i"), msg = $("#loading .msg");
    const step = (p, m) => { bar.style.width = p + "%"; if (m) msg.textContent = m; };
    try {
      step(5, "Reading the mountains…");
      await this.world.loadHeight();
      step(15, "Loading effects…");
      await Promise.all([this.fx.load(), this.space.load()]);
      step(30, "Building the mountains (" + this.gfx.label + " graphics)…");
      await new Promise((r) => setTimeout(r, 30));
      this.world.buildLights(this.gfx); this.world.buildSky(this.gfx);
      await this.world.loadMap(this.gfx.map, this.gfx, (p) => step(30 + p * 60));
      step(95, "Warming up…");
      this.setupPipeline();
      this.space.build(this.gfx); this.space.captureMap(this.renderer, this.world);
      this.applySettings();
    } catch (e) {
      console.error(e); msg.textContent = "Couldn't load the game: " + (e && e.message ? e.message : e); return;
    }
    step(100);
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
    this.startAttract();
    this.ui.refreshMe();
    setTimeout(() => this.applyEarth(), 1500); // the Earth and Moon load quietly in the background
    setTimeout(() => this.space.loadBlackHole(), 4000);
    setTimeout(() => this.space.loadRings(), 2500);
    if (params.get("auto") === "ffa" || params.get("auto") === "training") this.startMatch(params.get("auto"));
    else this.ui.show("menu");
  }

  // ---------------- matches ----------------
  clearMatch() {
    if (this.net) { this.net.close(); this.net = null; }
    this.fighters.forEach((f) => f.dispose()); this.fighters = []; this.projectiles = [];
    this.weather.stop(); this.gravMul = 1; this.dmgAll = 1;
    this.extras.clear(); if (A3.clear) A3.clear(this); if (A3.sfClear) A3.sfClear(); if (A3.umClear) A3.umClear(this); for (const k in STYLE_HOOKS) if (STYLE_HOOKS[k].clear) STYLE_HOOKS[k].clear(this); this.killcam.clear(); this.modes.labClose(); this.modes2.clear(); this.story.clear(); this.feel.clear(); this.fighters.forEach((f) => (f.held = null)); this.online.toggleWheel(false); { const b = document.querySelector("#hud .bottom"); if (b) b.hidden = false; } this.gravMul = 1; this.speedAll = 1;
    this.fx.clear(); this.player = null; this.lockTarget = null; this.mood = 0; this.timeStop = 0;
    this.world.resetTerrain();
    this.destruct.build(this.gfx, 7);
  }

  spawnPoint(i, n) {
    const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.4, r = 18 + Math.random() * 10;
    return this.world.flatSpot(ARENA.x + Math.cos(a) * r, ARENA.z + Math.sin(a) * r, 10);
  }

  addFighter(o, i, n) {
    if (o.bot && !o.isPlayer && o.avatar && !o.avatar.aura && !(this.mode && this.mode.online)) { // some bots show off cosmetics too
      o.avatar = Object.assign({}, o.avatar);
      if (Math.random() < (o.boss ? 0.8 : 0.22)) o.avatar.aura = AURAS[1 + ((Math.random() * (AURAS.length - 1)) | 0)].id;
      if (Math.random() < 0.18) o.avatar.pet = PETS[(Math.random() * PETS.length) | 0].id;
    }
    const f = new Fighter(this, o);
    const p = this.spawnPoint(i, n); f.pos.copy(p); f.yaw = Math.atan2(ARENA.x - p.x, ARENA.z - p.z);
    if (o.diff) f.brain = new Brain(f, DIFFICULTY[o.diff]);
    this.fighters.push(f);
    f.animate(0.016);
    return f;
  }

  botSet(n, diff, dummy) {
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < n; i++) {
      const forced = params.get("bots"), pool = this.pickStyles(), style = STYLE_IDS.includes(forced) ? forced : dummy ? pool[i % pool.length] : pool[(Math.random() * pool.length) | 0];
      const av = randomAvatar((Math.random() * 1e9) | 0);
      this.addFighter({ name: dummy ? "Dummy " + (i + 1) : names[i % names.length], style, asc: dummy ? 0 : params.get("botasc") ? (+params.get("botasc") || 1) : this.botAsc(diff), avatar: av, bot: dummy ? null : DIFFICULTY[diff], diff: dummy ? null : diff, dummy }, i + 1, n + 1);
    }
  }

  startAttract() {
    this.clearMatch();
    this.mode = { name: "Attract", respawn: true, attract: true };
    this.botSet(4, "normal");
    this.state = "attract";
    this.attractCam = 0;
  }

  startMatch(kind) {
    this.sfx.init();
    this.clearMatch();
    this.music.matchStart(); this.levels.matchStart(); this.progress.matchStart(); this.spec = null;
    this.lastMode = kind;
    const s = this.save;
    if (!this.styleUnlocked(s.style)) s.style = "brawler"; // the secret style is still locked
    if (kind === "training") this.mode = { name: "Training", respawn: true, training: true, dummyBlock: false };
    else if (kind === "roam") this.mode = { name: "Free Roam", respawn: true, training: true, freeRoam: true };
    else if (kind === "raid") this.mode = { name: "Boss Raid", respawn: true, raid: true, timeLeft: 300, specT: 7 };
    else if (kind === "tourney") { if (!this.fun.t) this.fun.newTourney(); this.mode = this.fun.tourneyMode(); }
    else if (kind === "survival") this.mode = this.modes.survivalMode();
    else if (kind === "story") this.mode = this.story.mode();
    else if (this.modes2.has(kind)) this.mode = this.modes2.mode(kind);
    else if (["2", "3", "4"].includes(String(s.tmode))) this.mode = this.modes.teamMode(+s.tmode); // Team Battle
    else this.mode = { name: "Free-for-all", respawn: true, goal: s.goal };
    this.player = this.addFighter({ name: this.playerName(), style: s.style, asc: this.ascOn(s.style), avatar: s.avatar, isPlayer: true, team: kind === "raid" ? "heroes" : null }, 0, 1);
    this.player.pos.copy(this.world.flatSpot(ARENA.x, ARENA.z, 6));
    if (kind === "roam") { this.player.awaken = 100; this.extras.setupFreeRoam(); }
    else if (kind === "training") { this.botSet(3, "normal", true); this.player.awaken = 100; this.fighters.slice(1).forEach((d, i) => { d.pos.copy(this.world.flatSpot(this.player.pos.x + 10 + i * 7, this.player.pos.z + (i - 1) * 7, 2)); d.faceTo(this.player.pos); }); }
    else if (kind === "raid") this.setupRaid();
    else if (kind === "tourney") this.fun.setupTourneyMatch();
    else if (kind === "survival") this.modes.setupSurvival();
    else if (this.mode.story) this.story.setup();
    else if (this.mode.more) this.modes2.setup(kind);
    else if (this.mode.teams) this.modes.setupTeams(this.mode.teamSize);
    else this.botSet(s.bots, s.diff, false);
    this.weather.start(kind, this.mode);
    this.ctl.yaw = this.player.yaw; this.ctl.pitch = 0.3;
    this.ui.setupHud(this.player);
    this.ui.hideAll(); $("#hud").hidden = false; $("#touch").hidden = !this.touch;
    this.state = "play";
    this.autoT = 0;
    this.ui.toast(kind === "training" ? "Training" : kind === "roam" ? "Free Roam" : kind === "raid" ? "BOSS RAID: take down " + this.mode.boss.name + "!" : "Fight!", kind === "raid" ? "#ff5a6e" : this.player.S.color, kind === "raid" ? 2.6 : 1.2);
    if (kind === "roam") setTimeout(() => this.state === "play" && this.mode.freeRoam && this.ui.toast("Double-tap Space to fly · fly up to space, then visit the Moon and the black hole · B spawns a dummy", "#9fd8ff", 4), 1300);
    this.feel.matchStart(kind);
    if (kind === "training") { this.modes.labOpen(); setTimeout(() => this.state === "play" && this.ui.toast("Training Lab: your numbers are on the right · B spawns a dummy", "#9fd8ff", 2.5), 1300); }
  }

  // ---------------- Boss Raid: you + allies vs one giant boss ----------------
  setupRaid() {
    const s = this.save, diff = s.diff, K = { easy: 0.7, normal: 1, hard: 1.4 }[diff] || 1;
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5), pool = this.pickStyles(), allies = Math.max(1, Math.min(4, s.bots));
    for (let i = 0; i < allies; i++) this.addFighter({ name: names[i], style: pool[(Math.random() * pool.length) | 0], asc: this.botAsc(diff), avatar: randomAvatar((Math.random() * 1e9) | 0), bot: DIFFICULTY[diff], diff, team: "heroes" }, i + 1, allies + 2);
    const BOSSES = ["Gravemaw", "The Ironclad", "Star Eater", "Neon Behemoth", "Voidlord Kael", "Magmaw", "The Tyrant"];
    const av = randomAvatar((Math.random() * 1e9) | 0); Object.assign(av, { build: "buff", face: ["angry", "tough", "visor", "robot"][(Math.random() * 4) | 0], neon: "#ff3b4e", acc: ["horns", "cape", "shoulderpads"][(Math.random() * 3) | 0], acc2: "none", hat: Math.random() < 0.5 ? "crown" : "helmet", hatColor: "#ffd23b" });
    const boss = this.addFighter({ name: BOSSES[(Math.random() * BOSSES.length) | 0], style: pool[(Math.random() * pool.length) | 0], asc: diff === "hard" ? 2 : 1, avatar: av, bot: DIFFICULTY[diff === "easy" ? "normal" : "hard"], diff: diff === "easy" ? "normal" : "hard", team: "boss", boss: true }, allies + 1, allies + 2);
    const heroes = allies + 1;
    boss.maxHp = boss.hp = Math.round((360 + 140 * heroes) * K); boss.bossDmg = 0.75 * K;
    boss.av.root.scale.setScalar(2.2);
    boss.pos.copy(this.world.flatSpot(ARENA.x + 45, ARENA.z, 8)); boss.faceTo(this.player.pos);
    this.mode.boss = boss; this.mode.K = K;
    setTimeout(() => this.state === "play" && this.mode.boss === boss && this.extras.bossIntro(boss), 80);
  }
  raidTick(dt) {
    const M = this.mode, b = M.boss; if (!b || this.state !== "play") return;
    M.timeLeft -= dt;
    for (const f of this.fighters) if (f.noRespawn && f.ko && f.koT > 4.5) { this.dropFighter(f); break; } // clear away beaten minions
    if (M.timeLeft <= 0 && !b.ko) { this.ui.toast("Time's up!", "#ff5a6e", 2); return this.endMatch(b); }
    if (b.ko) return;
    const enraged = b.hp < b.maxHp * 0.5;
    if (enraged && !M.enraged) { M.enraged = true; this.ui.toast(b.name.toUpperCase() + " IS ENRAGED!", "#ff3b4e", 2.4); this.fx.flash = 0.5; this.fx.flashColor = "#ff3b4e"; b.bossDmg *= 1.25; b.awaken = 100; this.sfx.play("awaken"); this.extras.bossEnrage(b); }
    if (enraged && Math.random() < dt * 3) this.fx.burst({ pos: b.chestV(_v), n: 2, cell: "flame", color: 0xffffff, color2: 0xff3b4e, radius: 3, speed: [2, 6], size: [3, 0.5], life: [0.3, 0.6], bright: 2 });
    M.specT -= dt;
    if (M.specT > 0 || !b.canAct()) return;
    M.specT = (enraged ? 5 : 7.5) / Math.sqrt(M.K) + Math.random() * 2;
    const heroes = this.fighters.filter((f) => f.team === "heroes" && !f.ko);
    if (!heroes.length) return;
    const near = heroes.filter((h) => h.pos.distanceTo(b.pos) < 24).length, pick = Math.random();
    const big = enraged ? 1.3 : 1;
    if (near >= 2 && pick < 0.45) { this.ui.toast(b.name + " charges a shockwave!", "#ff5a6e", 1.2); T.nova(b, { r: 26 * big, dmg: 13, charge: 0.9, pull: enraged, crater: 20, up: 45, color: 0xff3b4e }); }
    else if (pick < 0.65) { T.rain(b, { n: Math.round(8 * big), dmg: 9, r: 7, spread: 13, color: 0xff6a3b }); }
    else if (pick < 0.82) { T.beam(b, { len: 80, width: 3.4, dur: 1.2, dmg: 18, color: 0xff3b4e }); }
    else if (this.fighters.filter((f) => f.team === "boss" && f !== b && !f.ko).length < 3) { // summon minions
      this.ui.toast(b.name + " summons minions!", "#ff5a6e", 1.4);
      for (let i = 0; i < (enraged ? 3 : 2); i++) {
        const m = this.addFighter({ name: "Minion", style: STYLE_IDS[(Math.random() * 5) | 0], asc: 0, avatar: Object.assign(randomAvatar((Math.random() * 1e9) | 0), { neon: "#ff3b4e", face: "angry" }), bot: DIFFICULTY.easy, diff: "easy", team: "boss", noRespawn: true }, 0, 1);
        m.maxHp = m.hp = 45; m.pos.copy(this.world.flatSpot(b.pos.x + (Math.random() - 0.5) * 16, b.pos.z + (Math.random() - 0.5) * 16, 3));
        this.fx.beam(m.pos, 0xff3b4e, { r: 3, height: 60, dur: 0.6 });
      }
    } else T.pillar(b, { n: 4, dmg: 11, r: 6, range: 120, color: 0xff3b4e }, { noAct: true });
  }

  fighterByKey(k) { if (!k) return null; for (const f of this.fighters) if (f.key === k) return f; return null; }

  // ---------------- online ----------------
  fixAvatar(a) { for (const k of ["acc", "acc2"]) if (!AV.accs.includes(a[k])) a[k] = "none"; return a; } // e.g. the removed tail
  cleanAvatar(a) {
    const d = Object.assign({}, DEFAULT_AVATAR), hex = /^#[0-9a-fA-F]{6}$/;
    if (!a || typeof a !== "object") return d;
    for (const k of ["skin", "eyeColor", "hairColor", "hatColor", "shirtColor", "shirt2", "pants", "shoes", "gloveColor", "accColor", "acc2Color", "neon", "trailColor"]) if (hex.test(a[k])) d[k] = a[k];
    const pick = (k, list) => { if (list.includes(a[k])) d[k] = a[k]; };
    pick("build", AV.builds); pick("face", AV.faces); pick("hair", AV.hairs); pick("hat", AV.hats); pick("shirt", AV.shirts); pick("legs", AV.legs);
    pick("shoeStyle", AV.shoeStyles); pick("gloves", AV.gloves); pick("acc", AV.accs); pick("acc2", AV.accs); pick("trail", AV.trails);
    if (SKIN_IDS.includes(a.ultSkin)) d.ultSkin = a.ultSkin;
    if (Number.isInteger(a.lv) && a.lv >= 1 && a.lv <= 100) d.lv = a.lv;
    if (Number.isInteger(a.rank) && a.rank >= 0 && a.rank < RANKS.length) d.rank = a.rank; // ranked tier badge // level (shown on your name plate)
    for (const [k, list] of [["aura", AURAS], ["pet", PETS], ["kofx", KOFX], ["banner", BANNERS], ["gunskin", GUNSKINS]]) if (list.some((x) => x.id === a[k])) d[k] = a[k]; // cosmetics
    if (TITLE_IDS.includes(a.title)) d.title = a.title; // title + badge // ult skin (unlocks are checked when you pick one)
    return d;
  }
  cleanName(n) { return String(n || "").replace(/[^A-Za-z0-9_ .-]/g, "").trim().slice(0, 16) || "Fighter"; }

  async startOnline(join) {
    this.sfx.init();
    if (this.connecting) return;
    this.connecting = true;
    const net = new Net(this), s = this.save;
    if (!this.styleUnlocked(s.style)) s.style = "brawler";
    let welcome = null;
    try {
      welcome = await net.connect(Object.assign({ name: this.playerName(), style: s.style }, join), (msg) => this.ui.onlineStatus(msg), s.netPref || "auto");
    } catch (e) { this.connecting = false; this.ui.onlineStatus(e.message || "Couldn't connect.", true); return; }
    this.connecting = false;
    this.clearMatch();
    this.net = net; this.lastMode = "online";
    this.mode = { name: "Online · Room " + net.room + (net.kind === "sb" ? " (Supabase)" : net.kind === "cf" ? " (Cloudflare)" : ""), respawn: true, online: true };
    this.player = this.addFighter({ name: this.playerName(), style: s.style, asc: this.ascOn(s.style), avatar: s.avatar, isPlayer: true, owner: net.id, idx: 0, key: net.id + ".0", team: s.oteam === "blue" || s.oteam === "red" ? s.oteam : null }, 0, 1);
    this.player.pos.copy(this.spawnPoint((Math.random() * 8) | 0, 8));
    if (!join.spectate) net.send({ t: "e", d: net.spawnInfo(this.player) });
    this.online.start(net, join, welcome || {}); // ranked / room settings / spectating (online.js)
    if (net.host === net.id) this.spawnHostBots();
    this.ctl.yaw = this.player.yaw; this.ctl.pitch = 0.3;
    this.ui.setupHud(this.player);
    this.ui.hideAll(); $("#hud").hidden = false; $("#touch").hidden = !this.touch;
    this.state = "play";
    this.music.matchStart(); this.levels.matchStart(); this.spec = null; // the room is joined: start the music (the host shares theirs)
    this.ui.toast("Room " + net.room, STYLES[s.style].color, 2.2);
    setTimeout(() => this.state === "play" && this.mode.online && this.ui.toast(net.pub ? "Public room · others can join anytime" : "Share code " + net.room + " with friends", "#9fd8ff", 2.6), 2300);
  }

  spawnHostBots() {
    const n = this.net, cnt = Math.min(4, n.opts.bots | 0), diff = n.opts.diff || "normal";
    const names = [...BOT_NAMES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < cnt; i++) {
      if (this.fighterByKey(n.id + "." + (i + 1))) continue;
      const f = this.addFighter({ name: "Bot " + names[i], style: (() => { const pool = this.pickStyles(); return pool[(Math.random() * pool.length) | 0]; })(), asc: this.botAsc(diff), avatar: randomAvatar((Math.random() * 1e9) | 0), bot: DIFFICULTY[diff], diff, owner: n.id, idx: i + 1, key: n.id + "." + (i + 1) }, i + 1, cnt + 1);
      n.send({ t: "e", d: n.spawnInfo(f) });
    }
  }

  addRemote(owner, d) {
    const key = owner + "." + (d.i | 0);
    if (this.fighterByKey(key) || this.fighters.length >= 40) return;
    const style = STYLE_IDS.includes(d.s) ? d.s : "brawler";
    const f = new Fighter(this, { name: this.cleanName(d.n), style, asc: Math.max(0, Math.min(3, d.a | 0)), avatar: this.cleanAvatar(d.av), remote: true, owner, idx: d.i | 0, key, bot: d.bot ? {} : null, team: d.tm === "blue" || d.tm === "red" ? d.tm : null });
    f.bot = null; f.isBotProxy = !!d.bot;
    f.pos.copy(ARENA); f.addedAt = performance.now() / 1000; this.fighters.push(f); f.animate(0.016);
    if (!d.bot && this.state === "play") this.ui.feed(`<b style="color:${f.S.color}">${f.name.replace(/[<>&]/g, "")}</b> joined`);
  }

  removeOwner(id, quiet) {
    for (const f of [...this.fighters]) {
      if (!f.remote || f.owner !== id) continue;
      if (quiet) { this.dropFighter(f); continue; }
      if (f.grabbing) { f.grabbing.grabbedBy = null; f.grabbing = null; }
      for (const o of this.fighters) if (o.grabbedBy === f) o.grabbedBy = null;
      if (this.lockTarget === f) this.lockTarget = null;
      if (!f.isBotProxy && this.state === "play") this.ui.feed(`<b style="color:${f.S.color}">${f.name.replace(/[<>&]/g, "")}</b> left`);
      f.dispose(); this.fighters.splice(this.fighters.indexOf(f), 1);
    }
  }

  netMessage(m) {
    if (!this.net || !this.mode.online) return;
    const n = this.net;
    if (m.t === "join") { for (const f of this.fighters) if (!f.remote && f.key) n.to(m.p.id, n.spawnInfo(f)); this.music.share(m.p.id); this.online.onJoin(m.p); return; }
    if (m.t === "leave") { this.removeOwner(m.id); this.online.onLeave(m.id); if (m.host === n.id && (n.opts.bots | 0) > 0) this.spawnHostBots(); return; }
    if (m.t === "s" && Array.isArray(m.d)) {
      const now = performance.now() / 1000;
      // Line their send times up with our clock: the quickest-arriving snapshot sets the offset, so a burst of
      // late snapshots plays back at the pace they were sent (not all at once). Choppier connections get more delay.
      const c = (this.netClock = this.netClock || {})[m.f] || (this.netClock[m.f] = { off: null, jit: 0.02, last: 0 });
      const st0 = m.d[0] && +m.d[0][14];
      let ts = now;
      if (st0 > 0) {
        const off = now - st0;
        if (c.off === null || off < c.off || Math.abs(off - c.off) > 5) c.off = off; else c.off += (off - c.off) * 0.004; // drift slowly upward
        c.jit += (Math.min(1, off - c.off) - c.jit) * 0.08; ts = st0 + c.off;
      } else { const gap = c.last ? now - c.last : 1 / 15; c.jit += (Math.min(1, Math.abs(gap - 1 / 15)) - c.jit) * 0.08; }
      c.last = now; c.delay = Math.min(0.4, Math.max(0.1, 0.075 + c.jit * 1.6));
      for (const a of m.d) {
        if (!Array.isArray(a) || a.length < 14) continue;
        const f = this.fighterByKey(m.f + "." + (a[0] | 0));
        if (!f) { this.askSpawn(m.f); continue; } // we never got who this is (or dropped them): ask again
        if (!f.remote) continue;
        f.lastNet = now;
        f.netDelay = c.delay;
        f.netBuf.push({ t: ts, p: new THREE.Vector3(+a[1] || 0, +a[2] || 0, +a[3] || 0), v: new THREE.Vector3(+a[4] || 0, +a[5] || 0, +a[6] || 0), yaw: +a[7] || 0, hp: clamp(+a[8] || 0, 0, 100), fl: a[9] | 0, aw: clamp(a[10] | 0, 0, 100), gb: typeof a[11] === "string" ? a[11] : 0, k: a[12] | 0, de: a[13] | 0 , ly: clamp(+a[15] || 0, -1, 1)});
        if (f.netBuf.length > 30) f.netBuf.shift();
      }
      return;
    }
    if (m.t === "e" && m.d && typeof m.d === "object") this.netEvent(m.f, m.d);
  }

  // ask a player to re-send who their fighters are (at most every 3s per player)
  askSpawn(owner) {
    const n = this.net, t = performance.now() / 1000; this._asked = this._asked || {};
    if (!n || !owner || owner === n.id || t - (this._asked[owner] || -9) < 3) return;
    this._asked[owner] = t; n.to(owner, { k: "need" });
  }

  netEvent(from, d) {
    const n = this.net;
    if (d.k === "b" && Array.isArray(d.l)) { for (const x of d.l.slice(0, 60)) if (x && typeof x === "object" && x.k !== "b") this.netEvent(from, x); return; } // one frame's worth of events
    if (d.k === "mus") return this.music.fromHost(from, d); // the host's music for the room
    if (d.k === "qc" || d.k === "rset" || d.k === "spec" || d.k === "rm") return this.online.event(from, d); // quick chat, room settings, spectators (online.js)
    if (d.k === "need") { for (const f of this.fighters) if (!f.remote && f.key) n.to(from, n.spawnInfo(f)); return; }
    if (d.k === "sp") return this.addRemote(from, d);
    if (d.k === "w" && Array.isArray(d.ops)) {
      this.netApplying = true;
      try {
        for (const op of d.ops.slice(0, 120)) {
          if (!Array.isArray(op)) continue;
          const v = op.slice(1).map((x) => +x || 0);
          if (op[0] === "c") this.fx.crater(new THREE.Vector3(v[0], v[1], v[2]), clamp(v[3], 1, 30), { color: v[4] });
          else if (op[0] === "d") this.world.deform(v[0], v[1], clamp(v[2], 0.5, 40), clamp(v[3], 0, 20), !!v[4]);
          else if (op[0] === "v") this.world.carveTo(v[0], v[1], clamp(v[2], 0.5, 10), v[3]);
        }
      } finally { this.netApplying = false; }
      return;
    }
    if (d.k === "hit" || d.k === "dmg") {
      const target = this.fighterByKey(n.id + "." + (d.i | 0)), attacker = this.fighterByKey(from + "." + (d.a | 0));
      if (!target || target.remote || !attacker || target.ko) return;
      this.netApplying = true;
      try {
        const amt = clamp(+d.d || 0, 0, 60);
        if (d.k === "dmg") { target.lastHitBy = attacker; target.takeRaw(amt, attacker); }
        else {
          if (d.rl) { if (target.grabbedBy === attacker) target.grabbedBy = null; attacker.grabbing = null; }
          const kb = Array.isArray(d.kb) ? new THREE.Vector3(clamp(+d.kb[0] || 0, -250, 250), clamp(+d.kb[1] || 0, -250, 250), clamp(+d.kb[2] || 0, -250, 250)) : null;
          attacker.applyHit(target, { raw: true, dmg: amt, stun: clamp(+d.st || 0, 0, 10), kb, heavy: !!d.hv, guardBreak: !!d.gb, grab: !!d.gr, unblockable: !!d.ub, magnet: !!d.mg, chill: clamp(+d.ch || 0, 0, 5), snare: clamp(+d.sn || 0, 0, 4), freeze: clamp(+d.fz || 0, 0, 4), shatter: !!d.sh, convert: !!d.cv, slow: clamp(+d.sl || 0, 0, 5), blind: clamp(+d.bl || 0, 0, 3) });
        }
      } finally { this.netApplying = false; }
      return;
    }
    const f = this.fighterByKey(from + "." + (d.i | 0));
    if (!f || !f.remote) return;
    if (d.k === "ko") {
      const killer = this.fighterByKey(d.by);
      if (killer && !killer.remote) killer.kills++;
      f.ko = true; f.koT = 0; f.action = null;
      this.onKO(f, killer); this.sfx3("ko", f.pos);
      this.fx.flip("explosion", f.chestV(_v), { size: 8, tint: f.color, bright: 1.2 });
      return;
    }
    if (d.k === "rs") { f.ko = false; f.netBuf.length = 0; this.fx.beam(f.pos, f.color.getHex(), { r: 3.5, height: 200, dur: 0.9 }); return; }
    f.netAct(d);
  }

  // the connection dropped: quietly rejoin the same room and keep playing
  netClosed() {
    if (!this.mode.online || (this.state !== "play" && this.state !== "paused") || this.reconnecting) return;
    this.reconnect();
  }
  async reconnect() {
    const old = this.net, room = old.room, kind = old.kind, s = this.save;
    this.reconnecting = true;
    this.ui.toast("Connection lost · reconnecting…", "#ffb060", 3);
    try { old.close(); } catch (e) { /* already gone */ }
    for (let tries = 0; tries < 5 && this.mode.online && this.net === old; tries++) {
      const net = new Net(this);
      try {
        await net.connect({ name: this.playerName(), style: s.style, room, rejoin: true, bots: old.opts.bots | 0, diff: old.opts.diff }, null, kind === "sb" ? "sb" : kind === "cf" ? "cf" : "ws");
        if (!this.mode.online || this.net !== old) { net.close(); break; }
        this.adoptNet(net);
        this.reconnecting = false;
        this.ui.toast("Reconnected", "#7dffb0", 1.6);
        return;
      } catch (e) { net.close(); await new Promise((r) => setTimeout(r, 1500 + tries * 1500)); }
    }
    this.reconnecting = false;
    if (this.mode.online && this.net === old) { this.ui.toast("Lost connection to the server", "#ff5a6e", 2.5); setTimeout(() => { if (this.mode.online) this.toMenu(); }, 2600); }
  }
  // switch to a fresh connection: our fighters get the new player id, everyone else re-learns them
  adoptNet(net) {
    this.net = net; this._asked = {};
    for (const f of [...this.fighters]) if (f.remote) this.dropFighter(f); // forget everyone; they re-introduce themselves on the new connection (no ghosts)
    this.mode.name = "Online · Room " + net.room + (net.kind === "sb" ? " (Supabase)" : net.kind === "cf" ? " (Cloudflare)" : "");
    for (const f of [...this.fighters]) {
      if (f.remote || !f.key) continue;
      if (f.bot && net.host !== net.id) { this.dropFighter(f); continue; } // someone else runs the bots now
      f.owner = net.id; f.key = net.id + "." + f.idx;
      net.send({ t: "e", d: net.spawnInfo(f) });
    }
    if (net.host === net.id) this.spawnHostBots();
    this.ui.setupHud(this.player);
  }
  dropFighter(f) {
    if (f.grabbing) { f.grabbing.grabbedBy = null; f.grabbing = null; }
    for (const o of this.fighters) if (o.grabbedBy === f) o.grabbedBy = null;
    if (this.lockTarget === f) this.lockTarget = null;
    f.dispose(); this.fighters.splice(this.fighters.indexOf(f), 1);
  }
  // players who stopped sending anything for a long time (their connection died) are removed; they come back if they reappear
  netCleanup() {
    const t = performance.now() / 1000;
    if (t - (this._cleanT || 0) < 1) return; this._cleanT = t;
    const last = new Map();
    for (const f of this.fighters) if (f.remote) last.set(f.owner, Math.max(last.get(f.owner) || 0, f.lastNet || f.addedAt || t));
    for (const [owner, lt] of last) if (t - lt > 45) {
      const who = this.fighters.find((f) => f.remote && f.owner === owner && !f.isBotProxy);
      if (who && this.state === "play") this.ui.feed(`<b style="color:${who.S.color}">${who.name.replace(/[<>&]/g, "")}</b> lost connection`);
      this.removeOwner(owner, true);
    }
  }

  spawnDummy() {
    const dummies = this.fighters.filter((f) => f.dummy);
    if (dummies.length >= 6) { const old = dummies[0]; old.dispose(); this.fighters.splice(this.fighters.indexOf(old), 1); }
    const P = this.player, p = P.front(9, 0);
    const pool = this.pickStyles(), f = new Fighter(this, { name: "Dummy", style: pool[(Math.random() * pool.length) | 0], avatar: randomAvatar((Math.random() * 1e9) | 0), dummy: true });
    f.pos.set(p.x, P.pos.y > SPACE_Y ? P.pos.y : this.world.height(p.x, p.z), p.z); f.faceTo(P.pos);
    this.fighters.push(f); f.animate(0.016);
    this.fx.beam(f.pos, 0x9fd8ff, { r: 3, height: 120, dur: 0.6 });
  }

  respawn(f) {
    if (this.mode.training && f.dummy) { const p = this.player ? this.player.pos : ARENA; f.pos.copy(this.world.flatSpot(p.x + (Math.random() - 0.5) * 30, p.z + (Math.random() - 0.5) * 30, 4)); }
    else f.pos.copy((this.mode.spawnFor && this.mode.spawnFor(f)) || this.spawnPoint((Math.random() * 8) | 0, 8));
    f.reset(); f.invuln = 2; f.av.root.visible = true;
    if (this.mode.training && f.isPlayer) f.awaken = 100;
    this.fx.flip("charged", f.chestV(_v), { size: 7, tint: f.color, bright: 1.2 });
    this.fx.beam(f.pos, f.color.getHex(), { r: 3.5, height: 200, dur: 0.9 });
    f.emit({ k: "rs" });
  }

  onKO(f, killer) {
    this.fun.onKO(f, killer); // finishers + stats
    if (killer && killer !== f && killer.av && killer.av.desc.kofx && this.isNear(f.pos, 200)) koFx(this, killer.av.desc.kofx, f, killer); // KO effect cosmetic
    if (this.mode.onKO && this.state === "play") this.mode.onKO(f, killer); // More Modes (modes2.js)
    if (f.isPlayer && killer && killer !== f) this.lastKiller = killer; // spectate them while you wait
    if (f.isPlayer && killer && killer !== f && this.mode.respawn && !f.noRespawn && !this.mode.training) setTimeout(() => { if (this.state === "play" && f.ko && !this.extras.cut) this.killcam.start(killer, f); }, 700); // kill cam (not over the final-KO slow-mo)
    const nm = (x) => `<b style="color:${x.S.color}">${x.name.replace(/[<>&]/g, "")}</b>`;
    if (this.state === "play") this.ui.feed(killer ? `${nm(killer)} KO'd ${nm(f)}` : `${nm(f)} fell`);
    if (killer && killer.isPlayer && this.state === "play") {
      this.ui.toast("KO!", killer.S.color, 1.1);
      this.ascProgress("ko", 1);
      if (killer.hp / killer.maxHp < 0.3) this.ascProgress("lowko", 1, "berserker");
      if (killer.hp / killer.maxHp < 0.15) this.ascProgress("lowko15", 1, "berserker");
      if (f._shotBy === killer && this.time - (f._shotAt || -9) < 1.5) this.ascProgress("snipeko", 1, "deadeye");
    }
    if (f.isPlayer && this.state === "play") this.ui.toast(killer ? "KO'd by " + killer.name : "KO'd", "#ff5a6e", 2.2);
    if (this.mode.goal && killer && (this.mode.teams ? this.modes.teamScore(killer.team) : killer.kills) >= this.mode.goal && this.state === "play") { const slow = !!this.extras.cut || this.finalKO(f, killer); setTimeout(() => this.endMatch(killer), slow ? 2700 : 1200); } // your own winning hit gets the "GAME!" finisher (fun.js)
    if (this.mode.raid && f.boss && this.state === "play") { this.finalKO(f, this.player); this.extras.bossDown(f); this.ui.toast(f.name.toUpperCase() + " IS DOWN!", "#ffd23b", 2.4); this.fx.flash = 0.6; this.fx.flashColor = "#ffd23b"; setTimeout(() => this.endMatch(this.player), 2600); }
    if (this.state === "play" && !this.mode.online) { // bot personalities talk a little (preset lines, offline only)
      if (killer && killer.pers === "showoff" && !killer.remote && Math.random() < 0.7) setTimeout(() => this.state === "play" && !killer.ko && this.online.show(killer, killer.name, [0, 3, 1][(Math.random() * 3) | 0]), 500);
      else if (f.bot && !f.remote && f.pers && Math.random() < 0.12) setTimeout(() => this.state === "play" && this.online.show(f, f.name, 4), 400);
    }
    if (killer && killer.bot && !killer.boss && !killer.remote && this.state === "play" && Math.random() < (killer && killer.pers === "showoff" ? 0.9 : 0.3)) setTimeout(() => { if (!killer.ko && killer.canAct() && !killer.nearestEnemy(14)) killer.emote((Math.random() * 6) | 0); }, 700);
  }
  // the match-winning hit: slow motion, the camera circles the ragdoll as it flies (offline; online it's just the camera)
  finalKO(f, killer) {
    if (this.extras.cut || this.save.cutscenes === false) return false;
    const g = this, a0 = Math.atan2(g.camera.position.x - f.pos.x, g.camera.position.z - f.pos.z), c = new THREE.Vector3();
    this.fx.flash = Math.max(this.fx.flash, 0.35); this.fx.flashColor = "#ffffff"; this.sfx.play("boom");
    this.extras.play({ dur: 2.3, slow: 0.22, keepOnKo: true, force: true, color: killer ? killer.S.color : "#fff", title: "GAME!", sub: killer ? (killer.isPlayer ? "You" : killer.name) + " → " + f.name : "",
      cam: (k, pos, look) => {
        if (f.rag) f.rag.centroid(c); else c.copy(f.pos).setY(f.pos.y + 2);
        const an = a0 + 0.35 + k * 1.3, r = 8 + k * 3;
        pos.set(c.x + Math.sin(an) * r, c.y + 2.5 + k * 2, c.z + Math.cos(an) * r);
        const gy = g.world.height(pos.x, pos.z) + 1.5; if (pos.y < gy) pos.y = gy;
        look.copy(c);
      } });
    return true;
  }
  onAwaken(f) { this.extras.onAwaken(f); this.onAwaken2(f); }
  onAwaken2(f) { if (this.state === "play" && !f.isPlayer && this.isNear(f.pos, 120)) this.ui.feed(`<b style="color:${f.S.color}">${f.name.replace(/[<>&]/g, "")}</b> awakened: ${f.S.awaken.name}`); }

  endMatch(winner) {
    if (this.state !== "play") return;
    this.state = "ended";
    this.unlockMouse();
    $("#hud").hidden = true; $("#touch").hidden = true;
    const e = $("#end");
    const M = this.mode, P = this.player;
    e.querySelector(".t").textContent = M.endTitle ? M.endTitle(winner) : M.raid ? (winner.boss ? winner.name + " wins…" : "Boss defeated!")
      : M.survival ? `You survived ${Math.max(0, M.wave - 1)} wave${M.wave - 1 === 1 ? "" : "s"} · best ${Math.max(this.save.stats.bestWave || 0, M.wave - 1)}`
      : M.teams ? (winner.team === (P && P.team) ? `Your team wins! (${TEAM_NAME[winner.team]})` : `${TEAM_NAME[winner.team] || winner.name} team wins`)
      : winner.isPlayer ? "You win!" : winner.name + " wins";
    e.querySelector("tbody").innerHTML = [...this.fighters].sort((a, b) => b.kills - a.kills).map((f) => `<tr style="${f.isPlayer ? "color:var(--gold)" : ""}"><td>${f.name.replace(/[<>&]/g, "")} <small style="color:${f.S.color}">${f.S.name}</small></td><td>${f.kills}</td><td>${f.deaths}</td><td>${Math.round(f.dmgDone)}</td></tr>`).join("");
    const again = e.querySelector('[data-a="again"]'); if (again) again.textContent = "Play again";
    { // your win banner (cosmetic)
      const T = e.querySelector(".t"), bn = cosById("banner", this.save.avatar && this.save.avatar.banner), won = winner && P && (M.raid ? !winner.boss : M.teams ? winner.team === P.team : winner === P);
      T.style.cssText = "";
      if (bn && won) {
        T.style.cssText = `background:${bn.bg};color:${bn.fg};padding:12px 18px;border-radius:14px;text-align:center;box-shadow:0 0 34px rgba(255,255,255,.18);text-shadow:none`; T.textContent = `${bn.icon} ${T.textContent} ${bn.icon}`;
        let w = document.getElementById("winBanner"); if (!w) { w = document.createElement("div"); w.id = "winBanner"; document.body.appendChild(w); }
        w.style.cssText = `position:fixed;left:50%;top:16%;transform:translateX(-50%) scale(.6);opacity:0;z-index:45;padding:14px 40px;border-radius:16px;font:900 34px/1.1 system-ui,sans-serif;letter-spacing:.04em;background:${bn.bg};color:${bn.fg};box-shadow:0 0 50px rgba(255,255,255,.25);transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .3s;pointer-events:none;white-space:nowrap`;
        w.textContent = `${bn.icon} ${winner.isPlayer || M.raid || !M.teams ? "VICTORY" : "TEAM VICTORY"} ${bn.icon}`;
        requestAnimationFrame(() => { w.style.opacity = "1"; w.style.transform = "translateX(-50%) scale(1)"; });
        setTimeout(() => { w.style.opacity = "0"; }, 3200);
      }
    }
    if (M.ladder) this.modes2.ladderEnd(winner);
    this.fun.onEnd(winner); if (this.mode.tourney) this.fun.tourneyEnd(winner);
    { const rb = e.querySelector('[data-a="replay"]'); if (rb) rb.hidden = !this.killcam.snapshot(); } // 🎬 Watch replay
    this.levels.matchEnd(winner); this.levels.renderEnd(e.querySelector(".xp")); this.progress.matchEnd(winner); this.progress.renderEnd(e.querySelector(".prog")); this.ui.refreshMe(); // XP for the fight
    if (this.modes.victory(winner)) setTimeout(() => { if (this.state === "ended") this.ui.show("end"); }, 3400); // your victory pose first
    else this.ui.show("end");
    this.sfx.play(winner.isPlayer || (this.mode.raid && !winner.boss) ? "awaken" : "ko");
  }

  pause() {
    if (this.state !== "play") return;
    this.state = "paused"; this.unlockMouse(); this.ui.show("pause"); this.ctl.keys.clear(); this.online.renderPanel();
    if (this.mode.online && this.player) Object.assign(this.player.in, { mx: 0, mz: 0, jump: false, jumpP: false, m1P: false, block: false, dashP: false, skillP: 0, awakenP: false, down: false }); // online keeps running
  }
  // first fight ever: a quick card with the controls (the game waits for you)
  maybeTips() {
    if (this.save.seenTips || this.state !== "play" || (this.mode && this.mode.online)) return;
    const el = document.getElementById("tips"); if (!el) return;
    el.querySelector(".kb").hidden = this.touch; el.querySelector(".tc").hidden = !this.touch;
    this.state = "tips"; this.unlockMouse(); el.hidden = false;
  }
  closeTips() { const el = document.getElementById("tips"); if (el) el.hidden = true; this.save.seenTips = true; this.persist(); if (this.state === "tips") { this.state = "play"; this.last = performance.now(); } }
  resume() { if (this.state !== "paused") return; this.state = "play"; this.ui.hideAll(); this.last = performance.now(); }
  toMenu() { $("#hud").hidden = true; $("#touch").hidden = true; this.unlockMouse(); this.startAttract(); this.ui.refreshMe(); this.ui.show("menu"); }

  // ---------------- avatar preview ----------------
  openAvatar(d) { this.state = "avatar"; this.previewAvatar(d); }
  previewAvatar(d) {
    if (this.preview) { this.avScene.remove(this.preview.root); this.preview.dispose(); }
    this.preview = new Avatar(d); this.avScene.add(this.preview.root);
  }
  closeAvatar() { if (this.preview) { this.avScene.remove(this.preview.root); this.preview.dispose(); this.preview = null; } this.state = "attract"; this.ui.refreshMe(); this.ui.show("menu"); }

  // ---------------- input ----------------
  bindInput() {
    const c = this.ctl, cv = this.canvas;
    const isGame = () => this.state === "play" || this.state === "photo";
    const away = () => { if (this.state === "play" && !(this.mode && this.mode.online)) this.pause(); }; // offline: don't get beaten up while you're away
    document.addEventListener("visibilitychange", () => { if (document.hidden) away(); });
    addEventListener("blur", away);
    addEventListener("keydown", (e) => {
      if (e.target && e.target.tagName === "INPUT") return;
      const k = e.code;
      if (this.state === "tips") { if (k === "Enter" || k === "Space" || k === "Escape") { e.preventDefault(); this.closeTips(); } return; }
      if (this.spec && this.state === "play" && (k === "KeyA" || k === "ArrowLeft" || k === "KeyD" || k === "ArrowRight")) this.specCycle(k === "KeyA" || k === "ArrowLeft" ? -1 : 1);
      if (this.state === "ended" && this.ui.cur === "end" && (k === "Enter" || k === "KeyR")) { const b = document.querySelector('#end [data-a="again"]'); if (b) b.click(); return; } // quick rematch
      if (this.state === "photo") { this.modes.photoKey(k); if (k === "Escape") return; }
      if (k === "Escape") { if (this.state === "paused") this.resume(); else if (this.state === "play") this.pause(); return; }
      if (!isGame()) return;
      if (k === "KeyO" && this.state === "play" && !e.repeat) { this.modes.enterPhoto(); return; } // photo mode
      if (["Tab", "Space", "ControlLeft", "ControlRight"].includes(k) || k.startsWith("Digit")) e.preventDefault();
      if (e.repeat) return;
      c.keys.add(k); c.pressed.add(k);
      if (k === "ShiftLeft" || k === "ShiftRight") { if (c.locked) this.unlockMouse(); else this.lockMouse(); }
      if (k === "Tab") this.toggleLock();
      this.sfx.init();
    });
    addEventListener("keyup", (e) => c.keys.delete(e.code));
    addEventListener("blur", () => { c.keys.clear(); c.m1Held = false; });
    cv.addEventListener("contextmenu", (e) => e.preventDefault());
    cv.addEventListener("mousedown", (e) => {
      this.sfx.init();
      if (this.spec && this.state === "play" && e.button === 0 && document.pointerLockElement) { this.specCycle(1); return; } // spectating: click = next player
      if (this.state === "avatar") { c.avDrag = true; return; }
      if (!isGame() || this.touch) return;
      if (this.state === "photo") { c.rmb = true; return; } // photo mode: drag to look
      if (e.button === 0) { if (!c.locked && !c.triedLock) { c.triedLock = true; this.lockMouse(); } c.pressed.add("M1"); c.m1Held = true; }
      if (e.button === 2) c.rmb = true;
      if (e.button === 1) { e.preventDefault(); this.toggleLock(); }
    });
    addEventListener("mouseup", (e) => { if (e.button === 0) { c.m1Held = false; c.avDrag = false; if (this.state === "photo") c.rmb = false; } if (e.button === 2) c.rmb = false; });
    addEventListener("mousemove", (e) => {
      if (this.state === "avatar" && c.avDrag) { this.avYaw += e.movementX * 0.01; return; }
      if (!isGame()) return;
      if (c.locked || c.rmb) this.turn(e.movementX, e.movementY);
    });
    cv.addEventListener("wheel", (e) => {
      if (!isGame()) return;
      if (this.state === "photo") { this.modes.photoZoom(e.deltaY); return; }
      if (this.player && this.player.scoped) { this.scopeZoom = e.deltaY < 0 ? 8 : 4; return; } // scope: 4x / 8x
      if (this.fp) { if (e.deltaY > 0) this.setFP(false); return; } // scroll out of first person
      if (e.deltaY < 0 && c.dist <= 6.05) { this.setFP(true); return; } // scroll all the way in: first person
      c.dist = clamp(c.dist * (e.deltaY > 0 ? 1.1 : 0.9), 6, 40);
    }, { passive: true });
    document.addEventListener("pointerlockchange", () => {
      const was = c.locked; c.locked = document.pointerLockElement === cv;
      if (was && !c.locked && this.state === "play" && !c.shiftUnlock) this.pause();
      c.shiftUnlock = false;
    });
    document.addEventListener("pointerlockerror", () => { c.locked = false; });
    this.bindTouch();
  }
  scopeHud(on) { // the black scope circle with crosshairs
    let el = this._scopeEl;
    if (!el && !on) return;
    if (!el) {
      el = this._scopeEl = document.createElement("div"); el.id = "scope";
      el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:14;background:radial-gradient(circle at 50% 50%,transparent 0 37vmin,rgba(0,0,0,.55) 37.4vmin,#000 38.4vmin)";
      el.innerHTML = `<div style="position:absolute;left:50%;top:50%;width:76vmin;height:76vmin;transform:translate(-50%,-50%);border-radius:50%;box-shadow:inset 0 0 6vmin rgba(0,0,0,.6)"></div>
        <div style="position:absolute;left:calc(50% - 38vmin);right:calc(50% - 38vmin);top:50%;height:1.5px;background:#000;margin-top:-.75px"></div>
        <div style="position:absolute;top:calc(50% - 38vmin);bottom:calc(50% - 38vmin);left:50%;width:1.5px;background:#000;margin-left:-.75px"></div>
        ${[-4, -3, -2, -1, 1, 2, 3, 4].map((k) => `<i style="position:absolute;left:calc(50% + ${k * 4}vmin);top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#000"></i><i style="position:absolute;top:calc(50% + ${k * 4}vmin);left:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#000"></i>`).join("")}
        <div style="position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#ff2a3a;box-shadow:0 0 6px #ff2a3a"></div>
        <div class="sl" style="position:absolute;left:50%;bottom:7vh;transform:translateX(-50%);font:900 12px system-ui;letter-spacing:.22em;color:#cfeaff;text-shadow:0 0 8px #000"></div>`;
      document.body.appendChild(el);
    }
    el.hidden = !on;
    if (on && A3.snHud) el.querySelector(".sl").textContent = A3.snHud(this, true, this.scopeZoom || 4) + " · SCROLL TO ZOOM";
  }
  turn(dx, dy) { const c = this.ctl, s = this.save.sens * (this.player && this.player.scoped ? 1 / (this.scopeZoom || 4) : 1); /* slower aim through the scope */ c.yaw -= dx * s; c.pitch = clamp(c.pitch + dy * s * (this.save.invY ? -1 : 1), this.fp || this.state === "photo" ? -1.45 : -0.9, this.fp || this.state === "photo" ? 1.45 : 1.2); }
  // first person: P, scroll all the way in, or the touch button
  setFP(on, quiet) {
    on = !!on; if (on === !!this.fp) return;
    this.fp = on; this.save.fp = on; this.persist();
    if (!on) this.ctl.pitch = clamp(this.ctl.pitch, -0.9, 1.2); else this.ctl.dist = 6;
    if (!quiet && this.state === "play") this.ui.toast(on ? "First person · P or scroll out to leave" : "Third person", "#9fd8ff", 1.3);
    const b = document.querySelector('#touch [data-t="fp"]'); if (b) b.textContent = on ? "3rd" : "1st";
  }
  // in first person your own body is hidden from your camera (it still casts its shadow); your arms stay so you can see punches and the gun
  applyFP(P, on) {
    if (!P) return;
    if (!on && !this._fpApplied) return;
    const HIDE = 5; // a layer the camera never draws (layer 1 is the effects layer); shadows still see it
    if (!this._fpShadow) { this._fpShadow = true; this.scene.traverse((o) => { if (o.isLight && o.shadow) o.shadow.camera.layers.enable(HIDE); }); }
    const arms = [P.av.armL, P.av.armR];
    const walk = (o, keep) => {
      keep = keep || arms.includes(o);
      if (o.isMesh || o.isPoints || o.isSprite || o.isLine) {
        if (on && !keep) { if (o.layers.mask !== 1 << HIDE) { o.userData.fpMask = o.layers.mask; o.layers.set(HIDE); } }
        else if (o.layers.mask === 1 << HIDE) o.layers.mask = o.userData.fpMask ?? 1;
      }
      for (const c of o.children) walk(c, keep);
    };
    walk(P.av.root, false);
    this._fpApplied = on;
  }
  lockMouse() { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* not allowed here */ } }
  unlockMouse() { if (document.pointerLockElement) { this.ctl.shiftUnlock = true; document.exitPointerLock(); } }
  toggleLock() {
    if (this.lockTarget) { this.lockTarget = null; return; }
    const P = this.player; if (!P) return;
    let best = null, bs = -1;
    const cf = this.camera.getWorldDirection(_v);
    for (const f of P.enemies()) { _v2.subVectors(f.pos, P.pos); const d = _v2.length(); if (d > 70 || f.invisible > 0) continue; const s = cf.dot(_v2.normalize()) - d / 140; if (s > bs) { bs = s; best = f; } }
    this.lockTarget = best;
  }

  bindTouch() {
    const t = $("#touch"), stick = t.querySelector(".stick"), knob = stick.querySelector("i");
    this.tStick = { x: 0, y: 0, id: null };
    stick.addEventListener("pointerdown", (e) => { this.tStick.id = e.pointerId; stick.setPointerCapture(e.pointerId); move(e); });
    const move = (e) => { if (e.pointerId !== this.tStick.id) return; const r = stick.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.tStick.x = x; this.tStick.y = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
    stick.addEventListener("pointermove", move);
    const end = (e) => { if (e.pointerId !== this.tStick.id) return; this.tStick.id = null; this.tStick.x = this.tStick.y = 0; knob.style.transform = ""; };
    stick.addEventListener("pointerup", end); stick.addEventListener("pointercancel", end);
    const map = { m1: "M1", jump: "Space", dash: "KeyQ", block: "KeyF", 1: "Digit1", 2: "Digit2", 3: "Digit3", 4: "Digit4", g: "KeyG", down: "KeyC", walk: "KeyR", grab: "KeyV", qc: "KeyY", snipe: "KeyX", emote: "KeyT", gun: "KeyE", fp: "KeyP", army: "KeyZ" };
    t.querySelectorAll(".tb").forEach((b) => {
      const k = map[b.dataset.t];
      b.addEventListener("pointerdown", (e) => { e.stopPropagation(); this.sfx.init(); if (b.dataset.t === "pause") { this.pause(); return; } if (b.dataset.t === "scope") { this.ctl.scopeLatch = !this.ctl.scopeLatch; b.classList.toggle("on", this.ctl.scopeLatch); return; } this.ctl.pressed.add(k); this.ctl.keys.add(k); if (k === "M1") this.ctl.m1Held = true; });
      const up = () => { this.ctl.keys.delete(k); if (k === "M1") this.ctl.m1Held = false; };
      b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("pointerleave", up);
    });
    // drag anywhere else to turn the camera
    let look = null;
    this.canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && this.state === "play") { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });
    addEventListener("pointermove", (e) => { if (look && e.pointerId === look.id) { this.turn((e.clientX - look.x) * 2.2, (e.clientY - look.y) * 2.2); look.x = e.clientX; look.y = e.clientY; } });
    addEventListener("pointerup", (e) => { if (look && e.pointerId === look.id) look = null; });
  }

  readPlayerInput() {
    const P = this.player, c = this.ctl, I = P.in, K = c.keys, pr = c.pressed;
    let fx = 0, fz = 0;
    if (K.has("KeyW")) fz += 1; if (K.has("KeyS")) fz -= 1; if (K.has("KeyD")) fx += 1; if (K.has("KeyA")) fx -= 1;
    if (this.tStick && (this.tStick.x || this.tStick.y)) { fx = this.tStick.x; fz = -this.tStick.y; }
    else if (this.padStick) { fx = this.padStick.x; fz = -this.padStick.y; } // controller left stick
    const fw = _v.set(Math.sin(c.yaw), 0, Math.cos(c.yaw)), rt = _v2.set(-Math.cos(c.yaw), 0, Math.sin(c.yaw));
    let mx = fw.x * fz + rt.x * fx, mz = fw.z * fz + rt.z * fx; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    I.mx = mx; I.mz = mz;
    I.jump = K.has("Space"); I.jumpP = pr.has("Space");
    I.down = K.has("ControlLeft") || K.has("ControlRight") || K.has("KeyC");
    I.block = K.has("KeyF");
    I.dashP = pr.has("KeyQ");
    I.m1P = pr.has("M1") || (c.m1Held && P.m1T > 0.12);
    if (pr.has("KeyT")) this.ui.toggleEmotes(); // emote menu: T, then 1-6
    if (this.ui.emotesOpen) {
      for (let k = 1; k <= 9; k++) if (pr.has("Digit" + k) && EMOTES[k - 1]) { pr.delete("Digit" + k); P.emote(k - 1); this.ui.toggleEmotes(false); }
      if (pr.has("Escape")) this.ui.toggleEmotes(false);
    }
    if (pr.has("KeyX") && A3.toggleSniper) A3.toggleSniper(P); // Liberty: swap revolver / sniper rifle
    { // the sniper scope: hold right-click (or the Scope button on touch)
      const sc = !!(P.rev && P.snipe && (c.rmb || c.scopeLatch) && !P.ko && !P.vehicle);
      if (sc !== !!P.scoped) { P.scoped = sc; P.emit({ k: "snp", w: 1, sc: sc ? 1 : 0 }); if (sc) this.sfx.play("click"); }
      if (!P.snipe) c.scopeLatch = false;
    }
    if (pr.has("KeyY")) this.online.toggleWheel(); // quick chat wheel
    if (this.online.wheelOpen) { for (let k = 1; k <= 8; k++) if (pr.has("Digit" + k)) { pr.delete("Digit" + k); this.online.say(k - 1); } if (pr.has("Escape")) this.online.toggleWheel(false); }
    if (pr.has("KeyJ") && P.spectator && this.net) this.online.makeSpectator(false); // spectator joins the fight
    I.skillP = pr.has("Digit1") ? 1 : pr.has("Digit2") ? 2 : pr.has("Digit3") ? 3 : pr.has("Digit4") ? 4 : 0;
    I.awakenP = pr.has("KeyG");
    if (pr.has("KeyR")) { // walk / run toggle
      this.walkMode = !this.walkMode; I.walk = this.walkMode;
      this.ui.toast(this.walkMode ? "Walking" : "Running", "#9fd8ff", 1.2);
      const wb = document.querySelector('#touch [data-t="walk"]'); if (wb) wb.textContent = this.walkMode ? "Run" : "Walk";
    }
    I.walk = !!this.walkMode;
    if (pr.has("KeyB") && this.mode.freeRoam) this.spawnDummy();
    if (pr.has("KeyV") || (P.held && pr.has("M1"))) { pr.delete("M1"); I.m1P = false; this.feel.grabOrThrow(P); } // pick up / throw a crate or barrel
    if (pr.has("KeyP")) this.setFP(!this.fp);
    const strafe = c.locked || P.rev || this.fp; // face where you look: mouse lock, first person, or a revolver out
    I.shiftLock = strafe;
    I.faceYaw = strafe ? c.yaw : null;
    I.lock = this.lockTarget;
    this.camera.getWorldDirection(I.aim);
    const usedE = this.extras.input(pr); if (P.gun && pr.has("M1")) P.gun.m1P = true;
    if (pr.has("KeyE") && !usedE && A3.eAbility) A3.eAbility(P); // Ascension III E abilities (Liberty: the revolver)
    if (pr.has("KeyZ") && A3.armyCommand) A3.armyCommand(P); // Void Emperor: switch your army over to AI
    pr.clear();
  }

  // ---------------- camera ----------------
  updateCamera(dt) {
    if (this.state === "photo") return this.modes.photoCam(dt);
    if (this.killcam.on) return this.killcam.camera(dt);
    const c = this.ctl, cam = this.camera, P = this.player;
    if (this.state === "attract" || !P) {
      // orbit the busiest fight
      this.attractCam = (this.attractCam || 0) + dt * 0.06;
      const live = this.fighters.filter((f) => !f.ko);
      const ctr = _v.set(0, 0, 0); live.forEach((f) => ctr.add(f.pos)); if (live.length) ctr.multiplyScalar(1 / live.length); else ctr.copy(ARENA);
      this._actr = this._actr ? this._actr.lerp(ctr, Math.min(1, dt * 0.8)) : ctr.clone();
      const a = this.attractCam;
      cam.position.set(this._actr.x + Math.cos(a) * 34, this._actr.y + 11, this._actr.z + Math.sin(a) * 34);
      cam.position.y = Math.max(cam.position.y, this.world.height(cam.position.x, cam.position.z) + 3);
      cam.lookAt(this._actr.x, this._actr.y + 3, this._actr.z);
      cam.fov = 60; cam.updateProjectionMatrix();
      return;
    }
    if (this.extras.cameraOverride(dt)) { this.applyFP(P, false); return; } // a cutscene or a beam clash has the camera
    const S = this.specTarget(), F = S || P; // knocked out: watch someone else
    if (this.lockTarget && (this.lockTarget.ko || this.lockTarget.pos.distanceTo(P.pos) > 90)) this.lockTarget = null;
    if (this.lockTarget && !S) {
      const T = this.lockTarget, want = Math.atan2(T.pos.x - P.pos.x, T.pos.z - P.pos.z);
      let d = want - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 6);
    }
    // ---- first person: the camera is your eyes
    const scoped = !!(P.scoped && this.state === "play");
    this.scopeHud(scoped);
    const fpOn = (!!this.fp || scoped) && !P.ko && this.state === "play";
    this.applyFP(P, fpOn);
    if (fpOn) {
      const look = _v2.set(Math.sin(c.yaw) * Math.cos(c.pitch), -Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
      const eye = this._fpEye || (this._fpEye = new THREE.Vector3()), want = _v;
      if (P.vehicle) { // the driver's seat
        const car = P.vehicle, h = car.type === "truck" ? 4.3 : car.type === "bike" ? 4.2 : 3.85, back = car.type === "truck" ? 3.6 : car.type === "bike" ? -0.4 : -0.6;
        want.set(car.pos.x + Math.sin(car.yaw) * back, car.pos.y + h, car.pos.z + Math.cos(car.yaw) * back);
      } else {
        const sc = P.av.root.scale.y; P.av.head.getWorldPosition(want); want.y += P.av.dims.HS * 0.72 * sc;
        want.x += Math.sin(c.yaw) * 0.55 * sc; want.z += Math.cos(c.yaw) * 0.55 * sc; // eye level, just in front of the face
      }
      if (!this._fpLast || this._fpLast !== P || eye.distanceTo(want) > 6) eye.copy(want); else eye.lerp(want, Math.min(1, dt * 30));
      this._fpLast = P;
      if (this.lockTarget) { const T = this.lockTarget.chestV(new THREE.Vector3()), hz = Math.hypot(T.x - eye.x, T.z - eye.z), wp = -Math.atan2(T.y - eye.y, hz); c.pitch += (clamp(wp, -1.45, 1.45) - c.pitch) * Math.min(1, dt * 6); }
      cam.position.copy(eye);
      if (this.save.shake && this.fx.shake > 0) { const s = this.fx.shake * this.fx.shake * 0.35; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s; }
      cam.lookAt(cam.position.x + look.x, cam.position.y + look.y, cam.position.z + look.z);
      const sp = Math.hypot(P.vel.x, P.vel.z);
      const fov = scoped ? 72 / (this.scopeZoom || 4) + this.fx.fovKick * 0.2 : 80 + Math.min(14, Math.max(0, sp - 25) * 0.22) + (P.warp || 0) * 14 + this.fx.fovKick;
      if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * (scoped ? 18 : 8)); cam.updateProjectionMatrix(); }
      return;
    }
    const focus = _v.copy(F.pos).setY(F.pos.y + 4.4);
    const dir = _v2.set(Math.sin(c.yaw) * Math.cos(c.pitch), -Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
    if (c.locked) focus.addScaledVector(new THREE.Vector3(-Math.cos(c.yaw), 0, Math.sin(c.yaw)), -1.8);
    // pull in if a mountain is in the way
    let dist = c.dist;
    for (let i = 1; i <= 10; i++) { const t = (i / 10) * c.dist; const x = focus.x - dir.x * t, y = focus.y - dir.y * t, z = focus.z - dir.z * t; if (this.world.height(x, z) + 1.2 > y) { dist = Math.max(3, t - 1.5); break; } }
    this.camDist = this.camDist == null ? dist : this.camDist + (dist - this.camDist) * Math.min(1, dt * (dist < this.camDist ? 20 : 4));
    cam.position.copy(focus).addScaledVector(dir, -this.camDist);
    if (this.save.shake && this.fx.shake > 0) { const s = this.fx.shake * this.fx.shake * 0.7; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s; }
    cam.lookAt(focus);
    const sp = Math.hypot(F.vel.x, F.vel.z);
    const fov = 70 + Math.min(12, Math.max(0, sp - 25) * 0.2) + (P.warp || 0) * 14 + this.fx.fovKick;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); }
  }

  // ---------------- spectating while you're knocked out ----------------
  specTarget() {
    const P = this.player;
    if (!P || !P.ko || this.state !== "play" || this.save.spectate === false || this.killcam.on) { this.spec = null; return null; }
    const ok = (f) => f && f !== P && !f.ko && this.fighters.includes(f) && f.av && f.av.root.visible;
    if (!ok(this.spec)) {
      const live = this.fighters.filter(ok);
      this.spec = ok(this.lastKiller) ? this.lastKiller : live.find((f) => P.team && f.team === P.team) || live.sort((a, b) => b.kills - a.kills)[0] || null;
    }
    return this.spec;
  }
  specCycle(dir) {
    const P = this.player; if (!this.spec) return;
    const live = this.fighters.filter((f) => f !== P && !f.ko && f.av && f.av.root.visible); if (live.length < 2) return;
    const i = live.indexOf(this.spec); this.spec = live[(i + dir + live.length) % live.length]; this.sfx.play("ui");
  }
  specHud() {
    const el = this._specEl || (this._specEl = document.getElementById("spec")); if (!el) return;
    const S = this.state === "play" ? this.specTarget() : null; if (!S) { if (!el.hidden) el.hidden = true; return; }
    el.hidden = false; const P = this.player, n = el.querySelector(".n"), r = el.querySelector(".r");
    if (this._specShown !== S) { this._specShown = S; n.textContent = S.name; n.style.color = S.S.color; el.querySelector(".s").textContent = S.S.name; }
    const left = this.mode.respawn && !P.noRespawn ? Math.max(0, 4 - P.koT) : -1;
    const t = P.spectator ? "Spectating · J to join the fight" : left >= 0 ? `Respawning in ${Math.ceil(left)}` : "Waiting for the fight to end"; if (r.textContent !== t) r.textContent = t;
  }

  isNear(p, d) { return this.camera.position.distanceTo(p) < d; }
  sfx3(name, pos) { this.sfx.play(name, pos, this.player ? this.player.pos : this.camera.position); }

  // ---------------- loop ----------------
  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const pl = this.state === "play"; if (pl !== this._pl) { this._pl = pl; document.body.classList.toggle("playing", pl); } // (the rotate-your-phone hint)
    let dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.fpsAcc += dt; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; if (this.save.fps) $("#hud .fps").textContent = Math.round(this.fps) + " fps · " + this.gfx.label; }

    this.pad.poll(dt); // controller (every frame, so it works in menus too)
    if (this.state === "avatar") { this.renderAvatar(dt); return; }

    const sim = this.state === "play" || this.state === "attract" || this.state === "ended" || ((this.state === "paused" || this.state === "photo") && this.mode.online); // photo mode freezes the action offline
    if (sim) {
      let gdt = dt;
      if (this.fx.hitstop > 0) { this.fx.hitstop -= dt; gdt = dt * 0.08; }
      gdt *= this.extras.timeScale(); // cutscene slow motion
      const frozen = this.extras.frozen();
      this.time += gdt;
      if (this.player && this.state === "play") { if (frozen || this.player.armyMode === "ai" || this.player.struggle) this.ctl.pressed.clear(); else this.readPlayerInput(); } // the AI drives you while you serve the Void Emperor
      for (const f of this.fighters) if (f.brain && (this.state !== "ended") && !frozen) f.brain.update(gdt);
      for (const f of this.fighters) f.update(gdt);
      this.separate();
      this.destruct.update(gdt);
      for (let i = this.projectiles.length - 1; i >= 0; i--) if (this.projectiles[i](gdt) === false) this.projectiles.splice(i, 1);
      this.extras.update(gdt); A3.tick(this, gdt); A3.revTick(this, gdt); A3.armyTick(this, gdt); A3.sfTick(this, gdt); A3.umTick(this, gdt);
      if (this.player && this.player.invisible > 0 && Math.random() < dt * 10) this.fx.ghost(this.player.av, 0x6a4bbf, 0.12); // you can see your own faint outline
      this.ascTick(gdt);
      if (this.mode.raid) this.raidTick(gdt);
      if (this.mode.survival) this.modes.survivalTick(gdt);
      if (this.mode.tick) this.mode.tick(gdt); // More Modes (modes2.js)
      this.feel.tick(gdt); // hazards, props, combo trials
      this.weather.tick(gdt);
      if (this.mode.online) this.online.tick(gdt); // rounds + ranked
      if (this.mode.training) this.modes.labTick(gdt);
      this.killcam.record(gdt);
      this.modes.teamRings();
      if (this.timeStop > 0) this.timeStop = Math.max(0, this.timeStop - gdt);
      this.fx.timeScale = this.timeStop > 0 ? 0.12 : 1;
      this.fx.update(gdt); this.fx.impactT = Math.max(0, this.fx.impactT - Math.max(0, dt - gdt)); // impact frames last the same in slow motion
      this.autoTune(dt);
      if (this.net && this.mode.online) { this.net.tick(dt, this.fighters.filter((f) => !f.remote && f.key)); this.netCleanup(); }
    }
    this.moodV += ((this.mood || (this.player && this.player.awakened && this.player.style === "powerhouse" ? 0.5 : 0)) - this.moodV) * Math.min(1, dt * 3);
    this.fun.update(dt); // day/night + weather set the sky before the world applies its mood
    this.world.update(dt, this.moodV);
    this.space.update(dt); this.weather.post();
    this.fun.late();
    const far = this.camera.position.y > 1500 ? 60000 : 11000; if (this.camera.far !== far) { this.camera.far = far; this.camera.updateProjectionMatrix(); }
    if (this.mode.freeRoam && this.player && !this.player.awakened) this.player.awaken = Math.min(100, this.player.awaken + dt * 15);
    this.updateCamera(dt);
    if (this.player) this.world.follow(this.player.pos); else if (this._actr) this.world.follow(this._actr);
    if (this.state === "play") this.ui.updateHud(dt);
    // screen flash
    const fl = $("#flash"); fl.style.opacity = this.save.flash ? this.fx.flash : this.fx.flash * 0.25; if (this.fx.flash > 0) fl.style.background = this.fx.flashColor;
    const imp = this.save.flash && this.fx.impactT > 0 && this.state === "play" ? 1 : this.timeStop > 0 && this.state === "play" ? 2 : 0;
    if (imp !== this._imp) { this._imp = imp; this.canvas.style.filter = imp === 1 ? "invert(1) grayscale(1) contrast(1.8)" : imp === 2 ? "saturate(0.25) contrast(1.15)" : ""; }
    this.drawSpeedLines(dt);
    if (this.distortPass) { const u = this.distortPass.uniforms; u.uAmt.value = this.fx.distort; u.uTime.value = this.time; this.distortPass.enabled = this.fx.distort > 0.01; }
    if (this.aoPass) { this.aoCam.copy(this.camera); this.aoCam.layers.set(0); }
    this.killcam.tick(dt);
    this.music.tick(dt);
    this.specHud();
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    this.modes.afterRender(); // photo mode: save the picture right after it's drawn
  }

  // anime speed lines when you're moving really fast
  drawSpeedLines(dt) {
    const P = this.player, cv = this.speedCv, g = this.speedCtx;
    let want = 0;
    if (P && this.state === "play") {
      const sp = P.vel.length(), a = P.action;
      if (P.flying) want = (sp - 45) / 70 + (P.warp || 0);
      if (a && ["meteor", "skyfall", "dash", "charge", "phantom", "slip", "drag"].includes(a.name)) want = Math.max(want, a.name === "dash" ? 0.35 : 0.8);
      if (P.style === "speedster" && !P.flying && P.momentum > 0.3) want = Math.max(want, (Math.hypot(P.vel.x, P.vel.z) - 30) / 45);
      if (P.tumble && sp > 50) want = Math.max(want, 0.5);
    }
    want = clamp(want, 0, 1);
    this.speedK += (want - this.speedK) * Math.min(1, dt * 8);
    const k = this.speedK;
    if (k < 0.02) { if (this._spOn) { g.clearRect(0, 0, cv.width, cv.height); this._spOn = false; } return; }
    this._spOn = true;
    const W = Math.round(innerWidth / 2), H = Math.round(innerHeight / 2), cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    g.clearRect(0, 0, W, H);
    const n = Math.round(30 + k * 50);
    g.fillStyle = "rgba(235,240,255," + (0.1 + k * 0.22) + ")";
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r0 = R * (0.55 + Math.random() * 0.3 - k * 0.15), w = (0.004 + Math.random() * 0.01) * (0.6 + k);
      g.beginPath(); g.moveTo(cx + Math.cos(a) * R * 1.1, cy + Math.sin(a) * R * 1.1); g.lineTo(cx + Math.cos(a - w) * r0, cy + Math.sin(a - w) * r0); g.lineTo(cx + Math.cos(a + w) * r0, cy + Math.sin(a + w) * r0); g.fill();
    }
  }

  renderAvatar(dt) {
    const av = this.preview; if (!av) return;
    this.avYaw += dt * 0.25;
    av.root.rotation.y = this.avYaw; av.blend(POSE.idle(av.time), Math.min(1, dt * 10)); av.update(dt, 0, 0);
    const w = innerWidth, wide = w > 760;
    this.avCam.position.set(0, 4.2, 22); this.avCam.lookAt(0, 3.1, 0);
    if (wide) this.avCam.setViewOffset(w, innerHeight, -w * 0.2, 0, w, innerHeight); else this.avCam.clearViewOffset();
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.avScene, this.avCam);
  }

  // keep fighters from standing inside each other
  separate() {
    const F = this.fighters;
    for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
      const a = F[i], b = F[j]; if (a.ko || b.ko || a.grabbedBy || b.grabbedBy) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, dy = Math.abs(b.pos.y - a.pos.y);
      const d = Math.hypot(dx, dz); if (d > 2.4 || dy > 4.5 || d < 1e-4) continue;
      const push = (2.4 - d) * 0.5, nx = dx / d, nz = dz / d;
      a.pos.x -= nx * push; a.pos.z -= nz * push; b.pos.x += nx * push; b.pos.z += nz * push;
    }
  }
}

const game = new Game();
window.__bg = game;
game.boot();
