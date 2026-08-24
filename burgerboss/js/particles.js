/* Burger Boss — particles + floating popups. Pooled, cheap. */
(function () {
  "use strict";
  const BB = window.BB;

  const parts = [];
  const pops = [];
  const stars = []; // impact stars (hit feedback)

  function spawn(p) { parts.push(p); }

  BB.FX = {
    reset() { parts.length = 0; pops.length = 0; stars.length = 0; },

    // big readable impact star at a hit point (scale >1 for heavy hits / pogo)
    impact(x, y, col, scale) {
      stars.push({ x, y, t: 0, life: 13, col: col || "#fffbe0", scale: scale || 1 });
      this.spark(x, y, "#fff6b0");
      if (scale && scale > 1.3) this.spark(x, y, "#ffffff");
    },

    dust(x, y, dir) {
      for (let i = 0; i < 4; i++) {
        spawn({
          x, y, vx: (BB.rng() - 0.5) * 0.8 - dir * 0.6,
          vy: -BB.rng() * 0.8 - 0.2, g: 0.06,
          life: 16 + BB.rng() * 8, t: 0, r: 1 + BB.rng() * 1.5,
          col: "rgba(255,255,255,0.7)", fade: true,
        });
      }
    },
    land(x, y) {
      for (let i = 0; i < 6; i++) {
        spawn({
          x, y, vx: (BB.rng() - 0.5) * 2.2, vy: -BB.rng() * 0.6, g: 0.08,
          life: 14, t: 0, r: 1 + BB.rng(), col: "rgba(230,230,255,0.6)", fade: true,
        });
      }
    },
    spark(x, y, col) {
      for (let i = 0; i < 8; i++) {
        const a = BB.rng() * Math.PI * 2;
        const sp = 1 + BB.rng() * 2.4;
        spawn({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.02,
          life: 12, t: 0, r: 1 + BB.rng() * 1.5, col: col || "#fff6b0", fade: true,
        });
      }
    },
    splat(x, y, col) {
      for (let i = 0; i < 12; i++) {
        const a = BB.rng() * Math.PI * 2;
        const sp = 0.6 + BB.rng() * 2.6;
        spawn({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 0.14,
          life: 22 + BB.rng() * 10, t: 0, r: 1 + BB.rng() * 2,
          col: col || BB.PAL.tomato, fade: true,
        });
      }
    },
    poof(x, y, col) {
      for (let i = 0; i < 10; i++) {
        const a = BB.rng() * Math.PI * 2;
        const sp = 0.4 + BB.rng() * 1.8;
        spawn({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, g: 0.03,
          life: 18 + BB.rng() * 8, t: 0, r: 1.5 + BB.rng() * 2.2,
          col: col || "rgba(255,255,255,0.8)", fade: true,
        });
      }
    },
    popup(x, y, text, col) {
      pops.push({ x, y, text, col: col || "#fff", t: 0, life: 44 });
    },

    update() {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.t++;
        p.vy += p.g;
        p.x += p.vx;
        p.y += p.vy;
        if (p.t >= p.life) parts.splice(i, 1);
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i];
        q.t++;
        q.y -= 0.4;
        if (q.t >= q.life) pops.splice(i, 1);
      }
      for (let i = stars.length - 1; i >= 0; i--) {
        stars[i].t++;
        if (stars[i].t >= stars[i].life) stars.splice(i, 1);
      }
    },

    draw(ctx, cam) {
      for (const p of parts) {
        const a = p.fade ? Math.max(0, 1 - p.t / p.life) : 1;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.col;
        const r = Math.max(1, p.r);
        ctx.fillRect(Math.round(p.x - cam.x - r / 2), Math.round(p.y - cam.y - r / 2), Math.ceil(r), Math.ceil(r));
      }
      ctx.globalAlpha = 1;
      // impact stars — a growing 4-point star, reads as a solid HIT
      for (const s of stars) {
        const k = s.t / s.life;
        const rad = (3 + k * 7) * (s.scale || 1);
        const arm = Math.max(1, rad * (1 - k * 0.4));
        const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y);
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = s.col;
        ctx.fillRect(x - 1, y - arm, 3, arm * 2);       // vertical
        ctx.fillRect(x - arm, y - 1, arm * 2, 3);       // horizontal
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillRect(x - 1, y - 1, 3, 3);               // core
      }
      ctx.globalAlpha = 1;
    },
    drawPopups(ctx, cam) {
      ctx.textAlign = "center";
      for (const q of pops) {
        const a = Math.max(0, 1 - q.t / q.life);
        ctx.globalAlpha = a;
        const x = Math.round(q.x - cam.x);
        const y = Math.round(q.y - cam.y);
        ctx.font = "bold 8px 'Courier New',monospace";
        ctx.fillStyle = "#000";
        ctx.fillText(q.text, x + 1, y + 1);
        ctx.fillStyle = q.col;
        ctx.fillText(q.text, x, y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "left";
    },
  };
})();
