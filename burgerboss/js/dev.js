/* Burger Boss — DEV/QA tools (not used during normal play). Lets a tester — or a
   critic subagent — actually PLAY and ANALYZE levels instead of only screenshotting.
     BB.dev.analyze(i)   → reachability/solvability of level i (jump-arc BFS)
     BB.dev.autoPlay(i)  → a heuristic bot plays level i; reports completion/deaths/stalls
     BB.dev.playAll()    → runs autoPlay across all 16 stages, returns a summary
   None of these run unless called. */
(function () {
  "use strict";
  const BB = window.BB;
  const T = BB.TILE;
  const dev = (BB.dev = {});

  // ---- reachability analyzer: models the real jump arc (<=3 rows up, ~6 tiles) ----
  dev.analyze = function (idx) {
    const lv = BB.Level(idx), w = lv.w, h = lv.h, cells = lv.cells;
    const key = (r, c) => r * 1000 + c;
    const isSurf = (r, c) => {
      if (r < 0 || r >= h || c < 0 || c >= w) return false;
      const ch = cells[r][c];
      if (ch !== "#" && ch !== "=") return false;
      const above = r - 1 < 0 ? " " : cells[r - 1][c];
      return above !== "#" && above !== "=";
    };
    const nodes = [];
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (isSurf(r, c)) nodes.push([r, c]);
    let spCol = Math.floor((lv.player.x + lv.player.w / 2) / T), spRow = -1;
    for (let r = 0; r < h; r++) if (isSurf(r, spCol)) { spRow = r; break; }
    const canJump = (r, c, r2, c2) => {
      const dc = Math.abs(c2 - c), up = r - r2;
      return up >= 0 ? up <= 3 && dc <= 6 - up : dc <= 7;
    };
    const reach = {}; const q = [[spRow, spCol]]; reach[key(spRow, spCol)] = true;
    while (q.length) {
      const [r, c] = q.pop();
      for (let d = -1; d <= 1; d += 2) for (let dr = -1; dr <= 1; dr++) {
        const nr = r + dr, nc = c + d;
        if (isSurf(nr, nc) && !reach[key(nr, nc)]) { reach[key(nr, nc)] = true; q.push([nr, nc]); }
      }
      for (const [nr, nc] of nodes) if (!reach[key(nr, nc)] && canJump(r, c, nr, nc)) { reach[key(nr, nc)] = true; q.push([nr, nc]); }
    }
    const unreach = [];
    for (const [r, c] of nodes) if (cells[r][c] === "=" && !reach[key(r, c)]) unreach.push(c + "," + r);
    let goal = "n/a";
    if (lv.goal) {
      const gc = Math.floor((lv.goal.x + lv.goal.w / 2) / T); let gr = -1;
      for (let r = 0; r < h; r++) if (isSurf(r, gc)) { gr = r; break; }
      goal = gr < 0 ? "no-ground" : !!reach[key(gr, gc)];
    }
    return { name: lv.name, unreachable: unreach, goalReachable: goal };
  };

  // ---- heuristic auto-player: advance, jump gaps/hazards/walls/platforms, fight ----
  function makeBot() {
    let jumpHold = 0, sinceThrow = 0;
    return function (lv, p) {
      const o = { left: false, right: true, up: false, down: false, jump: false, attack: false, throw: false };
      const fx = p.x + p.w + 2, feet = p.y + p.h, mid = p.y + p.h / 2, head = p.y + 3;
      const S = (x, y) => lv.solidAt(x, y), O = (x, y) => lv.onewayAt(x, y), H = (x, y) => lv.hazardAt(x, y);
      const lead = lv.slippery ? 18 : 4; // jump earlier on slick ice (momentum carries)
      const groundClose = S(fx, feet + 2) || O(fx, feet + 6);
      const groundFar = S(fx + T, feet + 2) || O(fx + T, feet + 6) || S(fx + 2 * T, feet + 2);
      // a genuine pit right at the edge (no floor at feet level nor one tile below) — catches
      // narrow 2-tile gaps the "2 tiles ahead" look-ahead misses because it sees the far side.
      const groundStep = S(fx, feet + 2 + T) || O(fx, feet + 6 + T);
      const gap = (!groundClose && !groundFar) || (!groundClose && !groundStep) ||
        (lv.slippery && Math.abs(p.vx) > 1 && !(S(fx + lead, feet + 2) || O(fx + lead, feet + 6)) && !S(fx + lead + T, feet + 2));
      const hazard = H(fx, feet - 1) || H(fx + T, feet - 1) || H(fx + 8, feet + 6) || H(fx + T + 6, feet + 6) ||
        (lv.slippery && (H(fx + lead, feet - 1) || H(fx + lead + 8, feet + 6)));
      const wall = S(fx, mid) || S(fx, head);
      let platUp = false;
      for (let u = 1; u <= 3; u++) { const ry = feet - u * T; if (O(fx + 6, ry - 2) || S(fx + 6, ry - 2) || O(fx + T, ry - 2)) { platUp = true; break; } }
      let near = null, nd = 999, below = null;
      for (const e of lv.enemies) {
        if (e.dead) continue;
        const dx = e.x - p.x, dy = e.y + e.h - (p.y + p.h);
        if (dx > -8 && dx < 54 && Math.abs(dy) < 22 && dx < nd) { nd = dx; near = e; }
        if (!p.onGround && e.y > p.y + p.h - 8 && Math.abs(e.x + e.w / 2 - (p.x + p.w / 2)) < 14) below = e;
      }
      // A reasonable player reacts to the NEW threats: leap incoming spit blobs, and hop
      // a charging/dashing foe instead of walking into it.
      let projThreat = false;
      for (const bp of (lv.eprojectiles || [])) {
        const dx = bp.x - (p.x + p.w / 2), dy = (bp.y) - (p.y + p.h / 2);
        if (dx > -6 && dx < 40 && Math.abs(dy) < 26 && (bp.vx || 0) <= 0.5) projThreat = true;
      }
      const charging = near && (near.state === "charge" || near.state === "dash") &&
        Math.sign((near.x + near.w / 2) - (p.x + p.w / 2)) === Math.sign(near.vx || near.face);
      sinceThrow++;
      const want = (gap || hazard || wall || platUp || projThreat || (charging && nd < 40) ||
        (near && nd < 18 && near.y + near.h > feet - 4));
      if (p.onGround) {
        if (want && jumpHold <= 0) jumpHold = 13;
        // don't plant to attack into a gap/hazard/charger — jump first; do pick off calm foes
        if (near && nd < 26 && !gap && !hazard && !charging) o.attack = true;
        else if (near && nd < 74 && p.tomatoes > 0 && sinceThrow > 26 && !gap) { o.throw = true; sinceThrow = 0; }
      } else if (below) o.attack = true; // pogo
      o.jump = jumpHold > 0;
      if (jumpHold > 0) jumpHold--;
      return o;
    };
  }

  dev.autoPlay = function (idx, opts) {
    opts = opts || {};
    const maxSteps = opts.maxSteps || 4500;
    BB.Game.startRun();
    BB.Game.lives = opts.lives || 25; // extra lives so the bot can prove the level is beatable
    BB.SM.change("play", { index: idx });
    const bot = makeBot();
    let deaths = 0, furthest = 0, steps = 0; const deathAt = [];
    const roll = opts.trace ? [] : null; let deathTrace = null;
    for (; steps < maxSteps; steps++) {
      if (BB.SM.curName !== "play") break;
      const lv = BB.currentLevel, p = lv.player;
      const wasDead = p.dead;
      const inp = bot(lv, p);
      BB.setInputOverride(inp);
      BB.SM.step();
      if (BB.currentLevel && BB.currentLevel.player) {
        const pp = BB.currentLevel.player;
        furthest = Math.max(furthest, pp.x);
        if (roll) { roll.push({ x: Math.round(pp.x), y: Math.round(pp.y), vx: +pp.vx.toFixed(2), vy: +pp.vy.toFixed(2), g: pp.onGround ? 1 : 0, J: inp.jump ? 1 : 0 }); if (roll.length > 46) roll.shift(); }
        if (pp.dead && !wasDead) { deaths++; deathAt.push(Math.round(pp.x)); if (roll && !deathTrace) deathTrace = roll.slice(); }
      }
    }
    BB.clearInputOverride();
    const px = BB.Level(idx).pxWidth;
    const done = ["levelclear", "worldcard", "ending", "rescue"].indexOf(BB.SM.curName) >= 0;
    return {
      level: BB.LEVELS[idx].name,
      completed: done,
      result: BB.SM.curName,
      progressPct: Math.round((100 * furthest) / px),
      deaths, deathAt: deathAt.slice(0, 8), steps,
      trace: deathTrace,
    };
  };

  dev.playAll = function () {
    const out = [];
    for (let i = 0; i < BB.LEVELS.length; i++) out.push(dev.autoPlay(i));
    const done = out.filter((r) => r.completed).length;
    return { completed: done + "/" + out.length, results: out };
  };

  // ---- MOTION STROBE: run one enemy next to a pinned chef, sample its path over time,
  //      render a multiple-exposure strobe (older = fainter) so movement/attack reads
  //      statically. POSTs the PNG to the capture server for the movement critic. ----
  dev.strobe = function (kind, opts) {
    opts = opts || {};
    const frames = opts.frames || 132, sample = opts.sample || 4, scale = opts.scale || 3;
    BB.Game.startRun(); BB.Game.lives = 99;
    BB.SM.change("play", { index: opts.index != null ? opts.index : 0 });
    const lv = BB.currentLevel, p = lv.player;
    lv.enemies.length = 0; lv.projectiles.length = 0; lv.eprojectiles.length = 0;
    const def = BB.ENEMY_TYPES[kind];
    const px = p.x, groundFeet = p.y + p.h;
    const ex = px + (opts.ahead || 78);
    const e = BB.Enemy(kind, ex, groundFeet - def.h);
    e.face = -1;                         // face the chef (chef is to the left)
    lv.enemies.push(e);
    const samples = [];
    BB.setInputOverride({});
    for (let i = 0; i < frames; i++) {
      p.invuln = 9999; p.vx = 0;         // pin the chef, make it invulnerable so contact doesn't disrupt
      BB.SM.step();
      if (i % sample === 0) samples.push({
        x: e.x, y: e.y, face: e.face, state: e.state || "", frame: i,
        tel: !!e.preHop || (kind === "chilli" && e.state === "wind") || (kind === "pickle" && e.state === "crouch"),
        eproj: lv.eprojectiles.map((b) => ({ x: b.x, y: b.y })),
      });
    }
    BB.clearInputOverride();

    // ---- render strobe ----
    let minx = px, maxx = px + def.w;
    for (const s of samples) { minx = Math.min(minx, s.x); maxx = Math.max(maxx, s.x + def.w); }
    const pad = 20, W = Math.round((maxx - minx) + pad * 2), Hh = 128;
    const cv = document.createElement("canvas"); cv.width = W * scale; cv.height = Hh * scale;
    const c = cv.getContext("2d"); c.imageSmoothingEnabled = false; c.scale(scale, scale);
    c.fillStyle = "#151021"; c.fillRect(0, 0, W, Hh);
    const ox = pad - minx, gy = 104;                 // world->strobe x offset; ground line
    const oy = gy - groundFeet;                       // world y -> strobe y (aligns feet to ground)
    c.strokeStyle = "#3a2f56"; c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
    // chef marker (pinned)
    c.fillStyle = "#6de0ff"; c.fillRect(px + ox + 2, gy - 22, 8, 22);
    c.fillStyle = "#8fa"; c.font = "6px monospace"; c.fillText("chef", px + ox - 2, gy + 10);
    // trajectory polyline coloured by phase: fast bursts (charge/dash) = thick red, wind/crouch = yellow, else = cool grey
    const cxy = (s) => [s.x + ox + def.w / 2, s.y + def.h / 2 + oy];
    for (let i = 1; i < samples.length; i++) {
      const b = samples[i], st = b.state;
      const fast = st === "charge" || st === "dash";
      c.strokeStyle = fast ? "#ff5a3a" : (st === "wind" || st === "crouch") ? "#ffe14d" : "#4f6a92";
      c.lineWidth = fast ? 2 : 1; c.globalAlpha = 0.9;
      const p0 = cxy(samples[i - 1]), p1 = cxy(b);
      c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
    }
    c.lineWidth = 1; c.globalAlpha = 1;
    const spr = BB.spr(def.frames ? def.frames[0] : kind);
    samples.forEach((s, i) => {
      const a = 0.16 + 0.84 * (i / (samples.length - 1)); // trail fades in toward newest
      c.globalAlpha = a;
      if (spr) {
        const dx = s.x + ox + (def.w / 2) - spr.width / 2;
        const dy = s.y + def.h - spr.height + oy;       // feet-aligned in strobe space
        if (s.face < 0) { c.save(); c.translate(Math.round(dx + spr.width), Math.round(dy)); c.scale(-1, 1); c.drawImage(spr, 0, 0); c.restore(); }
        else c.drawImage(spr, Math.round(dx), Math.round(dy));
        if (s.tel) { c.globalAlpha = Math.min(1, a + 0.2); c.strokeStyle = "#ffe14d"; c.lineWidth = 1; c.strokeRect(Math.round(dx) - 1, Math.round(dy) - 1, spr.width + 2, spr.height + 2); }
      }
      c.globalAlpha = a;
      c.fillStyle = "#ffcf3a";
      for (const bp of s.eproj) c.fillRect(Math.round(bp.x + ox), Math.round(bp.y + oy), 3, 3);
    });
    c.globalAlpha = 1;
    return fetch("http://localhost:8124/shot?name=" + encodeURIComponent("strobe_" + kind + (opts.tag ? "_" + opts.tag : "")),
      { method: "POST", body: cv.toDataURL() }).then(() => ({ kind, samples: samples.length, states: [...new Set(samples.map(s => s.state))] }));
  };
})();
