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
  tectonic: {
    name: "Tectonic", color: "#d09a5a", glow: 0xc08850, tag: "The ground is a weapon. So are the mountains.",
    passive: "Bedrock: while standing on the ground you take 15% less damage and get knocked back 40% less.",
    moves: [
      { id: "boulder", name: "Boulder Toss",  cd: 7,  desc: "Rip a boulder out of the ground and hurl it. It explodes into rubble where it lands." },
      { id: "spikes",  name: "Stone Spikes",  cd: 9,  desc: "A line of rock spikes bursts out of the ground ahead and launches anyone on top." },
      { id: "quake",   name: "Earthquake",    cd: 11, desc: "Jump and slam the ground. Everyone standing on the ground nearby gets thrown and stunned (fliers are safe)." },
      { id: "rwall",   name: "Rock Wall",     cd: 10, desc: "Raise a real wall of rock out of the terrain in front of you. It blocks people and shots, and launches anyone it rises under." },
    ],
    awaken: { name: "Mountain Heart", ult: "Continental Drift", desc: "Stone armor: take 35% less damage and shrug off light hits. Ult: rise up holding a slab of the world, then hurl it down." },
  },
  frostbite: {
    name: "Frostbite", color: "#dff6ff", glow: 0xbfe8ff, tag: "Slow them down. Freeze them solid. Break them.",
    passive: "Frostbite: every hit chills (45% slower for 1.5s). Hitting a frozen enemy shatters the ice for +50% damage.",
    moves: [
      { id: "shards",  name: "Ice Shards",  cd: 6,  desc: "Fire a fan of five ice shards that chill whoever they hit." },
      { id: "fnova",   name: "Frost Nova",  cd: 11, desc: "A burst of cold that freezes everyone close to you solid." },
      { id: "islide",  name: "Ice Slide",   cd: 8,  desc: "Slide forward on a trail of ice. Anyone you pass is launched; anyone who walks on the trail is chilled." },
      { id: "shatter", name: "Shatter",     cd: 9,  desc: "A heavy palm strike. Frozen enemies shatter for big damage; anyone else gets frozen." },
    ],
    awaken: { name: "Winter's Heart", ult: "Absolute Zero", desc: "Chills last longer and every third hit on a chilled enemy freezes them. Ult: a blizzard freezes everyone around you, then shatters them all." },
  },
  deadeye: {
    name: "Deadeye", color: "#ff8c3a", glow: 0xff7a20, tag: "Never misses. Never gets close.",
    passive: "Steady Aim: shots hit up to 40% harder the farther away the target is.",
    moves: [
      { id: "qdraw", name: "Quick Draw",    cd: 5,  desc: "Fire three quick shots at your target." },
      { id: "snipe", name: "Charged Shot",  cd: 10, desc: "Aim, charge, then one huge shot that goes through everyone in a line and breaks guards." },
      { id: "roll",  name: "Dodge Roll",    cd: 6,  desc: "Roll out of danger (you can't be hit mid-roll), then fire a shot." },
      { id: "smoke", name: "Smoke Bomb",    cd: 12, desc: "Vanish in a cloud of smoke for 3.5 seconds. Your next hit crits." },
    ],
    awaken: { name: "Dead Calm", ult: "Final Showdown", desc: "Shots go through everyone and cooldowns recharge 30% faster. Ult: lock onto every enemy in sight, then shoot them all." },
  },
  ordinary: {
    name: "Ordinary", color: "#f2f2f2", glow: 0xffffff, tag: "Looks like a regular person. Is not.",
    passive: "Limit Broken: everything you hit flies 50% farther, and 1 in 8 hits is an accidental full-power crit (x2.5).",
    moves: [
      { id: "jpunch", name: "Just a Punch", cd: 9,  desc: "One punch. The wind behind it hits everyone in a line and gouges the ground." },
      { id: "jabs",   name: "Rapid Jabs",   cd: 7,  desc: "So many punches they leave afterimages, then one that sends them flying." },
      { id: "bjump",  name: "Big Jump",     cd: 9,  desc: "Jump halfway across the map at your target and land like a meteor." },
      { id: "swat",   name: "Swat",         cd: 8,  desc: "Catch whatever they throw at you, then flick them away." },
    ],
    awaken: { name: "Getting Serious", ult: "All-Out Punch", desc: "Every punch hits 25% harder and cooldowns recharge 30% faster. Ult: one punch that splits the clouds and carves a canyon through the mountains." },
  },
  weaver: {
    name: "Weaver", color: "#e04dff", glow: 0xd040ff, tag: "Swing, stick, and never touch the ground.",
    passive: "Wall Crawler: climb walls and mountains at any speed. Snared enemies can barely move and can't jump.",
    moves: [
      { id: "swing",  name: "Line Swing",  cd: 3.5, desc: "Shoot an energy line up ahead and swing through the air, kicking anyone in the way." },
      { id: "snare",  name: "Snare Shot",  cd: 7,   desc: "Three sticky shots that pin whoever they hit in place." },
      { id: "yank",   name: "Yank",        cd: 9,   desc: "Line onto someone, pull them in and kick them away. Nobody there? Zip forward instead." },
      { id: "wburst", name: "Web Burst",   cd: 11,  desc: "A burst of web all around you that snares everyone close." },
    ],
    awaken: { name: "Silk Storm", ult: "Cocoon Barrage", desc: "Every hit snares for a moment and cooldowns recharge 30% faster. Ult: wrap everyone nearby in silk, then reel them in and slam them down." },
  },  gravity: {
    name: "Gravity Warden", color: "#8f7bff", glow: 0x5a3cff, aura: 0xb9a8ff, tag: "Everything falls toward you.",
    passive: "Heavy Hand: your hits drag people toward you, so they can't get away.",
    moves: [
      { id: "gw_well", name: "Pull Well", cd: 7, desc: "Open a gravity well that drags everyone in, then implodes." },
      { id: "gw_orbit", name: "Orbit Throw", cd: 8, desc: "Grab someone, swing them around you, and fling them." },
      { id: "gw_float", name: "Weightless", cd: 9, desc: "Everyone close floats up helplessly." },
      { id: "gw_crush", name: "Crush", cd: 8, desc: "Slam everyone nearby into the ground (much harder if they're in the air)." },
    ],
    awaken: { name: "Singularity", ult: "Event Horizon", desc: "Gravity moves. Ult: a black hole opens and everything spirals into it before it bursts." },
  },
  tide: {
    name: "Tidecaller", color: "#2fb8ff", glow: 0x0a6aff, aura: 0x7ae8ff, tag: "The ocean fights for you.",
    passive: "Soaked: your hits leave people wet for 3s. Wet fighters are slower, and your hits on them land 15% harder.",
    moves: [
      { id: "td_riptide", name: "Riptide Dash", cd: 7, desc: "Ride a wave forward, crashing through everyone in the way." },
      { id: "td_bubble", name: "Bubble Prison", cd: 8, desc: "Shoot a bubble that traps whoever it hits, then pops." },
      { id: "td_geyser", name: "Geyser Launch", cd: 9, desc: "Geysers burst up under your enemies." },
      { id: "td_whirl", name: "Whirlpool", cd: 9, desc: "A whirlpool around you that pulls in and spins everyone close." },
    ],
    awaken: { name: "High Tide", ult: "Leviathan Wave", desc: "Water moves. Ult: a giant wave sweeps across the arena and carries everyone with it." },
  },
  blade: {
    name: "Blade Dancer", color: "#ff6ad5", glow: 0xff2a9d, aura: 0xffb3e8, tag: "Never stop moving.",
    passive: "Flow: keep landing hits to build Flow (up to 5). Each stack = +6% damage and +4% speed. Stop hitting and it fades.",
    moves: [
      { id: "bd_crescent", name: "Crescent Slash", cd: 5, desc: "Lunge in with a wide slash." },
      { id: "bd_thousand", name: "Thousand Cuts", cd: 8, desc: "Dart around them, slashing from every side." },
      { id: "bd_tornado", name: "Blade Tornado", cd: 8, desc: "Spin forward as a tornado of blades." },
      { id: "bd_after", name: "Afterimage Step", cd: 7, desc: "Blink behind them and strike. Your afterimage bursts a moment later." },
    ],
    awaken: { name: "Crescendo", ult: "Final Flourish", desc: "Blade moves. Ult: dash through up to six enemies, then every slash lands at once." },
  },
  mech: {
    name: "Mech Pilot", color: "#ffb020", glow: 0xff7a00, aura: 0xffd480, tag: "Built, not born.",
    passive: "Plated: takes 12% less damage. E: Overclock (5s of double-speed cooldowns and faster running).",
    moves: [
      { id: "mc_rocket", name: "Rocket Fist", cd: 6, desc: "Launch your fist as a rocket that explodes on impact." },
      { id: "mc_laser", name: "Laser Sweep", cd: 8, desc: "Sweep a laser across everything in front of you." },
      { id: "mc_missiles", name: "Missile Swarm", cd: 9, desc: "Eight homing missiles." },
      { id: "mc_thruster", name: "Thruster Dash", cd: 7, desc: "Blast forward on rocket thrusters, ramming everyone in the way." },
    ],
    awaken: { name: "Combat Mode", ult: "Titan Mode", desc: "Weapon systems online. Ult: suit up into a giant mech for 10 seconds: hit harder, take half damage, and a shoulder cannon fires on its own." },
  },
  verdant: {
    name: "Verdant", color: "#5be37d", glow: 0x1fa84a, aura: 0xb8ffb0, tag: "The wild grows with you.",
    passive: "Photosynthesis: heal slowly while on the ground and out of the fight for 2s. Your hits sometimes root people in vines.",
    moves: [
      { id: "vd_whip", name: "Vine Whip", cd: 6, desc: "Lash them with a vine and yank them to you." },
      { id: "vd_thorns", name: "Thorn Wall", cd: 9, desc: "A wall of thorns bursts up in front of you. Touching it hurts." },
      { id: "vd_spores", name: "Spore Cloud", cd: 9, desc: "A cloud of spores that slows and poisons." },
      { id: "vd_bloom", name: "Healing Bloom", cd: 12, desc: "A flower blooms at your feet: heals you while you stay on it and blasts enemies with petals." },
    ],
    awaken: { name: "Overgrowth", ult: "World Tree", desc: "Nature moves. Ult: a giant tree erupts, roots everyone, and its branches smash them. You heal 30%." },
  },
  chrono: {
    name: "Chronomancer", color: "#ffe066", glow: 0xd4a000, aura: 0xfff3b0, tag: "You always have more time than them.",
    passive: "Borrowed Time: your moves recharge 15% faster.",
    moves: [
      { id: "ch_slow", name: "Slow Field", cd: 10, desc: "A dome where time crawls for everyone but you." },
      { id: "ch_skip", name: "Time Skip", cd: 6, desc: "Skip ahead in time to right next to them, and strike." },
      { id: "ch_echo", name: "Echo", cd: 9, desc: "Do your last move again, right now." },
      { id: "ch_age", name: "Age", cd: 9, desc: "A bolt of time: every move they have takes 4s longer to come back." },
    ],
    awaken: { name: "Timeless", ult: "Stopwatch", desc: "Time moves. Ult: everyone close freezes for 4 seconds while you hit them from every side." },
  },
  magma: {
    name: "Magma Golem", color: "#ff5a1f", glow: 0xd42a00, aura: 0xffa060, tag: "Slow. Unstoppable. On fire.",
    passive: "Molten Body: takes 15% less damage but moves a little slower. Running leaves pools of lava behind you.",
    moves: [
      { id: "mg_fist", name: "Lava Fist", cd: 6, desc: "One huge molten punch that leaves a lava pool." },
      { id: "mg_erupt", name: "Eruption", cd: 9, desc: "The ground under you erupts, leaving lava all around." },
      { id: "mg_armor", name: "Molten Armour", cd: 12, desc: "4s of super armour and much less damage. Anyone touching you burns." },
      { id: "mg_boulder", name: "Boulder Roll", cd: 8, desc: "Curl into a burning boulder and roll over everyone." },
    ],
    awaken: { name: "Magma Core", ult: "Volcano", desc: "Lava moves. Ult: become a walking volcano for 8 seconds: bigger, stronger, and fireballs rain all around you." },
  },
  prism: {
    name: "Prism", color: "#c8f6ff", glow: 0x7ad8ff, aura: 0xffffff, tag: "Light bends to you.",
    passive: "Refraction: every 4th hit splits off a rainbow bolt at someone else nearby.",
    moves: [
      { id: "pr_refract", name: "Refract Beam", cd: 7, desc: "A beam that bounces from enemy to enemy (up to 4)." },
      { id: "pr_mirror", name: "Mirror Clone", cd: 10, desc: "Glass copies of you strike from all sides." },
      { id: "pr_flash", name: "Flash Blind", cd: 9, desc: "A burst of pure light that blinds everyone close." },
      { id: "pr_lance", name: "Rainbow Lance", cd: 8, desc: "A lance of light straight through everyone in a line." },
    ],
    awaken: { name: "Spectrum", ult: "Supernova Prism", desc: "Light moves. Ult: rise inside a giant crystal while six rainbow lasers sweep all around." },
  },
  thief: {
    name: "Phantom Thief", color: "#4ff0c8", glow: 0x18b890, aura: 0xa8ffe8, tag: "What's yours is mine.",
    passive: "Sticky Fingers: every hit steals a little of their Awakening bar and adds it to yours.",
    moves: [
      { id: "th_steal", name: "Steal", cd: 7, desc: "Swipe one of their moves. Press again within 10s to use it." },
      { id: "th_smoke", name: "Smoke Bomb", cd: 9, desc: "Blind everyone close and slip away unseen." },
      { id: "th_decoy", name: "Decoy", cd: 8, desc: "Leave a fake you that explodes while you dash ahead." },
      { id: "th_pick", name: "Pickpocket Dash", cd: 7, desc: "Dash through them, stealing a chunk of their Awakening." },
    ],
    awaken: { name: "Master Thief", ult: "Grand Heist", desc: "Thief moves. Ult: steal the nearest enemy's ultimate and use it on them." },
  },
  beast: {
    name: "Beastmaster", color: "#ffae42", glow: 0xd47a00, aura: 0xffe0a0, tag: "You never fight alone.",
    passive: "Pack Leader: a spirit wolf runs with you and bites whoever you're fighting every few seconds.",
    moves: [
      { id: "bm_wolves", name: "Wolf Pack", cd: 7, desc: "Three spirit wolves sprint out and bite the first enemy they reach." },
      { id: "bm_hawk", name: "Hawk Dive", cd: 7, desc: "A hawk dives out of the sky onto them, blinding them." },
      { id: "bm_bear", name: "Bear Slam", cd: 9, desc: "A giant spirit bear rears up behind you and slams the ground." },
      { id: "bm_snake", name: "Snake Bind", cd: 9, desc: "A spirit snake coils around them, roots them and poisons them." },
    ],
    awaken: { name: "Call of the Wild", ult: "Stampede", desc: "Beast moves. Ult: a herd of spirit wolves, bears and stags charges across the arena." },
  },
  sound: {
    name: "Soundwave", color: "#d6ff3b", glow: 0x8acc00, aura: 0xf2ffb0, tag: "Hit them on the beat.",
    passive: "Rhythm: hits that land on the beat deal 30% more. The beat pulses at your feet, and it follows your battle song if it's one you made in the Song Maker.",
    moves: [
      { id: "sw_drop", name: "Bass Drop", cd: 8, desc: "Hop up and slam down a wall of bass." },
      { id: "sw_echo", name: "Echo Pulse", cd: 6, desc: "A ring of sound flies out and comes back, hitting on both passes." },
      { id: "sw_scream", name: "Sonic Scream", cd: 9, desc: "A cone of sound that blasts everyone in front of you away." },
      { id: "sw_combo", name: "Rhythm Combo", cd: 7, desc: "Four hits that land right on the beat (so they all get the bonus)." },
    ],
    awaken: { name: "Headliner", ult: "Encore", desc: "Sound moves. Ult: giant speakers rise behind you and the whole arena shakes to the beat." },
  },
  glacier: {
    name: "Glacier Knight", color: "#9fe8ff", glow: 0x3aa8e0, aura: 0xe0f8ff, tag: "A wall of ice that hits back.",
    passive: "Permafrost Plate: takes 10% less damage. Anyone who hits your block gets chilled.",
    moves: [
      { id: "gk_bash", name: "Ice Shield Bash", cd: 7, desc: "Charge behind a shield of ice and smash through their guard." },
      { id: "gk_lance", name: "Frozen Lance", cd: 8, desc: "Hurl a lance of ice straight through them, chilling them." },
      { id: "gk_avalanche", name: "Avalanche", cd: 9, desc: "A line of ice spikes bursts out of the ground." },
      { id: "gk_fortress", name: "Crystal Fortress", cd: 13, desc: "A ring of ice walls: inside, you take 60% less damage and slowly heal." },
    ],
    awaken: { name: "Frozen Crown", ult: "Ice Age", desc: "Ice moves. Ult: the whole area freezes solid, then shatters." },
  },
  ink: {
    name: "Inkblade", color: "#ff3b4e", glow: 0x3a3060, aura: 0xffd0d6, tag: "Every cut leaves a mark.",
    passive: "Ink Marks: every hit marks them with ink. The 5th mark bursts for bonus damage.",
    moves: [
      { id: "ik_stroke", name: "Brush Stroke", cd: 7, desc: "One long, fast slash that paints a line of ink through them." },
      { id: "ik_splash", name: "Ink Splash", cd: 8, desc: "Fling a wave of ink that blinds everyone in front of you." },
      { id: "ik_seal", name: "Ink Seal", cd: 9, desc: "Paint a seal under them. A moment later it binds them in place." },
      { id: "ik_dragon", name: "Ink Dragon", cd: 9, desc: "A serpent of ink chases them down." },
    ],
    awaken: { name: "Living Scroll", ult: "Masterpiece", desc: "Ink moves. Ult: giant brush strokes cut through everyone nearby, then a seal stamps them." },
  },
  comet: {
    name: "Comet Knight", color: "#7ab8ff", glow: 0x2a5cff, aura: 0xd8ecff, tag: "Hit like a falling star.",
    passive: "Momentum: the faster you're moving, the harder you hit (up to +25%).",
    moves: [
      { id: "ck_dive", name: "Comet Dive", cd: 8, desc: "Leap up and crash down on them like a falling star." },
      { id: "ck_lance", name: "Starlance Charge", cd: 7, desc: "Charge forward behind a lance of light." },
      { id: "ck_orbit", name: "Orbiting Stars", cd: 11, desc: "Three stars circle you for 5s and hit anyone who gets close." },
      { id: "ck_tail", name: "Comet Tail", cd: 8, desc: "Dash and leave a trail of starfire that burns anyone standing in it." },
    ],
    awaken: { name: "Starborn", ult: "Falling Star", desc: "Star moves. Ult: rise into the sky, rain stars on them, then crash down as a giant comet." },
  },
  sand: {
    name: "Sandstorm", color: "#e8b860", glow: 0xb07a28, aura: 0xfff0c8, tag: "You can't hit what you can't see.",
    passive: "Sandveil: while you keep moving, hits only do 75% damage to you.",
    moves: [
      { id: "ss_blast", name: "Sand Blast", cd: 7, desc: "A cone of sand that blinds and pushes them back." },
      { id: "ss_quick", name: "Quicksand", cd: 10, desc: "A pit of sand under them that slows them and drags them in." },
      { id: "ss_devil", name: "Dust Devil", cd: 9, desc: "A spinning tornado of sand drifts toward them, pulling them in." },
      { id: "ss_tomb", name: "Sand Tomb", cd: 9, desc: "Sand wraps around them, holds them, then bursts." },
    ],
    awaken: { name: "Desert King", ult: "Desert Storm", desc: "Sand moves. Ult: a huge sandstorm swallows the area, then pillars of sand erupt under everyone." },
  },
  plasma: {
    name: "Plasma Ninja", color: "#c86bff", glow: 0x7a1fff, aura: 0xf0d8ff, tag: "Already behind you.",
    passive: "Afterimage: using a move makes you 20% faster for 1.5 seconds.",
    moves: [
      { id: "pn_star", name: "Plasma Stars", cd: 5, desc: "Throw three glowing throwing stars." },
      { id: "pn_blink", name: "Blink Strike", cd: 8, desc: "Teleport behind them and cut." },
      { id: "pn_blade", name: "Plasma Katana", cd: 6, desc: "A fast three-cut combo." },
      { id: "pn_clone", name: "Plasma Clones", cd: 10, desc: "Clones of you rush out and hit everyone nearby." },
    ],
    awaken: { name: "Phantom Edge", ult: "Thousand Cuts", desc: "Ninja moves. Ult: flash between every enemy nearby, cutting them over and over." },
  },
  stormfire: { // secret: only unlocked with its code
    name: "Stormfire", color: "#ff7a1a", glow: 0xff6a10, aura: 0xfff27a, secret: true, tag: "Fire in one hand, lightning in the other.",
    passive: "Stormfire: 1 in 4 hits sets them on fire (burns for 3s), 1 in 5 arcs lightning into someone nearby. Hits 20% harder and takes 15% less damage. E: Storm Step (blink forward in a flash of lightning, leaving fire behind).",
    moves: [
      { id: "sf_flare", name: "Flare Combo", cd: 6, desc: "Four burning punches, then a palm that explodes and sets them on fire." },
      { id: "sf_lance", name: "Bolt Lance", cd: 7, desc: "Throw a lightning spear straight through everyone in a line." },
      { id: "sf_spin", name: "Firestorm", cd: 9, desc: "A spinning tornado of fire that drags people in." },
      { id: "sf_clap", name: "Thunderclap", cd: 9, desc: "Leap up and slam down; lightning strikes all around you." },
    ],
    awaken: { name: "Overdrive", ult: "Supernova Storm", desc: "Fire-and-lightning moves. Ult: a storm cloud and a burning sun overhead; lightning hits everyone again and again, then the sun comes down." },
  },  umbra: { // secret: only unlocked with its code
    name: "Umbra", color: "#d0213f", glow: 0x8a0f2a, aura: 0xff4a6a, secret: true, tag: "Dark energy bends to your will.",
    passive: "Dark Energy: every hit drains 10% of its damage back as health, and 1 in 5 hits fills them with Dread (blinded and slowed). Hits 20% harder and takes 15% less damage. E: Dark Barrier (a sphere of dark energy blocks every hit for 2.5s and throws attackers back).",
    moves: [
      { id: "um_orbs", name: "Dark Orbs", cd: 6, desc: "Five orbs of dark energy that hunt down whoever you're facing." },
      { id: "um_grasp", name: "Grasping Dark", cd: 8, desc: "Tendrils burst out of the ground under them and drag them to you." },
      { id: "um_spear", name: "Umbral Spear", cd: 8, desc: "Gather dark energy and hurl a spear straight through everyone in a line." },
      { id: "um_pulse", name: "Night Pulse", cd: 9, desc: "Dark energy bursts out of you, knocking back and blinding everyone close." },
    ],
    awaken: { name: "Eclipse", ult: "Total Eclipse", desc: "Dark-energy moves. Ult: a black sun forms overhead, drags everyone up into it, then collapses in a huge blast." },
  },

};
export const STYLE_IDS = Object.keys(STYLES);
export const ASTRAL_REQ = ["powerhouse", "brawler", "berserker", "shadow", "speedster"]; // the secret style needs Ascension I on these five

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
  tectonic: {
    name: "Colossus", color: "#ffb35a", glow: 0xffa040, aura: 0xffd890, tag: "A walking mountain range.",
    passive: "Bedrock gets stronger (25% less damage on the ground) and light hits can't knock you off your feet while you're grounded.",
    moves: [
      { id: "boulder3",   name: "Meteor Boulders", cd: 9,  desc: "Rip three boulders out of the ground and hurl them one after another at whoever's closest." },
      { id: "spikefield", name: "Spike Field",     cd: 10, desc: "Rock spikes burst out of the ground in six lines all around you." },
      { id: "quake2",     name: "Aftershock",      cd: 12, desc: "Earthquake, then an even bigger second slam. Only hits people on the ground." },
      { id: "fortress",   name: "Fortress",        cd: 14, desc: "Raise a full ring of rock walls around you, launching anyone caught where they rise." },
    ],
    awaken: { name: "Mountain Heart", ult: "Tectonic Shift", desc: "Same stone armor. Ult: the ground splits open in every direction, then a slab of the world crashes down." },
    task: [{ k: "crater", n: 100, l: "Make 100 craters as Tectonic" }, { k: "ko", n: 10, l: "KO 10 fighters as Tectonic" }],
  },
  frostbite: {
    name: "Permafrost", color: "#a6f0ff", glow: 0x8fe8ff, aura: 0xffffff, tag: "The cold never lets go.",
    passive: "Chills last twice as long and everything you freeze stays frozen 30% longer.",
    moves: [
      { id: "spears", name: "Glacial Spears", cd: 8,  desc: "Three big homing ice spears. Each one freezes whoever it hits." },
      { id: "bfield", name: "Blizzard Field", cd: 12, desc: "Drop a snowstorm on your target: it chills and chips away at everyone inside, then freezes whoever's still there." },
      { id: "aslide", name: "Avalanche",      cd: 9,  desc: "A longer, faster Ice Slide that freezes everyone you pass." },
      { id: "coffin", name: "Ice Coffin",     cd: 12, desc: "Seal someone close in a coffin of ice, then shatter it with a burst of ice spikes." },
    ],
    awaken: { name: "Winter's Heart", ult: "Glacial Age", desc: "Same Winter's Heart. Ult: a bigger Absolute Zero, then a forest of ice spikes erupts from the ground." },
    task: [{ k: "freeze", n: 40, l: "Freeze 40 enemies solid as Frostbite" }, { k: "ko", n: 10, l: "KO 10 fighters as Frostbite" }],
  },
  deadeye: {
    name: "Marksman", color: "#ffb347", glow: 0xffa030, aura: 0xffe0a0, tag: "Every shot is the right one.",
    passive: "Steady Aim goes up to +60%, and every third shot is a critical hit.",
    moves: [
      { id: "fan",     name: "Fan the Hammer", cd: 8,  desc: "Six rapid shots spread across everyone in front of you." },
      { id: "rail",    name: "Piercing Rail",  cd: 9,  desc: "A quick-charge shot that goes through everyone in a line, from very far away." },
      { id: "grapple", name: "Grapple Shot",   cd: 10, desc: "Fire a hook. Hit someone and you yank them in for a kick; miss and you zip forward." },
      { id: "flash",   name: "Flashbang",      cd: 12, desc: "Throw a flashbang that stuns everyone near it, and slip away invisible for 2 seconds." },
    ],
    awaken: { name: "Dead Calm", ult: "Bullet Time", desc: "Same Dead Calm. Ult: lock onto everyone in sight and hit each of them twice." },
    task: [{ k: "longshot", n: 60, l: "Land 60 shots from 60+ studs away as Deadeye" }, { k: "ko", n: 10, l: "KO 10 fighters as Deadeye" }],
  },
};
// Ascension II: the second, much stronger form (needs Ascension I; its tasks are done in the Ascension I form)
export const ASCENSIONS2 = {
  powerhouse: {
    name: "Overlord", color: "#ffd890", glow: 0xffc870, aura: 0xff2040, tag: "Nothing on this planet can stop it. Nothing off it, either.",
    passive: "Everything Sovereign has, plus: the fastest flight in the game (faster than Zenith runs), takes 55% less damage, and light hits don't even flinch it.",
    awaken: { name: "Dominion", ult: "Planet Breaker", desc: "New awakened moves. Ult: pillars of light pin everyone down, then you dive from orbit." },
    task: [{ k: "moon", n: 1, l: "Land on the Moon as Sovereign" }, { k: "ko", n: 25, l: "KO 25 fighters as Sovereign" }],
  },
  brawler: {
    name: "Legend", color: "#9cff4a", glow: 0x8aff3a, aura: 0xffffff, tag: "They tell stories about this fighter.",
    passive: "Everything Champion has, plus: Awakening fills twice as fast and you take 20% less damage.",
    awaken: { name: "Main Event", ult: "Final Bell", desc: "New awakened moves. Ult: a Title Fight that ends in a stadium-sized shockwave." },
    task: [{ k: "combo40", n: 1, l: "Land a 40-hit combo as Champion" }, { k: "ko", n: 25, l: "KO 25 fighters as Champion" }],
  },
  berserker: {
    name: "Calamity", color: "#ff7a1a", glow: 0xff6a10, aura: 0xff3010, tag: "A walking natural disaster.",
    passive: "Everything Apex has, plus: a burning aura scorches anyone close to you and lifesteal is 25%.",
    awaken: { name: "Ragnarok", ult: "End of Days", desc: "New awakened moves. Ult: Extinction, then the ground cracks open in eight directions." },
    task: [{ k: "lowko15", n: 3, l: "KO 3 fighters while under 15% health as Apex" }, { k: "ko", n: 25, l: "KO 25 fighters as Apex" }],
  },
  shadow: {
    name: "Nightlord", color: "#c8b6ff", glow: 0xa890ff, aura: 0x6040c0, tag: "The dark has a ruler.",
    passive: "Everything Wraith has, plus: every third hit is a critical and your blink recharges twice as fast.",
    awaken: { name: "Total Eclipse", ult: "Abyssal Night", desc: "New awakened moves. Ult: Eternal Night with a shadow army that keeps hunting." },
    task: [{ k: "back", n: 100, l: "Hit enemies from behind 100 times as Wraith" }, { k: "ko", n: 25, l: "KO 25 fighters as Wraith" }],
  },
  speedster: {
    name: "Zenith", color: "#eef4ff", glow: 0xe0ecff, aura: 0x6ad0ff, tag: "Faster than the light it leaves behind.",
    passive: "Everything Tempest has, plus: full Momentum instantly, runs about 13x faster with Overdrive building the longer you run, and your lightning zaps anyone within 7 studs.",
    awaken: { name: "Lightspeed", ult: "Stillness", desc: "New awakened moves. Ult: time stops for the whole map, then lightning falls on everyone." },
    task: [{ k: "bh", n: 1, l: "Fly to the black hole as Tempest (Free Roam)" }, { k: "run", n: 60000, l: "Run 60,000 studs at full Momentum as Tempest" }],
  },
  tectonic: {
    name: "Worldshaper", color: "#ffe0a0", glow: 0xffd080, aura: 0xff8a30, tag: "Continents move when it says so.",
    passive: "Everything Colossus has, plus: 40% less damage on the ground and your boulders blow up in much bigger blasts.",
    awaken: { name: "Living Mountain", ult: "World Splitter", desc: "New awakened moves. Ult: pillars of stone pin everyone down, then Tectonic Shift." },
    task: [{ k: "wall", n: 30, l: "Raise 30 rock walls as Colossus" }, { k: "ko", n: 25, l: "KO 25 fighters as Colossus" }],
  },
  frostbite: {
    name: "Everwinter", color: "#f4fbff", glow: 0xeaf8ff, aura: 0x6fdcff, tag: "Winter, forever.",
    passive: "Everything Permafrost has, plus: anyone who hits you up close has a 25% chance to freeze, and shatters deal double damage.",
    awaken: { name: "Eternal Winter", ult: "Frozen World", desc: "New awakened moves. Ult: Glacial Age, then hail crashes down on everyone frozen." },
    task: [{ k: "shatter", n: 50, l: "Shatter 50 frozen enemies as Permafrost" }, { k: "ko", n: 25, l: "KO 25 fighters as Permafrost" }],
  },
  deadeye: {
    name: "Bullseye", color: "#ff5040", glow: 0xff4030, aura: 0xffd060, tag: "From anywhere. At anyone.",
    passive: "Everything Marksman has, plus: shots from 80+ studs always crit, and you take 30% less damage from attackers 30+ studs away.",
    awaken: { name: "One Shot", ult: "Judgement", desc: "New awakened moves. Ult: Bullet Time, then pillars of light hammer everyone you hit." },
    task: [{ k: "snipeko", n: 10, l: "KO 10 fighters with a shot as Marksman" }, { k: "ko", n: 25, l: "KO 25 fighters as Marksman" }],
  },
};

