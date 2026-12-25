// Gemeinsame Helfer für Browser-Tests: statischer Server, Chrome mit Software-Grafik, deterministische Uhr (det.js)
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const HERE = dirname(fileURLToPath(import.meta.url));
const req = createRequire(join(HERE, '..', 'app', 'package.json'));
export const { chromium } = (() => { try { return req('playwright-core'); } catch (_) { return createRequire(import.meta.url)('playwright-core'); } })();
export const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
export const DET = readFileSync(join(HERE, 'det.js'), 'utf8'), AUTO = readFileSync(join(HERE, 'autoplay.js'), 'utf8');
export const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--enable-precise-memory-info', ...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(' ') : [])];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2' };

export function serve(dir) {
  const WWW = resolve(dir);
  const srv = createServer((q, r) => {
    const p = join(WWW, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!p.startsWith(WWW) || !existsSync(p)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(readFileSync(p));
  }).listen(0);
  return { url: q => `http://localhost:${srv.address().port}/index.html${q || ''}`, close: () => srv.close() };
}

// eigener Browser je Lauf; gfx = Grafikstufe vor dem Start, query z. B. '?debug=1'
export async function open(dir, { gfx = 'niedrig', query = '', w = 800, h = 450, view = null } = {}) {
  const S = serve(dir), browser = await chromium.launch({ executablePath: CHROME, args: ARGS });
  const pg = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, serviceWorkers: 'block' })).newPage();
  const errors = []; pg.on('pageerror', e => errors.push(String(e)));
  await pg.addInitScript(`try{localStorage.setItem('skisprung_gfx',${JSON.stringify(gfx)});localStorage.setItem('skisprung_lang','de');localStorage.setItem('skisprung_tut','1');${view ? `localStorage.setItem('skisprung_view',${JSON.stringify(view)});` : ''}}catch(e){}`);
  await pg.addInitScript(DET); await pg.addInitScript(AUTO);
  await pg.goto(S.url(query), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await pg.waitForFunction(() => typeof EVENTS !== 'undefined' && typeof startComp === 'function', null, { timeout: 120000 });
  await pg.evaluate(() => __step(30));
  return { pg, errors, close: async () => { await browser.close(); S.close(); } };
}

// feste Schanze, klarer Himmel, ohne Eröffnungsflug; Ampel bleibt rot, bis der Test startet
export const START = `(()=>{__reseed(42);const H=exhibHills(),ev0=H.find(e=>e.K>=120&&e.K<130&&!e.flying);window.SKYF='klar';
  try{startComp(Object.assign({},ev0,{night:false,dusk:false}),true,true);}finally{window.SKYF=null;}COMP.flyDone=true;J.fly=null;J.redDur=1e9;return ev0.city;})()`;
// Szene fertig gebaut?
export async function built(pg, max = 4000) {
  for (let i = 0; i < max; i += 10) { if (await pg.evaluate(() => { __step(10); return !G3.bg && !!HILL && G3.built === HILL; })) return true; }
  return false;
}
