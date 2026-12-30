// Genera app/sw.js (uso sin conexión) con la lista de archivos y su huella. Lo ejecuta «npm run build».
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const raiz = fileURLToPath(new URL("../app/", import.meta.url)), h = createHash("sha256"), lista = [];
const recorrer = d => { for (const e of readdirSync(join(raiz, d), { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : 1))) {
  const r = d + e.name; if (e.isDirectory()) recorrer(r + "/"); else if (/\.(html|css|js|svg|png|wasm|webmanifest)$/.test(r) && r !== "sw.js") { lista.push(r); h.update(r).update(readFileSync(join(raiz, r))); } } };
recorrer(""); h.update(readFileSync(join(raiz, "_headers")));
// La portada se guarda como «./»: Cloudflare redirige index.html a esa dirección
const archivos = ["./", ...lista.filter(r => r !== "index.html")];
writeFileSync(join(raiz, "sw.js"), `/* Generado por herramientas/generar-sw.mjs: permite usar la aplicación sin conexión. */
const CACHE = "xiangqi-${h.digest("hex").slice(0, 12)}";
const ARCHIVOS = ${JSON.stringify(archivos)};
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith("xiangqi-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => { if (e.request.method === "GET") e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);
console.log(archivos.length, "archivos en sw.js");
