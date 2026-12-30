// Copia Fairy-Stockfish (GPL-3.0) de node_modules a app/js/motor/. Lo ejecuta «npm run build».
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
const de = new URL("../node_modules/fairy-stockfish-nnue.wasm/", import.meta.url), a = new URL("../app/js/motor/", import.meta.url);
mkdirSync(a, { recursive: true });
for (const f of ["stockfish.js", "stockfish.wasm", "stockfish.worker.js"]) {
  if (!existsSync(new URL(f, de))) { console.error(`Falta ${f}. Ejecuta antes «npm install».`); process.exit(1); }
  copyFileSync(new URL(f, de), new URL(f, a));
}
for (const f of ["Copying.txt", "AUTHORS"]) if (existsSync(new URL(f, de))) copyFileSync(new URL(f, de), new URL(f + (f.includes(".") ? "" : ".txt"), a));
console.log("Fairy-Stockfish copiado en app/js/motor/");
