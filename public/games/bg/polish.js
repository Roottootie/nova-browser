// Neon Battlegrounds — polish: controller support (play + menus) and colourblind mode.

// ================================================================ controller (standard gamepad layout)
// A jump · X / RT attack (M1) · B dash · Y awaken · LB / LT block · RB grab/throw · D-pad moves 1-4 (up 1, right 2, down 3, left 4)
// L3 walk/run · R3 lock-on · Back emotes · Start pause · left stick move · right stick camera
const MAP = { 0: "Space", 1: "KeyQ", 2: "M1", 3: "KeyG", 4: "KeyF", 5: "KeyV", 6: "KeyF", 7: "M1", 8: "KeyT", 10: "KeyR", 12: "Digit1", 13: "Digit3", 14: "Digit4", 15: "Digit2" };
const DZ = 0.2, dz = (v) => (Math.abs(v) < DZ ? 0 : (v - Math.sign(v) * DZ) / (1 - DZ));

export class Pad {
  constructor(g) {
    this.g = g; this.prev = []; this.navT = 0; this.on = false;
    addEventListener("gamepadconnected", (e) => { this.on = true; g.ui.toast(`🎮 Controller connected${e.gamepad && e.gamepad.id ? "" : ""}`, "#9fd8ff", 2); });
    addEventListener("gamepaddisconnected", () => { this.on = false; g.padStick = null; g.ui.toast("🎮 Controller disconnected", "#ff9f9f", 1.6); });
  }
  get gp() { let l = []; try { l = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return null; } for (const p of l || []) if (p && p.connected) return p; return null; } // (some pages aren't allowed to read controllers)
  poll(dt) {
    const gp = this.gp; if (!gp) { if (this.g.padStick) this.g.padStick = null; return; }
    const G = this.g, c = G.ctl, b = gp.buttons.map((x) => x && (x.pressed || x.value > 0.5)), was = this.prev; this.prev = b;
    const down = (i) => b[i] && !was[i];
    const playing = G.state === "play";
    if (down(9)) { if (playing) G.pause(); else if (G.state === "paused") G.resume(); }
    if (playing) {
      const P = G.player, sniping = !!(P && P.rev && P.snipe); if (sniping) c.rmb = !!b[6]; else if (was[6] && !b[6]) c.rmb = false; // Liberty's sniper: LT scopes in
      for (const k in MAP) { if (sniping && +k === 6) continue; const code = MAP[k]; if (down(k)) { c.pressed.add(code); c.keys.add(code); if (code === "M1") c.m1Held = true; } else if (!b[k] && was[k]) { c.keys.delete(code); if (code === "M1") c.m1Held = false; } }
      if (down(11)) G.toggleLock();
      const lx = dz(gp.axes[0] || 0), ly = dz(gp.axes[1] || 0), rx = dz(gp.axes[2] || 0), ry = dz(gp.axes[3] || 0);
      G.padStick = lx || ly ? { x: lx, y: ly } : null;
      if (rx || ry) G.turn(rx * Math.abs(rx) * dt * 1400, ry * Math.abs(ry) * dt * 900);
      return;
    }
    if (G.state === "replay" && G.killcam) { // replay viewer
      const kc = G.killcam; if (down(0)) kc.replayKey("Space"); if (down(1)) kc.replayKey("Escape"); if (down(14)) kc.replayKey("ArrowLeft"); if (down(15)) kc.replayKey("ArrowRight"); if (down(3)) kc.replayKey("KeyC");
      return;
    }
    this.menuNav(gp, b, was, dt);
  }
  // menus: D-pad / left stick to move between buttons, A to press, B to go back
  menuNav(gp, b, was, dt) {
    const down = (i) => b[i] && !was[i], ay = dz(gp.axes[1] || 0), ax = dz(gp.axes[0] || 0);
    this.navT -= dt;
    let dir = 0;
    if (down(12) || down(14)) dir = -1; else if (down(13) || down(15)) dir = 1;
    else if (this.navT <= 0 && (Math.abs(ay) > 0.6 || Math.abs(ax) > 0.6)) { dir = (Math.abs(ay) > Math.abs(ax) ? ay : ax) > 0 ? 1 : -1; this.navT = 0.22; }
    const dlg = document.getElementById("storyDlg"), root = dlg && !dlg.hidden ? dlg : document.getElementById(this.g.ui.cur || ""); if (!root || root.hidden) return;
    if (root.id === "storyDlg") { if (down(0)) root.click(); return; }
    const btns = [...root.querySelectorAll("button:not([disabled]), [data-go], select, input")].filter((x) => x.offsetParent !== null && !x.hidden);
    if (!btns.length) return;
    let i = btns.indexOf(document.activeElement);
    if (dir) { i = i < 0 ? 0 : (i + dir + btns.length) % btns.length; btns[i].focus(); btns[i].scrollIntoView({ block: "nearest" }); this.g.sfx && this.g.sfx.play("click"); }
    if (down(0) && i >= 0) btns[i].click();
    if (down(1)) { const back = root.querySelector('[data-go="back"], [data-go="menu"], [data-a="resume"]'); if (back) back.click(); }
  }
}

// ================================================================ colourblind mode
// Daltonization: colours that are hard to tell apart are shifted into ones that are easier to see.
// (One colour matrix per type; applied to the whole game with an SVG filter.)
export const CB_MODES = [["off", "Off"], ["protan", "Red-weak (protan)"], ["deutan", "Green-weak (deutan)"], ["tritan", "Blue-weak (tritan)"]];
const CB = {
  protan: "1.0000 0.0000 0.0000 0 0 0.4789 0.4769 0.0442 0 0 0.5973 -0.6887 1.0914 0 0 0 0 0 1 0",
  deutan: "1.0000 0.0000 0.0000 0 0 0.1628 0.7250 0.1122 0 0 0.4547 -0.6454 1.1907 0 0 0 0 0 1 0",
  tritan: "0.7412 -0.4072 0.6660 0 0 0.0751 0.5852 0.3397 0 0 0.0000 0.0000 1.0000 0 0 0 0 0 1 0",
};
export function applyColourblind(mode) {
  if (!document.getElementById("cbFilters")) {
    const d = document.createElement("div"); d.id = "cbFilters"; d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    d.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(CB).map(([k, m]) => `<filter id="cb-${k}" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="${m}"/></filter>`).join("")}</defs></svg>`;
    document.body.appendChild(d);
  }
  document.documentElement.style.filter = CB[mode] ? `url(#cb-${mode})` : "";
}
