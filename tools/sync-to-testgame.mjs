// Copia el juego a TestGame (games/bad-education/) con una lista fija de archivos.
// Uso: node tools/sync-to-testgame.mjs <ruta-testgame>
import { cpSync, mkdirSync, readdirSync, existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2];
if (!target) {
  console.error("Uso: node tools/sync-to-testgame.mjs <ruta-testgame>");
  process.exit(1);
}
const out = join(resolve(target), "games", "bad-education");

const list = (dir, test) =>
  existsSync(join(root, dir))
    ? readdirSync(join(root, dir))
        .filter(test)
        .map((f) => (dir ? `${dir}/${f}` : f))
    : [];

const files = [
  "index.html",
  "style.css",
  ...list("", (f) => f.endsWith(".js") && f !== "eslint.config.mjs"),
  ...list("assets", (f) => f.endsWith(".webp")),
  ...list("docs/art/reference", (f) => f.endsWith(".webp")),
  "assets/fonts/chalk.woff2",
  "assets/fonts/OFL.txt",
  "assets/cover.jpg",
  ...list("music", (f) => f.endsWith(".mp3")),
  "docs/art/reference/hit-player-04-shadow.jpeg",
  ...list("docs/art/v3", (f) => f.endsWith(".webp")),
];

rmSync(out, { recursive: true, force: true });
for (const f of new Set(files)) {
  mkdirSync(dirname(join(out, f)), { recursive: true });
  cpSync(join(root, f), join(out, f));
}
console.log(`${new Set(files).size} archivos copiados a ${out}`);
