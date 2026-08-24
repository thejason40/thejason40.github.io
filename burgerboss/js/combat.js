/* Burger Boss — combat objects: thrown tomatoes, pickups, spatula hitbox.
   Resolution against enemies happens in level.js; these hold state + visuals. */
(function () {
  "use strict";
  const BB = window.BB;
  const C = BB.CFG;

  // ---- Thrown tomato (ranged, heavy damage, limited ammo) ----
  BB.Tomato = function (x, y, dir) {
    return {
      type: "tomato",
      x, y, w: 6, h: 6,
      vx: dir * C.TOMATO_VX,
      vy: C.TOMATO_VY,
      dir,
      spin: 0,
      dead: false,
      dmg: 3,
      trail: [],
      update(level) {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 6) this.trail.shift();
        this.vy += C.TOMATO_GRAV;
        this.x += this.vx;
        this.y += this.vy;
        this.spin += 0.5 * (this.dir || 1);
        // tile collision -> splat
        if (level.solidAt(this.x + 3, this.y + 3) ||
            this.x < level.leftBound - 8 ||
            this.x > level.pxWidth + 8 ||
            this.y > level.pxHeight + 16) {
          this.splat(level);
        }
      },
      splat(level) {
        if (this.dead) return;
        this.dead = true;
        BB.FX.splat(this.x + 3, this.y + 3, BB.PAL.tomato);
        BB.sfx("splat");
      },
      draw(ctx, cam) {
        const s = BB.spr("tomato");
        if (!s) return;
        // fading arc trail
        for (let i = 0; i < this.trail.length; i++) {
          const tp = this.trail[i];
          ctx.globalAlpha = (i / this.trail.length) * 0.4;
          ctx.fillStyle = BB.PAL.tomatoSh;
          ctx.fillRect(Math.round(tp.x - cam.x + 1), Math.round(tp.y - cam.y + 1), 4, 4);
        }
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(Math.round(this.x - cam.x + 3), Math.round(this.y - cam.y + 3));
        ctx.rotate(this.spin);
        ctx.drawImage(s, -s.width / 2, -s.height / 2);
        ctx.restore();
      },
    };
  };

  // ---- Tomato pickup (grants 5 throwables) ----
  BB.TomatoPickup = function (x, y) {
    return {
      type: "pickup_tomato",
      x, y, w: 12, h: 12,
      bob: BB.rng() * Math.PI * 2,
      taken: false,
      update() { this.bob += 0.1; },
      collect(player) {
        this.taken = true;
        player.tomatoes = Math.min(9, player.tomatoes + C.TOMATO_START);
        BB.sfx("pickup");
        BB.FX.popup(this.x + 6, this.y - 2, "+5", "#ffd34d");
        BB.FX.spark(this.x + 6, this.y + 6, BB.PAL.tomato);
      },
      draw(ctx, cam) {
        const off = Math.sin(this.bob) * 2;
        // red glow (a tomato, not a coin)
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = "rgba(226,59,47,0.55)";
        ctx.beginPath();
        ctx.arc(this.x + 6 - cam.x, this.y + 6 - cam.y + off, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        BB.drawSprOutlined(ctx, "tomato_pickup", this.x - 2 - cam.x, this.y - 2 + off - cam.y, false, "#0d0a16");
      },
    };
  };

  // ---- Spatula active hitbox from a swinging player ----
  BB.spatulaHitbox = function (player) {
    const reach = C.SPATULA_REACH;
    const h = C.SPATULA_H;
    const y = player.y + 2;
    if (player.face < 0) {
      return { x: player.x - reach, y, w: reach + 4, h };
    }
    return { x: player.x + player.w - 4, y, w: reach + 4, h };
  };
})();
