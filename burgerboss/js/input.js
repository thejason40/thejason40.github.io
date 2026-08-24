/* Burger Boss — input: keyboard + touch, mapped to abstract actions.
   Actions: left, right, up, down, jump, attack, throw, start, pause.
   Exposes edge detection (pressed / released this frame). */
(function () {
  "use strict";
  const BB = window.BB;

  const ACTIONS = ["left", "right", "up", "down", "jump", "attack", "throw", "start", "pause"];
  const down = {}; // currently held (real input)
  const prev = {}; // held last frame
  ACTIONS.forEach((a) => ((down[a] = false), (prev[a] = false)));

  // key -> action
  const KEYMAP = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up",
    ArrowDown: "down", KeyS: "down",
    KeyZ: "jump", Space: "jump", KeyK: "jump", KeyW: "jump", // W = jump (WASD scheme)
    KeyX: "attack", KeyJ: "attack",
    KeyC: "throw", KeyL: "throw",
    Enter: "start",
    KeyP: "pause", // (Esc is left unmapped so it natively EXITS fullscreen without also pausing)
  };

  // When attract/demo is driving, `override` holds a synthetic held-state.
  let override = null; // null = real input; else object of held bools
  BB.setInputOverride = (o) => (override = o);
  BB.clearInputOverride = () => (override = null);

  window.addEventListener(
    "keydown",
    (e) => {
      const a = KEYMAP[e.code];
      if (a) {
        down[a] = true;
        e.preventDefault();
        BB.emit("anykey");
      }
    },
    { passive: false }
  );
  window.addEventListener("keyup", (e) => {
    const a = KEYMAP[e.code];
    if (a) {
      down[a] = false;
      e.preventDefault();
    }
  });
  // Losing focus should release everything (avoids stuck-run).
  window.addEventListener("blur", () => ACTIONS.forEach((a) => (down[a] = false)));

  // ---- Touch buttons ----
  function bindTouch() {
    const btns = document.querySelectorAll(".tbtn");
    btns.forEach((el) => {
      const a = el.getAttribute("data-btn");
      const set = (v) => {
        down[a] = v;
        el.classList.toggle("on", v);
        if (v) BB.emit("anykey");
      };
      el.addEventListener("touchstart", (e) => { e.preventDefault(); set(true); }, { passive: false });
      el.addEventListener("touchend", (e) => { e.preventDefault(); set(false); }, { passive: false });
      el.addEventListener("touchcancel", (e) => { e.preventDefault(); set(false); }, { passive: false });
      // pointer fallback (desktop testing of touch UI)
      el.addEventListener("pointerdown", (e) => { e.preventDefault(); set(true); });
      el.addEventListener("pointerup", (e) => { e.preventDefault(); set(false); });
      el.addEventListener("pointerleave", () => set(false));
    });
  }
  bindTouch();

  // Any tap on the game canvas counts as "start"/"anykey" for menus on mobile.
  BB.canvas.addEventListener("pointerdown", () => BB.emit("anykey"));

  // ---- Mouse (desktop alternate: left click = spatula, right click = throw tomato) ----
  // Bound to the whole game area so the CRT / scanline overlays don't swallow the click.
  const mouseArea = document.getElementById("screen-wrap") || BB.canvas;
  mouseArea.addEventListener("mousedown", (e) => {
    if (e.button === 0) down.attack = true;
    else if (e.button === 2) { down.throw = true; e.preventDefault(); }
    else return;
    BB.emit("anykey");
  });
  // release anywhere (you might drag off the canvas before letting go)
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) down.attack = false;
    else if (e.button === 2) down.throw = false;
  });
  // stop the browser context menu so right-click is usable in-game
  mouseArea.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---- Fullscreen toggle: F enters/exits; Esc also exits (native browser behaviour) ----
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  function toggleFullscreen() {
    const t = document.getElementById("cabinet") || document.documentElement;
    try {
      let r;
      if (fsElement()) r = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else r = (t.requestFullscreen || t.webkitRequestFullscreen).call(t);
      if (r && r.catch) r.catch(() => {});
    } catch (err) {}
  }
  window.addEventListener("keydown", (e) => {
    // don't hijack F while typing high-score initials
    if (e.code === "KeyF" && !e.repeat && !(BB.SM && BB.SM.curName === "nameentry")) {
      e.preventDefault();
      toggleFullscreen();
    }
  });
  // re-fit the canvas when fullscreen turns on/off
  const refit = () => BB.fit && BB.fit();
  document.addEventListener("fullscreenchange", refit);
  document.addEventListener("webkitfullscreenchange", refit);

  // ---- Frame API ----
  // Snapshot at start of each update; call BB.input.begin() then read.
  const state = {};
  ACTIONS.forEach((a) => (state[a] = false));

  BB.input = {
    begin() {
      const src = override || down;
      for (const a of ACTIONS) {
        prev[a] = state[a];
        state[a] = !!src[a];
      }
    },
    held: (a) => state[a],
    pressed: (a) => state[a] && !prev[a], // rising edge
    released: (a) => !state[a] && prev[a],
    // raw (for demo recorder)
    _raw: () => {
      const o = {};
      for (const a of ACTIONS) o[a] = down[a];
      return o;
    },
    ACTIONS,
  };
})();