// Ascension III: four secret forms. Each one unlocks ONLY with its own code (not "ascendall").
// The fighter keeps everything from Ascension II and adds what's here.
export const ASCENSIONS3 = {
  deadeye: {
    name: "Liberty", color: "#ff4058", glow: 0xff3050, aura: 0x3d6bff, tag: "Red, white and boom.", code: "LIBERTY1776",
    passive: "Everything Bullseye has, plus: every shot that lands bursts into fireworks that splash anyone nearby, every other shot crits, hits harder and you take 25% less damage. Press E to draw your revolver.",
    moves: [
      { id: "l_volley", name: "Star-Spangled Volley", cd: 6, desc: "Five red, white and blue shots in a row. Each one bursts into fireworks." },
      { id: "l_eagle", name: "Eagle Dive", cd: 9, desc: "A blazing bald eagle dives out of the sky onto your target." },
      { id: "l_trick", name: "Trick Shot", cd: 8, desc: "One shot that ricochets between up to five enemies, harder with every bounce." },
      { id: "l_rocket", name: "Rocket's Red Glare", cd: 11, desc: "A bundle of firework rockets that arc in and explode." },
    ],
    awaken: { name: "Land of the Free", ult: "Grand Finale", desc: "New awakened moves. Ult: a giant flag unfurls in the sky, eagles dive on everyone, then a fireworks finale." },
    // press E: the revolver comes out, left click fires it, and the four moves change
    revolver: {
      moves: [
        { id: "rv_fan", name: "Fan the Hammer", cd: 5, desc: "Fan all six shots in half a second across everyone in front of you." },
        { id: "rv_coin", name: "Lucky Coin", cd: 7, desc: "Flip a coin and shoot it: the bullet splits off the coin into everyone near it." },
        { id: "rv_mark", name: "Sheriff's Mark", cd: 11, desc: "Mark up to six enemies with stars, then put a shot in every one of them." },
        { id: "rv_show", name: "Showstopper", cd: 9, desc: "Backflip out of trouble while you spin-reload six Firework Rounds that explode on hit." },
      ],
      awake: [
        { id: "rv_storm", name: "Hammer Storm", cd: 6, desc: "Twelve golden shots fanned out in a blur. They go through people." },
        { id: "rv_royale", name: "Ricochet Royale", cd: 7, desc: "Three coins in the air; one shot bounces between them and into everyone near them." },
        { id: "rv_stars", name: "Six Stars", cd: 11, desc: "Mark up to eight enemies; each takes two golden shots and a fireworks blast." },
        { id: "rv_eagle", name: "Eagle Ride", cd: 12, desc: "A bald eagle carries you into the sky, you rain golden shots down, then dive in with a fireworks landing." },
      ],
      ult: "Last Word", ultDesc: "With the revolver out, the ult is Last Word: time stops, every enemy gets marked, your shots hang in the air, then they all land at once.",
    },
  },
  speedster: {
    name: "Tachyon", color: "#7af0ff", glow: 0x60e8ff, aura: 0xfff27a, tag: "Arrives before it leaves.", code: "TACHYONRUSH",
    passive: "Everything Zenith has, plus: runs almost twice as fast as Zenith, a 10-stud lightning aura, a 25% chance to dodge hits with an afterimage, and you take 25% less damage. E: Rewind (snap back to where you were 3 seconds ago, with the health you had then).",
    moves: [
      { id: "t_blitz", name: "Light Blitz", cd: 5, desc: "Zip through up to six nearby enemies in one flash of lightning." },
      { id: "t_slow", name: "Time Dilation", cd: 14, desc: "Everyone near you slows to a crawl for 4 seconds. You don't." },
      { id: "t_echo", name: "Echo Army", cd: 10, desc: "Five afterimages rush in and strike." },
      { id: "t_storm", name: "Thunder Lap", cd: 9, desc: "Run a lightning circle around your target, then the circle strikes." },
    ],
    awaken: { name: "Faster Than Light", ult: "Event Horizon Sprint", desc: "New awakened moves. Ult: time nearly stops across the map while you hit everyone, then your afterimages finish it." },
  },
  brawler: {
    name: "Undisputed", color: "#ffd23b", glow: 0xffc820, aura: 0xff3b4e, tag: "Every belt. Every round. Every time.", code: "UNDISPUTEDCHAMP",
    passive: "Everything Legend has, plus: a 30% chance to slip a hit and counter-punch, Awakening fills three times as fast, combos hit harder the longer they go, and you take 25% less damage. E: Between Rounds (heal 30%, super armor, and hit 25% harder for 8 seconds).",
    moves: [
      { id: "u_combo", name: "Hand Speed", cd: 5, desc: "A blinding 1-2-3-4 that ends in a body shot." },
      { id: "u_slip", name: "Slip & Rip", cd: 7, desc: "Weave out of the way, then come back with an uppercut." },
      { id: "u_cross", name: "Counter Cross", cd: 8, desc: "Stand ready: the next hit you take gets a knockout right hand back." },
      { id: "u_bell", name: "Ding Ding", cd: 11, desc: "Ring the bell: the ring drops and everyone close gets dragged in with you." },
    ],
    awaken: { name: "Championship Rounds", ult: "Title Defense", desc: "New awakened moves. Ult: the ring drops for a Final Bell title fight, then the belt goes up with a stadium-sized shockwave." },
  },
  shadow: {
    name: "Void Emperor", color: "#b48cff", glow: 0x9a6bff, aura: 0x2a1a6e, tag: "It wears the galaxy as a cape.", code: "VOIDEMPEROR",
    passive: "Everything Nightlord has, plus: you can fly (double jump), every other hit crits, your hits blind people with darkness, 15% lifesteal, much harder hits and 40% less damage taken. E: Void Claim — grab someone; if they can't break free they join your army until they're KO'd (Z switches soldiers who kept control over to AI).",
    moves: [
      { id: "v_eclipse", name: "Eclipse", cd: 8, desc: "A black moon blots out the sun, blinding and hurting everyone near you." },
      { id: "v_army", name: "Shadow Legion", cd: 10, desc: "Six starry shadow soldiers hunt your enemies." },
      { id: "v_comet", name: "Starfall Step", cd: 6, desc: "Step through a portal behind your target, strike, and a meteor follows." },
      { id: "v_nebula", name: "Nebula Grasp", cd: 9, desc: "A swirling galaxy pulls everyone in and crushes them." },
    ],
    awaken: { name: "Galactic Night", ult: "Big Crunch", desc: "New awakened moves. Ult: Abyssal Night, stars rain down from a galaxy overhead, then it collapses on everyone." },
  },
  umbra: { // Umbra has no Ascension I/II: this form comes straight from its code
    name: "Dread Sovereign", color: "#ff1f4b", glow: 0xb3002a, aura: 0xff1f4b, tag: "The dark answers to one ruler.", code: "DREADSOVEREIGN",
    passive: "Everything Umbra has, plus: you can fly (double jump), 20% life drain, Dread on 1 in 3 hits, an aura that drains everyone within 9 studs, much harder hits and 40% less damage taken. E: Dark Barrier lasts 3.5s, recharges in 7s and hits back twice as hard.",
    moves: [
      { id: "us_orbs", name: "Abyss Orbs", cd: 5, desc: "Nine big orbs of dark energy that hunt down your enemies." },
      { id: "us_hands", name: "Hands of the Abyss", cd: 8, desc: "Tendrils grab up to four people at once and drag them all to you." },
      { id: "us_spears", name: "Sovereign Spears", cd: 7, desc: "Three spears of dark energy in a fan, straight through everyone." },
      { id: "us_domain", name: "Dark Dominion", cd: 11, desc: "A dome of dark energy: everyone inside is slowed and drained, and you heal." },
    ],
    awaken: { name: "Endless Eclipse", ult: "Endless Night", desc: "New awakened moves. Ult: a black sun twice the size drags everyone in from across the map, then collapses in a massive blast." },
  },
};

