// Asset paths can be swapped for embedded copies (used by the standalone single-file build).
export const asset = (p) => (typeof window !== "undefined" && window.__BG_ASSETS && window.__BG_ASSETS[p]) || p;

// Neon Battlegrounds — static data: fighting styles, graphics presets, avatar options.

export const GRAPHICS = {
  // terrain = cells per vertex (lower = more detailed mountains), detail = extra surface noise
  low:    { label: "Low",    map: "map_low", terrain: 3,   detail: 0, flat: true,  scale: 0.7,  ss: 1,   bloom: false, shadows: 0,    shadowArea: 70,  particles: 0.4, fog: 3600, aa: false, light: false, distort: false, rays: false, ao: false, msaa: 0, smaa: false, stars: 500,  props: 70 },
  medium: { label: "Medium", map: "map_low", terrain: 2,   detail: 0, flat: true,  scale: 1.0,  ss: 1,   bloom: true,  shadows: 0,    shadowArea: 70,  particles: 0.7, fog: 4200, aa: false, light: false, distort: false, rays: false, ao: false, msaa: 0, smaa: false, stars: 1000, props: 120 },
  high:   { label: "High",   map: "map_low", terrain: 1,   detail: 1, flat: false, scale: 1.25, ss: 1,   bloom: true,  shadows: 2048, shadowArea: 80,  particles: 1.0, fog: 4800, aa: true,  light: true,  distort: false, rays: false, ao: false, msaa: 0, smaa: true,  stars: 1800, props: 180 },
  ultra:  { label: "Ultra",  map: "map_low", terrain: 0.5, detail: 1, flat: false, scale: 2.0,  ss: 1,   bloom: true,  shadows: 4096, shadowArea: 110, particles: 1.4, fog: 5600, aa: true,  light: true,  distort: true,  rays: true,  ao: false, msaa: 4, smaa: false, stars: 3000, props: 240 },
  insane: { label: "Insane", map: "map_low", terrain: 1 / 3, detail: 2, flat: false, scale: 3.0, ss: 1.5, bloom: true, shadows: 4096, shadowArea: 150, particles: 2.0, fog: 6500, aa: true,  light: true,  distort: true,  rays: true,  ao: true,  msaa: 4, smaa: false, stars: 6000, props: 320 },
};

