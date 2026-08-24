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

  // ---- Grease trail: a hot puddle the fried egg oozes onto the floor. Deadly to touch,
  //      it sizzles for ~1.8s then evaporates. Lives in eprojectiles (hits the chef on contact). ----
  BB.GreaseTrail = function (x, y) {
    return {
      type: "greasetrail", x, y, w: 10, h: 4, dead: false, t: 0, life: 108,
      hitbox() { return { x: this.x + 1, y: this.y + 1, w: this.w - 2, h: this.h - 1 }; },
      update() { if (++this.t >= this.life) this.dead = true; },
      draw(ctx, cam) {
        const dx = Math.round(this.x - cam.x), dy = Math.round(this.y - cam.y);
        const k = this.t / this.life, a = k > 0.7 ? (1 - (k - 0.7) / 0.3) : 1;
        ctx.globalAlpha = a;
        ctx.fillStyle = "#7a4e0a"; ctx.fillRect(dx, dy + 1, this.w, this.h - 1);   // dark rim
        ctx.fillStyle = "#ff7a20"; ctx.fillRect(dx + 1, dy + 1, this.w - 2, 2);     // hot body
        ctx.fillStyle = "#ffe14d";                                                   // sizzling bubbles
        const b = (this.t >> 2) % 3;
        ctx.fillRect(dx + 2 + b * 2, dy, 1, 1); ctx.fillRect(dx + this.w - 3 - b, dy, 1, 1);
        ctx.globalAlpha = 1;
      },
    };
  };

  // ---- Fry-missile: a single fried potato the fry launches. It HOMES on the chef with a
  //      limited turn rate (so a jump/juke can shake it), can be knocked out of the air with
  //      the spatula or a tomato (destroyable), and fizzles after ~5s. Fair-play limits live in
  //      the fry AI: one active at a time, a per-fry cap, and never fired at point-blank range. ----
  BB.FryMissile = function (x, y) {
    return {
      type: "frymissile", destroyable: true, x, y, w: 7, h: 7,
      vx: 0, vy: 0, dead: false, t: 0, life: 300, spin: 0, trail: [],
      hitbox() { return { x: this.x, y: this.y, w: this.w, h: this.h }; },
      update(level) {
        this.t++;
        const p = level.player;
        const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
        const want = Math.atan2((p.y + p.h / 2 - 2) - cy, (p.x + p.w / 2) - cx);
        let cur = this.t <= 1 ? want : Math.atan2(this.vy, this.vx);   // launch straight at the chef
        let d = want - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const maxTurn = 0.075;                                          // limited turn → juke-able
        cur += Math.max(-maxTurn, Math.min(maxTurn, d));
        const sp = 1.9; this.vx = Math.cos(cur) * sp; this.vy = Math.sin(cur) * sp;
        this.trail.push({ x: cx, y: cy }); if (this.trail.length > 6) this.trail.shift();
        this.x += this.vx; this.y += this.vy; this.spin += 0.4;
        if (this.t > this.life || this.x < level.leftBound - 24 || this.x > level.pxWidth + 24 || this.y > level.pxHeight + 24) {
          this.dead = true; BB.FX.poof(cx, cy, "#ffd85a");
        }
      },
      burst() { if (this.dead) return; this.dead = true; BB.FX.poof(this.x + 3, this.y + 3, "#ffd85a"); BB.FX.spark(this.x + 3, this.y + 3, "#ff7a20"); BB.sfx && BB.sfx("defeat"); },
      draw(ctx, cam) {
        for (let i = 0; i < this.trail.length; i++) {
          const tp = this.trail[i]; ctx.globalAlpha = (i / this.trail.length) * 0.4;
          ctx.fillStyle = "#a06a10"; ctx.fillRect(Math.round(tp.x - cam.x - 1), Math.round(tp.y - cam.y - 1), 2, 2);
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(Math.round(this.x + this.w / 2 - cam.x), Math.round(this.y + this.h / 2 - cam.y)); ctx.rotate(this.spin);
        ctx.fillStyle = "#0d0a16"; ctx.fillRect(-2, -4, 4, 8);        // dark outline
        ctx.fillStyle = "#e8b830"; ctx.fillRect(-1, -3, 2, 6);        // fry body
        ctx.fillStyle = "#ffd85a"; ctx.fillRect(-1, -3, 1, 5);        // highlight
        ctx.restore();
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
        // World 1 keeps mustard simple and HONEST: a plain hopper — no ranged spit, and no
        // ominous wind-up flash that leads nowhere. The ranged squirt is a world-2+ escalation.
        if (level.world < 2) {
          e.vx = e.face * this.speed;
          if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
          if (e.onGround && e.timer % 128 === 0) e.vy = -3.4;         // an occasional little hop
          e.preHop = e.onGround && (e.timer % 128) >= 122;            // short pre-hop cue that pays off
          e.squirt = false;
          return;
        }
        // World 2+: patrol → rear back (telegraph) → SPIT an arcing blob, then a small hop.
        const dx = (player.x + player.w / 2) - (e.x + e.w / 2);
        const cycle = e.timer % 150;
        if (cycle < 100) {                    // patrol
          e.vx = e.face * this.speed;
          if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
          e.squirt = false; e.fired = false;
        } else if (cycle < 130) {             // plant + rear back — telegraph (~0.5s)
          e.vx *= 0.5;
          if (Math.abs(dx) < 140) e.face = dx < 0 ? -1 : 1; // aim at the chef
          e.preHop = true; e.squirt = true;
        } else {                              // FIRE window: spit ONCE as soon as it's grounded
          e.preHop = false; e.squirt = false;
          if (!e.fired && e.onGround) {
            e.fired = true;
            e.vy = -2.6; e.vx = e.face * 0.5;
            level.eprojectiles.push(BB.MustardBlob(e.x + e.w / 2 - 2, e.y + 3, e.face));
            BB.sfx && BB.sfx("hit");
          } else e.vx = e.face * this.speed * 0.6;
        }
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
      // Skitters, and from mid-range launches a HOMING fry-missile you must jump/juke or knock
      // out of the air. Fair-play limits: one missile active at a time, at most 2 per fry, a
      // cooldown, and it never fires when you're point-blank (stay close to fight it melee).
      w: 9, h: 14, hp: 1, speed: 1.15, score: 100, sprite: "fry",
      frames: ["fry"], gravity: true, edgeTurn: true,
      ai(e, level, player) {
        e.timer = (e.timer || 0) + 1;
        e.state = e.state || "skitter";
        const dx = (player.x + player.w / 2) - (e.x + e.w / 2);
        const dy = (player.y + player.h / 2) - (e.y + e.h / 2);
        const dist = Math.hypot(dx, dy);
        if (e.state === "aim") {                       // brief telegraph, then fire
          e.vx *= 0.3; e.preHop = true;
          if (e.timer - e.aimStart >= 22) {
            e.preHop = false; e.state = "skitter";
            if (dist > 58) {                           // abort if the chef rushed in during the wind-up
              e.missilesFired = (e.missilesFired || 0) + 1;
              e.cool = e.timer + 150;
              level.eprojectiles.push(BB.FryMissile(e.x + e.w / 2 - 3, e.y + 1));
              BB.sfx && BB.sfx("hit");
            }
          }
          return;
        }
        // skitter movement (bursts + a short readable pause)
        e.vx = e.face * this.speed;
        const ph = e.timer % 40;
        if (ph < 26) e.vx *= (ph % 8 < 4 ? 1.15 : 1);
        else e.vx *= 0.15;
        if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
        // decide to launch: mid-range only, one at a time, capped, off cooldown, roughly level
        const activeMissile = level.eprojectiles.some((b) => b.type === "frymissile" && !b.dead);
        if (level.world >= 2 && e.onGround && !activeMissile && (e.missilesFired || 0) < 2 &&
            e.timer >= (e.cool || 0) && dist > 62 && dist < 190 && Math.abs(dy) < 64) {
          e.state = "aim"; e.aimStart = e.timer;
          e.face = dx < 0 ? -1 : 1;
        }
      },
    },
    egg: {
      // Oozes a hot GREASE TRAIL onto the floor as it crawls — a deadly patch that lingers
      // ~1.8s then evaporates, so the ground it just crossed stays dangerous for a moment.
      w: 11, h: 11, hp: 2, speed: 0.35, score: 150, sprite: "egg",
      frames: ["egg"], gravity: true, edgeTurn: true,
      ai(e, level) {
        e.vx = e.face * this.speed;
        if (e.onGround && (wallAhead(e, level, e.face) || !groundAhead(e, level, e.face))) e.face *= -1;
        e.timer = (e.timer || 0) + 1;
        if (e.onGround && e.timer % 20 === 0) level.eprojectiles.push(BB.GreaseTrail(e.x + e.w / 2 - 5, e.y + e.h - 4));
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
