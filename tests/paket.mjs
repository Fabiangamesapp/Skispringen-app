// Test des Namenspakets: ein Code mit Probenamen wird in einem Spiel eingefügt und muss in beiden gelten; Spielstände werden umgestellt und lassen sich genau zurückstellen.
//   node tests/paket.mjs <Ordner mit skisprung/ oder spielen/ und ski-alpin/> [code.txt]
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium, CHROME, ARGS, serve } from './lib-browser.mjs';
const [dir = 'app/dist', codeFile] = process.argv.slice(2), web = existsSync(join(dir, 'spielen')), J = web ? 'spielen/index.html' : 'skisprung/index.html', A = web ? 'ski-alpin/spielen/index.html' : 'ski-alpin/index.html';
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const probe = { v: 1, t: 'Probe', d: 'Test', n: [['Doman Praluz', 'Probe Adler'], ['Nike Praluz', 'Probe Adlerin'], ['Marek Oderbach', 'Probe Fahrer'], ['Mikayla Shefferson', 'Probe Läuferin']], w: { de: [['Neujahrstournee', 'Probetournee']] }, y: { 'Probe Fahrer': 1990 }, j: [['Doman Praluz', 'Probe Abfahrer', 'BEL', 1991]], o: [['Marlo Oderbach', 'Marek Oderbach']] };
const b64 = gzipSync(Buffer.from(JSON.stringify(probe))).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const code = codeFile ? readFileSync(codeFile, 'utf8').trim() : `FGP1.${b64}.${hash(b64)}`;
let fail = 0; const ok = (v, t, x = '') => { console.log((v ? '  ✔ ' : '  ✘ ') + t, x); if (!v) fail++; };
const W = serve(dir), base = W.url().replace('index.html', ''), b = await chromium.launch({ executablePath: CHROME, args: ARGS });
const c = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(String(e)));
await p.addInitScript(() => { try { localStorage.setItem('skisprung_gfx', 'niedrig'); localStorage.setItem('skisprung_lang', 'de'); localStorage.setItem('skisprung_tut', '1'); localStorage.setItem('fgski_lang', 'de'); } catch (e) {} });
const sprung = async () => { await p.goto(base + J, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => typeof EVENTS !== 'undefined' && typeof startComp === 'function', null, { timeout: 120000 }); };
const alpin = async () => { await p.goto(base + A, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.querySelector('#load').classList.contains('off'), null, { timeout: 120000 }); };
const ohne = s => { const o = JSON.parse(s); delete o.pkR; delete o.savedAt; return JSON.stringify(o); };
const erster = codeFile ? null : ['Doman Praluz', 'Probe Adler'];
// Ausgangslage: je ein Spielstand mit den Namen des Spiels
await sprung(); const j0 = await p.evaluate(() => { newCareer('Mia Muster', 'GER', 'mittel', 'm'); S.tier = 'wc'; for (let i = 0; i < 8; i++) skipEvent('x'); save(); load(); save(); return localStorage.getItem(SAVE_KEY); });
await alpin(); const a0 = await p.evaluate(() => { const w = newWorld('probe'); w.seasonMe = Object.keys(w.ath)[3]; DBX.season = { W: w }; save('season'); migrate(); save('season'); return [localStorage.getItem('fgski_season'), ALPIN_M[0][0]]; });
// Falsche Eingaben ablehnen, Code im Skispringen über die Einstellungen einfügen
await sprung(); await p.evaluate(() => settings(() => menu())); await p.evaluate(() => document.querySelector('#mPk').click());
for (const [t, x] of [['leere Eingabe', ' '], ['falscher Text', 'hallo'], ['abgeschnittener Code', code.slice(0, 80) + '.' + code.split('.')[2]]]) { await p.evaluate(x => { document.querySelector('#pkI').value = x; document.querySelector('#pkGo').click(); }, x); await p.waitForTimeout(200); ok(await p.evaluate(() => !localStorage.getItem('fg_paket') && document.querySelector('#pkM').textContent.length > 5), t + ' wird abgelehnt'); }
// nur einfügen, kein weiterer Knopf
const kopiere = () => p.evaluate(x => navigator.clipboard.writeText(x), code), warte = async f => { await p.evaluate(() => { window.__alt = 1; }); await f(); await p.waitForFunction(() => !window.__alt && !!localStorage.getItem('fg_paket'), null, { timeout: 30000 }).catch(() => {}); }; // neu geladen und Code übernommen
await c.grantPermissions(['clipboard-read', 'clipboard-write']); await kopiere(); await p.fill('#pkI', ''); await p.focus('#pkI'); await warte(() => p.keyboard.press('Control+V'));
ok(await p.evaluate(() => JSON.parse(localStorage.getItem('fg_paket')).on === 1), 'Skispringen: Einfügen allein genügt, Spiel startet neu');
await sprung(); const j1 = await p.evaluate(() => { load(); hub(); return [localStorage.getItem(SAVE_KEY), ATHLETES[0][0], S.player.name, tr('Neujahrstournee')]; });
ok(j1[1] !== 'Doman Praluz' && !j1[0].includes('"Doman Praluz"') && j1[2] === 'Mia Muster', 'Skispringen: Liste und Spielstand umgestellt', `${j1[1]}, ${j1[3]}`); ok(j1[3] !== 'Neujahrstournee', 'Skispringen: Bezeichnung getauscht');
await alpin(); const a1 = await p.evaluate(() => { loadAll(); const x = JSON.stringify(DBX.season); return [ALPIN_M[0][0], ALPIN_M[0][2], ALPIN_W[0][0], x.includes('"Marek Oderbach"'), x.includes('"' + ALPIN_M[0][0] + '"'), SHARED.jumpersM[0][0], DBX.season.W.ath.jM0.n, DBX.season.W.ath.jM0.nat]; });
ok(a1[6] === a1[5] && a1[7] === 'BEL' && a1[5] !== j1[1], 'Ski Alpin: Skirennläufer statt Skispringer', `${a1[6]} (${a1[7]})`);
ok(a1[0] !== 'Marek Oderbach' && !a1[3] && a1[4], 'Ski Alpin: derselbe Code gilt, Spielstand umgestellt', a1.join(' · '));
await p.evaluate(() => { CFT = 'save'; draw('cfg'); }); ok(/Paket ist eingeschaltet/.test(await p.evaluate(() => document.querySelector('#app').innerText)), 'Ski Alpin: Anzeige in den Einstellungen');
// Spielstand aus einer sehr alten Fassung (frühere Namen), gespielt als Fahrer aus der Liste
const a3 = await p.evaluate(() => { const alt = DBX.season, neu = ALPIN_M[0][0]; DBX.season = JSON.parse(JSON.stringify(alt).split(neu).join('Marlo Oderbach')); DBX.season.W.seasonMe = 'aM0'; DBX.season.W.ath.aM0.me = 1; migrate(); const r = [ME(DBX.season).n, neu, JSON.stringify(DBX.season).includes('Oderbach')]; DBX.season = alt; return r; });
ok(a3[0] === a3[1] && !a3[2], 'Ski Alpin: auch alte Namen und der gespielte Fahrer werden getauscht', a3[0]);
// Ausschalten in Ski Alpin: beide Spielstände wieder genau wie vorher
await p.evaluate(() => save('season')); await Promise.all([p.waitForEvent('framenavigated', { timeout: 30000 }), p.evaluate(() => ACT.pkT())]);
await alpin(); const a2 = await p.evaluate(() => { loadAll(); save('season'); return [localStorage.getItem('fgski_season'), ALPIN_M[0][0]]; }); ok(a2[1] === a0[1] && ohne(a2[0]) === ohne(a0[0]), 'Ski Alpin: ausgeschaltet, Spielstand wie vorher');
await sprung(); const j2 = await p.evaluate(() => { load(); return [localStorage.getItem(SAVE_KEY), ATHLETES[0][0]]; }); ok(j2[1] === 'Doman Praluz' && ohne(j2[0]) === ohne(j0), 'Skispringen: ausgeschaltet, Spielstand wie vorher');
// dasselbe über den Knopf (Zwischenablage) und in Ski Alpin
const sofort = ohneSpeicher => p.waitForFunction(o => ALPIN_M[0][0] !== 'Marek Oderbach' && !JSON.stringify(WORLD()).includes('"Marek Oderbach"') && (o || !!localStorage.getItem('fg_paket')), ohneSpeicher, { timeout: 30000 }).then(() => true, () => false);
const weg = () => p.evaluate(() => localStorage.removeItem('fg_paket')), an = () => p.evaluate(() => !window.__alt && !!localStorage.getItem('fg_paket'));
await weg(); await sprung(); await p.evaluate(() => { settings(() => menu()); document.querySelector('#mPk').click(); }); await kopiere(); await warte(() => p.evaluate(() => document.querySelector('#pkGo').click())); ok(await an(), 'Skispringen: Knopf holt den kopierten Code');
await weg(); await alpin(); await p.evaluate(() => ACT.pkI()); await kopiere(); await p.focus('#pkC'); await p.keyboard.press('Control+V'); ok(await sofort(), 'Ski Alpin: Einfügen allein genügt, Namen gelten sofort');
await weg(); await alpin(); await p.evaluate(() => ACT.pkI()); await kopiere(); await p.evaluate(() => document.querySelector('.modal [data-y]').click()); ok(await sofort(), 'Ski Alpin: Knopf holt den kopierten Code');
await weg(); await alpin(); await p.evaluate(() => { Storage.prototype.setItem = () => { throw Error('gesperrt'); }; ACT.pkI(); }); await p.evaluate(x => { const f = document.querySelector('#pkC'); f.value = x; f.oninput(); }, code); ok(await sofort(1), 'Ski Alpin: wirkt auch ohne Speicher');
await weg(); await alpin(); await p.evaluate(() => { navigator.clipboard.readText = () => Promise.reject(Error('gesperrt')); ACT.pkI(); document.querySelector('.modal [data-y]').click(); }); await p.waitForTimeout(200); ok(/gedrückt/.test(await p.textContent('#pkM')), 'Hinweis, wenn die Zwischenablage gesperrt ist');
ok(!err.length, 'keine Skriptfehler', err.join(' | ').slice(0, 300)); await b.close(); W.close(); console.log(fail ? `${fail} Fehler` : 'Namenspaket: alles in Ordnung'); process.exit(fail ? 1 : 0);
