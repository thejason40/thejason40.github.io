/* Burger Boss — state machine + all screens.
   TITLE / ATTRACT(demo) / HIGHSCORES / PLAY / LEVELCLEAR / WORLDCARD /
   GAMEOVER / NAMEENTRY / ENDING. */
(function () {
  "use strict";
  const BB = window.BB;
  const W = BB.W, HH = BB.H;

  // ---------- red bubble-letter logo (font pixels rendered as blobs) ----------
  BB.drawBubble = function (ctx, str, cx, y, cell, opts) {
    opts = opts || {};
    str = str.toUpperCase();
    const F = BB.FONT;
    const gap = cell; // 1 cell space between letters (5 wide glyphs)
    const letterW = 5 * cell + gap;
    const totalW = str.length * letterW - gap;
    let x0 = Math.round(cx - totalW / 2);
    const pts = [];
    for (let i = 0; i < str.length; i++) {
      const gl = F[str[i]] || F[" "];
      const lx = x0 + i * letterW;
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 5; c++)
          if (gl[r][c] === "1") pts.push([lx + c * cell + cell / 2, y + r * cell + cell / 2, r]);
    }
    // outline pass
    ctx.fillStyle = opts.outline || "#2a0603";
    const ro = cell * 0.95;
    for (const p of pts) circle(ctx, p[0], p[1], ro);
    // fill pass (vertical red gradient per blob)
    const rf = cell * 0.74;
    for (const p of pts) {
      ctx.fillStyle = opts.fill || "#e8231a";
      circle(ctx, p[0], p[1], rf);
    }
    // shadow tint on lower rows
    ctx.fillStyle = opts.shade || "rgba(120,10,6,0.55)";
    for (const p of pts) if (p[2] >= 4) circle(ctx, p[0], p[1] + cell * 0.15, rf * 0.7);
    // highlight on upper rows
    ctx.fillStyle = opts.hi || "rgba(255,180,170,0.9)";
    for (const p of pts) if (p[2] <= 1) circle(ctx, p[0] - cell * 0.2, p[1] - cell * 0.22, rf * 0.34);
  };
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }

  // ---------- state manager ----------
  const SM = (BB.SM = {
    states: {},
    cur: null, curName: "",
    add(name, st) { this.states[name] = st; },
    change(name, arg) {
      this.cur = this.states[name];
      this.curName = name;
      BB._inputLock = 10; // swallow the press that caused the transition
      if (this.cur.enter) this.cur.enter(arg);
    },
    step() {
      if (BB._inputLock > 0) BB._inputLock--;
      BB.input.begin();
      if (this.cur && this.cur.update) this.cur.update();
    },
    draw(ctx) { if (this.cur && this.cur.draw) this.cur.draw(ctx); },
  });
  BB._inputLock = 0;

  const anyStart = () =>
    BB._inputLock <= 0 &&
    (BB.input.pressed("start") || BB.input.pressed("jump") || BB.input.pressed("attack"));

  function clear(ctx, col) { ctx.fillStyle = col || "#0b0714"; ctx.fillRect(0, 0, W, HH); }

  // =========================================================
  // TITLE
  // =========================================================
  SM.add("title", {
    t: 0, camx: 0,
    enter() { this.t = 0; this.camx = 0; BB.music.play("title"); },
    update() {
      this.t++; this.camx += 0.35;
      if (anyStart()) { BB.Game.startRun(); SM.change("play", { index: 0 }); return; }
      if (this.t > 60 * 12) SM.change("attract");
    },
    draw(ctx) {
      clear(ctx, BB.WORLDS[1].skyTop);
      const grd = ctx.createLinearGradient(0, 0, 0, HH);
      grd.addColorStop(0, BB.WORLDS[1].skyTop); grd.addColorStop(1, BB.WORLDS[1].skyBot);
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, HH);
      BB.drawWorldBackdrop(ctx, 1, this.camx, this.t);
      // ground strip
      for (let c = 0; c <= W / 16; c++) {
        const cv = BB.Tiles.get(1, "#", true);
        ctx.drawImage(cv, c * 16, HH - 16);
      }
      // logo
      const bob = Math.sin(this.t * 0.05) * 2;
      BB.drawBubble(ctx, "BURGER", W / 2, 40 + bob, 7);
      BB.drawBubble(ctx, "BOSS", W / 2, 82 + bob, 8);
      // chef mascot + a ketchup foe
      BB.drawSpr(ctx, "chef_idle", 36, HH - 38, false);
      BB.drawSpr(ctx, Math.floor(this.t / 20) % 2 ? "ketchup" : "ketchup2", W - 44, HH - 32, true);

      if (Math.floor(this.t / 30) % 2 === 0)
        BB.textCentered(ctx, "PRESS START", W / 2, 150, "#ffe14d", 1, { outline: "#3a2a00" });
      BB.textCentered(ctx, "RESCUE PRINCESS MAYONNAISE", W / 2, 170, "#ffffff", 1, { shadow: "#000" });

      // top of highscore
      const top = BB.Scores.top();
      BB.textCentered(ctx, "HI-SCORE " + BB.pad(top.score, 6) + " " + top.name, W / 2, 190, "#9fe8ff", 1, { shadow: "#000" });
      BB.textCentered(ctx, "(C) BURGER BOSS ARCADE", W / 2, 208, "#8a86a8", 1);
    },
  });

  // =========================================================
  // ATTRACT (demo play of 1-1 with a simple AI)
  // =========================================================
  SM.add("attract", {
    enter() {
      this.level = BB.Level(0);
      this.time = 0;
      BB.FX.reset();
      BB.music.play("world1");
      BB.Game.softReset();
    },
    demoInput(lv) {
      const p = lv.player;
      const o = { left: false, right: true, up: false, down: false, jump: false, attack: false, throw: false };
      const front = p.x + p.w + 6;
      const gapAhead = !lv.solidAt(front, p.y + p.h + 2) && !lv.onewayAt(front, p.y + p.h + 6) && !lv.solidAt(front + 10, p.y + p.h + 2);
      const wall = lv.solidAt(p.x + p.w + 2, p.y + p.h - 6);
      let enemyNear = null, dist = 999;
      for (const e of lv.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x;
        if (dx > -6 && dx < 46 && Math.abs((e.y + e.h) - (p.y + p.h)) < 20) {
          if (dx < dist) { dist = dx; enemyNear = e; }
        }
      }
      this._jtimer = (this._jtimer || 0) + 1;
      if ((gapAhead || wall) && p.onGround) o.jump = true;
      if (enemyNear && dist < 26 && p.onGround) o.attack = true;
      else if (enemyNear && dist < 60 && p.tomatoes > 0 && this._jtimer % 40 === 0) o.throw = true;
      // hop enemies coming: jump
      if (enemyNear && dist < 20 && !p.onGround === false && enemyNear.vy < 0) o.jump = true;
      return o;
    },
    update() {
      this.time++;
      // real input skips the demo (override masks it, so read raw)
      const raw = BB.input._raw();
      if (this.time > 8 && (raw.start || raw.jump || raw.attack)) {
        BB.clearInputOverride(); BB.Game.startRun(); SM.change("play", { index: 0 }); return;
      }
      // override persists frame-to-frame so the snapshot drives the chef
      BB.setInputOverride(this.demoInput(this.level));
      this.level.update();
      if (this.level.status !== "playing" || this.time > 60 * 22 || this.level.player.dead) {
        BB.clearInputOverride();
        SM.change("highscores");
      }
    },
    draw(ctx) {
      this.level.draw(ctx);
      BB.drawHUD(ctx, BB.Game, this.level);
      if (Math.floor(this.time / 20) % 2 === 0)
        BB.textCentered(ctx, "DEMO", W / 2, 24, "#ffe14d", 1, { outline: "#000" });
    },
  });

  // =========================================================
  // HIGHSCORES
  // =========================================================
  SM.add("highscores", {
    enter(arg) { this.t = 0; this.highlight = (arg && arg.highlight != null) ? arg.highlight : -1; this.next = (arg && arg.next) || "title"; },
    update() {
      this.t++;
      if (anyStart()) { BB.Game.startRun(); SM.change("play", { index: 0 }); return; }
      if (this.t > 60 * 9) SM.change(this.next);
    },
    draw(ctx) {
      clear(ctx, "#0a0716");
      BB.drawWorldBackdrop(ctx, 4, this.t * 0.4, this.t);
      ctx.fillStyle = "rgba(6,4,14,0.55)"; ctx.fillRect(0, 0, W, HH);
      BB.drawBubble(ctx, "BEST", W / 2, 12, 5);
      BB.textCentered(ctx, "BURGER BOSSES", W / 2, 48, "#ffe14d", 1, { shadow: "#000" });
      const list = BB.Scores.all();
      let y = 64;
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        const blink = i === this.highlight && Math.floor(this.t / 8) % 2 === 0;
        const col = blink ? "#ffffff" : i === 0 ? "#9fe8ff" : i === this.highlight ? "#ffe14d" : "#cfd6f0";
        const rank = BB.pad(i + 1, 2);
        BB.text(ctx, rank, 54, y, col, 1);
        BB.text(ctx, e.name, 78, y, col, 1);
        BB.text(ctx, BB.pad(e.score, 6), 150, y, col, 1);
        y += 13;
      }
      if (Math.floor(this.t / 30) % 2 === 0)
        BB.textCentered(ctx, "PRESS START", W / 2, 224, "#ffe14d", 1, { outline: "#000" });
    },
  });

  // =========================================================
  // PLAY
  // =========================================================
  SM.add("play", {
    enter(arg) {
      this.index = arg.index;
      this.level = BB.Level(this.index);
      BB.currentLevel = this.level;
      BB.FX.reset();
      this.paused = false;
      this.fade = 12;
      BB.music.play(this.level.music);
    },
    update() {
      if (BB.input.pressed("pause")) { this.paused = !this.paused; BB.sfx("pause"); }
      if (this.paused) return;
      const lv = this.level;
      lv.update();
      BB.Game.tomatoesDisplay = lv.player.tomatoes;
      if (this.fade > 0) this.fade--;

      if (lv.status === "died") {
        BB.Game.lives--;
        if (BB.Game.lives <= 0) { SM.change("gameover"); return; }
        lv.respawnAtCheckpoint();
      } else if (lv.status === "complete") {
        BB.Game.carryTomatoes = lv.player.tomatoes;
        BB.Game.addScore(1000 + (lv.isBoss ? 4000 : 0));
        const nextIdx = this.index + 1;
        if (nextIdx >= BB.LEVELS.length) { SM.change("ending"); return; }
        const nextWorld = BB.LEVELS[nextIdx].world;
        if (nextWorld !== lv.world) SM.change("worldcard", { index: nextIdx });
        else SM.change("levelclear", { index: nextIdx });
      } else if (lv.status === "rescue") {
        BB.Game.addScore(10000);
        SM.change("ending");
      }
    },
    draw(ctx) {
      this.level.draw(ctx);
      BB.drawHUD(ctx, BB.Game, this.level);
      if (this.fade > 0) { ctx.globalAlpha = this.fade / 12; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, HH); ctx.globalAlpha = 1; }
      if (this.paused) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, W, HH);
        BB.textCentered(ctx, "PAUSE", W / 2, 108, "#fff", 2, { outline: "#000" });
        BB.textCentered(ctx, "PRESS P TO RESUME", W / 2, 132, "#cfd6f0", 1);
      }
    },
  });

  // =========================================================
  // LEVELCLEAR (brief banner)
  // =========================================================
  SM.add("levelclear", {
    enter(arg) { this.t = 0; this.index = arg.index; BB.sfx("clear"); },
    update() { if (++this.t > 90) SM.change("play", { index: this.index }); },
    draw(ctx) {
      if (BB.currentLevel) BB.currentLevel.draw(ctx);
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(0, 0, W, HH);
      BB.textCentered(ctx, "ORDER UP!", W / 2, 96, "#ffe14d", 2, { outline: "#000" });
      BB.textCentered(ctx, "LEVEL CLEAR", W / 2, 120, "#fff", 1, { outline: "#000" });
    },
  });

  // =========================================================
  // WORLDCARD (between worlds)
  // =========================================================
  SM.add("worldcard", {
    enter(arg) { this.t = 0; this.index = arg.index; this.world = BB.LEVELS[arg.index].world; BB.sfx("clear"); },
    update() { if (++this.t > 130) SM.change("play", { index: this.index }); },
    draw(ctx) {
      const pal = BB.WORLDS[this.world];
      const grd = ctx.createLinearGradient(0, 0, 0, HH);
      grd.addColorStop(0, pal.skyTop); grd.addColorStop(1, pal.skyBot);
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, HH);
      BB.drawWorldBackdrop(ctx, this.world, this.t * 0.5, this.t);
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(0, 90, W, 60);
      BB.textCentered(ctx, pal.name, W / 2, 98, "#fff", 2, { outline: "#000" });
      BB.textCentered(ctx, "WORLD " + this.world, W / 2, 124, pal.accent, 1, { outline: "#000" });
    },
  });

  // =========================================================
  // GAMEOVER
  // =========================================================
  SM.add("gameover", {
    enter() { this.t = 0; BB.music.stop(); BB.sfx("die"); },
    update() {
      this.t++;
      if (this.t > 100) {
        if (BB.Scores.qualifies(BB.Game.score)) SM.change("nameentry");
        else SM.change("highscores");
      }
    },
    draw(ctx) {
      clear(ctx, "#0a0410");
      BB.textCentered(ctx, "GAME OVER", W / 2, 100, "#e8231a", 2, { outline: "#2a0603" });
      BB.textCentered(ctx, "SCORE " + BB.pad(BB.Game.score, 6), W / 2, 128, "#fff", 1, { shadow: "#000" });
    },
  });

  // =========================================================
  // NAMEENTRY (arcade selector; works on keyboard + touch buttons)
  //  Left/Right cycle letter, Attack place+advance, Throw delete, Jump/Start submit
  // =========================================================
  const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!-_ ";
  SM.add("nameentry", {
    enter() {
      this.t = 0; this.name = ""; this.sel = 0; this.max = 8;
      this.rank = BB.Scores.rankFor(BB.Game.score);
      this._raw = (e) => this.rawKey(e);
      window.addEventListener("keydown", this._raw);
    },
    leave() { window.removeEventListener("keydown", this._raw); },
    rawKey(e) {
      const k = e.key;
      if (/^[a-zA-Z0-9]$/.test(k)) { if (this.name.length < this.max) { this.name += k.toUpperCase(); BB.sfx("menu"); } e.preventDefault(); }
      else if (k === "Backspace") { this.name = this.name.slice(0, -1); BB.sfx("menu"); e.preventDefault(); }
    },
    submit() {
      const nm = this.name.trim() || "PLAYER";
      const idx = BB.Scores.add(nm, BB.Game.score);
      this.leave();
      SM.change("highscores", { highlight: idx, next: "title" });
    },
    update() {
      this.t++;
      const IN = BB.input;
      if (IN.pressed("left")) { this.sel = (this.sel + CHARS.length - 1) % CHARS.length; BB.sfx("menu"); }
      if (IN.pressed("right")) { this.sel = (this.sel + 1) % CHARS.length; BB.sfx("menu"); }
      if (IN.pressed("attack")) { if (this.name.length < this.max) { this.name += CHARS[this.sel]; BB.sfx("menu"); } }
      if (IN.pressed("throw")) { this.name = this.name.slice(0, -1); BB.sfx("menu"); }
      if (IN.pressed("jump") || IN.pressed("start")) { this.submit(); }
    },
    draw(ctx) {
      clear(ctx, "#0a0716");
      BB.drawWorldBackdrop(ctx, 1, this.t * 0.4, this.t);
      ctx.fillStyle = "rgba(6,4,14,0.6)"; ctx.fillRect(0, 0, W, HH);
      BB.textCentered(ctx, "NEW HIGH SCORE!", W / 2, 24, "#ffe14d", 1, { outline: "#000" });
      BB.textCentered(ctx, "RANK " + (this.rank + 1) + "   " + BB.pad(BB.Game.score, 6), W / 2, 40, "#9fe8ff", 1, { shadow: "#000" });
      BB.textCentered(ctx, "ENTER YOUR NAME", W / 2, 64, "#fff", 1, { shadow: "#000" });

      // name slots
      const slotW = 16, total = this.max * slotW, x0 = (W - total) / 2;
      for (let i = 0; i < this.max; i++) {
        const bx = x0 + i * slotW;
        ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(bx + 2, 96, slotW - 4, 2);
        const ch = this.name[i];
        if (ch) BB.textCentered(ctx, ch, bx + slotW / 2, 84, "#fff", 1);
        else if (i === this.name.length && Math.floor(this.t / 15) % 2 === 0)
          BB.textCentered(ctx, "_", bx + slotW / 2, 84, "#ffe14d", 1);
      }

      // big carousel of current selectable char
      const cy = 130;
      for (let d = -2; d <= 2; d++) {
        const idx = (this.sel + d + CHARS.length) % CHARS.length;
        const c = CHARS[idx] === " " ? "_" : CHARS[idx];
        const col = d === 0 ? "#ffe14d" : "#6a7098";
        const sc = d === 0 ? 2 : 1;
        BB.textCentered(ctx, c, W / 2 + d * 22, cy - (d === 0 ? 4 : 0), col, sc, d === 0 ? { outline: "#000" } : null);
      }
      BB.textCentered(ctx, "< >  PICK    " + attackLabel() + " ADD    " + delLabel() + " DEL    " + okLabel() + " OK", W / 2, 176, "#cfd6f0", 1);
      BB.textCentered(ctx, "OR TYPE ON KEYBOARD", W / 2, 194, "#8a86a8", 1);
    },
  });
  function attackLabel() { return "X"; }
  function delLabel() { return "C"; }
  function okLabel() { return "Z"; }

  // =========================================================
  // ENDING (rescue Princess Mayonnaise)
  // =========================================================
  SM.add("ending", {
    enter() {
      this.t = 0; this.phase = 0; BB.music.play("title");
      BB.FX.reset();
    },
    update() {
      this.t++;
      if (this.t % 10 === 0 && this.t < 200) BB.FX.poof(BB.rand(60, 196), BB.rand(40, 120), "#ffd7f0");
      BB.FX.update();
      if (this.t > 60 * 12 || anyStart() && this.t > 90) {
        if (BB.Scores.qualifies(BB.Game.score)) SM.change("nameentry");
        else SM.change("highscores");
      }
    },
    draw(ctx) {
      const grd = ctx.createLinearGradient(0, 0, 0, HH);
      grd.addColorStop(0, "#3a2a5a"); grd.addColorStop(1, "#c86ba0");
      ctx.fillStyle = grd; ctx.fillRect(0, 0, W, HH);
      // hearts
      for (let i = 0; i < 6; i++) {
        const hx = 30 + i * 40, hy = 40 + Math.sin(this.t * 0.06 + i) * 8;
        BB.text(ctx, "*", hx, hy, "#ff8ac0", 1);
      }
      // scene: chef + princess
      const cx = W / 2 - 34 + Math.min(10, this.t * 0.08);
      const big = (name, x, y, fl) => {
        const s = BB.spr(name); if (!s) return;
        ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(2, 2);
        if (fl) { ctx.translate(s.width, 0); ctx.scale(-1, 1); }
        ctx.drawImage(s, 0, 0); ctx.restore();
      };
      big("chef_idle", cx, 100, false);
      big("princess", cx + 40, 104, true);
      big("crown", cx + 50, 90, false);
      BB.FX.draw(ctx, { x: 0, y: 0 });

      BB.textCentered(ctx, "PRINCESS MAYONNAISE", W / 2, 156, "#fff", 1, { outline: "#000" });
      BB.textCentered(ctx, "IS SAVED!", W / 2, 168, "#ffe14d", 1, { outline: "#000" });
      BB.textCentered(ctx, "THE DINER REOPENS AT DAWN", W / 2, 190, "#fff", 1, { shadow: "#000" });
      if (Math.floor(this.t / 30) % 2 === 0 && this.t > 90)
        BB.textCentered(ctx, "PRESS START", W / 2, 214, "#9fe8ff", 1, { outline: "#000" });
    },
  });

})();
