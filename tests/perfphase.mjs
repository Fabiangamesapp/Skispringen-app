// Leistungsmessung je Spielphase (Software-Grafik SwiftShader, deterministische Uhr).
//   node tests/perfphase.mjs [app/www] [--levels hoch,ultra] [--jumps 3] [--w 960 --h 540] [--json out.json]
// Je Bild: CPU = Zeit des Bild-Aufrufs (JavaScript + GL-Befehle absetzen), Bild = bis die GPU (hier: CPU-Rasterizer)
// fertig ist (readPixels erzwingt das). Werte sind nur relativ zueinander aussagekräftig, nicht für echte Handys.
// GPU-Auslastung und Temperatur sind im Browser nicht messbar → „nicht verfügbar“.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { HERE, open, START, built } from './lib-browser.mjs';

const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const WWW = A[0] && !A[0].startsWith('--') ? A[0] : join(HERE, '..', 'app', 'www');
const LEVELS = arg('--levels', 'hoch,ultra').split(','), JUMPS = +arg('--jumps', 2), WARM = A.includes('--nowarm') ? 0 : 1, W = +arg('--w', 480), H = +arg('--h', 270), OUT = arg('--json', null);
const NA = 'nicht verfügbar';

const stat = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const avg = a.reduce((x, y) => x + y, 0) / a.length; return { n: a.length, avg, p99: q(0.99) }; };

