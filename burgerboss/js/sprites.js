/* Burger Boss — procedural pixel-art. Every sprite is a hand-authored char
   grid painted to a cached offscreen canvas. All right-facing; flipped at
   draw time. No external images anywhere. */
(function () {
  "use strict";
  const BB = window.BB;
  const P = BB.PAL;

  // Shared color key. '.'/' ' = transparent.
  const KEY = {
    ".": null, " ": null,
    K: P.ink, o: "#1c1430",
    // chef
    W: P.toque, w: P.toqueSh,
    S: P.skin, s: P.skinSh,
    M: P.stache, C: P.coat, c: P.coatSh,
    N: P.neck, T: P.trouser, t: P.trouserSh, H: P.shoe,
    P: P.spatula, p: P.spatulaH, E: "#ffffff",
    // tomato / food reds
    R: P.tomato, r: P.tomatoSh, y: P.tomatoSeed, g: P.tomatoLeaf,
    // ketchup / mustard
    d: "#b81c14", D: "#e23b2f", // ketchup body/dark
    u: "#f2c21e", U: "#ffe14d", // mustard
    l: "#c9ccd6", L: "#eef0f5", // bottle cap / white label
    // pickle / greens
    q: "#4f9d38", Q: "#7bc24a", n: "#2f6a24",
    // chicken
    b: "#e8c48a", B: "#f6e0b0", m: "#8a4a22", // meat / bone / brown
    // chilli
    x: "#d1372b", X: "#ff5a3a", v: "#3f8a2a",
    // generic
    G: "#7bd0ff", a: "#2a2030",
  };

  function build(rows, keyExtra) {
    const key = keyExtra ? Object.assign({}, KEY, keyExtra) : KEY;
    let w = 0;
    for (const r of rows) w = Math.max(w, r.length);
    const h = rows.length;
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d");
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const col = key[row[x]];
        if (!col) continue;
        c.fillStyle = col;
        c.fillRect(x, y, 1, 1);
      }
    }
    cv.cx = w / 2;
    cv.cy = h;
    return cv;
  }

  const CACHE = {};
  const DEFS = {};
  BB.defSprite = (name, rows, keyExtra) => (DEFS[name] = { rows, keyExtra });
  BB.spr = (name) => {
    if (CACHE[name]) return CACHE[name];
    const d = DEFS[name];
    if (!d) return null;
    return (CACHE[name] = build(d.rows, d.keyExtra));
  };
  BB.sprList = () => Object.keys(DEFS);

  // Draw a raw canvas with optional horizontal flip.
  BB.drawCanvas = function (ctx, cv, x, y, faceLeft, alpha) {
    if (!cv) return;
    ctx.save();
    if (alpha != null) ctx.globalAlpha = alpha;
    if (faceLeft) {
      ctx.translate(Math.round(x + cv.width), Math.round(y));
      ctx.scale(-1, 1);
      ctx.drawImage(cv, 0, 0);
    } else {
      ctx.drawImage(cv, Math.round(x), Math.round(y));
    }
    ctx.restore();
  };

  // Draw helper: (name, x, y, faceLeft, alpha) — x,y = top-left in world px.
  BB.drawSpr = function (ctx, name, x, y, faceLeft, alpha) {
    BB.drawCanvas(ctx, BB.spr(name), x, y, faceLeft, alpha);
  };

  // Draw with a 1px dark outer outline (silhouette pop). Uses sprTint (enemies.js).
  BB.drawSprOutlined = function (ctx, name, x, y, faceLeft, outline, alpha) {
    const sil = BB.sprTint ? BB.sprTint(name, outline || "#0d0a16") : null;
    if (sil) {
      BB.drawCanvas(ctx, sil, x - 1, y, faceLeft, alpha);
      BB.drawCanvas(ctx, sil, x + 1, y, faceLeft, alpha);
      BB.drawCanvas(ctx, sil, x, y - 1, faceLeft, alpha);
      BB.drawCanvas(ctx, sil, x, y + 1, faceLeft, alpha);
    }
    BB.drawSpr(ctx, name, x, y, faceLeft, alpha);
  };

  /* ==================== CHEF (16w x 22h) ==================== */
  // Idle
  BB.defSprite("chef_idle", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWwww....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..SSSSSSSSSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCS...",
    ".sCcCCCCCCcpS...",
    ".sCcCCCCCCcP....",
    "..CCCCCCCCcP....",
    "..TTTT..TTTT....",
    "..TTTt..TTTt....",
    "..HHH....HHH....",
    ".KHHH....HHHK...",
  ]);

  // Run frame 1 (contact)
  BB.defSprite("chef_run1", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWwww....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSSSEKSSEKs...",
    "..SSSSSSSSSSs...",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCCS...",
    ".SCCCCCCCCCcpS..",
    ".sCcCCCCCCcP....",
    "..CCCCCCCCC.....",
    "..CCCCCCCC......",
    "...TTTT.TTT.....",
    "..TTTt...TTT....",
    ".HHH......TTt...",
    ".HHHK....HHHH...",
  ]);

  // Run frame 2 (pass)
  BB.defSprite("chef_run2", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWwww....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..SSSSSSSSSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCpS..",
    ".sCcCCCCCCcP....",
    "..CCCCCCCCC.....",
    "..CCCCCCCC......",
    "....TTTT........",
    "...TTTTT........",
    "...THHT.........",
    "..KHHHK.........",
  ]);

  // Run frame 3 (contact opposite)
  BB.defSprite("chef_run3", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWwww....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..SSSSSSSSSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCS...",
    ".sCcCCCCCCcpS...",
    "..CCCCCCCCcP....",
    "..CCCCCCCCC.....",
    "...TTT..TTTT....",
    "..TTT....TTTt...",
    "..TTt.....HHH...",
    ".HHHH....KHHH...",
  ]);

  // Jump (tuck up)
  BB.defSprite("chef_jump", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWwww....",
    "...KKKKKKKK.....",
    "...SSSSSSSS..P..",
    "..SSSSSSSSSSpP..",
    "..SSEKSSEKSspP..",
    "..SSSSSSSSSs.p..",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    ".SCCCCCCCCCC....",
    ".sCCCCCCCCCcS...",
    "..CcCCCCCCcs....",
    "..CCCCCCCCC.....",
    "..TTTTTTTT......",
    ".TTTt..tTTT.....",
    ".HHH....HHH.....",
    "KHHH....HHHK....",
    "................",
  ]);

  // Fall (legs down, arms out)
  BB.defSprite("chef_fall", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWwww....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS.P..",
    "..SSEKSSEKSspP..",
    "..SSSSSSSSSs.p..",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    ".SCCCCCCCCCC....",
    ".sCCCCCCCCCcS...",
    "..CcCCCCCCcs....",
    "..CCCCCCCCC.....",
    "..CTTTTTTC......",
    "..TTTt.tTTT.....",
    "..TTT...TTT.....",
    ".HHHH...HHHH....",
    "KHHK.....KHHK...",
  ]);

  // Skid (lean back, dust handled by particles)
  BB.defSprite("chef_skid", [
    ".....WWWWWW.....",
    "....WWWWWWWW....",
    "...WWWWWWWWWW...",
    "...WWWWWWWWWW...",
    "...WwwWWWWww....",
    "....KKKKKKKK....",
    "....SSSSSSSS....",
    "...SSSSSSSSSS...",
    "...sSSEKSSEKS...",
    "...sSSSSSSSSS...",
    "...MMMMMMMMs....",
    "...MMMMMMMM.....",
    "....NNNNNNN.....",
    "..SCCCCCCCCC....",
    ".SpCCCCCCCCC....",
    ".PpcCCCCCCcS....",
    "..PCCCCCCCcs....",
    "...CCCCCCC......",
    "...TTTTTTT......",
    "..TTTtttTTT.....",
    ".HHHH...HHH.....",
    "KHHK.....HHK...",
  ]);

  // Swing 1 — spatula raised
  BB.defSprite("chef_swing1", [
    "....WWWWWW..PP..",
    "...WWWWWWWWpPP..",
    "..WWWWWWWWppP...",
    "..WWWWWWWWWp....",
    "..WwwWWWWww.....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..SSSSSSSSSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCS...",
    ".sCcCCCCCCcs....",
    "..CCCCCCCCC.....",
    "..CCCCCCCCC.....",
    "..TTTT.TTTT.....",
    "..TTTt.TTTt.....",
    "..HHH...HHH.....",
    ".KHHH...HHHK....",
  ]);

  // Swing 2 — spatula slammed forward (wide arc, the signature hit)
  BB.defSprite("chef_swing2", [
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWww.....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..SSSSSSSSSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCSpPP",
    ".sCcCCCCCCcsPPPP",
    "..CCCCCCCCCppP..",
    "..CCCCCCCCC.....",
    "..TTTT.TTTT.....",
    "..TTTt.TTTt.....",
    "..HHH...HHH.....",
    ".KHHH...HHHK....",
  ]);

  // Throw — arm cocked back
  BB.defSprite("chef_throw", [
    "..R.WWWWWW......",
    ".rRRWWWWWWW.....",
    "..RRWWWWWWWW....",
    "..WWWWWWWWWW....",
    "..WwwWWWWww.....",
    "...KKKKKKKK.....",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..SSSSSSSSSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCS...",
    ".sCcCCCCCCcs....",
    "..CCCCCCCCC.....",
    "..CCCCCCCCC.....",
    "..TTTT.TTTT.....",
    "..TTTt.TTTt.....",
    "..HHH...HHH.....",
    ".KHHH...HHHK....",
  ]);

  // Hurt / death spin
  BB.defSprite("chef_hurt", [
    "................",
    "....WWWWWW......",
    "...WwwWWWww.....",
    "..KKKKKKKKKK....",
    "..sSSKSSKSSs....",
    "..SSSSSSSSSS....",
    "..XMMMMMMMMX....",  // X ~ open-mouth
    "..MMMMMMMMMM....",
    "...NNNNNNNN.....",
    "..CCCCCCCCCC....",
    ".SCCCCCCCCCCS...",
    ".sCcCCCCCCcs....",
    "..CCCCCCCCC.....",
    "..CTTTTTTC......",
    "..TTT..TTT......",
    ".TTT....TTT.....",
    ".HH......HH.....",
    "................",
  ], { X: "#7a1a10" });

  /* ==================== TOMATO ==================== */
  BB.defSprite("tomato", [
    "..g...",
    ".gRg..",
    "rRRRr.",
    "RRyRR.",
    "RRRRR.",
    "rRRRr.",
    ".rrr..",
  ]);
  BB.defSprite("tomato_pickup", [
    "...gg...",
    "..gRRg..",
    ".rRRRRr.",
    "rRRyRRRr",
    "RRyRRyRR",
    "rRRRRRRr",
    ".rRRRRr.",
    "..rrrr..",
  ]);

  /* ==================== ENEMIES ==================== */
  // Ketchup bottle (14x20) — iconic baseline
  BB.defSprite("ketchup", [
    "............",
    "..LLLLLLLL..",
    "..LllllllL..",
    "...LLLLLL...",
    "....DDDD....",
    "...PDDDDr...",
    "..PDDDDDDr..",
    ".PDDDDDDDDr.",
    ".PDDDDDDDDr.",
    ".LLLLLLLLLL.",
    ".LLLLggLLLL.",
    ".LLLdDDdLLL.",
    ".LLLDDDDLLL.",
    ".LLLdDDdLLL.",
    ".LLLLLLLLLL.",
    ".PDDDDDDDDr.",
    ".PDDDDDDDDr.",
    ".dDDDDDDDdr.",
    ".dDDDDDDDdr.",
    "..dddddd....",
  ], { L: "#eef0f5", P: "#f4796b", g: "#4a9d3f" });
  BB.defSprite("ketchup2", [
    "............",
    "..LLLLLLLL..",
    "..LllllllL..",
    "...LLLLLL...",
    "....DDDD....",
    "...PDDDDr...",
    "..PDDDDDDr..",
    ".PDDDDDDDDr.",
    ".PDDDDDDDDr.",
    ".LLLLLLLLLL.",
    ".LLLLggLLLL.",
    ".LLLdDDdLLL.",
    ".LLLDDDDLLL.",
    ".LLLdDDdLLL.",
    ".LLLLLLLLLL.",
    ".PDDDDDDDDr.",
    ".PDDDDDDDDr.",
    ".dDDDDDDDdr.",
    ".dDDDDDDDdr.",
    "..dddddd....",
  ], { L: "#eef0f5", P: "#f4796b", g: "#4a9d3f" });

  // Mustard bottle — yellow variant, chevron label
  BB.defSprite("mustard", [
    "............",
    ".....K......",
    ".....mm.....",
    "....mmm.....",
    "....mmmm....",
    "....LUUu....",
    "....LUUu....",
    "...LmmUUu...",
    "...LUmmUu...",
    "...LmmUUu...",
    "...LUUUUu...",
    "...LmmUUu...",
    "...LUmmUu...",
    "...LmmUUu...",
    "...LUUUUu...",
    "...LmmUUu...",
    "...LUmmUu...",
    "...LmmUUu...",
    "...LUUUUu...",
    "............",
  ], { L: "#eef0f5", m: "#7a4e0a" });

  // Pickle — squat, bumpy
  BB.defSprite("pickle", [
    "............",
    "....QQQQ....",
    "...HQQQQq...",
    "..QHQQQQqq..",
    "..QHKQQKqq..",
    "..QHQQQQqq..",
    "..QHKQQKqq..",
    "..QHQKKQqq..",
    ".nnHQQQQqq..",
    "..QHQQnQqq..",
    "..QHQQQQqnn.",
    "..QHnQQQqq..",
    ".nnHQQQQqq..",
    "..QHQQQnqq..",
    "..QHQQQQqnn.",
    "..QHQQQQqq..",
    "..QHQQQQqq..",
    "...qQQQqq...",
    "....QQqq....",
    "............",
  ], { H: "#a8e06a" });

  // Chicken leg — hops
  BB.defSprite("chicken", [
    ".............",
    ".......BB.BB.",
    ".......LBBBB.",
    ".......BBBB..",
    "......LBB....",
    "......BB.....",
    ".....LB......",
    "....HKKbb....",
    "..Hbbbcbbs...",
    ".Hbbbbbbbss..",
    ".bbcbbbbbss..",
    ".bbbKbbKbss..",
    ".bcbbbbbss...",
    ".bbbKKbbss...",
    "..bbbbsss....",
    "...bbsss.....",
    "....bss......",
    ".............",
  ], { b: "#d98a3f", s: "#a55a1e", H: "#f0c078", c: "#8a4a12", B: "#f4efe2", L: "#ffffff" });
  BB.defSprite("chicken2", [
    ".............",
    ".......BB.BB.",
    ".......LBBBB.",
    ".......BBBB..",
    "......LBB....",
    "......BB.....",
    ".....LB......",
    "....HKKbb....",
    "..Hbbbcbbs...",
    ".Hbbbbbbbss..",
    ".bbcbbbbbss..",
    ".bbbKbbKbss..",
    ".bcbbbbbss...",
    ".bbbKKbbss...",
    "..bbbbsss....",
    "...bbsss.....",
    "....bss......",
    ".............",
  ], { b: "#d98a3f", s: "#a55a1e", H: "#f0c078", c: "#8a4a12", B: "#f4efe2", L: "#ffffff" });

  // Chilli — fiery, angry (world 4). Bright orange so it separates from magma bg.
  BB.defSprite("chilli", [
    "............",
    ".....n......",
    ".....gg.....",
    "...QgggQ....",
    "..nQgggQn...",
    "..HHRRRrr...",
    "..HRKRRKr...",
    "..RRRRRrr...",
    "...RRRRrr...",
    "....RRRRrr..",
    "....RRRRrr..",
    ".....RRRrr..",
    ".....RRRrr..",
    "......RRrr..",
    "......RRrr..",
    ".......Rrr..",
    ".......Rrr..",
    "........rr..",
    "........r...",
  ], { H: "#ff7a4a" });

  // Invented: escaped French Fry (world 2), skitters
  BB.defSprite("fry", [
    "...........",
    "....a......",
    "..a.Y......",
    "..Y.Y.a....",
    "..Y.Y.Y.a..",
    "..Y.Y.Y.Y..",
    "..y.Y.Y.Y..",
    ".yYyYyYyYy.",
    ".RRRRRRRRR.",
    ".RLLLLLLLR.",
    ".RRRRRRRRR.",
    ".RRKRRRKRr.",
    "..RRRRRRR..",
    "..rRRRRRr..",
    "...rrrrr...",
    "...........",
  ], { y: "#e8b830", Y: "#ffd85a", a: "#a06a10", R: "#e23b2f", r: "#a11f17" });

  // Invented: Fried Egg blob (world 2/3), oozes
  BB.defSprite("egg", [
    "............",
    "...LLLL.....",
    "..LLLLLLLL..",
    ".LLLLLLLLLL.",
    ".LLLuUUuLLL.",
    ".LLuLUUUuLL.",
    ".LKuUUUUuKL.",
    ".LLuUUUUuLL.",
    ".LLLuUUuLLL.",
    ".LLLLLLLLLL.",
    "..LLLLLLLLL.",
    "...LLL.LL...",
    "............",
  ], { L: "#f6f2e6", u: "#ffb020", U: "#ffcf3a" });

  /* ==================== PRINCESS MAYONNAISE ==================== */
  BB.defSprite("princess", [
    "...LLLL...",
    "..LLLLLL..",
    ".LLLLLLLL.",
    ".LKLLLLKL.",   // eyes
    ".LLLLLLLL.",
    ".LLNNNNLL.",   // smile
    "..LLLLLL..",
    "..lLLLLl..",
    ".lLLLLLLl.",
    "lLLLLLLLLl",
    "lLLLLLLLLl",
    ".lLLLLLLl.",
    "..llllll..",
  ], { L: "#f7f4e0", l: "#e6dcbf", N: "#d1372b" });

  BB.defSprite("crown", [
    "y.y.y",
    "yyyyy",
    "yyyyy",
  ], { y: "#ffd34d" });

  // Flip / pogo pose — chef tucked, spatula THRUST straight down (signature move,
  // must read instantly like DuckTales' pogo). 16w x 26h; spatula reaches below feet.
  BB.defSprite("chef_flip", [
    "................",
    "....WWWWWW......",
    "...WWWWWWWW.....",
    "..WWWWWWWWWW....",
    "..WwwWWWWww.....",
    "...KKKKKKKK.....",
    "..SSSSSSSSSS....",
    "..SSEKSSEKSs....",
    "..sMMMMMMMMs....",
    "..MMMMMMMMMM....",
    ".CCNNNNNNNNCC...",
    ".SCCCCCCCCCCS...",
    ".sCcCCCCCCcs....",
    "..CCCCCCCCCC....",
    "..TTTTTTTTTT....",
    "..THHHHHHHHT....",
    ".....pKp........",
    ".....pKp........",
    ".....pKp........",
    "...PPPPPPPP.....",
    "..PPPPPPPPPP....",
    "..PPPPPPPPPP....",
    "..lPPPPPPPPl....",
    "...PPPPPPPP.....",
    "....PPPPPP......",
    ".....PPPP.......",
  ], { l: "#eef0f5" });

  // Small chef-head icon for the HUD lives counter (reads as 1UP, not health)
  BB.defSprite("chef_head", [
    "..WWWW..",
    ".WWWWWW.",
    ".KKKKKK.",
    ".SSSSSS.",
    ".SKSSKS.",
    ".MMMMMM.",
    "..MMMM..",
    "..K..K..",
  ]);

  // Big boss: a proper giant ketchup bottle (20x30, scaled up by boss draw)
  BB.defSprite("ketchup_big", [
    "......LLLLLLLL......",
    "......llllllll......",
    "......llllllll......",
    ".....llllllllll.....",
    ".....KKKKKKKKKK.....",
    ".......dDDDDd.......",
    ".......dDDDDd.......",
    "......dDDDDDDd......",
    ".....dDDDDDDDDd.....",
    "....dDDDDDDDDDDd....",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDWWWWWWWWWWDd...",
    "...dDWWWWWWWWWWDd...",
    "...dDWWHHHHHHWWDd...",
    "...dDWWHHHHHHWWDd...",
    "...dDWWWWWWWWWWDd...",
    "...dDWWWWWWWWWWDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...dDDDDDDDDDDDDd...",
    "...KdDDDDDDDDDDdK...",
    "...KKdDDDDDDDDdKK...",
    "....KKKKKKKKKKKK....",
  ], { L: "#eef0f5", l: "#c9ccd6", W: "#f4f1e4", H: "#e23b2f" });

  // Giant mustard bottle (World 2 boss) — chevron squeeze label
  BB.defSprite("mustard_big", [
    "......LLLLLLLL......",
    "......llllllll......",
    "......llllllll......",
    ".....llllllllll.....",
    ".....KKKKKKKKKK.....",
    ".......uUUUUu.......",
    ".......uUUUUu.......",
    "......uUUUUUUu......",
    ".....uUUUUUUUUu.....",
    "....uUUUUUUUUUUu....",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUWWWWWWWWWWUu...",
    "...uUWnnWWWWnnWUu...",
    "...uUWWnnWWnnWWUu...",
    "...uUWWWnnnnWWWUu...",
    "...uUWWnnWWnnWWUu...",
    "...uUWWWWWWWWWWUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...uUUUUUUUUUUUUu...",
    "...KuUUUUUUUUUUuK...",
    "...KKuUUUUUUUUuKK...",
    "....KKKKKKKKKKKK....",
  ], { L: "#eef0f5", l: "#c9ccd6", U: "#ffe14d", u: "#d9a71a", W: "#f4f1e4", n: "#7a4e0a" });

  // Giant soft-serve ice-cream cone (World 3 boss "Brain Freeze") — a frozen FOOD,
  // keeping all four bosses edible. Cherry + swirl dome + waffle cone.
  BB.defSprite("brainfreeze_big", [
    "........g.........",
    ".......RRR........",
    ".......RRR........",
    "......WWWWW.......",
    ".....WWWWWWW......",
    ".....WbWWWWb......",
    "....WWWWWWWWW.....",
    "....WWWWWWWWW.....",
    "...WWWWWWWWWWW....",
    "...WWbWWWWWbWW....",
    "..WWWWWWWWWWWWW...",
    "..WWWWWWWWWWWWW...",
    "..WWbWWWWWWWbWW...",
    "..WWWWWWWWWWWWW...",
    "..WWWWWWWWWWWWW...",
    "...WWWWWWWWWWW....",
    "...bWWWWWWWWWb....",
    "...CCCCCCCCCCC....",
    "...cCcCcCcCcCc....",
    "....CCCCCCCCC.....",
    "....cCcCcCcCc.....",
    ".....CCCCCCC......",
    ".....cCcCcCc......",
    "......CCCCC......",
    "......cCcCc......",
    ".......CCC........",
    ".......cCc........",
    "........C.........",
    "........c.........",
  ], { W: "#eef8ff", b: "#a9d4ee", C: "#d9a35a", c: "#a9743a", R: "#e23b2f", g: "#4a9d3f" });

  // Giant chilli pepper (World 4 boss "Lord Habanero") — green stem crown
  BB.defSprite("habanero_big", [
    ".........v.........",
    "........vvv........",
    ".......vGGGv.......",
    "........XXX........",
    ".......XXXXX.......",
    "......XxXXXXX......",
    "......XXXXXXX......",
    ".....XXXXXXXXx.....",
    ".....XXXXXXXXX.....",
    ".....xXXXXXXXX.....",
    ".....XXXXXXXXX.....",
    ".....XXXXXXXXx.....",
    ".....XXXXXXXXX.....",
    ".....xXXXXXXXX.....",
    "......XXXXXXX......",
    "......XXXXXXx......",
    "......xXXXXXX......",
    ".......XXXXX.......",
    ".......XXXXx.......",
    ".......xXXX........",
    "........XXX........",
    "........xXx........",
    ".........X.........",
    ".........x.........",
  ], { X: "#ef4432", x: "#a11f17", v: "#4a9d3f", G: "#7bc24a" });
})();

