// Gemeinsame Hilfen für die Build-Skripte (nur Node-Bordmittel, keine Abhängigkeiten)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Einzige Quelle der Wahrheit für die Version: app/package.json → "version" (SemVer MAJOR.MINOR.PATCH). */
export function appVersion() {
  const v = JSON.parse(readFileSync(join(ROOT, 'app', 'package.json'), 'utf8')).version;
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v || '');
  if (!m) throw new Error(`app/package.json: ungültige Version "${v}" (erwartet MAJOR.MINOR.PATCH)`);
  const [maj, min, pat] = m.slice(1).map(Number);
  if (min > 999 || pat > 999 || maj > 2000) throw new Error('Version zu groß für versionCode');
  // versionCode steigt mit jeder Version: 1.79.0 → 1079000. Google Play erlaubt bis 2100000000.
  return { name: v, code: maj * 1000000 + min * 1000 + pat };
}

export function listFiles(dir) {
  const out = [];
  (function walk(d) {
    for (const f of readdirSync(d).sort()) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p); else out.push(p);
    }
  })(dir);
  return out;
}

export const sha256 = buf => createHash('sha256').update(buf).digest('hex');

/** Hash über alle Spieldateien (Pfad + Inhalt), Platzhalter unverändert → reproduzierbar. */
export function buildHash(wwwDir) {
  const h = createHash('sha256');
  for (const p of listFiles(wwwDir)) {
    h.update(relative(wwwDir, p).replaceAll('\\', '/') + '\0');
    h.update(readFileSync(p));
  }
  return h.digest('hex').slice(0, 10);
}
