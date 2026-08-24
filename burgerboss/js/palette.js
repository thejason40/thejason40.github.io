/* Burger Boss — world palettes. Warm, chunky NES-ish ramps.
   Each world defines background bands + ground/platform inks + accents. */
(function () {
  "use strict";
  const BB = window.BB;

  // shared inks
  BB.PAL = {
    ink: "#0d0a16",
    ink2: "#241b3a",
    white: "#f7f4ea",
    shadow: "rgba(0,0,0,0.28)",

    // chef
    toque: "#f4f1e4",
    toqueSh: "#c9c4b0",
    skin: "#e8a976",
    skinSh: "#c47c4d",
    coat: "#eceadd",
    coatSh: "#b9b6a4",
    stache: "#5a3517",
    trouser: "#3b4a66",
    trouserSh: "#28344a",
    shoe: "#2a2030",
    neck: "#d1372b",
    spatula: "#c9ccd6",
    spatulaH: "#7d5a33",

    // tomato
    tomato: "#e23b2f",
    tomatoSh: "#a11f17",
    tomatoSeed: "#f7e08a",
    tomatoLeaf: "#4a9d3f",
  };

  // Per-world environment palettes.
  BB.WORLDS = {
    1: {
      // golden-hour diner district — warm sunset, warm-lit buildings, tan paving
      name: "DINERTOWN",
      skyTop: "#3a2a6e",   // warm purple up high
      skyBot: "#ff9e5a",   // sunset glow at the horizon
      far: "#6a4f8e",      // distant buildings (warm purple)
      farLit: "#ffe08a",   // warm lit windows
      mid: "#7a5a9a",      // nearer buildings
      groundTop: "#e6b070", // warm tan sidewalk crust
      groundBody: "#b07a44",
      groundEdge: "#6e451f",
      brickLine: "#8a5a2a",
      platform: "#f2c878",
      platformEdge: "#a06a2a",
      accent: "#ffd34d",
      hazard: "#4ad06a",   // relish goo
      cloud: "#6a4f8e",    // (unused; kept for API)
    },
    2: {
      // bright steel factory, orange platforms — high contrast
      name: "PATTY PLANT",
      skyTop: "#2a3550",
      skyBot: "#4a6a8a",
      far: "#3a4a66",
      farLit: "#ffb84a",
      mid: "#6a7a95",
      groundTop: "#c2cad6",
      groundBody: "#7a828f",
      groundEdge: "#464c56",
      brickLine: "#5a626e",
      platform: "#ffab3a",
      platformEdge: "#a05a10",
      accent: "#ff8a3a",
      hazard: "#ffcf3a",  // hot grease
      cloud: "#8a9ab0",
    },
    3: {
      name: "FROSTY FREEZER",
      skyTop: "#1a3a6a",
      skyBot: "#8ad0f0",
      far: "#5a90c0",
      farLit: "#eafaff",
      mid: "#bfe2f2",
      groundTop: "#eafaff",
      groundBody: "#a9d4ec",
      groundEdge: "#6a9cc4",
      brickLine: "#8fbfe0",
      platform: "#d6f0fb",
      platformEdge: "#7fb2d6",
      accent: "#59d3ff",
      hazard: "#bfeaff",  // slick ice
      cloud: "#ffffff",
    },
    4: {
      name: "MAGMA GRILL",
      skyTop: "#1a0710",
      skyBot: "#5a1210",
      far: "#3a0e12",
      farLit: "#ff7a20",
      mid: "#6a1e14",
      groundTop: "#7a2b18",
      groundBody: "#4a170e",
      groundEdge: "#2a0b08",
      brickLine: "#3a0f08",
      platform: "#9a3a1a",
      platformEdge: "#4a170c",
      accent: "#ff9a2a",
      hazard: "#ff5a1a",  // lava
      cloud: "#3a1014",
    },
  };
})();
