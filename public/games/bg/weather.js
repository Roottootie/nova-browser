// Neon Battlegrounds: weather events in ordinary matches vs bots. Every minute or so one of these rolls in for 15 seconds:
// Meteor Shower (warning circles, then rocks crash down), Solar Flare (everyone hits 25% harder),
// Nebula Fog (a thick purple fog you can barely see through) and Drift (low gravity).
import * as THREE from "three";
import { temp } from "./asc3.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const EVENTS = [
  { id: "meteor", name: "Meteor Shower", col: "#ff6a3b", tip: "watch for the red circles!" },
  { id: "flare", name: "Solar Flare", col: "#ffb03b", tip: "everyone hits 25% harder" },
  { id: "fog", name: "Nebula Fog", col: "#b45bff", tip: "you can barely see" },
  { id: "drift", name: "Drift", col: "#9fd8ff", tip: "low gravity" },
];
const OK = ["ffa", "koth", "lfs", "ctf", "mirror", "ladder", "team"];

export class Weather {
  constructor(g) { this.g = g; this.ev = null; this.next = 0; this.fogC = new THREE.Color(0x3a1460); }
  start(kind, M) {
    this.stop(); const s = this.g.save;
    this.on = s.weather !== false && !M.online && !M.training && !M.story && !M.raid && !M.survival && !M.tourney && !M.planet && (OK.includes(kind) || (!M.more && !kind));
    this.next = 40 + Math.random() * 25;
  }
  stop() { const g = this.g; if (this.ev) this.end(); this.on = false; g.dmgAll = 1; }
  tick(dt) {
    const g = this.g; if (!this.on || g.state !== "play") return;
    if (!this.ev) { this.next -= dt; if (this.next <= 0) this.begin(); return; }
    const E = this.ev; E.t -= dt;
    if (E.id === "meteor") { E.n = (E.n || 0) - dt; if (E.n <= 0) { E.n = 0.45; this.meteor(); } }
    if (E.t <= 0) this.end();
  }
  begin(id) {
    const g = this.g, list = EVENTS.filter((e) => e.id !== this.last), E = id ? EVENTS.find((e) => e.id === id) : list[(Math.random() * list.length) | 0];
    this.ev = { ...E, t: 15 }; this.last = E.id;
    g.ui.toast(`🌦 ${E.name}: ${E.tip}`, E.col, 2.8); g.sfx.play("awaken"); g.fx.flash = 0.3; g.fx.flashColor = E.col;
    if (E.id === "flare") g.dmgAll = 1.25;
    if (E.id === "drift") g.gravMul = 0.35;
  }
  end() {
    const g = this.g, E = this.ev; this.ev = null; this.next = 50 + Math.random() * 30; if (!E) return;
    if (E.id === "flare") g.dmgAll = 1;
    if (E.id === "drift") g.gravMul = 1;
    if (g.state === "play") g.ui.toast(`${E.name} is over`, "#cfd8ff", 1.4);
  }
  // runs after the sky/space update, so it can override the fog for Nebula Fog and tint the light for Solar Flare
  haze(o) {
    let el = this.hazeEl; if (!el && o <= 0) return;
    if (!el) { el = this.hazeEl = document.createElement("div"); el.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:4;background:radial-gradient(ellipse at 50% 55%, rgba(90,30,140,0) 0%, rgba(70,20,120,.55) 45%, rgba(40,8,80,.95) 100%);opacity:0;transition:opacity .2s"; document.body.appendChild(el); }
    el.style.opacity = o.toFixed(2);
  }
  post() {
    const g = this.g, E = this.ev; this.haze(E && E.id === "fog" && g.state === "play" ? Math.min(1, (15 - E.t) / 1.5, E.t / 1.5) : 0); if (!E || !g.scene.fog) return;
    const k = Math.min(1, (15 - E.t) / 1.5, E.t / 1.5);
    if (E.id === "fog") { const F = g.scene.fog; F.near = THREE.MathUtils.lerp(F.near, 4, k); F.far = THREE.MathUtils.lerp(F.far, 46, k); F.color.lerp(this.fogC, k * 0.9); }
    if (E.id === "flare" && Math.random() < 0.02) { g.fx.flash = Math.max(g.fx.flash, 0.12); g.fx.flashColor = "#ffb03b"; }
  }
  meteor() {
    const G = this.g, live = G.fighters.filter((f) => !f.ko); if (!live.length) return;
    const t = live[(Math.random() * live.length) | 0], p = t.pos.clone().add(V((Math.random() - 0.5) * 18, 0, (Math.random() - 0.5) * 18)); p.y = G.world.height(p.x, p.z);
    const warn = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.4, 32), new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    warn.rotation.x = -Math.PI / 2; warn.position.copy(p).setY(p.y + 0.15);
    temp(G, warn, 0.9, (u) => { warn.scale.setScalar(1.4 - u * 0.4); warn.material.opacity = 0.4 + u * 0.5; });
    setTimeout(() => {
      if (G.state !== "play" || !this.ev || this.ev.id !== "meteor") return;
      const top = p.clone().add(V(8, 60, 4)), c = p.clone().setY(p.y + 1);
      G.fx.bolt(top, c, { color: 0xff6a3b, width: 1.2, dur: 0.25, segs: 2, jag: 0 }); G.fx.flip("explosion2", c, { size: 9, tint: 0xff6a3b }); G.sfx3("boom", c); G.fx.shake = Math.max(G.fx.shake, 0.3);
      for (const f of G.fighters) if (!f.ko && !f.remote && f.pos.distanceTo(p) < 4.6) { f.takeRaw(8, null); const o = V(f.pos.x - p.x, 0, f.pos.z - p.z); if (o.lengthSq() < 0.01) o.set(1, 0, 0); o.normalize().multiplyScalar(18); f.vel.set(o.x, 22, o.z); f.stun = Math.max(f.stun, 0.5); }
    }, 900);
  }
}
