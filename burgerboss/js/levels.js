/* Burger Boss — level data. A small builder API assembles tilemaps + entity
   placements. World 1 is hand-authored; worlds 2-4 use a seeded, fair
   generator (hand-tuned as the critic loop reaches each world). */
(function () {
  "use strict";
  const BB = window.BB;
  const H = 15; // tiles tall (240/16)

  function Grid(w) {
    this.w = w; this.h = H;
    this.cells = [];
    for (let r = 0; r < H; r++) this.cells.push(new Array(w).fill(" "));
    this.ents = [];
    this.spawn = { c: 3, r: 11 };
    this.goal = { c: w - 4, r: 11 };
  }
  Grid.prototype.set = function (c, r, ch) {
    if (c < 0 || c >= this.w || r < 0 || r >= this.h) return;
    this.cells[r][c] = ch;
  };
  Grid.prototype.ground = function (c0, c1, topRow) {
    for (let c = c0; c <= c1; c++) for (let r = topRow; r < H; r++) this.set(c, r, "#");
  };
  Grid.prototype.solid = function (c, r, len) { for (let i = 0; i < len; i++) this.set(c + i, r, "#"); };
  Grid.prototype.block = function (c, r, w, h) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.set(c + x, r + y, "#");
  };
  Grid.prototype.plat = function (c, r, len) { for (let i = 0; i < len; i++) this.set(c + i, r, "="); };
  // hazard pool: fills the floor band (rows 12..14) with deadly '^' — jump over it
  Grid.prototype.haz = function (c, len) { for (let i = 0; i < len; i++) for (let r = 12; r < H; r++) this.set(c + i, r, "^"); };
  Grid.prototype.enemy = function (kind, c, r) { this.ents.push({ kind, c, r }); };
  Grid.prototype.pickup = function (c, r) { this.ents.push({ kind: "pickup", c, r }); };
  Grid.prototype.setSpawn = function (c, r) { this.spawn = { c, r }; };
  Grid.prototype.setGoal = function (c, r) { this.goal = { c, r }; };

  // ---------------- World 1 (hand-authored) ----------------
  function W1_1() {
    const g = new Grid(108);
    g.ground(0, 16, 12);
    g.setSpawn(3, 11);
    g.enemy("ketchup", 11, 11);
    // small stair up
    g.solid(18, 11, 3); g.solid(21, 10, 3);
    // gap
    g.ground(28, 40, 12);
    g.enemy("ketchup", 33, 11);
    g.plat(24, 9, 3); // floating ledge over gap
    g.pickup(25, 8);
    // goo hazard pool
    g.ground(44, 60, 12);
    g.haz(50, 3);
    g.enemy("mustard", 46, 11);
    g.plat(50, 9, 3); // reachable bridge over the relish-goo
    // ascending platforms across a pit
    g.ground(64, 108, 12);
    g.plat(60, 10, 2);
    g.enemy("pickle", 70, 11);
    g.plat(74, 9, 3);
    g.plat(80, 8, 3);
    g.enemy("ketchup", 86, 11);
    g.solid(90, 11, 2); g.solid(92, 10, 2); g.solid(94, 9, 2);
    g.pickup(93, 8);
    g.enemy("pickle", 98, 11);
    g.setGoal(104, 11);
    return g;
  }
  function W1_2() {
    const g = new Grid(120);
    g.ground(0, 10, 12);
    g.setSpawn(3, 11);
    g.enemy("mustard", 8, 11);
    // pit with platforms
    g.plat(13, 11, 3);
    g.plat(18, 9, 3);
    g.plat(23, 11, 3);
    g.ground(28, 44, 12);
    g.enemy("ketchup", 32, 11);
    g.enemy("pickle", 38, 11);
    g.haz(48, 4); g.ground(45, 47, 12); g.ground(52, 70, 12);
    g.plat(48, 10, 4); // one wide, low bridge across the grease (fair for world 1)
    g.pickup(49, 9);
    g.enemy("mustard", 60, 11);
    // stepped climb
    g.solid(72, 11, 2); g.solid(74, 10, 2); g.solid(76, 9, 2); g.solid(78, 8, 2);
    g.ground(80, 120, 12);
    g.enemy("pickle", 86, 11);
    g.enemy("ketchup", 92, 11);
    g.plat(96, 9, 4);
    g.enemy("mustard", 104, 11);
    g.haz(110, 3); g.ground(107, 109, 12); g.ground(113, 120, 12);
    g.setGoal(117, 11);
    return g;
  }
  function W1_3() {
    const g = new Grid(128);
    g.ground(0, 14, 12);
    g.setSpawn(3, 11);
    g.enemy("ketchup", 9, 11);
    g.enemy("pickle", 12, 11);
    g.plat(16, 10, 3); g.plat(21, 8, 3); g.plat(26, 6, 3);
    g.pickup(27, 5);
    g.ground(32, 50, 12);
    g.enemy("mustard", 38, 11);
    g.enemy("mustard", 44, 11);
    g.haz(52, 8); g.ground(50, 51, 12); g.ground(60, 128, 12);
    g.plat(53, 9, 2); g.plat(56, 7, 2);
    g.enemy("pickle", 66, 11);
    g.solid(70, 11, 1); g.solid(72, 10, 1); g.solid(74, 9, 1); g.solid(76, 8, 1);
    g.plat(80, 7, 4);
    g.enemy("ketchup", 84, 6);
    g.pickup(88, 6);
    g.enemy("pickle", 96, 11);
    g.enemy("mustard", 102, 11);
    g.enemy("ketchup", 108, 11);
    // climactic gauntlet before the exit (1-3 should peak, not plateau)
    g.plat(112, 9, 3);
    g.enemy("mustard", 113, 8);
    g.haz(118, 2);
    g.enemy("pickle", 116, 11);
    g.enemy("ketchup", 121, 11);
    g.setGoal(126, 11);
    return g;
  }
  function bossArena(world) {
    const g = new Grid(30);
    g.ground(0, 30, 12);
    g.setSpawn(3, 11);
    // side pillars
    g.block(0, 6, 1, 6);
    g.block(29, 6, 1, 6);
    // a couple of ledges to dodge blobs
    g.plat(6, 9, 3);
    g.plat(21, 9, 3);
    g.ents.push({ kind: "boss", c: 22, r: 8, world });
    g.setGoal(-99, -99); // goal appears after boss dies
    g.isBoss = true;
    g.world = world;
    return g;
  }

  // ---------------- Generator for worlds 2-4 ----------------
  // Chunk-based: every gap is jumpable and every platform reachable BY
  // CONSTRUCTION, so all generated stages are completable. Difficulty ramps
  // with world+stage; World 3 (ice) uses tighter gaps to stay fair on slick footing.
  function genLevel(world, sub) {
    const rng = BB.makeRNG(world * 1000 + sub * 37 + 7);
    const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
    const chance = (p) => rng() < p;
    const roster = {
      2: ["fry", "egg", "pickle", "chicken", "mustard"],
      3: ["pickle", "egg", "chicken", "ketchup"],
      4: ["chilli", "chicken", "mustard", "fry"],
    }[world];
    const pick = () => roster[ri(0, roster.length - 1)];
    const diff = (world - 2) + (sub - 1) * 0.34;      // ~0 (2-1) .. ~2.7 (4-3)
    const maxGap = world === 3 ? 3 : Math.min(4, 2 + Math.floor(diff)); // ice = tighter
    const TOP = 12;
    const len = 104 + world * 6 + sub * 10;
    const g = new Grid(len);

    // safe start pad — keep the opening gentle: no fast fry right on the spawn ledge,
    // and only introduce a lone starter enemy once the world has ramped a little.
    g.ground(0, 13, TOP);
    g.setSpawn(3, 11);
    // The opening never gets a chaser (chicken/chilli) or the fast fry right on the player —
    // only a slow patroller, and only once the world has ramped a little.
    const CHASERS = { chicken: 1, chilli: 1 };
    const tame = () => { const t = roster.filter((k) => !CHASERS[k] && k !== "fry"); const pool = t.length ? t : roster; return pool[ri(0, pool.length - 1)]; };
    if (diff > 0.8) g.enemy(tame(), 11, 11);
    let c = 14, last = "", sinceP = 0;

    function enemiesOn(c0, c1, n) {
      for (let i = 0; i < n; i++) g.enemy(pick(), ri(c0 + 1, c1 - 1), 11);
    }

    // --- chunk vocabulary (each lays its own ground, returns new c) ---
    function flat() {
      const L = ri(7, 11); g.ground(c, c + L - 1, TOP);
      // first chunk is a true warm-up: at most one TAME enemy; density then ramps with diff
      if (ci === 0) { if (diff > 1.2) g.enemy(tame(), ri(c + 3, c + L - 2), 11); }
      else enemiesOn(c, c + L, 1 + (chance(0.15 + diff * 0.14) ? 1 : 0));
      if (chance(0.3)) g.plat(c + ri(1, 3), ri(9, 10), ri(2, 3)); // reachable rows only
      return c + L;
    }
    function gap() {
      const pre = ri(2, 3); g.ground(c, c + pre - 1, TOP); let x = c + pre;
      const gw = ri(2, maxGap);
      if (gw >= 3 || chance(0.4)) g.plat(x, ri(9, 10), gw);        // bridge for wide gaps
      if (world === 4 && chance(0.5)) g.haz(x, gw);                // lava pit
      x += gw;
      const post = ri(6, 9); g.ground(x, x + post - 1, TOP);
      if (chance(0.45)) g.enemy(pick(), ri(x + 2, x + post - 2), 11); // don't crowd a landing
      return x + post;
    }
    function stairs() {
      const L = ri(9, 12); g.ground(c, c + L - 1, TOP);
      const up = ri(3, 4);
      for (let i = 0; i < up; i++) g.solid(c + 2 + i, 11 - i, 1);   // ascend
      for (let i = 0; i < 2; i++) g.solid(c + 2 + up + i, 11 - up + 1, 1);
      g.enemy(pick(), c + L - 3, 11);
      if (chance(0.5)) g.pickup(c + 3, 11 - up), (sinceP = 0);
      return c + L;
    }
    function floats() {
      const pre = ri(2, 3); g.ground(c, c + pre - 1, TOP); let x = c + pre;
      const n = ri(2, 3), step = 4; // tight spacing so every hop is reachable
      let pr = ri(9, 10);           // first platform reachable from ground (<=3 up)
      const pitStart = x;
      for (let i = 0; i < n; i++) {
        const pl = ri(2, 3); g.plat(x, pr, pl);
        if (i === 1) { g.pickup(x, pr - 1); sinceP = 0; }
        x += step; pr = Math.max(8, Math.min(10, pr + ri(-1, 1))); // stay in reachable band
      }
      if (world === 4 && chance(0.5)) g.haz(pitStart, x - pitStart);
      const post = ri(6, 8); g.ground(x, x + post - 1, TOP);
      if (chance(0.4)) g.enemy(pick(), ri(x + 2, x + post - 2), 11); // landing after the hops stays clearer
      return x + post;
    }
    function choke() {
      const pre = ri(4, 5); g.ground(c, c + pre - 1, TOP);
      g.pickup(c + 1, 9); sinceP = 0;
      const L = ri(4, 6); g.ground(c + pre, c + pre + L - 1, TOP);
      g.enemy(world === 4 ? "chilli" : "mustard", c + pre + ri(1, L - 2), 11);
      if (world !== 3 && chance(0.4)) g.haz(c + pre + ri(1, L - 2), 2);
      return c + pre + L;
    }
    const chunks = [flat, gap, stairs, floats, choke];

    let ci = 0;
    while (c < len - 16) {
      // weight: more gaps/floats as difficulty rises; avoid repeating the same chunk
      let choice;
      if (ci === 0) choice = flat; // always warm up — never front-load the skill gate
      else {
        const r = rng();
        if (r < 0.26) choice = flat;
        else if (r < 0.48 + diff * 0.04) choice = gap;
        else if (r < 0.66) choice = floats;
        else if (r < 0.84) choice = stairs;
        else choice = choke;
        // ease the opening: no precise-hop pits or chokes in the first two chunks
        if (ci < 2 && (choice === floats || choice === choke)) choice = gap;
        if (choice.name === last && choice !== flat) choice = flat; // no immediate repeats
      }
      last = choice.name;
      c = choice();
      if (++sinceP >= 3) { g.pickup(c - ri(3, 6), 9); sinceP = 0; } // steady tomato supply
      ci++;
    }

    // Cap aggressive CLUSTERS so no stage becomes a wall of spitters/chasers. Runs AFTER
    // generation (only remaps some enemy types), so it never disturbs the level geometry or
    // its provable solvability — it just downgrades the surplus aggressors to harmless patrollers.
    const CAP = { mustard: 3, chicken: 3, chilli: 4, fry: 3, pickle: 4 };
    const SWAP = { mustard: "ketchup", chicken: "egg", chilli: "mustard", fry: "egg", pickle: "ketchup" };
    const seen = {};
    for (const e of g.ents) {
      if (e.kind === "pickup" || e.kind === "boss") continue;
      seen[e.kind] = (seen[e.kind] || 0) + 1;
      let guard = 0;
      while (CAP[e.kind] && seen[e.kind] > CAP[e.kind] && SWAP[e.kind] && guard++ < 4) {
        seen[e.kind]--;                 // undo the over-cap tally for the type we're leaving
        e.kind = SWAP[e.kind];
        seen[e.kind] = (seen[e.kind] || 0) + 1;
      }
    }

    // end pad + goal
    g.ground(c, len - 1, TOP);
    g.pickup(len - 8, 11);
    g.setGoal(len - 4, 11);
    return g;
  }

  // ---------------- Level registry ----------------
  const LIST = [];
  function add(world, sub, name, music, builder, boss) {
    LIST.push({ world, sub, name, music, builder, boss: !!boss });
  }

  // World 1
  add(1, 1, "1-1", "world1", W1_1);
  add(1, 2, "1-2", "world1", W1_2);
  add(1, 3, "1-3", "world1", W1_3);
  add(1, 4, "1-BOSS", "boss", () => bossArena(1), true);
  // Worlds 2-4 (generated for now)
  for (let w = 2; w <= 4; w++) {
    for (let s = 1; s <= 3; s++) add(w, s, w + "-" + s, "world" + w, () => genLevel(w, s));
    add(w, 4, w + "-BOSS", "boss", ((ww) => () => bossArena(ww))(w), true);
  }

  BB.LEVELS = LIST;
  BB.buildLevelData = (i) => LIST[i].builder();

  // ---------------- Sandbox arena (dev/testing) ----------------
  // A wide flat stage with a couple of ledges + a small staircase, so any enemy can be
  // spawned and observed without playing through the game. Not part of the level list.
  BB.sandboxDesc = function (world) {
    world = ((((world || 1) - 1) % 4) + 4) % 4 + 1; // wrap into 1..4
    return {
      world, name: "SANDBOX", music: "world" + world, boss: false,
      builder() {
        const g = new Grid(52);
        g.ground(0, 51, 12);          // full floor — no pits, so you never die to a gap
        g.setSpawn(6, 11);
        g.plat(15, 8, 5);             // a floating ledge
        g.plat(27, 9, 4);             // a second, lower ledge
        g.solid(38, 11, 2); g.solid(40, 10, 2); g.solid(42, 9, 2); // a little staircase
        g.setGoal(50, 11);            // present but unused in sandbox
        return g;
      },
    };
  };
})();
