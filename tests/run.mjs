// Basistests für Skisprung Weltcup – laufen im echten Browser (Chrome ohne Fenster), ohne das Spiel zu verändern.
//   node tests/run.mjs [pfad/zu/www]          (Standard: app/www)
// Voraussetzung: npm i playwright-core, Google Chrome (CHROME=/pfad/zu/chrome zum Überschreiben).
// Prüft: Punktewertung (FIS-Regeln, reproduzierbar), Physik (gleicher Zufall → gleiche Weite),
// Online-Codes und Nachrichtenprüfung, Offline-Start über den Service Worker.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = dirname(fileURLToPath(import.meta.url));
// playwright-core aus app/node_modules (CI) oder neben den Tests
const req = createRequire(join(HERE, '..', 'app', 'package.json'));
const { chromium } = (() => { try { return req('playwright-core'); } catch (_) { return createRequire(import.meta.url)('playwright-core'); } })();
const WWW = process.argv[2] || join(HERE, '..', 'app', 'www');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
const DET = readFileSync(join(HERE, 'det.js'), 'utf8'), AUTO = readFileSync(join(HERE, 'autoplay.js'), 'utf8');
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'];
const INIT = "try{localStorage.setItem('skisprung_gfx','niedrig');localStorage.setItem('skisprung_lang','de');localStorage.setItem('skisprung_tut','1');}catch(e){}";

let failed = 0, passed = 0;
const ok = (cond, name, info = '') => { if (cond) { passed++; console.log(`  ✔ ${name}`); } else { failed++; console.log(`  ✘ ${name} ${info}`); } };

// kleiner statischer Server (der Service Worker braucht http://localhost oder https)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = createServer((req, res) => {
  const p = join(WWW, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!p.startsWith(WWW) || !existsSync(p)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  res.end(readFileSync(p));
}).listen(0);
const URL0 = `http://localhost:${server.address().port}/index.html`;

