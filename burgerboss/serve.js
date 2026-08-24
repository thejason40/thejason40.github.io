// Dev-only no-cache static server for Burger Boss.
// The game itself is pure static files — deploy the folder to any host.
// This server exists only so local reloads always fetch fresh assets
// (browser caching of the JS otherwise masks edits during development).
//   node serve.js            (serves this folder on :8123)
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = __dirname, PORT = parseInt(process.env.PORT || "8123", 10);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const fp = path.join(ROOT, path.normalize(p));
  fs.readFile(fp, (err, data) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
    if (err) { res.writeHead(404); res.end("404 " + p); return; }
    res.setHeader("Content-Type", TYPES[path.extname(fp)] || "application/octet-stream");
    res.writeHead(200); res.end(data);
  });
}).listen(PORT, () => console.log("Burger Boss dev server (no-cache) on http://localhost:" + PORT));
