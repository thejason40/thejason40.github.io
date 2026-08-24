/* Burger Boss — the chef. All the feel lives here.
   One-hit + lives. Spatula melee + limited tomato throws. */
(function () {
  "use strict";
  const BB = window.BB;
  const C = BB.CFG;
  const M = BB.M;

  BB.Player = function (x, y) {
    const p = {
      x, y, w: 11, h: 20,
      vx: 0, vy: 0,
      face: 1,
      onGround: false,
      wasGround: false,
      coyote: 0,
      jumpBuffer: 0,
      jumpHeld: false,
      runTimer: 0,
      // combat
      tomatoes: 0,
      swing: 0, swingCd: 0,
      throwT: 0, throwCd: 0,
      wantThrow: false,
      flip: 0, flipCd: 0, _pogoGrace: 0,
      boosting: false,
      // state
      dead: false, deathTimer: 0,
      invuln: 0,
      won: false, winTimer: 0,
      // anim
      animT: 0,
      spawnX: x, spawnY: y,
    };

    p.reset = function (sx, sy) {
      this.x = sx; this.y = sy;
      this.vx = 0; this.vy = 0;
      this.dead = false; this.deathTimer = 0;
      this.invuln = C.INVULN;
      this.swing = 0; this.throwT = 0;
      this.flip = 0; this.flipCd = 0; this._pogoGrace = 0;
      this.onGround = false; this.face = 1;
    };

    // signature air move: successful flip bounces the chef (pogo) and chains
    p.flipActive = function () { return this.flip > 0 && !this.dead; };
    p.flipHitbox = function () { return { x: this.x - 3, y: this.y + this.h - 6, w: this.w + 6, h: 13 }; };
    p.pogo = function () {
      this.vy = -C.POGO_VEL;
      this.flip = C.FLIP_TIME;   // refresh so you can chain onto the next foe
      this._flipHits = [];
      this._pogoGrace = 6;       // brief grace so the bounce doesn't also kill you
      this.jumpHeld = false;
    };

    p.hurtboxHit = function () {
      if (this.invuln > 0 || this.dead || this.won) return;
      this.die();
    };

    p.die = function () {
      this.dead = true;
      this.deathTimer = 0;
      this.vx = 0; this.vy = -6.2;
      this.swing = 0; this.throwT = 0;
      BB.sfx("die");
      BB.emit("playerdied");
    };

    p.win = function () {
      if (this.won) return;
      this.won = true; this.winTimer = 0; this.vx = 0;
    };

    p.update = function (level) {
      this.animT++;

      if (this.won) {
        // walk toward rescue handled by state; freeze physics gently
        this.vx = M.approach(this.vx, 0, 0.3);
        this.x += this.vx;
        return;
      }

      if (this.dead) {
        this.deathTimer++;
        this.vy += C.GRAVITY;
        this.y += this.vy;
        return;
      }

      const IN = BB.input;
      const grounded = this.onGround;

      // ---- horizontal ----
      const inRight = IN.held("right"), inLeft = IN.held("left");
      const inputDir = (inRight ? 1 : 0) - (inLeft ? 1 : 0);
      const apex = !grounded && Math.abs(this.vy) < C.APEX_THRESH;
      // Frosty Freezer floor is slick: less grip, momentum carries (world mechanic)
      const ice = grounded && level.slippery;
      const gripAcc = ice ? 0.6 : 1;
      const gripFric = ice ? 0.22 : 1;

      if (this.swing > 0 && grounded) {
        // planted while swinging: strong friction, keep facing
        this.vx = M.approach(this.vx, 0, C.GROUND_FRICTION * 1.5 * (ice ? 0.5 : 1));
        this.runTimer = 0;
      } else if (inputDir !== 0) {
        this.face = inputDir;
        const opposing = this.vx !== 0 && Math.sign(this.vx) !== inputDir;
        if (opposing) {
          this.vx = M.approach(this.vx, 0, C.SKID_DECEL * (ice ? 0.4 : 1));
          this.runTimer = 0;
          if (grounded && Math.abs(this.vx) > C.TURN_PIVOT && this.animT % 4 === 0)
            BB.FX.dust(this.x + this.w / 2 - inputDir * 4, this.y + this.h, inputDir);
        } else {
          if (grounded) this.runTimer++;
          const cap = ice ? C.MAX_RUN : (this.runTimer > C.BOOST_TIME ? C.RUN_BOOST : C.MAX_RUN);
          let acc = (grounded ? C.RUN_ACCEL : C.AIR_ACCEL) * gripAcc;
          if (apex) acc *= C.APEX_ACCEL;
          this.vx = M.approach(this.vx, inputDir * cap, acc);
        }
      } else {
        this.runTimer = 0;
        this.vx = M.approach(this.vx, 0, grounded ? C.GROUND_FRICTION * gripFric : C.AIR_FRICTION);
      }

      // ---- jump: coyote + buffer + variable height ----
      if (IN.pressed("jump")) this.jumpBuffer = C.JUMP_BUFFER;
      else if (this.jumpBuffer > 0) this.jumpBuffer--;

      if (grounded) this.coyote = C.COYOTE;
      else if (this.coyote > 0) this.coyote--;

      if (this.jumpBuffer > 0 && this.coyote > 0) {
        this.vy = -C.JUMP_VEL;
        this.onGround = false;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.jumpHeld = true;
        BB.sfx("jump");
        BB.FX.dust(this.x + this.w / 2, this.y + this.h, 0);
      }
      // variable jump height: cut upward velocity on early release
      if (this.vy < 0 && !IN.held("jump") && this.jumpHeld) {
        this.vy *= C.JUMP_CUT;
        this.jumpHeld = false;
      }
      if (!IN.held("jump")) this.jumpHeld = false;

      // ---- gravity (apex hang + heavier fall) ----
      let g = C.GRAVITY;
      if (apex) g *= C.APEX_GRAV;
      else if (this.vy > 0) g *= C.FALL_MULT;
      this.vy += g;
      const maxFall = IN.held("down") && !grounded ? C.FAST_FALL : C.MAX_FALL;
      if (this.vy > maxFall) this.vy = maxFall;

      if (this._pogoGrace > 0) this._pogoGrace--;

      // ---- combat inputs ----
      if (this.swingCd > 0) this.swingCd--;
      if (this.throwCd > 0) this.throwCd--;
      if (this.flipCd > 0) this.flipCd--;

      // ground = spatula swing; air = signature patty-flip pogo (hold to keep flipping)
      if (grounded) {
        if (IN.pressed("attack") && this.swing === 0 && this.swingCd === 0 && this.throwT === 0) {
          this.swing = C.SPATULA_TIME;
          this.swingHitDone = false;
          BB.sfx("swing");
        }
      } else {
        if ((IN.pressed("attack") || (IN.held("attack") && this.flip <= 0)) &&
            this.flip <= 0 && this.flipCd <= 0 && this.throwT === 0) {
          this.flip = C.FLIP_TIME;
          this._flipHits = [];
          BB.sfx("swing");
        }
      }
      if (this.swing > 0) this.swing--;
      if (this.swing === 0 && this.swingCd === 0 && this.swingWas) this.swingCd = C.SPATULA_COOLDOWN;
      this.swingWas = this.swing > 0;
      if (this.flip > 0) this.flip--;
      if (this.flip === 0 && this.flipWas) this.flipCd = C.FLIP_COOLDOWN;
      this.flipWas = this.flip > 0;
      if (grounded) this.flip = 0; // landing cancels a flip

      // visible run-boost (player-owned, not a hidden meter)
      this.boosting = grounded && this.runTimer > C.BOOST_TIME && Math.abs(this.vx) > C.MAX_RUN + 0.15;
      if (this.boosting && this.animT % 5 === 0)
        BB.FX.dust(this.x + this.w / 2 - this.face * 5, this.y + this.h, this.face);

      if (IN.pressed("throw") && this.throwT === 0 && this.throwCd === 0 && this.tomatoes > 0) {
        this.throwT = 10;
        this.throwCd = C.THROW_COOLDOWN;
        this.wantThrow = true; // level spawns the projectile (needs list)
      }
      if (this.throwT > 0) this.throwT--;

      // ---- integrate + collide ----
      this.wasGround = this.onGround;
      moveX(this, level);
      moveY(this, level);

      // ---- hazards ----
      if (this.invuln <= 0) {
        const cx = this.x + this.w / 2;
        if (level.hazardAt(cx, this.y + this.h - 1) ||
            level.hazardAt(this.x + 1, this.y + this.h - 1) ||
            level.hazardAt(this.x + this.w - 1, this.y + this.h - 1)) {
          this.die();
        }
      }
      // fell out of world
      if (this.y > level.pxHeight + 40) this.die();

      if (this.invuln > 0) this.invuln--;

      // landing dust
      if (this.onGround && !this.wasGround && this.vyLand > 3) {
        BB.FX.land(this.x + this.w / 2, this.y + this.h);
        BB.sfx("land");
      }
    };

    // active spatula frames = middle of the swing
    p.spatulaActive = function () {
      return this.swing > 0 && this.swing <= C.SPATULA_TIME - 2 && this.swing >= 3;
    };

    p.draw = function (ctx, cam) {
      // invuln blink (skipped in sandbox god-mode, where invuln is held on permanently)
      if (this.invuln > 0 && !this._god && !this.dead && Math.floor(this.animT / 3) % 2 === 0 && !this.won) return;

      let name = "chef_idle";
      const faceLeft = this.face < 0;

      if (this.dead) {
        name = "chef_hurt";
        // spin
        const s = BB.spr(name);
        ctx.save();
        ctx.translate(Math.round(this.x + this.w / 2 - cam.x), Math.round(this.y + this.h / 2 - cam.y));
        ctx.rotate(this.deathTimer * 0.3);
        ctx.drawImage(s, -s.width / 2, -s.height / 2);
        ctx.restore();
        return;
      }

      if (this.flip > 0 && !this.onGround) name = "chef_flip";
      else if (this.throwT > 4) name = "chef_throw";
      else if (this.swing > 0) name = this.swing > C.SPATULA_TIME / 2 ? "chef_swing1" : "chef_swing2";
      else if (!this.onGround) name = this.vy < -0.6 ? "chef_jump" : "chef_fall";
      else {
        const IN = BB.input;
        const inputDir = (IN.held("right") ? 1 : 0) - (IN.held("left") ? 1 : 0);
        const skidding = inputDir !== 0 && this.vx !== 0 && Math.sign(this.vx) !== inputDir && Math.abs(this.vx) > C.TURN_PIVOT;
        if (skidding) name = "chef_skid";
        else if (Math.abs(this.vx) > 0.3) {
          const cycle = [ "chef_run1", "chef_run2", "chef_run3", "chef_run2" ];
          const speed = Math.max(3, 9 - Math.abs(this.vx) * 2);
          name = cycle[Math.floor(this.animT / speed) % 4];
        } else name = "chef_idle";
      }
      const dx = this.x - 3 - cam.x, dy = this.y - 2 - cam.y;
      // signature: rotate the flip into a full patty-flip somersault (reads as a FLIP,
      // not a static down-poke) that settles spatula-down at the impact frame
      if (name === "chef_flip") {
        const s = BB.spr("chef_flip");
        const hw = s.width / 2, hh = s.height / 2;
        const ang = this.face * (this.flip / C.FLIP_TIME) * Math.PI * 1.1;
        ctx.save();
        ctx.translate(Math.round(dx + hw), Math.round(dy + hh));
        ctx.rotate(ang);
        if (faceLeft) ctx.scale(-1, 1);
        const sil = BB.sprTint("chef_flip", "#0d0a16");
        if (sil) { ctx.drawImage(sil, -hw - 1, -hh); ctx.drawImage(sil, -hw + 1, -hh); ctx.drawImage(sil, -hw, -hh - 1); ctx.drawImage(sil, -hw, -hh + 1); }
        ctx.drawImage(s, -hw, -hh);
        ctx.restore();
        return;
      }
      // speed-lines while boosting
      if (this.boosting) {
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        for (let i = 0; i < 3; i++) ctx.fillRect(dx - this.face * (6 + i * 4), dy + 8 + i * 4, 4, 1);
      }
      // hard 1px outline so the chef never reads as food
      BB.drawSprOutlined(ctx, name, dx, dy, faceLeft, "#0d0a16");
      // red hatband brands the toque (skip frames where the hat is offset)
      if (name !== "chef_skid" && name !== "chef_flip" && name !== "chef_hurt") {
        ctx.fillStyle = "#e8231a";
        ctx.fillRect(dx + 3, dy + 3, 10, 2);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(dx + 3, dy + 3, 10, 1);
      }
      // spatula swing arc smear (makes the ground attack read)
      if (this.spatulaActive()) {
        const cxf = dx + 8, cyf = dy + 8;
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (faceLeft) ctx.arc(cxf, cyf, 12, Math.PI * 0.62, Math.PI * 1.38);
        else ctx.arc(cxf, cyf, 12, -Math.PI * 0.38, Math.PI * 0.38);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,240,160,0.6)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    return p;
  };

  // ---- tile collision (point-sampled; per-frame move < tile size) ----
  const T = BB.TILE;
  function moveX(e, level) {
    e.x += e.vx;
    const top = e.y + 2, mid = e.y + e.h / 2, bot = e.y + e.h - 2;
    if (e.vx > 0) {
      const rx = e.x + e.w;
      if (level.solidAt(rx, top) || level.solidAt(rx, mid) || level.solidAt(rx, bot)) {
        e.x = Math.floor(rx / T) * T - e.w - 0.01;
        e.vx = 0;
      }
    } else if (e.vx < 0) {
      const lx = e.x;
      if (level.solidAt(lx, top) || level.solidAt(lx, mid) || level.solidAt(lx, bot)) {
        e.x = (Math.floor(lx / T) + 1) * T + 0.01;
        e.vx = 0;
      }
    }
    // clamp to level bounds
    if (e.x < level.leftBound) { e.x = level.leftBound; if (e.vx < 0) e.vx = 0; }
    if (e.x + e.w > level.pxWidth) { e.x = level.pxWidth - e.w; if (e.vx > 0) e.vx = 0; }
  }

  function moveY(e, level) {
    const prevBottom = e.y + e.h;
    e.y += e.vy;
    e.onGround = false;
    const lx = e.x + 2, rx = e.x + e.w - 2, cx = e.x + e.w / 2;
    if (e.vy >= 0) {
      const by = e.y + e.h;
      const hitSolid = level.solidAt(lx, by) || level.solidAt(rx, by) || level.solidAt(cx, by);
      let hitOneway = false;
      if (!hitSolid) {
        const row = Math.floor(by / T);
        const top = row * T;
        // land on one-way only if feet crossed the top this frame
        if (prevBottom <= top + 1 && (level.onewayAt(lx, by) || level.onewayAt(rx, by) || level.onewayAt(cx, by))) {
          hitOneway = true;
        }
      }
      if (hitSolid || hitOneway) {
        e.vyLand = e.vy;
        e.y = Math.floor(by / T) * T - e.h - 0.01;
        e.vy = 0;
        e.onGround = true;
      }
    } else if (e.vy < 0) {
      const ty = e.y;
      if (level.solidAt(lx, ty) || level.solidAt(rx, ty) || level.solidAt(cx, ty)) {
        e.y = (Math.floor(ty / T) + 1) * T + 0.01;
        e.vy = 0;
      }
    }
  }

  BB._moveX = moveX;
  BB._moveY = moveY;
})();
