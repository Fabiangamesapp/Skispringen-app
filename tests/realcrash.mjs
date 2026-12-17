// Absturzschutz Ultra Realistic: Marke vom abgebrochenen Aufbau → beim Start Ultra, auf Skiflugschanzen gesperrt (zweites Wählen erlaubt),
// normale Schanzen weiter frei; stabiler Lauf entfernt die Marke.   node tests/realcrash.mjs [app/www]
import { join } from 'node:path';
import { HERE, open, built } from './lib-browser.mjs';
const WWW = process.argv[2] || join(HERE, '..', 'app', 'www');
let fail = 0; const ok = (c, n, i = '') => { console.log(`  ${c ? '✔' : '✘'} ${n} ${c ? '' : i}`); if (!c) fail++; };
const S = await open(WWW, { gfx: 'real', w: 400, h: 225 }), pg = S.pg;
const go = ev => pg.evaluate(f => { const e = EVENTS.find(x => f ? x.flying : (!x.flying && !x.team)); __reseed(1); startComp(e, true, true); COMP.flyDone = true; J.fly = null; J.redDur = 1e9; return e.city; }, ev);
try {
  // 1) normaler Lauf auf Ultra Realistic: Marke gesetzt, nach 300 Bildern wieder weg
  await go(false); ok(await built(pg), 'Normalschanze auf Ultra Realistic gebaut');
  ok(await pg.evaluate(() => !!localStorage.getItem('skisprung_realtry')), 'Marke während des Aufbaus gesetzt');
  await pg.evaluate(() => __step(400)); ok(await pg.evaluate(() => !localStorage.getItem('skisprung_realtry')), 'Marke nach stabilem Lauf entfernt');
  // 2) „Absturz“ auf Skiflugschanze simulieren: Marke stehen lassen, Seite neu laden
  await pg.evaluate(() => { G3.rtry = 0; localStorage.setItem('skisprung_realtry', 'flug|1'); localStorage.setItem('skisprung_gfx', 'real'); });
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof EVENTS !== 'undefined' && typeof startComp === 'function'); await pg.evaluate(() => __step(120));
  ok(await pg.evaluate(() => GFX === 'ultra' && localStorage.getItem('skisprung_realcrash') === 'flug'), 'nach Absturz: Start auf Ultra, gemerkt für Skiflug');
  ok(/Ultra/.test(await pg.evaluate(() => document.body.innerText)), 'Hinweis beim Start');
  await go(true); await built(pg); await pg.evaluate(() => setGfx('real'));
  ok(await pg.evaluate(() => GFX) === 'ultra', 'Skiflugschanze: Ultra Realistic zunächst gesperrt');
  await pg.evaluate(() => setGfx('real')); ok(await pg.evaluate(() => GFX) === 'real', 'zweites Wählen: trotzdem Ultra Realistic');
  await pg.evaluate(() => { localStorage.setItem('skisprung_realcrash', 'flug'); setGfx('ultra'); }); await go(false); await built(pg); await pg.evaluate(() => setGfx('real'));
  ok(await pg.evaluate(() => GFX) === 'real', 'Normalschanze: Ultra Realistic weiter frei');
  ok(S.errors.length === 0, 'keine Skriptfehler', S.errors.join(' | '));
} catch (e) { ok(false, 'Ablauf', e.message); } finally { await S.close(); }
console.log(fail ? `${fail} fehlgeschlagen` : 'alle bestanden'); process.exit(fail ? 1 : 0);
