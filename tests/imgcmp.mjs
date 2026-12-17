// Verlustfreier Bildvergleich zweier Spielstände: Rohpixel aus WebGL (readPixels) und 2D-Ebene (getImageData), PNG statt JPEG.
//   node tests/imgcmp.mjs [--ref HEAD | --a <wwwA>] [--b app/www] [--tol 0] [--px 0] [--view chase|pov] [--levels niedrig,mittel,hoch,ultra,real] [--out tests/artifacts/imgcmp] [--save]
// Je Stufe drei feste Kamerapositionen am Balken + zehn aufeinanderfolgende Bilder im Flug (deterministische Uhr und fester Zufall).
// Pixel gilt als abweichend, wenn ein Kanal um mehr als --tol abweicht; ein Bild besteht bei höchstens --px abweichenden Pixeln.
// Bei Fehlschlag (oder mit --save) werden A, B und ein Differenzbild als PNG gespeichert. Ende mit Code 1 bei Fehlschlag.
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execSync } from 'node:child_process';
import { deflateSync } from 'node:zlib';
import { HERE, open, START, built } from './lib-browser.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, flag = k => process.argv.includes('--' + k);
const VIEW = arg('view', 'chase'), ROOT = resolve(HERE, '..'), TOL = +arg('tol', 0), PX = +arg('px', 0), SAVE = flag('save');
const LEVELS = arg('levels', 'niedrig,mittel,hoch,ultra,real').split(','), OUT = resolve(arg('out', join(HERE, 'artifacts', 'imgcmp')));
const B = resolve(arg('b', join(ROOT, 'app', 'www')));
let A = arg('a', null), tmp = null;
if (!A) { const ref = arg('ref', 'HEAD'); tmp = mkdtempSync(join(tmpdir(), 'imgcmp-')); execSync(`git -C "${ROOT}" archive "${ref}" app/www | tar -x -C "${tmp}"`); A = join(tmp, 'app', 'www'); }
A = resolve(A);

// Kamera relativ zum Springer am Balken: [Auge x,y,z, Ziel x,y, Blickwinkel, Ziel z] (window.CAMO)
const CAMS = { balken_nah: [6, 3, 0.5, 0, 0.8, 0.6, 0], schanze_oben: [-10, 12, -25, 60, -35, 0.9, 0], totale_seitlich: [80, 60, 160, 90, -50, 0.8, 0] };

const CAP = `window.__cap=()=>{const gl=G3.gl,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
  const cv=document.getElementById('cv'),d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
  const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
  return {gl:{w,h,flip:true,d:b64(p)},cv:{w:cv.width,h:cv.height,flip:false,d:b64(new Uint8Array(d.buffer,d.byteOffset,d.length))}};};
window.__still=o=>{window.FREEZE=true;window.CAMO=o;for(let k=0;k<2;k++){G3.rs=1;G3.fa=0;G3.fn=0;G3.dynDirty=true;window.FDT=0;__reseed(7);draw();}return __cap();};`;

async function render(www, level) {
  const S = await open(www, { gfx: level, view: VIEW }), pg = S.pg, shots = {};
  try {
    await pg.evaluate(CAP); await pg.evaluate(START);
    if (!await built(pg)) throw new Error(`${level}: Szene nicht fertig`);
    // nachladende Bilder (Texturen) abwarten: gleiche Aufnahme zweimal hintereinander
    let prev = null;
    for (let i = 0; i < 20; i++) { await pg.waitForTimeout(500); await pg.evaluate(() => __step(4)); const s = await pg.evaluate(o => __still(o), CAMS.balken_nah); if (prev && prev.gl.d === s.gl.d && prev.cv.d === s.cv.d) break; prev = s; }
    // zweiter, fester Durchgang: gleiche Zahl an Bildern vor jeder Aufnahme, unabhängig davon, wie lange das Nachladen dauerte
    await pg.evaluate(() => { window.FREEZE = false; window.CAMO = null; }); await pg.evaluate(START);
    if (!await built(pg)) throw new Error(`${level}: Szene nicht fertig (2. Durchgang)`);
    await pg.evaluate(() => __step(20));
    for (const [k, o] of Object.entries(CAMS)) shots[k] = await pg.evaluate(o => __still(o), o);
    shots.__stabil = await pg.evaluate(o => __still(o), CAMS.balken_nah);
    // Bewegung: Start freigeben, wie tests/autoplay.js bis in den Flug, dann zehn Bilder
    const ok = await pg.evaluate(() => { window.FREEZE = false; window.CAMO = null; __reseed(99); J.redDur = J.lightT;
      for (let i = 0; i < 6000; i++) { __autoplay(); __step(1, 1000 / 60); if (J && J.phase === 'flight' && J.st && J.st.t > 0.4) return true; } return false; });
    if (!ok) throw new Error(`${level}: kein Flug erreicht`);
    for (let f = 0; f < 10; f++) shots['flug_' + String(f + 1).padStart(2, '0')] = await pg.evaluate(() => { stepJump(1 / 60); G3.rs = 1; G3.fa = 0; G3.fn = 0; window.FDT = 1 / 60; draw(); return __cap(); });
    if (S.errors.length) throw new Error(`${level}: Skriptfehler ${S.errors.join(' | ')}`);
  } finally { await S.close(); }
  return shots;
}

