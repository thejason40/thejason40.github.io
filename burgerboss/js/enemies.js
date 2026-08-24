/* Burger Boss — food & condiment enemies. Shared physics, per-type AI.
   Cleared with spatula (1 dmg) or thrown tomato (3 dmg). Contact hurts the
   chef — no stomping (deliberately un-Mario). Everything telegraphs. */
(function () {
  "use strict";
  const BB = window.BB;
  const T = BB.TILE;

  // white-flash tint cache
  const tintCache = {};
  BB.sprTint = function (name, color) {
    const key = name + color;
    if (tintCache[key]) return tintCache[key];
    const s = BB.spr(name);
    if (!s) return null;
    const cv = document.createElement("canvas");
    cv.width = s.width; cv.height = s.height;
    const c = cv.getContext("2d");
    c.drawImage(s, 0, 0);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color;
    c.fillRect(0, 0, cv.width, cv.height);
    tintCache[key] = cv;
    return cv;
  };

  function groundAhead(e, level, dir) {
    const fx = dir > 0 ? e.x + e.w + 1 : e.x - 1;
    return level.solidAt(fx, e.y + e.h + 2) || level.onewayAt(fx, e.y + e.h + 2);
  }
  function wallAhead(e, level, dir) {
    const fx = dir > 0 ? e.x + e.w + 1 : e.x - 1;
    return level.solidAt(fx, e.y + e.h - 4) || level.solidAt(fx, e.y + 4);
  }

  // ---- Mustard spit: a small arcing yellow blob the mustard bottle squirts ----
  BB.MustardBlob = function (x, y, dir) {
    return {
      type: "mustardblob", x, y, w: 5, h: 5,
      vx: dir * 1.8, vy: -1.7, dir, dead: false, t: 0, trail: [],
      hitbox() { return { x: this.x, y: this.y, w: this.w, h: this.h }; },
      update(level) {
        this.t++;
        this.trail.push({ x: this.x, y: this.y }); if (this.trail.length > 5) this.trail.shift();
        this.vy += 0.14; this.x += this.vx; this.y += this.vy;
        if (level.solidAt(this.x + 2, this.y + 4) || level.onewayAt(this.x + 2, this.y + 5) ||
            this.x < level.leftBound - 8 || this.x > level.pxWidth + 8 || this.y > level.pxHeight + 16 || this.t > 200) {
          this.dead = true;
          BB.FX.splat(this.x + 2, this.y + 3, "#ffe14d");
        }
      },
      draw(ctx, cam) {
        for (let i = 0; i < this.trail.length; i++) {
          const tp = this.trail[i]; ctx.globalAlpha = (i / this.trail.length) * 0.35;
          ctx.fillStyle = "#d9a71a"; ctx.fillRect(Math.round(tp.x - cam.x + 1), Math.round(tp.y - cam.y + 1), 3, 3);
        }
        ctx.globalAlpha = 1;
        const dx = Math.round(this.x - cam.x), dy = Math.round(this.y - cam.y);
        ctx.fillStyle = "#0d0a16"; ctx.fillRect(dx, dy + 1, 5, 4); ctx.fillRect(dx + 1, dy, 3, 6);
        ctx.fillStyle = "#f2c21e"; ctx.fillRect(dx + 1, dy + 1, 3, 4); ctx.fillRect(dx, dy + 2, 5, 2);
        ctx.fillStyle = "#ffe14d"; ctx.fillRect(dx + 1, dy + 1, 2, 2);
      },
    };
  };

  const TYPES = {
    ketchup: {
      // Rolls/waddles: an upright bottle that rocks side-to-side as it trundles. Harmless baseline.
      w: 11, h: 17, hp: 1, speed: 0.55, score: 100, sprite: "ketchup",
      frames: ["ketchup", "ketchup2"], gravity: true, edgeTurn: true,
      ai(e, level) {
        e.vx = e.face * this.speed;
        // waddle: rock the sprite left-right in step with the trundle (rolling-bottle read)
        e.rot = e.onGround ? Math.sin(e.animT * 0.22) * 0.16 : 0;
        if (e.onGround && (wallAhead(e, level, e.face) || (this.edgeTurn && !groundAhead(e, level, e.face)))) {
          e.face *= -1;
        }
      },
    },
    mustard: {
      // Squirter: trundles, plants, rears back (telegraph) then SQUIRTS an arcing blob + a little hop.
      w: 11, h: 18, hp: 3, speed: 0.6, score: 150, sprite: "mustard",
      frames: ["mustard"], gravity: true, edgeTurn: true,
      ai(e, level, player) {
        e.timer = (e.timer || 0) + 1;
        const dx = (player.x + player.w / 2) - (e.x + e.w / 2);
        const cycle = e.timer % 150;
        if (cycle < 96) {                     // patrol
          e.vx = e.face * this.speed;
          if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
          e.squirt = false;
        } else if (cycle < 138) {             // plant + rear back (telegraph)
          e.vx *= 0.5;
          if (Math.abs(dx) < 130) e.face = dx < 0 ? -1 : 1; // aim at the chef
          e.preHop = true; e.squirt = true;
        } else if (cycle === 138 && e.onGround) { // FIRE: hop, and (world 2+) spit an arcing blob
          e.vy = -3.2; e.vx = e.face * 0.6;
          if (level.world >= 2) {               // ranged spit is a world-2+ escalation; W1 mustard just hops
            level.eprojectiles.push(BB.MustardBlob(e.x + e.w / 2 - 2, e.y + 3, e.face));
            BB.sfx && BB.sfx("hit");
          }
          e.preHop = false;
        } else { e.squirt = false; }
      },
    },
    pickle: {
      // Patrol → CHARGE: bumbles along, then (chef ahead & level) crouches, rushes, and pants to recover.
      w: 11, h: 17, hp: 2, speed: 0.6, score: 150, sprite: "pickle",
      frames: ["pickle"], gravity: true, edgeTurn: true,
      ai(e, level, player) {
        e.state = e.state || "patrol";
        e.timer = (e.timer || 0) + 1;
        const dy = Math.abs((player.y + player.h) - (e.y + e.h));
        const dx = (player.x + player.w / 2) - (e.x + e.w / 2);
        if (e.state === "patrol") {
          e.vx = e.face * this.speed;
          if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
          if (dy < 14 && Math.abs(dx) < 100 && Math.sign(dx) === e.face) { e.state = "crouch"; e.timer = 0; }
        } else if (e.state === "crouch") {    // long telegraphed wind-up (distinct from chilli's short one)
          e.vx *= 0.6; e.squashT = Math.max(e.squashT || 0, 2); e.shake = 1.5; e.preHop = true;
          if (e.timer > 40) { e.state = "charge"; e.timer = 0; e.shake = 0; e.preHop = false; }
        } else if (e.state === "charge") {    // fast ground-hugging rush (gentler in the W1 tutorial)
          e.vx = e.face * (level.world <= 1 ? 2.9 : 3.4);
          if (e.timer > 44 || wallAhead(e, level, e.face) || !groundAhead(e, level, e.face)) { e.state = "recover"; e.timer = 0; }
        } else if (e.state === "recover") {   // pant — vulnerable pause before it can charge again
          e.vx *= 0.5;
          if (e.timer > 46) { e.state = "patrol"; e.timer = 0; }
        }
      },
    },
    chicken: {
      // Hop-chase: springs toward the chef in bouncy arcs (targets the player), higher/faster than others.
      w: 11, h: 14, hp: 2, speed: 1.0, score: 200, sprite: "chicken",
      frames: ["chicken", "chicken2"], gravity: true, edgeTurn: false,
      ai(e, level, player) {
        e.timer = (e.timer || 0) + 1;
        if (e.onGround) {
          e.vx *= 0.55;
          if (e.timer % 42 === 0) {
            e.face = player.x + player.w / 2 < e.x ? -1 : 1;
            e.vy = -5.0; e.vx = e.face * 1.9;   // high, committed leap toward the chef
          }
        }
        e.preHop = e.onGround && (e.timer % 42) >= 36;
        if (wallAhead(e, level, e.face)) { e.face *= -1; e.vx = e.face * Math.abs(e.vx); }
      },
    },
    chilli: {
      // Dash + fire (world 4): patrols, short sharp wind-up, then a quick fiery lunge; repeats fast.
      w: 10, h: 16, hp: 3, speed: 0.5, score: 250, sprite: "chilli",
      frames: ["chilli"], gravity: true, edgeTurn: true,
      ai(e, level, player) {
        e.state = e.state || "patrol";
        e.timer = (e.timer || 0) + 1;
        const dy = Math.abs((player.y + player.h) - (e.y + e.h));
        const dx = (player.x + player.w / 2) - (e.x + e.w / 2);
        if (e.state === "patrol") {
          e.vx = e.face * this.speed;
          if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
          if (dy < 16 && Math.abs(dx) < 92 && Math.sign(dx) === e.face) { e.state = "wind"; e.timer = 0; e.bursts = 0; }
        } else if (e.state === "wind") {      // SHORT sharp flash (distinct from pickle's long crouch)
          e.vx = 0; e.shake = 2.6;
          if (e.timer >= 8) { e.state = "dash"; e.timer = 0; }
        } else if (e.state === "dash") {      // FAST short lunge trailing fire — one of several
          e.shake = 0;
          e.vx = e.face * 5.0;                // faster than pickle's 3.4, but short
          BB.FX.spark(e.x + (e.face < 0 ? e.w : 0), e.y + e.h - 2, "#ff7a20");
          if (e.animT % 2 === 0) BB.FX.spark(e.x + e.w / 2, e.y + e.h - 1, "#ffd34d");
          if (e.timer >= 12 || wallAhead(e, level, e.face)) {   // short distance, then re-aim
            e.bursts = (e.bursts || 0) + 1;
            e.state = e.bursts >= 3 ? "patrol" : "reaim"; e.timer = 0;
          }
        } else if (e.state === "reaim") {     // brief pause between stutter-dashes (re-face the chef)
          e.vx *= 0.4;
          if (Math.abs(dx) > 6) e.face = dx < 0 ? -1 : 1;
          if (e.timer >= 10) { e.state = "wind"; e.timer = 0; }
        }
      },
    },
    fry: {
      w: 9, h: 14, hp: 1, speed: 1.15, score: 100, sprite: "fry",
      frames: ["fry"], gravity: true, edgeTurn: true,
      ai(e, level) {
        e.vx = e.face * this.speed;
        // jittery skitter (brief pauses make it readable, not a random battering ram)
        e.timer = (e.timer || 0) + 1;
        const ph = e.timer % 40;
        if (ph < 26) e.vx *= (ph % 8 < 4 ? 1.15 : 1);   // skitter forward in bursts
        else e.vx *= 0.15;                                // then a short readable pause
        if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
      },
    },
    egg: {
      w: 11, h: 11, hp: 2, speed: 0.35, score: 150, sprite: "egg",
      frames: ["egg"], gravity: true, edgeTurn: true,
      ai(e, level) {
        e.vx = e.face * this.speed;
        if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
      },
    },
  };

  BB.ENEMY_TYPES = TYPES;

  BB.Enemy = function (kind, x, y) {
    const def = TYPES[kind];
    const e = {
      kind, type: "enemy", def,
      x, y, w: def.w, h: def.h,
      vx: 0, vy: 0, face: -1,
      onGround: false, vyLand: 0,
      hp: def.hp, maxhp: def.hp,
      hitFlash: 0, dead: false, removeMe: false,
      shake: 0, timer: 0, animT: (BB.rng() * 30) | 0,
    };

    e.hitbox = function () { return { x: this.x, y: this.y, w: this.w, h: this.h }; };

    e.takeHit = function (dmg, kb, dir) {
      if (this.dead) return;
      this.hp -= dmg;
      if (this.hp <= 0) {
        this.hitFlash = 6;
        this.vx = dir * kb;
        this.vy = Math.min(this.vy, -1.2);
        this.dead = true;
        this.deadTimer = 0;
        BB.sfx("defeat");
        BB.FX.poof(this.x + this.w / 2, this.y + this.h / 2, BB.PAL.white);
        BB.FX.splat(this.x + this.w / 2, this.y + this.h / 2, "#ffd34d");
        BB.emit("score", { amount: def.score, x: this.x + this.w / 2, y: this.y });
      } else {
        // survived: knock it back + stun so it can't instantly re-hit you (one-hit death is unforgiving)
        this.stun = 18;
        this.hitFlash = 12;
        this.vx = dir * kb * 1.6;
        this.vy = -2.6;
        BB.sfx("hit");
      }
    };

    e.update = function (level, player) {
      this.animT++;
      if (this.hitFlash > 0) this.hitFlash--;
      if (this.squashT > 0) this.squashT--;
      if (this.dead) {
        this.deadTimer++;
        this.vy += BB.CFG.GRAVITY;
        this.y += this.vy;
        this.vx *= 0.9; this.x += this.vx;
        if (this.deadTimer > 18) this.removeMe = true;
        return;
      }
      if (this.stun > 0) {
        // knocked back: physics only, no AI (and no contact damage — see level.js)
        this.stun--;
        if (def.gravity) { this.vy += BB.CFG.GRAVITY; if (this.vy > 8) this.vy = 8; }
        this.vx *= 0.86;
        BB._moveX(this, level);
        BB._moveY(this, level);
        return;
      }
      def.ai(e, level, player);
      if (def.gravity) {
        this.vy += BB.CFG.GRAVITY;
        if (this.vy > 8) this.vy = 8;
      }
      BB._moveX(this, level);
      BB._moveY(this, level);
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.05);
    };

    e.draw = function (ctx, cam) {
      const frames = def.frames;
      let name = frames[Math.floor(this.animT / 10) % frames.length];
      const faceLeft = this.face < 0;
      let ox = 0, oy = 0;
      if (this.shake > 0.2) ox = (Math.random() - 0.5) * this.shake * 2;
      // Sprites are authored larger than the (fair) collision box: center the art
      // horizontally over the hitbox and sit its feet on the hitbox bottom, so any
      // sprite size renders grounded and centred regardless of the box dims.
      const s0 = BB.spr(name);
      if (s0) { ox += Math.round(this.w / 2 - s0.width / 2); oy += (this.h - s0.height); }
      if (this.dead) {
        ctx.globalAlpha = Math.max(0, 1 - this.deadTimer / 18);
      }
      // squash-and-stretch when just pogo-bounced
      const sq = this.squashT > 0;
      if (sq) {
        const cx = Math.round(this.x + this.w / 2 - cam.x), by = Math.round(this.y + this.h - cam.y);
        const k = this.squashT / 6;
        ctx.save(); ctx.translate(cx, by); ctx.scale(1 + 0.35 * k, 1 - 0.35 * k); ctx.translate(-cx, -by);
      }
      // waddle/roll rotation (e.g. ketchup rocking as it trundles) — pivot at feet-center
      const rt = this.rot && Math.abs(this.rot) > 0.001;
      if (rt) {
        const px = Math.round(this.x + this.w / 2 - cam.x), py = Math.round(this.y + this.h - cam.y);
        ctx.save(); ctx.translate(px, py); ctx.rotate(this.rot); ctx.translate(-px, -py);
      }
      const telegraph = ((this.kind === "chilli" && this.state === "wind") || (this.kind === "pickle" && this.state === "crouch") || this.preHop) && Math.floor(this.animT / 3) % 2 === 0;
      if ((this.hitFlash > 0 && Math.floor(this.hitFlash / 2) % 2 === 0) || telegraph) {
        const w = BB.sprTint(name, "#ffffff");
        if (w) {
          if (faceLeft) { ctx.save(); ctx.translate(Math.round(this.x - cam.x + ox + w.width), Math.round(this.y - cam.y + oy)); ctx.scale(-1, 1); ctx.drawImage(w, 0, 0); ctx.restore(); }
          else ctx.drawImage(w, Math.round(this.x - cam.x + ox), Math.round(this.y - cam.y + oy));
        }
      } else {
        BB.drawSprOutlined(ctx, name, this.x - cam.x + ox, this.y - cam.y + oy, faceLeft, "#0d0a16");
      }
      if (rt) ctx.restore();
      if (sq) ctx.restore();
      ctx.globalAlpha = 1;
    };

    // sprite bigger than hitbox? align: sprites are ~ sized to hitbox; nudge
    return e;
  };
})();
