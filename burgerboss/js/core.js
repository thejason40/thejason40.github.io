/* Burger Boss — core: namespace, config, math, RNG, canvas scaling.
   Everything hangs off window.BB so the game runs from file:// or any host. */
(function () {
  "use strict";
  const BB = (window.BB = window.BB || {});

  // ---- Internal resolution: faithful NES frame (16x15 tiles @16px) ----
  BB.W = 256;
  BB.H = 240;
  BB.TILE = 16;

  // ---- Physics / feel (px per 1/60s step). Tuned, not lifted. ----
  // These are the knobs the feel-critic hammers on.
  BB.CFG = {
    DT: 1 / 60,

    // horizontal run
    RUN_ACCEL: 0.33,       // ground accel toward target speed
    AIR_ACCEL: 0.26,       // slightly less control in air
    MAX_RUN: 2.05,         // walk/run cap
    RUN_BOOST: 2.95,       // top speed when momentum built (held long)
    BOOST_TIME: 42,        // frames of holding before boost speed unlocks
    GROUND_FRICTION: 0.30, // decel when no input, grounded
    AIR_FRICTION: 0.06,    // tiny air drag when no input
    SKID_DECEL: 0.55,      // decel when pressing opposite to velocity (skid)
    TURN_PIVOT: 0.5,       // min speed to show skid dust

    // vertical
    GRAVITY: 0.46,
    FALL_MULT: 1.12,       // heavier gravity while descending (snappier landings)
    JUMP_VEL: 7.7,         // initial jump impulse (upward)
    JUMP_CUT: 0.42,        // vy *= this on early release (variable height)
    APEX_THRESH: 1.15,     // |vy| under this = "apex", floatier gravity
    APEX_GRAV: 0.72,       // gravity multiplier at apex (hang time, trimmed)
    APEX_ACCEL: 1.18,      // extra horiz control at apex
    MAX_FALL: 9.2,
    FAST_FALL: 11.0,       // holding down while airborne

    // signature move: air patty-flip pogo
    POGO_VEL: 7.0,         // upward bounce on a successful flip-stomp
    FLIP_TIME: 16,         // active frames of an air flip
    FLIP_COOLDOWN: 3,

    // assists
    COYOTE: 8,             // frames of coyote time after leaving ground
    JUMP_BUFFER: 7,        // frames a jump press is remembered

    // combat
    SPATULA_TIME: 12,      // active frames of a swing
    SPATULA_COOLDOWN: 6,
    SPATULA_REACH: 15,     // px in front
    SPATULA_H: 16,
    SPATULA_KB: 2.4,       // knockback imparted
    THROW_COOLDOWN: 16,
    TOMATO_VX: 3.4,
    TOMATO_VY: -2.2,       // slight lob
    TOMATO_GRAV: 0.16,
    TOMATO_START: 5,       // tomatoes granted per pickup
    HITSTOP_SPATULA: 4,    // frames of freeze on a solid hit
    HITSTOP_TOMATO: 6,

    // damage / state
    INVULN: 90,            // i-frames after respawn
    START_LIVES: 3,
  };

  // ---- Colors used by engine chrome (world palettes live in palette.js) ----
  BB.INK = "#0d0a16";

  // ---- Math ----
  const M = (BB.M = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    sign: (v) => (v < 0 ? -1 : v > 0 ? 1 : 0),
    approach: (v, target, step) => {
      if (v < target) return Math.min(v + step, target);
      if (v > target) return Math.max(v - step, target);
      return v;
    },
    aabb: (a, b) =>
      a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
    rectsOverlap: (ax, ay, aw, ah, bx, by, bw, bh) =>
      ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by,
  });

  // ---- Deterministic RNG (mulberry32) for attract-mode demos ----
  BB.makeRNG = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  BB.rng = BB.makeRNG(1234567);
  BB.rand = (a, b) => a + (b - a) * BB.rng();
  BB.randi = (a, b) => Math.floor(BB.rand(a, b + 1));

  // ---- Canvas + integer scaling ----
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = false;
  BB.canvas = canvas;
  BB.ctx = ctx;

  const wrap = document.getElementById("screen-wrap");
  function fit() {
    const pad = 24;
    const availW = window.innerWidth - pad;
    const availH = window.innerHeight - pad;
    // keep 256:240 aspect, maximize
    const aspect = BB.W / BB.H;
    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }
    wrap.style.width = Math.floor(w) + "px";
    wrap.style.height = Math.floor(h) + "px";
  }
  BB.fit = fit;
  window.addEventListener("resize", fit);
  fit();

  // ---- Simple global event bus ----
  const listeners = {};
  BB.on = (ev, fn) => ((listeners[ev] = listeners[ev] || []).push(fn));
  BB.emit = (ev, data) => (listeners[ev] || []).forEach((fn) => fn(data));

  // Detect touch/coarse pointer for on-screen controls
  BB.isTouch =
    window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  if (BB.isTouch) document.body.classList.add("touch");
})();
