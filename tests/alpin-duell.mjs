// Ski Alpin online: 2-Spieler-Karriere auf zwei Handys und Bestenliste mit Freunden, zwei getrennte Browser über den kleinen Test-Vermittler. Aufruf: node tests/alpin-duell.mjs [ski-alpin/www]
import { serve, chromium, CHROME, ARGS } from './lib-browser.mjs';
import { vermittler } from './mini-mqtt.mjs';
const www = process.argv[2] || new URL('../ski-alpin/www', import.meta.url).pathname;
let ok = 0, fail = 0; const check = (n, c, x = '') => { if (c) ok++; else fail++; console.log((c ? '  ✔ ' : '  ✘ ') + n, x); };
const srv = serve(www), V = vermittler(); await V.start();
const browser = await chromium.launch({ executablePath: CHROME, args: ARGS }), fehler = [];
const bereit = p => p.waitForFunction(() => document.querySelector('#load').classList.contains('off'), null, { timeout: 120000 });
async function seite(name) {
  const p = await (await browser.newContext({ viewport: { width: 390, height: 700 }, serviceWorkers: 'block' })).newPage();
  p.on('pageerror', e => { fehler.push(name + ': ' + e); console.log('   Fehler', name, String(e.stack || e).slice(0, 400)); });
  await p.addInitScript(u => { window.MQ_URLS = [u]; try { if (!localStorage.fgski_cfg) { localStorage.fgski_cfg = JSON.stringify({ q: 'niedrig', snd: 0, voice: 0 }); localStorage.fgski_lang = 'de'; } } catch (_) {} }, V.url);
  await p.goto(srv.url()); await bereit(p);
  p.bis = async (f, ms = 120000) => { try { await p.waitForFunction(f, null, { timeout: ms, polling: 150 }); return true; } catch (_) { console.log('   Lage', name, await p.evaluate(() => UI.cur + ' ' + document.querySelector('#app').innerText.replace(/\s+/g, ' ').slice(0, 200))); return false; } };
  return p;
}
const A = await seite('Host'), B = await seite('Gast');
const gleich = async () => { let g = false; for (let i = 0; i < 25 && !g; i++) { await A.waitForTimeout(300); g = await A.evaluate(() => netHash(netBild())) === await B.evaluate(() => netHash(netBild())); } return g; };
// klickt sich auf beiden Handys mit simulierten Läufen durch das Rennen bis zurück in die Zentrale
const durch = async () => { for (let k = 0; k < 900; k++) { let n = 0; for (const p of [A, B]) n += await p.evaluate(() => { if (UI.cur === 'career') return 1; if (!document.querySelector('#load').classList.contains('off')) return 0;
  for (const a of ['brSim', 'duS2', 'bdNext', 'nlT2', 'fbNext', 'cerEnd', 'sumOk', 'mjGo']) { const b = document.querySelector(`[data-a=${a}]`); if (b) { b.click(); break; } } return 0; }); if (n === 2) return true; await A.waitForTimeout(150); } return false; };
const start = async () => { await B.evaluate(() => ACT.cRace()); await A.waitForTimeout(400); await A.evaluate(() => ACT.cRace()); const f = () => !!document.querySelector('[data-a=brGo]'); return await A.bis(f) && await B.bis(f); };

