/* Burger Boss — high score table. Persisted to localStorage, pre-seeded with
   DRL (1st) and BOBSUX (2nd) so a new player starts below both. */
(function () {
  "use strict";
  const BB = window.BB;
  const KEY = "burgerboss.highscores.v1";

  const DEFAULTS = [
    { name: "DRL", score: 50000 },
    { name: "BOBSUX", score: 40000 },
    { name: "LINDAB", score: 28000 },
    { name: "GENEB", score: 22000 },
    { name: "TINAB", score: 18000 },
    { name: "LOUISE", score: 14000 },
    { name: "TEDDY", score: 10000 },
    { name: "MORTM", score: 7000 },
    { name: "JIMMYP", score: 5000 },
    { name: "REGULR", score: 3000 },
  ];
  const MAX = 10;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) return sanitize(arr);
      }
    } catch (e) {}
    return DEFAULTS.map((o) => ({ name: o.name, score: o.score }));
  }
  function sanitize(arr) {
    return arr
      .filter((o) => o && typeof o.name === "string" && isFinite(o.score))
      .map((o) => ({ name: o.name.slice(0, 8).toUpperCase(), score: o.score | 0 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX);
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }

  let table = load();

  BB.Scores = {
    all: () => table.slice(),
    top: () => table[0],
    lowest: () => table[table.length - 1],
    qualifies(score) {
      if (score <= 0) return false;
      return table.length < MAX || score > table[table.length - 1].score;
    },
    rankFor(score) {
      let r = 0;
      while (r < table.length && score <= table[r].score) r++;
      return r; // 0-based insertion rank
    },
    add(name, score) {
      name = (name || "PLAYER").toUpperCase().slice(0, 8);
      table.push({ name, score: score | 0 });
      table.sort((a, b) => b.score - a.score);
      table = table.slice(0, MAX);
      save(table);
      return table.findIndex((e) => e.name === name && e.score === (score | 0));
    },
    reset() { table = DEFAULTS.map((o) => ({ name: o.name, score: o.score })); save(table); },
  };
})();
