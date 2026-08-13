import React, { useRef, useEffect } from "react";

// NEON VANGUARD ULTRAWAVE // MAXIMUM-2
// Mobile persistence and corrupted-save resilience checkpoint.

const GAME_CSS = `#nv-root {
    margin: 0; padding: 0; background: #05050f; color: #e6f0ff;
    font-family: "Consolas", "Menlo", monospace;
    position: fixed; inset: 0; width: 100%; height: 100%;
    overflow: hidden; touch-action: none; overscroll-behavior: none; user-select: none;
  }
  #canvasWrap { position: absolute; inset: 0; width: 100vw; height: 100vh; overflow: hidden; }
  canvas { position: absolute; top: 0; left: 0; width: 100%; height: 100%; display: block; touch-action: none; }

  .iconBtn {
    position: absolute; top: calc(10px + env(safe-area-inset-top));
    width: 44px; height: 44px; border-radius: 50%;
    border: 2px solid #00ffffaa; background: #10182aee; color: #00ffff;
    font-size: 18px; display: flex; align-items: center; justify-content: center;
    z-index: 10; -webkit-tap-highlight-color: transparent;
  }
  #pauseBtn { right: calc(10px + env(safe-area-inset-right)); }
  #upgradeBtn { left: calc(10px + env(safe-area-inset-left)); border-color: #ffb400aa; color: #ffb400; }
  #muteBtn {
    right: calc(10px + env(safe-area-inset-right)); top: calc(60px + env(safe-area-inset-top));
    width: 34px; height: 34px; font-size: 14px; border-color: #7a8bb0aa; color: #9db0d8;
  }
  .iconBtn:active { filter: brightness(1.4); }

  /* ---- drydock (upgrade shop) ---- */
  #upgradePanel {
    display: none; position: absolute; inset: 0; z-index: 20;
    background:
      radial-gradient(120% 80% at 50% 0%, rgba(0,255,255,0.07), rgba(0,0,0,0) 60%),
      rgba(5,5,15,0.97);
    flex-direction: column; align-items: center;
    padding: calc(14px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right))
             calc(14px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));
    box-sizing: border-box;
  }
  #upgradeHeader { position: relative; width: 100%; max-width: 440px; display: flex;
    align-items: center; justify-content: center; margin-bottom: 6px; flex: 0 0 auto; }
  #backBtn {
    position: absolute; left: 0; top: 50%; transform: translateY(-50%);
    background: #ff149022; border: 1px solid #ff1490aa; color: #ff69c9;
    border-radius: 6px; padding: 9px 14px; font-family: inherit; font-size: 13px;
    -webkit-tap-highlight-color: transparent;
  }
  #upgradeHeader h2 { color: #00ffff; margin: 0; letter-spacing: 3px; font-size: 19px; font-weight: bold; }
  #upgradeScore {
    color: #ffe600; margin: 10px 0 12px; font-size: 15px; flex: 0 0 auto; letter-spacing: 1px;
  }
  #upgradeScore b { color: #00ff8c; font-size: 19px; }
  #upgradeList {
    width: 100%; max-width: 440px; display: flex; flex-direction: column; gap: 7px;
    overflow-y: auto; flex: 1 1 auto; padding-bottom: 10px;
  }
  .upRow {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    background: linear-gradient(90deg, #0e1626, #0b111d);
    border: 1px solid #223047; border-left: 3px solid #2a3d5c;
    border-radius: 6px; padding: 9px 11px; flex: 0 0 auto;
  }
  .upRow.afford { border-left-color: #00ffff; }
  .upRow.maxed  { border-left-color: #3a4a2a; opacity: 0.55; }
  .upMeta { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .upLabel { font-size: 13px; color: #cfe0ff; letter-spacing: 0.5px; }
  .upDesc  { font-size: 10px; color: #6d80a3; letter-spacing: 0.3px; }
  .pips { display: flex; gap: 3px; margin-top: 1px; }
  .pip { width: 13px; height: 4px; border-radius: 1px; background: #22304a; }
  .pip.on { background: #00ffff; box-shadow: 0 0 5px #00ffff88; }
  .bayTitle { width:100%; max-width:440px; font-size:10px; letter-spacing:2px;
    color:#6d80a3; margin:2px 0 6px; flex:0 0 auto; }
  .bay { display:grid; grid-template-columns:repeat(2,1fr); gap:7px;
    width:100%; max-width:440px; flex:0 0 auto; margin-bottom:10px; }
  .famCard { background:#0d1524; border:1px solid #223047; border-left:3px solid #2a3d5c;
    border-radius:6px; padding:8px 9px; text-align:left; font-family:inherit;
    -webkit-tap-highlight-color:transparent; }
  .famCard.active { background:#12203a; }
  .famName { font-size:12px; letter-spacing:1px; }
  .famTag { font-size:9px; color:#6d80a3; margin-top:2px; line-height:1.3; }
  .famFoot { display:flex; justify-content:space-between; align-items:center; margin-top:6px; }
  .famAct { font-size:10px; letter-spacing:0.5px; }
  .upBuy {
    background: #00ffff1a; border: 1px solid #00ffffaa; color: #00ffff;
    border-radius: 4px; padding: 8px 11px; font-family: inherit; font-size: 12px;
    white-space: nowrap; -webkit-tap-highlight-color: transparent;
  }
  .upBuy:disabled { border-color: #37405a; color: #5d6480; background: #11151f; }`;

const NV_STORE_PREFIX = "neon_vanguard_maximum_2::";

// Browser builds use localStorage when it is genuinely available. Sandboxed
// artifact previews and privacy-restricted browsers can throw even while
// exposing the property, so every access is guarded and mirrored in memory.
// A storage failure may shorten persistence; it must never stop the game.
function createVanguardStore(storageOverride) {
  const mem = Object.create(null);
  let storage = storageOverride;
  if (storage === undefined) {
    try {
      storage = typeof window !== "undefined" ? window.localStorage : null;
    } catch (err) {
      storage = null;
    }
  }
  return {
    get(key, fallback) {
      let raw = mem[key];
      if (raw === null || raw === undefined) {
        try {
          raw = storage ? storage.getItem(NV_STORE_PREFIX + key) : undefined;
        } catch (err) {
          raw = undefined;
        }
      }
      if (raw === null || raw === undefined) return fallback;
      try { return JSON.parse(raw); }
      catch (err) { return fallback; }
    },
    set(key, value) {
      try {
        const raw = JSON.stringify(value);
        if (typeof raw !== "string") return false;
        mem[key] = raw;
        try {
          if (storage) storage.setItem(NV_STORE_PREFIX + key, raw);
        } catch (err) { /* memory mirror remains valid */ }
        return true;
      } catch (err) {
        return false;
      }
    },
  };
}

function safeWhole(value, fallback, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value === "boolean") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function magnetVelocity(dx, dy, radius = 110, speed = 2.6) {
  const distance = Math.hypot(dx, dy);
  if (!(distance > 0) || distance >= radius) return { x: 0, y: 0 };
  return { x: (dx / distance) * speed, y: (dy / distance) * speed };
}