// key names shown in the HUD for moves 1-4
export const STYLES = {
  powerhouse: {
    name: "Powerhouse", color: "#ff3b4e", glow: 0xff2b3e, tag: "Raw strength. Flies. Hits like a falling star.",
    passive: "Double-tap Space to fly. Space / Ctrl to rise and sink. Every big hit craters the ground.",
    moves: [
      { id: "meteor",  name: "Meteor Punch",  cd: 7,  desc: "Rocket forward and punch through anything. Huge knockback, craters walls." },
      { id: "sky",     name: "Skybreaker",    cd: 12, desc: "Grab, carry them into the sky, then spike them into the ground." },
      { id: "clap",    name: "Thunderclap",   cd: 9,  desc: "A clap so hard it sends a shockwave cone in front of you." },
      { id: "toss",    name: "Planet Toss",   cd: 14, desc: "Grab and throw them clean across the map." },
    ],
    awaken: { name: "Unbound", ult: "Skyfall Drop", desc: "Red aura, faster flight, +30% damage. Ult: fly up and dive into a map-shaking crater." },
  },
  brawler: {
    name: "Brawler", color: "#2fd8ff", glow: 0x2fd8ff, tag: "Fast hands, clean combos, never backs down.",
    passive: "M1 combos are faster and the 4th hit always breaks guard.",
    moves: [
      { id: "rush",    name: "Rush Combo",      cd: 7,  desc: "A blur of punches, ending with a launcher hook." },
      { id: "upper",   name: "Rising Uppercut", cd: 8,  desc: "Launch them straight up and jump after them." },
      { id: "charge",  name: "Shoulder Charge", cd: 9,  desc: "Tackle forward. Breaks blocks and carries them." },
      { id: "counter", name: "Counter Stance",  cd: 11, desc: "Brace for 1 second. If they hit you, you hit back twice as hard." },
    ],
    awaken: { name: "Second Wind", ult: "Final Round", desc: "Heal 25, faster attacks. Ult: an unstoppable 12-hit finisher." },
  },
  berserker: {
    name: "Berserker", color: "#ff5ab8", glow: 0xff3fa4, tag: "Gets scarier the more you hurt them.",
    passive: "Deals more damage the lower your health is (up to +50%).",
    moves: [
      { id: "slam",    name: "Rampage Slam", cd: 8,  desc: "Leap high and smash the ground. Bigger crater from higher up." },
      { id: "spin",    name: "Savage Spin",  cd: 8,  desc: "Spin like a blender, hitting everyone around you." },
      { id: "frenzy",  name: "Frenzy Grab",  cd: 12, desc: "Grab, pummel, then hurl them away." },
      { id: "roar",    name: "War Cry",      cd: 14, desc: "Roar that stuns nearby fighters and boosts your damage." },
    ],
    awaken: { name: "Unchained", ult: "Cataclysm", desc: "Hits heal you and M1s can't stagger you. Ult: five slams in a row." },
  },
  shadow: {
    name: "Shadow", color: "#a26bff", glow: 0x8a4bff, tag: "Now you see me. Now you're on the ground.",
    passive: "Dashes are longer and leave an afterimage.",
    moves: [
      { id: "step",    name: "Shadow Step",      cd: 6,  desc: "Teleport behind the nearest enemy and kick." },
      { id: "phantom", name: "Phantom Barrage",  cd: 10, desc: "Afterimages slash through everyone in a line." },
      { id: "snare",   name: "Void Snare",       cd: 10, desc: "Throw a vortex that pulls enemies in, then bursts." },
      { id: "veil",    name: "Night Veil",       cd: 13, desc: "Go invisible for 3 seconds. Your next hit is a critical." },
    ],
    awaken: { name: "Eclipse", ult: "Thousand Cuts", desc: "Shadow clones copy your M1s. Ult: slash everyone near you from every angle." },
  },
  speedster: {
    name: "Speedster", color: "#ffd23b", glow: 0xffc21a, tag: "Too fast to hit. Too fast to see.",
    passive: "Runs at blinding speed and builds Momentum the longer you sprint. At full Momentum you can run straight up mountains.",
    moves: [
      { id: "blur",    name: "Blur Barrage",  cd: 7,  desc: "Zip around them, hitting from every side (blocking won't save them), then launch them up." },
      { id: "slip",    name: "Slipstream",    cd: 8,  desc: "Streak forward leaving a lightning trail. Everyone you passed gets struck a moment later." },
      { id: "cyclone", name: "Cyclone Lap",   cd: 11, desc: "Run circles so fast you make a tornado that sucks enemies in and throws them skyward." },
      { id: "drag",    name: "Friction Burn", cd: 13, desc: "Grab them and drag them across the ground at full speed, digging a trench, then fling them." },
    ],
    awaken: { name: "Overdrive", ult: "Frozen Second", desc: "Even faster, cooldowns recharge 50% faster and dashes barely cool down. Ult: freeze time for everyone near you, hit them a few dozen times, then let time restart." },
  },
  astral: {
    name: "Astral", color: "#8f9bff", glow: 0x7c88ff, tag: "The stars answer when called.",
    passive: "Starstep: start blocking right as a hit lands and you warp behind the attacker instead of taking it.",
    moves: [
      { id: "gwell",    name: "Gravity Well", cd: 9,  desc: "Throw a tiny black hole. It drags everyone nearby into it, then collapses and launches them." },
      { id: "starfall", name: "Starfall",     cd: 11, desc: "Call four meteors down from orbit onto your target." },
      { id: "orbit",    name: "Orbit Toss",   cd: 12, desc: "Lift someone with your mind, swing them around you twice, then hurl them." },
      { id: "warp",     name: "Warp Gate",    cd: 8,  desc: "Open a portal, step through to a spot up to 30 studs away and blast everyone where you land." },
    ],
    awaken: { name: "Starborn", ult: "Supernova", desc: "Cooldowns recharge 30% faster. Ult: rise up, swell into a star that pulls everyone in, then explode." },
  },
};
export const STYLE_IDS = Object.keys(STYLES);

