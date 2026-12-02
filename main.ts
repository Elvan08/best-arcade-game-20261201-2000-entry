// VOIDPULSE — the hand-in program (Node 22, standard library only).
//
// The game itself is the game/ folder beside this file: plain static files a
// desktop browser plays offline. This program hands it in the way the bounty
// asks: it copies game/ and screenshots/ to /output and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// kit's library, unchanged. The grader runs it twice and expects the same
// bytes both times, so it writes nothing time-shaped: no dates, no random
// names, only the game's own files and the dossier the library builds.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, as the kit states them: at most 4 screenshots of
// 256 KiB, at most 993 files and 48 MiB under game/, no game path over
// 1,000 bytes, and the dossier's text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so a local run is where
  // a refusal gets read: name it, then list the measurements it came from.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(measurements(out));
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`VOIDPULSE handed in: game/ + ${shots.length} screenshots (${shots.join(', ')}) + dossier.json`);
}

// The sizes a refusal is usually about, one line each, so the fix is obvious.
function measurements(dir: string): string {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  let files = 0;
  let bytes = 0;
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { files += 1; bytes += statSync(p).size; }
    }
  };
  if (existsSync(gameDir)) walk(gameDir);
  lines.push(`  game/: ${files} files, ${bytes} bytes (caps: 993 files, 50331648 bytes)`);
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    for (const name of readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort()) {
      lines.push(`  screenshots/${name}: ${statSync(join(shotsDir, name)).size} bytes (cap: 262144)`);
    }
  }
  return lines.join('\n');
}
