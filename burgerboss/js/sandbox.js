/* Burger Boss — SANDBOX / testing mode.
   A flat arena where you spawn any enemy on demand and watch its movement/attacks,
   without playing through the game. Unlock by typing the code 0 1 0 1 0 1 anywhere in
   the game (or call BB.sandbox() from the console).
   Keys in sandbox:  1-7 spawn foes · Q clear · E world · G god · T tomatoes ·
                     B boss · R reset · H hide help · 0 / M exit to menu. */
(function () {
  "use strict";
  const BB = window.BB;
  const SM = BB.SM, W = BB.W, HH = BB.H, T = BB.TILE;

  const SPAWN = ["ketchup", "mustard", "pickle", "chicken", "chilli", "fry", "egg"];
  const NICE = { ketchup: "KETCHUP", mustard: "MUSTARD", pickle: "PICKLE", chicken: "CHICKEN", chilli: "CHILLI", fry: "FRY", egg: "EGG" };

  SM.add("sandbox", {
    world: 1, god: true, showHelp: true, msg: "", msgT: 0, paused: false,
    enter(arg) {
      if (arg && arg.world) this.world = arg.world;
      this.build();
    },
    build() {
      this.level = BB.Level(BB.sandboxDesc(this.world));
      BB.currentLevel = this.level;
      BB.FX.reset();
      this.level.player.tomatoes = 9;
      this.paused = false;
      BB.music.play(this.level.music);
      this.flash("SANDBOX WORLD " + this.world);
    },
    flash(m) { this.msg = m; this.msgT = 100; },

    spawn(kind) {
      const lv = this.level, p = lv.player, def = BB.ENEMY_TYPES[kind];
      if (!def) return;
      const face = p.face || 1;                        // spawn a little ahead of the chef, facing back
      const e = BB.Enemy(kind, p.x + face * 40, p.y + p.h - def.h - 2);
      e.face = -face;
      lv.enemies.push(e);
      this.flash("SPAWN " + (NICE[kind] || kind));
    },
    boss() {
      const lv = this.level;
      lv.boss = BB.Boss(this.world, lv.player.x + 90, 6 * T);
      this.flash("BOSS W" + this.world);
    },
    clearAll() {
      const lv = this.level;
      lv.enemies.length = 0; lv.projectiles.length = 0; lv.eprojectiles.length = 0; lv.boss = null;
      BB.FX.reset();
      this.flash("CLEARED");
    },

    update() {
      if (BB.input.pressed("pause")) { this.paused = !this.paused; BB.sfx("pause"); }
      if (this.paused) return;
      const lv = this.level, p = lv.player;
      p._god = this.god;
      if (this.god) p.invuln = Math.max(p.invuln, 10);   // stay unkillable so you can observe
      lv.update();
      BB.Game.tomatoesDisplay = p.tomatoes;
      if (lv.status === "died") lv.respawnAtCheckpoint();  // never game-over here
      lv.status = "playing";                                // ignore the goal — sandbox never ends
      if (this.msgT > 0) this.msgT--;
    },

    draw(ctx) {
      this.level.draw(ctx);
      BB.drawHUD(ctx, BB.Game, this.level);
      BB.text(ctx, "SANDBOX", 4, 4, "#ff8a80", 1);
      if (this.god) BB.text(ctx, "GOD", W - 22, 4, "#5fd47a", 1);
      if (this.msgT > 0) BB.textCentered(ctx, this.msg, W / 2, 46, "#ffffff", 1, { outline: "#000" });
      if (this.showHelp) {
        ctx.fillStyle = "rgba(6,4,14,0.76)"; ctx.fillRect(0, HH - 32, W, 32);
        ctx.fillStyle = "#2a2044"; ctx.fillRect(0, HH - 32, W, 1);
        BB.text(ctx, "1KET 2MUS 3PIK 4CHK 5CHL 6FRY 7EGG", 4, HH - 28, "#ffe14d", 1);
        BB.text(ctx, "Q CLEAR E WORLD G GOD T TOM B BOSS", 4, HH - 19, "#9fe8ff", 1);
        BB.text(ctx, "R RESET  H HELP  0 OR M EXIT", 4, HH - 10, "#8fbfe0", 1);
      } else {
        BB.text(ctx, "H HELP", 4, HH - 10, "#8a86a8", 1);
      }
      if (this.paused) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, W, HH);
        BB.textCentered(ctx, "PAUSE", W / 2, 108, "#fff", 2, { outline: "#000" });
        BB.textCentered(ctx, "PRESS P TO RESUME", W / 2, 132, "#cfd6f0", 1);
      }
    },
  });

  // ---- entry point (mirrors debugStart: make sure we're past the boot overlay) ----
  BB.sandbox = function (world) {
    const boot = document.getElementById("boot");
    if (boot && !boot.classList.contains("hide")) boot.classList.add("hide");
    BB.Game.startRun();
    SM.change("sandbox", { world: world || 1 });
  };

  // ---- entry unlock code + in-sandbox hotkeys ----
  const SB = () => SM.states.sandbox;
  const UNLOCK = "010101";                 // secret sequence to open the sandbox (avoids accidental entry)
  let codeBuf = "";
  const digitOf = (code) => { const m = /^(?:Digit|Numpad)(\d)$/.exec(code); return m ? m[1] : null; };
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (SM.curName !== "sandbox") {
      if (SM.curName === "nameentry") return;   // digits type initials here, not the unlock code
      // watch for the unlock code anywhere in the game — digits only, so normal play never triggers it
      const d = digitOf(e.code);
      if (d == null) return;
      codeBuf = (codeBuf + d).slice(-UNLOCK.length);
      if (codeBuf === UNLOCK) { codeBuf = ""; e.preventDefault(); BB.sandbox(SB().world || 1); }
      return;
    }
    // ---- inside the sandbox ----
    const s = SB();
    if (e.code === "KeyM" || e.code === "Digit0" || e.code === "Numpad0") { e.preventDefault(); SM.change("title"); return; }
    const digit = { Digit1: 0, Numpad1: 0, Digit2: 1, Numpad2: 1, Digit3: 2, Numpad3: 2, Digit4: 3, Numpad4: 3, Digit5: 4, Numpad5: 4, Digit6: 5, Numpad6: 5, Digit7: 6, Numpad7: 6 }[e.code];
    if (digit != null) { e.preventDefault(); s.spawn(SPAWN[digit]); return; }
    switch (e.code) {
      case "KeyQ": e.preventDefault(); s.clearAll(); break;
      case "KeyE": e.preventDefault(); s.world = (s.world % 4) + 1; s.build(); break;
      case "KeyG": e.preventDefault(); s.god = !s.god; if (!s.god) s.level.player.invuln = 0; s.flash(s.god ? "GOD ON" : "GOD OFF"); break;
      case "KeyT": e.preventDefault(); s.level.player.tomatoes = 9; s.flash("TOMATOES"); break;
      case "KeyB": e.preventDefault(); s.boss(); break;
      case "KeyR": e.preventDefault(); s.clearAll(); s.level.player.x = 6 * T + 2; s.level.player.y = 11 * T - 4; s.level.player.vx = s.level.player.vy = 0; s.flash("RESET"); break;
      case "KeyH": e.preventDefault(); s.showHelp = !s.showHelp; break;
    }
  });
})();