// Ascensions: a stronger form of each style, unlocked by finishing its task (KO tasks count in Play vs Bots and Online).
export const ASCENSIONS = {
  powerhouse: {
    name: "Sovereign", color: "#ff3046", glow: 0xff1f38, aura: 0xffc040, tag: "The strongest thing in the sky. Untouchable, unstoppable.",
    passive: "Flies 50% faster with a far stronger boost, takes 25% less damage, and every M1 finisher craters the ground.",
    moves: [
      { id: "lariat",  name: "Comet Lariat",  cd: 7,  desc: "Rocket forward, catch the first person you hit and carry them straight through mountains before spiking them." },
      { id: "orbital", name: "Orbital Drop",  cd: 13, desc: "Grab them, rocket hundreds of feet up, then dive back down together into a huge crater." },
      { id: "gravity", name: "Gravity Crush", cd: 10, desc: "Punch the ground so hard it drags everyone nearby toward you, then a shockwave blasts them away." },
      { id: "fists",   name: "Hundred Fists", cd: 9,  desc: "Drive them backward with a storm of punches, then send them across the map." },
    ],
    awaken: { name: "Unbound", ult: "Worldbreaker", desc: "Same Unbound boost. Ult: fly to the edge of the sky and dive into a crater big enough to erase mountains." },
    task: [{ k: "space", n: 1, l: "Fly all the way into space" }, { k: "ko", n: 10, l: "KO 10 fighters as Powerhouse" }],
  },
  brawler: {
    name: "Champion", color: "#3dffc8", glow: 0x2dffc0, aura: 0x9ffff0, tag: "Undefeated. Every punch is a title shot.",
    passive: "M1s are even faster, every combo finisher fires a second shockwave, and blocking barely slows you down.",
    moves: [
      { id: "jet",       name: "Jet Uppercut",   cd: 8,  desc: "Launch them sky-high, follow them up and axe-kick them back into the ground." },
      { id: "hurricane", name: "Hurricane Kick", cd: 8,  desc: "Spin forward like a drill, hitting over and over, then kick them away." },
      { id: "cross",     name: "Impact Cross",   cd: 10, desc: "A straight punch so hard the air explodes in a cone. Breaks guards." },
      { id: "parry",     name: "Perfect Parry",  cd: 9,  desc: "Half-second parry. If they hit you, they freeze and eat a 7-hit combo." },
    ],
    awaken: { name: "Second Wind", ult: "Title Fight", desc: "Same heal and speed. Ult: trap them in a ring and land 18 hits, ending with a skyward knockout." },
    task: [{ k: "combo", n: 1, l: "Land a 20-hit combo" }, { k: "ko", n: 10, l: "KO 10 fighters as Brawler" }],
  },
  berserker: {
    name: "Apex", color: "#ff2a55", glow: 0xff1040, aura: 0xff4060, tag: "Top of the food chain. Hunts, pins, devours.",
    passive: "Every hit heals you, damage grows up to +70% as your health drops, and you move 20% faster.",
    moves: [
      { id: "pounce", name: "Pounce",        cd: 7,  desc: "Leap onto them, pin them down and maul them, then kick them away." },
      { id: "split",  name: "Earthsplitter", cd: 10, desc: "Slam the ground and rip a fissure forward that launches everyone in its path." },
      { id: "whirl",  name: "Blood Whirl",   cd: 9,  desc: "A moving red tornado that drags people in, then bursts." },
      { id: "rend",   name: "Rending Slam",  cd: 13, desc: "Grab them and smash them into the ground left, right, left, then hurl them." },
    ],
    awaken: { name: "Unchained", ult: "Extinction", desc: "Same lifesteal and armor. Ult: a sky-high leap into a slam that splits the ground in every direction." },
    task: [{ k: "lowko", n: 3, l: "KO 3 fighters while under 30% health" }, { k: "ko", n: 10, l: "KO 10 fighters as Berserker" }],
  },
  shadow: {
    name: "Wraith", color: "#5dffa8", glow: 0x3dff90, aura: 0x2a8a5a, tag: "Already behind you. Always was.",
    passive: "Stand still for a moment to turn invisible, and your dash is an instant blink.",
    moves: [
      { id: "chain",  name: "Blink Chain",    cd: 8,  desc: "Teleport-strike up to 3 enemies in a row (or one enemy 3 times)." },
      { id: "legion", name: "Phantom Legion", cd: 11, desc: "Send 4 ghost clones flying at the nearest enemies." },
      { id: "abyss",  name: "Abyss Gate",     cd: 12, desc: "Open a pool of darkness that slows and drains anyone inside. You're invisible in it." },
      { id: "mark",   name: "Reaper's Mark",  cd: 10, desc: "Mark someone. After 2.5 seconds it detonates, stronger the more you hurt them." },
    ],
    awaken: { name: "Eclipse", ult: "Eternal Night", desc: "Same clone hits. Ult: the world goes dark, you vanish and every hit is a critical for 6 seconds." },
    task: [{ k: "back", n: 25, l: "Hit enemies from behind 25 times" }, { k: "ko", n: 10, l: "KO 10 fighters as Shadow" }],
  },
  speedster: {
    name: "Tempest", color: "#6ad0ff", glow: 0x4ac0ff, aura: 0xbfeaff, tag: "A storm with legs.",
    passive: "Momentum builds twice as fast and tops out 25% higher, and running past enemies at full speed zaps them.",
    moves: [
      { id: "lance",    name: "Thunder Lance",    cd: 7,  desc: "Hurl a spear of lightning that pierces everyone in a long line." },
      { id: "swarm",    name: "Afterimage Swarm", cd: 10, desc: "Six afterimages of you strike from every direction while you stand still." },
      { id: "storm",    name: "Storm Lap",        cd: 12, desc: "Run a huge circle, then call lightning down on everyone inside it." },
      { id: "lightpunch", name: "Lightspeed Punch", cd: 14, desc: "Back up, then hit them at the speed of light. Sends them across the map." },
    ],
    awaken: { name: "Overdrive", ult: "Zero Second", desc: "Same Overdrive. Ult: stop time for everyone on the map and hit them 40 times." },
    task: [{ k: "run", n: 15000, l: "Run 15,000 studs at full Momentum" }, { k: "ko", n: 10, l: "KO 10 fighters as Speedster" }],
  },
};
// the full style definition for a fighter (ascended or not)
export function styleDef(id, asc) { const b = STYLES[id]; return asc && ASCENSIONS[id] ? Object.assign({}, b, ASCENSIONS[id], { base: b, asc: true }) : b; }