// moves are built from a small set of attack types (see tiers.js); each entry: [name, cooldown, type, params]
const M = (name, cd, t, p) => ({ name, cd, t, p });
const TIER_MOVES = {
  powerhouse: {
    x2: [M("Mach Lariat", 8, "dashline", { dist: 60, dmg: 16, color: 0xff2040 }), M("Atmosphere Breaker", 9, "juggle", { dmg: 20, color: 0xffc870 }), M("Fault Line", 10, "fissure", { n: 10, dmg: 12, size: 9, color: 0xff4020 }), M("Crushing Grip", 12, "grab", { mode: "slam", dmg: 24, color: 0xff2040 })],
    aw0: [M("Comet Barrage", 7, "rush", { hits: 10, dmg: 1.2, fin: 7, fwd: 60, up: 20, range: 14, color: 0xff3b4e }), M("Crimson Beam", 9, "beam", { len: 60, width: 2.6, dur: 1.0, dmg: 16, color: 0xff3040 }), M("Sky Slam", 11, "grab", { mode: "sky", dmg: 16, color: 0xff3b4e }), M("Shockwave Stomp", 9, "nova", { r: 18, dmg: 12, charge: 0.35, crater: 12, up: 30, color: 0xff6040 })],
    aw1: [M("Orbital Spear", 9, "pillar", { n: 3, dmg: 14, r: 6, color: 0xffc040 }), M("Starbreaker Rush", 8, "rush", { hits: 14, dmg: 1.3, fin: 10, fwd: 90, up: 15, range: 18, orbit: true, color: 0xffc040 }), M("Golden Nova", 11, "nova", { r: 24, dmg: 16, charge: 0.6, pull: true, crater: 16, up: 40, color: 0xffd060 }), M("Moon Toss", 12, "grab", { mode: "spin", dmg: 18, color: 0xffc040 })],
    aw2: [M("Satellite Fall", 9, "rain", { n: 6, dmg: 10, r: 8, spread: 10, color: 0xffc870 }), M("Red Sun Beam", 10, "beam", { len: 90, width: 4, dur: 1.4, dmg: 28, color: 0xff2a20 }), M("Continental Slam", 12, "nova", { r: 34, dmg: 24, charge: 0.7, pull: true, crater: 24, up: 55, color: 0xff4020 }), M("Thousand-Fist Fury", 10, "rush", { hits: 22, dmg: 1.2, fin: 16, fwd: 120, up: 30, range: 20, orbit: true, color: 0xffe1a8 })],
  },
  brawler: {
    x2: [M("Lightning Jab", 7, "chain", { n: 4, dmg: 6, range: 30, color: 0x9cff4a }), M("Meteor Uppercut", 9, "juggle", { dmg: 18, color: 0x9cff4a }), M("Pressure Point", 9, "counter", { dmg: 20, color: 0xffffff }), M("Fist of Legends", 10, "beam", { len: 50, width: 3, dur: 0.6, dmg: 18, color: 0x9cff4a })],
    aw0: [M("Flash Combo", 7, "rush", { hits: 12, dmg: 1.3, fin: 7, fwd: 50, up: 12, range: 12, color: 0x2fd8ff }), M("Rising Dragon", 8, "juggle", { dmg: 14, color: 0x2fd8ff }), M("Air Cannon", 7, "bolts", { n: 3, dmg: 6, r: 4, speed: 90, spread: 0.25, size: 1.2, color: 0x9ff0ff }), M("Iron Guard", 9, "counter", { dmg: 14, color: 0x2fd8ff })],
    aw1: [M("Victory Rush", 8, "rush", { hits: 16, dmg: 1.3, fin: 10, fwd: 70, up: 40, orbit: true, range: 16, color: 0x3dffc8 }), M("Shockwave Jab", 7, "dashline", { dist: 40, dmg: 12, color: 0x3dffc8 }), M("Knockout Pillar", 10, "pillar", { n: 1, dmg: 20, r: 6, color: 0x3dffc8 }), M("Crowd Breaker", 9, "nova", { r: 16, dmg: 12, charge: 0.3, up: 35, color: 0x9ffff0 })],
    aw2: [M("Infinite Combo", 9, "rush", { hits: 24, dmg: 1.2, fin: 14, fwd: 100, up: 30, orbit: true, range: 18, color: 0x9cff4a }), M("Hall of Fame", 10, "rain", { n: 6, dmg: 9, r: 7, spread: 9, color: 0x9cff4a }), M("Legend's Roar", 12, "nova", { r: 28, dmg: 20, charge: 0.5, pull: true, up: 50, crater: 14, color: 0xffffff }), M("Phantom Corner", 10, "clones", { n: 5, dmg: 7, color: 0x9cff4a })],
  },
  berserker: {
    x2: [M("Magma Fist", 7, "bolts", { n: 5, dmg: 3.5, r: 4, speed: 70, spread: 0.35, size: 1.6, color: 0xff7a1a }), M("Eruption Line", 10, "fissure", { n: 11, dmg: 13, size: 9, color: 0xff7a1a }), M("Meltdown", 10, "nova", { r: 20, dmg: 16, charge: 0.45, crater: 14, up: 40, color: 0xff6a10 }), M("Cataclysm Grip", 12, "grab", { mode: "sky", dmg: 22, color: 0xff7a1a })],
    aw0: [M("Frenzy Rush", 7, "rush", { hits: 12, dmg: 1.5, fin: 8, fwd: 55, up: 10, range: 12, color: 0xff5ab8 }), M("Ground Splitter", 9, "fissure", { n: 7, dmg: 10, size: 7, color: 0xff5ab8 }), M("Savage Toss", 11, "grab", { mode: "slam", dmg: 18, color: 0xff5ab8 }), M("Rage Burst", 9, "nova", { r: 16, dmg: 13, charge: 0.3, crater: 10, up: 30, color: 0xff3fa4 })],
    aw1: [M("Hunting Pack", 9, "clones", { n: 4, dmg: 7, color: 0xff2a55 }), M("Predator Leap", 8, "chain", { n: 3, dmg: 8, range: 32, color: 0xff2a55 }), M("Blood Moon", 10, "vortex", { r: 14, dur: 1.4, dmg: 12, color: 0xff2a55 }), M("Apex Fury", 9, "rush", { hits: 18, dmg: 1.4, fin: 12, fwd: 70, up: 40, orbit: true, range: 14, color: 0xff4060 })],
    aw2: [M("Volcano Rain", 9, "rain", { n: 8, dmg: 9, r: 7, spread: 12, color: 0xff7a1a }), M("Inferno Beam", 10, "beam", { len: 70, width: 3.4, dur: 1.2, dmg: 24, color: 0xff6a10 }), M("World Ender", 13, "nova", { r: 36, dmg: 26, charge: 0.8, pull: true, crater: 26, up: 60, color: 0xff4a10 }), M("Rampage", 10, "rush", { hits: 20, dmg: 1.5, fin: 16, fwd: 110, up: 20, orbit: true, range: 18, color: 0xff7a1a })],
  },
  shadow: {
    x2: [M("Eclipse Step", 8, "chain", { n: 4, dmg: 8, range: 40, color: 0xc8b6ff }), M("Black Lightning", 9, "beam", { len: 60, width: 2.4, dur: 0.8, dmg: 16, color: 0xb090ff }), M("Shade Army", 11, "clones", { n: 6, dmg: 7, color: 0xc8b6ff }), M("Night Vortex", 11, "vortex", { r: 16, dur: 1.5, dmg: 14, color: 0xa890ff })],
    aw0: [M("Shadow Chain", 7, "chain", { n: 3, dmg: 6, range: 30, color: 0xa26bff }), M("Night Clones", 9, "clones", { n: 3, dmg: 6, color: 0xa26bff }), M("Void Lance", 8, "dashline", { dist: 40, dmg: 12, color: 0xa26bff }), M("Dark Snare", 10, "vortex", { r: 12, dur: 1.2, dmg: 10, color: 0x8a4bff })],
    aw1: [M("Soul Harvest", 8, "chain", { n: 5, dmg: 6, range: 36, color: 0x5dffa8 }), M("Spirit Volley", 7, "bolts", { n: 6, dmg: 4, r: 3.5, speed: 80, homing: 0.9, spread: 0.6, size: 1.0, color: 0x5dffa8 }), M("Grave Pillars", 10, "pillar", { n: 3, dmg: 12, r: 5, color: 0x5dffa8 }), M("Wraith Swarm", 10, "clones", { n: 6, dmg: 6, color: 0x5dffa8 })],
    aw2: [M("Midnight Massacre", 10, "chain", { n: 8, dmg: 6, range: 45, color: 0xc8b6ff }), M("Starless Rain", 9, "rain", { n: 7, dmg: 9, r: 7, spread: 11, color: 0xa890ff }), M("Void Collapse", 12, "nova", { r: 30, dmg: 22, charge: 0.6, pull: true, up: 45, color: 0x8060ff }), M("Reaper's Dance", 10, "rush", { hits: 20, dmg: 1.3, fin: 14, fwd: 90, up: 30, orbit: true, range: 18, color: 0xc8b6ff })],
  },
  speedster: {
    x2: [M("Light Lance", 8, "dashline", { dist: 90, dmg: 16, color: 0xf0f6ff }), M("Photon Rain", 9, "rain", { n: 6, dmg: 8, r: 6, spread: 10, color: 0xe0ecff }), M("Speed Mirage", 10, "clones", { n: 6, dmg: 6, color: 0xf0f6ff }), M("Supersonic Uppercut", 9, "juggle", { dmg: 18, color: 0xe0ecff })],
    aw0: [M("Lightning Loop", 7, "rush", { hits: 14, dmg: 1.2, fin: 8, fwd: 60, up: 20, orbit: true, range: 14, color: 0xffd23b }), M("Bolt Line", 7, "dashline", { dist: 60, dmg: 12, color: 0xffd23b }), M("Spark Volley", 7, "bolts", { n: 5, dmg: 4, r: 3.5, speed: 120, homing: 0.7, spread: 0.4, size: 0.9, color: 0xffe070 }), M("Afterimage Ambush", 9, "clones", { n: 4, dmg: 6, color: 0xffd23b })],
    aw1: [M("Storm Clap", 8, "nova", { r: 18, dmg: 13, charge: 0.25, up: 40, color: 0x6ad0ff }), M("Storm Pillars", 9, "pillar", { n: 4, dmg: 11, r: 5, color: 0x9ad8ff }), M("Chain Lightning", 8, "chain", { n: 5, dmg: 6, range: 40, color: 0x6ad0ff }), M("Rail Beam", 9, "beam", { len: 90, width: 2, dur: 0.5, dmg: 18, color: 0xbfeaff })],
    aw2: [M("Lightspeed Barrage", 9, "rush", { hits: 26, dmg: 1.1, fin: 15, fwd: 130, up: 20, orbit: true, range: 20, color: 0xf0f6ff }), M("Solar Flare", 10, "beam", { len: 100, width: 3.6, dur: 1.2, dmg: 26, color: 0xfff6c0 }), M("Judgement Bolts", 11, "pillar", { n: 6, dmg: 12, r: 6, color: 0xf0f6ff }), M("Event Horizon Lap", 11, "vortex", { r: 18, dur: 1.6, dmg: 16, color: 0xe0ecff })],
  },
  tectonic: {
    x2: [M("Landslide", 8, "rain", { n: 8, dmg: 10, r: 8, spread: 12, color: 0xffd080 }), M("Rift Line", 9, "fissure", { n: 12, dmg: 14, size: 10, color: 0xffa040 }), M("Titan Stomp", 10, "nova", { r: 26, dmg: 18, charge: 0.4, pull: true, crater: 22, up: 50, color: 0xffd080 }), M("Stone Colossi", 11, "pillar", { n: 5, dmg: 14, r: 7, color: 0xffe0a0 })],
    aw1: [M("Boulder Rain", 8, "rain", { n: 7, dmg: 10, r: 7, spread: 11, color: 0xffb35a }), M("Seismic Rush", 8, "rush", { hits: 14, dmg: 1.4, fin: 10, fwd: 70, up: 40, range: 14, color: 0xffb35a }), M("Canyon Maker", 10, "fissure", { n: 11, dmg: 13, size: 10, color: 0xffa040 }), M("Monument", 10, "pillar", { n: 4, dmg: 13, r: 6, color: 0xffd890 })],
    aw2: [M("Continental Rain", 9, "rain", { n: 9, dmg: 11, r: 9, spread: 13, color: 0xffd080 }), M("Magma Core", 10, "beam", { len: 80, width: 3.6, dur: 1.2, dmg: 24, color: 0xff8a30 }), M("Pangaea", 12, "nova", { r: 36, dmg: 24, charge: 0.7, pull: true, crater: 26, up: 60, color: 0xffe0a0 }), M("Mountain Army", 10, "clones", { n: 5, dmg: 8, color: 0xffd080 })],
    aw0: [M("Rockslide", 8, "rain", { n: 6, dmg: 9, r: 7, spread: 10, color: 0xc08850 }), M("Fault Rupture", 9, "fissure", { n: 9, dmg: 12, size: 8, color: 0xd08a3a }), M("Tremor Slam", 10, "nova", { r: 20, dmg: 15, charge: 0.45, crater: 16, up: 40, color: 0xd09a5a }), M("Monolith", 10, "pillar", { n: 3, dmg: 13, r: 6, color: 0xe0c08a })],
  },
  frostbite: {
    x2: [M("Ice Age", 8, "rain", { n: 9, dmg: 9, r: 7, spread: 12, color: 0xeaf8ff }), M("Absolute Beam", 9, "beam", { len: 90, width: 3, dur: 1.1, dmg: 22, color: 0xbfe8ff }), M("Frozen Legion", 11, "clones", { n: 5, dmg: 7, color: 0xeaf8ff }), M("Glacier Crush", 10, "nova", { r: 24, dmg: 16, charge: 0.45, pull: true, up: 40, color: 0x8fe8ff })],
    aw1: [M("Snowblind", 8, "bolts", { n: 7, dmg: 4, r: 3.5, speed: 90, homing: 0.8, spread: 0.6, size: 1.0, color: 0xa6f0ff }), M("Frost Pillars", 9, "pillar", { n: 3, dmg: 13, r: 6, color: 0xeaf8ff }), M("Whiteout", 10, "vortex", { r: 17, dur: 1.5, dmg: 14, color: 0xa6f0ff }), M("Cold Snap", 8, "chain", { n: 4, dmg: 7, range: 34, color: 0xa6f0ff })],
    aw2: [M("Endless Hail", 9, "rain", { n: 10, dmg: 9, r: 7, spread: 13, color: 0xf4fbff }), M("Polar Beam", 10, "beam", { len: 100, width: 3.6, dur: 1.3, dmg: 26, color: 0xeaf8ff }), M("Frozen Kingdom", 12, "nova", { r: 34, dmg: 22, charge: 0.6, pull: true, up: 50, color: 0x6fdcff }), M("Blizzard Dance", 10, "rush", { hits: 20, dmg: 1.3, fin: 14, fwd: 90, up: 30, orbit: true, range: 18, color: 0xf4fbff })],
    aw0: [M("Hailstorm", 8, "rain", { n: 7, dmg: 8, r: 6, spread: 11, color: 0x9fe8ff }), M("Frost Beam", 9, "beam", { len: 70, width: 2.6, dur: 1.0, dmg: 16, color: 0x7fd8ff }), M("Ice Prison", 10, "vortex", { r: 15, dur: 1.4, dmg: 12, color: 0xbfe8ff }), M("Glacier Rush", 8, "dashline", { dist: 60, dmg: 13, color: 0xdff6ff })],
  },
  deadeye: {
    x2: [M("Hail of Lead", 7, "bolts", { n: 9, dmg: 3.6, r: 3, speed: 160, homing: 1.2, spread: 0.22, size: 0.6, color: 0xff5040 }), M("Ricochet Storm", 8, "chain", { n: 7, dmg: 6, range: 50, color: 0xff5040 }), M("Orbital Laser", 10, "beam", { len: 150, width: 2.4, dur: 0.6, dmg: 24, color: 0xffd060 }), M("Carpet Bomb", 10, "rain", { n: 9, dmg: 10, r: 7, spread: 14, color: 0xff7a40 })],
    aw1: [M("Gatling", 7, "bolts", { n: 9, dmg: 3.2, r: 3, speed: 150, spread: 0.4, size: 0.6, color: 0xffb347 }), M("Trick Shot", 8, "chain", { n: 6, dmg: 6, range: 50, color: 0xffb347 }), M("Long Rifle", 9, "beam", { len: 140, width: 1.4, dur: 0.4, dmg: 22, color: 0xfff0c0 }), M("Mortar", 10, "rain", { n: 7, dmg: 10, r: 7, spread: 12, color: 0xffa030 })],
    aw2: [M("Lead Storm", 8, "bolts", { n: 12, dmg: 3.2, r: 3, speed: 170, homing: 0.6, spread: 0.6, size: 0.6, color: 0xff5040 }), M("Sky Rail", 10, "beam", { len: 170, width: 3, dur: 0.8, dmg: 28, color: 0xffd060 }), M("Ghost Gunmen", 10, "clones", { n: 6, dmg: 7, color: 0xff5040 }), M("Final Volley", 11, "pillar", { n: 6, dmg: 12, r: 6, color: 0xff8060 })],
    aw0: [M("Bullet Storm", 7, "bolts", { n: 7, dmg: 3.5, r: 3, speed: 140, spread: 0.35, size: 0.6, color: 0xffb070 }), M("Ricochet", 8, "chain", { n: 5, dmg: 6, range: 45, color: 0xff8c3a }), M("Rail Shot", 9, "beam", { len: 120, width: 1.2, dur: 0.35, dmg: 20, color: 0xfff0c0 }), M("Airstrike", 10, "rain", { n: 6, dmg: 10, r: 7, spread: 12, color: 0xff7a20 })],
  },
  ordinary: {
    aw0: [M("Focused Flurry", 7, "rush", { hits: 18, dmg: 1.3, fin: 12, fwd: 80, up: 30, range: 14, color: 0xffffff }), M("Ground Pound", 9, "nova", { r: 20, dmg: 16, charge: 0.3, crater: 16, up: 45, color: 0xf2f2f2 }), M("Lightning Step", 6, "dashline", { dist: 55, dmg: 12, color: 0xffffff }), M("Wind Pressure", 9, "beam", { len: 70, width: 4, dur: 0.5, dmg: 18, color: 0xdde4ff })],
  },
  weaver: {
    aw0: [M("Web Volley", 7, "bolts", { n: 8, dmg: 3.5, r: 3, speed: 110, homing: 1, spread: 0.4, size: 0.8, color: 0xf6d8ff }), M("Tangle Line", 8, "chain", { n: 5, dmg: 6, range: 45, color: 0xe04dff }), M("Silk Cyclone", 10, "vortex", { r: 15, dur: 1.4, dmg: 12, color: 0xe04dff }), M("Swing Kick", 6, "dashline", { dist: 55, dmg: 12, color: 0xf6d8ff })],
  },  gravity: {
    aw0: [M("Singularity Beam", 9, "beam", { len: 80, width: 3.5, dur: 1.1, dmg: 20, color: 0x8f7bff }), M("Meteor Pull", 9, "rain", { n: 7, dmg: 10, r: 8, spread: 10, color: 0x5a3cff }), M("Gravity Lash", 8, "chain", { n: 5, dmg: 8, range: 40, color: 0xb9a8ff }), M("Collapse", 10, "vortex", { r: 16, dur: 1.5, dmg: 14, color: 0x8f7bff })],
  },  tide: {
    aw0: [M("Hydro Cannon", 9, "beam", { len: 85, width: 3.2, dur: 1.1, dmg: 19, color: 0x2fb8ff }), M("Monsoon", 9, "rain", { n: 9, dmg: 8, r: 7, spread: 12, color: 0x7ae8ff }), M("Tidal Chain", 8, "chain", { n: 5, dmg: 8, range: 40, color: 0x2fb8ff }), M("Torrent Rush", 7, "rush", { hits: 14, dmg: 1.3, fin: 10, fwd: 70, up: 24, range: 14, color: 0x0a6aff })],
  },  blade: {
    aw0: [M("Petal Storm", 9, "rain", { n: 10, dmg: 7, r: 6, spread: 11, color: 0xff6ad5 }), M("Moonlit Arc", 8, "beam", { len: 70, width: 2.8, dur: 0.8, dmg: 18, color: 0xffb3e8 }), M("Phantom Blades", 10, "clones", { n: 5, dmg: 7, color: 0xff6ad5 }), M("Ribbon Chain", 8, "chain", { n: 5, dmg: 8, range: 38, color: 0xff2a9d })],
  },  mech: {
    aw0: [M("Railgun", 9, "beam", { len: 110, width: 2.4, dur: 0.7, dmg: 22, color: 0xffb020 }), M("Carpet Bomb", 9, "rain", { n: 10, dmg: 8, r: 7, spread: 13, color: 0xff7a00 }), M("Orbital Laser", 9, "pillar", { n: 3, dmg: 15, r: 6, color: 0xffd480 }), M("Drone Strike", 10, "clones", { n: 4, dmg: 8, color: 0xffb020 })],
  },  verdant: {
    aw0: [M("Solar Beam", 9, "beam", { len: 80, width: 3.4, dur: 1.1, dmg: 19, color: 0xd8ff6a }), M("Seed Barrage", 7, "bolts", { n: 6, dmg: 5, r: 3.5, speed: 70, spread: 0.5, size: 1, color: 0x5be37d }), M("Root Chain", 8, "chain", { n: 5, dmg: 8, range: 40, color: 0x1fa84a }), M("Overgrowth", 10, "fissure", { n: 9, dmg: 11, size: 8, color: 0x5be37d })],
  },  chrono: {
    aw0: [M("Clockwork Beam", 9, "beam", { len: 80, width: 3, dur: 1, dmg: 19, color: 0xffe066 }), M("Hourglass Rain", 9, "rain", { n: 8, dmg: 9, r: 7, spread: 11, color: 0xd4a000 }), M("Paradox Clones", 10, "clones", { n: 5, dmg: 7, color: 0xffe066 }), M("Rewind Chain", 8, "chain", { n: 5, dmg: 8, range: 40, color: 0xfff3b0 })],
  },  magma: {
    aw0: [M("Magma Beam", 9, "beam", { len: 70, width: 4, dur: 1.1, dmg: 21, color: 0xff5a1f }), M("Ash Rain", 9, "rain", { n: 9, dmg: 9, r: 8, spread: 12, color: 0xd42a00 }), M("Fissure Line", 10, "fissure", { n: 10, dmg: 12, size: 9, color: 0xff5a1f }), M("Lava Pillars", 9, "pillar", { n: 3, dmg: 15, r: 6, color: 0xffa060 })],
  },  prism: {
    aw0: [M("Spectrum Beam", 9, "beam", { len: 90, width: 3, dur: 1, dmg: 20, color: 0xc8f6ff }), M("Shard Rain", 9, "rain", { n: 10, dmg: 8, r: 6, spread: 12, color: 0x7ad8ff }), M("Crystal Pillars", 9, "pillar", { n: 3, dmg: 14, r: 6, color: 0xffffff }), M("Light Chain", 8, "chain", { n: 6, dmg: 7, range: 45, color: 0xc8f6ff })],
  },  thief: {
    aw0: [M("Shadow Heist", 10, "clones", { n: 5, dmg: 7, color: 0x4ff0c8 }), M("Coin Rain", 9, "rain", { n: 10, dmg: 8, r: 6, spread: 12, color: 0xffd23b }), M("Thief's Chain", 8, "chain", { n: 5, dmg: 8, range: 40, color: 0x4ff0c8 }), M("Vanishing Rush", 7, "rush", { hits: 14, dmg: 1.4, fin: 10, fwd: 60, up: 20, range: 14, orbit: true, color: 0x18b890 })],
  },  beast: {
    aw0: [M("Spirit Howl", 9, "nova", { r: 18, dmg: 13, charge: 0.35, crater: 0, up: 28, color: 0xffae42 }), M("Feather Rain", 9, "rain", { n: 10, dmg: 8, r: 6, spread: 12, color: 0xffe0a0 }), M("Pack Hunt", 10, "clones", { n: 5, dmg: 7, color: 0xffae42 }), M("Stampede Rush", 7, "rush", { hits: 14, dmg: 1.4, fin: 11, fwd: 70, up: 24, range: 14, color: 0xd47a00 })],
  },  sound: {
    aw0: [M("Sub Woofer", 9, "nova", { r: 18, dmg: 14, charge: 0.3, crater: 0, up: 26, color: 0xd6ff3b }), M("Note Rain", 9, "rain", { n: 10, dmg: 8, r: 6, spread: 12, color: 0xff4ad6 }), M("Feedback Loop", 8, "chain", { n: 6, dmg: 7, range: 42, color: 0xd6ff3b }), M("Drum Roll", 7, "rush", { hits: 16, dmg: 1.3, fin: 10, fwd: 60, up: 22, range: 14, color: 0x8acc00 })],
  },  glacier: {
    aw0: [M("Blizzard Beam", 9, "beam", { len: 80, width: 3.6, dur: 1.1, dmg: 19, color: 0x9fe8ff }), M("Hailstorm", 9, "rain", { n: 10, dmg: 8, r: 7, spread: 12, color: 0xe0f8ff }), M("Ice Pillars", 9, "pillar", { n: 3, dmg: 15, r: 6, color: 0x9fe8ff }), M("Frost Chain", 8, "chain", { n: 5, dmg: 8, range: 40, color: 0x3aa8e0 })],
  },  ink: {
    aw0: [M("Calligraphy Beam", 9, "beam", { len: 80, width: 3.4, dur: 1.1, dmg: 20, color: 0xff3b4e }), M("Ink Rain", 9, "rain", { n: 10, dmg: 8, r: 6, spread: 12, color: 0x3a3060 }), M("Brush Chain", 8, "chain", { n: 6, dmg: 8, range: 45, color: 0xff3b4e }), M("Thousand Strokes", 7, "rush", { hits: 16, dmg: 1.4, fin: 11, fwd: 70, up: 24, range: 14, color: 0x3a3060 })],
  },  comet: {
    aw0: [M("Starbeam", 9, "beam", { len: 90, width: 3.4, dur: 1.1, dmg: 20, color: 0x7ab8ff }), M("Meteor Shower", 9, "rain", { n: 10, dmg: 8, r: 7, spread: 12, color: 0xfff3b0 }), M("Constellation", 8, "chain", { n: 6, dmg: 8, range: 45, color: 0x7ab8ff }), M("Comet Rush", 7, "rush", { hits: 14, dmg: 1.5, fin: 12, fwd: 80, up: 26, range: 14, color: 0x2a5cff })],
  },  sand: {
    aw0: [M("Sand Burst", 9, "nova", { r: 18, dmg: 14, charge: 0.35, crater: 0, up: 26, color: 0xe8b860 }), M("Sand Rain", 9, "rain", { n: 10, dmg: 8, r: 7, spread: 12, color: 0xd8b88a }), M("Dune Fissure", 10, "fissure", { n: 9, dmg: 11, size: 8, color: 0xe8b860 }), M("Sand Pillars", 9, "pillar", { n: 3, dmg: 15, r: 6, color: 0xb07a28 })],
  },  plasma: {
    aw0: [M("Plasma Beam", 9, "beam", { len: 85, width: 3, dur: 1, dmg: 20, color: 0xc86bff }), M("Star Rain", 9, "rain", { n: 10, dmg: 8, r: 6, spread: 12, color: 0x5ef0ff }), M("Phantom Line", 7, "dashline", { dist: 45, dmg: 16, color: 0xc86bff }), M("Blade Rush", 7, "rush", { hits: 16, dmg: 1.4, fin: 11, fwd: 70, up: 24, range: 14, orbit: true, color: 0x7a1fff })],
  },  umbra: {
    aw3: [M("Abyss Cannon", 8, "beam", { len: 140, width: 6, dur: 1.5, dmg: 40, color: 0xff1f4b }), M("Eclipse Rain", 8, "rain", { n: 14, dmg: 10, r: 8, spread: 14, color: 0xb3002a }), M("Sovereign Chain", 7, "chain", { n: 9, dmg: 12, range: 70, color: 0xff4a6a }), M("Dread Onslaught", 6, "rush", { hits: 24, dmg: 1.7, fin: 18, fwd: 130, up: 35, range: 20, orbit: true, color: 0xff1f4b })],
    aw0: [M("Void Cannon", 9, "beam", { len: 110, width: 4.5, dur: 1.2, dmg: 30, color: 0xd0213f }), M("Dark Rain", 9, "rain", { n: 10, dmg: 8, r: 7, spread: 12, color: 0x8a0f2a }), M("Shadow Chain", 8, "chain", { n: 6, dmg: 9, range: 55, color: 0xff4a6a }), M("Dread Rush", 7, "rush", { hits: 18, dmg: 1.5, fin: 14, fwd: 100, up: 30, range: 16, orbit: true, color: 0xd0213f })],
  },  stormfire: {
    aw0: [M("Plasma Cannon", 9, "beam", { len: 110, width: 4, dur: 1.3, dmg: 30, color: 0xffa020 }), M("Meteor Storm", 9, "rain", { n: 9, dmg: 9, r: 7, spread: 11, color: 0xff5a1a }), M("Thunder Chain", 8, "chain", { n: 7, dmg: 9, range: 60, color: 0xfff27a }), M("Inferno Rush", 7, "rush", { hits: 20, dmg: 1.4, fin: 14, fwd: 110, up: 30, range: 18, orbit: true, color: 0xff7a1a })],
  },

  astral: {
    aw0: [M("Comet Volley", 7, "bolts", { n: 6, dmg: 4.5, r: 4, speed: 85, homing: 0.8, spread: 0.5, size: 1.2, color: 0x8f9bff }), M("Celestial Pillar", 9, "pillar", { n: 3, dmg: 12, r: 6, color: 0xbfc6ff }), M("Nebula Beam", 9, "beam", { len: 70, width: 3, dur: 1.0, dmg: 18, color: 0x8f9bff }), M("Singularity", 11, "vortex", { r: 18, dur: 1.6, dmg: 14, color: 0x8f9bff })],
  },
};
// one-line descriptions written from each move's numbers
const DESC = {
  rush: (p) => `Blitz them with ${p.hits} hits${p.orbit ? " from every side" : ""}, then send them flying.`,
  nova: (p) => `${p.pull ? "Pull everyone in, then explode" : "Charge up and explode"} in a ${p.r}-stud blast${p.crater ? " that craters the ground" : ""}.`,
  bolts: (p) => `Fire ${p.n} ${p.homing ? "homing " : ""}blasts that explode on impact.`,
  beam: (p) => `A ${p.len}-stud beam that burns through everyone in its path.`,
  rain: (p) => `Call ${p.n} strikes down from the sky onto your target.`,
  grab: (p) => ({ sky: "Grab them, carry them into the sky and spike them down.", spin: "Grab them, spin them around you and hurl them.", slam: "Grab them and smash them into the ground again and again." })[p.mode],
  chain: (p) => `Teleport-strike up to ${p.n} enemies in a row.`,
  vortex: (p) => `Open a vortex that drags everyone in, then bursts.`,
  fissure: (p) => `Rip a ${p.n}-crater fissure through the ground ahead.`,
  juggle: () => "Launch them sky-high, chase them up and spike them back down.",
  clones: (p) => `Send ${p.n} clones of yourself at the nearest enemies.`,
  counter: () => "Brief counter stance. If they hit you, they eat a brutal combo.",
  dashline: (p) => `Streak ${p.dist} studs forward; everything you pass gets blasted a moment later.`,
  pillar: (p) => `Mark up to ${p.n} enem${p.n > 1 ? "ies" : "y"}; a pillar of light crashes down on them.`,
};
// Ascension III awakened moves
TIER_MOVES.deadeye.aw3 = [M("Freedom Rain", 9, "rain", { n: 8, dmg: 9, r: 7, spread: 11, color: 0xff3050 }), M("Stars and Stripes", 7, "bolts", { n: 9, dmg: 4, r: 3, speed: 130, homing: 1, spread: 0.4, size: 1, color: 0x3d6bff }), M("Patriot Beam", 10, "beam", { len: 110, width: 3.5, dur: 1.2, dmg: 30, color: 0xff3050 }), M("Liberty Bell", 10, "nova", { r: 26, dmg: 20, charge: 0.4, up: 45, crater: 14, color: 0xffffff })];
TIER_MOVES.speedster.aw3 = [M("Lightspeed Rush", 7, "rush", { hits: 22, dmg: 1.3, fin: 14, fwd: 120, up: 30, range: 20, orbit: true, color: 0x7af0ff }), M("Chain Storm", 8, "chain", { n: 8, dmg: 9, range: 60, color: 0xfff27a }), M("Photon Line", 6, "dashline", { dist: 110, dmg: 20, color: 0x7af0ff }), M("Afterimage Swarm", 9, "clones", { n: 8, dmg: 8, color: 0x60e8ff })];
TIER_MOVES.brawler.aw3 = [M("Championship Flurry", 8, "rush", { hits: 26, dmg: 1.4, fin: 18, fwd: 110, up: 35, range: 18, orbit: true, color: 0xffd23b }), M("Haymaker Uppercut", 8, "juggle", { dmg: 26, color: 0xffd23b }), M("Rope-a-Dope", 8, "counter", { dmg: 32, color: 0xff3b4e }), M("Title Lunge", 7, "dashline", { dist: 60, dmg: 22, color: 0xffd23b })];
TIER_MOVES.shadow.aw3 = [M("Cosmic Ray", 9, "beam", { len: 120, width: 4.5, dur: 1.4, dmg: 34, color: 0x9a6bff }), M("Meteor Shower", 9, "rain", { n: 10, dmg: 10, r: 8, spread: 12, color: 0xb48cff }), M("Black Hole", 10, "vortex", { r: 22, dur: 1.8, dmg: 20, color: 0x2a1a6e }), M("Constellation Strike", 8, "chain", { n: 8, dmg: 10, range: 60, color: 0xd9c8ff })];
export const TIER_DEFS = {}; // id -> { name, cd, t, p, desc }
const tierList = (style, key) => (TIER_MOVES[style] && TIER_MOVES[style][key] ? TIER_MOVES[style][key].map((m, i) => { const id = `${style}_${key}_${i + 1}`; const d = Object.assign({ id, desc: DESC[m.t](m.p) }, m); TIER_DEFS[id] = d; return d; }) : null);
for (const id of Object.keys(TIER_MOVES)) { for (const k of ["x2", "aw0", "aw1", "aw2", "aw3"]) tierList(id, k); }
const tierMoves = (style, key) => (TIER_MOVES[style] && TIER_MOVES[style][key] ? TIER_MOVES[style][key].map((m, i) => TIER_DEFS[`${style}_${key}_${i + 1}`]) : null);

