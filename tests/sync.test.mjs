import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("sync copia exactamente la lista y nada más", () => {
  const dest = mkdtempSync(join(tmpdir(), "be-sync-"));
  try {
    execFileSync("node", ["tools/sync-to-testgame.mjs", dest], { stdio: "pipe" });
    const out = join(dest, "games", "bad-education");
    for (const f of ["index.html", "style.css", "story.js", "assets/full.webp", "assets/title.webp", "assets/cover.jpg", "music/victory-fades.mp3"]) {
      assert.ok(existsSync(join(out, f)), `falta ${f}`);
    }
    for (const f of ["node_modules", "tests", "docs/superpowers", "package.json", "docs/art/reference/andrin-sheet.jpeg"]) {
      assert.ok(!existsSync(join(out, f)), `sobra ${f}`);
    }
  } finally {
    rmSync(dest, { recursive: true, force: true });
  }
});
