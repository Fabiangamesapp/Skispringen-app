// Stufenwechsel und Kontextverlust: Hoch → Ultra → Ultra Realistic → Mittel, zwei Sprünge hintereinander, Wechsel hin und zurück,
// Kontextverlust/-wiederherstellung (auf Ultra Realistic → Rückfall auf Ultra). Zählt WebGL-Objekte über ?debug=1.
//   node tests/gfxswitch.mjs [app/www]
import { join } from 'node:path';
import { HERE, open, START, built } from './lib-browser.mjs';

const WWW = process.argv[2] || join(HERE, '..', 'app', 'www');
let fail = 0; const ok = (c, n, i = '') => { console.log(`  ${c ? '✔' : '✘'} ${n} ${c ? '' : i}`); if (!c) fail++; };
const S = await open(WWW, { gfx: 'hoch', query: '?debug=1', w: 400, h: 225 }), pg = S.pg;
const cnt = () => pg.evaluate(() => ({ ...G3.gl._md, gfx: GFX, pp: !!G3.pp, ok: G3.ok, lost: G3.lost }));
const jump = () => pg.evaluate(() => { const J0 = J; J.redDur = J.lightT;
  for (let k = 0; k < 12000; k++) { __autoplay(); __step(1, 1000 / 60); if (J && J !== J0 && J.phase === 'ready') return { rs: G3.rs, rsJ: G3.rsJ, dist: J0.dist }; } return null; });
try {
  await pg.evaluate(START); ok(await built(pg), 'Szene Hoch gebaut');
  const r1 = await jump(), r2 = await jump();
  ok(r1 && r2, 'zwei Sprünge hintereinander', JSON.stringify([r1, r2]));
  ok(r2 && r2.rs === (r2.rsJ || 1), 'Sprungstart: Render-Auflösung = gelernte Auflösung des vorigen Sprungs (kein Neustart bei 100 %)', JSON.stringify(r2));
  for (let i = 0; i < 60 && !(await pg.evaluate(() => typeof A3 === 'undefined' || A3.ok || A3.fail)); i++) await pg.waitForTimeout(500); /* 3D-Modell lädt nach – erst danach zählen */
  // Wechsel hin und zurück: danach gleiche Objektzahl wie vorher (nichts bleibt liegen)
  const hin = async () => { await pg.evaluate(() => { setGfx('ultra'); }); await built(pg); await pg.evaluate(() => { setGfx('hoch'); }); await built(pg); await pg.evaluate(() => __step(5)); return cnt(); };
  const a = await hin(), b = await hin(), b2 = await hin(); /* erster Wechsel legt Nachgeladenes an; danach darf nichts mehr wachsen */
  ok(b2.tex <= a.tex && b2.prog <= a.prog && b2.buf <= a.buf, 'Wechsel Hoch ↔ Ultra (3×): keine liegengebliebenen Objekte', JSON.stringify([a, b, b2]));
  const seen = [];
  for (const lv of ['hoch', 'ultra', 'real', 'mittel']) { await pg.evaluate(l => setGfx(l), lv); ok(await built(pg), `Stufe ${lv} gebaut`); await pg.evaluate(() => __step(10)); seen.push(await cnt()); }
  console.log('   ' + seen.map(x => `${x.gfx}: ${x.tex} Tex / ${x.prog} Prog / ${x.buf} Buf`).join(' · '));
  ok(seen.every(x => x.ok), 'alle Stufen laufen');
  // zweite Runde: gleiche Zahlen wie in der ersten (Wachstum = Leck)
  const again = []; for (const lv of ['hoch', 'ultra', 'real', 'mittel']) { await pg.evaluate(l => setGfx(l), lv); await built(pg); await pg.evaluate(() => __step(10)); again.push(await cnt()); }
  ok(again.every((x, i) => x.tex <= seen[i].tex && x.prog <= seen[i].prog && x.buf <= seen[i].buf), 'zweite Runde: kein Wachstum', JSON.stringify(again.map(x => [x.tex, x.prog])));
  // Kontextverlust auf Ultra Realistic → nach der Wiederherstellung Ultra mit Meldung
  await pg.evaluate(() => setGfx('real')); await built(pg);
  await pg.evaluate(() => { const l = G3.gl.getExtension('WEBGL_lose_context'); window.__lc = l; l.loseContext(); });
  await pg.waitForTimeout(500); await pg.evaluate(() => __step(5)); ok(await pg.evaluate(() => G3.lost), 'Kontextverlust erkannt');
  await pg.evaluate(() => window.__lc.restoreContext()); await pg.waitForTimeout(1500); await pg.evaluate(() => __step(5));
  ok(await built(pg), 'Szene nach Wiederherstellung gebaut');
  const c = await cnt(), msg = await pg.evaluate(() => document.getElementById('prompt').textContent);
  ok(c.gfx === 'ultra' && c.ok && !c.lost, 'Rückfall Ultra Realistic → Ultra', JSON.stringify(c));
  ok(/Ultra/.test(msg), 'Meldung angezeigt', msg);
  // Rückfall bei Framebuffer-/Speicherfehler (simuliert)
  await pg.evaluate(() => setGfx('real')); await built(pg); await pg.evaluate(() => { G3.fallReq = 'Test'; __step(3); });
  ok(await pg.evaluate(() => GFX) === 'ultra', 'Rückfall bei gemeldetem Speicherfehler');
  ok(S.errors.length === 0, 'keine Skriptfehler', S.errors.join(' | '));
} catch (e) { ok(false, 'Ablauf', e.message); } finally { await S.close(); }
console.log(fail ? `${fail} fehlgeschlagen` : 'alle bestanden'); process.exit(fail ? 1 : 0);