function diff(a, b) {
  if (a.w !== b.w || a.h !== b.h) return { size: `${a.w}×${a.h} ≠ ${b.w}×${b.h}`, max: 255, n: a.w * a.h };
  const x = Buffer.from(a.d, 'base64'), y = Buffer.from(b.d, 'base64'); let max = 0, n = 0;
  for (let i = 0; i < x.length; i += 4) { let m = 0; for (let c = 0; c < 4; c++) { const v = Math.abs(x[i + c] - y[i + c]); if (v > m) m = v; } if (m > max) max = m; if (m > TOL) n++; }
  return { max, n, x, y };
}
// PNG ohne Zusatzpaket: zlib + CRC32
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = b => { let c = -1; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function png(w, h, rgba, flip) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let r = 0; r < h; r++) { const src = (flip ? h - 1 - r : r) * w * 4; raw[r * (w * 4 + 1)] = 0; rgba.copy(raw, r * (w * 4 + 1) + 1, src, src + w * 4); }
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]);
}
function heat(a, x, y) { const o = Buffer.alloc(x.length); for (let i = 0; i < x.length; i += 4) { let m = 0; for (let c = 0; c < 3; c++) m = Math.max(m, Math.abs(x[i + c] - y[i + c]));
  if (m > TOL) { o[i] = 255; o[i + 1] = Math.min(255, m * 4); o[i + 2] = 0; } else { const g = (x[i] + x[i + 1] + x[i + 2]) / 12; o[i] = o[i + 1] = o[i + 2] = g; } o[i + 3] = 255; } return o; }

let fail = 0; const rows = [];
console.log(`A: ${A}\nB: ${B}\nAnsicht: ${VIEW}\nToleranz: Kanal > ${TOL} = abweichend, erlaubt ${PX} Pixel`);
try {
  for (const lv of LEVELS) {
    const ra = await render(A, lv), rb = await render(B, lv);
    for (const shot of Object.keys(rb)) for (const layer of ['gl', 'cv']) {
      const self = shot === '__stabil', a = self ? rb.balken_nah[layer] : ra[shot] && ra[shot][layer], b = rb[shot][layer];
      if (!a) { rows.push([lv, shot, layer, 'nicht verfügbar', 'nicht verfügbar', 'FEHLER']); fail++; continue; }
      const d = diff(a, b), pass = !d.size && d.n <= PX; if (!pass && !self) fail++;
      rows.push([lv, self ? 'B gegen B (Stabilität)' : shot, layer === 'gl' ? '3D' : '2D', d.size || d.max, d.size ? 'Größe' : `${d.n} (${(d.n / (b.w * b.h) * 100).toFixed(3)} %)`, pass ? 'ok' : self ? 'instabil' : 'FEHLER']);
      if ((!pass || SAVE) && !d.size) { const dir = join(OUT, lv); mkdirSync(dir, { recursive: true }); const n = `${self ? 'stabil' : shot}_${layer === 'gl' ? '3d' : '2d'}`;
        writeFileSync(join(dir, n + '_A.png'), png(a.w, a.h, d.x, a.flip)); writeFileSync(join(dir, n + '_B.png'), png(b.w, b.h, d.y, b.flip)); writeFileSync(join(dir, n + '_diff.png'), png(b.w, b.h, heat(b, d.x, d.y), b.flip)); }
    }
    console.log(`${lv}: fertig`);
  }
} finally { if (tmp) rmSync(tmp, { recursive: true, force: true }); }
console.log(['Stufe', 'Bild', 'Ebene', 'max. Kanalabw.', 'abweichende Pixel', 'Ergebnis'].join(' | '));
for (const r of rows) console.log(r.join(' | '));
console.log(fail ? `${fail} Bild(er) abweichend – PNGs in ${OUT}` : 'alle Bilder innerhalb der Toleranz');
process.exit(fail ? 1 : 0);