// the full style definition for a fighter. asc: 0 = base, 1 = Ascension I, 2 = Ascension II
export function styleDef(id, asc) {
  const b = STYLES[id]; let d = b;
  if (asc >= 1 && ASCENSIONS[id]) d = Object.assign({}, b, ASCENSIONS[id], { base: b, asc: 1 });
  if (asc >= 2 && ASCENSIONS2[id]) d = Object.assign({}, d, ASCENSIONS2[id], { moves: tierMoves(id, "x2"), asc: 2 });
  if (asc >= 3 && ASCENSIONS3[id]) d = Object.assign({}, d, ASCENSIONS3[id], { asc: 3 });
  return Object.assign({}, d, { awakeMoves: tierMoves(id, "aw" + (d.asc || 0)) || tierMoves(id, "aw0") });
}

export const AV = {
  skins: ["#ffd7b5", "#f1c27d", "#e0ac69", "#c68642", "#a5694f", "#8d5524", "#5c3a21", "#3b2219", "#f4e04d", "#9ad3ff", "#b3f2c2", "#d9b8ff"],
  colors: ["#ff3b4e", "#ff8a2b", "#ffd23b", "#47e06e", "#2fd8ff", "#3b6bff", "#a26bff", "#ff5ab8", "#ffffff", "#9aa3b5", "#3a3f4d", "#14161c", "#7a4a2b", "#1e7a4a", "#1d2f6e", "#6e1d2f"],
  eyes: ["#1a1420", "#3b6bff", "#2fd8ff", "#47e06e", "#7a4a2b", "#a26bff", "#ff3b4e", "#ffd23b"],
  faces: ["smile", "grin", "focus", "shades", "angry", "happy", "smirk", "visor", "wink", "surprised", "sleepy", "cool", "stars", "robot", "cat", "tough"],
  hairs: ["none", "spiky", "buzz", "long", "ponytail", "mohawk", "puff", "cap", "beanie", "afro", "bun", "braids", "curly", "sidepart", "flowing", "twintails"],
  hats: ["none", "cap", "backcap", "beanie", "crown", "tophat", "cowboy", "helmet", "bandana", "wizard", "headphones"],
  shirts: ["tee", "stripe", "split", "hoodie", "jacket", "tank", "gi", "jersey", "suit", "armor", "flame", "star", "zip"],
  legs: ["pants", "shorts", "cargo", "stripe", "armor"],
  shoeStyles: ["sneaker", "boot", "hightop"],
  gloves: ["none", "gloves", "fingerless", "gauntlets"],
  accs: ["none", "scarf", "cape", "headband", "horns", "halo", "backpack", "goggles", "wings", "jetpack", "sword", "mask", "chain", "bowtie", "shoulderpads", "shield"],
  builds: ["classic", "slim", "buff"],
  trails: ["none", "neon", "fire", "rainbow", "sparkle", "smoke", "lightning", "bubbles", "stars", "ghost", "comet", "embers", "aurora", "galaxy", "storm", "dragon", "legend"], // the last 7 unlock with levels
};

