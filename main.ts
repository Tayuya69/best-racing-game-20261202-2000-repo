// Ember Ridge — Night Rally: the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, so the judge reads exactly the game that was built here.
//
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Pre-flight: refuse early with a plain message instead of a bare dossier
// error when the game page or the screenshots are missing — the local run
// showed buildDossier's own refusal names only the first problem it meets.
const preflight: string[] = [];
if (!existsSync(join(here, 'game', 'index.html'))) {
  preflight.push('game/index.html is missing (the page a browser opens)');
}
const shotDir = join(here, 'screenshots');
if (!existsSync(shotDir)) {
  preflight.push('screenshots/ is missing (it holds the 3 or 4 game screenshots)');
} else {
  const shots = readdirSync(shotDir).filter((n) => !n.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) {
    preflight.push(`screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
}
if (preflight.length > 0) {
  for (const line of preflight) console.error(`main.ts: ${line}`);
  process.exitCode = 1;
} else {

// Copy the game and its screenshots beside the dossier, exactly as built.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse
// an entry the scorer would refuse (too many or too large screenshots, game/
// over its file/byte/path caps). Refusing here keeps a bad entry local.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = countScreenshots(join(out, 'screenshots'));
  const gameFiles = countGameFiles(join(out, 'game'));
  console.log(`dossier.json written (${dossier.length} bytes, ${shots} screenshots, ${gameFiles} game files)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written — ${err.message}`);
  console.error('main.ts: check game/ and screenshots/ against the caps above, then re-run.');
  process.exitCode = 1;
}
} // end of pre-flight else

function countGameFiles(dir: string): number {
  let n = 0;
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(d, e.name));
      else n++;
    }
  };
  try {
    walk(dir);
  } catch {
    return 0;
  }
  return n;
}

function countScreenshots(dir: string): number {
  try {
    return readdirSync(dir).filter((n: string) => !n.startsWith('.')).length;
  } catch {
    return 0;
  }
}
