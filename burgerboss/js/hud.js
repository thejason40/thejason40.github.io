/* Burger Boss — bitmap font (5x7) + HUD. The font is used everywhere for
   crisp NES-style text; no browser fonts on the canvas. */
(function () {
  "use strict";
  const BB = window.BB;

  const G = {};
  function d(ch, rows) { G[ch] = rows; }
  d("A", ["01110","10001","10001","11111","10001","10001","10001"]);
  d("B", ["11110","10001","11110","10001","10001","10001","11110"]);
  d("C", ["01111","10000","10000","10000","10000","10000","01111"]);
  d("D", ["11110","10001","10001","10001","10001","10001","11110"]);
  d("E", ["11111","10000","11110","10000","10000","10000","11111"]);
  d("F", ["11111","10000","11110","10000","10000","10000","10000"]);
  d("G", ["01111","10000","10000","10111","10001","10001","01111"]);
  d("H", ["10001","10001","10001","11111","10001","10001","10001"]);
  d("I", ["11111","00100","00100","00100","00100","00100","11111"]);
  d("J", ["00111","00010","00010","00010","10010","10010","01100"]);
  d("K", ["10001","10010","10100","11000","10100","10010","10001"]);
  d("L", ["10000","10000","10000","10000","10000","10000","11111"]);
  d("M", ["10001","11011","10101","10101","10001","10001","10001"]);
  d("N", ["10001","11001","10101","10101","10011","10001","10001"]);
  d("O", ["01110","10001","10001","10001","10001","10001","01110"]);
  d("P", ["11110","10001","10001","11110","10000","10000","10000"]);
  d("Q", ["01110","10001","10001","10001","10101","10010","01101"]);
  d("R", ["11110","10001","10001","11110","10100","10010","10001"]);
  d("S", ["01111","10000","10000","01110","00001","00001","11110"]);
  d("T", ["11111","00100","00100","00100","00100","00100","00100"]);
  d("U", ["10001","10001","10001","10001","10001","10001","01110"]);
  d("V", ["10001","10001","10001","10001","10001","01010","00100"]);
  d("W", ["10001","10001","10001","10101","10101","11011","10001"]);
  d("X", ["10001","10001","01010","00100","01010","10001","10001"]);
  d("Y", ["10001","10001","01010","00100","00100","00100","00100"]);
  d("Z", ["11111","00001","00010","00100","01000","10000","11111"]);
  d("0", ["01110","10011","10101","10101","11001","10001","01110"]);
  d("1", ["00100","01100","00100","00100","00100","00100","01110"]);
  d("2", ["01110","10001","00001","00110","01000","10000","11111"]);
  d("3", ["11110","00001","00001","01110","00001","00001","11110"]);
  d("4", ["00010","00110","01010","10010","11111","00010","00010"]);
  d("5", ["11111","10000","11110","00001","00001","10001","01110"]);
  d("6", ["01110","10000","10000","11110","10001","10001","01110"]);
  d("7", ["11111","00001","00010","00100","01000","01000","01000"]);
  d("8", ["01110","10001","10001","01110","10001","10001","01110"]);
  d("9", ["01110","10001","10001","01111","00001","00001","01110"]);
  d(" ", ["00000","00000","00000","00000","00000","00000","00000"]);
  d("-", ["00000","00000","00000","11111","00000","00000","00000"]);
  d(":", ["00000","00100","00000","00000","00000","00100","00000"]);
  d(".", ["00000","00000","00000","00000","00000","01100","01100"]);
  d("!", ["00100","00100","00100","00100","00100","00000","00100"]);
  d("/", ["00001","00010","00100","00100","01000","10000","10000"]);
  d("'", ["00100","00100","00000","00000","00000","00000","00000"]);
  d(",", ["00000","00000","00000","00000","01100","01100","01000"]);
  d("*", ["01010","11111","11111","11111","01110","00100","00000"]); // heart
  d("(", ["00010","00100","01000","01000","01000","00100","00010"]);
  d(")", ["01000","00100","00010","00010","00010","00100","01000"]);
  d("_", ["00000","00000","00000","00000","00000","00000","11111"]);
  d("?", ["01110","10001","00010","00100","00100","00000","00100"]);

  BB.FONT = G;
  BB.textWidth = (str, scale, spacing) => {
    scale = scale || 1; spacing = spacing == null ? 1 : spacing;
    return str.length * (5 * scale + spacing * scale) - spacing * scale;
  };

  BB.text = function (ctx, str, x, y, color, scale, opts) {
    scale = scale || 1;
    opts = opts || {};
    const spacing = opts.spacing == null ? 1 : opts.spacing;
    const gap = 5 * scale + spacing * scale;
    str = String(str).toUpperCase();
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (let i = 0; i < str.length; i++) {
      const gl = G[str[i]] || G["?"];
      if (opts.shadow) drawGlyph(ctx, gl, cx + scale, cy + scale, opts.shadow, scale);
      if (opts.outline) {
        for (let ox = -scale; ox <= scale; ox += scale)
          for (let oy = -scale; oy <= scale; oy += scale)
            if (ox || oy) drawGlyph(ctx, gl, cx + ox, cy + oy, opts.outline, scale);
      }
      drawGlyph(ctx, gl, cx, cy, color, scale);
      cx += gap;
    }
    return cx;
  };

  BB.textCentered = function (ctx, str, cxCenter, y, color, scale, opts) {
    const w = BB.textWidth(str, scale, opts && opts.spacing);
    return BB.text(ctx, str, Math.round(cxCenter - w / 2), y, color, scale, opts);
  };

  function drawGlyph(ctx, gl, x, y, color, scale) {
    ctx.fillStyle = color;
    for (let r = 0; r < 7; r++) {
      const row = gl[r];
      for (let c = 0; c < 5; c++) {
        if (row[c] === "1") ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
      }
    }
  }

  // ---------------- HUD ----------------
  BB.drawHUD = function (ctx, game, level) {
    const W = BB.W;
    // top status bar
    ctx.fillStyle = "rgba(8,6,18,0.62)";
    ctx.fillRect(0, 0, W, 12);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 11, W, 1);

    // score
    BB.text(ctx, "SCORE", 4, 2, "#9fb0ff", 1);
    BB.text(ctx, pad(game.score, 6), 34, 2, "#ffffff", 1);

    // level name center
    BB.textCentered(ctx, level.name, W / 2, 2, BB.WORLDS[level.world].accent, 1);

    // tomato ammo (icon + count)
    const tomX = W - 86;
    BB.drawSpr(ctx, "tomato", tomX, 2, false);
    BB.text(ctx, "X" + game.tomatoesDisplay, tomX + 9, 2, "#ffd7c0", 1);

    // lives: chef-head 1UP icon + count (NOT a heart — this is lives, not HP)
    const lifeX = W - 40;
    BB.drawSpr(ctx, "chef_head", lifeX, 2, false);
    BB.text(ctx, "X" + game.lives, lifeX + 10, 2, "#ffffff", 1);

    // world tag flash on level start
    if (level.t < 120) {
      const a = level.t < 90 ? 1 : (120 - level.t) / 30;
      ctx.globalAlpha = a;
      const pal = BB.WORLDS[level.world];
      BB.textCentered(ctx, pal.name, W / 2, 96, "#fff", 2, { outline: "#000" });
      BB.textCentered(ctx, "STAGE " + level.name, W / 2, 120, pal.accent, 1, { outline: "#000" });
      ctx.globalAlpha = 1;
    }

    // boss HP bar — framed + segmented, one tick per HP
    if (level.boss && level.boss.active && !level.boss.dead) {
      const b = level.boss;
      const bw = 148, bx = Math.round((W - bw) / 2), by = 210, bh = 9;
      ctx.fillStyle = "rgba(0,0,0,0.78)"; ctx.fillRect(bx - 5, by - 15, bw + 10, bh + 20);
      BB.textCentered(ctx, b.name, W / 2, by - 11, "#ffe14d", 1, { outline: "#000" });
      ctx.fillStyle = "#000"; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      ctx.fillStyle = "#2a0604"; ctx.fillRect(bx, by, bw, bh);
      const n = b.maxhp, segW = bw / n;
      for (let i = 0; i < n; i++) {
        if (i < b.hp) {
          ctx.fillStyle = b.def.color;
          ctx.fillRect(Math.round(bx + i * segW) + 1, by + 1, Math.ceil(segW) - 1, bh - 2);
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.fillRect(Math.round(bx + i * segW) + 1, by + 1, Math.ceil(segW) - 1, 2);
        }
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(Math.round(bx + i * segW), by, 1, bh);
      }
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1;
      ctx.strokeRect(bx - 2.5, by - 2.5, bw + 5, bh + 5);
    }
  };

  function pad(n, w) {
    let s = "" + Math.floor(n);
    while (s.length < w) s = "0" + s;
    return s;
  }
  BB.pad = pad;
})();
