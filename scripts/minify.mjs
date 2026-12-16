// Schritt 1 der Code-Aufteilung: Auslieferung verkleinern, ohne den Quelltext zu verändern.
//   node scripts/minify.mjs app/www/index.html
// Minifiziert jedes eingebettete <script> und <style> mit esbuild. Globale Namen bleiben erhalten
// (klassische Skripte teilen sich den globalen Gültigkeitsbereich), nur lokale Namen werden gekürzt.
// Die Quelle im Repository bleibt lesbar; minifiziert wird nur die Kopie im Build.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';
// esbuild liegt in app/node_modules (npm install im Ordner app)
const { transform } = createRequire(join(ROOT, 'app', 'package.json'))('esbuild');

const f = process.argv[2];
let html = readFileSync(f, 'utf8');
const before = Buffer.byteLength(html);
const parts = [];
let last = 0;
const re = /<(script|style)(\s[^>]*)?>([\s\S]*?)<\/\1>/g;
for (const m of html.matchAll(re)) {
  const [all, tag, attrs = '', body] = m;
  parts.push(html.slice(last, m.index));
  last = m.index + all.length;
  if (/\bsrc=/.test(attrs) || /type="(?!text\/javascript|module)[^"]+"/.test(attrs) || body.trim().length < 200) { parts.push(all); continue; }
  const r = await transform(body, {
    loader: tag === 'style' ? 'css' : 'js',
    minify: true,
    legalComments: 'inline',
    target: tag === 'style' ? ['chrome80', 'safari14'] : 'es2020',
    // klassische Skripte: Namen auf oberster Ebene NICHT umbenennen (andere <script>-Blöcke und onclick-Attribute nutzen sie)
  });
  if (/<\/script/i.test(r.code)) throw new Error('minifiziertes Skript enthält </script');
  parts.push(`<${tag}${attrs}>${r.code}</${tag}>`);
}
parts.push(html.slice(last));
html = parts.join('');
writeFileSync(f, html);
console.log(`minifiziert: ${(before / 1048576).toFixed(2)} MB → ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MB`);
