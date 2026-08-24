/* Burger Boss — level runtime: tiles, entities, camera, parallax, and all
   combat resolution. status becomes "complete" or "died" for the play state. */
(function () {
  "use strict";
  const BB = window.BB;
  const T = BB.TILE;
  const W = BB.W, HH = BB.H;

  // ---- parallax backdrops (drawn procedurally, per world) ----
  function hash(n) { n = (n << 13) ^ n; return ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 0x7fffffff; }
  let VARSEED = 0; // per-stage backdrop variation seed

  BB.drawWorldBackdrop = function (ctx, world, camx, t, variant) {
    const pal = BB.WORLDS[world];
    variant = variant || 0;
    VARSEED = variant * 131;
    if (world === 1) {
      // warm sun glow low behind the skyline
      const sunx = 196 - camx * 0.1;
      const sg = ctx.createRadialGradient(sunx, 152, 6, sunx, 152, 74);
      sg.addColorStop(0, "rgba(255,214,140,0.6)"); sg.addColorStop(1, "rgba(255,150,90,0)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunx, 152, 74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffdd93"; ctx.beginPath(); ctx.arc(sunx, 150, 18, 0, Math.PI * 2); ctx.fill();
      // stars up high
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      for (let i = 0; i < 12; i++) { const sx = ((i * 41 - camx * 0.05) % W + W) % W; const sy = 4 + ((i * 17) % 40); if (sy < 56) ctx.fillRect(sx, sy, 1, 1); }
      // three skyline layers for depth
      drawSkyline(ctx, world, camx * 0.18, 0.5, shade(pal.far, 0.7), pal.farLit, 132, 54, 3);
      drawSkyline(ctx, world, camx * 0.32, 0.78, pal.far, pal.farLit, 152, 44, 3);
      drawSkyline(ctx, world, camx * 0.55, 1.0, pal.mid, pal.farLit, 172, 60, 5);
      // neon BURGER rooftop sign — says "diner strip", not "generic city"
      { const period = 372, o = -(((camx * 0.55 % period) + period) % period);
        for (let x = o; x < W + period; x += period) {
          const sx = x + 36, sy = 96;
          ctx.fillStyle = "rgba(16,6,12,0.8)"; ctx.fillRect(sx - 5, sy - 4, 76, 18);
          ctx.fillStyle = "#2a1620"; ctx.fillRect(sx + 12, sy + 14, 3, 26); ctx.fillRect(sx + 52, sy + 14, 3, 26);
          const glow = 0.55 + 0.35 * Math.sin(t * 0.12);
          ctx.globalAlpha = glow;
          BB.text(ctx, "BURGER", sx, sy, "#ff4a5a", 2, { shadow: "#7a0f18" });
          ctx.globalAlpha = 1;
          BB.drawSpr(ctx, "tomato", sx + 66, sy, false); // little tomato bulb
        } }
      // festival bunting across the top (fills the dead sky, diner-town charm)
      drawBunting(ctx, camx * 0.5, 12);
      // diner storefronts
      drawDinerStrip(ctx, camx * 0.55, 174, t);
      // fireflies
      ctx.fillStyle = "#ffe6a0";
      for (let i = 0; i < 9; i++) { const fx = ((hash(i + VARSEED) * (W + 30) - camx * 0.2 + t * 0.15) % (W + 30) + W + 30) % (W + 30) - 15; const fy = 70 + hash(i + 3) * 80 + Math.sin(t * 0.04 + i) * 6; ctx.globalAlpha = 0.25 + 0.2 * hash(i + 5); ctx.fillRect(fx, fy, 1, 1); }
      ctx.globalAlpha = 1;
    } else if (world === 2) {
      // FACTORY — dense, warm, layered. Back wall + machine housings w/ furnace glow,
      // overhead catwalk + hanging patty-stacks, pipes; stage motif 0 tanks·1 chains·2 gears.
      ctx.fillStyle = shade(pal.far, 0.72); ctx.fillRect(0, 18, W, 158); // back wall
      { const o = -(((camx * 0.2) % 150) + 150) % 150;
        for (let x = o; x < W; x += 150) {
          ctx.fillStyle = shade(pal.far, 0.95); ctx.fillRect(x, 56, 96, 120);
          ctx.fillStyle = "rgba(255,140,45,0.5)"; ctx.fillRect(x + 12, 84, 22, 16); ctx.fillRect(x + 44, 84, 22, 16);
          ctx.fillStyle = "rgba(255,205,130,0.7)"; ctx.fillRect(x + 14, 86, 18, 3); ctx.fillRect(x + 46, 86, 18, 3);
        } }
      // background conveyor carrying patties + stamping presses — it's a PATTY plant
      ctx.fillStyle = shade(pal.mid, 0.5); ctx.fillRect(0, 118, W, 7);
      ctx.fillStyle = shade(pal.mid, 0.32); { const cs = -((t * 1.3) % 12); for (let x = cs; x < W; x += 12) ctx.fillRect(x, 120, 6, 3); }
      { const po = -(((camx * 0.45 + t * 0.9) % 64) + 64) % 64; for (let x = po; x < W + 64; x += 64) drawMiniBurger(ctx, x, 113); }
      { const pp = 196, o = -(((camx * 0.45 % pp) + pp) % pp); for (let x = o; x < W + pp; x += pp) { const stamp = Math.abs(Math.sin(t * 0.08)) * 7; ctx.fillStyle = shade(pal.mid, 0.7); ctx.fillRect(x + 22, 70, 22, 32 + stamp); ctx.fillStyle = shade(pal.mid, 0.95); ctx.fillRect(x + 20, 98 + stamp, 26, 6); } }
      drawSkyline(ctx, world, camx * 0.3, 0.5, pal.far, pal.farLit, 150, 44, 4);
      if (variant === 0) { ctx.fillStyle = shade(pal.far, 1.12); const o0 = -(((camx * 0.35) % 120) + 120) % 120; for (let x = o0; x < W; x += 120) { ctx.fillRect(x, 82, 40, 78); ctx.beginPath(); ctx.arc(x + 20, 82, 20, Math.PI, 0); ctx.fill(); } }
      else if (variant === 2) { for (let i = 0; i < 3; i++) { const gx = 40 + i * 100 - ((camx * 0.3) % 100), gy = 66 + (i % 2) * 30, r = 17; ctx.save(); ctx.translate(gx, gy); ctx.rotate(t * 0.015 * (i % 2 ? -1 : 1)); ctx.fillStyle = shade(pal.far, 1.08); for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-2, -r - 3, 4, 6); } ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = shade(pal.far, 0.8); ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }
      // overhead catwalk across the top with warm lamps (fills dead sky)
      ctx.fillStyle = shade(pal.mid, 0.85); ctx.fillRect(0, 34, W, 6);
      ctx.fillStyle = shade(pal.mid, 1.25); ctx.fillRect(0, 34, W, 1);
      { const o = -(((camx * 0.45) % 40) + 40) % 40; for (let x = o; x < W; x += 40) { ctx.fillStyle = shade(pal.mid, 0.75); ctx.fillRect(x, 40, 2, 9); ctx.fillStyle = "rgba(255,165,65,0.8)"; ctx.beginPath(); ctx.arc(x + 20, 47, 2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(x + 20, 47, 6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; } }
      // hanging patty-stacks on hooks — it's a burger factory
      { const o = -(((camx * 0.5) % 84) + 84) % 84; for (let x = o; x < W; x += 84) { ctx.strokeStyle = "#8a8f98"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 42, 40); ctx.lineTo(x + 42, 56); ctx.stroke(); drawMiniBurger(ctx, x + 38, 56); } }
      // vertical pipes (near)
      ctx.strokeStyle = pal.mid; ctx.lineWidth = 4;
      { const off = -(((camx * 0.55) % 48) + 48) % 48; for (let x = off; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x, 176); ctx.stroke(); } }
      if (variant === 1) { ctx.fillStyle = shade(pal.mid, 1.25); const oc = -(((camx * 0.55) % 60) + 60) % 60; for (let x = oc + 24; x < W; x += 60) for (let y = 40; y < 88; y += 6) ctx.fillRect(x, y, 3, 4); }
      // steam
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      const sc = variant === 1 ? 6 : 4;
      for (let i = 0; i < sc; i++) { const sx = ((i * 66 - camx * 0.5 + t * 0.4) % (W + 40) + W + 40) % (W + 40) - 20; ctx.beginPath(); ctx.arc(sx, 92 + (i % 2) * 20, 12, 0, Math.PI * 2); ctx.fill(); }
    } else if (world === 3) {
      // ICE — stage motif: 0 clear · 1 icicles · 2 crystals; aurora + snow vary
      ctx.globalAlpha = 0.16 + variant * 0.08;
      const ag = ctx.createLinearGradient(0, 0, 0, 90);
      ag.addColorStop(0, variant === 2 ? "#b0a0ff" : "#7affd0"); ag.addColorStop(1, "rgba(120,255,208,0)");
      ctx.fillStyle = ag; ctx.fillRect(0, 0, W, 90);
      ctx.globalAlpha = 1;
      // moon high in the frame
      const mmx = 58 - camx * 0.08; ctx.fillStyle = "#eaf6ff"; ctx.beginPath(); ctx.arc(mmx, 30, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "rgba(170,205,235,0.5)"; ctx.beginPath(); ctx.arc(mmx + 4, 28, 3, 0, Math.PI * 2); ctx.fill();
      drawMountains(ctx, camx * 0.2, shade(pal.far, 0.85), 138);
      drawMountains(ctx, camx * 0.32, pal.far, 152);
      drawMountains(ctx, camx * 0.55, pal.mid, 172);
      drawPines(ctx, camx * 0.5, 168);
      if (variant === 1) { ctx.fillStyle = "#dff4ff"; const oi = -(((camx * 0.5) % 26) + 26) % 26; for (let x = oi; x < W; x += 26) { const h = 8 + hash(x + VARSEED) * 14; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 5, 0); ctx.lineTo(x + 2, h); ctx.closePath(); ctx.fill(); } }
      else if (variant === 2) { ctx.fillStyle = "#cfeeff"; const oc = -(((camx * 0.5) % 44) + 44) % 44; for (let x = oc; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 150); ctx.lineTo(x + 4, 136); ctx.lineTo(x + 8, 150); ctx.closePath(); ctx.fill(); } }
      const flakes = 28 + variant * 14;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < flakes; i++) {
        const sx = (hash(i) * (W + 20) - camx * 0.4 + t * 0.5 * (0.5 + hash(i + 99))) % (W + 20);
        const sy = (hash(i + 7) * HH + t * (0.4 + hash(i) * 0.6)) % HH;
        ctx.globalAlpha = 0.5 + hash(i) * 0.4;
        ctx.fillRect(((sx % (W + 20)) + (W + 20)) % (W + 20) - 10, sy, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;
    } else {
      // CAVE — layered: back magma glow + lava falls + glowing cracks + rock columns,
      // two stalactite layers, floor lava-glow, embers. Stage motif varies density.
      ctx.fillStyle = "rgba(120,22,10,0.45)"; ctx.fillRect(0, 0, W, 176);
      // lava falls (glowing vertical streaks, far)
      { const o = -(((camx * 0.2) % 130) + 130) % 130; for (let x = o; x < W; x += 130) { const g = ctx.createLinearGradient(x, 16, x, 168); g.addColorStop(0, "rgba(255,120,40,0)"); g.addColorStop(1, "rgba(255,90,26,0.5)"); ctx.fillStyle = g; ctx.fillRect(x + 44, 16, 7, 152); ctx.fillStyle = "rgba(255,190,90,0.55)"; ctx.fillRect(x + 46, 16, 2, 152); } }
      // glowing cracks
      ctx.strokeStyle = "rgba(255,90,26,0.32)"; ctx.lineWidth = 2; { const o = -(((camx * 0.25) % 96) + 96) % 96; for (let x = o; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x + 10, 86); ctx.lineTo(x - 4, 118); ctx.stroke(); } }
      // rock columns (midground)
      ctx.fillStyle = shade(pal.mid, 0.65); { const o = -(((camx * 0.4) % 104) + 104) % 104; for (let x = o; x < W; x += 104) { ctx.fillRect(x, 0, 18, 58); ctx.fillRect(x + 2, 150, 16, 26); } }
      // floor lava glow
      const lg = ctx.createLinearGradient(0, 150, 0, HH);
      lg.addColorStop(0, "rgba(255,90,26,0)"); lg.addColorStop(1, "rgba(255,90,26," + (0.32 + variant * 0.06).toFixed(2) + ")");
      ctx.fillStyle = lg; ctx.fillRect(0, 150, W, HH - 150);
      // two stalactite layers (denser)
      ctx.fillStyle = shade(pal.mid, 0.85); { const sp = variant === 1 ? 24 : 32; const off = -(((camx * 0.3) % sp) + sp) % sp; for (let x = off; x < W; x += sp) { const hgt = 12 + hash((x + camx + VARSEED) | 0) * 18; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 7, 0); ctx.lineTo(x + 3, hgt); ctx.closePath(); ctx.fill(); } }
      ctx.fillStyle = pal.mid; { const sp = 44; const off = -(((camx * 0.5) % sp) + sp) % sp; for (let x = off; x < W; x += sp) { const hgt = 16 + hash((x * 3 + camx) | 0) * 22; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 9, 0); ctx.lineTo(x + 4, hgt); ctx.closePath(); ctx.fill(); } }
      const emb = 14 + variant * 6;
      for (let i = 0; i < emb; i++) {
        const ex = ((hash(i) * (W + 20) - camx * 0.4) % (W + 20) + W + 20) % (W + 20) - 10;
        const ey = HH - ((t * (0.5 + hash(i)) + hash(i + 3) * HH) % HH);
        ctx.globalAlpha = 0.6 * (0.4 + hash(i));
        ctx.fillStyle = i % 2 ? "#ff9a2a" : "#ff5a1a";
        ctx.fillRect(ex, ey, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;
    }
  };

  function drawSkyline(ctx, world, camx, alpha, col, litCol, baseY, maxH, step) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    const period = 320;
    const start = Math.floor(camx / 24) - 1;
    for (let i = 0; i < 20; i++) {
      const idx = start + i;
      const bx = idx * 24 - camx;
      if (bx > W || bx < -30) continue;
      const h = 20 + hash(idx * 3 + world + VARSEED) * maxH;
      const bw = 16 + hash(idx * 7 + VARSEED) * 8;
      ctx.fillRect(bx, baseY - h, bw, h + 40);
      // lit windows
      ctx.globalAlpha = alpha;
      ctx.fillStyle = litCol;
      for (let wy = baseY - h + 4; wy < baseY; wy += 7) {
        for (let wx = bx + 3; wx < bx + bw - 2; wx += 6) {
          if (hash((wx * 13 + wy * 7) | 0) > 0.55) ctx.fillRect(wx, wy, 2, 3);
        }
      }
      ctx.fillStyle = col;
    }
    ctx.globalAlpha = 1;
  }

  // pixel-stepped mountains (blocky, matches the NES tile grammar — not smooth triangles)
  function drawMountains(ctx, camx, col, baseY) {
    const w = 90, start = Math.floor(camx / w) - 1, stepH = 6;
    for (let i = 0; i < 6; i++) {
      const idx = start + i;
      const bx = idx * w - camx;
      const h = 60 + hash(idx * 5 + VARSEED) * 40;
      const peak = bx + w / 2;
      for (let y = 0; y < h; y += stepH) {
        const hw = Math.round(((w / 2) * (y / h)) / 4) * 4;      // quantized half-width
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(peak - hw), Math.round(baseY - h + y), (hw * 2) || 3, stepH + 1);
      }
      // blocky snow cap on the top ~third
      ctx.fillStyle = "#ffffff";
      for (let y = 0; y < Math.min(h * 0.35, 22); y += stepH) {
        const hw = Math.round(((w / 2) * (y / h)) / 4) * 4;
        ctx.fillRect(Math.round(peak - hw), Math.round(baseY - h + y), (hw * 2) || 3, stepH + 1);
      }
    }
  }

  // diner storefronts: striped awnings, neon signs, glowing streetlamps, steam
  function drawDinerStrip(ctx, scrollx, baseY, t) {
    const period = 92;
    const off = -(((scrollx % period) + period) % period);
    let idx = 0;
    for (let x = off - period; x < W + period; x += period, idx++) {
      const ax = x + 6, ay = baseY - 8;
      const alt = (Math.round((x + scrollx) / period) % 2 + 2) % 2;
      // awning (alternate red / teal storefronts for density + variety)
      ctx.fillStyle = alt ? "#c9302a" : "#2a8a7a";
      ctx.fillRect(ax, ay, 40, 6);
      ctx.fillStyle = "#f2ead6";
      for (let s = 0; s < 40; s += 8) ctx.fillRect(ax + s, ay, 4, 6);
      ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.fillRect(ax, ay + 6, 40, 1);
      // lit storefront window
      ctx.fillStyle = "rgba(255,214,120,0.6)"; ctx.fillRect(ax + 5, ay + 8, 30, 13);
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(ax + 19, ay + 8, 1, 13); // mullion
      // neon sign: alternate a burger "O" and a diner bar
      ctx.fillStyle = alt ? "#ffe14d" : "#ff5aa0";
      ctx.fillRect(ax + 12, ay - 12, 16, 8);
      ctx.fillStyle = "#2a0810"; ctx.fillRect(ax + 14, ay - 10, 12, 4);
      ctx.fillStyle = alt ? "#ff8a3a" : "#7affd0"; ctx.fillRect(ax + 16, ay - 9, 8, 2);
      // streetlamp between storefronts
      const lx = x + 66;
      ctx.fillStyle = "#241a34"; ctx.fillRect(lx, baseY - 30, 2, 30);
      ctx.fillStyle = "#241a34"; ctx.fillRect(lx - 3, baseY - 30, 8, 2);
      ctx.fillStyle = "#ffd28a";
      ctx.beginPath(); ctx.arc(lx + 1, baseY - 30, 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(lx + 1, baseY - 30, 8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // steam rising from a sidewalk vent
      if (alt) {
        ctx.fillStyle = "rgba(255,255,255,0.10)";
        for (let k = 0; k < 3; k++) {
          const sy = baseY - 6 - ((t * 0.5 + k * 12 + idx * 7) % 40);
          ctx.beginPath(); ctx.arc(x + 40, sy, 3 + k, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  // boss arenas — structurally distinct per world (not just recolored)
  function tiledWall(ctx, pal, camx, litA, litB) {
    const a = shade(pal.mid, litA || 1.15), b = shade(pal.mid, litB || 0.85);
    const ts = 16, sx = -((camx * 0.25) % (ts * 2));
    for (let y = 0; y < 176; y += ts)
      for (let x = sx - ts * 2; x < W + ts; x += ts) {
        const check = ((Math.floor((x - sx) / ts) + Math.floor(y / ts)) % 2) === 0;
        ctx.fillStyle = check ? a : b; ctx.fillRect(x, y, ts, ts);
      }
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 0; y <= 176; y += ts) ctx.fillRect(0, y, W, 1);
  }
  BB.drawBossArena = function (ctx, world, camx, t) {
    const pal = BB.WORLDS[world];
    if (world === 1) {
      // DINER KITCHEN: tiled wall, stainless hood + hanging pans, pass window
      tiledWall(ctx, pal, camx);
      ctx.fillStyle = shade(pal.groundTop, 1.1); ctx.fillRect(0, 0, W, 18);
      ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(0, 4, W, 2);
      ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(0, 16, W, 3);
      for (let x = 24; x < W; x += 40) { ctx.fillStyle = "#9aa0aa"; ctx.fillRect(x, 18, 2, 10); ctx.beginPath(); ctx.arc(x + 1, 30, 4, 0, Math.PI); ctx.fill(); }
      // condiment shelf with bottles (kitchen character)
      { const shx = 70 - camx; ctx.fillStyle = "#5a4a3a"; ctx.fillRect(shx, 64, 74, 3);
        for (let i = 0; i < 5; i++) { const bx = shx + 5 + i * 14; ctx.fillStyle = i % 2 ? "#e23b2f" : "#ffe14d"; ctx.fillRect(bx, 53, 6, 11); ctx.fillStyle = "#c9ccd6"; ctx.fillRect(bx + 1, 50, 4, 3); } }
      // stainless prep counter along the floor
      ctx.fillStyle = "#c2c8d2"; ctx.fillRect(0, 168, W, 8);
      ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(0, 168, W, 2);
    } else if (world === 2) {
      // FACTORY: dark steel wall, rotating gears, conveyor band, pipes
      ctx.fillStyle = shade(pal.mid, 0.7); ctx.fillRect(0, 0, W, 176);
      ctx.fillStyle = shade(pal.mid, 0.55);
      const off = -((camx * 0.3) % 48);
      for (let x = off; x < W; x += 48) ctx.fillRect(x, 0, 6, 176); // pipes
      // gears
      for (let i = 0; i < 3; i++) {
        const gx = 40 + i * 90 - (camx * 0.2) % 90, gy = 60 + (i % 2) * 40, r = 22;
        ctx.save(); ctx.translate(gx, gy); ctx.rotate(t * 0.02 * (i % 2 ? -1 : 1));
        ctx.fillStyle = "#5a616e";
        for (let k = 0; k < 8; k++) { ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -r - 4, 6, 8); }
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3a3f48"; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // conveyor band + hazard stripes
      ctx.fillStyle = "#2a2e36"; ctx.fillRect(0, 150, W, 10);
      ctx.fillStyle = pal.accent;
      const cs = -((t * 1.5) % 16);
      for (let x = cs; x < W; x += 16) ctx.fillRect(x, 152, 8, 6);
    } else if (world === 3) {
      // FREEZER: icy tiled wall, hanging icicles, frost sparkles
      tiledWall(ctx, pal, camx, 1.25, 1.05);
      ctx.fillStyle = "#cfeeff"; ctx.fillRect(0, 0, W, 12);
      for (let x = 10; x < W; x += 22) { // icicles from the ceiling
        const h = 8 + hash(x) * 16;
        ctx.fillStyle = "#eafaff"; ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x + 5, 12); ctx.lineTo(x + 2, 12 + h); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 24; i++) { const fx = (hash(i) * W); const fy = (hash(i + 5) * 150); ctx.fillRect(fx, fy, 1, 1); }
    } else {
      // GRILL CAVE: dark rock, big flaming grill grate + lava, no tiles
      ctx.fillStyle = shade(pal.mid, 0.55); ctx.fillRect(0, 0, W, 176);
      // rock texture blocks
      ctx.fillStyle = shade(pal.mid, 0.4);
      for (let y = 0; y < 176; y += 20) for (let x = ((y / 20) % 2) * 20; x < W; x += 40) ctx.fillRect(x, y, 18, 18);
      // big grill grate near the floor with animated flames
      ctx.fillStyle = "#1a0e0c"; ctx.fillRect(0, 160, W, 16);
      for (let x = 0; x < W; x += 10) { ctx.fillStyle = "#2a1512"; ctx.fillRect(x, 160, 3, 16); }
      for (let x = 6; x < W; x += 18) {
        const fh = 8 + Math.abs(Math.sin(t * 0.2 + x)) * 10;
        ctx.fillStyle = "#ff7a20"; ctx.beginPath(); ctx.moveTo(x, 160); ctx.lineTo(x + 4, 160); ctx.lineTo(x + 2, 160 - fh); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffd23a"; ctx.beginPath(); ctx.moveTo(x + 1, 160); ctx.lineTo(x + 3, 160); ctx.lineTo(x + 2, 160 - fh * 0.55); ctx.closePath(); ctx.fill();
      }
      const lg = ctx.createLinearGradient(0, 150, 0, HH);
      lg.addColorStop(0, "rgba(255,90,26,0)"); lg.addColorStop(1, "rgba(255,90,26,0.4)");
      ctx.fillStyle = lg; ctx.fillRect(0, 150, W, HH - 150);
    }
  };

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = Math.min(255, ((n >> 16) & 255) * f) | 0;
    let g = Math.min(255, ((n >> 8) & 255) * f) | 0;
    let b = Math.min(255, (n & 255) * f) | 0;
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  // festival bunting (colored bulbs on a drooping string) across the top of the frame
  function drawBunting(ctx, scrollx, y) {
    const span = 24, o = -(((scrollx % span) + span) % span);
    ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = o - span; x < W + span; x += span) { ctx.moveTo(x, y - 3); ctx.quadraticCurveTo(x + span / 2, y + 5, x + span, y - 3); }
    ctx.stroke();
    const cols = ["#ff5a4a", "#ffd34d", "#5ad0ff", "#7bd06a"];
    let idx = Math.floor(o / span);
    for (let x = o; x < W + span; x += span, idx++) {
      ctx.fillStyle = cols[((idx % 4) + 4) % 4];
      ctx.beginPath(); ctx.arc(x + span / 2, y + 5, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(x + span / 2, y + 5, 5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
  }
  // tiny burger silhouette for the factory's hanging hooks
  function drawMiniBurger(ctx, x, y) {
    ctx.fillStyle = "#e0aa60"; ctx.beginPath(); ctx.arc(x + 4, y, 4, Math.PI, 0); ctx.fill(); ctx.fillRect(x, y, 8, 2);
    ctx.fillStyle = "#4a9d3f"; ctx.fillRect(x, y + 2, 8, 1);
    ctx.fillStyle = "#7a3b1a"; ctx.fillRect(x, y + 3, 8, 2);
    ctx.fillStyle = "#e0aa60"; ctx.fillRect(x, y + 5, 8, 2);
  }
  // snowy pine silhouettes (midground)
  function drawPines(ctx, scrollx, baseY) {
    const span = 46, o = -(((scrollx % span) + span) % span);
    for (let x = o; x < W + span; x += span) {
      const h = 22 + hash((x | 0)) * 14, px = x + span / 2;
      ctx.fillStyle = "#38566a";
      for (let ti = 0; ti < 3; ti++) { const ty = baseY - h + ti * (h / 3), hw = 6 + ti * 4; ctx.beginPath(); ctx.moveTo(px, ty); ctx.lineTo(px - hw, ty + h / 3 + 2); ctx.lineTo(px + hw, ty + h / 3 + 2); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = "#241f16"; ctx.fillRect(px - 1, baseY - 2, 2, 2);
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.arc(px, baseY - h, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  BB.Level = function (index) {
    // accepts a numeric stage index OR a level descriptor object (used by the sandbox arena)
    const desc = (index && typeof index === "object") ? index : BB.LEVELS[index];
    const g = desc.builder();
    const lv = {
      index: typeof index === "number" ? index : -1, desc, world: desc.world, name: desc.name, music: desc.music,
      isBoss: !!desc.boss,
      slippery: desc.world === 3, // Frosty Freezer ice physics

      cells: g.cells, w: g.w, h: g.h,
      pxWidth: g.w * T, pxHeight: g.h * T, leftBound: 0,
      cam: { x: 0, y: 0 },
      enemies: [], projectiles: [], eprojectiles: [], pickups: [],
      boss: null, goal: null,
      status: "playing",
      hitstop: 0, shake: 0,
      t: 0,
    };

    // ---- spawn player ----
    lv.player = BB.Player(g.spawn.c * T + 2, g.spawn.r * T - 20 + 16);
    lv.player.tomatoes = (BB.Game && BB.Game.carryTomatoes) || 0;

    // ---- entities from grid ----
    for (const e of g.ents) {
      const x = e.c * T, y = e.r * T;
      if (e.kind === "pickup") lv.pickups.push(BB.TomatoPickup(x + 2, y + 2));
      else if (e.kind === "boss") lv.boss = BB.Boss(e.world, x, y);
      else lv.enemies.push(BB.Enemy(e.kind, x + (T - BB.ENEMY_TYPES[e.kind].w) / 2, y + (T - BB.ENEMY_TYPES[e.kind].h)));
    }
    // ---- goal ----
    if (g.goal.c >= 0) {
      lv.goal = { x: g.goal.c * T, y: g.goal.r * T - 16, w: 16, h: 32, active: true };
    }
    lv.bossGoalPending = lv.isBoss;

    // ---- checkpoints (fair respawns) ----
    function firstSolidRow(c) {
      for (let r = 1; r < g.h; r++) if (g.cells[r][c] === "#" && g.cells[r - 1][c] !== "#") return r;
      return -1;
    }
    lv.checkpoints = [];
    [0, 0.3, 0.55, 0.8].forEach((f) => {
      const base = Math.floor(g.w * f);
      for (let dc = 0; dc <= 6; dc++) {
        let done = false;
        for (const c of [base + dc, base - dc]) {
          if (c < 0 || c >= g.w) continue;
          const r = firstSolidRow(c);
          if (r > 0) { lv.checkpoints.push({ cx: c, x: c * T + 2, y: r * T - 20 }); done = true; break; }
        }
        if (done) break;
      }
    });
    lv.cpIndex = 0;

    // ---- tile sampling ----
    lv.tileChar = function (px, py) {
      const c = Math.floor(px / T), r = Math.floor(py / T);
      if (c < 0 || c >= this.w) return "#"; // walls at sides
      if (r < 0) return " ";
      if (r >= this.h) return " ";
      return this.cells[r][c];
    };
    lv.solidAt = function (px, py) { return this.tileChar(px, py) === "#"; };
    lv.onewayAt = function (px, py) { return this.tileChar(px, py) === "="; };
    lv.hazardAt = function (px, py) { return this.tileChar(px, py) === "^"; };

    // ---- update ----
    lv.update = function () {
      this.t++;
      if (this.hitstop > 0) { this.hitstop--; return; }
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);

      const p = this.player;

      // dying → report after animation
      if (p.dead) {
        p.update(this);
        if (p.deathTimer > 64) this.status = "died";
        this.updateCam();
        BB.FX.update();
        return;
      }
      if (p.won) {
        p.update(this);
        this.updateCam();
        BB.FX.update();
        return;
      }

      p.update(this);

      // spawn thrown tomato
      if (p.wantThrow) {
        p.wantThrow = false;
        if (p.tomatoes > 0) {
          p.tomatoes--;
          const hx = p.face > 0 ? p.x + p.w : p.x - 4;
          this.projectiles.push(BB.Tomato(hx, p.y + 4, p.face));
          BB.sfx("throwT");
        }
      }

      // enemies
      for (const e of this.enemies) e.update(this, p);
      // boss
      if (this.boss) this.boss.update(this, p);

      // projectiles (player tomatoes)
      for (const pr of this.projectiles) pr.update(this);
      // enemy projectiles
      for (const bp of this.eprojectiles) bp.update(this);

      this.resolveCombat();

      // pickups
      for (const pk of this.pickups) {
        pk.update();
        if (!pk.taken && BB.M.rectsOverlap(p.x, p.y, p.w, p.h, pk.x, pk.y, pk.w, pk.h)) pk.collect(p);
      }
      this.pickups = this.pickups.filter((pk) => !pk.taken);
      this.projectiles = this.projectiles.filter((pr) => !pr.dead);
      this.eprojectiles = this.eprojectiles.filter((bp) => !bp.dead);
      this.enemies = this.enemies.filter((e) => !e.removeMe);

      // boss cleared → spawn goal
      if (this.boss && this.boss.removeMe) {
        this.boss = null;
        if (this.bossGoalPending) {
          this.bossGoalPending = false;
          const gx = BB.M.clamp(p.x + 40, 40, this.pxWidth - 40);
          this.goal = { x: gx, y: 11 * T - 16, w: 16, h: 32, active: true, rescue: this.world === 4 };
          BB.sfx("clear");
        }
      }

      // goal reached
      if (this.goal && this.goal.active &&
          BB.M.rectsOverlap(p.x, p.y, p.w, p.h, this.goal.x, this.goal.y, this.goal.w, this.goal.h)) {
        if (this.goal.rescue) { p.win(); this.status = "rescue"; }
        else this.status = "complete";
      }

      this.updateCheckpoint();
      this.updateCam();
      BB.FX.update();
    };

    lv.updateCheckpoint = function () {
      const px = this.player.x;
      while (this.cpIndex + 1 < this.checkpoints.length && px > this.checkpoints[this.cpIndex + 1].x) this.cpIndex++;
    };

    lv.respawnAtCheckpoint = function () {
      const cp = this.checkpoints[this.cpIndex] || { x: this.player.spawnX, y: this.player.spawnY };
      this.player.reset(cp.x, cp.y);
      this.projectiles.length = 0;
      this.eprojectiles.length = 0;
      this.status = "playing";
      this.hitstop = 0;
      this.cam.x = BB.M.clamp(cp.x - W / 2, 0, Math.max(0, this.pxWidth - W));
    };

    lv.resolveCombat = function () {
      const p = this.player;
      // spatula
      if (p.spatulaActive()) {
        if (!p._swingHits) p._swingHits = [];
        const hb = BB.spatulaHitbox(p);
        const targets = this.enemies.concat(this.boss ? [this.boss] : []);
        for (const e of targets) {
          if (e.dead || (e.state === "intro")) continue;
          if (p._swingHits.indexOf(e) >= 0) continue;
          const ebb = e.hitbox ? e.hitbox() : e;
          if (BB.M.rectsOverlap(hb.x, hb.y, hb.w, hb.h, ebb.x, ebb.y, ebb.w, ebb.h)) {
            e.takeHit(1, BB.CFG.SPATULA_KB, p.face, this);
            p._swingHits.push(e);
            this.hitstop = BB.CFG.HITSTOP_SPATULA;
            this.shake = 3;
            BB.FX.impact(ebb.x + ebb.w / 2, ebb.y + ebb.h / 2, "#fffbe0");
          }
        }
        // knock destroyable enemy projectiles (e.g. the homing fry-missile) out of the air
        for (const bp of this.eprojectiles) {
          if (bp.dead || !bp.destroyable) continue;
          const hbx = bp.hitbox();
          if (BB.M.rectsOverlap(hb.x, hb.y, hb.w, hb.h, hbx.x, hbx.y, hbx.w, hbx.h)) {
            bp.burst ? bp.burst() : (bp.dead = true);
            this.hitstop = BB.CFG.HITSTOP_SPATULA; this.shake = 3;
            BB.emit("score", { amount: 25, x: bp.x, y: bp.y });
          }
        }
      } else {
        p._swingHits = null;
      }

      // signature air flip-pogo: bounce off enemy/boss tops, chain
      if (p.flipActive()) {
        if (!p._flipHits) p._flipHits = [];
        const fb = p.flipHitbox();
        const targets = this.enemies.concat(this.boss ? [this.boss] : []);
        for (const e of targets) {
          if (e.dead || e.state === "intro" || e.state === "dying") continue;
          if (p._flipHits.indexOf(e) >= 0) continue;
          const ebb = e.hitbox ? e.hitbox() : e;
          const fromAbove = p.y + p.h <= ebb.y + ebb.h * 0.6 + 5;
          if (fromAbove && BB.M.rectsOverlap(fb.x, fb.y, fb.w, fb.h, ebb.x, ebb.y, ebb.w, ebb.h)) {
            e.takeHit(1, BB.CFG.SPATULA_KB * 0.6, p.face, this);
            e.squashT = 6; // squish the bounced foe (ignored by bosses)
            p.pogo();
            this.hitstop = BB.CFG.HITSTOP_SPATULA + 1;
            this.shake = 4;
            BB.FX.impact(p.x + p.w / 2, p.y + p.h, "#fffbe0", 1.9);
            BB.FX.dust(p.x + p.w / 2, p.y + p.h, 0);
            break;
          }
        }
      } else if (this.player.flip <= 0) {
        p._flipHits = null;
      }

      // thrown tomatoes
      for (const pr of this.projectiles) {
        if (pr.dead) continue;
        const targets = this.enemies.concat(this.boss ? [this.boss] : []);
        for (const e of targets) {
          if (e.dead || e.state === "intro") continue;
          const ebb = e.hitbox ? e.hitbox() : e;
          if (BB.M.rectsOverlap(pr.x, pr.y, pr.w, pr.h, ebb.x, ebb.y, ebb.w, ebb.h)) {
            e.takeHit(pr.dmg, BB.CFG.SPATULA_KB * 1.5, pr.dir, this);
            pr.splat(this);
            BB.FX.impact(ebb.x + ebb.w / 2, ebb.y + ebb.h / 2, BB.PAL.tomato);
            this.hitstop = BB.CFG.HITSTOP_TOMATO;
            this.shake = 3;
            break;
          }
        }
        // a tomato also swats a destroyable enemy projectile (e.g. the fry-missile) out of the air
        if (!pr.dead) for (const bp of this.eprojectiles) {
          if (bp.dead || !bp.destroyable) continue;
          const hbx = bp.hitbox();
          if (BB.M.rectsOverlap(pr.x, pr.y, pr.w, pr.h, hbx.x, hbx.y, hbx.w, hbx.h)) {
            bp.burst ? bp.burst() : (bp.dead = true);
            pr.splat(this); this.hitstop = BB.CFG.HITSTOP_TOMATO; this.shake = 3;
            BB.emit("score", { amount: 25, x: bp.x, y: bp.y });
            break;
          }
        }
      }

      if (p.invuln > 0 || p.dead || p._pogoGrace > 0) return;
      // enemy contact (a knocked-back / stunned enemy can't hurt you — gives spacing after a non-kill hit)
      for (const e of this.enemies) {
        if (e.dead || e.stun > 0) continue;
        const ebb = e.hitbox();
        if (BB.M.rectsOverlap(p.x, p.y, p.w, p.h, ebb.x, ebb.y, ebb.w, ebb.h)) { p.hurtboxHit(); return; }
      }
      // boss contact
      if (this.boss && this.boss.state !== "intro" && this.boss.state !== "dying") {
        const bb = this.boss.hitbox();
        if (BB.M.rectsOverlap(p.x, p.y, p.w, p.h, bb.x, bb.y, bb.w, bb.h)) { p.hurtboxHit(); return; }
      }
      // enemy projectiles
      for (const bp of this.eprojectiles) {
        if (bp.dead) continue;
        const hb = bp.hitbox();
        if (BB.M.rectsOverlap(p.x, p.y, p.w, p.h, hb.x, hb.y, hb.w, hb.h)) { bp.dead = true; p.hurtboxHit(); return; }
      }
    };

    lv.updateCam = function () {
      const p = this.player;
      let tx = p.x + p.w / 2 - W / 2 + p.face * 18;
      tx = BB.M.clamp(tx, 0, Math.max(0, this.pxWidth - W));
      this.cam.x += (tx - this.cam.x) * 0.14;
      this.cam.x = BB.M.clamp(this.cam.x, 0, Math.max(0, this.pxWidth - W));
      this.cam.y = 0;
    };

    // ---- render ----
    lv.draw = function (ctx) {
      const cam = this.cam;
      const sx = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
      const sy = this.shake > 0.3 ? (Math.random() - 0.5) * this.shake : 0;
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy));
      this.drawBackground(ctx, cam);
      this.drawTiles(ctx, cam);
      // pickups
      for (const pk of this.pickups) pk.draw(ctx, cam);
      // goal
      if (this.goal && this.goal.active) this.drawGoal(ctx, cam);
      // enemies
      for (const e of this.enemies) e.draw(ctx, cam);
      // boss
      if (this.boss) this.boss.draw(ctx, cam);
      // projectiles
      for (const pr of this.projectiles) pr.draw(ctx, cam);
      for (const bp of this.eprojectiles) bp.draw(ctx, cam);
      // player
      this.player.draw(ctx, cam);
      // particles
      BB.FX.draw(ctx, cam);
      BB.FX.drawPopups(ctx, cam);
      ctx.restore();
    };

    lv.drawTiles = function (ctx, cam) {
      const c0 = Math.max(0, Math.floor(cam.x / T));
      const c1 = Math.min(this.w - 1, Math.ceil((cam.x + W) / T));
      for (let c = c0; c <= c1; c++) {
        for (let r = 0; r < this.h; r++) {
          const ch = this.cells[r][c];
          if (ch === " ") continue;
          const top = r === 0 || this.cells[r - 1][c] !== "#";
          const cv = BB.Tiles.get(this.world, ch, ch === "#" ? top : false);
          if (cv) ctx.drawImage(cv, Math.round(c * T - cam.x), Math.round(r * T - cam.y));
        }
      }
    };

    lv.drawGoal = function (ctx, cam) {
      const gx = Math.round(this.goal.x - cam.x), gy = Math.round(this.goal.y - cam.y);
      if (this.goal.rescue) {
        // Princess Mayonnaise waiting (rescue)
        BB.drawSpr(ctx, "princess", gx - 3, gy + 4, false);
        BB.drawSpr(ctx, "crown", gx + 2, gy - 1, false);
        return;
      }
      // exit doorway with ORDER UP sign
      ctx.fillStyle = "#2a1c10";
      ctx.fillRect(gx, gy, 16, 32);
      ctx.fillStyle = BB.WORLDS[this.world].accent;
      ctx.fillRect(gx - 2, gy - 6, 20, 6);
      ctx.fillStyle = "#5a3a1a";
      ctx.fillRect(gx + 2, gy + 4, 12, 26);
      ctx.fillStyle = "#ffe14d";
      ctx.fillRect(gx + 11, gy + 16, 2, 2); // knob
      // beckoning arrow
      const bob = Math.sin(this.t * 0.15) * 2;
      ctx.fillStyle = "#fff";
      ctx.fillRect(gx + 6, gy - 14 + bob, 4, 6);
    };

    lv.drawBackground = function (ctx, cam) {
      const pal = BB.WORLDS[this.world];
      // sky gradient
      const grd = ctx.createLinearGradient(0, 0, 0, HH);
      grd.addColorStop(0, pal.skyTop);
      grd.addColorStop(1, pal.skyBot);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, HH);
      if (this.isBoss) BB.drawBossArena(ctx, this.world, cam.x, this.t);
      else BB.drawWorldBackdrop(ctx, this.world, cam.x, this.t, ((this.desc.sub || 1) - 1) % 3);
    };

    return lv;
  };
})();
