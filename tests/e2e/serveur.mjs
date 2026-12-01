// Mise en place globale des tests de bout en bout (node --test-global-setup) :
// sert la racine du dépôt sur le port 8765, sauf si un serveur y répond déjà.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
let serveur = null;

const repond = () => new Promise((ok) => {
  const r = http.get("http://localhost:8765/", (res) => { res.resume(); ok(true); });
  r.on("error", () => ok(false)); r.setTimeout(1000, () => { r.destroy(); ok(false); });
});

export async function globalSetup() {
  if (await repond()) return;
  serveur = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = path.join(RACINE, p);
    if (!f.startsWith(RACINE)) { res.writeHead(403).end(); return; }
    if (p.endsWith("/")) f = path.join(f, "index.html");
    fs.readFile(f, (err, data) => {
      if (err) { res.writeHead(404).end(); return; }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }).end(data);
    });
  });
  await new Promise((ok) => serveur.listen(8765, ok));
}

export async function globalTeardown() { if (serveur) await new Promise((ok) => serveur.close(ok)); }
