/* Burger Boss — procedural tiles. 16x16, drawn per-world and cached.
   Map chars: ' ' empty, '#' solid, '=' one-way platform, '^' hazard,
   ',' back-decoration handled in level render. */
(function () {
  "use strict";
  const BB = window.BB;
  const T = BB.TILE;

  const cache = {}; // key `${world}:${char}:${top}` -> canvas

  function px(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }

  function makeGround(pal, top, world) {
    const cv = document.createElement("canvas");
    cv.width = T; cv.height = T;
    const c = cv.getContext("2d");
    // body
    px(c, 0, 0, T, T, pal.groundBody);

    if (world === 1) {
      // DINER PAVING (deliberately NOT SMB brick-blocks): big offset stone slabs
      // horizontal course seam
      c.fillStyle = pal.groundEdge; c.fillRect(0, 8, T, 1);
      // vertical seams, offset per course (running-bond but large stones)
      c.fillRect(6, 0, 1, 8);
      c.fillRect(12, 8, 1, 8);
      // per-slab bevel: top/left light, bottom/right dark
      c.fillStyle = "rgba(255,255,255,0.10)";
      c.fillRect(0, 9, 12, 1); c.fillRect(7, 1, 8, 1);
      c.fillStyle = "rgba(0,0,0,0.14)";
      c.fillRect(0, 7, 6, 1); c.fillRect(0, 15, 12, 1);
      // warm flecks
      c.fillStyle = "rgba(255,220,160,0.12)";
      c.fillRect(3, 12, 1, 1); c.fillRect(10, 4, 1, 1); c.fillRect(14, 11, 1, 1);
    } else if (world === 2) {
      // steel diamond-plate: panel seams + rivets
      c.fillStyle = pal.brickLine; c.fillRect(0, 8, T, 1); c.fillRect(8, 0, 1, T);
      c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(2, 2, 1, 1); c.fillRect(13, 2, 1, 1); c.fillRect(2, 13, 1, 1); c.fillRect(13, 13, 1, 1);
      c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(3, 3, 1, 1); c.fillRect(14, 3, 1, 1); c.fillRect(3, 14, 1, 1); c.fillRect(14, 14, 1, 1);
      c.fillStyle = "rgba(255,255,255,0.06)"; c.fillRect(0, 9, T, 1);
    } else if (world === 3) {
      // packed ice: faint seams + shine streaks + hairline crack
      c.fillStyle = pal.brickLine; c.fillRect(0, 9, T, 1);
      c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(2, 3, 5, 1); c.fillRect(9, 11, 4, 1);
      c.fillStyle = "rgba(120,160,200,0.4)"; c.fillRect(6, 4, 1, 4); c.fillRect(7, 8, 1, 3);
    } else if (world === 4) {
      // volcanic rock: dark seams + glowing crack + flecks
      c.fillStyle = pal.brickLine; c.fillRect(0, 7, T, 1); c.fillRect(7, 0, 1, 7); c.fillRect(4, 8, 1, 8);
      c.fillStyle = "rgba(255,120,40,0.28)"; c.fillRect(9, 10, 3, 1); c.fillRect(11, 11, 1, 2);
      c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(2, 2, 1, 1); c.fillRect(12, 4, 1, 1);
    } else {
      // default brick lines
      c.fillStyle = pal.brickLine;
      for (let y = 3; y < T; y += 5) c.fillRect(0, y, T, 1);
      for (let y = 3; y < T; y += 10) c.fillRect(8, y, 1, 5);
      for (let y = 8; y < T; y += 10) c.fillRect(3, y, 1, 5);
    }
    // edges (darker)
    px(c, 0, 0, 1, T, pal.groundEdge);
    px(c, T - 1, 0, 1, T, pal.groundEdge);
    if (top) {
      px(c, 0, 0, T, 3, pal.groundTop);
      px(c, 0, 3, T, 1, pal.groundEdge);
      // speckle highlights on the crust
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.fillRect(2, 1, 1, 1); c.fillRect(7, 0, 2, 1); c.fillRect(12, 1, 1, 1);
    }
    return cv;
  }

  function makePlatform(pal, world) {
    const cv = document.createElement("canvas");
    cv.width = T; cv.height = T;
    const c = cv.getContext("2d");
    px(c, 0, 0, T, 4, pal.platform);
    px(c, 0, 0, T, 1, "rgba(255,255,255,0.35)");
    px(c, 0, 4, T, 2, pal.platformEdge);
    // little support nubs / dripping underside
    px(c, 2, 6, 2, 2, pal.platformEdge);
    px(c, T - 4, 6, 2, 2, pal.platformEdge);
    // world-specific surface detail
    if (world === 2) { c.fillStyle = "rgba(0,0,0,0.32)"; c.fillRect(2, 1, 1, 2); c.fillRect(7, 1, 1, 2); c.fillRect(T - 3, 1, 1, 2); }
    else if (world === 3) { c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(1, 0, 6, 1); c.fillStyle = "rgba(150,190,220,0.4)"; c.fillRect(9, 2, 4, 1); }
    else if (world === 4) { c.fillStyle = "rgba(255,120,40,0.55)"; c.fillRect(0, 4, T, 1); c.fillStyle = "rgba(255,200,90,0.4)"; c.fillRect(3, 1, 2, 1); }
    else { c.fillStyle = "rgba(0,0,0,0.14)"; c.fillRect(0, 2, T, 1); c.fillRect(5, 0, 1, 4); } // wood grain
    return cv;
  }

  function makeHazard(pal, world) {
    const cv = document.createElement("canvas");
    cv.width = T; cv.height = T;
    const c = cv.getContext("2d");
    // hazard = goo/lava/ice-spikes depending on world palette 'hazard'
    const base = pal.hazard;
    // pooled liquid body
    c.fillStyle = base;
    c.fillRect(0, 5, T, T - 5);
    // wobbly top
    c.fillStyle = base;
    for (let x = 0; x < T; x += 4) c.fillRect(x, 3 + ((x / 4) % 2), 4, 3);
    // highlight
    c.fillStyle = "rgba(255,255,255,0.35)";
    c.fillRect(2, 6, 3, 1); c.fillRect(9, 8, 3, 1);
    // spiky bits for cave/factory feel
    if (world === 2 || world === 4) {
      c.fillStyle = pal.accent;
      for (let x = 1; x < T; x += 5) {
        c.fillRect(x, 2, 2, 4);
      }
    }
    return cv;
  }

  BB.Tiles = {
    solid: (ch) => ch === "#",
    oneway: (ch) => ch === "=",
    hazard: (ch) => ch === "^",
    blocking: (ch) => ch === "#",
    get(world, ch, top) {
      const key = world + ":" + ch + ":" + (top ? 1 : 0);
      if (cache[key]) return cache[key];
      const pal = BB.WORLDS[world];
      let cv;
      if (ch === "#") cv = makeGround(pal, top, world);
      else if (ch === "=") cv = makePlatform(pal, world);
      else if (ch === "^") cv = makeHazard(pal, world);
      else return null;
      cache[key] = cv;
      return cv;
    },
  };
})();
