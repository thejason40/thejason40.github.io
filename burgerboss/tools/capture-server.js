// Capture server for the Burger Boss sprite lab.
// Receives POSTed dataURL PNGs and writes them to reference/renders/<name>.png.
//   node tools/capture-server.js
// POST http://localhost:8124/shot?name=foo   body = "data:image/png;base64,...."
const http = require("http"), fs = require("fs"), path = require("path");
const OUT = path.join(__dirname, "..", "reference", "renders");
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8124;
http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,GET,OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }
  if (req.method === "POST" && req.url.startsWith("/shot")) {
    const u = new URL(req.url, "http://x");
    const name = (u.searchParams.get("name") || "shot").replace(/[^a-z0-9_\-]/gi, "_");
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      const m = /^data:image\/png;base64,(.*)$/.exec(body.trim());
      if (!m) { res.writeHead(400); res.end("bad dataURL"); return; }
      fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(m[1], "base64"));
      console.log("wrote", name + ".png", "(" + m[1].length + "b64)");
      res.writeHead(200); res.end("ok");
    });
    return;
  }
  if (req.method === "GET" && req.url.startsWith("/list")) {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(fs.readdirSync(OUT)));
    return;
  }
  res.writeHead(200); res.end("capture-server up");
}).listen(PORT, () => console.log("capture-server on http://localhost:" + PORT + " -> " + OUT));