await A.evaluate(() => { const c = k => Object.assign(newDraft(), { n: ['Host Eins', 'Gast Zwei'][k], sx: 'W', bib: 7 + k * 4 }); duoStart(c(0), c(1)); save('duo'); home(); ACT.duGo(); ACT.nlHost(); });
check('Raum geöffnet', await A.bis(() => !!NET.room, 20000));
await B.evaluate(t => { go('netj'); document.querySelector('#nlC').value = t; ACT.nlJoin(); }, await A.evaluate(() => netEinl()));
check('Gast verbunden, Spielstand übertragen', await B.bis(() => netOn() && DUA && UI.cur === 'career', 40000) && await gleich());
await B.evaluate(() => { const S = DBX.career; while (S.ap > 0) rest(S); save('career'); });
check('Training des Gastes kommt beim Host an', await A.bis(() => DBX.duo.S[1].ap === 0, 15000));
check('Rennen startet, wenn beide bereit sind', await start());
await B.reload(); await bereit(B);
check('Gast lädt neu und ist wieder im Rennen', await B.bis(() => netF() && !!document.querySelector('[data-a=brGo]'), 60000));
V.trennen();
check('Rennen auf beiden Handys zu Ende', await durch());
const E = await A.evaluate(() => JSON.stringify([DBX.duo.log[0], DBX.duo.S.map(s => Object.keys(s.res || {}).length)]));
check('Beide sind gewertet, Spielstände gleich', JSON.parse(E)[1].every(n => n === 1) && await gleich(), E);
check('Der Gast speichert nichts davon bei sich', await B.evaluate(() => !Object.keys(localStorage).some(k => /duo$/.test(k))));
const weg = B.evaluate(() => netLeave()).catch(() => {});
check('Gast geht, Host spielt an einem Handy weiter', await A.bis(() => !NET.room, 20000) && await A.evaluate(() => { ACT.duW(1); return ME(DBX.career).id === 'P2'; }));
// Bestenliste mit Freunden: Gruppe gründen, beitreten, Geist holen, Gruppe verlassen
await weg; // der Gast landet danach auf der Startseite
const zeit = (p, t) => p.evaluate(t => { Object.assign(QK, { m: 'tt', v: 'levi', d: 'SL', sx: 'M', diff: 'leicht' }); const k = ttKey(); DBX.pb[k] = { t, n: 'Test Athlet', sp: [14, 27, 38], nat: 'GER', r: 90 }; DBX.ghost[k] = { h: 10, d: Array.from({ length: 4000 }, (_, i) => Math.round(Math.sin(i / 7) * 900 + i)) }; save('pb'); RK = 'fr'; go('ranks'); }, t);
await zeit(A, 51.2); await zeit(B, 50.9);
await A.evaluate(() => { document.querySelector('#ligN').value = 'Anna'; ACT.ligNeu(); });
check('Gruppe gegründet', await A.bis(() => LIG.at > 0 && !LIGS.p, 30000));
await B.evaluate(t => { document.querySelector('#ligN').value = 'Bea'; document.querySelector('#ligC').value = t; ACT.ligJoin(); }, await A.evaluate(() => ligEinl()));
check('Beitritt mit Einladung', await B.bis(() => LIG.at > 0 && !LIGS.p && ligLeute().length === 2, 30000));
await B.evaluate(() => ligSync({ zwang: 1 })); await A.evaluate(() => ligSync({ zwang: 1 }));
check('Beide sehen dieselbe Reihenfolge', (await Promise.all([A, B].map(p => p.evaluate(() => ligRang(ttKey()).map(x => x.n + x.e[0]).join())))).every(x => x === 'Bea50.9,Anna51.2'));
check('Geist kommt unverändert an', await B.evaluate(async () => { const k = ttKey(), id = ligRang(k).find(x => x.n === 'Anna').id, g = await ligGeist(id, k); return !!g && JSON.stringify(g.d) === JSON.stringify(DBX.ghost[k].d); }));
await B.evaluate(() => { ACT.ligX(); document.querySelector('.modal [data-y]').click(); });
check('Verlassen wirkt auch bei den anderen', await B.bis(() => !LIG.c, 30000) && await A.evaluate(async () => { await ligSync({ zwang: 1 }); return ligLeute().length === 1; }));
check('Keine Skriptfehler', !fehler.length, fehler.join(' | ').slice(0, 300));
console.log(`\n${ok} bestanden, ${fail} fehlgeschlagen`); await browser.close(); srv.close(); V.ende(); process.exit(fail ? 1 : 0);
