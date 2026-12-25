// Tests für das FabianGames-Paket: App-Startbildschirm, beide Spiele, Zurück-Taste, Website-Links, Offline-Start Ski Alpin.
//   node tests/hub.mjs app/dist _site        (vorher: scripts/stamp.mjs, scripts/build.mjs app, scripts/build.mjs site _site)
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const HERE = dirname(fileURLToPath(import.meta.url));
const { chromium } = (() => { try { return createRequire(join(HERE, '..', 'app', 'package.json'))('playwright-core'); } catch (_) { return createRequire(import.meta.url)(process.env.PW || 'playwright-core'); } })();
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const [APP, SITE] = process.argv.slice(2), SHOTS = process.env.SHOTS;
let failed = 0, passed = 0;
const ok = (c, n, i = '') => { if (c) { passed++; console.log(`  ✔ ${n}`); } else { failed++; console.log(`  ✘ ${n} ${i}`); } };
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const serve = root => new Promise(r => { const s = createServer((q, a) => {
  let p = join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); a.end(readFileSync(p)); }).listen(0, () => r({ s, url: `http://localhost:${s.address().port}/` })); });
const INIT = "try{localStorage.setItem('skisprung_gfx','niedrig');localStorage.setItem('skisprung_lang','de');localStorage.setItem('skisprung_tut','1');if(!localStorage.getItem('fgski_cfg'))localStorage.setItem('fgski_cfg',JSON.stringify({q:'niedrig',snd:0,voice:0}));}catch(e){}";
// nachgebildete App-Umgebung: merkt sich Aufrufe, __back() löst die Zurück-Taste aus
const NATIVE = "(()=>{const cb=[];window.__calls=[];const p=n=>new Proxy({},{get:(_,m)=>(...a)=>{__calls.push(n+'.'+String(m)+(a[0]&&a[0].orientation?':'+a[0].orientation:''));if(m==='addListener'&&a[0]==='backButton')cb.push(a[1]);return Promise.resolve({remove(){}});}});window.Capacitor={isNativePlatform:()=>true,Plugins:{App:p('App'),ScreenOrientation:p('ScreenOrientation'),StatusBar:p('StatusBar'),KeepAwake:p('KeepAwake')}};window.__back=()=>cb.forEach(f=>f({canGoBack:true}));})();";
const browser = () => chromium.launch({ executablePath: CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
async function page(o = {}) { const b = await browser(), c = await b.newContext({ viewport: o.vp || { width: 844, height: 390 } }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(String(e))); await p.addInitScript(INIT); if (o.native) await p.addInitScript(NATIVE); return { b, c, p, err }; }
const T = 120000;

try {
  console.log('App-Startbildschirm');
  const A = await serve(APP);
  {
    const { b, p, err } = await page({ native: true, vp: { width: 390, height: 844 } });
    await p.goto(A.url); await p.waitForLoadState('load');
    ok(await p.evaluate(() => [...document.images].every(i => i.complete && i.naturalWidth > 0)), 'alle Bilder geladen');
    ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight && [...document.querySelectorAll('.peak .btn')].every(x => { const r = x.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth && r.width > 0; })), 'passt ohne Scrollen (Hochformat)');
    ok(!/__[A-Z_]+__/.test(await p.content()), 'Version eingetragen');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/hub-hoch.png' });
    await p.setViewportSize({ width: 844, height: 390 });
    ok(await p.evaluate(() => [...document.querySelectorAll('.peak')].every(k => { const r = k.querySelector('h2').getBoundingClientRect(), q = k.getBoundingClientRect(), z = k.querySelector('.btn').getBoundingClientRect(); return r.top >= q.top && z.bottom <= q.bottom; })), 'passt ohne Scrollen (Querformat)');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/hub-quer.png' });
    await p.evaluate(() => __back()); ok(await p.evaluate(() => __calls.includes('App.exitApp')), 'Zurück-Taste beendet die App');

    console.log('Skisprung in der App');
    await p.click('#g1'); await p.waitForURL('**/skisprung/index.html'); await p.waitForSelector('#menu.show #mNew', { timeout: T }); await p.waitForSelector('#fgHome:not([hidden])', { timeout: T });
    ok(await p.evaluate(() => __calls.includes('ScreenOrientation.lock:landscape')), 'Querformat wird gesperrt');
    ok(await p.evaluate(() => { const r = document.querySelector('#fgHome').getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e.closest('#fgHome'); }), 'Knopf „Alle Spiele“ ist erreichbar');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/app-sprung.png' });
    // Das Spiel dreht sich im Hochformat selbst – Knopf und Rückfrage müssen mitgedreht sein und dürfen nichts verdecken
    for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 640, height: 360 }, { width: 844, height: 390 }]) { await p.setViewportSize(vp); // bis zu 15 s auf das Umschalten warten (langsame Rechner), die Bedingung bleibt dieselbe
      ok(await p.waitForFunction(() => { const q = document.querySelector('#fgHome').getBoundingClientRect(), hoch = innerHeight > innerWidth; return (q.height > q.width) === hoch && q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && [...document.querySelectorAll('#menu .mmHero>*,#menu .mmNav .btn')].every(e => { const r = e.getBoundingClientRect(); return !r.width || r.right <= q.left || r.left >= q.right || r.bottom <= q.top || r.top >= q.bottom; }); }, null, { timeout: 15000 }).then(() => true, () => false), `Knopf verdeckt nichts bei ${vp.width}×${vp.height}`); }
    // Sprachen: Menü, Knopf und Rückfrage übersetzt, keine sichtbaren Marken des Wörterbuchs
    for (const l of ['en', 'no', 'sv', 'fi', 'pl', 'sl', 'cs', 'it', 'fr', 'ja']) { await p.evaluate(l => { setLang(l); menu(); }, l); // bis zu 15 s auf das Umschalten warten (langsame Rechner), die Bedingung bleibt dieselbe
      ok(await p.waitForFunction(() => { const t = document.querySelector('#menu').innerText + document.querySelector('#fgHome').innerText + document.querySelector('#fgAsk').textContent; return !/Karriere|Einzelwettkampf|Einstellungen|Tutorial: dein|Alle Spiele|Weiterspielen|\u2063/.test(t.replace('Ny karriere', '')); }, null, { timeout: 15000 }).then(() => true, () => false), `Hauptmenü auf ${l}`); }
    await p.evaluate(() => { setLang('de'); menu(); }); await p.waitForTimeout(600);
    await p.click('#mTrain'); await p.waitForTimeout(900);
    const inMenu = await p.evaluate(() => !!document.querySelector('#menu.show #mNew'));
    if (!inMenu) { ok(await p.evaluate(() => document.querySelector('#fgHome').hidden), 'Knopf außerhalb des Hauptmenüs ausgeblendet'); await p.evaluate(() => __back()); ok(await p.evaluate(() => !document.querySelector('#fgAsk').hidden), 'Zurück-Taste fragt nach'); await p.click('#fgAsk button:nth-of-type(2)'); } else await p.click('#fgHome');
    await p.waitForURL(u => !/skisprung/.test(String(u))); ok(await p.locator('#g2').count() === 1, 'zurück auf dem Startbildschirm');

    console.log('Ski Alpin in der App');
    await p.click('#g2'); await p.waitForSelector('.home', { timeout: T }); await p.waitForFunction(() => document.querySelector('#load').classList.contains('off'), null, { timeout: T }); await p.waitForSelector('#fgHome:not([hidden])');
    ok(await p.evaluate(() => __calls.includes('ScreenOrientation.unlock')), 'Hoch- und Querformat erlaubt');
    if (SHOTS) await p.screenshot({ path: SHOTS + '/app-alpin.png' });
    for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1280, height: 800 }]) { await p.setViewportSize(vp); await p.waitForTimeout(150); ok(await p.evaluate(() => { const a = document.querySelector('#fgHome').getBoundingClientRect(); return a.right <= innerWidth && a.bottom <= innerHeight && ![...document.querySelectorAll('.home button,.home h1')].some(e => { const r = document.createRange(); r.selectNodeContents(e); const q = e.tagName === 'H1' ? r.getBoundingClientRect() : e.getBoundingClientRect(); return q.left < a.right && q.right > a.left && q.top < a.bottom && q.bottom > a.top; }); }), `Knopf „Alle Spiele“ verdeckt nichts (${vp.width}×${vp.height})`); }
    await p.evaluate(() => { draw('shop'); __back(); }); ok(await p.evaluate(() => UI.cur === 'home'), 'Zurück-Taste geht im Menü eine Seite zurück');
    const r = await p.evaluate(async () => { Object.assign(QK, { m: 'train', v: 'schladming', d: 'SL', sx: 'M', id: null, diff: 'leicht' }); quickGo(); const t0 = performance.now(); while (!(LIVE && LIVE.R)) { if (performance.now() - t0 > 90000) return 'kein Start'; await new Promise(r => setTimeout(r, 100)); }
      const l = LIVE; __back(); const paused = l.paused; l.resume(); l.o.auto = true; let k = 0, g = l.R.g, near = 9; while (l.st !== 'glide' && l.st !== 'crash' && k++ < 18000) { l.frame(1 / 60); if (l.R.g !== g) { g = l.R.g; if (l.R.last && l.R.last.t) near = Math.min(near, l.R.gd); } } return { near, paused, st: l.st, t: l.res && l.res.time, btn: document.querySelector('#fgHome').hidden }; });
    ok(r.paused === true, 'Zurück-Taste pausiert den Lauf', JSON.stringify(r)); { const c = await p.evaluate(() => { let gleich = 0, hang = true, start = true; for (const [v, d] of [['schladming', 'SL'], ['kitz', 'SL'], ['adelboden', 'GS'], ['altabadia', 'GS']]) { const A = makeCourse(v, d, 'M', 'test', 1), B = makeCourse(v, d, 'M', 'test', 2), r = d === 'SL' ? 1 : 2; gleich = Math.max(gleich, A.gates.filter(g => B.gates.some(h => h.t === g.t && Math.hypot(h.s - g.s, h.u - g.u) < r)).length / A.gates.length); if (A.gates[0].t === B.gates[0].t) start = false; for (let i = 0; i < A.N; i += 7) if (A.h[i] !== B.h[i] || A.px[i] !== B.px[i]) hang = false; } return { gleich, hang, start }; });
      ok(c.hang && c.start && c.gleich < .2, '2. Durchgang: gleicher Hang, neu gesteckter Kurs', JSON.stringify(c)); }
    { const c = await p.evaluate(() => { const o = {}; for (const [v, d] of [['kitz', 'SG'], ['kitz', 'DH'], ['adelboden', 'GS']]) { const C = makeCourse(v, d, 'M', 'test', 1), I = idealTrack(C, { sn: SNOW.kompakt }).u; o[d] = C.gates.length; for (const g of C.gates) { const i = Math.round(g.s) + C.PRE; if (g.t && g.t * (g.u - I[i]) < FP[d]) o.linie = 1; if (C.cl && !(C.cl[i] < I[i] && C.cr[i] > I[i])) o.farbe = 1; } } tvInit(3); tvShow(0, -.12, 1, {}); tvShow(1, .3, 4, {}); o.tv = [...document.querySelectorAll('#hSpl i')].map(e => e.className + e.lastChild.textContent).join('|'); return o; });
      ok(c.SG >= 33 && c.DH >= 38 && !c.linie && !c.farbe, 'Torzahl, Ideallinie und Farblinien passen zum Kurs', JSON.stringify(c)); ok(c.tv === 'on good−0.12|on bad+0.30|–|–', 'TV-Zeitanzeige: grün vorn, rot zurück', JSON.stringify(c)); }
    { const c = await p.evaluate(() => { const C = makeCourse('adelboden', 'GS', 'M', 'test', 1), cond = { snow: 'eis', sn: SNOW.eis, temp: -11 }, b = { err: 0, errA: 0, margin: .45, wob: .3, react: 1, risk: .95, press: 1 }, go = S => simRun(C, applySetup(perfFrom({ tech: 88 }, { disc: 'GS' }), S, cond, 'GS'), b, cond, 1, { trace: 1 }); const g = go(setupTip(cond, 'GS', C)), s = go({ kante: 0, wachs: 2, abst: 1 }), X = analyse(C, cond, s.trace, s.tdt, g.trace, g.tdt, 'Test'); return { gut: g.time, schlecht: s.time, summe: X.S.reduce((a, q) => a + q.d, 0), tipp: tipFor(C, X), uebungen: SCHOOL.length, fans: (GX.world.C.fans || []).length }; });
      ok(c.schlecht - c.gut > .2, 'Skieinstellung wirkt auf die Zeit', JSON.stringify(c)); ok(Math.abs(c.summe - (c.schlecht - c.gut)) < .15 && c.tipp.length > 20, 'Laufanalyse: Abschnitte ergeben den Gesamtabstand', JSON.stringify(c)); ok(c.uebungen === 5 && c.fans > 0, 'Fahrschule und Fans vorhanden', JSON.stringify(c)); }
    { const f = await p.evaluate(async () => { const C = makeCourse('schladming', 'SL', 'M', 1, 1), i = C.gates.findIndex((g, k) => k > 3 && g.t), t = d => { const g = C.gates[i], R = newRun(C, perfFrom({ tech: 86 }, { disc: 'SL' }), { sn: SNOW.kompakt }, { penalty: 2 }); R.g = i; R.s = g.s - .05; R.v = 15; R.t = 9; R.np = 9; R.u = g.u - g.t * d; stepRun(R, 1 / 60, 0, 0, 0); return R.pen; }; flash('Torfehler +2 s', 900, 'bad'); const an = $('#hMsg').classList.contains('on'); await new Promise(r => setTimeout(r, 1600)); return { fuss: t(.12), gut: t(.35), an, aus: !$('#hMsg').classList.contains('on') }; });
      ok(f.fuss === 2 && f.gut === 0, 'ein Fuß auf der falschen Seite kostet die Strafe', JSON.stringify(f)); ok(f.an && f.aus, 'Torfehler-Meldung verschwindet von selbst', JSON.stringify(f)); }
    ok(r.near > 0.17, 'beide Ski fahren an jeder Slalomstange außen vorbei', JSON.stringify(r)); ok(r.t > 25 && r.t < 80, 'Trainingslauf kommt ins Ziel', JSON.stringify(r));
    // Ausgeschieden im 1. Durchgang: „2. Durchgang simulieren“ muss zum Endstand führen
    await p.evaluate(async () => { ACT.soE && FL && FL.after(); Object.assign(QK, { m: 'race', v: 'schladming', d: 'SL', sx: 'M', id: null, diff: 'leicht' }); quickGo(); ACT.brGo(); });
    await p.waitForFunction(() => LIVE && LIVE.R && !document.querySelector('[data-a=brGo]'), null, { timeout: T });
    await p.evaluate(() => { LIVE.st = 'run'; LIVE.R.done = true; LIVE.R.dnf = 'Torfehler'; LIVE.end(); for (let i = 0; i < 120; i++) LIVE.frame(1 / 30); });
    await p.click('[data-a=bdNext]'); await p.click('[data-a=bdSim2]');
    ok(await p.waitForSelector('[data-a=fbNext]', { timeout: 60000 }).then(() => true, () => false), '2. Durchgang wird nach einem Ausfall simuliert');
    // Zurück: Rennvorbereitung → Seite, von der gestartet wurde; Einstellungen in der Pause; Sprachen
    { const c = await p.evaluate(async () => { const o = {}, w = async f => { const t = performance.now(); while (!f() && performance.now() - t < 60000) await new Promise(r => setTimeout(r, 80)); }, X = s => document.querySelector(s);
        setLive(null); FL = null; home(); go('quick'); quickGo(); await w(() => X('[data-a=brGo]')); __back(); o.vorb = UI.cur; QK.m = 'train'; quickGo(); await w(() => X('[data-a=brGo]') || LIVE && LIVE.R); if (X('[data-a=brGo]')) ACT.brGo(); await w(() => LIVE && LIVE.R);
        __back(); X('[data-p=set]').click(); o.set = !X('#pSet').hidden && X('#pMain').hidden; o.t = []; for (const l of ['en', 'fr', 'it', 'es', 'de']) { setLang(l); o.t.push(X('[data-p=resume]').textContent); } o.lang = document.documentElement.lang; __back(); o.pause = X('#pSet').hidden && LIVE.paused; X('[data-p=quit]').click(); await new Promise(r => setTimeout(r, 300)); o.ende = UI.cur; __back(); o.start = UI.cur; return o; });
      ok(c.vorb === 'quick' && c.ende === 'quick' && c.start === 'home', 'Zurück führt eine Ebene hoch, nicht zum Startbildschirm', JSON.stringify(c)); ok(c.set && c.pause, 'Einstellungen im Pausemenü', JSON.stringify(c)); ok(c.t.join() === 'Resume,Reprendre,Riprendi,Seguir,Weiterfahren' && c.lang === 'de', 'fünf Sprachen umschaltbar', JSON.stringify(c)); }
    // Fahrphysik nach Weltcup-Messungen: Super-G-Tore versetzt, Druck fällt beim Kantenwechsel und steigt im Schwung, Reißen bremst
    { const c = await p.evaluate(() => { const C = makeCourse('kitz', 'SG', 'M', 'phys', 1), G = C.gates.filter(g => g.t), o = {}; o.versatz = G.slice(1).map((g, i) => Math.abs(g.p - G[i].p)).sort((a, b) => a - b)[G.length >> 1]; o.richtung = G.length / C.gates.length;
        const r = simRun(C, perfFrom({ tech: 92 }, { disc: 'SG' }), { err: 0, errA: 0, margin: .5, wob: .2, react: 1, risk: .97, press: 1 }, { sn: SNOW.kompakt }, 1, { trace: 1 }); o.zeit = r.time; const F = []; for (let i = 0; i < r.trace.length; i += 10) if (!r.trace[i + 7]) F.push(Math.hypot(r.trace[i + 4] / 9.81, r.trace[i + 9])); F.sort((a, b) => a - b); o.spitze = F[Math.floor(F.length * .97)];
        const D = makeCourse('adelboden', 'GS', 'M', 'phys', 1), go = ab => { const R = newRun(D, perfFrom({ tech: 88 }, { disc: 'GS' }), { sn: SNOW.kompakt }, { v0: 19, hu: 2.4, cap: 1.02, noFail: 1 }); R.s = 400; R.y = D.h[D.PRE + 400]; R.t = 20; R.np = 9; let al = 0; for (let t = 0; t < .7; t += 1 / 240) { stepRun(R, 1 / 240, gripSteer(R, ab ? .9 : .9 * Math.sin(t / .7 * 1.57)), 0, 0); al = Math.max(al, R.al); } return al; }; o.hart = go(1); o.weich = go(0); return o; });
      ok(c.versatz > 9 && c.versatz < 18 && c.richtung > .6 && c.zeit > 65 && c.zeit < 90 && c.spitze > 2 && c.spitze < 3.4, 'Super-G: Kurssetzung und Kräfte wie im Weltcup', JSON.stringify(c)); ok(c.hart > .04 && c.weich < c.hart * .5, 'ruckartiges Drücken stellt den Ski quer, weiches schneidet', JSON.stringify(c)); }
    { const c = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); SND.on = true; sndInit(); if (!SND.c) return { ohne: 1 }; await SND.c.resume().catch(() => {}); sndScene(true); sndRun(25, 20, .3, 0, .9); sfx.cheer(); await w(500); const an = SND.bus.gain.value * SND.wind.g.gain.value; setLive(null); home(); await w(3200); return { an, aus: SND.bus.gain.value * Math.max(...['wind', 'edge', 'scr', 'crowd'].map(k => SND[k].g.gain.value)), lauf: SND.c.state }; });
      ok(c.ohne || c.lauf !== 'running' || c.an > .05 && c.aus < .003, 'kein Fahrgeräusch im Menü', JSON.stringify(c)); }
    { const c = await p.evaluate(() => { const C = makeCourse('adelboden', 'GS', 'M', 'phys', 1), R = newRun(C, perfFrom({ tech: 88 }, { disc: 'GS' }), { sn: SNOW.kompakt }, { v0: 18, hu: 2.6, cap: 1, noFail: 1 }); R.s = 500; R.y = C.h[C.PRE + 500]; R.t = 20; R.np = 9; R.g = 1e6; const hd = () => (R.psi + C.th[C.PRE + (R.s | 0)]) * 57.3, w = (t, st) => { for (let i = 0; i < t * 120; i++) stepRun(R, 1 / 120, st, 0, 0); return hd(); }; w(.6, .7); const a = w(.25, 0), b = w(.4, 0); return { a, b, d: Math.abs(b - a) }; });
      ok(c.d < 3, 'ohne Lenken fährt der Athlet geradeaus weiter', JSON.stringify(c)); }
    // Slalom auf Leicht: auch wer 0,13 s zu spät drückt, kommt durch; wer nie lenkt, verpasst viele Tore
    { const c = await p.evaluate(() => { const lauf = tippt => { const D = DIFFS.leicht, C = makeCourse('schladming', 'SL', 'M', 'phys', 1), R = newRun(C, applyDiff(perfFrom({ tech: 88 }, { disc: 'SL' }), 'leicht'), { sn: SNOW.kompakt }, { cap: D.cap, hu: D.hu, tol: D.tol, penalty: 2 }), B = newBot(C, { err: 0, errA: 0, margin: .6, wob: 0, react: 1, risk: .93, press: 1 }, 'x'), I = {}, Q = []; let n = 0, kd = 0; while (!R.done) { if (R.np < 5 && R.t >= R.np * .6) pushOff(R, .8); if (n % 4 === 0) botInput(R, B, I); Q.push(I.st); const q = Q[Math.max(0, n - 16)]; if (n % 6 === 0) kd = tippt && Math.abs(q) > .14 ? Math.sign(q) : 0; const st = carryOn(R, assistSteer(gripSteer(R, keyEdge(R, kd, 1 / 120, .9)), I.st, D.assist, 'SL'), I.st, D.assist, 'SL', 1 / 120); scrub(R, I.st, D.assist, 'SL'); stepRun(R, 1 / 120, st, I.br, 0); n++; } return { f: R.pen / 2, t: C.gates.length, z: R.time }; }; return { mit: lauf(1), ohne: lauf(0) }; });
      ok(c.mit.f <= 1 && c.ohne.f > c.ohne.t * .3, 'Slalom auf Leicht verzeiht spätes Drücken, fährt aber nicht von selbst', JSON.stringify(c)); }
    { const c = await p.evaluate(() => { const C = makeCourse('are', 'SL', 'W', 'phys', 1), R = newRun(C, perfFrom({ tech: 88 }, { disc: 'SL' }), { sn: SNOW.kompakt }, { cap: 1.02, noFail: 1 }), B = newBot(C, { err: 0, errA: 0, margin: .5, wob: 0, react: 1, risk: .97, press: 1 }, 'x'), I = {}; let n = 0, mitte = 0; while (!R.done) { if (R.np < 5 && R.t >= R.np * .6) pushOff(R, .88); if (n % 4 === 0) botInput(R, B, I); stepRun(R, 1 / 120, I.st, I.br, autoTuck(R, 0)); if (R.g > 5 && R.g < C.gates.length) mitte = Math.max(mitte, R.tk); n++; } return { ziel: R.tk, mitte }; });
      ok(c.ziel > .6 && c.mitte < .3, 'Slalom: Hocke erst nach dem letzten Tor', JSON.stringify(c)); }
    { const c = await p.evaluate(() => { const o = {}; for (const v of ['kitz', 'bormio', 'wengen']) { const C = makeCourse(v, 'DH', 'M', 'st', 1), P = { tech: 42, bal: 42, air: 42, glide: 42, edge: 42 }, R = newRun(C, applyDiff(perfFrom(P, { disc: 'DH' }), 'mittel'), { sn: SNOW.kompakt }, { cap: 1.02, hu: 2.4, tol: .4 }), B = newBot(C, { err: 0, errA: 0, margin: .5, wob: .2, react: 1, risk: .93, press: 0 }, 'x'), I = {}; let n = 0; while (!R.done) { if (R.np < 5 && R.t >= R.np * .6) pushOff(R, .88); if (n % 4 === 0) botInput(R, B, I); stepRun(R, 1 / 120, I.st, I.br, I.tk); n++; } o[v] = R.dnf || 'Ziel ' + Math.round(R.maxAir) + ' m'; } return o; });
      ok(Object.values(c).every(x => x.startsWith('Ziel')), 'saubere Landung nach weitem Sprung ist kein Sturz', JSON.stringify(c)); }
    // Handy quer: nichts überdeckt sich, Lenktasten öffnen auf dem iPhone keine Textlupe
    { await p.setViewportSize({ width: 812, height: 350 }); const c = await p.evaluate(async () => { const o = {}, B = q => document.querySelector(q).getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, w = async f => { const t = performance.now(); while (!f() && performance.now() - t < 60000) await new Promise(r => setTimeout(r, 80)); };
        QK.m = 'train'; QK.v = 'kitz'; QK.d = 'SG'; quickGo(); await w(() => LIVE && LIVE.R || document.querySelector('[data-a=brGo]')); if (!(LIVE && LIVE.R)) ACT.brGo(); await w(() => LIVE && LIVE.R); o.frei = !hit(B('#bBrake'), B('#hTitle')) && !hit(B('#bBrake'), B('#tL')); const e = new Event('touchstart', { bubbles: true, cancelable: true }); document.querySelector('#touch').dispatchEvent(e); o.lupe = e.defaultPrevented;
        o.reisig = GX.world.g.children.filter(m => m.isInstancedMesh).length; setLive(null); FL = null; home(); return o; });
      ok(c.frei, '„Bremse“ verdeckt im Querformat nichts', JSON.stringify(c)); ok(c.lupe, 'Lenktasten lösen keine Textauswahl aus', JSON.stringify(c)); }
    ok(err.length === 0, 'keine Skriptfehler', err.join(' | ')); await b.close();
  }
  A.s.close();

  console.log('Website');
  const W = await serve(SITE);
  {
    const seen = new Set(), bad = [], todo = ['index.html', 'skisprung/index.html', 'ski-alpin/index.html', 'impressum.html', 'datenschutz.html', 'spielen/index.html', 'ski-alpin/spielen/index.html'];
    for (const pg of todo) { const h = await (await fetch(W.url + pg)).text(); if (/spielen/.test(pg)) { for (const m of h.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) check(m[1], pg); continue; } for (const m of h.matchAll(/(?:src|href)="([^"]+)"/g)) check(m[1], pg); }
    function check(u, pg) { if (/^(https?:|mailto:|#|data:)/.test(u)) return; const a = new URL(u, W.url + pg); a.hash = ''; if (/\.apk$|\/download\//.test(a.pathname)) return; seen.add(a.href); }
    for (const u of seen) if ((await fetch(u)).status !== 200) bad.push(u);
    ok(seen.size > 30 && !bad.length, `${seen.size} interne Adressen erreichbar`, bad.join(', '));
    for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) { const { b, p, err } = await page({ vp }); for (const pg of ['', 'skisprung/', 'ski-alpin/']) { await p.goto(W.url + pg); await p.waitForLoadState('load'); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(o <= 0, `/${pg} ohne seitliches Scrollen bei ${vp.width} px`, String(o)); await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; }); } }); ok(await p.evaluate(() => [...document.images].every(i => i.naturalWidth > 0)), `/${pg} alle Bilder da`); if (SHOTS) await p.screenshot({ path: `${SHOTS}/web-${pg.replace('/', '') || 'start'}-${vp.width}.png`, fullPage: true }); } ok(!err.length, 'keine Skriptfehler', err.join(' | ')); await b.close(); }
    const { b, c, p, err } = await page(); await p.goto(W.url + 'ski-alpin/spielen/index.html'); await p.waitForSelector('.home', { timeout: T }); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: T });
    await c.setOffline(true); await p.reload(); await p.waitForSelector('.home', { timeout: T }); await p.waitForFunction(() => document.querySelector('#load').classList.contains('off'), null, { timeout: T }); ok(true, 'Ski Alpin startet offline'); await c.setOffline(false);
    await p.waitForSelector('#fgHome:not([hidden])'); await p.click('#fgHome'); await p.waitForSelector('#spiele'); ok(true, '„Alle Spiele“ führt zur Startseite'); ok(!err.length, 'keine Skriptfehler', err.join(' | ')); await b.close();
  }
  W.s.close();
} catch (e) { failed++; console.error('  ✘ Abbruch:', e); }
console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`);
process.exit(failed ? 1 : 0);