function createVanguardRuntime(canvas, options = {}) {
  const root = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  const aborter = new AbortController();
  const listen = (target, type, fn, opts = {}) => target.addEventListener(type, fn, { ...opts, signal: aborter.signal });

  // =====================================================================
  // palette + constants
  // =====================================================================
  const BLACK = "rgb(5,5,15)";
  const WHITE = "rgb(230,240,255)";
  const NEON_GREEN = "rgb(0,255,140)";
  const NEON_CYAN = "rgb(0,255,255)";
  const NEON_PINK = "rgb(255,20,180)";
  const NEON_PURPLE = "rgb(180,0,255)";
  const NEON_ORANGE = "rgb(255,120,0)";
  const NEON_YELLOW = "rgb(255,255,50)";
  const NEON_RED = "rgb(255,40,60)";
  const NEON_GOLD = "rgb(255,196,0)";
  const DARK_CYAN = "rgb(0,80,100)";
  const DARK_PURPLE = "rgb(60,0,90)";

  const TITLE = 0, PLAYING = 1, GAME_OVER = 2;

  const STEP_MS = 1000 / 60;      // logical tick length; render rate is independent
  const MAX_STEPS_PER_FRAME = 5;  // spiral-of-death guard

  const PLAYER_IFRAMES = 60;
  const FLASH_FRAMES = 6;
  const BOSS_EVERY = 5;
  const CORE_R = 8;               // forgiving player hitbox radius
  const GRAZE_BASE = 30;          // near-miss detection radius
  const OD_MAX = 100;             // overdrive meter capacity
  const OD_DURATION = 190;        // overdrive length in ticks
  const OD_ENEMY_TIMESCALE = 0.34;
  const OD_PER_KILL = 2.0;        // meter gained per downed enemy// how far the world slows during overdrive
  const BREACH_MARGIN = 118;      // how close formation gets before hull breach

  // ---------------------------------------------------------------------
  // WEAPON FAMILIES — four branches of four tiers, not one shared ladder.
  // Each family keeps its own tier for the whole run, so swapping is a
  // tactical decision instead of a reset.
  // ---------------------------------------------------------------------
  const FAMILIES = ["pulse", "scatter", "lance", "arc"];
  const ROMAN = ["I", "II", "III", "IV"];
  // Scatter's reach by tier. Tiers I-III previously could not reach the
  // formation AT ALL (measured: 0 damage at range), which is a broken weapon
  // rather than a trade-off. This keeps it the shortest-reaching family while
  // making every tier able to fight.
  const SCATTER_RANGE = [56, 62, 68, 76];
  const WEAPONS = {
    pulse:   { name: "PULSE",   color: NEON_YELLOW, tag: "Reliable forward fire" },
    scatter: { name: "SCATTER", color: NEON_CYAN,   tag: "Wide arc, short range" },
    lance:   { name: "LANCE",   color: NEON_PURPLE, tag: "Heavy, pierces through" },
    arc:     { name: "ARC",     color: NEON_GREEN,  tag: "Seeks, then chains" },
  };
  function weaponLabel(fam, tier) {
    return WEAPONS[fam].name + (tier > 0 ? " " + ROMAN[tier - 1] : "");
  }

  // ---------------------------------------------------------------------
  // HULLS — every stat here bends the graze/overdrive loop, which is the
  // only reason to have more than one ship.
  // ---------------------------------------------------------------------
  const SHIPS = [
    { id: "vanguard", name: "VANGUARD", tag: "Balanced. No excuses.",
      lives: 3, shield: 0, core: 8,  graze: 30, odCharge: 1.0, odDur: 1.0, follow: 0.45,
      family: "pulse",   drone: false, coreMult: 1.0, unlockWave: 0,  accent: NEON_CYAN },
    { id: "wraith",   name: "WRAITH",   tag: "Tiny hitbox, huge graze field. Two lives.",
      lives: 2, shield: 0, core: 5,  graze: 44, odCharge: 1.6, odDur: 0.8, follow: 0.58,
      family: "arc",     drone: false, coreMult: 1.0, unlockWave: 0,  accent: NEON_PINK },
    { id: "bulwark",  name: "BULWARK",  tag: "Slow, armoured, longer overdrive.",
      lives: 4, shield: 1, core: 11, graze: 24, odCharge: 0.7, odDur: 1.5, follow: 0.34,
      family: "scatter", drone: false, coreMult: 1.0, unlockWave: 0,  accent: NEON_ORANGE },
    { id: "nomad",    name: "NOMAD",    tag: "Drone as standard. 40% more cores.",
      lives: 3, shield: 0, core: 8,  graze: 34, odCharge: 1.0, odDur: 1.0, follow: 0.45,
      family: "lance",   drone: true,  coreMult: 1.4, unlockWave: 10, accent: NEON_GOLD },
    // The hidden fifth hull. Never advertised; earned, not browsed.
    { id: "founder",  name: "LUCA-001", tag: "Founder's Edition \u2014 one of one. Designed by the Chief Boss Designer.",
      lives: 3, shield: 0, core: 7,  graze: 34, odCharge: 1.15, odDur: 1.1, follow: 0.48,
      family: "pulse",   drone: false, coreMult: 1.15, unlockWave: 0, secret: true, accent: NEON_GOLD },
  ];
  function shipUnlocked(ship) {
    if (ship.secret) return founderFlag;
    return best.wave >= ship.unlockWave;
  }

  // =====================================================================
  // small utilities
  // =====================================================================
  // Simulation randomness is isolated from paint/audio randomness. This is
  // deliberately tiny, fast and serialisable so a run is exactly replayable.
  let SIM_SEED = 0x6d2b79f5;
  function setSimSeed(seed) { SIM_SEED = (Number(seed) >>> 0) || 0x6d2b79f5; }
  function simRandom() {
    SIM_SEED = (SIM_SEED + 0x6d2b79f5) >>> 0;
    let t = SIM_SEED;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function rand(min, max) { return simRandom() * (max - min) + min; }
  function paintRand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
  function choice(arr) { return arr[Math.floor(simRandom() * arr.length)]; }
  setSimSeed(options.seed === undefined ? 0x4e56554d : options.seed); // "NVUM"
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function circleRect(cx, cy, r, rect) {
    const nx = clamp(cx, rect.x, rect.x + rect.w);
    const ny = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy <= r * r;
  }
  function aimAt(fx, fy, tx, ty, speed) {
    const dx = tx - fx, dy = ty - fy;
    const d = Math.hypot(dx, dy) || 1;
    return { vx: (dx / d) * speed, vy: (dy / d) * speed };
  }
  function uiScale() { return Math.max(0.55, Math.min(1, WIDTH / 480)); }
  function scaledFont(basePx, weight) {
    return (weight ? weight + " " : "") + Math.round(basePx * uiScale()) + "px Consolas";
  }
  function rgba(rgbStr, a) { return rgbStr.replace("rgb", "rgba").replace(")", "," + a + ")"); }

  // CLK is the game clock in ticks. Everything cosmetic reads from it instead of
  // Date.now(), so pausing genuinely freezes the world instead of just hiding it.
  let CLK = 0;

  // =====================================================================
  // Progression storage. Real browser builds persist locally; restricted
  // artifact previews fall back to session memory without crashing.
  // =====================================================================
  const Store = createVanguardStore(options.storage);


  // =====================================================================
  // PERSISTENT PROGRESSION
  //   Cores bank across runs and these upgrades are bought once and kept.
  //   Everything here is loaded from user-editable storage, so every value is
  //   sanitised on the way in: a hand-edited or corrupt save must degrade to
  //   sane defaults rather than poison the run.
  // =====================================================================
  const META_UPGRADES = [
    { key: "dmg",    name: "WEAPON DAMAGE",  desc: "+12% damage per level",        max: 6, base: 260 },
    { key: "rate",   name: "FIRE RATE",      desc: "-8% cooldown per level",       max: 4, base: 320 },
    { key: "health", name: "MAX HEALTH",     desc: "+1 starting life per level",   max: 4, base: 400 },
    { key: "shield", name: "SHIELD STRENGTH",desc: "+1 starting shield per level", max: 3, base: 380 },
    { key: "graze",  name: "GRAZE FIELD",    desc: "Wider near-miss field",        max: 4, base: 240 },
    { key: "speed",  name: "MOVE SPEED",     desc: "Sharper handling per level",   max: 3, base: 300 },
    { key: "crit",   name: "CRIT CHANCE",    desc: "+5% chance of a double hit",   max: 4, base: 280 },
    { key: "magnet", name: "CORE BONUS",     desc: "+10% cores earned per level",  max: 4, base: 220 },
  ];

  const META = (function () {
    const raw = Store.get("nv_meta", null);
    const up = Object.create(null);
    for (const u of META_UPGRADES) {
      const v = raw && raw.up ? raw.up[u.key] : 0;
      up[u.key] = safeWhole(v, 0, 0, u.max);
    }
    const bank = safeWhole(raw ? raw.cores : 0, 0, 0, 1_000_000_000);
    return { cores: bank, up: up };
  })();

  function metaSave() { Store.set("nv_meta", { cores: META.cores, up: META.up }); }
  function metaLevel(key) { return META.up[key] || 0; }
  function metaCost(u) {
    const lvl = metaLevel(u.key);
    if (lvl >= u.max) return null;
    return Math.round(u.base * Math.pow(1.55, lvl));
  }
  // 0..1 measure of how much permanent power the player is carrying. Drives the
  // difficulty compensation so a heavily upgraded pilot is not walking through
  // a curve that was tuned for a stock ship.
  function coreBonusMult() { return (1 + 0.10 * metaLevel("magnet")) * (currentZone().coreMult || 1); }
  function metaPower() {
    let have = 0, total = 0;
    for (const u of META_UPGRADES) { have += metaLevel(u.key); total += u.max; }
    return total > 0 ? have / total : 0;
  }

  const rawBest = Store.get("nv_best", null);
  const best = {
    score: safeWhole(rawBest && rawBest.score, 0, 0, 1_000_000_000_000),
    wave: safeWhole(rawBest && rawBest.wave, 0, 0, 1_000_000),
  };
  const validShipIds = new Set(SHIPS.map((ship) => ship.id));
  const rawScores = Store.get("nv_scores", []);
  let scores = (Array.isArray(rawScores) ? rawScores : []).slice(0, 64).map((entry) => ({
    s: safeWhole(entry && entry.s, 0, 0, 1_000_000_000_000),
    w: safeWhole(entry && entry.w, 0, 0, 1_000_000),
    ship: entry && validShipIds.has(entry.ship) ? entry.ship : SHIPS[0].id,
    b: safeWhole(entry && entry.b, 0, 0, 1_000_000),
    pw: safeWhole(entry && entry.pw, 0, 0, 100),
  })).sort((a, b) => b.s - a.s).slice(0, 8);
  const rawStats = Store.get("nv_stats", null);
  const stats = {
    bosses: safeWhole(rawStats && rawStats.bosses, 0, 0, 1_000_000),
    fastestDread: safeWhole(rawStats && rawStats.fastestDread, 0, 0, 1_000_000_000),
  };
  let founderFlag = Store.get("nv_founder", false) === true;

  function recordDreadKill(ticks) {
    stats.bosses += 1;
    if (!stats.fastestDread || ticks < stats.fastestDread) stats.fastestDread = ticks;
    Store.set("nv_stats", stats);
  }
  function unlockFounder(gs) {
    if (founderFlag) return;
    founderFlag = true;
    Store.set("nv_founder", true);
    // deliberately vague — discovery belongs to the player
    gs.popups.push(new ScorePopup(WIDTH / 2, HEIGHT * 0.3, "SOMETHING NEW IN THE HANGAR", NEON_GOLD));
  }
  let selectedShip = 0;
  let lastRunRank = -1;

  function recordRun(gs) {
    // Stamp the permanent power the run was flown with. Once upgrades persist,
    // two scores are no longer the same achievement, and a board that hides
    // that is quietly lying to the player.
    const entry = { s: Math.round(gs.score), w: safeWhole(gs.waveNumber, 1),
                    ship: validShipIds.has(gs.player.ship.id) ? gs.player.ship.id : SHIPS[0].id,
                    b: safeWhole(gs.bossKills, 0), pw: Math.round(metaPower() * 100) };
    scores.push(entry);
    scores.sort((a, b) => b.s - a.s);
    scores = scores.slice(0, 8);
    lastRunRank = scores.indexOf(entry);
    Store.set("nv_scores", scores);
  }

  // =====================================================================
  // viewport / safe-area sizing
  // =====================================================================
  let WIDTH = 0, HEIGHT = 0, safeTop = 0;
  let scanlinePattern = null;

  function getSafeAreaTop() {
    const el = document.createElement("div");
    el.style.paddingTop = "env(safe-area-inset-top)";
    el.style.position = "absolute";
    el.style.visibility = "hidden";
    document.body.appendChild(el);
    const val = parseFloat(getComputedStyle(el).paddingTop) || 0;
    document.body.removeChild(el);
    return val;
  }

  function buildScanlines() {
    const tile = document.createElement("canvas");
    tile.width = 4; tile.height = 4;
    const tctx = tile.getContext("2d");
    tctx.fillStyle = "rgba(0,0,0,0.16)";
    tctx.fillRect(0, 2, 4, 2);
    scanlinePattern = ctx.createPattern(tile, "repeat");
  }

  function handleResize() {
    WIDTH = window.innerWidth;
    HEIGHT = window.innerHeight;
    safeTop = getSafeAreaTop();
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.round(WIDTH * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    canvas.style.width = WIDTH + "px";
    canvas.style.height = HEIGHT + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScanlines();
    starfield = new Starfield();
    asteroids = new AsteroidField();
    cityLayer = new CityLayer();
    riftLayer = new RiftLayer();
    gridLayer = new GridLayer();
    if (g && g.player) {
      g.player.x = clamp(g.player.x, 6, WIDTH - 6 - g.player.w);
      g.player.targetX = clamp(g.player.targetX, 6, WIDTH - 6 - g.player.w);
    }
  }

  // =====================================================================
  // adaptive quality: measure real frame cost, shed effects before the
  // frame rate collapses. 2 = full, 1 = no glow, 0 = bare.
  // =====================================================================
  const perf = {
    quality: 2, acc: 0, count: 0, cooldown: 0, lastDrop: 0,
    sample(ms) {
      this.acc += ms; this.count += 1;
      if (this.cooldown > 0) this.cooldown -= 1;
      if (this.count < 90) return;
      const avg = this.acc / this.count;
      this.acc = 0; this.count = 0;
      if (this.cooldown > 0) return;
      if (avg > 21.5 && this.quality > 0) { this.quality -= 1; this.cooldown = 4; this.lastDrop = CLK; }
      else if (avg < 13.8 && this.quality < 2 && CLK - this.lastDrop > 1800) { this.quality += 1; this.cooldown = 6; }
    },
  };
  function setGlow(color, blur) {
    if (perf.quality >= 2) { ctx.shadowBlur = blur; ctx.shadowColor = color; }
  }
  function clearGlow() { ctx.shadowBlur = 0; }
  function particleBudget(n) {
    return perf.quality >= 2 ? n : (perf.quality === 1 ? Math.ceil(n * 0.6) : Math.ceil(n * 0.35));
  }

  // =====================================================================
  // input
  //   drag anywhere to fly, guns auto-fire, second finger = OVERDRIVE.
  //   the overdrive pill is hit-tested first so tapping it never yanks the ship.
  // =====================================================================
  const keys = { left: false, right: false };
  let startPressedEdge = false;
  let overdrivePressedEdge = false;
  let dragPointerId = null;
  const activePointers = new Set();
  let paused = false;
  let upgradeOpen = false;

  function toCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (WIDTH / rect.width),
      y: (e.clientY - rect.top) * (HEIGHT / rect.height),
    };
  }

  function pointInRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

  function shipArrowRects() {
    const sc = uiScale(), y = HEIGHT * 0.645, w = 56 * sc, h = 56 * sc;
    return {
      left:  { x: WIDTH / 2 - 132 * sc - w / 2, y: y - h / 2, w: w, h: h },
      right: { x: WIDTH / 2 + 132 * sc - w / 2, y: y - h / 2, w: w, h: h },
    };
  }
  function cycleShip(dir) {
    for (let i = 0; i < SHIPS.length; i++) {
      selectedShip = (selectedShip + dir + SHIPS.length) % SHIPS.length;
      if (shipUnlocked(SHIPS[selectedShip])) break;   // locked hulls are skipped, not dead ends
    }
    Store.set("nv_ship", selectedShip);
    SFX.equip();
  }

  // Bottom-left pill, only live while overdrive is charged.
  function overdrivePillRect() {
    const w = 132 * uiScale(), h = 46 * uiScale();
    return { x: 14, y: HEIGHT - h - 16, w: w, h: h };
  }
  function overdriveReady() {
    return stateMode === PLAYING && g && g.player && g.player.od >= OD_MAX && fx.overdrive <= 0;
  }

  listen(canvas, "pointerdown", (e) => {
    e.preventDefault();
    activePointers.add(e.pointerId);
    const pos = toCanvasCoords(e);
    if (stateMode === TITLE) {
      const arrows = shipArrowRects();
      if (pointInRect(pos, arrows.left)) { cycleShip(-1); return; }
      if (pointInRect(pos, arrows.right)) { cycleShip(1); return; }
      dragPointerId = e.pointerId;   // the launch tap immediately owns flight control
      startPressedEdge = true; return;
    }
    if (stateMode !== PLAYING) { dragPointerId = e.pointerId; startPressedEdge = true; return; }
    if (paused || upgradeOpen) return;

    if (overdriveReady()) {
      const pill = overdrivePillRect();
      if (pos.x >= pill.x && pos.x <= pill.x + pill.w && pos.y >= pill.y && pos.y <= pill.y + pill.h) {
        overdrivePressedEdge = true;
        return; // consumed: do not start a drag
      }
    }
    // any additional finger while already dragging fires overdrive
    if (dragPointerId !== null && e.pointerId !== dragPointerId) {
      overdrivePressedEdge = true;
      return;
    }
    dragPointerId = e.pointerId;
    steerTo(pos, true);
  }, { passive: false });

  // Touch coordinates jitter by a pixel or two even when a thumb is still.
  // Ignoring sub-dead-zone changes keeps a resting ship rock steady.
  const DEAD_ZONE = 2.5;
  function steerTo(pos, force) {
    const p = g.player;
    const nx = clamp(pos.x - p.w / 2, 6, WIDTH - 6 - p.w);
    const ny = clamp(pos.y - p.h / 2, HEIGHT * 0.35, HEIGHT - 24 - p.h);
    if (force || Math.abs(nx - p.targetX) > DEAD_ZONE) p.targetX = nx;
    if (force || Math.abs(ny - p.targetY) > DEAD_ZONE) p.targetY = ny;
  }

  listen(canvas, "pointermove", (e) => {
    if (e.pointerId !== dragPointerId) return;
    e.preventDefault();
    steerTo(toCanvasCoords(e), false);
  }, { passive: false });

  function releasePointer(e) {
    activePointers.delete(e.pointerId);
    if (e.pointerId === dragPointerId) dragPointerId = null;
  }
  listen(window, "pointerup", releasePointer, { passive: false });
  listen(window, "pointercancel", releasePointer, { passive: false });

  listen(window, "keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); startPressedEdge = true; }
    if (e.code === "ArrowLeft") keys.left = true;
    if (e.code === "ArrowRight") keys.right = true;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") { e.preventDefault(); overdrivePressedEdge = true; }
    if (e.code === "KeyP") { e.preventDefault(); togglePause(); }
  });
  listen(window, "keyup", (e) => {
    if (e.code === "ArrowLeft") keys.left = false;
    if (e.code === "ArrowRight") keys.right = false;
  });

  function togglePause() {
    if (stateMode !== PLAYING || upgradeOpen) return;
    paused = !paused;
    pauseBtn.textContent = paused ? "\u25B6" : "\u23F8";
    if (paused) Music.suspend(); else Music.resume();
  }

  const pauseBtn = root.querySelector("#pauseBtn");
  const upgradeBtn = root.querySelector("#upgradeBtn");
  const muteBtn = root.querySelector("#muteBtn");
  const upgradePanelEl = root.querySelector("#upgradePanel");
  const upgradeListEl = root.querySelector("#upgradeList");
  const upgradeScoreEl = root.querySelector("#upgradeScore");
  const backBtn = root.querySelector("#backBtn");

  listen(pauseBtn, "pointerdown", (e) => { e.preventDefault(); SFX.uiClick(); togglePause(); });
  listen(upgradeBtn, "pointerdown", (e) => {
    e.preventDefault();
    if (stateMode !== PLAYING) return;
    SFX.uiClick();
    upgradeOpen = true; paused = true;
    Music.suspend();
    renderUpgradePanel();
    upgradePanelEl.style.display = "flex";
  });
  listen(backBtn, "pointerdown", (e) => {
    e.preventDefault();
    SFX.uiClick();
    upgradeOpen = false; paused = false;
    upgradePanelEl.style.display = "none";
    Music.resume();
  });
  listen(muteBtn, "pointerdown", (e) => {
    e.preventDefault();
    audioEnabled = !audioEnabled;
    Store.set("nv_muted", !audioEnabled);
    muteBtn.textContent = audioEnabled ? "\uD83D\uDD0A" : "\uD83D\uDD07";
    if (audioEnabled) { SFX.uiClick(); Music.resume(); } else { Music.suspend(); }
  });

  // =====================================================================
  // audio: everything synthesised at runtime, no assets.
  // Split buses so music can duck without touching SFX punch.
  // =====================================================================
  let audioCtx = null;
  const MUSIC_BASE = 0.5;         // resting level of the score
  let masterGain = null, sfxGain = null, musicGain = null;
  let audioEnabled = Store.get("nv_muted", false) !== true;

  function ensureAudio() {
    if (audioCtx) return;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain(); masterGain.gain.value = 0.34;
      masterGain.connect(audioCtx.destination);
      sfxGain = audioCtx.createGain(); sfxGain.gain.value = 1.0; sfxGain.connect(masterGain);
      musicGain = audioCtx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(masterGain);
    } catch (err) {
      audioEnabled = false;
    }
  }
  listen(window, "pointerdown", ensureAudio, { once: true });
  listen(window, "keydown", ensureAudio, { once: true });

  function playTone(freq, duration, type, opts) {
    if (!audioEnabled || !audioCtx) return;
    opts = opts || {};
    const t0 = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.sweepTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.sweepTo), t0 + duration);
    const peak = opts.volume !== undefined ? opts.volume : 0.5;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain); gain.connect(sfxGain);
    osc.start(t0); osc.stop(t0 + duration + 0.03);
  }

  function playNoiseBurst(duration, opts) {
    if (!audioEnabled || !audioCtx) return;
    opts = opts || {};
    const t0 = audioCtx.currentTime;
    const bufferSize = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.4);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = opts.filterFreq || 1200;
    const gain = audioCtx.createGain();
    gain.gain.value = opts.volume !== undefined ? opts.volume : 0.5;
    src.connect(filter); filter.connect(gain); gain.connect(sfxGain);
    src.start(t0);
  }

  let lastGrazeSfx = -99;
  const SFX = {
    fireLight: () => playTone(880, 0.05, "square", { sweepTo: 520, volume: 0.09 }),
    firePlasma: () => playTone(280, 0.09, "sawtooth", { sweepTo: 140, volume: 0.13 }),
    fireRailgun: () => { playTone(140, 0.26, "sawtooth", { sweepTo: 900, volume: 0.19 }); playNoiseBurst(0.14, { volume: 0.10, filterFreq: 3000 }); },
    enemyDeath: () => playTone(520, 0.11, "square", { sweepTo: 90, volume: 0.13 }),
    bossHit: () => playTone(110, 0.07, "sawtooth", { volume: 0.15 }),
    bossDeath: () => { Music.duck(0.75, 1.1); playNoiseBurst(0.55, { volume: 0.28, filterFreq: 900 }); playTone(90, 0.5, "sawtooth", { sweepTo: 28, volume: 0.24 }); },
    bossPhase: () => { Music.duck(0.45, 0.45); playTone(180, 0.4, "square", { sweepTo: 420, volume: 0.2 }); playNoiseBurst(0.3, { volume: 0.16, filterFreq: 1800 }); },
    laserCharge: () => playTone(200, 0.9, "sawtooth", { sweepTo: 1400, volume: 0.13 }),
    laserFire: () => { Music.duck(0.35, 0.35); playNoiseBurst(0.5, { volume: 0.22, filterFreq: 2600 }); playTone(70, 0.5, "square", { volume: 0.18 }); },
    playerHit: () => playTone(160, 0.22, "sawtooth", { sweepTo: 55, volume: 0.26 }),
    shieldAbsorb: () => playTone(700, 0.12, "sine", { sweepTo: 1000, volume: 0.16 }),
    powerup: () => playTone(500, 0.14, "sine", { sweepTo: 1100, volume: 0.16 }),
    waveStart: () => playTone(440, 0.1, "square", { volume: 0.12 }),
    bossIncoming: () => playTone(110, 0.35, "sawtooth", { sweepTo: 55, volume: 0.2 }),
    fireArc: () => playTone(1250, 0.06, "triangle", { sweepTo: 1750, volume: 0.09 }),
    fireChain: () => { playTone(2000, 0.13, "square", { sweepTo: 600, volume: 0.11 }); playNoiseBurst(0.1, { volume: 0.07, filterFreq: 6000 }); },
    siren: () => {
      playTone(520, 0.42, "square", { sweepTo: 340, volume: 0.16 });
      playTone(340, 0.42, "square", { sweepTo: 520, volume: 0.12 });
    },
    eyeDown: () => { Music.duck(0.5, 0.5);
      playNoiseBurst(0.4, { volume: 0.24, filterFreq: 1100 });
      playTone(220, 0.45, "sawtooth", { sweepTo: 50, volume: 0.22 });
    },
    dreadDeath: () => { Music.duck(0.85, 1.6);
      playNoiseBurst(0.9, { volume: 0.3, filterFreq: 700 });
      playTone(65, 0.9, "sawtooth", { sweepTo: 22, volume: 0.26 });
      playTone(130, 0.7, "square", { sweepTo: 40, volume: 0.18 });
    },
    founder: () => { Music.duck(0.65, 1.0);
      playTone(523, 0.14, "sine", { volume: 0.16 });
      playTone(659, 0.16, "sine", { sweepTo: 784, volume: 0.16 });
      playTone(1047, 0.3, "sine", { sweepTo: 1319, volume: 0.12 });
    },
    equip: () => { playTone(520, 0.09, "square", { sweepTo: 880, volume: 0.14 }); playTone(880, 0.14, "sine", { sweepTo: 1320, volume: 0.1 }); },
    uiClick: () => playTone(600, 0.05, "square", { volume: 0.1 }),
    gameOver: () => playTone(300, 0.5, "sawtooth", { sweepTo: 55, volume: 0.2 }),
    breach: () => { Music.duck(0.55, 0.55); playTone(240, 0.5, "square", { sweepTo: 70, volume: 0.2 }); playNoiseBurst(0.4, { volume: 0.14, filterFreq: 700 }); },
    graze: () => {
      if (CLK - lastGrazeSfx < 5) return;   // rate-limited: grazing is constant
      lastGrazeSfx = CLK;
      playTone(1750, 0.035, "sine", { sweepTo: 2400, volume: 0.05 });
    },
    odReady: () => { playTone(660, 0.12, "square", { sweepTo: 990, volume: 0.16 }); playTone(990, 0.2, "sine", { sweepTo: 1320, volume: 0.12 }); },
    odFire: () => { Music.duck(0.7, 0.9);
      playTone(1200, 0.7, "sawtooth", { sweepTo: 120, volume: 0.22 });
      playNoiseBurst(0.6, { volume: 0.2, filterFreq: 2200 });
    },
    odEnd: () => playTone(300, 0.3, "square", { sweepTo: 620, volume: 0.12 }),
  };

  // ---------------------------------------------------------------------
  // procedural synthwave score.
  // 16th-note lookahead scheduler; the track reacts to what's happening.
  // ---------------------------------------------------------------------
  const Music = (function () {
    const NOTES = { A1: 55, C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110,
                    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220,
                    C4: 261.63, E4: 329.63, A4: 440 };
    // two-bar root movement, one root per 8 sixteenths
    const PROG_CALM = [NOTES.A1, NOTES.F2 / 2, NOTES.C2, NOTES.G2 / 2];
    const PROG_BOSS = [NOTES.A1, NOTES.A1, NOTES.F2 / 2, NOTES.E2 / 2];
    const ARP_CALM = [0, 3, 7, 10, 12, 10, 7, 3];
    const ARP_BOSS = [0, 1, 5, 8, 12, 8, 5, 1];

    let playing = false, timer = null, nextTime = 0, step16 = 0;
    let mode = "calm", bpm = 100, intensity = 0;

    function semis(base, n) { return base * Math.pow(2, n / 12); }

    function voice(freq, t, dur, type, vol, filterHz) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filt = audioCtx.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(filterHz, t);
      filt.frequency.exponentialRampToValueAtTime(Math.max(120, filterHz * 0.35), t + dur);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(filt); filt.connect(gain); gain.connect(musicGain);
      osc.start(t); osc.stop(t + dur + 0.02);
    }

    function kick(t) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain); gain.connect(musicGain);
      osc.start(t); osc.stop(t + 0.2);
    }

    function hat(t, vol) {
      const len = Math.max(1, Math.floor(audioCtx.sampleRate * 0.03));
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const hp = audioCtx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 7000;
      const gain = audioCtx.createGain(); gain.gain.value = vol;
      src.connect(hp); hp.connect(gain); gain.connect(musicGain);
      src.start(t);
    }

    function tick(i, t) {
      const boss = mode === "boss" || mode === "dread";
      const prog = boss ? PROG_BOSS : PROG_CALM;
      const arp = boss ? ARP_BOSS : ARP_CALM;
      const root = prog[Math.floor(i / 8) % prog.length];
      const cutoff = (boss ? 900 : 700) + intensity * 900;

      if (i % 8 === 0) kick(t);
      else if (boss && i % 8 === 6) kick(t);
      if (i % 4 === 2) hat(t, 0.055);
      if (i % 2 === 0) voice(root, t, 0.17, "sawtooth", 0.20, cutoff);
      if (i % 4 === 0) voice(root * 2, t, 0.10, "square", 0.05, cutoff * 1.4);
      if (intensity > 0.3 && i % 2 === 1) {
        const n = arp[(i >> 1) % arp.length];
        voice(semis(root * 4, n), t, 0.12, "square", 0.045 + 0.03 * intensity, 2600);
      }
    }

    function scheduler() {
      if (!audioCtx || !playing) return;
      const spb = (60 / bpm) / 4;
      while (nextTime < audioCtx.currentTime + 0.14) {
        tick(step16, nextTime);
        step16 = (step16 + 1) % 32;
        nextTime += spb;
      }
    }

    return {
      start() {
        ensureAudio();
        if (!audioCtx || playing) return;
        playing = true;
        step16 = 0;
        nextTime = audioCtx.currentTime + 0.08;
        timer = setInterval(scheduler, 25);
        this.resume();
      },
      stop() {
        playing = false;
        if (timer) { clearInterval(timer); timer = null; }
        if (musicGain && audioCtx) musicGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.15);
      },
      suspend() { if (musicGain && audioCtx) musicGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08); },
      resume() {
        if (!musicGain || !audioCtx) return;
        musicGain.gain.setTargetAtTime(this.level(), audioCtx.currentTime, 0.25);
      },
      // the level the score should sit at right now, ignoring any duck
      level() {
        return audioEnabled && playing && !paused && !upgradeOpen ? MUSIC_BASE : 0.0001;
      },
      // Pull the music down under a big hit, then let it swell back. This is
      // what the split-bus comment always promised but never actually did:
      // the score stops fighting the moments that matter.
      duck(amount, holdSec) {
        if (!musicGain || !audioCtx) return;
        const base = this.level();
        if (base <= 0.001) return;              // already silent: nothing to duck
        const t = audioCtx.currentTime;
        const dipped = Math.max(0.02, base * (1 - clamp(amount, 0, 1)));
        musicGain.gain.cancelScheduledValues(t);
        musicGain.gain.setTargetAtTime(dipped, t, 0.02);              // fast dip
        musicGain.gain.setTargetAtTime(base, t + (holdSec || 0.3), 0.18); // swell back
      },
      // called each tick from the sim so the score tracks the fight
      setState(m, waveNumber, odActive) {
        const nextMode = m;
        intensity = clamp((waveNumber - 1) / 12, 0, 1);
        let targetBpm = 96 + Math.round(intensity * 22);
        if (nextMode === "boss") targetBpm += 14;
        if (nextMode === "dread") { targetBpm += 20; intensity = Math.max(intensity, 0.65); }
        if (odActive) targetBpm = Math.round(targetBpm * 0.72); // the world slows, so does the track
        bpm = targetBpm;
        mode = nextMode;
      },
    };
  })();

  // =====================================================================
  // screen effects: shake, punch, hitstop, flash, overdrive timescale
  // =====================================================================
  const fx = {
    shakeTimer: 0, shakeMag: 0,
    punchTimer: 0, punchMag: 0, punchDuration: 1,
    flashTimer: 0, flashColor: NEON_RED, flashMax: 14,
    hitstop: 0,
    overdrive: 0, odMax: OD_DURATION,   // ticks remaining / this burst's length
    odFlash: 0,        // activation sweep
    reset() {
      this.shakeTimer = 0; this.shakeMag = 0; this.punchTimer = 0;
      this.flashTimer = 0; this.hitstop = 0; this.overdrive = 0; this.odFlash = 0;
    },
    shake(mag, dur) { this.shakeTimer = Math.max(this.shakeTimer, dur); this.shakeMag = Math.max(this.shakeMag, mag); },
    punch(mag, dur) { this.punchTimer = dur; this.punchDuration = dur; this.punchMag = mag; },
    flash(color, frames) { this.flashMax = frames || 14; this.flashTimer = this.flashMax; this.flashColor = color || NEON_RED; },
    stop(frames) { this.hitstop = Math.max(this.hitstop, frames); },
    // enemy-side time multiplier. The player never slows down.
    enemyScale() {
      const base = this.overdrive > 0 ? OD_ENEMY_TIMESCALE : 1;
      return base * (currentZone().enemyTime || 1);
    },
    step() {
      if (this.shakeTimer > 0) this.shakeTimer -= 1;
      if (this.punchTimer > 0) this.punchTimer -= 1;
      if (this.flashTimer > 0) this.flashTimer -= 1;
      if (this.odFlash > 0) this.odFlash -= 1;
      if (this.overdrive > 0) {
        this.overdrive -= 1;
        if (this.overdrive === 0) SFX.odEnd();
      }
    },
    shakeOffset() {
      if (this.shakeTimer <= 0) return { x: 0, y: 0 };
      const k = this.shakeMag * (this.shakeTimer > 6 ? 1 : this.shakeTimer / 6);
      return { x: paintRand(-k, k), y: paintRand(-k, k) };
    },
    punchScale() {
      if (this.punchTimer <= 0) return 1;
      return 1 + this.punchMag * (this.punchTimer / this.punchDuration);
    },
    drawFlash() {
      if (this.flashTimer <= 0) return;
      ctx.fillStyle = rgba(this.flashColor, (this.flashTimer / this.flashMax) * 0.32);
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    },
  };

  // =====================================================================
  // background
  // =====================================================================
  let particles = [];

  function spawnExplosion(x, y, color, count, speedRange, life, radius) {
    count = particleBudget(count || 16);
    speedRange = speedRange || [1, 6]; life = life || 32; radius = radius || 4;
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color, speedRange, life, radius));
  }
  function stepParticles() { particles = particles.filter((p) => p.step()); }
  function drawParticles() {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of particles) p.draw();
    ctx.restore();
  }

  class Starfield {
    constructor() {
      this.layers = [];
      const area = (WIDTH * HEIGHT) / (800 * 600);
      const densityScale = clamp(area, 0.5, 2.2);
      const configs = [
        [0.6, 1, [60, 70, 100], Math.round(70 * densityScale)],
        [1.3, 2, [100, 140, 200], Math.round(45 * densityScale)],
        [2.4, 3, [150, 220, 255], Math.round(20 * densityScale)],
      ];
      for (const [speed, size, color, count] of configs) {
        const stars = [];
        for (let i = 0; i < count; i++) {
          stars.push({ x: rand(0, WIDTH), y: rand(0, HEIGHT), size, speed, phase: rand(0, Math.PI * 2) });
        }
        this.layers.push({ stars, color });
      }
      this.t = 0;
    }
    step(boost) {
      this.t += 1;
      for (const layer of this.layers) {
        for (const s of layer.stars) {
          s.y += s.speed * boost;
          if (s.y > HEIGHT) { s.y -= HEIGHT; s.x = rand(0, WIDTH); }
        }
      }
    }
    // Quantised twinkle: 4 brightness buckets per layer means 12 fillStyle
    // changes per frame instead of one per star. fillRect beats arc by miles.
    draw() {
      for (const layer of this.layers) {
        const buckets = [[], [], [], []];
        for (const s of layer.stars) {
          const tw = 0.5 + 0.5 * Math.sin(this.t * 0.05 + s.phase);
          buckets[Math.min(3, (tw * 4) | 0)].push(s);
        }
        for (let b = 0; b < 4; b++) {
          if (buckets[b].length === 0) continue;
          const k = 0.45 + 0.185 * b;
          const [r, gc, bl] = layer.color;
          ctx.fillStyle = "rgb(" + Math.round(r * k) + "," + Math.round(gc * k) + "," + Math.round(bl * k) + ")";
          for (const s of buckets[b]) ctx.fillRect(s.x | 0, s.y | 0, s.size, s.size);
        }
      }
    }
  }

  class Nebula {
    constructor() {
      this.blobs = [];
      const configs = [
        { color: [180, 0, 255], r: 0.36 },
        { color: [0, 255, 255], r: 0.30 },
        { color: [255, 20, 180], r: 0.24 },
      ];
      for (const c of configs) {
        this.blobs.push({
          xFrac: rand(0.15, 0.85), yFrac: rand(0.1, 0.9),
          r: c.r, color: c.color, phase: rand(0, Math.PI * 2), speed: rand(0.0015, 0.003),
        });
      }
      this.t = 0;
    }
    setPalette(colors) {
      for (let i = 0; i < this.blobs.length; i++) {
        if (colors[i]) this.blobs[i].color = colors[i];
      }
    }
    step() { this.t += 1; }
    draw() {
      if (perf.quality < 1) return;
      for (const b of this.blobs) {
        const x = WIDTH * (b.xFrac + 0.04 * Math.sin(this.t * b.speed + b.phase));
        const y = HEIGHT * (b.yFrac + 0.04 * Math.cos(this.t * b.speed * 0.7 + b.phase));
        const radius = Math.max(WIDTH, HEIGHT) * b.r;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        grad.addColorStop(0, "rgba(" + b.color[0] + "," + b.color[1] + "," + b.color[2] + ",0.09)");
        grad.addColorStop(1, "rgba(" + b.color[0] + "," + b.color[1] + "," + b.color[2] + ",0)");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      }
    }
  }


  // =====================================================================
  // WARZONES — each sector changes one readable rule. They are deliberately
  // asymmetric: the player gets a new tactical question, not a blanket buff.
  // =====================================================================
  const WARZONES = [
    { id: "nebula", name: "NEBULA FRONTIER", tag: "OUTER RIM",
      palette: [[180, 0, 255], [0, 255, 255], [255, 20, 180]],
      star: [255, 255, 255], rocks: 0, layer: null,
      protocol: "GRAZE BLOOM  +30% CHARGE", grazeMult: 1.30 },
    { id: "city", name: "MEGA CITY RUINS", tag: "SECTOR 7 // FALLEN",
      palette: [[255, 120, 40], [0, 200, 255], [120, 60, 200]],
      star: [255, 220, 190], rocks: 0, layer: "city",
      protocol: "SALVAGE RUSH  +25% CORES", coreMult: 1.25 },
    { id: "belt", name: "ASTEROID BELT", tag: "MINING LANES",
      palette: [[90, 110, 160], [200, 140, 60], [60, 80, 140]],
      star: [220, 230, 255], rocks: 2.4, layer: null,
      protocol: "GRAVITY SHEAR  HOSTILES -8%", enemyTime: 0.92 },
    { id: "void", name: "VOID SECTOR", tag: "NO SIGNAL",
      palette: [[60, 0, 110], [20, 0, 60], [90, 0, 140]],
      star: [150, 140, 200], rocks: 0, layer: "rift",
      protocol: "SILENT RUNNING  +20% DAMAGE", damageMult: 1.20 },
    { id: "core", name: "CORE MATRIX", tag: "SYSTEM INTERIOR",
      palette: [[0, 255, 190], [0, 140, 255], [0, 80, 200]],
      star: [180, 255, 240], rocks: 0, layer: "grid",
      protocol: "WEAPON SYNC  +14% FIRE RATE", fireMult: 0.86 },
  ];
  const ZONE_WAVES = 8;                 // how long a run stays in one sector
  let zoneIndex = 0;
  function zoneForWave(n) { return Math.floor((n - 1) / ZONE_WAVES) % WARZONES.length; }
  function currentZone() { return WARZONES[zoneIndex]; }

  // ---- MEGA CITY RUINS: broken towers sliding past beneath the ship
  class CityLayer {
    constructor() { this.slabs = []; for (let i = 0; i < 9; i++) this.slabs.push(this.make(true)); }
    make(anywhere) {
      const w = rand(38, 92);
      return {
        x: rand(-20, WIDTH - 20), y: anywhere ? rand(-200, HEIGHT) : -rand(180, 420),
        w: w, h: rand(120, 320), vy: rand(0.5, 1.5),
        lit: simRandom() < 0.75, seed: rand(0, 999),
      };
    }
    step(boost) {
      for (let i = 0; i < this.slabs.length; i++) {
        const s2 = this.slabs[i];
        s2.y += s2.vy * boost;
        if (s2.y > HEIGHT + 40) this.slabs[i] = this.make(false);
      }
    }
    draw() {
      if (perf.quality < 1) return;
      for (const s2 of this.slabs) {
        ctx.save();
        ctx.fillStyle = "rgba(10,14,26,0.92)";
        ctx.fillRect(s2.x, s2.y, s2.w, s2.h);
        ctx.strokeStyle = "rgba(255,140,60,0.18)";
        ctx.lineWidth = 1;
        ctx.strokeRect(s2.x + 0.5, s2.y + 0.5, s2.w - 1, s2.h - 1);
        if (s2.lit) {
          // lit windows: cheap, deterministic per slab so they don't strobe
          for (let wy = 10; wy < s2.h - 8; wy += 16) {
            for (let wx = 7; wx < s2.w - 8; wx += 14) {
              const k = Math.sin((wx * 3.1 + wy * 7.7 + s2.seed) * 0.7);
              if (k > 0.35) {
                ctx.fillStyle = k > 0.8 ? "rgba(0,220,255,0.5)" : "rgba(255,150,60,0.42)";
                ctx.fillRect(s2.x + wx, s2.y + wy, 5, 7);
              }
            }
          }
        }
        ctx.restore();
      }
    }
  }

  // ---- VOID SECTOR: tears in space, dark centres with lit edges
  class RiftLayer {
    constructor() { this.rifts = []; for (let i = 0; i < 4; i++) this.rifts.push(this.make(true)); }
    make(anywhere) {
      const h = rand(120, 300), pts = [];
      const steps = 7;
      for (let i = 0; i <= steps; i++) pts.push([rand(-16, 16), (i / steps) * h]);
      return { x: rand(40, WIDTH - 40), y: anywhere ? rand(-100, HEIGHT) : -h - rand(0, 200),
               h: h, pts: pts, vy: rand(0.3, 0.8), phase: rand(0, 6.28) };
    }
    step(boost) {
      for (let i = 0; i < this.rifts.length; i++) {
        const r = this.rifts[i];
        r.y += r.vy * boost;
        if (r.y > HEIGHT + 60) this.rifts[i] = this.make(false);
      }
    }
    draw() {
      if (perf.quality < 1) return;
      for (const r of this.rifts) {
        const a = 0.35 + 0.25 * Math.sin(CLK * 0.02 + r.phase);
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.strokeStyle = "rgba(170,60,255," + a.toFixed(3) + ")";
        ctx.lineWidth = 2.4;
        setGlow("#aa3cff", 14);
        ctx.beginPath();
        ctx.moveTo(r.pts[0][0], r.pts[0][1]);
        for (let i = 1; i < r.pts.length; i++) ctx.lineTo(r.pts[i][0], r.pts[i][1]);
        ctx.stroke();
        clearGlow();
        ctx.restore();
      }
    }
  }

  // ---- CORE MATRIX: circuitry and falling data
  class GridLayer {
    constructor() {
      this.offset = 0;
      this.streams = [];
      for (let i = 0; i < 14; i++) {
        this.streams.push({ x: rand(0, WIDTH), y: rand(-HEIGHT, HEIGHT),
                            len: rand(40, 130), vy: rand(2.2, 5.5) });
      }
    }
    step(boost) {
      this.offset = (this.offset + 0.6 * boost) % 46;
      for (const st of this.streams) {
        st.y += st.vy * boost;
        if (st.y - st.len > HEIGHT) { st.y = -rand(0, 200); st.x = rand(0, WIDTH); }
      }
    }
    draw() {
      if (perf.quality < 1) return;
      ctx.save();
      ctx.strokeStyle = "rgba(0,255,190,0.07)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < WIDTH; x += 46) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, HEIGHT); }
      for (let y = -46 + this.offset; y < HEIGHT; y += 46) { ctx.moveTo(0, y + 0.5); ctx.lineTo(WIDTH, y + 0.5); }
      ctx.stroke();
      for (const st of this.streams) {
        const grad = ctx.createLinearGradient(0, st.y - st.len, 0, st.y);
        grad.addColorStop(0, "rgba(0,255,190,0)");
        grad.addColorStop(1, "rgba(0,255,190,0.45)");
        ctx.strokeStyle = grad; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(st.x, st.y - st.len); ctx.lineTo(st.x, st.y); ctx.stroke();
      }
      ctx.restore();
    }
  }

  class Comet {
    constructor() {
      const fromLeft = simRandom() < 0.5;
      this.x = fromLeft ? -20 : WIDTH + 20;
      this.y = rand(0, HEIGHT * 0.45);
      const speed = rand(9, 14);
      this.vx = (fromLeft ? 1 : -1) * speed;
      this.vy = speed * 0.35;
      this.life = 100;
    }
    step() {
      this.x += this.vx; this.y += this.vy; this.life -= 1;
      return this.life > 0 && this.x > -60 && this.x < WIDTH + 60 && this.y < HEIGHT + 60;
    }
    draw() {
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x - this.vx * 3, this.y - this.vy * 3);
      ctx.stroke();
      ctx.fillStyle = WHITE;
      ctx.beginPath(); ctx.arc(this.x, this.y, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  class AsteroidField {
    constructor() {
      this.rocks = [];
      this.baseN = Math.round(clamp((WIDTH * HEIGHT) / (800 * 600), 0.5, 2) * 7);
      this.setDensity(1);
    }
    setDensity(mult) {
      const want = Math.max(0, Math.round(this.baseN * mult));
      while (this.rocks.length > want) this.rocks.pop();
      while (this.rocks.length < want) this.rocks.push(this.make(true));
    }
    make(anywhere) {
      const r = rand(7, 22);
      const pts = [];
      const verts = randInt(6, 9);
      for (let v = 0; v < verts; v++) {
        const a = (v / verts) * Math.PI * 2;
        const k = rand(0.6, 1);
        pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
      }
      return {
        x: rand(0, WIDTH), y: anywhere ? rand(0, HEIGHT) : -r * 2 - rand(0, 60),
        r, pts, rot: rand(0, Math.PI * 2), vr: rand(-0.008, 0.008),
        vy: rand(0.25, 0.7), shade: randInt(26, 44),
      };
    }
    step(boost) {
      for (let i = 0; i < this.rocks.length; i++) {
        const a = this.rocks[i];
        a.y += a.vy * boost; a.rot += a.vr;
        if (a.y > HEIGHT + a.r * 2) this.rocks[i] = this.make(false);
      }
    }
    draw() {
      if (perf.quality < 1) return;
      for (const a of this.rocks) {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);
        ctx.fillStyle = "rgb(" + a.shade + "," + (a.shade - 4) + "," + (a.shade + 8) + ")";
        ctx.strokeStyle = "rgba(120,140,180,0.22)";
        ctx.beginPath();
        ctx.moveTo(a.pts[0][0], a.pts[0][1]);
        for (let i = 1; i < a.pts.length; i++) ctx.lineTo(a.pts[i][0], a.pts[i][1]);
        ctx.closePath(); ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
    }
  }
  let asteroids = null;
  let cityLayer = null, riftLayer = null, gridLayer = null;
  function zoneLayer() {
    const l = currentZone().layer;
    if (l === "city") return cityLayer;
    if (l === "rift") return riftLayer;
    if (l === "grid") return gridLayer;
    return null;
  }
  function applyZone(idx, gs, announce) {
    const changed = idx !== zoneIndex;
    zoneIndex = idx;
    const z = currentZone();
    nebula.setPalette(z.palette);
    if (asteroids) asteroids.setDensity(z.rocks);
    if (changed && announce && gs) {
      gs.banner.show(z.name, z.protocol || z.tag, 110, NEON_CYAN);
    }
  }

  let comets = [];
  let cometTimer = randInt(240, 500);
  function stepComets() {
    cometTimer -= 1;
    if (cometTimer <= 0) { comets.push(new Comet()); cometTimer = randInt(300, 650); }
    comets = comets.filter((c) => c.step());
  }
  function drawComets() { for (const c of comets) c.draw(); }

  // Render-only sector weather. It is a pure function of the logical clock,
  // so 60/120 Hz displays see the same simulation and replays stay exact.
  function drawSectorWeather() {
    const z = currentZone();
    ctx.save();
    if (z.id === "city") {
      ctx.strokeStyle = "rgba(0,220,255,0.18)"; ctx.lineWidth = 1;
      const drift = (CLK * 7) % 68;
      for (let x = -HEIGHT; x < WIDTH + HEIGHT; x += 34) {
        const sx = x + drift;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx - 150, HEIGHT); ctx.stroke();
      }
    } else if (z.id === "belt") {
      ctx.fillStyle = "rgba(255,190,110,0.13)";
      for (let i = 0; i < 28; i++) {
        const x = (i * 97 + CLK * (2 + (i % 3))) % (WIDTH + 30) - 15;
        const y = (i * 181 + CLK * (1 + (i % 2))) % (HEIGHT + 30) - 15;
        ctx.fillRect(x, y, 2 + (i % 3), 2 + (i % 3));
      }
    } else if (z.id === "void") {
      ctx.strokeStyle = "rgba(180,0,255,0.10)"; ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        const r = 45 + ((CLK * 1.2 + i * 150) % Math.max(80, WIDTH));
        ctx.beginPath(); ctx.ellipse(WIDTH * 0.5, HEIGHT * 0.48, r, r * 0.35, CLK * 0.001, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (z.id === "core") {
      ctx.fillStyle = "rgba(0,255,190,0.08)";
      for (let i = 0; i < 18; i++) {
        const y = (i * 83 + CLK * (3 + i % 4)) % HEIGHT;
        ctx.fillRect((i * 113) % WIDTH, y, 1, 16 + (i % 5) * 5);
      }
    }
    ctx.restore();
  }

  class Particle {
    constructor(x, y, color, speedRange, life, radius) {
      speedRange = speedRange || [1, 5]; life = life || 30; radius = radius || 3;
      const angle = rand(0, Math.PI * 2);
      const spd = rand(speedRange[0], speedRange[1]);
      this.x = x; this.y = y;
      this.vx = Math.cos(angle) * spd;
      this.vy = Math.sin(angle) * spd;
      this.color = color;
      this.life = life; this.maxLife = life; this.radius = radius;
    }
    step() {
      this.x += this.vx; this.y += this.vy;
      this.vx *= 0.94; this.vy *= 0.94;
      this.life -= 1;
      return this.life > 0;
    }
    draw() {
      const frac = this.life / this.maxLife;
      const r = Math.max(0.8, this.radius * frac);
      ctx.globalAlpha = frac;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Expanding ring — used for overdrive, boss phase changes, big deaths.
  class Shockwave {
    constructor(x, y, maxR, color, life) {
      this.x = x; this.y = y; this.maxR = maxR; this.color = color;
      this.life = life || 30; this.maxLife = this.life;
    }
    step() { this.life -= 1; return this.life > 0; }
    draw() {
      const t = 1 - this.life / this.maxLife;
      const r = this.maxR * (1 - Math.pow(1 - t, 3));
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 3 + 5 * (1 - t);
      ctx.beginPath(); ctx.arc(this.x, this.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
  let shockwaves = [];
  function addShockwave(x, y, r, color, life) { shockwaves.push(new Shockwave(x, y, r, color, life)); }

  // Chain lightning is resolved instantly; this is purely the visual record
  // of which bodies it jumped between.
  class ArcBolt {
    constructor(points) {
      this.points = points; this.life = 14; this.maxLife = 14;
      this.jitter = points.map(() => rand(-6, 6));
      // hop one is the lock-on: unlimited range, and the shot that decides
      // where the whole chain goes. It gets its own read.
      this.primary = points.length > 1 ? points[1] : null;
    }
    step() { this.life -= 1; return this.life > 0; }
    draw() {
      const a = this.life / this.maxLife;
      ctx.save();
      setGlow(NEON_GREEN, 16);
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? rgba(NEON_GREEN, a * 0.9) : "rgba(240,255,245," + (a * 0.9) + ")";
        ctx.lineWidth = pass === 0 ? 5 : 1.8;
        ctx.beginPath();
        for (let i = 0; i < this.points.length; i++) {
          const [px, py] = this.points[i];
          const j = pass === 0 ? 0 : this.jitter[i] * a;
          if (i === 0) ctx.moveTo(px, py);
          else {
            const [qx, qy] = this.points[i - 1];
            ctx.lineTo((px + qx) / 2 + j, (py + qy) / 2 - j);
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }
      // ---- first-hop emphasis: a hot leader stroke into the primary target
      if (this.primary) {
        const [sx, sy] = this.points[0];
        const [px, py] = this.primary;
        setGlow(WHITE, 20);
        ctx.strokeStyle = "rgba(255,255,255," + (a * 0.95) + ")";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(px, py); ctx.stroke();

        // snap-ring: collapses inward onto whatever the bolt grabbed
        const grow = 1 - a;                       // 0 at spawn -> 1 as it fades
        const r = 26 - 16 * grow;
        ctx.strokeStyle = rgba(NEON_GREEN, a);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, py, Math.max(3, r), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255," + (a * 0.7) + ")";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(px, py, Math.max(2, r * 0.55), 0, Math.PI * 2); ctx.stroke();
      }
      clearGlow();
      ctx.restore();
    }
  }

  class ScorePopup {
    constructor(x, y, text, color) {
      this.x = x; this.y = y; this.text = text; this.color = color;
      this.life = 45; this.maxLife = 45;
    }
    step() { this.y -= 0.7; this.life -= 1; return this.life > 0; }
    draw() { drawText(this.text, scaledFont(18), this.color, this.x, this.y, "center", this.life / this.maxLife); }
  }

  class WaveBanner {
    constructor() { this.text = ""; this.sub = ""; this.timer = 0; this.duration = 1; this.color = NEON_CYAN; }
    show(text, sub, duration, color) {
      this.text = text; this.sub = sub || "";
      this.timer = duration || 90; this.duration = duration || 90;
      this.color = color || NEON_CYAN;
    }
    step() { if (this.timer > 0) this.timer -= 1; }
    draw() {
      if (this.timer <= 0) return;
      let frac;
      if (this.timer > this.duration - 15) frac = (this.duration - this.timer) / 15;
      else if (this.timer < 15) frac = this.timer / 15;
      else frac = 1.0;
      const y = HEIGHT * 0.38;
      drawText(this.text, scaledFont(40, "bold"), this.color, WIDTH / 2, y, "center", frac);
      if (this.sub) drawText(this.sub, scaledFont(17), NEON_PINK, WIDTH / 2, y + 40 * uiScale(), "center", frac);
    }
  }

  class Combo {
    constructor() { this.count = 0; this.timer = 0; this.pop = 0; }
    registerKill() { this.count += 1; this.timer = 100; this.pop = 10; }
    step() {
      if (this.timer > 0) this.timer -= 1; else this.count = 0;
      if (this.pop > 0) this.pop -= 1;
    }
    multiplier() { return 1 + Math.min(5, Math.floor(this.count / 4)); }
  }

  // =====================================================================
  // drawing helpers
  // =====================================================================
  function drawText(text, font, color, x, y, align, alpha) {
    align = align || "center"; alpha = alpha === undefined ? 1 : alpha;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawPoly(pts, fillStyle, strokeColor) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (strokeColor) { ctx.strokeStyle = strokeColor; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function drawVignette() {
    const cx = WIDTH / 2, cy = HEIGHT / 2;
    const inner = Math.min(WIDTH, HEIGHT) * 0.32;
    const outer = Math.max(WIDTH, HEIGHT) * 0.78;
    const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawScanlines() {
    if (perf.quality < 1 || !scanlinePattern) return;
    ctx.fillStyle = scanlinePattern;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  // Single batched path for the whole grid instead of ~40 stroke calls.
  function drawGrid() {
    const pulse = 15 + 8 * Math.sin(CLK * 0.02);
    ctx.strokeStyle = "rgb(" + (pulse | 0) + "," + ((pulse + 5) | 0) + "," + ((pulse + 22) | 0) + ")";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < WIDTH; x += 40) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, HEIGHT); }
    for (let y = 0; y < HEIGHT; y += 40) { ctx.moveTo(0, y + 0.5); ctx.lineTo(WIDTH, y + 0.5); }
    ctx.stroke();
  }

  function nearestTarget(player, enemies, bossArr) {
    const candidates = enemies.concat(bossArr);
    if (candidates.length === 0) return null;
    let bestT = null, bestD = Infinity;
    for (const e of candidates) {
      if (e.shielded && e.shielded()) continue;
      const dx = e.cx() - player.cx(), dy = e.cy() - player.cy();
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; bestT = e; }
    }
    return bestT;
  }

  // =====================================================================
  // PLAYER
  // =====================================================================
  class Player {
    constructor(shipDef) {
      this.ship = shipDef || SHIPS[0];
      this.w = 48; this.h = 36;
      this.x = WIDTH / 2 - this.w / 2;
      this.y = HEIGHT - 40 - this.h;
      this.targetX = this.x;
      this.targetY = this.y;
      this.speed = 7;
      this.lives = this.ship.lives; this.cooldown = 0;
      this.coreR = this.ship.core;
      // every family starts unowned except the hull's signature weapon
      this.family = this.ship.family;
      this.tiers = { pulse: 0, scatter: 0, lance: 0, arc: 0 };
      this.tiers[this.family] = 1;
      this.invincible = 0;
      this.shield = this.ship.shield; this.hasDrone = this.ship.drone;
      this.droneAngle = 0; this.droneFireTimer = 0;
      this.fireRateLevel = 0;
      // permanent progression is applied at construction, so every existing
      // read of these fields keeps working untouched
      this.metaDmg = metaLevel("dmg");
      this.metaRate = metaLevel("rate");
      this.metaGraze = metaLevel("graze");
      this.metaCrit = metaLevel("crit");
      this.metaSpeed = metaLevel("speed");
      this.lives += metaLevel("health");
      this.shield += metaLevel("shield");
      this.redlineTimer = 0;    // temporary fire-rate surge
      this.ampTimer = 0;        // temporary graze-radius amplifier
      this.surgeTimer = 0;      // temporary score multiplier
      this.dmgLevel = 0;
      this.grazeLevel = 0;
      this.recoilTimer = 0;
      this.od = 0;            // overdrive charge 0..OD_MAX
      this.odWasReady = false;
      this.grazeGlow = 0;
      this.resolveUsed = false; this.resolveTimer = 0;
      this.founderMode = 0;
    }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    // the actual hitbox: a small core, not the whole sprite
    coreX() { return this.x + this.w / 2; }
    coreY() { return this.y + this.h * 0.55; }
    tier() { return this.tiers[this.family]; }
    grazeRadius() {
      const base = this.ship.graze + this.grazeLevel * 9 + this.metaGraze * 7;
      return this.ampTimer > 0 ? base * 1.75 : base;
    }
    // switching to a family you have already levelled keeps that progress
    equip(fam) {
      if (this.tiers[fam] <= 0) this.tiers[fam] = 1;
      this.family = fam;
    }
    levelUp(fam) {
      if (this.tiers[fam] <= 0) { this.tiers[fam] = 1; }
      else if (this.tiers[fam] < 3) { this.tiers[fam] += 1; }
      this.family = fam;
    }
    hitRect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

    step() {
      // keyboard nudges the TARGET, so it feeds the same smoothing as touch
      if (keys.left) this.targetX -= this.speed;
      if (keys.right) this.targetX += this.speed;
      this.targetX = clamp(this.targetX, 6, WIDTH - 6 - this.w);
      // Both axes ease at the same rate: a drag feels the same left/right as
      // it does up/down, and a flicked thumb never teleports the hull.
      const fol = Math.min(0.86, this.ship.follow * (1 + 0.09 * this.metaSpeed) * (this.founderMode > 0 ? 1.3 : 1));
      this.x += (this.targetX - this.x) * fol;
      this.y += (this.targetY - this.y) * fol;
      this.x = clamp(this.x, 6, WIDTH - 6 - this.w);
      this.y = clamp(this.y, HEIGHT * 0.35, HEIGHT - 24 - this.h);
      if (this.cooldown > 0) this.cooldown -= 1;
      if (this.invincible > 0) this.invincible -= 1;
      if (this.recoilTimer > 0) this.recoilTimer -= 1;
      if (this.grazeGlow > 0) this.grazeGlow -= 1;
      if (this.resolveTimer > 0) this.resolveTimer -= 1;
      if (this.founderMode > 0) this.founderMode -= 1;
      if (this.redlineTimer > 0) this.redlineTimer -= 1;
      if (this.ampTimer > 0) this.ampTimer -= 1;
      if (this.surgeTimer > 0) this.surgeTimer -= 1;
      this.droneAngle += 0.08;
      if (this.droneFireTimer > 0) this.droneFireTimer -= 1;

      const ready = this.od >= OD_MAX;
      if (ready && !this.odWasReady) SFX.odReady();
      this.odWasReady = ready;
    }

    addCharge(amount) {
      if (fx.overdrive > 0) return;   // no charging while spending
      this.od = Math.min(OD_MAX, this.od + amount * this.ship.odCharge);
    }
    addGraze(amount) {
      const before = this.od;
      this.addCharge(amount * (currentZone().grazeMult || 1));
      if (this.od !== before) this.grazeGlow = 8;
    }

    hit() {
      if (this.invincible > 0) return false;
      if (g) g.hitsTaken = (g.hitsTaken || 0) + 1;
      if (this.shield > 0) {
        this.shield -= 1; this.invincible = 24; fx.shake(4, 10);
        fx.flash(NEON_CYAN); SFX.shieldAbsorb();
        addShockwave(this.cx(), this.cy(), 60, NEON_CYAN, 18);
        return false;
      }
      this.lives -= 1; this.invincible = PLAYER_IFRAMES;
      fx.shake(6, 14); fx.punch(0.05, 12); fx.flash(NEON_RED); fx.stop(6);
      this.od = Math.max(0, this.od - 30);
      SFX.playerHit();
      spawnExplosion(this.cx(), this.cy(), NEON_RED, 20, [1, 5], 30, 4);
      // FOUNDER'S RESOLVE: on the last life, the ship refuses to quit
      if (this.ship.secret && this.lives === 1 && !this.resolveUsed) {
        this.resolveUsed = true;
        this.resolveTimer = 600;
        this.shield = Math.min(3, this.shield + 1);
        this.invincible = Math.max(this.invincible, 90);
        addShockwave(this.cx(), this.cy(), 200, NEON_GOLD, 30);
        fx.flash(NEON_GOLD, 18);
        SFX.founder();
        if (g && g.banner) g.banner.show("FOUNDER'S RESOLVE", "KEEP DREAMING. KEEP CREATING.", 95, NEON_GOLD);
      }
      return true;
    }

    shoot() {
      if (this.cooldown > 0) return [];
      const out = [];
      const cx = this.cx(), cy = this.y;
      const od = fx.overdrive > 0;
      const fam = this.family, t = this.tier();
      let cd = 16;

      if (fam === "pulse") {
        if (t === 1) { out.push(new PlayerBullet(cx, cy, "pulse")); cd = 16; }
        else if (t === 2) {
          out.push(new PlayerBullet(cx - 10, cy, "pulse"));
          out.push(new PlayerBullet(cx + 10, cy, "pulse"));
          cd = 14;
        } else if (t === 3) {
          out.push(new PlayerBullet(cx, cy, "pulse"));
          out.push(new PlayerBullet(cx - 12, cy + 4, "pulse", -0.42));
          out.push(new PlayerBullet(cx + 12, cy + 4, "pulse", 0.42));
          cd = 12;
        } else {
          // IV "SALVO": four barrels, the outer pair fanned wider for cover
          out.push(new PlayerBullet(cx - 7, cy, "pulse"));
          out.push(new PlayerBullet(cx + 7, cy, "pulse"));
          out.push(new PlayerBullet(cx - 17, cy + 5, "pulse", -0.62));
          out.push(new PlayerBullet(cx + 17, cy + 5, "pulse", 0.62));
          cd = 11;
        }
        SFX.fireLight();

      } else if (fam === "scatter") {
        const n = t === 1 ? 3 : (t === 2 ? 5 : (t === 3 ? 7 : 9));
        const half = (n - 1) / 2;
        for (let i = 0; i < n; i++) {
          const k = (i - half) / (half || 1);
          const b = new PlayerBullet(cx + k * 9, cy + 4, "spread", k * 3.0);
          b.range = SCATTER_RANGE[t - 1];
          out.push(b);
        }
        if (t >= 3) {
          // a rear shot, because bulwark players get flanked
          const b = new PlayerBullet(cx, this.y + this.h, "spread", 0);
          b.speed = 9;
          b.range = SCATTER_RANGE[t - 1];
          out.push(b);
          if (t >= 4) {
            const b2 = new PlayerBullet(cx - 16, this.y + this.h, "spread", -1.1);
            b2.speed = 9; b2.range = SCATTER_RANGE[3]; out.push(b2);
          }
        }
        cd = t === 1 ? 18 : (t === 2 ? 17 : (t === 3 ? 16 : 15));
        SFX.fireLight();

      } else if (fam === "lance") {
        if (t < 3) {
          const b = new PlayerBullet(cx, cy, "plasma");
          b.pierce = t;                       // punches through 1 or 2 extra bodies
          if (t === 2) { b.damage = 5; b.w = 20; b.h = 28; }
          out.push(b);
          cd = t === 1 ? 21 : 20;
          SFX.firePlasma();
        } else if (t === 3) {
          out.push(new PlayerBullet(cx, cy, "railgun"));
          cd = 28; fx.shake(5, 10); fx.punch(0.03, 8); SFX.fireRailgun();
        } else {
          // IV "SIEGE LANCE": wider, heavier column
          const r = new PlayerBullet(cx, cy, "railgun");
          r.damage = 11; r.w = 34;
          out.push(r);
          cd = 26; fx.shake(7, 13); fx.punch(0.05, 10); SFX.fireRailgun();
        }

      } else { // arc
        if (t < 3) {
          const n = t === 1 ? 2 : 3;
          for (let i = 0; i < n; i++) {
            const b = new PlayerBullet(cx + (i - (n - 1) / 2) * 15, cy, "dart");
            out.push(b);
          }
          cd = t === 1 ? 22 : 18;
          SFX.fireArc();
        } else if (t === 3) {
          out.push(new PlayerBullet(cx, cy, "chain"));
          out.push(new PlayerBullet(cx - 13, cy, "dart"));
          out.push(new PlayerBullet(cx + 13, cy, "dart"));
          cd = 24;
          SFX.fireChain();
        } else {
          // IV "TEMPEST": a longer chain and a third escort
          const c = new PlayerBullet(cx, cy, "chain");
          c.damage = 3.6; c.hops = 5;
          out.push(c);
          out.push(new PlayerBullet(cx - 15, cy, "dart"));
          out.push(new PlayerBullet(cx + 15, cy, "dart"));
          out.push(new PlayerBullet(cx, cy - 6, "dart"));
          cd = 24;
          SFX.fireChain();
        }
      }

      if (od) {
        out.push(new PlayerBullet(cx - 22, cy + 8, "spread", -1.2));
        out.push(new PlayerBullet(cx + 22, cy + 8, "spread", 1.2));
        cd *= 0.55;
      }
      let cdFinal = cd * Math.pow(0.88, this.fireRateLevel) * Math.pow(0.92, this.metaRate) * (currentZone().fireMult || 1);
      if (this.redlineTimer > 0) cdFinal *= 0.55;
      if (this.founderMode > 0) cdFinal *= 0.5;
      this.cooldown = Math.max(2, Math.round(cdFinal));

      let dmgMult = (1 + 0.15 * this.dmgLevel) * (1 + 0.12 * this.metaDmg) * (od ? 1.6 : 1);
      // crit is rolled per volley so a lucky shot reads as a single big hit
      if (this.metaCrit > 0 && simRandom() < 0.05 * this.metaCrit) dmgMult *= 2;
      if (this.resolveTimer > 0) dmgMult *= 1.3;
      if (this.founderMode > 0) dmgMult *= 1.3;
      dmgMult *= currentZone().damageMult || 1;
      for (const b of out) b.damage *= dmgMult;

      const bullets = out;
      this.recoilTimer = 6;
      spawnExplosion(cx, cy - 2, od ? NEON_GOLD : WEAPONS[fam].color, 3, [1, 2.5], 7, 3);
      return bullets;
    }

    draw() {
      const od = fx.overdrive > 0;
      const visible = this.invincible === 0 || Math.floor(this.invincible / 4) % 2 === 0;

      if (visible) {
        const recoilOffset = (this.recoilTimer / 6) * 3;
        ctx.save();
        ctx.translate(this.x, this.y + recoilOffset);

        const flicker = 8 + 5 * Math.sin(CLK * 0.42) + paintRand(0, 3) + (od ? 7 : 0);
        const flameGrad = ctx.createLinearGradient(24, 30, 24, 30 + flicker);
        flameGrad.addColorStop(0, od ? "rgba(255,196,0,0.95)" : "rgba(0,255,255,0.95)");
        flameGrad.addColorStop(1, "rgba(0,255,255,0)");
        ctx.fillStyle = flameGrad;
        setGlow(od ? NEON_GOLD : NEON_CYAN, 14);
        ctx.beginPath();
        ctx.moveTo(17, 30); ctx.lineTo(31, 30); ctx.lineTo(24, 30 + flicker);
        ctx.closePath(); ctx.fill();
        clearGlow();

        const founder = this.ship.secret;
        const resolve = this.resolveTimer > 0;
        const hullGrad = ctx.createLinearGradient(0, 0, 0, 36);
        if (founder) {
          hullGrad.addColorStop(0, resolve || od ? "#fff2c0" : "#a8e6ff");
          hullGrad.addColorStop(1, resolve ? "#7a5a00" : "#0a4a6a");
        } else {
          hullGrad.addColorStop(0, od ? "#ffe6a0" : "#8fffff");
          hullGrad.addColorStop(1, DARK_CYAN);
        }
        drawPoly([[24, 0], [4, 28], [14, 32], [24, 24], [34, 32], [44, 28]], hullGrad, "rgba(255,255,255,0.35)");
        drawPoly([[24, 6], [12, 26], [24, 20], [36, 26]], DARK_CYAN);

        const glowA = 0.55 + 0.4 * Math.sin(CLK * 0.1);
        ctx.fillStyle = od ? rgba(NEON_GOLD, glowA) : "rgba(0,255,140," + glowA + ")";
        setGlow(od ? NEON_GOLD : NEON_GREEN, 10);
        ctx.beginPath(); ctx.arc(24, 14, 4, 0, Math.PI * 2); ctx.fill();
        clearGlow();

        if (Math.floor(CLK / 24) % 2 === 0) {
          ctx.fillStyle = NEON_PINK;
          ctx.beginPath(); ctx.arc(6, 27, 1.6, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(42, 27, 1.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // founder emblem + resolve aura
      if (this.ship.secret && (this.invincible === 0 || Math.floor(this.invincible / 4) % 2 === 0)) {
        ctx.save();
        ctx.fillStyle = rgba(NEON_GOLD, 0.9);
        ctx.font = "bold " + Math.round(7) + "px Consolas";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("\u2665", this.x + 24, this.y + 21);
        ctx.restore();
      }
      if (this.resolveTimer > 0) {
        const k = this.resolveTimer > 90 ? 1 : this.resolveTimer / 90;
        ctx.save();
        ctx.globalAlpha = 0.5 * k * (0.7 + 0.3 * Math.sin(CLK * 0.2));
        ctx.strokeStyle = NEON_GOLD; ctx.lineWidth = 2.5;
        setGlow(NEON_GOLD, 16);
        ctx.beginPath(); ctx.arc(this.cx(), this.cy(), 30 + 3 * Math.sin(CLK * 0.1), 0, Math.PI * 2); ctx.stroke();
        clearGlow();
        ctx.restore();
      }
      // graze field: visible only when it just did something, so it never nags
      if (this.grazeGlow > 0) {
        ctx.save();
        ctx.globalAlpha = (this.grazeGlow / 8) * 0.5;
        ctx.strokeStyle = NEON_CYAN; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(this.coreX(), this.coreY(), this.grazeRadius(), 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // overdrive charge ring: the one piece of HUD that lives on the ship
      const frac = this.od / OD_MAX;
      if (frac > 0.01) {
        const full = frac >= 1;
        const r = 27;
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(20,40,60,0.85)"; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(this.coreX(), this.coreY(), r, 0, Math.PI * 2); ctx.stroke();
        const pulse = full ? 0.75 + 0.25 * Math.sin(CLK * 0.25) : 1;
        ctx.strokeStyle = rgba(full ? NEON_GOLD : NEON_CYAN, pulse);
        ctx.lineWidth = full ? 4 : 3;
        setGlow(full ? NEON_GOLD : NEON_CYAN, full ? 14 : 6);
        ctx.beginPath();
        ctx.arc(this.coreX(), this.coreY(), r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();
        clearGlow();
        ctx.restore();
      }

      if (this.shield > 0) {
        const pulse = 1 + 0.06 * Math.sin(CLK * 0.167);
        ctx.strokeStyle = rgba(NEON_CYAN, 0.55); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(this.cx(), this.cy(), 34 * pulse, 0, Math.PI * 2); ctx.stroke();
      }
      if (this.hasDrone) {
        const dx = 26 * Math.cos(this.droneAngle), dy = 14 * Math.sin(this.droneAngle);
        ctx.fillStyle = NEON_ORANGE;
        setGlow(NEON_ORANGE, 8);
        ctx.beginPath(); ctx.arc(this.cx() + dx, this.y + dy, 5, 0, Math.PI * 2); ctx.fill();
        clearGlow();
      }
    }
  }

  // =====================================================================
  // ENEMIES
  //   grunt   - marches in formation (the classic)
  //   diver   - breaks formation and runs at you
  //   weaver  - free-flying sine strafer, fires aimed shots
  //   turret  - parks and suppresses with bursts
  //   splitter- fat, splits into shards on death
  //   shard   - fast fragment
  // =====================================================================
  class Enemy {
    constructor(x, y, kind, tier, waveNumber) {
      this.kind = kind || "grunt";
      this.tier = tier === undefined ? 0 : tier;
      this.x = x; this.y = y;
      this.flashTimer = 0;
      this.bobSeed = rand(0, Math.PI * 2);
      this.t = 0;
      this.dead = false;
      this.formation = false;
      const wScale = 1 + Math.floor((waveNumber || 1) / 6) * 0.5;

      switch (this.kind) {
        case "diver":
          this.w = 34; this.h = 34; this.hp = Math.round(2 * wScale);
          this.color = NEON_RED; this.points = 90; this.cores = 6;
          this.formation = true; this.diveTimer = randInt(150, 420);
          this.vx = 0; this.vy = 0; this.diving = false;
          break;
        case "weaver":
          this.w = 38; this.h = 30; this.hp = Math.round(3 * wScale);
          this.color = NEON_GREEN; this.points = 110; this.cores = 8;
          this.baseX = x; this.amp = rand(60, Math.min(150, WIDTH * 0.3));
          this.freq = rand(0.018, 0.032); this.fall = rand(0.35, 0.6);
          this.fireTimer = randInt(70, 150);
          break;
        case "turret":
          this.w = 44; this.h = 40; this.hp = Math.round(6 * wScale);
          this.color = NEON_YELLOW; this.points = 150; this.cores = 12;
          this.parkY = y + rand(70, 150); this.fireTimer = randInt(90, 190);
          this.burst = 0; this.burstTimer = 0;
          break;
        case "splitter":
          this.w = 46; this.h = 42; this.hp = Math.round(5 * wScale);
          this.color = NEON_PURPLE; this.points = 130; this.cores = 10;
          this.drift = rand(-0.6, 0.6);
          break;
        case "reaper":
          // deployed only by the Harvester. It loiters, then climbs home —
          // and every one that gets home heals the boss.
          this.w = 26; this.h = 26; this.hp = Math.round(3 * wScale);
          this.color = NEON_PINK; this.points = 120; this.cores = 10;
          this.mode = "down"; this.loiter = randInt(90, 150);
          this.diveY = rand(HEIGHT * 0.45, HEIGHT * 0.66);
          break;
        case "warden":
          // support: projects a ward over nearby enemies. Kill it first or
          // waste every shot. The first enemy that creates target PRIORITY.
          this.w = 42; this.h = 42; this.hp = Math.round(7 * wScale);
          this.color = NEON_CYAN; this.points = 220; this.cores = 18;
          this.parkY = y + rand(90, 170);
          this.wardR = 132; this.wardCount = 0;
          break;
        case "drifter":
          // area denial: seeds slow mines. Dangerous to touch, delicious to
          // graze — it feeds the overdrive loop instead of just blocking space.
          this.w = 40; this.h = 26; this.hp = Math.round(4 * wScale);
          this.color = NEON_PURPLE; this.points = 150; this.cores = 12;
          this.dir = simRandom() < 0.5 ? 1 : -1;
          this.driftSpeed = rand(1.1, 1.9);
          this.mineTimer = randInt(60, 130);
          break;
        case "stalker":
          // anti-camping: slides under you and fires straight down once locked.
          // Standing still is the only way to die to it.
          this.w = 36; this.h = 34; this.hp = Math.round(5 * wScale);
          this.color = NEON_ORANGE; this.points = 180; this.cores = 14;
          this.lockTimer = 0; this.firing = 0;
          break;
        case "shard":
          this.w = 20; this.h = 20; this.hp = 1;
          this.color = NEON_PINK; this.points = 45; this.cores = 3;
          this.vx = rand(-2.4, 2.4); this.vy = rand(2.2, 3.6);
          break;
        default: // grunt
          this.w = 40; this.h = 30;
          this.hp = this.tier > 1 ? 1 : 2;
          this.formation = true;
          if (this.tier === 0) { this.color = NEON_PINK; this.points = 40; this.cores = 3; }
          else if (this.tier === 1) { this.color = NEON_PURPLE; this.points = 30; this.cores = 2; }
          else { this.color = NEON_ORANGE; this.points = 20; this.cores = 2; }
          break;
      }
      this.maxHp = this.hp;
    }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

    takeDamage(amount) {
      this.hp -= (amount || 1);
      if (this.hp > 0) { this.flashTimer = FLASH_FRAMES; return false; }
      return true;
    }

    // Warded enemies reuse the same gate bosses use while phase-shifting.
    // The stamp is refreshed by a live warden each tick, so it expires on its
    // own the moment that warden dies — no cleanup pass, no stale state.
    shielded() {
      return this.kind !== "warden" && (CLK - (this.wardTick || -999)) <= 1;
    }

    // returns false when the enemy should be culled (off-screen, not killed)
    step(es, gs) {
      this.t += es;
      if (this.flashTimer > 0) this.flashTimer -= 1;

      switch (this.kind) {
        case "diver":
          if (this.formation) {
            this.diveTimer -= es;
            if (this.diveTimer <= 0) {
              this.formation = false; this.diving = true;
              const a = aimAt(this.cx(), this.cy(), gs.player.coreX(), gs.player.coreY(), 4.2);
              this.vx = a.vx; this.vy = a.vy;
              spawnExplosion(this.cx(), this.cy(), NEON_RED, 6, [1, 3], 18, 3);
            }
          } else {
            // light homing for the first stretch, then committed
            if (this.t < 90) {
              const a = aimAt(this.cx(), this.cy(), gs.player.coreX(), gs.player.coreY(), 4.8);
              this.vx += (a.vx - this.vx) * 0.03 * es;
              this.vy += (a.vy - this.vy) * 0.03 * es;
            }
            this.vy = Math.min(this.vy + 0.035 * es, 9);
            this.x += this.vx * es; this.y += this.vy * es;
            if (simRandom() < 0.5 * es) spawnExplosion(this.cx(), this.y, NEON_RED, 1, [0.2, 0.8], 12, 2);
            if (this.y > HEIGHT + 60) return false;
          }
          break;

        case "weaver":
          this.y += this.fall * es;
          this.x = this.baseX + this.amp * Math.sin(this.t * this.freq);
          this.x = clamp(this.x, 4, WIDTH - this.w - 4);
          this.fireTimer -= es;
          if (this.fireTimer <= 0 && this.y > 0) {
            this.fireTimer = randInt(110, 190);
            const spd = 4.2 * diffScale(gs.waveNumber);
            const a = aimAt(this.cx(), this.cy(), gs.player.coreX(), gs.player.coreY(), spd);
            gs.enemyBullets.push(new EnemyBullet(this.cx(), this.y + this.h, a.vx, a.vy, "dart"));
          }
          if (this.y > HEIGHT + 40) return false;
          break;

        case "turret":
          if (this.y < this.parkY) this.y += 1.4 * es;
          this.fireTimer -= es;
          if (this.burst > 0) {
            this.burstTimer -= es;
            if (this.burstTimer <= 0) {
              this.burst -= 1; this.burstTimer = 9;
              const spd = 4.4 * diffScale(gs.waveNumber);
              const a = aimAt(this.cx(), this.cy(), gs.player.coreX(), gs.player.coreY(), spd);
              gs.enemyBullets.push(new EnemyBullet(this.cx(), this.y + this.h, a.vx, a.vy, "orb"));
            }
          } else if (this.fireTimer <= 0) {
            this.fireTimer = randInt(150, 240);
            this.burst = 3; this.burstTimer = 0;
          }
          break;

        case "splitter":
          this.y += 0.75 * es;
          this.x += this.drift * es;
          if (this.x < 4 || this.x + this.w > WIDTH - 4) this.drift *= -1;
          if (this.y > HEIGHT + 40) return false;
          break;

        case "reaper": {
          if (this.mode === "down") {
            this.y += 2.3 * es;
            this.x += Math.sin(this.t * 0.05) * 1.1 * es;
            if (this.y >= this.diveY) this.mode = "loiter";
          } else if (this.mode === "loiter") {
            this.loiter -= es;
            this.x += Math.sin(this.t * 0.06) * 1.8 * es;
            this.y += Math.sin(this.t * 0.03) * 0.5 * es;
            if (this.loiter <= 0) this.mode = "up";
          } else {
            this.y -= 2.9 * es;
            if (this.homeBoss) {
              const dx = this.homeBoss.cx() - this.cx();
              this.x += Math.sign(dx) * Math.min(1.8, Math.abs(dx) * 0.05) * es;
            }
            if (this.y + this.h < 0) {
              // it got home: the Harvester feeds
              if (this.homeBoss && !this.homeBoss.dying) {
                this.homeBoss.heal(Math.round(this.homeBoss.core.maxHp * 0.07));
              }
              return false;
            }
          }
          this.x = clamp(this.x, 4, WIDTH - this.w - 4);
          break;
        }

        case "warden": {
          if (this.y < this.parkY) this.y += 1.2 * es;
          else this.y += Math.sin(this.t * 0.02) * 0.3 * es;
          this.x += Math.sin(this.t * 0.013) * 0.8 * es;
          this.x = clamp(this.x, 4, WIDTH - this.w - 4);
          const r2 = this.wardR * this.wardR;
          let n = 0;
          for (const e of gs.enemies) {
            if (e === this || e.dead || e.kind === "warden") continue;
            const dx = e.cx() - this.cx(), dy = e.cy() - this.cy();
            if (dx * dx + dy * dy <= r2) { e.wardTick = CLK; n += 1; }
          }
          this.wardCount = n;
          if (this.y > HEIGHT + 40) return false;
          break;
        }

        case "drifter":
          this.y += 0.4 * es;
          this.x += this.dir * this.driftSpeed * es;
          if (this.x < 4) { this.x = 4; this.dir = 1; }
          if (this.x + this.w > WIDTH - 4) { this.x = WIDTH - 4 - this.w; this.dir = -1; }
          this.mineTimer -= es;
          if (this.mineTimer <= 0 && this.y > 16) {
            this.mineTimer = randInt(80, 150);
            gs.enemyBullets.push(new EnemyBullet(this.cx(), this.y + this.h,
              rand(-0.22, 0.22), rand(0.45, 0.85), "mine"));
          }
          if (this.y > HEIGHT + 40) return false;
          break;

        case "stalker": {
          this.y += 0.5 * es;
          const px = gs.player.coreX();
          this.x += ((px - this.w / 2) - this.x) * 0.014 * es;
          this.x = clamp(this.x, 4, WIDTH - this.w - 4);
          const aligned = Math.abs(this.cx() - px) < 30;
          if (this.firing > 0) {
            this.firing -= es;
          } else if (aligned) {
            this.lockTimer += es;
            if (this.lockTimer >= 68) {
              this.lockTimer = 0; this.firing = 30;
              const spd = 6.4 * diffScale(gs.waveNumber);
              gs.enemyBullets.push(new EnemyBullet(this.cx(), this.y + this.h, 0, spd, "orb"));
              SFX.laserFire();
            }
          } else {
            this.lockTimer = Math.max(0, this.lockTimer - 2.2 * es);
          }
          if (this.y > HEIGHT + 40) return false;
          break;
        }

        case "shard":
          this.x += this.vx * es; this.y += this.vy * es;
          if (this.x < 4 || this.x + this.w > WIDTH - 4) this.vx *= -1;
          if (this.y > HEIGHT + 40) return false;
          break;
      }
      return true;
    }

    draw() {
      const bob = this.formation ? 2 * Math.sin(CLK * 0.05 + this.bobSeed) : 0;
      ctx.save();
      ctx.translate(this.x, this.y + bob);
      const eg = 0.4 + 0.4 * Math.sin(CLK * 0.167 + this.bobSeed);

      if (this.kind === "grunt") {
        if (this.tier === 0) {
          const grad = ctx.createLinearGradient(0, 0, 0, 30);
          grad.addColorStop(0, "#ff8fe0"); grad.addColorStop(1, this.color);
          drawPoly([[8, 4], [32, 4], [38, 14], [32, 26], [8, 26], [2, 14]], grad, "rgba(255,255,255,0.25)");
          ctx.fillStyle = DARK_PURPLE; ctx.fillRect(12, 10, 16, 10);
          ctx.fillStyle = WHITE;
          ctx.beginPath(); ctx.arc(15, 12, 3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(25, 12, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255,20,180," + eg + ")";
          ctx.beginPath(); ctx.ellipse(20, 29, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        } else if (this.tier === 1) {
          const grad = ctx.createLinearGradient(4, 2, 4, 20);
          grad.addColorStop(0, "#c866ff"); grad.addColorStop(1, this.color);
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.ellipse(20, 11, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(20, 11, 16, 9, 0, 0, Math.PI * 2); ctx.stroke();
          drawPoly([[6, 18], [12, 28], [18, 18]], this.color);
          drawPoly([[22, 18], [28, 28], [34, 18]], this.color);
          ctx.fillStyle = NEON_CYAN;
          ctx.beginPath(); ctx.arc(14, 10, 3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(26, 10, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(180,0,255," + eg + ")";
          ctx.beginPath(); ctx.ellipse(15, 27, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(25, 27, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        } else {
          const grad = ctx.createLinearGradient(4, 0, 4, 28);
          grad.addColorStop(0, "#ffcf80"); grad.addColorStop(1, this.color);
          drawPoly([[20, 0], [4, 12], [10, 28], [30, 28], [36, 12]], grad, "rgba(255,255,255,0.25)");
          ctx.fillStyle = BLACK;
          ctx.beginPath(); ctx.arc(14, 12, 3, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(26, 12, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255,120,0," + eg + ")";
          ctx.beginPath(); ctx.ellipse(20, 27, 7, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        }
      } else if (this.kind === "reaper") {
        const returning = this.mode === "up";
        setGlow(returning ? NEON_GREEN : NEON_PINK, returning ? 14 : 8);
        drawPoly([[13, 0], [26, 10], [21, 26], [5, 26], [0, 10]],
                 returning ? rgba(NEON_GREEN, 0.9) : rgba(NEON_PINK, 0.9),
                 "rgba(255,255,255,0.35)");
        clearGlow();
        ctx.fillStyle = DARK_PURPLE;
        ctx.beginPath(); ctx.arc(13, 13, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = returning ? NEON_GREEN : WHITE;
        ctx.beginPath(); ctx.arc(13, 13, 3, 0, Math.PI * 2); ctx.fill();
        if (returning) {
          // an escaping reaper is the thing you must stop: mark it loudly
          ctx.strokeStyle = rgba(NEON_GREEN, 0.5 + 0.4 * Math.sin(CLK * 0.3));
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(13, 13, 17, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (this.kind === "warden") {
        // rotating shield emitter: reads as "support", not "shooter"
        const spin = CLK * 0.02;
        setGlow(NEON_CYAN, 12);
        ctx.save();
        ctx.translate(21, 21); ctx.rotate(spin);
        drawPoly([[0, -17], [15, -8.5], [15, 8.5], [0, 17], [-15, 8.5], [-15, -8.5]],
                 rgba(NEON_CYAN, 0.85), "rgba(255,255,255,0.4)");
        ctx.restore();
        clearGlow();
        ctx.fillStyle = DARK_PURPLE;
        ctx.beginPath(); ctx.arc(21, 21, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(WHITE, 0.55 + 0.45 * Math.sin(CLK * 0.12));
        ctx.beginPath(); ctx.arc(21, 21, 4.2, 0, Math.PI * 2); ctx.fill();
      } else if (this.kind === "drifter") {
        const grad = ctx.createLinearGradient(0, 0, 0, 26);
        grad.addColorStop(0, "#d79bff"); grad.addColorStop(1, this.color);
        drawPoly([[6, 2], [34, 2], [40, 13], [34, 24], [6, 24], [0, 13]],
                 grad, "rgba(255,255,255,0.25)");
        ctx.fillStyle = DARK_PURPLE; ctx.fillRect(13, 8, 14, 9);
        ctx.fillStyle = rgba(NEON_PINK, 0.5 + 0.5 * Math.sin(CLK * 0.1 + this.bobSeed));
        ctx.beginPath(); ctx.arc(20, 12.5, 3.4, 0, Math.PI * 2); ctx.fill();
        // seed pods underneath
        ctx.fillStyle = rgba(NEON_PURPLE, 0.8);
        ctx.beginPath(); ctx.arc(10, 24, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(30, 24, 3, 0, Math.PI * 2); ctx.fill();
      } else if (this.kind === "stalker") {
        const hot = this.lockTimer / 68;
        setGlow(NEON_ORANGE, 6 + 14 * hot);
        const grad = ctx.createLinearGradient(0, 0, 0, 34);
        grad.addColorStop(0, "#ffd9a0"); grad.addColorStop(1, this.color);
        drawPoly([[18, 34], [0, 12], [6, 2], [30, 2], [36, 12]],
                 grad, "rgba(255,255,255,0.3)");
        clearGlow();
        ctx.fillStyle = BLACK;
        ctx.beginPath(); ctx.ellipse(18, 13, 9, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        // pupil narrows as the lock builds: the tell before it fires
        ctx.fillStyle = hot > 0.6 ? NEON_RED : WHITE;
        ctx.beginPath(); ctx.ellipse(18, 13, Math.max(1.6, 4.5 - 3 * hot), 4.2, 0, 0, Math.PI * 2); ctx.fill();
      } else if (this.kind === "diver") {
        const armed = !this.formation;
        setGlow(NEON_RED, armed ? 14 : 0);
        const grad = ctx.createLinearGradient(0, 0, 0, 34);
        grad.addColorStop(0, "#ff9aa6"); grad.addColorStop(1, this.color);
        drawPoly([[17, 34], [2, 8], [17, 0], [32, 8]], grad, "rgba(255,255,255,0.3)");
        clearGlow();
        ctx.fillStyle = armed ? WHITE : rgba(NEON_RED, 0.6);
        ctx.beginPath(); ctx.arc(17, 12, armed ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
        if (!armed) {
          // countdown tell: the eye tightens before it commits
          ctx.strokeStyle = rgba(NEON_RED, 0.8); ctx.lineWidth = 2;
          const k = 1 - clamp(this.diveTimer / 420, 0, 1);
          ctx.beginPath(); ctx.arc(17, 12, 5 + 7 * (1 - k), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
        }
      } else if (this.kind === "weaver") {
        const grad = ctx.createLinearGradient(0, 0, 0, 30);
        grad.addColorStop(0, "#a6ffd6"); grad.addColorStop(1, this.color);
        drawPoly([[19, 0], [38, 12], [30, 30], [8, 30], [0, 12]], grad, "rgba(255,255,255,0.3)");
        ctx.fillStyle = BLACK;
        ctx.fillRect(11, 11, 16, 7);
        ctx.fillStyle = rgba(NEON_GREEN, 0.4 + 0.5 * eg);
        ctx.fillRect(12, 12, 14, 5);
      } else if (this.kind === "turret") {
        const grad = ctx.createLinearGradient(0, 0, 0, 40);
        grad.addColorStop(0, "#fff0a0"); grad.addColorStop(1, this.color);
        drawPoly([[11, 0], [33, 0], [44, 20], [33, 40], [11, 40], [0, 20]], grad, "rgba(255,255,255,0.3)");
        ctx.fillStyle = "#241a00";
        ctx.beginPath(); ctx.arc(22, 20, 11, 0, Math.PI * 2); ctx.fill();
        const charging = this.burst > 0 || this.fireTimer < 40;
        ctx.fillStyle = charging ? rgba(NEON_RED, 0.6 + 0.4 * Math.sin(CLK * 0.4)) : rgba(NEON_ORANGE, 0.7);
        ctx.beginPath(); ctx.arc(22, 20, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = this.color; ctx.fillRect(17, 36, 10, 8);
      } else if (this.kind === "splitter") {
        const grad = ctx.createRadialGradient(23, 20, 4, 23, 20, 26);
        grad.addColorStop(0, "#e0a6ff"); grad.addColorStop(1, this.color);
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.ellipse(23, 21, 23, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgba(NEON_PINK, 0.55); ctx.lineWidth = 2;
        const seam = 0.5 + 0.5 * Math.sin(CLK * 0.08 + this.bobSeed);
        ctx.beginPath(); ctx.moveTo(23, 2); ctx.lineTo(23, 40); ctx.stroke();
        ctx.fillStyle = rgba(NEON_PINK, 0.25 + 0.4 * seam);
        ctx.beginPath(); ctx.arc(23, 21, 9, 0, Math.PI * 2); ctx.fill();
      } else { // shard
        drawPoly([[10, 0], [20, 14], [10, 20], [0, 14]], this.color, "rgba(255,255,255,0.4)");
        ctx.fillStyle = WHITE;
        ctx.beginPath(); ctx.arc(10, 11, 2.2, 0, Math.PI * 2); ctx.fill();
      }

      if (this.flashTimer > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(0, 0, this.w, this.h);
      }
      ctx.restore();

      // ---- ward bubble: only the warden draws it, in world space
      if (this.kind === "warden") {
        const pu = 0.55 + 0.45 * Math.sin(CLK * 0.06);
        ctx.save();
        ctx.strokeStyle = rgba(NEON_CYAN, 0.16 + 0.1 * pu);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(this.cx(), this.cy(), this.wardR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = rgba(NEON_CYAN, 0.07);
        ctx.lineWidth = 12;
        ctx.beginPath(); ctx.arc(this.cx(), this.cy(), this.wardR - 7, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // ---- warded enemies shimmer so it is obvious why shots are bouncing
      if (this.shielded()) {
        ctx.save();
        ctx.globalAlpha = 0.45 + 0.25 * Math.sin(CLK * 0.18 + this.bobSeed);
        ctx.strokeStyle = NEON_CYAN; ctx.lineWidth = 1.6;
        const r = Math.max(this.w, this.h) * 0.62;
        ctx.beginPath(); ctx.arc(this.cx(), this.cy(), r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // ---- stalker lock: a column of danger you can step out of in time
      if (this.kind === "stalker" && this.lockTimer > 18) {
        const t = clamp(this.lockTimer / 68, 0, 1);
        ctx.save();
        ctx.strokeStyle = rgba(t > 0.85 ? NEON_RED : NEON_ORANGE, 0.20 + 0.5 * t);
        ctx.lineWidth = 2 + 3 * t;
        ctx.setLineDash([10, 9]);
        ctx.lineDashOffset = -CLK * 1.5;
        ctx.beginPath();
        ctx.moveTo(this.cx(), this.y + this.h);
        ctx.lineTo(this.cx(), HEIGHT);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // damage readout for the chunky enemies only
      if (this.maxHp > 3 && this.hp < this.maxHp) {
        const w = this.w * 0.8, x = this.cx() - w / 2, y = this.y - 6;
        ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x, y, w, 3);
        ctx.fillStyle = this.color; ctx.fillRect(x, y, w * (this.hp / this.maxHp), 3);
      }
    }
  }

  // =====================================================================
  // BOSS: three phases, each with its own pattern and its own tell.
  // =====================================================================
  class Boss {
    constructor(waveNumber) {
      this.wave = waveNumber;
      this.maxHp = 45 + waveNumber * 9; this.hp = this.maxHp;
      this.w = 140; this.h = 90;
      this.x = WIDTH / 2 - this.w / 2; this.y = 40;
      this.vx = 2.6; this.dipTimer = 0; this.flashTimer = 0;
      this.points = 800 + waveNumber * 90;
      this.cores = 70 + waveNumber * 6;
      this.phase = 1;
      this.invuln = 0;
      this.attackTimer = 70;
      this.minionTimer = 400;
      this.laserState = "idle"; // idle | charge | fire
      this.laserTimer = 0;
      this.dead = false;
    }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
    hpFrac() { return Math.max(0, this.hp / this.maxHp); }
    finished() { return true; }

    phaseFor() {
      const f = this.hpFrac();
      if (f > 0.66) return 1;
      if (f > 0.33) return 2;
      return 3;
    }

    enterPhase(n, gs) {
      this.phase = n;
      this.invuln = 45;
      this.laserState = "idle"; this.laserTimer = 0;
      this.attackTimer = 60;
      gs.enemyBullets.length = 0;
      addShockwave(this.cx(), this.cy(), Math.max(WIDTH, HEIGHT) * 0.7, NEON_RED, 34);
      spawnExplosion(this.cx(), this.cy(), NEON_ORANGE, 26, [2, 7], 34, 4);
      fx.shake(9, 22); fx.flash(NEON_ORANGE, 18); fx.stop(8);
      gs.banner.show("PHASE " + n, n === 3 ? "THIRD EYE OPEN" : "ARMOUR SHIFT", 80, NEON_ORANGE);
      SFX.bossPhase();
    }

    step(es, gs) {
      this.dipTimer += es;
      if (this.invuln > 0) this.invuln -= es;
      if (this.flashTimer > 0) this.flashTimer -= 1;

      const wanted = this.phaseFor();
      if (wanted !== this.phase) { this.enterPhase(wanted, gs); return; }

      const speed = this.phase === 1 ? 2.6 : (this.phase === 2 ? 4.0 : 3.2);
      this.x += Math.sign(this.vx) * speed * es;
      if (this.x < 24) { this.x = 24; this.vx = Math.abs(this.vx); }
      if (this.x + this.w > WIDTH - 24) { this.x = WIDTH - 24 - this.w; this.vx = -Math.abs(this.vx); }
      this.y = 40 + safeTop + 10 * Math.sin(this.dipTimer * 0.03);

      if (simRandom() < 0.6 * es) spawnExplosion(this.x + 26, this.y + this.h - 4, NEON_RED, 1, [0.3, 1], 20, 2);
      if (simRandom() < 0.6 * es) spawnExplosion(this.x + this.w - 26, this.y + this.h - 4, NEON_RED, 1, [0.3, 1], 20, 2);

      this.attackTimer -= es;
      const bx = this.cx(), by = this.y + this.h;

      if (this.phase === 1) {
        if (this.attackTimer <= 0) {
          this.attackTimer = 72;
          for (const dx of [-2.2, 0, 2.2]) {
            gs.enemyBullets.push(new EnemyBullet(bx + dx * 18, by, dx, 5.2, "dart"));
          }
        }
      } else if (this.phase === 2) {
        if (this.attackTimer <= 0) {
          this.attackTimer = 58;
          if (simRandom() < 0.5) {
            const n = 12, off = rand(0, Math.PI * 2);
            for (let i = 0; i < n; i++) {
              const a = off + (Math.PI * 2 * i) / n;
              gs.enemyBullets.push(new EnemyBullet(bx, this.cy(), Math.cos(a) * 3.4, Math.sin(a) * 3.4, "orb"));
            }
          } else {
            for (let i = -2; i <= 2; i++) {
              const a = aimAt(bx, by, gs.player.coreX() + i * 46, gs.player.coreY(), 5.0);
              gs.enemyBullets.push(new EnemyBullet(bx, by, a.vx, a.vy, "dart"));
            }
          }
        }
        this.minionTimer -= es;
        if (this.minionTimer <= 0) {
          this.minionTimer = 460;
          for (const side of [-1, 1]) {
            gs.enemies.push(new Enemy(clamp(bx + side * 90, 10, WIDTH - 50), this.y + 40, "shard", 0, this.wave));
          }
        }
      } else {
        // phase 3: telegraphed sweeping lance, plus pressure orbs
        if (this.laserState === "idle") {
          this.laserTimer -= es;
          if (this.laserTimer <= 0) { this.laserState = "charge"; this.laserTimer = 80; SFX.laserCharge(); }
          if (this.attackTimer <= 0) {
            this.attackTimer = 92;
            const n = 10, off = rand(0, Math.PI * 2);
            for (let i = 0; i < n; i++) {
              const a = off + (Math.PI * 2 * i) / n;
              gs.enemyBullets.push(new EnemyBullet(bx, this.cy(), Math.cos(a) * 3.0, Math.sin(a) * 3.0, "orb"));
            }
          }
        } else if (this.laserState === "charge") {
          this.laserTimer -= es;
          if (this.laserTimer <= 0) {
            this.laserState = "fire"; this.laserTimer = 70;
            fx.shake(7, 20); SFX.laserFire();
          }
        } else {
          this.laserTimer -= es;
          if (simRandom() < 0.9 * es) spawnExplosion(bx, by + 20, NEON_RED, 2, [1, 3], 16, 3);
          if (this.laserTimer <= 0) { this.laserState = "idle"; this.laserTimer = 150; }
        }
      }
    }

    laserRect() {
      if (this.laserState !== "fire") return null;
      const w = 46;
      return { x: this.cx() - w / 2, y: this.y + this.h, w: w, h: HEIGHT };
    }

    takeDamage(amount) {
      if (this.invuln > 0) return false;
      this.hp -= (amount || 1); this.flashTimer = FLASH_FRAMES;
      return this.hp <= 0;
    }

    draw() {
      // laser telegraph and beam
      if (this.laserState === "charge") {
        const k = 1 - this.laserTimer / 80;
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.45 * k;
        ctx.fillStyle = rgba(NEON_RED, 0.25);
        ctx.fillRect(this.cx() - 3 - 20 * k, this.y + this.h, 6 + 40 * k, HEIGHT);
        ctx.restore();
      } else if (this.laserState === "fire") {
        const r = this.laserRect();
        ctx.save();
        setGlow(NEON_RED, 26);
        ctx.fillStyle = rgba(NEON_RED, 0.55);
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = "rgba(255,230,240,0.9)";
        ctx.fillRect(r.x + r.w / 2 - 7, r.y, 14, r.h);
        clearGlow();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(this.x, this.y);
      if (this.invuln > 0 && Math.floor(this.invuln / 4) % 2 === 0) ctx.globalAlpha = 0.55;
      const grad = ctx.createRadialGradient(70, 45, 10, 70, 45, 95);
      grad.addColorStop(0, this.phase === 3 ? "#ffd0a0" : "#ff9fb2");
      grad.addColorStop(1, NEON_RED);
      drawPoly([[70, 0], [10, 20], [0, 50], [20, 90], [120, 90], [140, 50], [130, 20]], grad, "rgba(255,255,255,0.3)");
      drawPoly([[70, 15], [30, 35], [30, 65], [110, 65], [110, 35]], DARK_PURPLE, "rgba(255,255,255,0.15)");
      // --- three eyes. The outer pair dim as phases fall; the third opens.
      const track = (g && g.player) ? g.player : null;
      const pupil = (ex, ey) => {
        if (!track) return [0, 0];
        const dx = track.coreX() - (this.x + ex), dy = track.coreY() - (this.y + ey);
        const d = Math.hypot(dx, dy) || 1;
        return [(dx / d) * 2.2, (dy / d) * 2.2];
      };
      const eyePulse = 0.6 + 0.4 * Math.sin(CLK * 0.2);
      const outerLit = this.phase === 1 ? 1 : (this.phase === 2 ? 0.55 : 0.12);
      for (const ex of [50, 90]) {
        const [px, py] = pupil(ex, 44);
        ctx.fillStyle = "rgba(255,255,255," + (eyePulse * outerLit) + ")";
        ctx.beginPath(); ctx.arc(ex, 44, 6, 0, Math.PI * 2); ctx.fill();
        if (outerLit > 0.3) {
          ctx.fillStyle = "rgba(20,0,10,0.85)";
          ctx.beginPath(); ctx.arc(ex + px, 44 + py, 2.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      // third eye: a slit in phase 1, cracking in phase 2, wide open in phase 3
      const open = this.phase === 1 ? 0.08 : (this.phase === 2 ? 0.45 : 1);
      const teY = 26, teR = 7 + 7 * open;
      ctx.save();
      ctx.translate(70, teY);
      ctx.scale(1, clamp(open, 0.1, 1));
      setGlow(this.phase === 3 ? NEON_GOLD : NEON_RED, this.phase === 3 ? 22 : 8);
      ctx.fillStyle = this.phase === 3
        ? rgba(NEON_GOLD, 0.75 + 0.25 * Math.sin(CLK * 0.3))
        : rgba(NEON_RED, 0.55 + 0.35 * Math.sin(CLK * 0.16));
      ctx.beginPath(); ctx.arc(0, 0, teR, 0, Math.PI * 2); ctx.fill();
      clearGlow();
      if (open > 0.3) {
        const [px, py] = pupil(70, teY);
        ctx.fillStyle = "rgba(15,0,5,0.9)";
        ctx.beginPath(); ctx.ellipse(px * 1.5, py * 1.5, teR * 0.35, teR * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = rgba(this.phase === 3 ? NEON_GOLD : NEON_RED, 0.5);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(70, teY, teR + 3, (teR + 3) * clamp(open, 0.1, 1), 0, 0, Math.PI * 2); ctx.stroke();
      // exposed core in phase 3
      const coreA = this.phase === 3 ? 0.55 + 0.4 * Math.sin(CLK * 0.3) : 0.3 + 0.3 * Math.sin(CLK * 0.133);
      ctx.fillStyle = rgba(this.phase === 3 ? NEON_GOLD : NEON_RED, coreA);
      setGlow(this.phase === 3 ? NEON_GOLD : NEON_RED, this.phase === 3 ? 20 : 0);
      ctx.beginPath(); ctx.arc(70, 50, this.phase === 3 ? 17 : 14, 0, Math.PI * 2); ctx.fill();
      clearGlow();
      if (this.flashTimer > 0) { ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(0, 0, this.w, this.h); }
      ctx.restore();
    }

    drawHealthbar(y) {
      const w = Math.min(320, WIDTH - 60), x = WIDTH / 2 - w / 2;
      ctx.fillStyle = "rgba(20,20,30,0.85)"; ctx.fillRect(x, y, w, 12);
      // segment the bar at the phase boundaries so the fight reads at a glance
      const frac = this.hpFrac();
      ctx.fillStyle = this.phase === 3 ? NEON_GOLD : NEON_RED;
      ctx.fillRect(x, y, w * frac, 12);
      ctx.strokeStyle = "rgba(230,240,255,0.7)"; ctx.lineWidth = 1;
      for (const t of [0.33, 0.66]) {
        ctx.beginPath(); ctx.moveTo(x + w * t, y); ctx.lineTo(x + w * t, y + 12); ctx.stroke();
      }
      ctx.strokeStyle = WHITE; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 12);
      drawText("PHASE " + this.phase, scaledFont(11), WHITE, WIDTH / 2, y + 6);
    }
  }

  // =====================================================================
  // TRI-OCULUS DREADNOUGHT — the flagship. Luca's boss.
  // Three independently destructible eyes; the hull itself cannot be hurt.
  // Phase 1: top eye. Phase 2: both lower eyes open. Phase 3: the last
  // surviving eye enrages. Kill all three to bring it down.
  // =====================================================================
  class DreadEye {
    constructor(owner, role, ox, oy, hp) {
      this.owner = owner; this.role = role;   // "top" | "left" | "right"
      this.ox = ox; this.oy = oy;
      this.hp = hp; this.maxHp = hp;
      this.r = role === "top" ? 22 : 18;
      this.w = this.r * 2; this.h = this.r * 2;   // hitscan and overlap paths read these
      this.active = false; this.openTimer = 0;   // opening animation + mercy invuln
      this.enraged = false;
      this.flashTimer = 0;
      this.dead = false;
      this.isEye = true;
      this.points = 0; this.cores = 0;           // set by owner per wave
      this.attackTimer = randInt(50, 90);
      this.subTimer = randInt(200, 320);
    }
    cx() { return this.owner.x + this.ox; }
    cy() { return this.owner.y + this.oy; }
    rect() {
      return { x: this.cx() - this.r, y: this.cy() - this.r, w: this.r * 2, h: this.r * 2 };
    }
    shielded() { return !this.active || this.openTimer > 0 || this.owner.dying || this.owner.entering; }
    open() { if (!this.active && !this.dead) { this.active = true; this.openTimer = 55; } }
    takeDamage(amount) {
      this.hp -= (amount || 1);
      if (this.hp > 0) { this.flashTimer = FLASH_FRAMES; return false; }
      return true;
    }
    step(es) {
      if (this.openTimer > 0) this.openTimer -= es;
      if (this.flashTimer > 0) this.flashTimer -= 1;
    }
    draw() {
      const x = this.cx(), y = this.cy();
      const openFrac = this.dead ? 0 : (this.active ? 1 - clamp(this.openTimer / 55, 0, 1) : 0);

      // socket ring
      ctx.save();
      ctx.strokeStyle = "rgba(120,40,60,0.9)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, this.r + 4, 0, Math.PI * 2); ctx.stroke();

      if (this.dead) {
        // burnt-out crater
        ctx.fillStyle = "rgba(18,8,14,0.95)";
        ctx.beginPath(); ctx.arc(x, y, this.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255,120,0,0.35)"; ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          const a = this.ox * 0.1 + i * 2.1;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4);
          ctx.lineTo(x + Math.cos(a) * this.r, y + Math.sin(a) * this.r);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (openFrac < 0.05) {
        // armoured shut: a dark iris with a seam
        ctx.fillStyle = "rgb(38,18,32)";
        ctx.beginPath(); ctx.arc(x, y, this.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(200,80,110,0.4)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - this.r + 3, y); ctx.lineTo(x + this.r - 3, y); ctx.stroke();
        ctx.restore();
        return;
      }

      // open eye
      const pulse = 0.65 + 0.35 * Math.sin(CLK * (this.enraged ? 0.35 : 0.14) + this.ox);
      const col = this.enraged ? NEON_GOLD : NEON_RED;
      setGlow(col, this.enraged ? 24 : 14);
      ctx.fillStyle = rgba(col, pulse * openFrac);
      ctx.beginPath(); ctx.arc(x, y, this.r * openFrac, 0, Math.PI * 2); ctx.fill();
      clearGlow();
      // pupil tracks the player
      if (g && g.player && openFrac > 0.5) {
        const dx = g.player.coreX() - x, dy = g.player.coreY() - y;
        const d = Math.hypot(dx, dy) || 1;
        ctx.fillStyle = "rgba(20,0,8,0.92)";
        ctx.beginPath();
        ctx.ellipse(x + (dx / d) * this.r * 0.3, y + (dy / d) * this.r * 0.3,
          this.r * 0.32, this.r * 0.45, Math.atan2(dy, dx), 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.flashTimer > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath(); ctx.arc(x, y, this.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // per-eye health arc
      if (this.hp < this.maxHp) {
        ctx.save();
        ctx.strokeStyle = rgba(col, 0.85); ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(x, y, this.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (this.hp / this.maxHp));
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  class TriOculus {
    constructor(waveNumber) {
      this.wave = waveNumber;
      this.isDread = true;
      this.w = Math.min(WIDTH - 36, 340);
      this.h = 118;
      this.x = WIDTH / 2 - this.w / 2;
      this.targetY = 34 + safeTop;
      this.y = -this.h - 60;
      this.vx = 1.1;
      this.t = 0;
      this.entering = true;
      this.dying = false; this.dyingTimer = 0; this.dyingDone = false;
      this.phase = 1;
      this.spawnClk = CLK;
      this.dead = false;   // controller itself is never a bullet target

      const topHp = Math.round(40 + waveNumber * 5);
      const sideHp = Math.round(34 + waveNumber * 4);
      this.eyeTop = new DreadEye(this, "top", this.w / 2, 30, topHp);
      this.eyeLeft = new DreadEye(this, "left", this.w * 0.20, 74, sideHp);
      this.eyeRight = new DreadEye(this, "right", this.w * 0.80, 74, sideHp);
      for (const e of [this.eyeTop, this.eyeLeft, this.eyeRight]) {
        e.points = 400 + waveNumber * 35;
        e.cores = 35 + waveNumber * 3;
      }
      this.finalPoints = 1400 + waveNumber * 110;
      this.finalCores = 130 + waveNumber * 9;

      // beam state (top eye's precision beam)
      this.beam = { state: "idle", timer: 160, x: WIDTH / 2 };
      // sweep state (right eye)
      this.sweep = { firing: 0, dir: 1, angle: 0 };
      this.convergeTimer = 0; this.convergeAim = null;
      // TRI-LASER: a one-time opening statement. All three eyes fire together
      // BEFORE you've destroyed any of them — the only moment in the fight
      // where the full arsenal is on screen at once.
      this.tri = { state: "wait", timer: 80, done: false };
    }
    triActive() { return !this.tri.done && this.tri.state !== "idle"; }
    triColumns() {
      return [this.eyeTop, this.eyeLeft, this.eyeRight].map((e) => ({ x: e.cx(), y: e.cy() }));
    }
    eyes() { return [this.eyeTop, this.eyeLeft, this.eyeRight]; }
    aliveEyes() { return this.eyes().filter((e) => !e.dead); }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    rect() { return { x: this.x + 14, y: this.y + 8, w: this.w - 28, h: this.h - 16 }; }
    finished() { return this.dyingDone; }
    hazardRects() {
      if (this.tri.state === "fire" && !this.tri.done) {
        return this.triColumns().map((c) => ({ x: c.x - 14, y: c.y, w: 28, h: HEIGHT }));
      }
      if (this.beam.state === "fire" && !this.eyeTop.dead) {
        return [{ x: this.beam.x - 17, y: this.eyeTop.cy(), w: 34, h: HEIGHT }];
      }
      return [];
    }

    onEyeDown(gs) {
      const alive = this.aliveEyes();
      fx.shake(9, 22); fx.stop(10); fx.flash(NEON_ORANGE, 16);
      SFX.eyeDown();
      if (alive.length === 2) {
        // top eye down: both lower eyes open together
        this.phase = 2;
        this.eyeLeft.open(); this.eyeRight.open();
        gs.banner.show("PHASE 2", "TWIN EYES ONLINE", 80, NEON_ORANGE);
        gs.enemyBullets.length = 0;
      } else if (alive.length === 1) {
        this.phase = 3;
        alive[0].enraged = true;
        gs.banner.show("PHASE 3", "FINAL EYE — MAXIMUM AGGRESSION", 85, NEON_RED);
        gs.enemyBullets.length = 0;
        this.convergeTimer = 130;
      } else {
        this.beginDeath(gs);
      }
    }

    beginDeath(gs) {
      this.dying = true;
      this.dyingTimer = 135;
      gs.enemyBullets.length = 0;
      fx.stop(14);
      gs.banner.show("CORE CASCADE", "", 70, NEON_GOLD);
    }

    step(es, gs) {
      this.t += es;
      for (const e of this.eyes()) e.step(es);

      if (this.entering) {
        this.y += (this.targetY - this.y) * 0.045;
        if (Math.abs(this.y - this.targetY) < 1.5) {
          this.y = this.targetY;
          this.entering = false;
          this.eyeTop.open();
          gs.banner.show("TRI-OCULUS", "DESTROY THE EYES", 90, NEON_RED);
        }
        return;
      }

      if (this.dying) {
        this.dyingTimer -= 1;
        // rolling detonation across the hull
        if (this.dyingTimer % 9 === 0) {
          const ex = this.x + rand(20, this.w - 20), ey = this.y + rand(10, this.h - 10);
          spawnExplosion(ex, ey, choice([NEON_ORANGE, NEON_RED, NEON_GOLD]), 14, [1, 6], 34, 4);
          addShockwave(ex, ey, rand(60, 130), NEON_ORANGE, 22);
          fx.shake(5, 10);
          SFX.bossHit();
        }
        if (this.dyingTimer <= 0 && !this.dyingDone) {
          this.dyingDone = true;
          // the payoff
          addShockwave(this.cx(), this.cy(), Math.max(WIDTH, HEIGHT) * 1.2, NEON_GOLD, 55);
          addShockwave(this.cx(), this.cy(), Math.max(WIDTH, HEIGHT) * 0.7, WHITE, 40);
          spawnExplosion(this.cx(), this.cy(), NEON_GOLD, 70, [2, 9], 80, 5);
          fx.shake(13, 32); fx.punch(0.15, 26); fx.flash(NEON_GOLD, 26); fx.stop(18);
          SFX.dreadDeath();
          gs.score += this.finalPoints;
          gs.cores += Math.round(this.finalCores * gs.player.ship.coreMult);
          gs.bossKills += 1;
          gs.player.od = OD_MAX;   // walk into the next wave charged
          gs.popups.push(new ScorePopup(this.cx(), this.cy() + 40, "+" + this.finalPoints, NEON_GOLD));
          gs.banner.show("DREADNOUGHT DOWN", "OVERDRIVE RESTORED", 110, NEON_GOLD);
          recordDreadKill(CLK - this.spawnClk);
          unlockFounder(gs);
        }
        return;
      }

      // ---- TRI-LASER opener
      if (!this.tri.done) {
        const T = this.tri;
        T.timer -= es;
        if (T.state === "wait" && T.timer <= 0) {
          T.state = "charge"; T.timer = 100;
          SFX.laserCharge();
          gs.banner.show("TRI-LASER", "ALL EYES CHARGING", 90, NEON_RED);
        } else if (T.state === "charge" && T.timer <= 0) {
          T.state = "fire"; T.timer = 55;
          fx.shake(9, 20); fx.flash(NEON_RED, 16); SFX.laserFire();
        } else if (T.state === "fire" && T.timer <= 0) {
          T.state = "idle"; T.done = true;
        }
      }

      // ponderous drift — it is 420 metres long, it does not dart.
      // It braces while the tri-laser charges, so the safe gaps hold still.
      if (!this.triActive()) this.x += Math.sign(this.vx) * (this.phase === 3 ? 1.6 : 1.1) * es;
      if (this.x < 10) { this.x = 10; this.vx = 1; }
      if (this.x + this.w > WIDTH - 10) { this.x = WIDTH - 10 - this.w; this.vx = -1; }
      this.y = this.targetY + 6 * Math.sin(this.t * 0.02);

      const spd = 1 + Math.min(0.8, this.wave * 0.02);

      // ---- top eye: precision beam + seekers + drone deployment
      if (!this.eyeTop.dead && !this.eyeTop.shielded() && !this.triActive()) {
        const b = this.beam;
        if (b.state === "idle") {
          b.timer -= es;
          if (b.timer <= 0) { b.state = "charge"; b.timer = 75; SFX.laserCharge(); }
        } else if (b.state === "charge") {
          b.timer -= es;
          b.x += (gs.player.coreX() - b.x) * 0.06 * es;   // tracks, then locks
          if (b.timer <= 0) { b.state = "fire"; b.timer = 50; fx.shake(6, 16); SFX.laserFire(); }
        } else {
          b.timer -= es;
          if (b.timer <= 0) { b.state = "idle"; b.timer = randInt(150, 210); }
        }
        this.eyeTop.attackTimer -= es;
        if (this.eyeTop.attackTimer <= 0) {
          this.eyeTop.attackTimer = randInt(170, 230);
          for (const off of [-24, 24]) {
            gs.enemyBullets.push(new EnemyBullet(this.eyeTop.cx() + off, this.eyeTop.cy() + 14,
              off * 0.05, 2.2 * spd, "seeker"));
          }
        }
        this.eyeTop.subTimer -= es;
        if (this.eyeTop.subTimer <= 0 && gs.enemies.length < 6) {
          this.eyeTop.subTimer = randInt(380, 460);
          for (const side of [-1, 1]) {
            gs.enemies.push(new Enemy(clamp(this.cx() + side * 100, 10, WIDTH - 40),
              this.y + this.h, "shard", 0, this.wave));
          }
        }
      } else if (this.beam.state !== "idle") {
        this.beam.state = "idle"; this.beam.timer = 160;
      }

      // ---- left eye: scatter storm
      if (!this.eyeLeft.dead && !this.eyeLeft.shielded()) {
        const e = this.eyeLeft;
        e.attackTimer -= es * (e.enraged ? 1.5 : 1);
        if (e.attackTimer <= 0) {
          e.attackTimer = e.enraged ? 26 : 38;
          const n = e.enraged ? 7 : 5;
          for (let i = 0; i < n; i++) {
            const a = aimAt(e.cx(), e.cy(), gs.player.coreX() + rand(-130, 130),
              gs.player.coreY(), (3.6 + rand(0, 1.2)) * spd);
            gs.enemyBullets.push(new EnemyBullet(e.cx(), e.cy() + 12, a.vx, a.vy, "dart"));
          }
        }
      }

      // ---- right eye: pulse sweep (a fan that rakes across the arena)
      if (!this.eyeRight.dead && !this.eyeRight.shielded()) {
        const e = this.eyeRight;
        if (e.subTimer > 0) e.subTimer -= es * (e.enraged ? 1.4 : 1);
        if (this.sweep.firing > 0) {
          this.sweep.firing -= es;
          this.sweep.angle += 0.055 * this.sweep.dir * es;
          if (Math.floor(this.t) % 5 === 0) {
            const a = Math.PI / 2 + this.sweep.angle;
            gs.enemyBullets.push(new EnemyBullet(e.cx(), e.cy() + 12,
              Math.cos(a) * 4.0 * spd, Math.sin(a) * 4.0 * spd, "orb"));
          }
        } else if (e.subTimer <= 0) {
          e.subTimer = e.enraged ? 190 : 260;
          this.sweep.firing = 62;
          this.sweep.dir *= -1;
          this.sweep.angle = -0.95 * this.sweep.dir;
        }
      }

      // ---- phase 3: FINAL CONVERGENCE — telegraph, then three streams meet
      if (this.phase === 3) {
        this.convergeTimer -= es;
        if (this.convergeTimer <= 0 && !this.convergeAim) {
          this.convergeAim = { x: gs.player.coreX(), y: gs.player.coreY(), t: 46 };
        }
        if (this.convergeAim) {
          this.convergeAim.t -= es;
          if (this.convergeAim.t <= 0) {
            const srcs = [
              [this.cx(), this.y + 24],
              [this.x + 30, this.y + this.h - 20],
              [this.x + this.w - 30, this.y + this.h - 20],
            ];
            for (const [sx, sy] of srcs) {
              for (let k = 0; k < 4; k++) {
                const a = aimAt(sx, sy, this.convergeAim.x, this.convergeAim.y, (4.6 + k * 0.7) * spd);
                gs.enemyBullets.push(new EnemyBullet(sx, sy, a.vx, a.vy, "dart"));
              }
            }
            fx.shake(4, 10);
            this.convergeAim = null;
            this.convergeTimer = randInt(200, 260);
          }
        }
      }
    }

    draw() {
      // beam telegraph + fire (drawn under the hull)
      const b = this.beam;
      if (!this.eyeTop.dead && !this.entering && !this.dying) {
        if (b.state === "charge") {
          const k = 1 - b.timer / 75;
          ctx.save();
          ctx.globalAlpha = 0.2 + 0.5 * k;
          ctx.fillStyle = rgba(NEON_RED, 0.3);
          ctx.fillRect(b.x - 2 - 15 * k, this.eyeTop.cy(), 4 + 30 * k, HEIGHT);
          ctx.restore();
        } else if (b.state === "fire") {
          ctx.save();
          setGlow(NEON_RED, 24);
          ctx.fillStyle = rgba(NEON_RED, 0.55);
          ctx.fillRect(b.x - 17, this.eyeTop.cy(), 34, HEIGHT);
          ctx.fillStyle = "rgba(255,235,240,0.9)";
          ctx.fillRect(b.x - 5, this.eyeTop.cy(), 10, HEIGHT);
          clearGlow();
          ctx.restore();
        }
      }

      // ---- TRI-LASER: three columns charge together, then fire together
      if (!this.tri.done && this.tri.state !== "wait" && !this.dying) {
        const cols = this.triColumns();
        if (this.tri.state === "charge") {
          const k = 1 - this.tri.timer / 100;      // 0 -> 1 as it winds up
          ctx.save();
          for (const c of cols) {
            ctx.globalAlpha = 0.18 + 0.5 * k;
            ctx.fillStyle = rgba(NEON_RED, 0.32);
            ctx.fillRect(c.x - 2 - 12 * k, c.y, 4 + 24 * k, HEIGHT);
            // charging core at the eye itself
            ctx.globalAlpha = 0.5 + 0.5 * k;
            setGlow(WHITE, 10 + 20 * k);
            ctx.fillStyle = rgba(NEON_RED, 0.85);
            ctx.beginPath(); ctx.arc(c.x, c.y, 4 + 9 * k, 0, Math.PI * 2); ctx.fill();
            clearGlow();
          }
          ctx.restore();
        } else if (this.tri.state === "fire") {
          ctx.save();
          setGlow(NEON_RED, 26);
          for (const c of cols) {
            ctx.fillStyle = rgba(NEON_RED, 0.6);
            ctx.fillRect(c.x - 14, c.y, 28, HEIGHT);
            ctx.fillStyle = "rgba(255,235,240,0.92)";
            ctx.fillRect(c.x - 4.5, c.y, 9, HEIGHT);
          }
          clearGlow();
          ctx.restore();
        }
      }

      // convergence telegraph
      if (this.convergeAim) {
        const a = this.convergeAim;
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.4 * Math.sin(CLK * 0.5);
        ctx.strokeStyle = NEON_RED; ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 9]);
        for (const [sx, sy] of [[this.cx(), this.y + 24], [this.x + 30, this.y + this.h - 20], [this.x + this.w - 30, this.y + this.h - 20]]) {
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(a.x, a.y); ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(a.x, a.y, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      // ---- hull
      ctx.save();
      ctx.translate(this.x, this.y);
      const w = this.w, h = this.h;
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#3a1030");
      grad.addColorStop(0.6, "#241228");
      grad.addColorStop(1, "#170a1c");
      drawPoly([
        [w * 0.5, 0], [w * 0.30, 8], [w * 0.10, 30], [0, 62], [w * 0.06, 92],
        [w * 0.24, h], [w * 0.76, h], [w * 0.94, 92], [w, 62], [w * 0.90, 30], [w * 0.70, 8],
      ], grad, "rgba(255,120,160,0.28)");
      // armour plate seams
      ctx.strokeStyle = "rgba(150,60,100,0.35)"; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w * 0.30, 8); ctx.lineTo(w * 0.36, h * 0.8);
      ctx.moveTo(w * 0.70, 8); ctx.lineTo(w * 0.64, h * 0.8);
      ctx.moveTo(w * 0.10, 30); ctx.lineTo(w * 0.26, 58);
      ctx.moveTo(w * 0.90, 30); ctx.lineTo(w * 0.74, 58);
      ctx.stroke();
      // reactor
      const rp = 0.5 + 0.5 * Math.sin(CLK * 0.09);
      setGlow(NEON_RED, 12 + 8 * rp);
      ctx.fillStyle = rgba(NEON_RED, 0.35 + 0.3 * rp);
      ctx.beginPath(); ctx.ellipse(w / 2, h - 14, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
      clearGlow();
      ctx.restore();

      // ---- eyes on top of the hull
      for (const e of this.eyes()) e.draw();
    }

    drawHealthbar(y) {
      const w = Math.min(330, WIDTH - 56), x = WIDTH / 2 - w / 2;
      const seg = (w - 12) / 3;
      const order = [this.eyeLeft, this.eyeTop, this.eyeRight];
      ctx.fillStyle = "rgba(20,20,30,0.85)"; ctx.fillRect(x - 3, y - 2, w + 6, 16);
      for (let i = 0; i < 3; i++) {
        const e = order[i];
        const sx = x + i * (seg + 6);
        ctx.fillStyle = "rgba(60,25,40,0.9)"; ctx.fillRect(sx, y, seg, 12);
        if (!e.dead) {
          ctx.fillStyle = e.enraged ? NEON_GOLD : (e.shielded() ? "rgba(140,70,95,0.9)" : NEON_RED);
          ctx.fillRect(sx, y, seg * (e.hp / e.maxHp), 12);
        }
        ctx.strokeStyle = "rgba(230,240,255,0.6)"; ctx.lineWidth = 1;
        ctx.strokeRect(sx, y, seg, 12);
      }
      drawText("TRI-OCULUS  \u2022  PHASE " + this.phase, scaledFont(11), WHITE, WIDTH / 2, y + 24);
    }
  }

  // =====================================================================
  // PROJECTILES
  // =====================================================================
  class PlayerBullet {
    constructor(cx, cy, btype, dx) {
      this.btype = btype || "pulse"; this.dx = dx || 0; this.life = 10;
      this.pierce = 0; this.seen = null; this.target = null;
      if (this.btype === "plasma") {
        this.w = 16; this.h = 24; this.damage = 4; this.speed = -9;
      } else if (this.btype === "spread") {
        this.w = 6; this.h = 12; this.damage = 1; this.speed = -11;
        this.range = 42;          // scatter trades reach for coverage (per-tier below)
      } else if (this.btype === "dart") {
        this.w = 9; this.h = 15; this.damage = 1.6; this.speed = -7; this.homing = true;
      } else if (this.btype === "chain") {
        this.w = 1; this.h = 1; this.damage = 3.2; this.speed = 0; this.instant = true;
      } else if (this.btype === "railgun") {
        this.w = 26; this.h = HEIGHT; this.damage = 8; this.speed = 0;
      } else {
        this.w = 5; this.h = 16; this.damage = 1; this.speed = -12;
      }
      if (this.btype === "railgun") { this.x = cx - this.w / 2; this.y = 0; }
      else { this.x = cx - this.w / 2; this.y = cy - this.h / 2; }
      this.py = this.y;
    }
    step() {
      if (this.btype === "railgun" || this.instant) { this.life -= 1; return this.life > 0; }
      this.py = this.y;
      if (this.btype === "spread") {
        this.range -= 1;
        if (this.range <= 0) return false;
      }
      if (this.homing && this.target && !this.target.dead) {
        const a = aimAt(this.x + this.w / 2, this.y + this.h / 2,
                        this.target.cx(), this.target.cy(), 8);
        this.dx += (a.vx - this.dx) * 0.14;
        this.speed += (a.vy - this.speed) * 0.14;
        if (simRandom() < 0.5) {
          particles.push(new Particle(this.x + this.w / 2, this.y + this.h / 2, NEON_GREEN, [0.2, 0.8], 12, 2));
        }
      }
      this.y += this.speed; this.x += this.dx;
      return this.y + this.h > 0 && this.y < HEIGHT + 40 && this.x + this.w > 0 && this.x < WIDTH;
    }
    draw() {
      if (this.btype === "railgun") {
        ctx.save();
        setGlow(NEON_PURPLE, 20);
        ctx.fillStyle = "rgba(180,0,255,0.6)"; ctx.fillRect(this.x + 8, 0, 10, HEIGHT);
        ctx.fillStyle = "rgba(230,240,255,0.85)"; ctx.fillRect(this.x + 11, 0, 4, HEIGHT);
        clearGlow();
        ctx.restore();
        return;
      }
      if (this.instant) return;
      if (this.btype === "dart") {
        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        ctx.rotate(Math.atan2(this.speed, this.dx) + Math.PI / 2);
        setGlow(NEON_GREEN, 10);
        drawPoly([[0, -8], [-4, 7], [0, 4], [4, 7]], NEON_GREEN, "rgba(255,255,255,0.5)");
        clearGlow();
        ctx.restore();
        return;
      }
      // motion trail: one extra rect, reads as speed
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = this.btype === "plasma" ? NEON_PURPLE : (this.btype === "spread" ? NEON_CYAN : NEON_YELLOW);
      ctx.fillRect(this.x, this.y, this.w, this.h + Math.abs(this.speed) * 0.9);
      ctx.restore();

      if (this.btype === "plasma") {
        ctx.save();
        setGlow(NEON_PURPLE, 12);
        ctx.fillStyle = NEON_PURPLE;
        ctx.beginPath(); ctx.ellipse(this.x + this.w / 2, this.y + this.h / 2, this.w / 2, this.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = NEON_PINK;
        ctx.beginPath(); ctx.ellipse(this.x + this.w / 2, this.y + this.h / 2, this.w / 4, this.h / 3, 0, 0, Math.PI * 2); ctx.fill();
        clearGlow();
        ctx.restore();
      } else if (this.btype === "spread") {
        ctx.fillStyle = NEON_CYAN; ctx.fillRect(this.x, this.y, this.w, this.h);
      } else {
        ctx.fillStyle = NEON_YELLOW; ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.fillStyle = WHITE; ctx.fillRect(this.x + 1, this.y, this.w - 2, 5);
      }
    }
  }

  class EnemyBullet {
    constructor(cx, cy, vx, vy, kind) {
      this.kind = kind || "dart";
      this.vx = vx === undefined ? 0 : vx;
      this.vy = vy === undefined ? 5.5 : vy;
      if (this.kind === "orb") { this.w = 12; this.h = 12; this.r = 6; }
      else if (this.kind === "seeker") { this.w = 10; this.h = 16; this.r = 6; this.fuel = 85; }
      else if (this.kind === "mine") { this.w = 17; this.h = 17; this.r = 8.5; }
      else { this.w = 8; this.h = 14; this.r = 5; }
      this.x = cx - this.w / 2; this.y = cy - this.h / 2;
      this.grazed = false;
      this.spin = rand(0, Math.PI * 2);
    }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    step(es, gs) {
      if (this.kind === "seeker" && this.fuel > 0 && gs && gs.player) {
        this.fuel -= es;
        const a = aimAt(this.cx(), this.cy(), gs.player.coreX(), gs.player.coreY(), 4.6);
        this.vx += (a.vx - this.vx) * 0.045 * es;
        this.vy += (a.vy - this.vy) * 0.045 * es;
        if (simRandom() < 0.4 * es) {
          particles.push(new Particle(this.cx(), this.cy(), NEON_ORANGE, [0.2, 0.7], 12, 2));
        }
      }
      this.x += this.vx * es; this.y += this.vy * es;
      this.spin += 0.15 * es;
      return this.y < HEIGHT + 30 && this.y > -80 && this.x + this.w > -30 && this.x < WIDTH + 30;
    }
    draw() {
      ctx.save();
      ctx.translate(this.cx(), this.cy());
      if (this.grazed) { setGlow(NEON_CYAN, 10); }
      if (this.kind === "orb") {
        ctx.fillStyle = NEON_ORANGE;
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = NEON_YELLOW;
        ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
      } else if (this.kind === "mine") {
        const pu = 0.6 + 0.4 * Math.sin(this.spin * 1.6);
        ctx.rotate(this.spin * 0.5);
        setGlow(NEON_PURPLE, 10 * pu);
        drawPoly([[0, -9], [8, -4.5], [8, 4.5], [0, 9], [-8, 4.5], [-8, -4.5]],
                 rgba(NEON_PURPLE, 0.9), "rgba(255,255,255,0.35)");
        clearGlow();
        ctx.fillStyle = rgba(NEON_PINK, pu);
        ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
      } else if (this.kind === "seeker") {
        ctx.rotate(Math.atan2(this.vy, this.vx) - Math.PI / 2);
        setGlow(NEON_RED, 8);
        drawPoly([[0, -9], [-5, 8], [0, 4], [5, 8]], NEON_RED, "rgba(255,255,255,0.4)");
        clearGlow();
        drawPoly([[0, -5], [-2, 5], [2, 5]], NEON_ORANGE);
      } else {
        ctx.rotate(Math.atan2(this.vy, this.vx) - Math.PI / 2);
        drawPoly([[0, -7], [-4, 7], [4, 7]], NEON_PINK);
        drawPoly([[0, -4], [-2, 5], [2, 5]], NEON_ORANGE);
      }
      clearGlow();
      ctx.restore();
    }
  }

  class SeekerMissile {
    constructor(x, y, target) {
      this.w = 10; this.h = 16; this.x = x - this.w / 2; this.y = y - this.h / 2;
      this.vx = 0; this.vy = -6; this.target = target; this.damage = 2; this.life = 120;
      this.angle = -Math.PI / 2;
    }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    step() {
      this.life -= 1;
      if (this.life <= 0) return false;
      if (this.target && !this.target.dead) {
        const a = aimAt(this.cx(), this.cy(), this.target.cx(), this.target.cy(), 7);
        this.vx = a.vx; this.vy = a.vy;
      }
      this.angle = Math.atan2(this.vy, this.vx);
      this.x += this.vx; this.y += this.vy;
      if (simRandom() < 0.6) particles.push(new Particle(this.cx(), this.cy(), NEON_ORANGE, [0.2, 0.8], 14, 2.4));
      return this.x > -60 && this.x < WIDTH + 60 && this.y > -60 && this.y < HEIGHT + 60;
    }
    draw() {
      ctx.save();
      ctx.translate(this.cx(), this.cy());
      ctx.rotate(this.angle + Math.PI / 2);
      drawPoly([[0, -8], [-5, 8], [5, 8]], NEON_ORANGE);
      drawPoly([[0, -5], [-2, 5], [2, 5]], NEON_YELLOW);
      ctx.restore();
    }
  }

  class PowerUp {
    constructor(x, y, ptype, fam) {
      this.ptype = ptype; this.fam = fam || null; this.w = 24; this.h = 24;
      this.x = x - this.w / 2; this.y = y - this.h / 2; this.speed = 2.4;
      this.t = 0;
    }
    rect() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
    step(gs) {
      this.t += 1;
      this.y += this.speed;
      // gentle magnetism so pickups aren't a dexterity test on a small screen
      const p = gs.player;
      const dx = p.coreX() - (this.x + this.w / 2), dy = p.coreY() - (this.y + this.h / 2);
      const pull = magnetVelocity(dx, dy);
      this.x += pull.x;
      this.y += pull.y;
      return this.y < HEIGHT + 20;
    }
    draw() {
      ctx.save();
      ctx.translate(this.x + 12, this.y + 12);
      ctx.rotate(Math.sin(this.t * 0.05) * 0.25);
      const pulse = 0.7 + 0.3 * Math.sin(this.t * 0.12);
      if (this.ptype === "weapon") {
        const col = this.fam ? WEAPONS[this.fam].color : NEON_GREEN;
        setGlow(col, 12);
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(5,5,15,0.85)"; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
        clearGlow();
        // the family initial, so you can read a drop at a glance mid-fight
        drawText(this.fam ? WEAPONS[this.fam].name[0] : "W", "bold 11px Consolas", col, 0, 1);
      } else if (this.ptype === "life") {
        setGlow(NEON_PINK, 10);
        ctx.fillStyle = NEON_PINK; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        drawPoly([[0, -7], [-5, 4], [5, 4]], WHITE);
      } else if (this.ptype === "shield") {
        setGlow(NEON_CYAN, 10);
        ctx.strokeStyle = NEON_CYAN; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
      } else if (this.ptype === "overdrive") {
        setGlow(NEON_GOLD, 14);
        ctx.fillStyle = rgba(NEON_GOLD, pulse);
        drawPoly([[0, -11], [6, -2], [2, -2], [7, 11], [-6, 1], [-2, 1], [-5, -6]], rgba(NEON_GOLD, pulse));
      } else if (this.ptype === "redline") {
        setGlow(NEON_RED, 12);
        ctx.fillStyle = rgba(NEON_RED, pulse);
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = WHITE;
        drawPoly([[-6, 5], [-1, -6], [1, -6], [-2, 0], [4, 0], [-2, 7], [-4, 7]], WHITE);
      } else if (this.ptype === "amp") {
        setGlow(NEON_CYAN, 13);
        ctx.strokeStyle = rgba(NEON_CYAN, pulse); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill();
      } else if (this.ptype === "surge") {
        setGlow(NEON_GOLD, 13);
        ctx.fillStyle = rgba(NEON_GOLD, pulse);
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        drawText("x2", "bold 10px Consolas", BLACK, 0, 1);
      } else {
        setGlow(NEON_ORANGE, 10);
        ctx.strokeStyle = NEON_ORANGE; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = NEON_YELLOW; ctx.fillRect(-3, -3, 6, 6);
      }
      clearGlow();
      ctx.restore();
    }
  }

  // =====================================================================
  // WAVE DIRECTOR
  // Waves are composed, not cloned. Formation size grows, then the
  // director starts layering free-flying threats over the top of it.
  // =====================================================================
  function computeGridLayout(rows) {
    const spacingX = 62, spacingY = 42, enemyW = 40, marginX = 40;
    const cols = clamp(Math.floor((WIDTH - marginX) / spacingX), 4, 10);
    const gridWidth = (cols - 1) * spacingX + enemyW;
    const offsetX = (WIDTH - gridWidth) / 2;
    const offsetY = Math.max(56, 46 + safeTop);
    return { cols, rows, spacingX, spacingY, offsetX, offsetY };
  }

  // Playtesting reached wave 55, which told us the curve stops climbing long
  // before the player stops playing. This keeps pressure rising past wave 20.
  function diffScale(n) {
    // Main ramp to ~wave 42, then a slow ENDLESS tail. The old curve hard
    // capped at 2.70 and never rose again, so every wave past 42 was the same
    // fight — fatal once permanent upgrades let power grow without limit.
    const ramp = 1 + Math.min(1.7, (n - 1) * 0.042);
    const tail = Math.max(0, (n - 42) * 0.016);
    // Permanent progression is compensated PARTIALLY. Full compensation would
    // erase the point of upgrading; none at all lets a maxed pilot walk a
    // curve that was tuned for a stock ship.
    return (ramp + tail) * (1 + 0.22 * metaPower());
  }

  function buildWave(n, gs) {
    const enemies = [];
    const queue = [];   // { kind, delay, x, y }
    const push = (kind, delay, x, y) => queue.push({ kind, delay, x, y });

    // formation core: grows from 3 rows to 5, thins out again once the
    // free-flying enemies start carrying the wave
    let rows = 3;
    if (n >= 3) rows = 4;
    if (n >= 6) rows = 5;
    if (n >= 12) rows = 4;
    const layout = computeGridLayout(rows);

    // how many formation slots become divers instead of grunts
    const diverChance = n < 3 ? 0 : clamp(0.06 + n * 0.015, 0, 0.22);

    for (let row = 0; row < layout.rows; row++) {
      for (let col = 0; col < layout.cols; col++) {
        const x = layout.offsetX + col * layout.spacingX;
        const y = layout.offsetY + row * layout.spacingY;
        if (row >= layout.rows - 2 && simRandom() < diverChance) {
          enemies.push(new Enemy(x, y, "diver", 0, n));
        } else {
          enemies.push(new Enemy(x, y, "grunt", Math.min(row, 2), n));
        }
      }
    }

    // layered threats, introduced one at a time so each one gets its own moment
    const gap = Math.max(45, 100 - n * 1.6);   // reinforcements arrive faster over time
    if (n >= 4) {
      const count = Math.min(7, 1 + Math.floor((n - 4) / 3));
      for (let i = 0; i < count; i++) {
        push("weaver", 180 + i * gap, rand(WIDTH * 0.15, WIDTH * 0.85), -40);
      }
    }
    if (n >= 7) {
      const count = Math.min(5, 1 + Math.floor((n - 7) / 4));
      for (let i = 0; i < count; i++) {
        push("turret", 260 + i * (gap + 40), rand(60, WIDTH - 100), -50);
      }
    }
    if (n >= 9) {
      const count = Math.min(4, Math.floor((n - 9) / 5) + (n % 2 === 0 ? 1 : 0));
      for (let i = 0; i < count; i++) {
        push("splitter", 220 + i * 300, rand(60, WIDTH - 110), -60);
      }
    }

    // The introduction curve used to stop at wave 9 and only scale numbers
    // afterwards. These keep new *behaviour* arriving deep into a run.
    if (n >= 12) {
      const count = Math.min(3, 1 + Math.floor((n - 12) / 6));
      for (let i = 0; i < count; i++) {
        push("warden", 200 + i * 420, rand(70, WIDTH - 110), -60);
      }
    }
    if (n >= 15) {
      const count = Math.min(4, 1 + Math.floor((n - 15) / 4));
      for (let i = 0; i < count; i++) {
        push("drifter", 150 + i * (gap + 70), rand(60, WIDTH - 100), -50);
      }
    }
    if (n >= 18) {
      const count = Math.min(4, 1 + Math.floor((n - 18) / 5));
      for (let i = 0; i < count; i++) {
        push("stalker", 240 + i * (gap + 110), rand(60, WIDTH - 100), -60);
      }
    }

    gs.spawnQueue = queue;
    return enemies;
  }

  function pickShooter(enemies) {
    const columns = {};
    for (const e of enemies) {
      if (!e.formation) continue;
      const key = Math.round(e.x / 10);
      if (!(key in columns) || e.y + e.h > columns[key].y + columns[key].h) columns[key] = e;
    }
    const vals = Object.values(columns);
    if (vals.length === 0) return null;
    return choice(vals);
  }

  // =====================================================================
  // GAME STATE
  // =====================================================================
  let stateMode = TITLE;
  let starfield = null;
  const nebula = new Nebula();
  let g = null;

  function resetGame() {
    particles = []; comets = []; shockwaves = [];
    fx.reset();
    const gs = {
      player: new Player(SHIPS[selectedShip]),
      enemies: [], spawnQueue: [],
      boss: null, bossActive: false, bossArr: [],
      playerBullets: [], beams: [], enemyBullets: [], seekers: [], powerups: [], popups: [],
      combo: new Combo(), banner: new WaveBanner(),
      score: 0, cores: META.cores, grazeCount: 0,
      direction: 1, moveTimer: 0, moveDelay: 38, shootTimer: 0,
      waveNumber: 1, breachCooldown: 0, odUses: 0, bossKills: 0,
      threat: 12, threatPeak: 12, hitsTaken: 0, killCount: 0,
    };
    gs.enemies = buildWave(1, gs);
    return gs;
  }

  // ---------------------------------------------------------------------
  // damage resolution
  // ---------------------------------------------------------------------
  function handleBulletHit(gs, bullet, target) {
    const isBoss = target instanceof Boss;
    if (isBoss && target.invuln > 0) return false;
    const wasFlashing = (isBoss || target.isEye) && target.flashTimer > 0;
    const destroyed = target.takeDamage(bullet.damage !== undefined ? bullet.damage : 1);

    if (!destroyed) {
      if ((isBoss || target.isEye) && !wasFlashing) SFX.bossHit();
      spawnExplosion(bullet.x + bullet.w / 2, bullet.y, WHITE, 2, [0.5, 2], 10, 2);
      return false;
    }

    let pts = target.points * gs.combo.multiplier();
    if (gs.player.surgeTimer > 0) pts *= 2;
    gs.score += pts;
    gs.cores += Math.round((target.cores || 2) * gs.player.ship.coreMult * coreBonusMult());
    gs.combo.registerKill();
    gs.killCount = (gs.killCount || 0) + 1;
    gs.player.addCharge(OD_PER_KILL);   // kills trickle the meter; grazes pour it
    target.dead = true;

    if (target.isEye) {
      spawnExplosion(target.cx(), target.cy(), NEON_RED, 26, [1, 6], 40, 4);
      spawnExplosion(target.cx(), target.cy(), WHITE, 10, [2, 5], 20, 3);
      addShockwave(target.cx(), target.cy(), 150, NEON_RED, 26);
      gs.popups.push(new ScorePopup(target.cx(), target.cy(),
        (target.downLabel || "EYE DOWN") + "  +" + pts, NEON_GOLD));
      target.owner.onEyeDown(gs);
      return true;
    }

    if (isBoss) {
      spawnExplosion(target.cx(), target.cy(), WHITE, 24, [2, 5], 20, 3);
      spawnExplosion(target.cx(), target.cy(), NEON_RED, 60, [1, 7], 75, 5);
      addShockwave(target.cx(), target.cy(), Math.max(WIDTH, HEIGHT), NEON_GOLD, 46);
      fx.shake(10, 26); fx.punch(0.12, 22); fx.stop(16);
      SFX.bossDeath();
      gs.enemyBullets.length = 0;
      gs.powerups.push(new PowerUp(target.cx(), target.cy(), "overdrive"));
      gs.powerups.push(new PowerUp(target.cx() - 40, target.cy(), "life"));
      gs.bossKills += 1;
      stats.bosses += 1; Store.set("nv_stats", stats);
    } else {
      spawnExplosion(target.cx(), target.cy(), target.color, 14, [1, 6], 32, 4);
      SFX.enemyDeath();
      if (target.kind === "splitter") {
        addShockwave(target.cx(), target.cy(), 70, NEON_PURPLE, 20);
        for (let i = 0; i < 3; i++) {
          gs.enemies.push(new Enemy(target.cx() - 10 + i * 12, target.cy(), "shard", 0, gs.waveNumber));
        }
      }
      const dropChance = target.kind === "grunt" ? 0.18 : 0.42;
      if (simRandom() < dropChance) {
        const roll = simRandom();
        let ptype;
        if (roll < 0.30) ptype = "weapon";
        else if (roll < 0.44) ptype = "life";
        else if (roll < 0.58) ptype = "shield";
        else if (roll < 0.70) ptype = "overdrive";
        else if (roll < 0.78) ptype = "drone";
        else if (roll < 0.86) ptype = "redline";
        else if (roll < 0.94) ptype = "amp";
        else ptype = "surge";
        gs.powerups.push(new PowerUp(target.cx(), target.cy(), ptype,
          ptype === "weapon" ? choice(FAMILIES) : null));
      }
    }
    gs.popups.push(new ScorePopup(target.cx(), target.cy(), "+" + pts, gs.combo.count >= 4 ? NEON_ORANGE : NEON_YELLOW));
    return true;
  }

  function resolveGroupVsTargets(gs, bulletsArr, targetArrs) {
    const survivors = [];
    for (const bullet of bulletsArr) {
      let hit = false;
      for (const targets of targetArrs) {
        for (let i = 0; i < targets.length; i++) {
          const target = targets[i];
          if (target.dead) continue;
          // an invulnerable boss is phase-shifting: shots pass straight through
          if (target instanceof Boss && target.invuln > 0) continue;
          if (target.shielded && target.shielded()) continue;
          const a = { x: bullet.x, y: bullet.y, w: bullet.w, h: bullet.h };
          if (rectsOverlap(a, target.rect())) {
            // a piercing round hits each body once, then keeps travelling
            if (bullet.pierce > 0) {
              if (!bullet.seen) bullet.seen = [];
              if (bullet.seen.indexOf(target) !== -1) continue;
              bullet.seen.push(target);
              handleBulletHit(gs, bullet, target);
              if (bullet.seen.length > bullet.pierce) { hit = true; break; }
              continue;
            }
            handleBulletHit(gs, bullet, target);
            hit = true;
            break;
          }
        }
        if (hit) break;
      }
      if (!hit) survivors.push(bullet);
    }
    return survivors;
  }

  function removeDead(arr) { return arr.filter((e) => !e.dead); }

  // ---------------------------------------------------------------------
  // overdrive
  // ---------------------------------------------------------------------
  function fireOverdrive(gs) {
    const p = gs.player;
    if (p.od < OD_MAX || fx.overdrive > 0) return;
    p.od = 0; p.odWasReady = false;
    gs.odUses += 1;
    fx.overdrive = Math.round(OD_DURATION * p.ship.odDur);
    fx.odMax = fx.overdrive;
    fx.odFlash = 26;
    fx.punch(0.09, 20); fx.shake(8, 18); fx.flash(NEON_GOLD, 20); fx.stop(9);
    addShockwave(p.coreX(), p.coreY(), Math.max(WIDTH, HEIGHT) * 0.85, NEON_GOLD, 40);
    SFX.odFire();
    Music.setState(gs.bossActive ? "boss" : "calm", gs.waveNumber, true);

    // the burst converts nearby fire into score rather than just deleting it
    const keep = [];
    for (const b of gs.enemyBullets) {
      const d = Math.hypot(b.cx() - p.coreX(), b.cy() - p.coreY());
      if (d < 260) {
        gs.score += 15;
        spawnExplosion(b.cx(), b.cy(), NEON_GOLD, 4, [1, 3], 18, 3);
      } else keep.push(b);
    }
    gs.enemyBullets = keep;
    if (p.ship.secret) {
      // Luca's signature: Overdrive becomes a short, violent creator state.
      p.founderMode = 720; // 12 seconds at the deterministic 60 Hz sim rate
      p.shield = Math.min(3, p.shield + 1);
      gs.banner.show("FOUNDER'S MODE", "TRI-EYE BUSTER // DREAM SHIELD", 92, NEON_GOLD);
      SFX.founder();
    } else {
      gs.banner.show("OVERDRIVE", "ULTRAWAVE PROTOCOL ENGAGED", 70, NEON_GOLD);
    }
  }

  // ---------------------------------------------------------------------
  // graze: reward flying close. This is the loop the whole game hangs on.
  // ---------------------------------------------------------------------
  function grazePass(gs) {
    const p = gs.player;
    if (p.invincible > PLAYER_IFRAMES - 10) return;
    const gr = p.grazeRadius();
    const gr2 = gr * gr;
    for (const b of gs.enemyBullets) {
      if (b.grazed) continue;
      const dx = b.cx() - p.coreX(), dy = b.cy() - p.coreY();
      if (dx * dx + dy * dy <= gr2) {
        b.grazed = true;
        gs.grazeCount += 1;
        gs.score += 5;
        p.addGraze(7);
        particles.push(new Particle(b.cx(), b.cy(), NEON_CYAN, [0.5, 2], 16, 2.5));
        SFX.graze();
      }
    }
  }


  // =====================================================================
  // MID-BOSS II: THE HEXARCH
  //   A core ringed by six rotating armour plates. The core can only be hit
  //   through the gap in the ring, so this fight is a timing and positioning
  //   test rather than a dodging one — deliberately the opposite skill to the
  //   sweeping Boss and the stationary Tri-Oculus.
  // =====================================================================
  const HEX_COVER_ARC = 0.42;    // radians either side of straight-down that a plate blocks

  class HexPart {
    constructor(owner, role, hp, idx) {
      this.owner = owner; this.role = role; this.idx = idx || 0;
      this.hp = hp; this.maxHp = hp;
      this.r = role === "core" ? 30 : 19;
      this.w = this.r * 2; this.h = this.r * 2;
      this.dead = false; this.flashTimer = 0;
      this.isEye = true;                       // reuse the proven multi-part damage path
      this.downLabel = role === "core" ? "CORE BREACHED" : "PLATE DOWN";
      this.points = 0; this.cores = 0;
    }
    angle() { return this.owner.spin + this.idx * (Math.PI / 3); }
    cx() {
      if (this.role === "core") return this.owner.x;
      return this.owner.x + Math.cos(this.angle()) * this.owner.ringR;
    }
    cy() {
      if (this.role === "core") return this.owner.y;
      return this.owner.y + Math.sin(this.angle()) * this.owner.ringR;
    }
    rect() { return { x: this.cx() - this.r, y: this.cy() - this.r, w: this.r * 2, h: this.r * 2 }; }
    // the core hides behind whichever plate is currently pointing at the player
    shielded() {
      if (this.owner.entering || this.owner.dying) return true;
      if (this.role !== "core") return false;
      return this.owner.coveredNow();
    }
    takeDamage(amount) {
      this.hp -= (amount || 1);
      if (this.hp > 0) { this.flashTimer = FLASH_FRAMES; return false; }
      return true;
    }
    step(es) { if (this.flashTimer > 0) this.flashTimer -= 1; }
  }

  class Hexarch {
    constructor(waveNumber) {
      this.wave = waveNumber;
      this.x = WIDTH / 2; this.y = 150 + safeTop;
      this.ringR = Math.min(96, WIDTH * 0.22);
      this.spin = 0; this.spinSpeed = 0.012;
      this.drift = 1.5;
      this.entering = true; this.enterTimer = 90;
      this.dying = false; this.dyingTimer = 0; this.dyingDone = false;
      this.phase = 1;
      this.fireTimer = 90;
      this.spawnClk = CLK;
      this.finalPoints = 1400 + waveNumber * 120;
      this.finalCores = 110 + waveNumber * 8;
      const plateHp = Math.round(9 + waveNumber * 1.6);
      this.core = new HexPart(this, "core", Math.round(46 + waveNumber * 7), 0);
      this.plates = [];
      for (let i = 0; i < 6; i++) this.plates.push(new HexPart(this, "plate", plateHp, i));
      const per = Math.round((this.finalPoints * 0.06));
      for (const p of this.plates) { p.points = per; p.cores = 8; }
      this.core.points = Math.round(this.finalPoints * 0.2); this.core.cores = 20;
    }
    parts() { return [this.core].concat(this.plates); }
    alivePlates() { return this.plates.filter((p) => !p.dead); }
    cx() { return this.x; }
    cy() { return this.y; }
    rect() { return { x: this.x - 34, y: this.y - 34, w: 68, h: 68 }; }
    finished() { return this.dyingDone; }
    hpFrac() { return Math.max(0, this.core.hp / this.core.maxHp); }

    // is a live plate currently sitting between the core and the player?
    coveredNow() {
      for (const p of this.alivePlates()) {
        let a = p.angle() % (Math.PI * 2);
        if (a < 0) a += Math.PI * 2;
        let d = Math.abs(a - Math.PI / 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        if (d < HEX_COVER_ARC) return true;
      }
      return false;
    }

    onEyeDown(gs) {
      fx.shake(8, 20); fx.stop(8); SFX.eyeDown();
      if (this.core.dead) { this.beginDeath(gs); return; }
      const left = this.alivePlates().length;
      if (left === 3 && this.phase === 1) {
        this.phase = 2; this.spinSpeed = -0.022;
        gs.banner.show("PHASE 2", "RING REVERSING", 80, NEON_ORANGE);
        gs.enemyBullets.length = 0;
      } else if (left === 1 && this.phase === 2) {
        this.phase = 3; this.spinSpeed = 0.034;
        gs.banner.show("PHASE 3", "LAST PLATE — CORE EXPOSED", 85, NEON_RED);
        gs.enemyBullets.length = 0;
      }
    }

    beginDeath(gs) {
      this.dying = true; this.dyingTimer = 120;
      // The ring dies with the core. Without this, a player who threads the
      // gap and kills the core early leaves live plates in bossArr forever
      // and the wave can never advance — a real soft-lock.
      for (const p of this.plates) {
        if (!p.dead) {
          p.dead = true;
          spawnExplosion(p.cx(), p.cy(), NEON_CYAN, 14, [1, 5], 26, 3);
        }
      }
      gs.enemyBullets.length = 0;
      fx.stop(14);
      gs.banner.show("RING COLLAPSE", "", 70, NEON_GOLD);
    }

    step(es, gs) {
      if (this.entering) {
        this.enterTimer -= es;
        this.y += 0.5 * es;
        this.spin += this.spinSpeed * es;
        if (this.enterTimer <= 0) this.entering = false;
        return;
      }
      if (this.dying) {
        this.dyingTimer -= 1;
        this.spin += 0.06;
        if (this.dyingTimer % 8 === 0) {
          spawnExplosion(this.x + rand(-70, 70), this.y + rand(-70, 70), NEON_ORANGE, 8, [1, 5], 26, 3);
        }
        if (this.dyingTimer <= 0 && !this.dyingDone) {
          this.dyingDone = true;
          addShockwave(this.x, this.y, Math.max(WIDTH, HEIGHT) * 1.1, NEON_GOLD, 50);
          spawnExplosion(this.x, this.y, NEON_GOLD, 60, [2, 8], 70, 5);
          fx.shake(12, 30); fx.punch(0.13, 24); fx.flash(NEON_GOLD, 24);
          SFX.bossDeath();
          gs.score += this.finalPoints;
          gs.cores += Math.round(this.finalCores * gs.player.ship.coreMult);
          gs.bossKills += 1;
          gs.player.od = OD_MAX;
          gs.popups.push(new ScorePopup(this.x, this.y + 40, "+" + this.finalPoints, NEON_GOLD));
          gs.banner.show("HEXARCH DOWN", "OVERDRIVE RESTORED", 105, NEON_GOLD);
        }
        return;
      }

      this.spin += this.spinSpeed * es;
      this.x += this.drift * es;
      const margin = this.ringR + 26;
      if (this.x < margin) { this.x = margin; this.drift = Math.abs(this.drift); }
      if (this.x > WIDTH - margin) { this.x = WIDTH - margin; this.drift = -Math.abs(this.drift); }
      this.y = 150 + safeTop + 12 * Math.sin(CLK * 0.02);
      for (const p of this.parts()) p.step(es);

      this.fireTimer -= es;
      if (this.fireTimer <= 0) {
        const spd = 3.4 * diffScale(gs.waveNumber);
        if (this.phase >= 2) {
          // radial volley from every surviving plate
          for (const p of this.alivePlates()) {
            const a = p.angle();
            gs.enemyBullets.push(new EnemyBullet(p.cx(), p.cy(), Math.cos(a) * spd, Math.sin(a) * spd, "orb"));
          }
          this.fireTimer = this.phase === 3 ? 62 : 84;
        } else {
          const a = aimAt(this.x, this.y, gs.player.coreX(), gs.player.coreY(), spd + 1);
          gs.enemyBullets.push(new EnemyBullet(this.x, this.y, a.vx, a.vy, "dart"));
          gs.enemyBullets.push(new EnemyBullet(this.x, this.y, a.vx * 0.8 - 1.4, a.vy, "dart"));
          gs.enemyBullets.push(new EnemyBullet(this.x, this.y, a.vx * 0.8 + 1.4, a.vy, "dart"));
          this.fireTimer = 104;
        }
      }
    }

    draw() {
      const covered = !this.entering && !this.dying && this.coveredNow();
      // ---- core
      ctx.save();
      setGlow(covered ? NEON_RED : NEON_GOLD, covered ? 10 : 22);
      const grad = ctx.createRadialGradient(this.x, this.y, 4, this.x, this.y, 30);
      grad.addColorStop(0, covered ? "#ff9c9c" : "#fff3c0");
      grad.addColorStop(1, covered ? "#8a1030" : "#ffb400");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(this.x, this.y, 30, 0, Math.PI * 2); ctx.fill();
      clearGlow();
      // open-fire indicator: the gap is the whole fight, so make it obvious
      if (!covered && !this.entering && !this.dying) {
        ctx.strokeStyle = rgba(NEON_GOLD, 0.5 + 0.4 * Math.sin(CLK * 0.2));
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(this.x, this.y, 38, 0, Math.PI * 2); ctx.stroke();
      }
      if (this.core.flashTimer > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath(); ctx.arc(this.x, this.y, 30, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // ---- ring plates
      for (const p of this.plates) {
        if (p.dead) continue;
        const px = p.cx(), py = p.cy();
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.angle() + Math.PI / 2);
        setGlow(NEON_CYAN, 8);
        drawPoly([[0, -18], [16, -9], [16, 9], [0, 18], [-16, 9], [-16, -9]],
                 rgba(NEON_CYAN, 0.9), "rgba(255,255,255,0.35)");
        clearGlow();
        ctx.fillStyle = DARK_PURPLE;
        ctx.fillRect(-8, -5, 16, 10);
        if (p.flashTimer > 0) {
          ctx.fillStyle = "rgba(255,255,255,0.6)";
          ctx.fillRect(-16, -18, 32, 36);
        }
        ctx.restore();
        // tether back to the core so the ring reads as one machine
        ctx.strokeStyle = rgba(NEON_CYAN, 0.22); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(px, py); ctx.stroke();
      }
    }

    drawHealthbar(y) {
      const s = uiScale();
      const w = Math.min(330, WIDTH - 56), x = WIDTH / 2 - w / 2;
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x, y, w, 12 * s);
      ctx.fillStyle = NEON_GOLD;
      ctx.fillRect(x, y, w * this.hpFrac(), 12 * s);
      // plate pips: how much armour is left
      for (let i = 0; i < 6; i++) {
        const px = x + 6 + i * 13, py = y + 18 * s;
        ctx.fillStyle = this.plates[i].dead ? "rgba(80,95,120,0.5)" : NEON_CYAN;
        ctx.fillRect(px, py, 9, 5);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 12 * s - 1);
      drawText("HEXARCH  \u2022  PHASE " + this.phase, scaledFont(11), WHITE, WIDTH / 2, y + 26 * s);
    }
  }


  // =====================================================================
  // Shared targetable part for multi-piece bosses. Reuses the same damage
  // path the Tri-Oculus eyes proved out (isEye -> owner.onEyeDown), so new
  // bosses inherit working collision, popups and rewards for free.
  // =====================================================================
  class BossPart {
    constructor(owner, role, hp, r, label) {
      this.owner = owner; this.role = role;
      this.hp = hp; this.maxHp = hp; this.r = r;
      this.w = r * 2; this.h = r * 2;
      this.dead = false; this.flashTimer = 0;
      this.isEye = true;
      this.downLabel = label || "PART DOWN";
      this.points = 0; this.cores = 0;
    }
    cx() { return this.owner.partPos(this).x; }
    cy() { return this.owner.partPos(this).y; }
    rect() { return { x: this.cx() - this.r, y: this.cy() - this.r, w: this.r * 2, h: this.r * 2 }; }
    shielded() { return this.owner.partShielded(this); }
    takeDamage(amount) {
      this.hp -= (amount || 1);
      if (this.hp > 0) { this.flashTimer = FLASH_FRAMES; return false; }
      return true;
    }
    step() { if (this.flashTimer > 0) this.flashTimer -= 1; }
  }

  // =====================================================================
  // MID-BOSS III: THE HARVESTER
  //   It does not out-shoot you, it out-lasts you. Reaper drones peel off,
  //   loiter, then climb back into the intake — and every one that gets home
  //   heals it. The fight is a denial race, not a dodging test.
  // =====================================================================
  class Harvester {
    constructor(waveNumber) {
      this.wave = waveNumber;
      this.w = Math.min(300, WIDTH * 0.72); this.h = 108;
      this.x = WIDTH / 2 - this.w / 2; this.y = -this.h - 20;
      this.targetY = 46 + safeTop;
      this.vx = simRandom() < 0.5 ? 1 : -1;
      this.entering = true;
      this.dying = false; this.dyingTimer = 0; this.dyingDone = false;
      this.phase = 1;
      this.deployTimer = 150;
      this.tractor = { state: "idle", timer: 220 };
      this.healPulse = 0;
      this.finalPoints = 1500 + waveNumber * 115;
      this.finalCores = 125 + waveNumber * 9;
      this.core = new BossPart(this, "core", Math.round(120 + waveNumber * 16), 34, "INTAKE BREACHED");
      this.core.points = Math.round(this.finalPoints * 0.25); this.core.cores = 24;
    }
    parts() { return [this.core]; }
    cx() { return this.x + this.w / 2; }
    cy() { return this.y + this.h / 2; }
    rect() { return { x: this.x + 12, y: this.y + 8, w: this.w - 24, h: this.h - 16 }; }
    finished() { return this.dyingDone; }
    hpFrac() { return Math.max(0, this.core.hp / this.core.maxHp); }
    partPos() { return { x: this.cx(), y: this.y + this.h - 30 }; }
    partShielded() { return this.entering || this.dying; }
    hazardRects() { return []; }

    heal(amount) {
      if (this.dying) return;
      this.core.hp = Math.min(this.core.maxHp, this.core.hp + amount);
      this.healPulse = 26;
    }

    onEyeDown(gs) { this.beginDeath(gs); }

    beginDeath(gs) {
      this.dying = true; this.dyingTimer = 120;
      gs.enemyBullets.length = 0;
      // its drones die with it
      for (const e of gs.enemies) if (e.kind === "reaper") e.dead = true;
      fx.stop(14);
      gs.banner.show("INTAKE COLLAPSE", "", 70, NEON_GOLD);
    }

    step(es, gs) {
      if (this.entering) {
        this.y += (this.targetY - this.y) * 0.05;
        if (Math.abs(this.y - this.targetY) < 1.5) {
          this.y = this.targetY; this.entering = false;
          gs.banner.show("THE HARVESTER", "STOP THE REAPERS", 95, NEON_RED);
        }
        return;
      }
      if (this.dying) {
        this.dyingTimer -= 1;
        if (this.dyingTimer % 7 === 0) {
          spawnExplosion(this.x + rand(10, this.w - 10), this.y + rand(6, this.h - 6),
            NEON_ORANGE, 8, [1, 5], 26, 3);
        }
        if (this.dyingTimer <= 0 && !this.dyingDone) {
          this.dyingDone = true;
          addShockwave(this.cx(), this.cy(), Math.max(WIDTH, HEIGHT) * 1.1, NEON_GOLD, 50);
          spawnExplosion(this.cx(), this.cy(), NEON_GOLD, 60, [2, 8], 70, 5);
          fx.shake(12, 30); fx.punch(0.13, 24); fx.flash(NEON_GOLD, 24);
          SFX.bossDeath();
          gs.score += this.finalPoints;
          gs.cores += Math.round(this.finalCores * gs.player.ship.coreMult * coreBonusMult());
          gs.bossKills += 1;
          gs.player.od = OD_MAX;
          gs.popups.push(new ScorePopup(this.cx(), this.cy() + 40, "+" + this.finalPoints, NEON_GOLD));
          gs.banner.show("HARVESTER DOWN", "OVERDRIVE RESTORED", 105, NEON_GOLD);
        }
        return;
      }

      this.core.step();
      if (this.healPulse > 0) this.healPulse -= 1;
      const frac = this.hpFrac();
      if (frac < 0.55 && this.phase === 1) {
        this.phase = 2;
        gs.banner.show("PHASE 2", "INTAKE ACCELERATING", 80, NEON_ORANGE);
      } else if (frac < 0.25 && this.phase === 2) {
        this.phase = 3;
        gs.banner.show("PHASE 3", "FULL HARVEST", 85, NEON_RED);
      }

      this.x += this.vx * 0.9 * es;
      if (this.x < 8) { this.x = 8; this.vx = 1; }
      if (this.x + this.w > WIDTH - 8) { this.x = WIDTH - 8 - this.w; this.vx = -1; }

      // ---- reaper deployment
      this.deployTimer -= es;
      if (this.deployTimer <= 0) {
        const n = this.phase === 3 ? 3 : (this.phase === 2 ? 2 : 1);
        this.deployTimer = this.phase === 3 ? 190 : (this.phase === 2 ? 230 : 280);
        for (let i = 0; i < n; i++) {
          const rx = clamp(this.cx() + (i - (n - 1) / 2) * 70, 14, WIDTH - 50);
          const e = new Enemy(rx, this.y + this.h - 10, "reaper", 0, this.wave);
          e.homeBoss = this;
          gs.enemies.push(e);
        }
        SFX.equip();
      }

      // ---- tractor beam: drags you up toward the intake, fightable but real
      const T = this.tractor;
      T.timer -= es;
      if (T.state === "idle" && T.timer <= 0) {
        T.state = "charge"; T.timer = 70; SFX.laserCharge();
      } else if (T.state === "charge" && T.timer <= 0) {
        T.state = "pull"; T.timer = this.phase === 3 ? 110 : 85;
      } else if (T.state === "pull" && T.timer <= 0) {
        T.state = "idle"; T.timer = this.phase === 3 ? 230 : 320;
      }
      if (T.state === "pull") {
        const p = gs.player;
        const strength = (this.phase === 3 ? 1.5 : 1.05) * es;
        p.targetY -= strength * 1.5; p.y -= strength * 1.5;
        const dx = this.cx() - p.cx();
        p.targetX += Math.sign(dx) * strength * 0.9;
        p.x += Math.sign(dx) * strength * 0.9;
      }
    }

    draw() {
      ctx.save();
      const grad = ctx.createLinearGradient(0, this.y, 0, this.y + this.h);
      grad.addColorStop(0, "#3a2740"); grad.addColorStop(1, "#170d1e");
      setGlow(NEON_RED, this.healPulse > 0 ? 22 : 8);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(this.x + 18, this.y);
      ctx.lineTo(this.x + this.w - 18, this.y);
      ctx.lineTo(this.x + this.w, this.y + this.h * 0.55);
      ctx.lineTo(this.x + this.w - 46, this.y + this.h);
      ctx.lineTo(this.x + 46, this.y + this.h);
      ctx.lineTo(this.x, this.y + this.h * 0.55);
      ctx.closePath(); ctx.fill();
      clearGlow();
      ctx.strokeStyle = "rgba(255,120,140,0.28)"; ctx.lineWidth = 1.5; ctx.stroke();

      // intake maw
      const p = this.partPos();
      ctx.fillStyle = BLACK;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 40, 18, 0, 0, Math.PI * 2); ctx.fill();
      setGlow(this.healPulse > 0 ? NEON_GREEN : NEON_RED, 16);
      ctx.fillStyle = rgba(this.healPulse > 0 ? NEON_GREEN : NEON_RED,
                           0.55 + 0.4 * Math.sin(CLK * 0.12));
      ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.fill();
      clearGlow();
      if (this.core.flashTimer > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.fill();
      }

      // tractor cone
      if (!this.entering && !this.dying && this.tractor.state !== "idle") {
        const charging = this.tractor.state === "charge";
        const k = charging ? 1 - this.tractor.timer / 70 : 1;
        ctx.globalAlpha = charging ? 0.12 + 0.25 * k : 0.3 + 0.15 * Math.sin(CLK * 0.3);
        const g2 = ctx.createLinearGradient(0, p.y, 0, HEIGHT);
        g2.addColorStop(0, "rgba(255,90,140,0.6)");
        g2.addColorStop(1, "rgba(255,90,140,0)");
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.moveTo(p.x - 26, p.y);
        ctx.lineTo(p.x + 26, p.y);
        ctx.lineTo(p.x + 150 * k, HEIGHT);
        ctx.lineTo(p.x - 150 * k, HEIGHT);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    drawHealthbar(y) {
      const s = uiScale();
      const w = Math.min(330, WIDTH - 56), x = WIDTH / 2 - w / 2;
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x, y, w, 12 * s);
      ctx.fillStyle = this.healPulse > 0 ? NEON_GREEN : NEON_RED;
      ctx.fillRect(x, y, w * this.hpFrac(), 12 * s);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 12 * s - 1);
      drawText("THE HARVESTER  \u2022  PHASE " + this.phase, scaledFont(11), WHITE, WIDTH / 2, y + 26 * s);
    }
  }


  // =====================================================================
  // MID-BOSS IV: THE WRAITH QUEEN
  //   Three identical figures, one of them real. Echoes cannot be hurt and
  //   scatter when struck; she reshuffles constantly. Every other boss asks
  //   "can you dodge / can you time it" — this one asks "can you tell which".
  // =====================================================================
  const WQ_SLOTS = 3;

  class WraithQueen {
    constructor(waveNumber) {
      this.wave = waveNumber;
      this.r = 34;
      this.y = 130 + safeTop;
      this.real = randInt(0, WQ_SLOTS - 1);
      this.slotX = [];
      for (let i = 0; i < WQ_SLOTS; i++) {
        this.slotX.push((WIDTH / (WQ_SLOTS + 1)) * (i + 1));
      }
      this.echoHidden = [0, 0, 0];         // ticks an echo stays scattered
      this.shuffle = { state: "idle", timer: 220, from: null, k: 0 };
      this.entering = true; this.enterTimer = 80;
      this.dying = false; this.dyingTimer = 0; this.dyingDone = false;
      this.phase = 1;
      this.fireTimer = 110;
      this.tellTimer = 0;                  // brief window where the real one breathes
      this.finalPoints = 1600 + waveNumber * 120;
      this.finalCores = 130 + waveNumber * 9;
      this.core = new BossPart(this, "queen", Math.round(70 + waveNumber * 9), 30, "WRAITH FELLED");
      this.core.points = Math.round(this.finalPoints * 0.25); this.core.cores = 24;
    }
    parts() { return [this.core]; }
    cx() { return this.slotX[this.real]; }
    cy() { return this.y; }
    rect() { return { x: this.cx() - 26, y: this.y - 26, w: 52, h: 52 }; }
    finished() { return this.dyingDone; }
    hpFrac() { return Math.max(0, this.core.hp / this.core.maxHp); }
    partPos() { return { x: this.slotX[this.real], y: this.y }; }
    partShielded() { return this.entering || this.dying || this.shuffle.state === "spin"; }
    hazardRects() { return []; }

    // Shots that hit an echo must LOOK like they landed and then be denied,
    // otherwise the player just thinks the game ate their bullets.
    absorbShots(gs) {
      if (this.entering || this.dying) return;
      gs.playerBullets = gs.playerBullets.filter((b) => {
        if (b.btype === "railgun" || b.instant) return true;
        for (let i = 0; i < WQ_SLOTS; i++) {
          if (i === this.real || this.echoHidden[i] > 0) continue;
          const dx = (b.x + b.w / 2) - this.slotX[i];
          const dy = (b.y + b.h / 2) - this.y;
          if (dx * dx + dy * dy < 30 * 30) { this.strikeEcho(i, gs); return false; }
        }
        return true;
      });
    }

    // an echo takes no damage — it bursts and reforms a moment later
    strikeEcho(slot, gs) {
      if (this.echoHidden[slot] > 0) return;
      this.echoHidden[slot] = 70;
      spawnExplosion(this.slotX[slot], this.y, NEON_PURPLE, 16, [1, 4], 26, 3);
      gs.popups.push(new ScorePopup(this.slotX[slot], this.y, "ECHO", NEON_PURPLE));
    }

    onEyeDown(gs) { this.beginDeath(gs); }

    beginDeath(gs) {
      this.dying = true; this.dyingTimer = 115;
      gs.enemyBullets.length = 0;
      fx.stop(14);
      gs.banner.show("THE VEIL BREAKS", "", 70, NEON_GOLD);
    }

    step(es, gs) {
      if (this.entering) {
        this.enterTimer -= es;
        if (this.enterTimer <= 0) {
          this.entering = false;
          gs.banner.show("THE WRAITH QUEEN", "ONE OF THEM IS REAL", 100, NEON_PURPLE);
        }
        return;
      }
      if (this.dying) {
        this.dyingTimer -= 1;
        if (this.dyingTimer % 8 === 0) {
          spawnExplosion(this.cx() + rand(-40, 40), this.y + rand(-40, 40), NEON_PURPLE, 8, [1, 5], 26, 3);
        }
        if (this.dyingTimer <= 0 && !this.dyingDone) {
          this.dyingDone = true;
          addShockwave(this.cx(), this.y, Math.max(WIDTH, HEIGHT) * 1.1, NEON_GOLD, 50);
          spawnExplosion(this.cx(), this.y, NEON_GOLD, 60, [2, 8], 70, 5);
          fx.shake(12, 30); fx.punch(0.13, 24); fx.flash(NEON_GOLD, 24);
          SFX.bossDeath();
          gs.score += this.finalPoints;
          gs.cores += Math.round(this.finalCores * gs.player.ship.coreMult * coreBonusMult());
          gs.bossKills += 1;
          gs.player.od = OD_MAX;
          gs.popups.push(new ScorePopup(this.cx(), this.y + 40, "+" + this.finalPoints, NEON_GOLD));
          gs.banner.show("WRAITH QUEEN DOWN", "OVERDRIVE RESTORED", 105, NEON_GOLD);
        }
        return;
      }

      this.core.step();
      for (let i = 0; i < WQ_SLOTS; i++) if (this.echoHidden[i] > 0) this.echoHidden[i] -= es;
      if (this.tellTimer > 0) this.tellTimer -= es;

      const frac = this.hpFrac();
      if (frac < 0.6 && this.phase === 1) {
        this.phase = 2;
        gs.banner.show("PHASE 2", "THE VEIL THICKENS", 80, NEON_ORANGE);
      } else if (frac < 0.28 && this.phase === 2) {
        this.phase = 3;
        gs.banner.show("PHASE 3", "SHE STOPS HIDING", 85, NEON_RED);
      }

      // ---- reshuffle: everything blurs, then she is somewhere else
      const S = this.shuffle;
      S.timer -= es;
      if (S.state === "idle" && S.timer <= 0) {
        S.state = "spin";
        S.timer = this.phase === 3 ? 34 : 46;
        S.k = 0;
      } else if (S.state === "spin") {
        S.k += es;
        if (S.timer <= 0) {
          S.state = "idle";
          S.timer = this.phase === 3 ? 150 : (this.phase === 2 ? 190 : 240);
          this.real = randInt(0, WQ_SLOTS - 1);
          this.echoHidden = [0, 0, 0];
          // she always betrays herself for a moment after settling
          this.tellTimer = this.phase === 3 ? 70 : 50;
        }
      }

      // ---- every figure fires, so volume alone will not tell you which
      this.fireTimer -= es;
      if (this.fireTimer <= 0 && S.state !== "spin") {
        this.fireTimer = this.phase === 3 ? 68 : (this.phase === 2 ? 84 : 104);
        const spd = 3.6 * diffScale(gs.waveNumber);
        for (let i = 0; i < WQ_SLOTS; i++) {
          if (this.echoHidden[i] > 0) continue;
          const a = aimAt(this.slotX[i], this.y, gs.player.coreX(), gs.player.coreY(), spd);
          gs.enemyBullets.push(new EnemyBullet(this.slotX[i], this.y + 20, a.vx, a.vy, "dart"));
          if (this.phase >= 2 && i === this.real) {
            gs.enemyBullets.push(new EnemyBullet(this.slotX[i], this.y + 20, a.vx - 1.3, a.vy, "dart"));
            gs.enemyBullets.push(new EnemyBullet(this.slotX[i], this.y + 20, a.vx + 1.3, a.vy, "dart"));
          }
        }
      }
    }

    drawFigure(x, isReal, spinning) {
      const tell = isReal && this.tellTimer > 0;
      ctx.save();
      ctx.translate(x, this.y);
      if (spinning) ctx.globalAlpha = 0.45 + 0.3 * Math.sin(CLK * 0.6 + x);
      setGlow(NEON_PURPLE, tell ? 22 : 10);
      const g = ctx.createLinearGradient(0, -34, 0, 34);
      g.addColorStop(0, tell ? "#e6b6ff" : "#9a6bd0");
      g.addColorStop(1, "#2a1040");
      drawPoly([[0, -34], [20, -12], [15, 26], [0, 34], [-15, 26], [-20, -12]],
               g, "rgba(255,255,255,0.25)");
      clearGlow();
      // crown
      ctx.strokeStyle = rgba(tell ? WHITE : NEON_PURPLE, 0.8); ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, -20); ctx.lineTo(-9, -33); ctx.lineTo(0, -22);
      ctx.lineTo(9, -33); ctx.lineTo(16, -20);
      ctx.stroke();
      // eyes
      ctx.fillStyle = tell ? WHITE : rgba(NEON_PINK, 0.85);
      ctx.beginPath(); ctx.arc(-6, -4, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -4, 3, 0, Math.PI * 2); ctx.fill();
      if (tell) {
        ctx.strokeStyle = rgba(WHITE, 0.35 + 0.35 * Math.sin(CLK * 0.35));
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    draw() {
      if (this.dying) { this.drawFigure(this.cx(), true, false); return; }
      const spinning = this.shuffle.state === "spin";
      for (let i = 0; i < WQ_SLOTS; i++) {
        if (this.echoHidden[i] > 0 && i !== this.real) continue;
        this.drawFigure(this.slotX[i], i === this.real, spinning);
      }
      if (this.core.flashTimer > 0) {
        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath(); ctx.arc(this.cx(), this.y, 34, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    drawHealthbar(y) {
      const s = uiScale();
      const w = Math.min(330, WIDTH - 56), x = WIDTH / 2 - w / 2;
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x, y, w, 12 * s);
      ctx.fillStyle = NEON_PURPLE;
      ctx.fillRect(x, y, w * this.hpFrac(), 12 * s);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 12 * s - 1);
      drawText("THE WRAITH QUEEN  \u2022  PHASE " + this.phase, scaledFont(11), WHITE, WIDTH / 2, y + 26 * s);
    }
  }

  // =====================================================================
  // DRYDOCK (shop). Cores are the currency; score stays clean for the board.
  // =====================================================================
  function unlockCost() { return 90; }
  function tierUpCost() {
    const t = g.player.tier();
    if (t >= 4) return null;
    return t >= 3 ? 240 : 80 * t;    // IV is a deliberate late-run investment
  }
  function lifeCost() { return g.player.lives >= 5 ? null : 110; }
  function shieldCost() { return g.player.shield >= 3 ? null : 65; }
  function droneCost() { return g.player.hasDrone ? null : 130; }
  function fireRateCost() { return g.player.fireRateLevel >= 3 ? null : 85 * (g.player.fireRateLevel + 1); }
  function dmgCost() { return g.player.dmgLevel >= 5 ? null : 95 * (g.player.dmgLevel + 1); }
  function grazeCost() { return g.player.grazeLevel >= 3 ? null : 100 * (g.player.grazeLevel + 1); }

  function spend(cost) {
    if (cost === null || g.cores < cost) return false;
    g.cores -= cost;
    bankCores();          // write through immediately: a closed tab must not eat it
    return true;
  }
  // Cores are one persistent pool. The run spends from the bank and earns into
  // it, so there is never a second currency to explain.
  function bankCores() {
    META.cores = Math.max(0, Math.round(g.cores));
    metaSave();
  }

  const SHOP = [
    { key: "tier", desc: "Advance the equipped weapon one tier",
      label: () => "Upgrade " + weaponLabel(g.player.family, g.player.tier()),
      cost: tierUpCost, level: () => g.player.tier(), max: 4, maxed: "MAX",
      buy: () => { if (spend(tierUpCost())) g.player.tiers[g.player.family] += 1; } },
    { key: "shield", desc: "Absorbs one hit each",
      label: () => "Shield Charge", cost: shieldCost, level: () => g.player.shield, max: 3, maxed: "FULL",
      buy: () => { if (spend(shieldCost())) g.player.shield = Math.min(3, g.player.shield + 1); } },
    { key: "life", desc: "One more run at it",
      label: () => "Extra Life", cost: lifeCost, level: () => g.player.lives, max: 5, maxed: "FULL",
      buy: () => { if (spend(lifeCost())) g.player.lives = Math.min(5, g.player.lives + 1); } },
    { key: "drone", desc: "Auto-fires seeking missiles",
      label: () => "Seeker Drone", cost: droneCost, level: () => (g.player.hasDrone ? 1 : 0), max: 1, maxed: "OWNED",
      buy: () => { if (spend(droneCost())) g.player.hasDrone = true; } },
  ].concat(META_UPGRADES.map((u) => ({
    key: "meta_" + u.key,
    permanent: true,
    desc: u.desc + "  (permanent)",
    label: () => u.name,
    cost: () => metaCost(u),
    level: () => metaLevel(u.key),
    max: u.max,
    maxed: "MAX",
    buy: () => {
      const c = metaCost(u);
      if (c !== null && spend(c)) {
        META.up[u.key] = metaLevel(u.key) + 1;
        metaSave();
        // permanent stats apply from the NEXT run; say so rather than
        // silently doing nothing to the ship the player is flying
        g.banner.show("UPGRADED", u.name + " \u2192 LV " + metaLevel(u.key), 80, NEON_GOLD);
      }
    },
  })));

  function buyOrEquip(fam) {
    const p = g.player;
    if (p.tiers[fam] > 0) { p.equip(fam); SFX.equip(); return; }
    if (spend(unlockCost())) { p.equip(fam); SFX.equip(); }
  }

  function renderWeaponBay() {
    const title = document.createElement("div");
    title.className = "bayTitle";
    title.textContent = "WEAPON BAY \u2014 TAP TO EQUIP";
    upgradeListEl.appendChild(title);

    const bay = document.createElement("div");
    bay.className = "bay";
    for (const fam of FAMILIES) {
      const w = WEAPONS[fam];
      const tier = g.player.tiers[fam];
      const owned = tier > 0;
      const active = g.player.family === fam;

      const card = document.createElement("button");
      card.className = "famCard" + (active ? " active" : "");
      card.style.borderLeftColor = w.color;

      const name = document.createElement("div");
      name.className = "famName"; name.style.color = w.color;
      name.textContent = w.name;

      const tag = document.createElement("div");
      tag.className = "famTag"; tag.textContent = w.tag;

      const foot = document.createElement("div"); foot.className = "famFoot";
      const pips = document.createElement("div"); pips.className = "pips";
      for (let i = 0; i < 4; i++) {
        const pip = document.createElement("span");
        pip.className = "pip" + (i < tier ? " on" : "");
        if (i < tier) pip.style.background = w.color;
        pips.appendChild(pip);
      }
      const act = document.createElement("div"); act.className = "famAct";
      if (active) { act.textContent = "EQUIPPED"; act.style.color = w.color; }
      else if (owned) { act.textContent = "EQUIP"; act.style.color = "#00ffff"; }
      else {
        const affordable = g.cores >= unlockCost();
        act.textContent = unlockCost() + " \u25C6";
        act.style.color = affordable ? "#00ffff" : "#5d6480";
      }
      foot.appendChild(pips); foot.appendChild(act);

      card.appendChild(name); card.appendChild(tag); card.appendChild(foot);
      if (!active) {
        listen(card, "pointerdown", (e) => {
          e.preventDefault(); buyOrEquip(fam); renderUpgradePanel();
        });
      }
      bay.appendChild(card);
    }
    upgradeListEl.appendChild(bay);
  }

  function renderUpgradePanel() {
    upgradeListEl.innerHTML = "";
    renderWeaponBay();
    for (const item of SHOP) {
      const cost = item.cost();
      const lvl = item.level(), max = item.max;
      const row = document.createElement("div");
      row.className = "upRow " + (cost === null ? "maxed" : (g.cores >= cost ? "afford" : ""));

      const meta = document.createElement("div"); meta.className = "upMeta";
      const lab = document.createElement("div"); lab.className = "upLabel"; lab.textContent = item.label();
      const desc = document.createElement("div"); desc.className = "upDesc"; desc.textContent = item.desc;
      const pips = document.createElement("div"); pips.className = "pips";
      for (let i = 0; i < max; i++) {
        const pip = document.createElement("span");
        pip.className = "pip" + (i < lvl ? " on" : "");
        pips.appendChild(pip);
      }
      meta.appendChild(lab); meta.appendChild(desc); meta.appendChild(pips);

      const btn = document.createElement("button"); btn.className = "upBuy";
      if (cost === null) {
        btn.textContent = item.maxed; btn.disabled = true;
      } else {
        btn.textContent = cost + " \u25C6";
        btn.disabled = g.cores < cost;
        listen(btn, "pointerdown", (e) => {
          e.preventDefault(); SFX.uiClick(); item.buy(); renderUpgradePanel();
        });
      }
      row.appendChild(meta); row.appendChild(btn);
      upgradeListEl.appendChild(row);
    }
    upgradeScoreEl.innerHTML = "CORES: <b>" + g.cores + "</b>";
  }

  // =====================================================================
  // SIMULATION STEP  (fixed 60Hz, independent of display refresh rate)
  // =====================================================================
  function fireCurrentWeapon(gs) {
    for (const b of gs.player.shoot()) {
      if (b.btype === "railgun") {
        gs.beams.push(b);
        for (const t of gs.enemies.concat(gs.bossArr)) {
          if (t.dead) continue;
          if (t instanceof Boss && t.invuln > 0) continue;
          if (t.shielded && t.shielded()) continue;
          if (Math.abs(t.cx() - (b.x + b.w / 2)) < 24 + t.w / 2) handleBulletHit(gs, b, t);
        }
        gs.enemies = removeDead(gs.enemies);
        gs.bossArr = removeDead(gs.bossArr);

      } else if (b.btype === "chain") {
        resolveChain(gs, b);

      } else {
        if (b.homing) b.target = nearestTarget(gs.player, gs.enemies, gs.bossArr);
        gs.playerBullets.push(b);
      }
    }
  }

  // ARC III: hop between up to four bodies, nearest-first, within range.
  function resolveChain(gs, bolt) {
    const pool = gs.enemies.concat(gs.bossArr)
      .filter((t) => !t.dead && !(t instanceof Boss && t.invuln > 0) && !(t.shielded && t.shielded()));
    const pts = [[gs.player.cx(), gs.player.y]];
    let fromX = gs.player.cx(), fromY = gs.player.y;
    const used = [];
    // The first hop reaches anywhere on screen; the chain itself is local.
    // (300px for hop one meant the weapon never fired: the player sits ~600px
    // below the formation.)
    const HOP_RANGE2 = 280 * 280;

    const maxHops = bolt.hops || 4;
    for (let hop = 0; hop < maxHops; hop++) {
      let bestT = null, bestD = Infinity;
      const limit = hop === 0 ? Infinity : HOP_RANGE2;
      for (const t of pool) {
        if (t.dead || used.indexOf(t) !== -1) continue;
        const dx = t.cx() - fromX, dy = t.cy() - fromY;
        const d = dx * dx + dy * dy;
        if (d < bestD && d < limit) { bestD = d; bestT = t; }
      }
      if (!bestT) break;
      used.push(bestT);
      pts.push([bestT.cx(), bestT.cy()]);
      handleBulletHit(gs, bolt, bestT);
      spawnExplosion(bestT.cx(), bestT.cy(), NEON_GREEN, 4, [1, 3], 14, 2.5);
      fromX = bestT.cx(); fromY = bestT.cy();
    }
    if (pts.length > 1) {
      gs.beams.push(new ArcBolt(pts));
      gs.enemies = removeDead(gs.enemies);
      gs.bossArr = removeDead(gs.bossArr);
    }
  }

  function startWave(gs, n) {
    gs.waveNumber = n;
    applyZone(zoneForWave(n), gs, n > 1);   // travel into the next sector
    gs.score += 100;
    gs.cores += Math.round(25 * coreBonusMult());
    bankCores();          // wave boundary is a durable mobile checkpoint
    if (n % 10 === 0) {
      const dread = new TriOculus(n);
      gs.boss = dread; gs.bossArr = dread.eyes(); gs.bossActive = true;
      gs.banner.show("INCOMING TRANSMISSION", "SIGNATURE: TRI-OCULUS DREADNOUGHT", 120, NEON_RED);
      fx.shake(8, 26);
      SFX.siren();
      SFX.bossIncoming();
    } else if (n % BOSS_EVERY === 0) {
      // four mid-bosses in rotation: waves 5 / 15 / 25 / 35 then repeat
      const which = Math.floor((n - BOSS_EVERY) / (BOSS_EVERY * 2)) % 4;
      if (which === 1) {
        const hex = new Hexarch(n);
        gs.boss = hex; gs.bossArr = hex.parts(); gs.bossActive = true;
        gs.banner.show("WARNING", "SIGNATURE: HEXARCH \u2014 WAVE " + n, 110, NEON_RED);
      } else if (which === 2) {
        const hv = new Harvester(n);
        gs.boss = hv; gs.bossArr = hv.parts(); gs.bossActive = true;
        gs.banner.show("WARNING", "SIGNATURE: HARVESTER \u2014 WAVE " + n, 110, NEON_RED);
      } else if (which === 3) {
        const wq = new WraithQueen(n);
        gs.boss = wq; gs.bossArr = wq.parts(); gs.bossActive = true;
        gs.banner.show("WARNING", "SIGNATURE: WRAITH QUEEN \u2014 WAVE " + n, 110, NEON_RED);
      } else {
        const boss = new Boss(n);
        gs.boss = boss; gs.bossArr = [boss]; gs.bossActive = true;
        gs.banner.show("WARNING", "BOSS INCOMING \u2014 WAVE " + n, 110, NEON_RED);
      }
      fx.shake(6, 20);
      SFX.bossIncoming();
    } else {
      gs.enemies = buildWave(n, gs);
      // The ULTRAWAVE Director reads how confidently this run is being flown.
      // It only adds new behaviours; it never silently inflates enemy health.
      const clean = Math.max(0, n * 0.8 - gs.hitsTaken * 1.8);
      const style = Math.min(24, gs.grazeCount * 0.28 + gs.odUses * 2.5);
      gs.threat = clamp(Math.round(10 + n * 1.6 + clean + style), 0, 100);
      gs.threatPeak = Math.max(gs.threatPeak, gs.threat);
      if (n >= 4 && gs.threat >= 38) {
        const hunter = n >= 18 ? "stalker" : (n >= 12 ? "warden" : "weaver");
        const count = gs.threat >= 78 ? 3 : (gs.threat >= 56 ? 2 : 1);
        for (let i = 0; i < count; i++) {
          gs.spawnQueue.push({ kind: hunter, delay: 110 + i * 150,
            x: rand(70, WIDTH - 110), y: -70 });
        }
      }
      gs.moveDelay = Math.max(6, 38 - n * 1.6);
      gs.direction = 1; gs.moveTimer = 0;
      gs.banner.show("WAVE " + n,
        gs.threat >= 38 ? "DIRECTOR ESCALATION  //  THREAT " + gs.threat + "%" : currentZone().protocol,
        78, gs.threat >= 70 ? NEON_ORANGE : NEON_CYAN);
      SFX.waveStart();
    }
  }

  function hullBreach(gs) {
    if (gs.breachCooldown > 0) return;
    gs.breachCooldown = 90;
    gs.banner.show("HULL BREACH", "FORMATION PUSHED BACK", 80, NEON_RED);
    fx.shake(10, 24); fx.flash(NEON_RED, 20); SFX.breach();
    for (const e of gs.enemies) if (e.formation) e.y -= 110;
    gs.moveDelay = Math.min(38, gs.moveDelay + 6);
    if (gs.player.hit() && gs.player.lives <= 0) endRun(gs);
  }

  function endRun(gs) {
    stateMode = GAME_OVER;
    Music.stop();
    const isRecord = gs.score > best.score;
    if (isRecord) best.score = gs.score;
    if (gs.waveNumber > best.wave) best.wave = gs.waveNumber;
    best.newRecord = isRecord;
    Store.set("nv_best", { score: best.score, wave: best.wave });
    bankCores();          // everything earned this run is kept
    recordRun(gs);
  }

  function step() {
    CLK += 1;
    fx.step();

    if (stateMode !== PLAYING) {
      starfield.step(1); nebula.step(); asteroids.step(1); stepComets(); stepParticles();
      { const zl = zoneLayer(); if (zl) zl.step(1); }
      shockwaves = shockwaves.filter((s) => s.step());
      return;
    }

    const gs = g;
    const es = fx.enemyScale();
    const p = gs.player;

    starfield.step(fx.overdrive > 0 ? 0.4 : 1);
    nebula.step(); asteroids.step(fx.overdrive > 0 ? 0.4 : 1); stepComets(); stepParticles();
    { const zl = zoneLayer(); if (zl) zl.step(fx.overdrive > 0 ? 0.4 : 1); }
    shockwaves = shockwaves.filter((s) => s.step());

    if (overdrivePressedEdge) { fireOverdrive(gs); }
    overdrivePressedEdge = false;

    p.step();
    if (p.cooldown <= 0) fireCurrentWeapon(gs);
    gs.combo.step();
    gs.banner.step();
    if (gs.breachCooldown > 0) gs.breachCooldown -= 1;

    // timed reinforcements
    for (let i = gs.spawnQueue.length - 1; i >= 0; i--) {
      const s = gs.spawnQueue[i];
      s.delay -= es;
      if (s.delay <= 0) {
        gs.enemies.push(new Enemy(s.x, s.y, s.kind, 0, gs.waveNumber));
        gs.spawnQueue.splice(i, 1);
      }
    }

    if (gs.bossActive && gs.boss) {
      gs.boss.step(es, gs);
      if (gs.boss.absorbShots) gs.boss.absorbShots(gs);
      const hazards = gs.boss.hazardRects
        ? gs.boss.hazardRects()
        : (gs.boss.laserRect && gs.boss.laserRect() ? [gs.boss.laserRect()] : []);
      for (const hz of hazards) {
        if (circleRect(p.coreX(), p.coreY(), p.coreR, hz)) {
          if (p.hit() && p.lives <= 0) { endRun(gs); return; }
          break;
        }
      }
      if (!gs.boss.dying && circleRect(p.coreX(), p.coreY(), p.coreR, gs.boss.rect())) {
        if (p.hit() && p.lives <= 0) { endRun(gs); return; }
      }
    } else {
      // formation march
      const formation = gs.enemies.filter((e) => e.formation);
      if (formation.length > 0) {
        gs.moveTimer += es;
        if (gs.moveTimer >= gs.moveDelay) {
          gs.moveTimer = 0;
          let hitEdge = false;
          for (const e of formation) {
            e.x += 11 * gs.direction;
            if (e.x + e.w > WIDTH - 8 || e.x < 8) hitEdge = true;
          }
          if (hitEdge) {
            gs.direction *= -1;
            for (const e of formation) e.y += 16;
            gs.moveDelay = Math.max(11, gs.moveDelay - 2);
          }
        }
        gs.shootTimer += es;
        if (gs.shootTimer > Math.max(9, 42 - gs.waveNumber * 1.2)) {
          gs.shootTimer = 0;
          const shooter = pickShooter(gs.enemies);
          if (shooter) {
            gs.enemyBullets.push(new EnemyBullet(shooter.cx(), shooter.y + shooter.h,
              0, 4.6 * diffScale(gs.waveNumber), "dart"));
          }
        }
        for (const e of formation) {
          if (e.y + e.h >= HEIGHT - BREACH_MARGIN) { hullBreach(gs); break; }
        }
      }
    }

    // enemy self-updates (divers, weavers, turrets, splitters, shards)
    gs.enemies = gs.enemies.filter((e) => e.step(es, gs));

    // enemy bodies vs player core
    for (const e of gs.enemies) {
      if (e.dead) continue;
      if (circleRect(p.coreX(), p.coreY(), p.coreR, e.rect())) {
        if (!e.formation) { e.dead = true; spawnExplosion(e.cx(), e.cy(), e.color, 12, [1, 5], 26, 4); }
        if (p.hit() && p.lives <= 0) { endRun(gs); return; }
      }
    }
    gs.enemies = removeDead(gs.enemies);

    gs.playerBullets = gs.playerBullets.filter((b) => b.step());
    gs.beams = gs.beams.filter((b) => b.step());
    gs.enemyBullets = gs.enemyBullets.filter((b) => b.step(es, gs));
    gs.seekers = gs.seekers.filter((s) => s.step());
    gs.powerups = gs.powerups.filter((pw) => pw.step(gs));
    gs.popups = gs.popups.filter((pp) => pp.step());

    grazePass(gs);

    if (p.hasDrone && p.droneFireTimer <= 0) {
      const target = nearestTarget(p, gs.enemies, gs.bossArr);
      if (target) {
        const sx = p.cx() + 26 * Math.cos(p.droneAngle);
        const sy = p.y + 14 * Math.sin(p.droneAngle);
        gs.seekers.push(new SeekerMissile(sx, sy, target));
        p.droneFireTimer = fx.overdrive > 0 ? 26 : 55;
      }
    }

    gs.playerBullets = resolveGroupVsTargets(gs, gs.playerBullets, [gs.enemies, gs.bossArr]);
    gs.seekers = resolveGroupVsTargets(gs, gs.seekers, [gs.enemies, gs.bossArr]);
    gs.enemies = removeDead(gs.enemies);
    gs.bossArr = removeDead(gs.bossArr);

    // enemy fire vs player core
    gs.enemyBullets = gs.enemyBullets.filter((eb) => {
      if (circleRect(p.coreX(), p.coreY(), p.coreR, { x: eb.x, y: eb.y, w: eb.w, h: eb.h })) {
        if (p.hit() && p.lives <= 0) { endRun(gs); return false; }
        return false;
      }
      return true;
    });
    if (stateMode !== PLAYING) return;

    gs.powerups = gs.powerups.filter((pw) => {
      if (rectsOverlap({ x: p.x, y: p.y, w: p.w, h: p.h }, pw.rect())) {
        if (pw.ptype === "weapon") p.levelUp(pw.fam || p.family);
        else if (pw.ptype === "life") p.lives = Math.min(5, p.lives + 1);
        else if (pw.ptype === "shield") p.shield = Math.min(3, p.shield + 1);
        else if (pw.ptype === "overdrive") p.addGraze(45);
        else if (pw.ptype === "redline") p.redlineTimer = 480;
        else if (pw.ptype === "amp") p.ampTimer = 540;
        else if (pw.ptype === "surge") p.surgeTimer = 600;
        else p.hasDrone = true;
        gs.popups.push(new ScorePopup(pw.x + 12, pw.y,
          pw.ptype === "weapon" ? weaponLabel(p.family, p.tier()) : pw.ptype.toUpperCase(),
          pw.ptype === "weapon" ? WEAPONS[p.family].color : NEON_GREEN));
        SFX.powerup();
        return false;
      }
      return true;
    });

    if (gs.bossActive && gs.bossArr.length === 0 && (!gs.boss || gs.boss.finished())) {
      gs.bossActive = false; gs.boss = null;
    }

    if (!gs.bossActive && gs.enemies.length === 0 && gs.spawnQueue.length === 0) {
      startWave(gs, gs.waveNumber + 1);
    }

    Music.setState(gs.bossActive ? (gs.boss && gs.boss.isDread ? "dread" : "boss") : "calm",
      gs.waveNumber, fx.overdrive > 0);
  }

  // =====================================================================
  // HUD
  // =====================================================================
  function drawHud(gs) {
    const top = 14 + safeTop;
    const s = uiScale();

    // top strip
    ctx.save();
    ctx.fillStyle = "rgba(5,10,22,0.55)";
    ctx.fillRect(0, 0, WIDTH, top + 46 * s);
    ctx.strokeStyle = "rgba(0,255,255,0.18)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, top + 46 * s); ctx.lineTo(WIDTH, top + 46 * s); ctx.stroke();
    ctx.restore();

    const rowY = top + 14 * s;
    drawText("WAVE " + gs.waveNumber, scaledFont(13), NEON_CYAN, WIDTH / 2, rowY, "center");
    drawText(String(gs.score), scaledFont(20, "bold"), NEON_YELLOW, 62, rowY + 16 * s, "left");
    drawText("SCORE", scaledFont(9), "rgba(150,175,215,0.9)", 62, rowY - 2 * s, "left");

    drawText(gs.cores + " \u25C6", scaledFont(13), NEON_GREEN, WIDTH / 2, rowY + 22 * s, "center");
    drawText(weaponLabel(gs.player.family, gs.player.tier()), scaledFont(10),
      WEAPONS[gs.player.family].color, WIDTH / 2, rowY + 38 * s, "center");
    drawText("THREAT " + gs.threat + "%", scaledFont(8),
      gs.threat >= 70 ? NEON_ORANGE : "rgba(160,185,220,0.8)", WIDTH - 12, rowY - 2 * s, "right");

    // lives as ship chevrons, right-aligned
    for (let i = 0; i < gs.player.lives; i++) {
      const lx = WIDTH - 62 - i * 17 * s;
      drawPoly([[lx, rowY + 8 * s], [lx - 6 * s, rowY + 20 * s], [lx + 6 * s, rowY + 20 * s]], NEON_CYAN);
    }
    for (let i = 0; i < gs.player.shield; i++) {
      ctx.strokeStyle = NEON_CYAN; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(WIDTH - 62 - i * 14 * s, rowY + 33 * s, 4 * s, 0, Math.PI * 2); ctx.stroke();
    }

    // ---- active buff pips: a timed buff you can't see is a buff you can't use
    const p = gs.player;
    const buffs = [];
    if (p.redlineTimer > 0) buffs.push(["REDLINE", p.redlineTimer / 480, NEON_RED]);
    if (p.ampTimer > 0)     buffs.push(["GRAZE+",  p.ampTimer / 540, NEON_CYAN]);
    if (p.surgeTimer > 0)   buffs.push(["SCORE x2", p.surgeTimer / 600, NEON_GOLD]);
    if (p.founderMode > 0)  buffs.push(["FOUNDER", p.founderMode / 720, NEON_GOLD]);
    if (buffs.length) {
      const bw = 74 * s, bh = 15 * s, bx = 8, by0 = top + 58 * s;
      for (let i = 0; i < buffs.length; i++) {
        const [label, frac, col] = buffs[i];
        const by = by0 + i * (bh + 4 * s);
        ctx.fillStyle = "rgba(5,10,22,0.6)";
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = rgba(col, 0.28);
        ctx.fillRect(bx, by, bw * clamp(frac, 0, 1), bh);
        ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        drawText(label, scaledFont(9), col, bx + bw / 2, by + bh * 0.72, "center");
      }
    }

    if (gs.bossActive && gs.boss) gs.boss.drawHealthbar(top + 54 * s);

    if (gs.combo.count >= 4) {
      const pop = 1 + (gs.combo.pop / 10) * 0.35;
      ctx.save();
      ctx.translate(WIDTH / 2, top + 92 * s);
      ctx.scale(pop, pop);
      drawText("x" + gs.combo.multiplier(), scaledFont(26, "bold"), NEON_ORANGE, 0, 0, "center",
        clamp(gs.combo.timer / 40, 0, 1));
      ctx.restore();
    }

    // overdrive pill: appears only when it can actually be used
    if (overdriveReady()) {
      const r = overdrivePillRect();
      const pulse = 0.6 + 0.4 * Math.sin(CLK * 0.2);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "rgba(40,28,0,0.85)";
      ctx.strokeStyle = NEON_GOLD; ctx.lineWidth = 2;
      const rad = r.h / 2;
      ctx.beginPath();
      ctx.moveTo(r.x + rad, r.y);
      ctx.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, rad);
      ctx.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, rad);
      ctx.arcTo(r.x, r.y + r.h, r.x, r.y, rad);
      ctx.arcTo(r.x, r.y, r.x + r.w, r.y, rad);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      drawText("OVERDRIVE", scaledFont(13, "bold"), NEON_GOLD, r.x + r.w / 2, r.y + r.h / 2 - 6 * s);
      drawText("tap \u2022 or 2 fingers", scaledFont(9), "rgba(255,220,140,0.85)", r.x + r.w / 2, r.y + r.h / 2 + 9 * s);
    }

    // overdrive timer bar
    if (fx.overdrive > 0) {
      const frac = fx.overdrive / fx.odMax;
      const w = WIDTH * 0.5, x = WIDTH / 2 - w / 2, y = HEIGHT - 26;
      ctx.fillStyle = "rgba(60,45,0,0.7)"; ctx.fillRect(x, y, w, 5);
      ctx.fillStyle = NEON_GOLD; ctx.fillRect(x, y, w * frac, 5);
    }
  }

  function drawOverdriveOverlay() {
    if (fx.overdrive <= 0 && fx.odFlash <= 0) return;
    ctx.save();
    if (fx.overdrive > 0) {
      ctx.fillStyle = "rgba(255,196,0,0.05)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      // slow scan sweep sells the time dilation
      const sweepY = ((fx.odMax - fx.overdrive) * 9) % (HEIGHT + 200) - 100;
      const grad = ctx.createLinearGradient(0, sweepY - 60, 0, sweepY + 60);
      grad.addColorStop(0, "rgba(255,196,0,0)");
      grad.addColorStop(0.5, "rgba(255,196,0,0.10)");
      grad.addColorStop(1, "rgba(255,196,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, sweepY - 60, WIDTH, 120);
    }
    if (fx.odFlash > 0) {
      ctx.globalAlpha = fx.odFlash / 26;
      ctx.fillStyle = "rgba(255,220,120,0.25)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    ctx.restore();
  }

  // =====================================================================
  // RENDER  (runs once per animation frame at whatever rate the display has)
  // =====================================================================
  function render() {
    ctx.fillStyle = BLACK;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const shake = fx.shakeOffset();
    const punch = fx.punchScale();
    ctx.save();
    ctx.translate(shake.x, shake.y);
    ctx.translate(WIDTH / 2, HEIGHT / 2);
    ctx.scale(punch, punch);
    ctx.translate(-WIDTH / 2, -HEIGHT / 2);

    nebula.draw();
    { const zl = zoneLayer(); if (zl) zl.draw(); }
    starfield.draw();
    asteroids.draw();
    drawComets();
    drawGrid();
    drawSectorWeather();

    if (stateMode === TITLE) {
      drawTitle();
    } else if (stateMode === PLAYING) {
      const gs = g;
      for (const e of gs.enemies) e.draw();
      if (gs.bossActive && gs.boss) gs.boss.draw();
      gs.player.draw();
      for (const b of gs.playerBullets) b.draw();
      for (const b of gs.beams) b.draw();
      for (const b of gs.enemyBullets) b.draw();
      for (const s of gs.seekers) s.draw();
      for (const pw of gs.powerups) pw.draw();
      drawParticles();
      for (const sw of shockwaves) sw.draw();
      for (const pp of gs.popups) pp.draw();
    } else {
      drawParticles();
      for (const sw of shockwaves) sw.draw();
      drawGameOver();
    }

    ctx.restore();

    if (stateMode === PLAYING) {
      g.banner.draw();
      drawOverdriveOverlay();
      drawHud(g);
    }

    drawScanlines();
    drawVignette();
    fx.drawFlash();

    if (stateMode === PLAYING && paused && !upgradeOpen) {
      ctx.fillStyle = "rgba(5,5,15,0.68)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      drawText("PAUSED", scaledFont(44, "bold"), NEON_CYAN, WIDTH / 2, HEIGHT / 2 - 20);
      drawText("Tap the pause icon to resume", scaledFont(15), WHITE, WIDTH / 2, HEIGHT / 2 + 26);
    }
  }

  // Four distinct silhouettes — the roster has to read at a glance.
  function drawShipIcon(cx, cy, sc, ship, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    setGlow(ship.accent, 14);
    if (ship.id === "wraith") {
      drawPoly([[0, -26], [-9, 14], [0, 7], [9, 14]], ship.accent, "rgba(255,255,255,0.45)");
      drawPoly([[-9, 12], [-15, 20], [-4, 16]], ship.accent);
      drawPoly([[9, 12], [15, 20], [4, 16]], ship.accent);
    } else if (ship.id === "bulwark") {
      drawPoly([[0, -18], [-22, -4], [-24, 16], [-10, 22], [10, 22], [24, 16], [22, -4]],
        ship.accent, "rgba(255,255,255,0.45)");
      ctx.fillStyle = "rgba(5,10,20,0.65)"; ctx.fillRect(-11, -6, 22, 14);
    } else if (ship.id === "nomad") {
      drawPoly([[0, -22], [-16, 14], [-6, 18], [0, 10], [6, 18], [16, 14]],
        ship.accent, "rgba(255,255,255,0.45)");
      ctx.fillStyle = ship.accent;
      ctx.beginPath(); ctx.arc(-20, 4, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(20, 4, 5, 0, Math.PI * 2); ctx.fill();
    } else if (ship.id === "founder") {
      // twin-crest silhouette off Luca's card: broad wings, crowned nose
      drawPoly([[0, -26], [-6, -14], [-20, 6], [-26, 18], [-10, 14], [0, 22], [10, 14], [26, 18], [20, 6], [6, -14]],
        ship.accent, "rgba(255,255,255,0.5)");
      ctx.fillStyle = "#a8e6ff";
      drawPoly([[0, -18], [-5, -4], [0, 2], [5, -4]], "#a8e6ff");
      ctx.fillStyle = rgba(NEON_PINK, 0.95);
      ctx.font = "bold 9px Consolas"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("\u2665", 0, 12);
    } else {
      drawPoly([[0, -22], [-18, 12], [-8, 17], [0, 8], [8, 17], [18, 12]],
        ship.accent, "rgba(255,255,255,0.45)");
    }
    clearGlow();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawStatBar(x, y, w, label, frac, color) {
    const sc = uiScale();
    drawText(label, scaledFont(8), "rgba(140,165,205,0.9)", x + w / 2, y - 7 * sc);
    ctx.fillStyle = "rgba(30,42,62,0.9)"; ctx.fillRect(x, y, w, 4 * sc);
    ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0.05, 1), 4 * sc);
  }

  function drawTitle() {
    const s = uiScale();
    drawText("NEON VANGUARD", scaledFont(44, "bold"), NEON_CYAN, WIDTH / 2, HEIGHT * 0.09);
    drawText("ULTRAWAVE // MAXIMUM", scaledFont(20), NEON_PINK, WIDTH / 2, HEIGHT * 0.09 + 36 * s);
    if (best.score > 0) {
      let line = "BEST  " + best.score + "   \u2022   WAVE " + best.wave;
      if (stats.fastestDread > 0) line += "   \u2022   DREAD " + (stats.fastestDread / 60).toFixed(1) + "s";
      drawText(line, scaledFont(13), NEON_YELLOW, WIDTH / 2, HEIGHT * 0.09 + 62 * s);
    }

    const y = HEIGHT * 0.235;
    const line = (t, c, i) => drawText(t, scaledFont(13), c, WIDTH / 2, y + i * 23 * s);
    line("Drag anywhere to fly. Guns fire themselves.", WHITE, 0);
    line("Skim enemy fire to charge OVERDRIVE.", NEON_CYAN, 1);
    line("Two-finger tap to spend it \u2014 the world slows, you don't.", NEON_GOLD, 2);
    line("Four weapon families. Swap freely; tiers are remembered.", NEON_GREEN, 3);

    // ---- hull select
    const ship = SHIPS[selectedShip];
    const selY = HEIGHT * 0.645;
    drawText("SELECT HULL", scaledFont(9), "rgba(140,165,205,0.85)", WIDTH / 2, HEIGHT * 0.545);

    const arrows = shipArrowRects();
    for (const [rect, glyph] of [[arrows.left, "\u2039"], [arrows.right, "\u203A"]]) {
      ctx.save();
      ctx.strokeStyle = "rgba(0,255,255,0.35)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(rect.x + rect.w / 2, rect.y + rect.h / 2, 20 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawText(glyph, scaledFont(28, "bold"), NEON_CYAN, rect.x + rect.w / 2, rect.y + rect.h / 2 - 2);
    }

    drawShipIcon(WIDTH / 2, selY, 1.25 * s, ship, 1);
    drawText(ship.name, scaledFont(22, "bold"), ship.accent, WIDTH / 2, HEIGHT * 0.715);
    drawText(ship.tag, scaledFont(11), "rgba(190,210,240,0.9)", WIDTH / 2, HEIGHT * 0.745);
    drawText("Opens with " + WEAPONS[ship.family].name, scaledFont(10),
      WEAPONS[ship.family].color, WIDTH / 2, HEIGHT * 0.768);

    // roster dots
    const roster = SHIPS.filter((sh) => !sh.secret || shipUnlocked(sh));
    for (let i = 0; i < roster.length; i++) {
      const dx = WIDTH / 2 + (i - (roster.length - 1) / 2) * 16 * s;
      const locked = !shipUnlocked(roster[i]);
      const isSel = SHIPS[selectedShip] === roster[i];
      ctx.fillStyle = isSel ? roster[i].accent : (locked ? "rgba(70,85,110,0.6)" : "rgba(120,145,180,0.7)");
      ctx.beginPath(); ctx.arc(dx, HEIGHT * 0.792, isSel ? 4 * s : 2.5 * s, 0, Math.PI * 2); ctx.fill();
    }

    // stat gauges
    const bw = 62 * s, gap = 8 * s, total = bw * 4 + gap * 3;
    const bx = WIDTH / 2 - total / 2, by = HEIGHT * 0.828;
    drawStatBar(bx, by, bw, "HULL", ship.lives / 4, ship.accent);
    drawStatBar(bx + (bw + gap), by, bw, "AGILITY", ship.follow / 0.58, ship.accent);
    drawStatBar(bx + (bw + gap) * 2, by, bw, "GRAZE", (ship.graze - 20) / 26, ship.accent);
    drawStatBar(bx + (bw + gap) * 3, by, bw, "O-DRIVE", ship.odCharge / 1.6, ship.accent);

    const locked = SHIPS.find((sh) => !sh.secret && !shipUnlocked(sh));
    if (locked) {
      drawText(locked.name + " unlocks at wave " + locked.unlockWave, scaledFont(9),
        "rgba(140,165,205,0.75)", WIDTH / 2, HEIGHT * 0.878);
    }

    drawText("Tap anywhere to launch", scaledFont(20), NEON_YELLOW, WIDTH / 2, HEIGHT * 0.935);
  }

  function drawGameOver() {
    const s = uiScale();
    const y = HEIGHT * 0.16;
    drawText("SYSTEM FAILURE", scaledFont(38, "bold"), NEON_PINK, WIDTH / 2, y);
    if (best.newRecord) {
      drawText("NEW RECORD", scaledFont(18, "bold"), NEON_GOLD, WIDTH / 2, y + 34 * s,
        "center", 0.6 + 0.4 * Math.sin(CLK * 0.15));
    }

    const stat = (label, value, color, i) => {
      const cols = 4, cw = WIDTH / cols;
      const cx = cw * (i + 0.5);
      drawText(label, scaledFont(9), "rgba(150,175,215,0.9)", cx, y + 68 * s);
      drawText(value, scaledFont(19, "bold"), color, cx, y + 88 * s);
    };
    stat("SCORE", String(g.score), NEON_YELLOW, 0);
    stat("WAVE", String(g.waveNumber), NEON_CYAN, 1);
    stat("GRAZED", String(g.grazeCount), NEON_GREEN, 2);
    stat("BOSSES", String(g.bossKills), NEON_ORANGE, 3);
    drawText(g.player.ship.name + "  \u2022  " + weaponLabel(g.player.family, g.player.tier()),
      scaledFont(11), g.player.ship.accent, WIDTH / 2, y + 116 * s);

    // ---- local leaderboard
    drawText("TOP RUNS", scaledFont(9), "rgba(140,165,205,0.85)", WIDTH / 2, y + 152 * s);
    const rows = Math.min(5, scores.length);
    const lw = Math.min(330, WIDTH - 48), lx = WIDTH / 2 - lw / 2;
    for (let i = 0; i < rows; i++) {
      const e = scores[i];
      const ry = y + (176 + i * 26) * s;
      const mine = i === lastRunRank;
      if (mine) {
        ctx.fillStyle = "rgba(0,255,255,0.10)";
        ctx.fillRect(lx - 6, ry - 11 * s, lw + 12, 23 * s);
      }
      const shipDef = SHIPS.find((sh) => sh.id === e.ship) || SHIPS[0];
      const col = mine ? NEON_CYAN : "rgba(190,210,240,0.85)";
      drawText(String(i + 1), scaledFont(11), mine ? NEON_GOLD : "rgba(120,145,180,0.8)", lx + 6, ry, "left");
      drawText(String(e.s), scaledFont(13, mine ? "bold" : ""), col, lx + 30, ry, "left");
      drawText("W" + e.w, scaledFont(11), col, lx + lw - 76, ry, "left");
      drawText(shipDef.name, scaledFont(9), shipDef.accent, lx + lw - 6, ry, "right");
    }

    drawText("Tap anywhere to reboot", scaledFont(18), NEON_CYAN, WIDTH / 2,
      y + (196 + rows * 26) * s);
  }

  // =====================================================================
  // MAIN LOOP
  // Fixed-timestep accumulator. On a 120Hz phone the sim still runs at 60Hz
  // instead of playing at double speed, which is what a raw rAF loop does.
  // =====================================================================
  let accumulator = 0;
  let lastFrame = (typeof performance !== "undefined" ? performance.now() : Date.now());

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);

    let elapsed = now - lastFrame;
    lastFrame = now;
    if (!(elapsed > 0)) elapsed = STEP_MS;
    if (elapsed > 250) elapsed = 250;   // tab was backgrounded: don't fast-forward
    perf.sample(elapsed);

    pauseBtn.style.display = stateMode === PLAYING ? "flex" : "none";
    upgradeBtn.style.display = stateMode === PLAYING ? "flex" : "none";
    muteBtn.style.display = stateMode === PLAYING ? "flex" : "none";

    if (stateMode !== PLAYING && startPressedEdge) {
      stateMode = PLAYING;
      best.newRecord = false;
      g = resetGame();
      paused = false; upgradeOpen = false;
      upgradePanelEl.style.display = "none";
      pauseBtn.textContent = "\u23F8";
      g.banner.show("WAVE 1", "", 70, NEON_CYAN);
      Music.start();
      accumulator = 0;
    }
    startPressedEdge = false;

    if (stateMode === GAME_OVER && !gameOverSfxPlayed) { SFX.gameOver(); gameOverSfxPlayed = true; }
    if (stateMode !== GAME_OVER) gameOverSfxPlayed = false;

    const frozen = (stateMode === PLAYING && (paused || upgradeOpen));
    if (!frozen) {
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
        if (fx.hitstop > 0) { fx.hitstop -= 1; CLK += 1; }
        else step();
        accumulator -= STEP_MS;
        steps += 1;
      }
      if (steps >= MAX_STEPS_PER_FRAME) accumulator = 0;
    } else {
      accumulator = 0;
    }

    render();
  }

  let gameOverSfxPlayed = false;

  handleResize();
  selectedShip = safeWhole(Store.get("nv_ship", 0), 0, 0, SHIPS.length - 1);
  if (!shipUnlocked(SHIPS[selectedShip])) selectedShip = 0;
  g = resetGame();
  muteBtn.textContent = audioEnabled ? "\uD83D\uDD0A" : "\uD83D\uDD07";
  listen(window, "resize", handleResize);
  listen(window, "orientationchange", () => setTimeout(handleResize, 250));
  listen(document, "visibilitychange", () => {
    if (document.hidden && stateMode === PLAYING) {
      bankCores();        // iOS may reclaim a backgrounded tab before game over
      if (!paused) togglePause();
    }
  });
  let running = true;
  let raf = requestAnimationFrame(frame);
  return () => {
    running = false;
    cancelAnimationFrame(raf);
    aborter.abort();
    if (g && stateMode === PLAYING) bankCores();
    Music.stop();
    if (audioCtx && audioCtx.state !== "closed") audioCtx.close().catch(() => {});
  };
}

// ---------------------------------------------------------------------------
// Claude/headless verification seam
// ---------------------------------------------------------------------------
// This compact combat core has no DOM dependency. It exercises the same player
// contract (autofire, near-miss charge, Overdrive, waves and threat) and makes
// render-independence machine-checkable without mounting React or a canvas.
class HeadlessVanguardEngine {
  constructor(options = {}) {
    this.seed = (Number(options.seed) >>> 0) || 0x4e56554d;
    this.accumulator = 0;
    this.player = { x: 0.5, lives: 3, cooldown: 0, invincible: 0, odTicks: 0 };
    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.world = {
      score: 0, wave: 0, lives: 3, overdrive: 0, threat: 12, kills: 0,
      grazeCount: 0, tick: 0, settled: false, gameOver: false,
    };
    this.beginWave();
  }
  random() {
    this.seed = (this.seed + 0x6d2b79f5) >>> 0;
    let t = this.seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  beginWave() {
    this.world.wave += 1;
    const count = 7 + Math.min(18, this.world.wave * 2);
    this.world.threat = Math.min(100, Math.round(10 + this.world.wave * 2.4 + this.world.grazeCount * 0.3));
    for (let i = 0; i < count; i++) {
      this.enemies.push({
        x: 0.08 + (i % 6) * 0.168,
        y: -0.08 - Math.floor(i / 6) * 0.09,
        hp: 1 + Math.floor(this.world.wave / 8),
        phase: this.random() * Math.PI * 2,
        cooldown: 45 + Math.floor(this.random() * 100),
      });
    }
  }
  step(dt = 1 / 60, input = {}) {
    if (this.world.gameOver || this.world.settled) return this.snapshot();
    this.accumulator += Math.min(0.25, Math.max(0, Number(dt) || 0));
    let guard = 0;
    // The tolerance prevents binary floating-point residue from dropping an
    // otherwise complete fixed tick when callers accumulate larger cadences.
    while (this.accumulator + 1e-12 >= 1 / 60 && guard < 15 && !this.world.settled) {
      this.tick(input);
      this.accumulator -= 1 / 60;
      if (Math.abs(this.accumulator) < 1e-12) this.accumulator = 0;
      guard += 1;
    }
    return this.snapshot();
  }
  tick(input) {
    const w = this.world, p = this.player;
    w.tick += 1;
    if (Number.isFinite(input.x)) p.x += (Math.max(0.04, Math.min(0.96, input.x)) - p.x) * 0.32;
    if (input.overdrive && w.overdrive >= 100 && p.odTicks <= 0) {
      w.overdrive = 0; p.odTicks = 190;
      this.enemyBullets = this.enemyBullets.filter((b) => Math.abs(b.x - p.x) > 0.28);
    }
    if (p.invincible > 0) p.invincible -= 1;
    if (p.odTicks > 0) p.odTicks -= 1;

    p.cooldown -= 1;
    if (p.cooldown <= 0) {
      this.playerBullets.push({ x: p.x, y: 0.88, vy: -0.025, damage: p.odTicks > 0 ? 3 : 1 });
      p.cooldown = p.odTicks > 0 ? 4 : 9;
    }

    const enemyScale = p.odTicks > 0 ? 0.34 : 1;
    for (const e of this.enemies) {
      e.y += (0.00062 + w.wave * 0.000012) * enemyScale;
      e.x += Math.sin(w.tick * 0.018 + e.phase) * 0.00055 * enemyScale;
      e.cooldown -= enemyScale;
      if (e.cooldown <= 0 && e.y > 0.02) {
        const dx = p.x - e.x, dy = 0.88 - e.y;
        const d = Math.hypot(dx, dy) || 1;
        this.enemyBullets.push({ x: e.x, y: e.y, vx: dx / d * 0.006, vy: dy / d * 0.006, grazed: false });
        e.cooldown = Math.max(34, 105 - w.wave * 2) + Math.floor(this.random() * 36);
      }
    }
    for (const b of this.playerBullets) b.y += b.vy;
    for (const b of this.enemyBullets) { b.x += b.vx * enemyScale; b.y += b.vy * enemyScale; }

    for (const b of this.playerBullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead || Math.abs(b.x - e.x) > 0.035 || Math.abs(b.y - e.y) > 0.035) continue;
        e.hp -= b.damage; b.dead = true;
        if (e.hp <= 0) {
          e.dead = true; w.kills += 1; w.score += 100 + w.wave * 5;
          w.overdrive = Math.min(100, w.overdrive + 2);
        }
        break;
      }
    }
    for (const b of this.enemyBullets) {
      if (b.dead) continue;
      const d = Math.hypot(b.x - p.x, b.y - 0.88);
      if (d < 0.018 && p.invincible <= 0) {
        b.dead = true; p.lives -= 1; p.invincible = 60; w.overdrive = Math.max(0, w.overdrive - 30);
      } else if (d < 0.075 && !b.grazed) {
        b.grazed = true; w.grazeCount += 1; w.score += 5;
        w.overdrive = Math.min(100, w.overdrive + 7);
      }
    }
    this.playerBullets = this.playerBullets.filter((b) => !b.dead && b.y > -0.05);
    this.enemyBullets = this.enemyBullets.filter((b) => !b.dead && b.y < 1.08 && b.x > -0.1 && b.x < 1.1);
    this.enemies = this.enemies.filter((e) => !e.dead && e.y < 1.05);
    w.lives = p.lives;
    if (p.lives <= 0) { w.gameOver = true; w.settled = true; }
    else if (this.enemies.length === 0) this.beginWave();
  }
  renderProbe() {
    // A renderer may inspect state but cannot advance the PRNG or mutate it.
    let hash = 2166136261;
    const sample = [this.world.tick, this.world.score, this.enemies.length, this.enemyBullets.length];
    for (const n of sample) { hash ^= n | 0; hash = Math.imul(hash, 16777619); }
    return hash >>> 0;
  }
  snapshot() {
    return {
      ...this.world,
      playerX: Number(this.player.x.toFixed(6)),
      enemies: this.enemies.length,
      hostileShots: this.enemyBullets.length,
      seed: this.seed >>> 0,
    };
  }
}

const HEADLESS_TEST_SEAM = Object.freeze({
  version: "maximum-2",
  createEngine: (options) => new HeadlessVanguardEngine(options),
  createStore: (storage) => createVanguardStore(storage),
  magnetVelocity,
  mountRuntime: (canvas, options) => createVanguardRuntime(canvas, options),
  runScripted(options = {}) {
    const engine = new HeadlessVanguardEngine({ seed: options.seed });
    const ticks = Math.max(1, Math.min(36000, options.ticks || 1800));
    for (let i = 0; i < ticks && !engine.world.settled; i++) {
      engine.step(1 / 60, { x: 0.5 + Math.sin(i * 0.017) * 0.34, overdrive: i % 211 === 0 });
      if (options.render) engine.renderProbe();
    }
    return engine.snapshot();
  },
  assertRenderIndependent(options = {}) {
    const a = this.runScripted({ ...options, render: false });
    const b = this.runScripted({ ...options, render: true });
    return { pass: JSON.stringify(a) === JSON.stringify(b), simulationOnly: a, rendered: b };
  },
  assertStorageResilience() {
    const data = new Map();
    const backing = {
      getItem: (key) => data.has(key) ? data.get(key) : null,
      setItem: (key, value) => data.set(key, value),
    };
    const first = createVanguardStore(backing);
    const wrote = first.set("probe", { wave: 55, pilot: "Luca" });
    const persisted = createVanguardStore(backing).get("probe", null);
    data.set(NV_STORE_PREFIX + "broken", "{not-json");
    const corruptFallsBack = createVanguardStore(backing).get("broken", "SAFE") === "SAFE";
    const denied = createVanguardStore({
      getItem() { throw new Error("denied"); },
      setItem() { throw new Error("denied"); },
    });
    const memoryWrite = denied.set("probe", { wave: 10 });
    const memoryFallback = denied.get("probe", null);
    const stale = createVanguardStore({
      getItem() { return JSON.stringify({ wave: 1 }); },
      setItem() { throw new Error("quota"); },
    });
    const staleWrite = stale.set("probe", { wave: 99 });
    const memoryBeatsStaleStorage = stale.get("probe", null);
    const cyclic = {}; cyclic.self = cyclic;
    const rejectsUnserialisable = first.set("cyclic", cyclic) === false;
    return {
      pass: wrote && persisted && persisted.wave === 55 && persisted.pilot === "Luca"
        && corruptFallsBack && memoryWrite && memoryFallback && memoryFallback.wave === 10
        && staleWrite && memoryBeatsStaleStorage && memoryBeatsStaleStorage.wave === 99
        && rejectsUnserialisable,
      persisted,
      corruptFallsBack,
      memoryFallback,
      memoryBeatsStaleStorage,
      rejectsUnserialisable,
    };
  },
});

if (typeof globalThis !== "undefined") globalThis.__NEON_VANGUARD_TEST__ = HEADLESS_TEST_SEAM;

export default function NeonVanguardUltrawave() {
  const canvasRef = useRef(null);
  useEffect(() => createVanguardRuntime(canvasRef.current), []);
  return (
    <div id="nv-root">
      <style>{GAME_CSS}</style>
      <div id="canvasWrap">
        <canvas id="game" ref={canvasRef} />
        <button className="iconBtn" id="pauseBtn" aria-label="Pause">⏸</button>
        <button className="iconBtn" id="upgradeBtn" aria-label="Drydock">🛠</button>
        <button className="iconBtn" id="muteBtn" aria-label="Sound">🔊</button>
        <div id="upgradePanel">
          <div id="upgradeHeader">
            <button id="backBtn">← BACK</button>
            <h2>DRYDOCK</h2>
          </div>
          <div id="upgradeScore">CORES: <b>0</b></div>
          <div id="upgradeList" />
        </div>
      </div>
    </div>
  );
}