export const AV = {
  skins: ["#ffd7b5", "#f1c27d", "#e0ac69", "#c68642", "#a5694f", "#8d5524", "#5c3a21", "#3b2219", "#f4e04d", "#9ad3ff", "#b3f2c2", "#d9b8ff"],
  colors: ["#ff3b4e", "#ff8a2b", "#ffd23b", "#47e06e", "#2fd8ff", "#3b6bff", "#a26bff", "#ff5ab8", "#ffffff", "#9aa3b5", "#3a3f4d", "#14161c", "#7a4a2b", "#1e7a4a", "#1d2f6e", "#6e1d2f"],
  faces: ["smile", "grin", "focus", "shades", "angry", "happy", "smirk", "visor"],
  hairs: ["none", "spiky", "buzz", "long", "ponytail", "mohawk", "puff", "cap", "beanie"],
  shirts: ["tee", "stripe", "split", "hoodie", "jacket", "tank", "gi"],
  accs: ["none", "scarf", "cape", "headband", "horns", "halo", "backpack", "goggles"],
  builds: ["classic", "slim", "buff"],
};

export const DEFAULT_AVATAR = {
  name: "", build: "classic", skin: "#f1c27d", face: "focus", hair: "spiky", hairColor: "#14161c",
  shirt: "hoodie", shirtColor: "#3b6bff", shirt2: "#ffffff", pants: "#14161c", shoes: "#ffffff",
  acc: "scarf", accColor: "#ff3b4e", neon: "#2fd8ff",
};

export function randomAvatar(seed) {
  let s = seed >>> 0 || (Math.random() * 1e9) >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = (a) => a[Math.floor(r() * a.length)];
  return {
    name: "", build: p(AV.builds), skin: p(AV.skins.slice(0, 8)), face: p(AV.faces), hair: p(AV.hairs), hairColor: p(AV.colors),
    shirt: p(AV.shirts), shirtColor: p(AV.colors), shirt2: p(AV.colors), pants: p(AV.colors), shoes: p(AV.colors),
    acc: p(AV.accs), accColor: p(AV.colors), neon: p(AV.colors.slice(0, 8)),
  };
}

export const BOT_NAMES = ["Vex", "Kairo", "Juno", "Rook", "Mika", "Dax", "Nova", "Zed", "Lumi", "Bolt", "Ash", "Kit", "Rex", "Ivy", "Orin", "Pax", "Sora", "Tav"];

export const DIFFICULTY = {
  easy:   { react: 0.55, block: 0.15, aggro: 0.45, moves: 0.25, dmg: 0.7, dash: 0.1 },
  normal: { react: 0.32, block: 0.35, aggro: 0.7,  moves: 0.55, dmg: 0.9, dash: 0.25 },
  hard:   { react: 0.16, block: 0.6,  aggro: 0.9,  moves: 0.85, dmg: 1.0, dash: 0.45 },
};

export const CREDITS = [
  ["Map: “Bloom Light and Mountain”", "by Nurfaamk Cyform — CC BY 4.0 (simplified and compressed for the graphics modes)"],
  ["Pixel effects: VFX Free Pack", "by CodeManu — codemanu.itch.io/vfx-free-pack"],
  ["Particles: Particle Pack", "by Kenney — kenney.nl (CC0)"],
  ["Galaxy: “Need some space?”", "by Loïc Norgeot — CC BY 4.0 (sketchfab.com/norgeotloic)"],
  ["Earth: “Realistic Earth 8K”", "by Shady Tex — CC BY 4.0 (sketchfab.com/ShadyTex4u)"],
  ["Moon: “Moon”", "by Nestaeric — CC BY 4.0 (sketchfab.com/Nestaeric)"],
  ["Black hole: “Black Hole”", "by Nestaeric — CC BY 4.0 (sketchfab.com/Nestaeric)"],
  ["3D engine: three.js", "MIT License"],
  ["Avatars, fighting styles, moves, aura and sounds", "made for Nova OS"],
];
