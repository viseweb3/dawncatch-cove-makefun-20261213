// Dawncatch Cove's hand-in program (Node 22, standard library only).
//
// The entry is the static game under game/ plus its screenshots. This
// program copies both into the output directory (/output in the grader,
// MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json there with the
// kit's buildDossier, under the same caps the scorer applies: dossier
// text at most 160 KiB, at most 4 screenshots of 256 KiB, game/ at most
// 993 entries and 48 MiB with paths of at most 1000 bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(name: string): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) return;
  cpSync(from, join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyInto('game');
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
copyInto('screenshots');

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the entry was refused — ${err.message}`);
    console.error('Fix the named file, then run again: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts');
  } else {
    console.error(err);
  }
  process.exitCode = 1;
}
