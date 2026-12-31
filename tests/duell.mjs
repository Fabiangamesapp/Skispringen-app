// Online-Duell mit zwei getrennten Browsern: verbinden, verwalten, springen, Störungen. Aufruf: node tests/duell.mjs [www] [nur-Name]
import { serve, chromium, CHROME, ARGS } from './lib-browser.mjs';
import { vermittler } from './mini-mqtt.mjs';
const www = process.argv[2] || new URL('../app/www', import.meta.url).pathname, nur = process.argv[3] || '';
let ok = 0, fail = 0; const check = (n, c, x = '') => { if (c) ok++; else fail++; console.log((c ? '  ✔ ' : '  ✘ ') + n, x); };
const srv = serve(www), browser = await chromium.launch({ executablePath: CHROME, args: ARGS }), schlaf = ms => new Promise(r => setTimeout(r, ms));
async function seite(urls, extra = '', ctx = null) {
  ctx = ctx || await browser.newContext({ viewport: { width: 360, height: 240 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const pg = await ctx.newPage(); pg.fehler = []; pg.on('pageerror', e => pg.fehler.push(String(e)));
  await pg.addInitScript(`window.MQ_URLS=${JSON.stringify(urls)};window.MQ_FORCE=1;try{for(const [k,v] of [['gfx','niedrig'],['lang','de'],['tut','1'],['view','tv'],['sound','0'],['music','0']])localStorage.setItem('skisprung_'+k,v);}catch(e){}${extra}`);
  await laden(pg); return pg;
}
async function laden(pg) {
  if (pg.url() === 'about:blank') await pg.goto(srv.url(), { waitUntil: 'domcontentloaded' }); else await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => typeof EVENTS !== 'undefined' && typeof onlJoinScreen === 'function' && !!document.querySelector('#menu.show'), null, { timeout: 60000 });
  await pg.evaluate(() => { window.glFrame = () => {}; window.draw = () => { G3.bg = null; }; // kein Bild nötig, nur Ablauf
    window.spiel = setInterval(() => { try { if (window.halt) return; const go = document.querySelector('#panel.show #go'); if (go) { go.click(); return; }
      const p = document.querySelector('#panel.show'); if (p && !document.querySelector('#panel.show #olLoc')) { const B = [...p.querySelectorAll('button')].filter(b => b.offsetParent), b = B.find(b => /^(olGo|olOk|nx)$/.test(b.id)) || B.find(b => /^Zum Ergebnis/.test(b.textContent.trim())) || B.find(b => b.classList.contains('primary')) || B[B.length - 1]; if (b) b.click(); return; }
      if (J && !J.doneCalled) { if (J.fly) { J.fly = null; COMP.flyDone = true; }
        if (J.auto) { if (J.finish) J.finish(); return; }
        if (J.phase === 'ready') { if (J.light !== 'green') { J.redDur = 0; } else { press(); release(); } }
        else if (J.phase === 'inrun' && J.tEdge != null && !J.__to) { J.__to = 1; const f = () => { if (!J || J.phase !== 'inrun') return; if (J.t >= J.tEdge) { press(); release(); } else requestAnimationFrame(f); }; f(); }
        else if (J.phase === 'flight') { INPUT = 0.3; if (J.st.t > 0.35 && landMoving() && J.landPress === null) tryLand(); }
        else if ((J.phase === 'landed' || J.phase === 'crash') && J.t > 1.5 && J.finish) J.finish(); return; }
      if (CER) { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && /überspringen|weiter|fertig/i.test(b.textContent)); if (b) b.click(); return; }
      if (RP) { const b = document.querySelector('#rpX,#rpSkip'); if (b) b.click(); return; }
    } catch (e) { (window.spielfehler = window.spielfehler || []).push(String(e)); } }, 60); });
}
const bis = async (pg, f, ms = 30000, a) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await pg.evaluate(f, a)) return Math.max(1, Date.now() - t) / 1000; /* nie 0: das hieße „nicht erreicht“ */ } catch (_) {} await schlaf(100); } return 0; };
async function paar(urlsA, urlsB, extraB = '') {
  const A = await seite(urlsA), B = await seite(urlsB || urlsA, extraB);
  await A.evaluate(() => { newCareer('Host Eins', 'GER', 'mittel', 'm'); const q = JSON.parse(JSON.stringify(S.player)); q.name = 'Gast Zwei'; q.nat = 'AUT'; duoInit(q); for (const k in S.player.stats) { S.player.stats[k] = 85; S.duo.other.player.stats[k] = 84; } hub(); document.querySelector('#olH').click(); });
  const c = await bis(A, () => !!ONL.code && !!ONL.room, 15000); const code = await A.evaluate(() => ONL.code);
  await B.evaluate(k => { onlJoinScreen(); document.querySelector('#olCode').value = onlFmt(k); document.querySelector('#olGo').click(); }, code || '');
  return { A, B, code, c, zu: async () => { const f = [...A.fehler, ...B.fehler, ...(await A.evaluate(() => window.spielfehler || []).catch(() => [])), ...(await B.evaluate(() => window.spielfehler || []).catch(() => []))]; check('keine Skriptfehler', !f.length, f.slice(0, 2).join(' | ')); await A.context().close(); await B.context().close(); } };
}
const verbunden = async (P, ms = 30000) => { const a = await bis(P.A, () => onlOn(), ms), b = await bis(P.B, () => onlOn() && !!ONL.st, ms); return a && b ? Math.max(a, b) : 0; };
// Wettkampf starten und warten, bis Spieler 2 dran ist
const anstossen = P => P.A.evaluate(() => { const i = EVENTS.findIndex((e, k) => k >= S.eventIdx && !e.team); while (S.eventIdx < i) skipEvent('x'); hub(); startComp(EVENTS[S.eventIdx]); });
const lage = async p => (await p.evaluate(() => JSON.stringify({ J: J && [J.phase, J.auto, J.light, J.t && +J.t.toFixed(1), J.doneCalled, J.lightT && +J.lightT.toFixed(1), J.a && J.a.name], C: COMP && [COMP.stage, COMP.idx, COMP.order && COMP.order.length, COMP.round], bg: !!G3.bg, pend: ONL.pend, on: onlOn(), panel: (document.querySelector('#panel.show') || {}).innerText, list: !!document.querySelector('#list.show'), menu: (document.querySelector('#menu.show') || {}).id, cer: !!CER, rp: !!RP, ei: S && S.eventIdx, f: window.spielfehler }))).slice(0, 600);
const dran = async (P, ms = 60000) => { const t = await bis(P.A, () => !!ONL.pend, ms); if (!t) console.log('   Lage:', await lage(P.A)); return t; };
const fertig = async (P, id, ms) => { const t = await bis(P.A, i => !ONL.pend || ONL.pend.id !== i, ms, id); if (!t) console.log('   Lage 1:', await lage(P.A), '\n   Lage 2:', await lage(P.B)); return t; };
const pendId = P => P.A.evaluate(() => ONL.pend && ONL.pend.id);
const F = {
  async normal(V) { const P = await paar([V.url]); const t = await verbunden(P); check('Verbindung steht', t, t.toFixed(1) + ' s');
    const v = await P.A.evaluate(() => { const p = S.duo.other.player; return [p.stats.flug, p.tp]; }); await P.B.evaluate(() => document.querySelector('[data-ou=flug]').click());
    const s = await bis(P.A, x => S.duo.other.player.stats.flug === x + 1, 8000, v[0]); check('Spieler 2 verbessert sich selbst', s, s.toFixed(1) + ' s'); check('Anzeige bei Spieler 2 zieht nach', await bis(P.B, x => ONL.st.p.stats.flug === x + 1, 8000, v[0]));
    await anstossen(P); const d = await dran(P); check('Spieler 2 kommt an die Reihe', d, d.toFixed(0) + ' s'); const id = await pendId(P); const f = await fertig(P, id, 60000); check('Ergebnis kommt zurück', f, f.toFixed(0) + ' s');
    await bis(P.A, () => !COMP && !J && !CER, 60000); await anstossen(P); const d2 = await dran(P); check('nächstes Springen: wieder an der Reihe', d2, d2.toFixed(0) + ' s'); if (d2) { const f2 = await fertig(P, await pendId(P), 60000); check('zweites Ergebnis kommt zurück', f2, f2.toFixed(0) + ' s'); }
    check('Nachrichten klein', V.stat.max < 16000, `größte ${V.stat.max} Byte, ${V.stat.pub} Nachrichten`); await P.zu(); },
  async leitungsabbruch(V) { const P = await paar([V.url]); await verbunden(P); await anstossen(P); await dran(P); await bis(P.B, () => !!J && J.phase === 'flight', 60000); const id = await pendId(P); V.trennen(); const f = await fertig(P, id, 60000); check('Leitung reißt im Flug: Ergebnis kommt trotzdem', f, f.toFixed(0) + ' s'); await P.zu(); },
  async vermittlerweg(V) { const P = await paar([V.url]); await verbunden(P); V.aus(); await schlaf(9000); V.an(); const t = await bis(P.A, () => onlOn() && ONL.other && Date.now() - (window.__an || (window.__an = Date.now())) > 1000, 5000); await schlaf(18000);
    const v = await P.A.evaluate(() => S.duo.other.player.suit || 'std'); await P.B.evaluate(() => { onlSend('act', { k: 'suit', s: 'knapp' }); }); const s = await bis(P.A, () => S.duo.other.player.suit === 'knapp', 40000); check('9 s kein Netz: danach geht es weiter', s, s.toFixed(1) + ' s'); await P.zu(); },
  async stumm(V) { const P = await paar([V.url]); await verbunden(P); V.einfrieren(true); await P.B.evaluate(() => { onlSend('act', { k: 'suit', s: 'knapp' }); }); const s = await bis(P.A, () => S.duo.other.player.suit === 'knapp', 60000); check('Netzwechsel (Leitung offen, aber tot): erholt sich', s, s.toFixed(1) + ' s'); await P.zu(); },
  async gastneu(V) { const P = await paar([V.url]); await verbunden(P); await P.B.evaluate(() => { window.halt = 1; }); await anstossen(P); await dran(P); await bis(P.B, () => !!document.querySelector('#panel.show'), 20000); const id = await pendId(P); await laden(P.B);
    const auto = await bis(P.B, () => onlOn(), 12000); check('Spieler 2 lädt neu: verbindet sich wieder', auto, auto.toFixed(1) + ' s');
    if (!auto) await P.B.evaluate(k => { onlJoinScreen(); document.querySelector('#olCode').value = onlFmt(k); document.querySelector('#olGo').click(); }, P.code);
    const f = await fertig(P, id, 90000); check('Spieler 2 lädt neu: Sprung geht weiter', f, f.toFixed(0) + ' s'); await P.zu(); },
  async gastgeberneu(V) { const P = await paar([V.url]); await verbunden(P); await schlaf(500); await laden(P.A); await P.A.evaluate(() => { const b = document.querySelector('#mCont'); const x = b || [...document.querySelectorAll('#menu button')].find(b => /fortsetzen/i.test(b.textContent)); window.__geklickt = x ? x.id : 'kein Knopf'; if (x) x.click(); });
    const t = await bis(P.A, () => onlOn(), 30000); check('Gastgeber lädt neu: Verbindung mit demselben Code', t, t.toFixed(1) + ' s ' + await P.A.evaluate(() => window.__geklickt)); await P.B.evaluate(() => { onlSend('act', { k: 'suit', s: 'knapp' }); }); const s = await bis(P.A, () => !!S && isDuo() && S.duo.other.player.suit === 'knapp', 15000); check('danach kommen Aktionen an', s, s.toFixed(1) + ' s'); await P.zu(); },
  async zweivermittler(V) { const W = vermittler(); await W.start(); const P = await paar([V.url, W.url], ['ws://localhost:1/mqtt', W.url]); const t = await verbunden(P, 30000); check('ein Vermittler ist nur bei Spieler 2 gesperrt', t, t.toFixed(1) + ' s'); await P.zu(); W.ende(); },
  async uhr(V) { const P = await paar([V.url], null, `{const D=Date.now.bind(Date);Date.now=()=>D()-240000;}`); const t = await verbunden(P, 30000); check('Uhr geht 4 Minuten falsch', t, t.toFixed(1) + ' s'); await P.zu(); },
};
for (const [n, f] of Object.entries(F)) { if (nur && !nur.split(',').includes(n)) continue; console.log(n); const V = vermittler(); await V.start(); try { await f(V); } catch (e) { check(n, false, String(e).slice(0, 300)); } V.ende(); }
await browser.close(); srv.close(); console.log(`\n${ok} bestanden, ${fail} fehlgeschlagen`); process.exit(fail ? 1 : 0);