export const DEFAULT_AVATAR = {
  name: "", build: "classic", skin: "#f1c27d", face: "focus", eyeColor: "#1a1420", hair: "spiky", hairColor: "#14161c",
  hat: "none", hatColor: "#14161c",
  shirt: "hoodie", shirtColor: "#3b6bff", shirt2: "#ffffff", legs: "pants", pants: "#14161c", shoeStyle: "sneaker", shoes: "#ffffff",
  gloves: "none", gloveColor: "#14161c",
  acc: "scarf", accColor: "#ff3b4e", acc2: "none", acc2Color: "#ffd23b", neon: "#2fd8ff",
  trail: "neon", trailColor: "#2fd8ff",
};

export function randomAvatar(seed) {
  let s = seed >>> 0 || (Math.random() * 1e9) >>> 0;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = (a) => a[Math.floor(r() * a.length)];
  const maybe = (a, k) => (r() < k ? p(a.slice(1)) : a[0]); // "none" most of the time
  return {
    name: "", build: p(AV.builds), skin: p(AV.skins.slice(0, 8)), face: p(AV.faces), eyeColor: r() < 0.6 ? AV.eyes[0] : p(AV.eyes), hair: p(AV.hairs), hairColor: p(AV.colors),
    hat: maybe(AV.hats, 0.3), hatColor: p(AV.colors),
    shirt: p(AV.shirts), shirtColor: p(AV.colors), shirt2: p(AV.colors), legs: p(AV.legs), pants: p(AV.colors), shoeStyle: p(AV.shoeStyles), shoes: p(AV.colors),
    gloves: maybe(AV.gloves, 0.35), gloveColor: p(AV.colors),
    acc: p(AV.accs), accColor: p(AV.colors), acc2: maybe(AV.accs, 0.25), acc2Color: p(AV.colors), neon: p(AV.colors.slice(0, 8)),
    trail: maybe(AV.trails.slice(0, 10), 0.35), trailColor: p(AV.colors.slice(0, 9)),
  };
}

