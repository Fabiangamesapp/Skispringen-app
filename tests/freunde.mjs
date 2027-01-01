// Bestweiten mit Freunden: getrennte Browser über den kleinen Test-Vermittler. Aufruf: node tests/freunde.mjs [www]
import { serve, chromium, CHROME, ARGS } from './lib-browser.mjs';
import { vermittler } from './mini-mqtt.mjs';
const www = process.argv[2] || new URL('../app/www', import.meta.url).pathname;
let ok = 0, fail = 0; const check = (n, c, x = '') => { if (c) ok++; else fail++; console.log((c ? '  ✔ ' : '  ✘ ') + n, x); };
const srv = serve(www), browser = await chromium.launch({ executablePath: CHROME, args: ARGS }), schlaf = ms => new Promise(r => setTimeout(r, ms));
const V = vermittler(), V2 = vermittler(); await V.start?.(); await V2.start?.();
const bis = async (pg, f, ms = 15000, a) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await pg.evaluate(f, a)) return true; } catch (_) {} await schlaf(100); } return false; };
const fehler = [];
async function seite(name, athlet, pb, { urls = [V.url, V2.url], hash = '', gen = 'm' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), pg = await ctx.newPage(); pg.on('pageerror', e => fehler.push(name + ': ' + e));
  await pg.addInitScript(`window.MQ_URLS=${JSON.stringify(urls)};window.MQ_FORCE=1;try{for(const [k,v] of [['gfx','niedrig'],['lang','de'],['tut','1'],['sound','0'],['music','0']])localStorage.setItem('skisprung_'+k,v);}catch(e){}`);
  pg.neu = async h => { await pg.goto('about:blank'); await pg.goto(srv.url() + (h || ''), { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof frScreen === 'function' && !!document.querySelector('#menu.show'), null, { timeout: 60000 }); await pg.evaluate(() => { window.glFrame = () => {}; window.draw = () => {}; }); };
  await pg.neu(hash); await pg.evaluate(([a, pb, g]) => { newCareer(a, 'GER', 'mittel', g); S.tier = 'wc'; for (const [c, d] of pb) S.pb[EVENTS.find(e => e.city.startsWith(c)).hill] = d; save(); }, [athlet, pb, gen]); return pg;
}
const tippe = (pg, id) => pg.evaluate(id => document.querySelector('#' + id).click(), id);
const auf = pg => pg.evaluate(() => { frScreen(); }), box = pg => pg.evaluate(() => document.querySelector('#frBox')?.innerText || '');
const stand = pg => pg.evaluate(() => { const o = {}; for (const [id, m] of frLeute()) { o[m.n] = {}; for (const k in m.W) o[m.n][m.W[k][5]] = m.W[k][0]; } return o; });
const sync = pg => pg.evaluate(() => frSync({ zwang: 1 }));

const A = await seite('A', 'Anton Eins', [['Oberstdorf', 131.5], ['Garmisch', 135]]), B = await seite('B', 'Berta Zwei', [['Oberstdorf', 134], ['Innsbruck', 128]]);
await auf(A); await A.evaluate(() => { document.querySelector('#frN').value = 'Toni'; }); await tippe(A, 'frNeu'); check('Gruppe angelegt', await bis(A, () => FRD.d.at > 0 && !FRD.p));
const code = await A.evaluate(() => FRD.d.c), einl = await A.evaluate(() => frEinl()); check('Einladung enthält Link und Code', einl.includes('#freunde=' + code) && /Code: \w{4}-/.test(einl));
await auf(B); await B.evaluate(c => { document.querySelector('#frN').value = 'Bert'; document.querySelector('#frC').value = [...'0123456789'].map(z => z + c.slice(1)).find(x => !onlCodeOk(x)); }, code); await tippe(B, 'frJoin'); check('falscher Code wird abgelehnt', (await box(B)).includes('Der Code stimmt nicht'));
await B.evaluate(() => { document.querySelector('#frC').value = onlNewCode(); }); await tippe(B, 'frJoin'); check('gültiger, aber unbekannter Code: keine leere Gruppe', await bis(B, () => /keine Gruppe zu finden/.test(document.querySelector('#frBox').innerText) && !FRD.d.c));
await B.evaluate(t => { document.querySelector('#frC').value = t; }, einl); await tippe(B, 'frJoin'); check('Beitreten mit ganzem Einladungstext', await bis(B, () => FRD.d.at > 0 && !FRD.p && frLeute().length === 2));
await sync(A); let a = await stand(A), b = await stand(B); check('beide sehen dieselbe Liste', JSON.stringify(a.Toni) === JSON.stringify(b.Toni) && JSON.stringify(a.Bert) === JSON.stringify(b.Bert) && a.Bert.Oberstdorf === 134 && b.Toni.Oberstdorf === 131.5, JSON.stringify(a));
await auf(A); check('Anzeige: Rückstand und Führender', /Oberstdorf HS\s137\s*−2,5 m\s*134,0/.test((await box(A)).replace(/\n/g, ' ')), (await box(A)).replace(/\s+/g, ' ').slice(-120));
// neue Bestweite im Wettkampf
const z = await A.evaluate(() => { const ev = EVENTS.find(e => e.city === 'Oberstdorf'); S.player.stats.flug = 88; return [frWeite(ev, 130), frWeite(ev, 138)]; }); check('kürzerer Sprung zählt nicht, weiterer meldet Platz 1', z[0] === '' && /Platz 1\/2/.test(z[1]), z[1]);
await A.evaluate(() => hub()); check('Karriereseite gleicht nach neuer Bestweite ab', await bis(A, () => !FRD.neu && !FRD.p && Date.now() - FRD.d.at < 5000, 8000));
await B.evaluate(() => { window.__n = []; const g = gfxNote; window.gfxNote = t => { __n.push(t); g(t); }; }); await sync(B); check('B sieht 138,0 und wird benachrichtigt', (await stand(B)).Toni.Oberstdorf === 138 && (await B.evaluate(() => __n.join())).includes('Toni hat deine Bestweite überboten'), await B.evaluate(() => __n.join()));
// dritter mit Link, gleicher Name, Damen
const C = await seite('C', 'Carla Drei', [['Oberstdorf', 120]], { hash: '#freunde=' + code, gen: 'w', urls: [V2.url] }); check('Einladungslink öffnet die Liste', await bis(C, () => !!document.querySelector('#frC') && document.querySelector('#frC').value.length > 30, 5000));
await C.evaluate(() => { document.querySelector('#frN').value = 'toni'; }); await tippe(C, 'frJoin'); check('gleicher Name: Rückfrage', await bis(C, () => !!document.querySelector('#frNein'))); await tippe(C, 'frNein'); check('als neue Person dabei, nur ein Vermittler erreichbar', await bis(C, () => frLeute().length === 3 && !FRD.p && FRD.d.at > 0), await C.evaluate(() => FRD.d.n)); check('Link aus der Adresse entfernt', !(await C.evaluate(() => location.hash)));
await sync(A); check('Damen getrennt von Herren', await A.evaluate(() => Object.values(FRD.d.M).some(m => Object.keys(m.W).some(k => k.endsWith('|w'))) && frRang(Object.keys(FRD.w).find(k => /m$/.test(k) && FRD.w[k][5] === 'Oberstdorf')).length === 2));
// Neustart, Vermittler vergisst alles, kein Netz
await A.neu(); check('nach Neustart noch in der Gruppe', await A.evaluate(() => frDa() && frLeute().length === 3 && FRD.w[Object.keys(FRD.w)[0]][0] > 0)); V.vergessen?.(); V2.vergessen?.(); await sync(A); await sync(C); check('Einträge überleben, auch wenn die Vermittler alles vergessen', Object.keys(await stand(C)).length === 3);
V.aus(); V2.aus(); await schlaf(300); await auf(A); await sync(A); check('ohne Netz: letzter Stand mit Hinweis', (await box(A)).includes('Gezeigt wird der letzte Stand') && (await box(A)).includes('Bert')); V.an(); V2.an(); await schlaf(500);
// zweite Einladung, wenn man schon in einer Gruppe ist
await B.neu('#freunde=' + await B.evaluate(() => onlNewCode())); check('zweite Einladung: Hinweis statt Schweigen', await bis(B, () => /schon in einer Gruppe/.test(document.querySelector('#frBox')?.innerText || ''), 6000));
// verlassen
await auf(B); await tippe(B, 'frX'); check('Verlassen fragt nach', (await box(B)).includes('Wirklich verlassen?')); await tippe(B, 'frX'); check('B ist draußen, eigene Weiten bleiben', await bis(B, () => !FRD.d.c && !!document.querySelector('#frNeu') && Object.keys(FRD.w).length >= 2)); await sync(A); check('A sieht B nicht mehr', !(await stand(A)).Bert, Object.keys(await stand(A)).join());
// fremde, kaputte und bösartige Einträge
const boese = await A.evaluate(() => { const r = frSan({ n: '<img src=x onerror=alert(1)>', ts: 9e99, W: { 'X|m': [999, '<b>x</b>', 'XXX', 'nix', -5, '<i>', 'GER', 1e9], '__proto__': [1], 'zu kurz': [100], 'Y|m': 'quatsch', 'Z|w': ['a'] } }); return JSON.stringify(r); }); check('kaputte Einträge werden bereinigt', !/[<>]/.test(boese) && !boese.includes('999') , boese);
check('Nachrichten klein', V.stat.max < 16000, V.stat.max + ' Byte'); check('keine Skriptfehler', !fehler.length, fehler.slice(0, 2).join(' | '));
console.log(`${ok} bestanden, ${fail} fehlgeschlagen`); await browser.close(); process.exit(fail ? 1 : 0);
