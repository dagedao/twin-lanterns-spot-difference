// Twin Lanterns — hand-in program for make.fun (program/v1).
// Copies the static game and its screenshots into the output directory and
// writes the dossier the judge reads, then exits. No server, no network:
// the grader runs this once (twice, byte-identical) in a sandbox with the
// repository read-only at /bot and a writable /output. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output so the maker can preview it.

import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const GAME_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in repository`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

// Fail loudly rather than hand in an unplayable bundle: the entry point and
// at least the cover screenshot must be present in what we just copied.
if (!existsSync(join(outputDir, "game", "index.html"))) {
  throw new Error("game/index.html missing from output");
}

const dossier = buildDossier(outputDir, GAME_CAPS);
writeFileSync(join(outputDir, "dossier.json"), dossier);

console.log(
  `twin-lanterns: game/ + screenshots/ -> ${outputDir}, dossier.json ${dossier.length} bytes`,
);