export const BOT_NAMES = ["Vex", "Kairo", "Juno", "Rook", "Mika", "Dax", "Nova", "Zed", "Lumi", "Bolt", "Ash", "Kit", "Rex", "Ivy", "Orin", "Pax", "Sora", "Tav"];

export const DIFFICULTY = {
  easy:   { react: 0.55, block: 0.15, aggro: 0.45, moves: 0.25, dmg: 0.7, dash: 0.1 },
  normal: { react: 0.32, block: 0.35, aggro: 0.7,  moves: 0.55, dmg: 0.9, dash: 0.25 },
  hard:   { react: 0.16, block: 0.6,  aggro: 0.9,  moves: 0.85, dmg: 1.0, dash: 0.45 },
};

export const CREDITS = [
  ["Liberty's revolver: “Pythonlike Revolver”", "by Obi-Wanya (sketchfab.com/Obi-Wanya) — CC BY 4.0 (textures resized)"],
  ["Map: “Bloom Light and Mountain”", "by Nurfaamk Cyform — CC BY 4.0 (simplified and compressed for the graphics modes)"],
  ["Pixel effects: VFX Free Pack", "by CodeManu — codemanu.itch.io/vfx-free-pack"],
  ["Particles: Particle Pack", "by Kenney — kenney.nl (CC0)"],
  ["Galaxy: “Need some space?”", "by Loïc Norgeot — CC BY 4.0 (sketchfab.com/norgeotloic)"],
  ["Earth: “Realistic Earth 8K”", "by Shady Tex — CC BY 4.0 (sketchfab.com/ShadyTex4u)"],
  ["Moon: “Moon”", "by Nestaeric — CC BY 4.0 (sketchfab.com/Nestaeric)"],
  ["Black hole: “Theia Prime F - The Black Hole”", "by ADITYA 3D — CC BY 4.0 (sketchfab.com/aditya299792)"],
  ["City Planet: “This Side of Moon - Day 26 #3DInktober2019-Dark”", "by MMKH — CC BY 4.0 (sketchfab.com/mmkh)"],
  ["City on the City Planet: “Modular City”", "by re1monsen — CC BY 4.0 (sketchfab.com/re1monsen)"],
  ["Earth's rings + Proxima b: from “Proxima Centauri Star System”", "by ADITYA 3D — CC BY 4.0 (sketchfab.com/aditya299792)"],
  ["3D engine: three.js", "MIT License"],
  ["Avatars, fighting styles, moves, aura and sounds", "made for Nova OS"],
];
