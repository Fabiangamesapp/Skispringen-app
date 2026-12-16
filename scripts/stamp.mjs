// Stempelt Version und Build-Kennung in die Spieldateien.
//   node scripts/stamp.mjs app/www
// Ersetzt __APP_VERSION__ und __BUILD_ID__ in sw.js und index.html. Die Build-Kennung ist
// „<version>-<hash>“; der Hash wird über alle Dateien VOR dem Stempeln gebildet (reproduzierbar).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { appVersion, buildHash } from './lib.mjs';

const dir = process.argv[2];
if (!dir) { console.error('Aufruf: node scripts/stamp.mjs <www-Ordner>'); process.exit(2); }

const v = appVersion();
const id = `${v.name}-${buildHash(dir)}`;
for (const f of ['sw.js', 'index.html']) {
  const p = join(dir, f);
  const s = readFileSync(p, 'utf8');
  if (!s.includes('__BUILD_ID__')) { console.error(`${p}: Platzhalter __BUILD_ID__ fehlt`); process.exit(1); }
  writeFileSync(p, s.replaceAll('__BUILD_ID__', id).replaceAll('__APP_VERSION__', v.name));
}
console.log(`gestempelt: ${id}`);