const res = {};
for (const lv of LEVELS) {
  const S = await open(WWW, { gfx: lv, query: '?debug=1', w: W, h: H }), pg = S.pg;
  const R = res[lv] = {};
  try {
    await pg.evaluate(() => { glStatOn(true); window.__PH = {}; window.__ph = (name, n) => { const out = __step(n || 1, 1000 / 60, true);
        const P = __PH[name] || (__PH[name] = { cpu: [], fr: [], dc: [], tri: [] }); for (const [c, f] of out) { P.cpu.push(c); P.fr.push(f); }
        P.dc.push(GLSTAT.bc / (n || 1)); P.tri.push(GLSTAT.bt / (n || 1)); GLSTAT.bc = 0; GLSTAT.bt = 0; }; });
    // Menü
    await pg.evaluate(() => { menu(); __step(30); }); /* Menü wird nach dem Aufwärmsprung gemessen */
    for (let j = 0; j < JUMPS; j++) {
      const t0 = Date.now();
      await pg.evaluate(START);
      if (!await built(pg, 60000)) throw new Error('Szene nicht fertig');
      const load = Date.now() - t0;
      const tag = j === WARM ? '' : j === JUMPS - 1 && JUMPS - 1 > WARM ? ' (Sprung ' + JUMPS + ')' : null; /* Sprung 1 wärmt nur auf (Software-Grafik übersetzt Zeichenzustände beim ersten Gebrauch – das wäre kein Spielverhalten) */
      const r = await pg.evaluate(([tag]) => { const T = n => tag === null ? null : n + tag; GLSTAT.bc = 0; GLSTAT.bt = 0;
        // Startphase: am Balken, Ampel rot
        if (T('start')) __ph(T('start'), 40); else __step(40);
        // je Phase ein Messfenster mit 1/60 s; dazwischen schnell vorspulen (1/15 s je Bild), damit der Lauf bezahlbar bleibt
        J.redDur = J.lightT; let seenRp = false, guard = 0, fl = 0; const done = {}, win = (name, n) => { if (done[name] || !T(name)) return false; done[name] = 1; __ph(T(name), n); return true; };
        for (; guard < 4000; guard++) { __autoplay(); const ph = J && J.phase, rp = typeof RP !== 'undefined' && RP;
          if (rp) { seenRp = true; if (!done.wiederholung) { __step(30); win('wiederholung', 40); continue; } }
          else if (ph === 'inrun' && J.t > 1.5 && win('anlauf', 40)) continue;
          else if (ph === 'flight') { fl++; if (fl === 1 && win('absprung', 20)) continue; if (fl > 12 && win('flug', 40)) continue; }
          else if ((ph === 'landed' || ph === 'crash') && J.t > 0.3 && win('landung', 40)) continue;
          __step(1, ph === 'flight' ? 1000 / 30 : 1000 / 15);
          if (seenRp && !rp) break;
          if (!seenRp && J && (J.phase === 'landed' || J.phase === 'crash') && J.t > 8) break; }
        return { dist: J && J.dist, rp: seenRp, heap: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, vram: bmVram(), buf: GLSTAT };
      }, [tag]);
      R['ladezeit_ms' + (j ? '_' + (j + 1) : '')] = load;
      R['speicher' + (j ? '_' + (j + 1) : '')] = { js_heap_mb: r.heap, textur_fb_mb: r.vram };
      if (j === WARM) await pg.evaluate(() => { menu(); __step(30); GLSTAT.bc = 0; GLSTAT.bt = 0; __ph('menü', 60); });
      console.log(`${lv}: Sprung ${j + 1} ${r.dist} m, Wiederholung ${r.rp ? 'ja' : 'nein'}, Aufbau ${load} ms`);
      await pg.evaluate(() => { if (typeof RP !== 'undefined' && RP && typeof rpEnd === 'function') try { rpEnd(); } catch (_) {} });
    }
    // Siegerehrung
    const cer = await pg.evaluate(() => { try { const L = (typeof ATHLETES !== 'undefined' ? ATHLETES : []).slice(0, 3).map(a => ({ name: a[0], nat: a[1] }));
        startCeremony({ places: [[L[0]], [L[1]], [L[2]]], totals: [300, 290, 280], ev: (typeof COMP !== 'undefined' && COMP && COMP.ev) || (J && J.ev) || exhibHills()[0], kind: 'wc', back: () => {} });
        if (!CER) return 'nicht gestartet'; __step(60, 1000 / 15); GLSTAT.bc = 0; GLSTAT.bt = 0; __ph('siegerehrung', 60); return 'ok'; } catch (e) { return 'Fehler ' + e.message; } });
    console.log(`${lv}: Siegerehrung ${cer}`);
    const PH = await pg.evaluate(() => __PH);
    for (const [k, P] of Object.entries(PH)) { const f = stat(P.fr), c = stat(P.cpu), dc = P.dc.reduce((a, b) => a + b, 0) / P.dc.length, tr = P.tri.reduce((a, b) => a + b, 0) / P.tri.length;
      R[k] = { bilder: f.n, fps_avg: 1000 / f.avg, fps_1pct_low: 1000 / f.p99, frame_ms: f.avg, frame_p99_ms: f.p99, cpu_ms: c.avg, drawcalls: Math.round(dc), dreiecke_k: Math.round(tr / 1000), gpu_auslastung: NA, temperatur: NA }; }
    if (S.errors.length) R.skriptfehler = S.errors.slice(0, 5);
  } catch (e) { R.fehler = e.message; console.log(lv, 'FEHLER', e.message); } finally { await S.close(); }
}
const f = (v, d = 1) => typeof v === 'number' ? v.toFixed(d) : v;
for (const [lv, R] of Object.entries(res)) {
  console.log(`\n${lv} | Phase | FPS Ø | 1%-Low | Bild ms | CPU ms | Draw Calls | Dreiecke k`);
  for (const [k, v] of Object.entries(R)) if (v && v.bilder) console.log(`${lv} | ${k} | ${f(v.fps_avg)} | ${f(v.fps_1pct_low)} | ${f(v.frame_ms)} | ${f(v.cpu_ms)} | ${v.drawcalls} | ${v.dreiecke_k}`);
  console.log(`${lv} | Aufbau ms: ${R.ladezeit_ms} | Speicher: ${JSON.stringify(R.speicher)}${R.fehler ? ' | FEHLER ' + R.fehler : ''}${R.skriptfehler ? ' | Skriptfehler ' + R.skriptfehler.join(' / ') : ''}`);
}
if (OUT) writeFileSync(OUT, JSON.stringify(res, null, 1));
