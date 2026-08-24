/* Burger Boss — bootstrap, run state (BB.Game), and the locked 60Hz loop. */
(function () {
  "use strict";
  const BB = window.BB;
  const ctx = BB.ctx;

  // ---- persistent run state ----
  BB.Game = {
    score: 0,
    lives: BB.CFG.START_LIVES,
    tomatoesDisplay: 0,
    carryTomatoes: 0,
    startRun() {
      this.score = 0;
      this.lives = BB.CFG.START_LIVES;
      this.carryTomatoes = 0;
      this.tomatoesDisplay = 0;
    },
    softReset() {
      this.score = 0;
      this.lives = BB.CFG.START_LIVES;
      this.carryTomatoes = 0;
      this.tomatoesDisplay = 0;
    },
    addScore(a) {
      const before = this.score;
      this.score += a | 0;
      // simple extra life every 20000
      if (Math.floor(this.score / 20000) > Math.floor(before / 20000)) {
        this.lives++;
        BB.sfx("oneup");
      }
    },
  };

  // ---- score / boss events (registered once) ----
  BB.on("score", (d) => {
    BB.Game.addScore(d.amount);
    if (d.x != null) BB.FX.popup(d.x, d.y - 4, "" + d.amount, "#ffe14d");
  });
  BB.on("bossdefeated", () => {
    BB.Game.addScore(3000);
  });

  // ---- boot overlay handling ----
  const boot = document.getElementById("boot");
  const startbtn = document.getElementById("startbtn");
  let booted = false;
  function doBoot() {
    if (booted) return;
    booted = true;
    boot.classList.add("hide");
    BB.SM.change("title");
  }
  startbtn.addEventListener("click", doBoot);
  boot.addEventListener("click", doBoot);
  window.addEventListener("keydown", (e) => {
    if (!booted && (e.code === "Enter" || e.code === "Space" || e.code === "KeyZ")) doBoot();
  });

  // ---- fixed-timestep loop (locked 60Hz update, render per rAF) ----
  const STEP = 1 / 60;
  let acc = 0;
  let last = performance.now();
  let fpsFrames = 0, fpsTime = 0;
  BB.fps = 60;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25; // avoid spiral of death after tab-out
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      BB.SM.step();
      acc -= STEP;
      steps++;
    }
    // render
    ctx.imageSmoothingEnabled = false;
    BB.SM.draw(ctx);

    // fps meter (debug, off by default)
    fpsFrames++; fpsTime += dt;
    if (fpsTime >= 0.5) { BB.fps = Math.round(fpsFrames / fpsTime); fpsFrames = 0; fpsTime = 0; }
    if (BB.showFps) BB.text(ctx, "" + BB.fps, 2, BB.H - 10, "#0f0", 1);
  }
  requestAnimationFrame(frame);

  // expose a headless-ish hook for automated critics
  BB.debugStart = function (index) {
    doBoot();
    BB.Game.startRun();
    BB.SM.change("play", { index: index || 0 });
  };
})();