// je Test ein frischer Browser: so stört die WebGL-Last eines Tests den nächsten nicht
async function page({ det = true } = {}) {
  const browser = await chromium.launch({ executablePath: CHROME, args: ARGS });
  const ctx = await browser.newContext({ viewport: { width: 932, height: 430 } });
  ctx.close = () => browser.close();
  const pg = await ctx.newPage();
  const errors = [];
  pg.on('pageerror', e => errors.push(String(e)));
  await pg.addInitScript(INIT);
  if (det) { await pg.addInitScript(DET); await pg.addInitScript(AUTO); }
  await pg.goto(URL0, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForFunction(() => typeof EVENTS !== 'undefined' && typeof score === 'function', null, { timeout: 120000 });
  if (det) await pg.evaluate(() => __step(30));
  return { pg, ctx, errors };
}

try {
  // ---------- 1. Punktewertung ----------
  console.log('Punktewertung');
  {
    const { pg, ctx, errors } = await page();
    const r = await pg.evaluate(() => {
      const out = [];
      for (const ev of [EVENTS.find(e => e.K >= 120 && e.K < 130 && !e.flying), EVENTS.find(e => e.K < 100), EVENTS.find(e => e.flying)].filter(Boolean)) {
        const h = calibrate(makeHill(ev)), parts = { fl: 0.5, la: 0.5, out: 0 };
        __reseed(7); const a = score(h, h.K, parts, 0, 0);
        __reseed(7); const b = score(h, h.K, parts, 0, 0);
        __reseed(7); const c = score(h, h.K + 1, parts, 0, 0);
        out.push({ city: ev.city, K: h.K, base: h.base, flying: !!ev.flying, a, same: JSON.stringify(a) === JSON.stringify(b), dpK: a.dp, dpK1: c.dp,
          head: windComp(h, 1), tail: windComp(h, -1) });
      }
      return out;
    });
    for (const x of r) {
      ok(x.same, `${x.city}: gleicher Zufall → gleiche Punkte`);
      ok(Math.abs(x.dpK - (x.flying ? 120 : 60)) < 0.05, `${x.city}: K-Punkt = ${x.flying ? 120 : 60} Weitenpunkte`, `(ist ${x.dpK})`);
      ok(x.dpK1 > x.dpK, `${x.city}: 1 m weiter → mehr Weitenpunkte`);
      ok(Math.abs(x.a.total * 10 - Math.round(x.a.total * 10)) < 1e-6, `${x.city}: Gesamtpunkte auf 0,1 gerundet`);
      ok(x.head < 0 && x.tail > 0, `${x.city}: Aufwind gibt Abzug, Rückenwind Gutschrift`);
    }
    ok(errors.length === 0, 'keine Skriptfehler', errors.join(' | '));
    await ctx.close();
  }

  // ---------- 2. Physik reproduzierbar ----------
  console.log('Physik');
  {
    const runs = [];
    for (let k = 0; k < 2; k++) {
      const { pg, ctx, errors } = await page();
      const d = await pg.evaluate(async () => {
        __reseed(4242);
        const ev = exhibHills().find(e => e.K >= 120 && e.K < 130 && !e.flying); exhibStart(ev);
        for (let i = 0; i < 2400; i++) {
          __autoplay(); __step(2, 1000 / 60);
          if (J && !J.auto && (J.phase === 'landed' || J.phase === 'crash') && J.t > 0.5) return { dist: J.dist, phase: J.phase, HS: HILL.HS };
        }
        return null;
      });
      runs.push(d); ok(!!d, `Lauf ${k + 1}: Sprung beendet`, JSON.stringify(d));
      ok(errors.length === 0, `Lauf ${k + 1}: keine Skriptfehler`, errors.join(' | '));
      await ctx.close();
    }
    if (runs[0] && runs[1]) {
      ok(runs[0].dist === runs[1].dist, 'gleiche Eingaben und gleicher Zufall → gleiche Weite', `${runs[0].dist} / ${runs[1].dist}`);
      ok(runs[0].dist > 40 && runs[0].dist < runs[0].HS * 1.15, 'Weite plausibel', `${runs[0].dist} m bei HS ${runs[0].HS}`);
    }
  }

  // ---------- 3. Online-Duell: Codes und Nachrichtenprüfung ----------
  console.log('Online-Duell');
  {
    const { pg, ctx } = await page();
    const r = await pg.evaluate(async () => {
      const codes = new Set(); let typo = 0;
      for (let i = 0; i < 2000; i++) { const c = onlNewCode(); codes.add(c); const p = i % 26, t = c.slice(0, p) + (c[p] === '7' ? '8' : '7') + c.slice(p + 1); if (!onlCodeOk(t)) typo++; }
      const c = onlNewCode(), a = await onlDerive(c), b = await onlDerive(onlNorm(onlFmt(c).toLowerCase()));
      return {
        unique: codes.size, len: [...codes][0].length, typo, sameRoom: a.room === b.room, noCodeInRoom: !a.room.includes(c.slice(0, 6)),
        badRole: onlValid({ r: 'x', v: 1, sid: 'abc', ack: 0 }), badType: onlValid({ r: 'h', v: 1, sid: 'abc', ack: 0, out: { s: 1, t: 'evil', d: {} } }).out,
        proto: Object.keys(onlSafe(JSON.parse('{"__proto__":{"x":1},"a":1}'))).join(','), name: onlName('A‮B<script>' + 'x'.repeat(80)),
        act: onlCleanAct({ k: 'up', s: '__proto__' }), hill: onlCleanJump({ id: 1, ev: { K: 9999, HS: 10 } })
      };
    });
    ok(r.unique === 2000 && r.len === 27, '2000 verschiedene Codes mit 27 Zeichen (128 Bit + Prüfzeichen)');
    ok(r.typo >= 1990, 'ein vertipptes Zeichen wird erkannt', `${r.typo}/2000`);
    ok(r.sameRoom && r.noCodeInRoom, 'Raumkennung aus dem Code abgeleitet, Code selbst nicht sichtbar');
    ok(r.badRole === null && r.badType === null, 'unbekannte Rollen und Nachrichtentypen werden verworfen');
    ok(r.proto === 'a' && r.act === null && r.hill === null, 'gefährliche Schlüssel, Werte und Schanzen werden abgelehnt');
    ok(!/[<>‮]/.test(r.name) && r.name.length <= 32, 'Namen werden bereinigt und gekürzt', r.name);
    await ctx.close();
  }

  // ---------- Sprachen: Wörterbücher vollständig, Namen bleiben unverändert ----------
  console.log('Sprachen');
  {
    const { pg, ctx } = await page();
    const r = await pg.evaluate(() => {
      const n = I18N_KEYS.split('\n').length, laenge = Object.entries(I18N_X).filter(([, v]) => v.split('\n').length !== n || v.split('\n').some(t => !t.trim())).map(([l]) => l), falsch = [];
      const N = [...ATHLETES, ...athOther()].map(a => a[0]), alle = N.flatMap(x => { const p = x.split(' '), z = p[p.length - 1].toUpperCase(); return [x, z + ' ' + p[0][0] + '.', p[0][0] + '. ' + z]; });
      for (const l of Object.keys(LANGS)) if (l !== 'de') for (const x of alle) { const t = _trTo(x, l); if (t !== x) falsch.push(l + ': ' + x + ' → ' + t); }
      return { laenge, falsch, n: alle.length };
    });
    ok(!r.laenge.length, 'alle Wörterbücher sind gleich lang und ohne leere Einträge', r.laenge.join(','));
    ok(!r.falsch.length, `Springernamen bleiben in jeder Sprache unverändert (${r.n} Schreibweisen)`, r.falsch.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ---------- 4. Offline-Start (Service Worker) ----------
  console.log('Offline-Start');
  {
    const browser = await chromium.launch({ executablePath: CHROME, args: ARGS });
    const ctx = await browser.newContext({ viewport: { width: 932, height: 430 } });
    const pg = await ctx.newPage(); await pg.addInitScript(INIT);
    await pg.goto(URL0, { waitUntil: 'domcontentloaded', timeout: 120000 }); await pg.waitForFunction(() => typeof EVENTS !== 'undefined', null, { timeout: 120000 });
    const reg = await pg.evaluate(() => !navigator.serviceWorker ? 'none' : Promise.race([navigator.serviceWorker.ready.then(() => 'ready'), new Promise(r => setTimeout(() => r('timeout'), 60000))]));
    ok(reg === 'ready', 'Service Worker aktiv', reg);
    if (reg !== 'ready') { await browser.close(); throw new Error('Service Worker nicht aktiv'); }
    await pg.waitForTimeout(1500);
    await ctx.setOffline(true);
    await pg.reload({ waitUntil: 'domcontentloaded', timeout: 120000 });
    const up = await pg.waitForFunction(() => typeof EVENTS !== 'undefined' && document.querySelector('#menu'), null, { timeout: 60000 }).then(() => true, () => false);
    ok(up, 'Spiel startet ohne Netz aus dem Cache');
    const cache = await pg.evaluate(async () => (await caches.keys()).join(','));
    if (!readFileSync(join(WWW, 'sw.js'), 'utf8').includes('__BUILD_ID__')) ok(/^skisprung-\d+\.\d+\.\d+-[0-9a-f]{10}$/.test(cache), 'Cache-Name = Version + Hash', cache);
    else console.log('  (sw.js ungestempelt – Cache-Name nicht geprüft)');
    await browser.close();
  }
} finally {
  server.close();
}
console.log(`\n${passed} bestanden, ${failed} fehlgeschlagen`);
process.exit(failed ? 1 : 0);
