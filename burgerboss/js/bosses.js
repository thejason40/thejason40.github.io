/* Burger Boss — bosses (one per world). Telegraphed patterns, HP bar.
   World 1: THE BIG SQUEEZE (giant ketchup bottle). Others scaffolded and
   refined world-by-world as the build reaches them. */
(function () {
  "use strict";
  const BB = window.BB;

  const BOSS_DEF = {
    1: { name: "THE BIG SQUEEZE", hp: 14, sprite: "ketchup_big", tint: null, color: "#e23b2f", blob: "#e23b2f", pattern: "hopSquirt" },
    2: { name: "GENERAL GRINDER", hp: 18, sprite: "mustard_big", tint: null, color: "#ffcf3a", blob: "#ffcf3a", pattern: "slideVolley" },
    3: { name: "BRAIN FREEZE", hp: 20, sprite: "brainfreeze_big", tint: null, color: "#8ad0f0", blob: "#bfeaff", pattern: "floatDrop", float: true },
    4: { name: "LORD HABANERO", hp: 24, sprite: "habanero_big", tint: null, color: "#ff5a3a", blob: "#ff7a20", pattern: "dashSmash" },
  };

  // enemy projectile (boss blobs)
  BB.EBlob = function (x, y, vx, vy, color) {
    return {
      type: "eblob", x, y, w: 6, h: 6, vx, vy, color, dead: false, t: 0,
      update(level) {
        this.t++;
        this.vy += 0.14;
        this.x += this.vx; this.y += this.vy;
        if (level.solidAt(this.x + 3, this.y + 3) || this.y > level.pxHeight + 20 ||
            this.x < level.leftBound - 10 || this.x > level.pxWidth + 10) {
          this.dead = true;
          BB.FX.splat(this.x + 3, this.y + 3, this.color);
        }
      },
      hitbox() { return { x: this.x, y: this.y, w: this.w, h: this.h }; },
      draw(ctx, cam) {
        ctx.fillStyle = this.color;
        const x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y);
        ctx.fillRect(x, y, 6, 6);
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(x + 1, y + 1, 2, 2);
      },
    };
  };

  BB.Boss = function (world, x, y) {
    const def = BOSS_DEF[world] || BOSS_DEF[1];
    const b = {
      type: "boss", isBoss: true, def, world,
      x, y, w: 44, h: 64,
      vx: 0, vy: 0, face: -1, onGround: false, vyLand: 0,
      hp: def.hp, maxhp: def.hp,
      state: "intro", timer: 0, cycles: 0,
      hitFlash: 0, iframe: 0, dead: false, removeMe: false,
      active: false, // becomes true after intro
      name: def.name,
    };

    b.hitbox = function () { return { x: this.x + 3, y: this.y + 4, w: this.w - 6, h: this.h - 4 }; };

    b.takeHit = function (dmg, kb, dir, level) {
      if (this.dead || this.iframe > 0 || this.state === "intro" || this.state === "dying") return;
      this.hp -= dmg;
      this.iframe = 10;
      this.hitFlash = 8;
      BB.sfx("bosshit");
      BB.FX.spark(this.x + this.w / 2, this.y + 8, "#fff6b0");
      if (this.hp <= 0) {
        this.hp = 0;
        this.state = "dying";
        this.timer = 0;
        BB.emit("bossdefeated");
      }
    };

    b.spawnBlobs = function (level, n) {
      const cx = this.x + this.w / 2, cy = this.y + 6;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42;
        const sp = 2.4;
        level.eprojectiles.push(BB.EBlob(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 0.6, def.blob));
      }
      BB.sfx("splat");
    };

    b.update = function (level, player) {
      if (this.hitFlash > 0) this.hitFlash--;
      if (this.iframe > 0) this.iframe--;

      if (this.state === "dying") {
        this.timer++;
        this.vy += 0.2; this.y += this.vy * 0.2;
        if (this.timer % 6 === 0) BB.FX.poof(this.x + BB.rand(4, this.w - 4), this.y + BB.rand(4, this.h - 4), def.color);
        if (this.timer === 4) BB.sfx("defeat");
        if (this.timer > 90) { this.removeMe = true; this.dead = true; }
        return;
      }

      this.timer++;
      if (!def.float) { this.vy += BB.CFG.GRAVITY; if (this.vy > 9) this.vy = 9; }
      const toward = player.x + player.w / 2 < this.x + this.w / 2 ? -1 : 1;

      if (this.state === "intro") {
        this.vx = 0;
        if (def.float) this.y += (78 - this.y) * 0.04;
        if (this.timer > 60) { this.state = "wait"; this.timer = 0; this.active = true; }
      } else {
        this["pat_" + def.pattern](level, player, toward);
      }

      if (def.float) {
        this.x = BB.M.clamp(this.x, 24, level.pxWidth - 24 - this.w);
      } else {
        BB._moveX(this, level);
        BB._moveY(this, level);
      }
    };

    b.wallAhead = function (level) {
      const fx = this.face > 0 ? this.x + this.w + 2 : this.x - 2;
      return level.solidAt(fx, this.y + this.h - 6) || this.x <= 24 || this.x + this.w >= level.pxWidth - 24;
    };

    // W1 — hop toward the chef, land, squirt a fan of ketchup blobs
    b.pat_hopSquirt = function (level) {
      const rage = this.hp <= this.maxhp / 2;
      const s = this.state;
      if (s === "wait") { this.vx *= 0.8; this.face = this._toward(level); if (this.timer > (rage ? 40 : 60)) { this.state = "crouch"; this.timer = 0; } }
      else if (s === "crouch") { this.vx *= 0.7; if (this.timer > 18) { this.state = "hop"; this.timer = 0; this.vy = -7.5; this.vx = this.face * (rage ? 2.6 : 1.9); } }
      else if (s === "hop") { if (this.onGround && this.timer > 3) { this.state = "squirt"; this.timer = 0; this.vx = 0; BB.FX.land(this.x + this.w / 2, this.y + this.h); } }
      else if (s === "squirt") { this.vx = 0; if (this.timer === 10) this.spawnBlobs(level, rage ? 5 : 3); if (this.timer > 34) { this.state = "wait"; this.timer = 0; } }
      else this.state = "wait";
    };

    // W2 — General Grinder: rear-back tell, then slide-charge; or a 3-shot horizontal volley
    b.pat_slideVolley = function (level, player) {
      const rage = this.hp <= this.maxhp / 2;
      const s = this.state;
      if (s === "wait") { this.vx *= 0.85; this.face = this._toward(level); this.shake = 0; if (this.timer > (rage ? 34 : 52)) { this.state = BB.rng() < 0.5 ? "rear" : "volley"; this.timer = 0; } }
      else if (s === "rear") { this.vx = -this.face * 0.4; this.shake = 2.2; if (this.timer > 26) { this.state = "slide"; this.timer = 0; this.shake = 0; this.vx = this.face * (rage ? 4.4 : 3.4); } }
      else if (s === "slide") { if (this.wallAhead(level) || this.timer > 46) { this.state = "wait"; this.timer = 0; this.vx = 0; } }
      else if (s === "volley") {
        this.vx *= 0.8; this.face = this._toward(level);
        if (this.timer === 12 || this.timer === 24 || this.timer === 36) {
          const cy = this.y + this.h * 0.5;
          level.eprojectiles.push(BB.EBlob(this.x + (this.face > 0 ? this.w : 0), cy, this.face * 3.0, -0.3, def.blob));
          BB.sfx("splat");
        }
        if (this.timer > 46) { this.state = "wait"; this.timer = 0; }
      } else this.state = "wait";
    };

    // W3 — Brain Freeze: floats, drifts toward the chef, drops icicles (pogo up to hit it)
    b.pat_floatDrop = function (level, player) {
      const rage = this.hp <= this.maxhp / 2;
      this.face = this._toward(level);
      const targetY = 78 + Math.sin(this.timer * 0.05) * 12;
      this.y += (targetY - this.y) * 0.06;
      const px = player.x + player.w / 2, cx = this.x + this.w / 2;
      this.x += Math.sign(px - cx) * (rage ? 0.7 : 0.45);
      const s = this.state;
      if (s === "wait") { if (this.timer > (rage ? 30 : 48)) { this.state = "drop"; this.timer = 0; } }
      else if (s === "drop") {
        this.shake = 1.5;
        if (this.timer === 16) {
          const n = rage ? 3 : 1;
          for (let i = 0; i < n; i++) level.eprojectiles.push(BB.EBlob(this.x + this.w / 2 + (i - (n - 1) / 2) * 12, this.y + this.h, (i - (n - 1) / 2) * 0.6, 1.4, def.blob));
          BB.sfx("splat"); this.shake = 0;
        }
        if (this.timer > 34) { this.state = "wait"; this.timer = 0; }
      } else this.state = "wait";
    };

    // W4 — Lord Habanero: wind-up + fiery dash leaving embers, or a leap-smash with shockwave
    b.pat_dashSmash = function (level, player) {
      const rage = this.hp <= this.maxhp / 2;
      const s = this.state;
      if (s === "wait") { this.vx *= 0.85; this.face = this._toward(level); if (this.timer > (rage ? 26 : 42)) { this.state = BB.rng() < 0.55 ? "wind" : "leap"; this.timer = 0; } }
      else if (s === "wind") { this.shake = 2.5; this.vx *= 0.7; if (this.timer > 24) { this.state = "dash"; this.timer = 0; this.shake = 0; this.vx = this.face * (rage ? 5.0 : 4.0); } }
      else if (s === "dash") { if (this.timer % 4 === 0) BB.FX.spark(this.x + this.w / 2, this.y + this.h, "#ff7a20"); if (this.wallAhead(level) || this.timer > 42) { this.state = "wait"; this.timer = 0; this.vx = 0; } }
      else if (s === "leap") {
        if (this.onGround && this.timer <= 1) { this.vy = -8.5; this.vx = this.face * 2.2; }
        if (this.onGround && this.timer > 3) {
          this.state = "wait"; this.timer = 0; BB.FX.land(this.x + this.w / 2, this.y + this.h); this.shake = 3;
          const sp = 2.6, n = rage ? 4 : 3;
          for (let i = 0; i < n; i++) { const a = (i + 1) * 0.32; level.eprojectiles.push(BB.EBlob(this.x + this.w / 2, this.y + this.h - 6, -Math.cos(a) * sp, -1.6, def.blob)); level.eprojectiles.push(BB.EBlob(this.x + this.w / 2, this.y + this.h - 6, Math.cos(a) * sp, -1.6, def.blob)); }
        }
      } else this.state = "wait";
    };

    b._toward = function (level) {
      const p = level.player;
      return p.x + p.w / 2 < this.x + this.w / 2 ? -1 : 1;
    };

    b.draw = function (ctx, cam) {
      const s = BB.spr(def.sprite);
      if (!s) return;
      let squash = 1, stretch = 1;
      if (this.state === "crouch" || this.state === "rear" || this.state === "wind") { squash = 1.18; stretch = 0.84; }
      else if ((this.state === "hop" || this.state === "leap") && this.vy < 0) { squash = 0.85; stretch = 1.2; }
      else if (this.state === "dash" || this.state === "slide") { squash = 1.12; stretch = 0.92; }
      else if (def.float) { stretch = 1 + Math.sin(this.timer * 0.1) * 0.04; }
      const dw = this.w, dh = this.h;
      const drawW = dw * squash, drawH = dh * stretch;
      const px = Math.round(this.x - cam.x + (dw - drawW) / 2);
      const py = Math.round(this.y - cam.y + (dh - drawH));
      const flip = this.face > 0;
      const blit = (img, ox, oy) => {
        ctx.save();
        if (flip) { ctx.translate(px + drawW + ox, py + oy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, s.width, s.height, 0, 0, drawW, drawH); }
        else ctx.drawImage(img, px + ox, py + oy, drawW, drawH);
        ctx.restore();
      };
      // warning flash during wind-up states makes the attack telegraph unmistakable
      const tele = (this.state === "crouch" || this.state === "rear" || this.state === "wind") && Math.floor(this.timer / 4) % 2 === 0;
      const src = (this.hitFlash > 0 && Math.floor(this.hitFlash / 2) % 2 === 0)
        ? BB.sprTint(def.sprite, "#ffffff")
        : tele
        ? BB.sprTint(def.sprite, "#ffe07a")
        : (def.tint ? BB.sprTint(def.sprite, def.tint) : s);
      // dark outline so the boss pops off same-hue arenas
      const sil = BB.sprTint(def.sprite, "#0d0a16");
      if (sil) { blit(sil, -1.5, 0); blit(sil, 1.5, 0); blit(sil, 0, -1.5); blit(sil, 0, 1.5); }
      blit(src, 0, 0);
      // angry eyes overlay (upper body of the bottle)
      ctx.fillStyle = "#0d0a16";
      const ex = Math.round(this.x - cam.x + this.w / 2);
      const ey = Math.round(this.y - cam.y + this.h * 0.30);
      // angry angled brows
      ctx.fillRect(ex - 12, ey - 4, 8, 2);
      ctx.fillRect(ex + 4, ey - 4, 8, 2);
      ctx.fillRect(ex - 12, ey, 6, 6);
      ctx.fillRect(ex + 6, ey, 6, 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(ex - 10, ey + 1, 2, 2);
      ctx.fillRect(ex + 8, ey + 1, 2, 2);
    };

    return b;
  };

  BB.BOSS_DEF = BOSS_DEF;
})();
