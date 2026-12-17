// Speichertest mit ?debug=1: zehn Sprünge (Stufen Hoch → Mittel → Ultra Realistic → Niedrig), danach fünf Minuten Menü.
//   node tests/memtest.mjs [app/www] [--csv datei.csv]
// Uhr deterministisch (det.js): „fünf Minuten“ sind 18 000 Bild-Aufrufe à 1/60 s. Ende mit Code 1, wenn Wachstum auffällig ist.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HERE, open, START, built } from './lib-browser.mjs';

const WWW = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : join(HERE, '..', 'app', 'www');
const ci = process.argv.indexOf('--csv'), CSV = ci > 0 ? process.argv[ci + 1] : null;
const PLAN = ['hoch', 'hoch', 'hoch', 'mittel', 'mittel', 'mittel', 'real', 'real', 'niedrig', 'niedrig'];

const S = await open(WWW, { gfx: PLAN[0], query: '?debug=1', w: 400, h: 225 }), pg = S.pg;
let code = 0;
try {
  for (let i = 0; i < PLAN.length; i++) {
    await pg.evaluate(lv => { if (GFX !== lv) setGfx(lv); }, PLAN[i]);
    await pg.evaluate(START);
    if (!await built(pg)) throw new Error(`Sprung ${i + 1}: Szene nicht fertig`);
    const r = await pg.evaluate(() => { J.redDur = J.lightT;
      for (let k = 0; k < 4000; k++) { __autoplay(); __step(1, 1000 / 60); if (J && (J.phase === 'landed' || J.phase === 'crash') && J.t > 1.5) return { dist: J.dist, gfx: GFX }; }
      return null; });
    if (!r) throw new Error(`Sprung ${i + 1}: nicht beendet`);
    console.log(`Sprung ${i + 1}: ${r.gfx}, ${r.dist} m`);
    await pg.evaluate(() => menu());
  }
  for (let m = 0; m < 60; m++) await pg.evaluate(() => __step(300, 1000 / 60)); // 60 × 300 Aufrufe = 5 min
  console.log('Menü: 5 min');
  const out = await pg.evaluate(() => ({ txt: memReport(), E: mdEval(), n: MD.s.length, csv: (() => { const L = ['messpunkt_s,bild,heap_used_mb,buffer,texturen,programme,textur_mb_geschaetzt,stufe,modus'];
    for (const x of MD.s) L.push([x.t.toFixed(1), x.f, x.heap_used_mb == null ? MD_NA : x.heap_used_mb.toFixed(1), x.buffer, x.texturen, x.programme, x.textur_mb_geschaetzt.toFixed(1), x.g, x.bg ? 'aufbau' : x.m].join(','));
    return L.join('\n'); })() }));
  console.log(out.txt);
  if (CSV) writeFileSync(CSV, out.csv + '\n');
  if (out.E.flags.length) code = 1;
  if (S.errors.length) { console.log('Skriptfehler:', S.errors.join(' | ')); code = 1; }
} catch (e) { console.log('FEHLER', e.message); code = 1; } finally { await S.close(); }
process.exit(code);
