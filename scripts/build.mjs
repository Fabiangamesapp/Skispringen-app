// Setzt FabianGames aus den Einzelteilen zusammen. Die Spielquellen (app/www, ski-alpin/www) bleiben unverändert.
//   node scripts/build.mjs app           → app/dist   (Inhalt der Android-App: Startbildschirm + beide Spiele)
//   node scripts/build.mjs site _site    → Website    (Startseite, Spielseiten, beide Spiele zum Direkt-Spielen)
// app/www muss vorher gestempelt sein (scripts/stamp.mjs).
import { readFileSync, writeFileSync, cpSync, rmSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT, appVersion, buildHash, listFiles, sha256 } from './lib.mjs';

const [mode, out = '_site'] = process.argv.slice(2);
if (!['app', 'site'].includes(mode)) { console.error('Aufruf: node scripts/build.mjs app | site <ordner>'); process.exit(2); }
const R = (...p) => join(ROOT, ...p), v = appVersion();
const bridgeSrc = readFileSync(R('hub', 'bridge.js'), 'utf8');
const bridge = cfg => `<script>${bridgeSrc.replace('__CFG__', () => JSON.stringify(cfg))}</script>`;
const inBody = (html, code) => { const i = html.lastIndexOf('</body>'); if (i < 0) throw new Error('</body> fehlt'); return html.slice(0, i) + code + '\n' + html.slice(i); };

// Knopf „Alle Spiele“ und Rückfrage beim Verlassen in den Sprachen des Skisprungspiels
const BRUECKE = {
  en: ['All games', 'Back to all games?', 'A jump in progress will be cancelled.', 'Keep playing', 'To all games'],
  no: ['Alle spill', 'Tilbake til alle spill?', 'Et pågående hopp avbrytes.', 'Fortsett å spille', 'Til alle spill'],
  sv: ['Alla spel', 'Tillbaka till alla spel?', 'Ett pågående hopp avbryts.', 'Fortsätt spela', 'Till alla spel'],
  fi: ['Kaikki pelit', 'Takaisin kaikkiin peleihin?', 'Käynnissä oleva hyppy keskeytyy.', 'Jatka peliä', 'Kaikkiin peleihin'],
  pl: ['Wszystkie gry', 'Wrócić do wszystkich gier?', 'Trwający skok zostanie przerwany.', 'Graj dalej', 'Do wszystkich gier'],
  sl: ['Vse igre', 'Nazaj na vse igre?', 'Skok v teku bo prekinjen.', 'Igraj naprej', 'Na vse igre'],
  cs: ['Všechny hry', 'Zpět na všechny hry?', 'Probíhající skok se přeruší.', 'Hrát dál', 'Na všechny hry'],
  it: ['Tutti i giochi', 'Tornare a tutti i giochi?', 'Un salto in corso verrà interrotto.', 'Continua a giocare', 'A tutti i giochi'],
  fr: ['Tous les jeux', 'Retour à tous les jeux ?', 'Un saut en cours sera interrompu.', 'Continuer à jouer', 'Vers tous les jeux'],
  ja: ['ゲーム一覧', 'ゲーム一覧に戻りますか？', '進行中のジャンプは中断されます。', 'プレイを続ける', 'ゲーム一覧へ'],
};

// dieselben Texte für Ski Alpin (Lauf statt Sprung)
const BRUECKE_SKI = {
  en: ['All games', 'Back to all games?', 'A run in progress will be cancelled.', 'Keep playing', 'To all games'],
  fr: ['Tous les jeux', 'Retour à tous les jeux ?', 'Une manche en cours sera interrompue.', 'Continuer à jouer', 'Vers tous les jeux'],
  it: ['Tutti i giochi', 'Tornare a tutti i giochi?', 'Una manche in corso verrà interrotta.', 'Continua a giocare', 'A tutti i giochi'],
  es: ['Todos los juegos', '¿Volver a todos los juegos?', 'La manga en curso se cancelará.', 'Seguir jugando', 'A todos los juegos'],
};

function skisprung(dst, home) {
  cpSync(R('app', 'www'), dst, { recursive: true });
  const f = join(dst, 'index.html');
  const cfg = { home, menu: '#menu.show #mNew', run: 'Sprung', into: '#app', zu: '#list.show #lClose', t: BRUECKE, css: '#app #fgHome{z-index:8}#fgHome{left:calc(14px + var(--sal,0px));top:calc(14px + var(--sat,0px))}' };
  const code = bridge(cfg);
  writeFileSync(f, inBody(readFileSync(f, 'utf8'), code));
  // Cache-Name des Service Workers auch dann ändern, wenn sich nur die Brücke geändert hat
  const s = join(dst, 'sw.js'), t = readFileSync(s, 'utf8');
  if (t.includes('__BUILD_ID__')) throw new Error('app/www ist nicht gestempelt – erst node scripts/stamp.mjs app/www');
  const n = t.replace(/const BUILD = '([^']+)'/, (_, id) => `const BUILD = '${id}-${sha256(code).slice(0, 6)}'`);
  if (n === t) throw new Error('sw.js: BUILD nicht gefunden');
  writeFileSync(s, n);
}

function skiAlpin(dst, home, web) {
  cpSync(R('ski-alpin', 'www'), dst, { recursive: true });
  copyFileSync(R('ski-alpin', 'namenspaket.js'), join(dst, 'js', 'namenspaket.js'));
  const code = bridge({ home, menu: '.home', run: 'Lauf', free: 1, t: BRUECKE_SKI, css: '#fgHome{right:calc(14px + env(safe-area-inset-right,0px));top:calc(14px + env(safe-area-inset-top,0px))}@media(min-width:760px) and (min-height:480px){#fgHome{top:auto;bottom:24px;right:36px}}@media(max-height:479px){#fgHome{right:auto;top:auto;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px))}}' });
  const id = `${v.name}-${sha256(buildHash(dst) + code + readFileSync(R('ski-alpin', 'sw.js'), 'utf8')).slice(0, 10)}`;
  const f = join(dst, 'index.html');
  let h = readFileSync(f, 'utf8').replace('<link rel="stylesheet" href="css/fonts.css">', '<link rel="manifest" href="manifest.webmanifest">\n<link rel="stylesheet" href="css/fonts.css">');
  if (!h.includes('manifest.webmanifest')) throw new Error('ski-alpin/index.html: Platz für das Manifest nicht gefunden');
  const haupt = '<script src="js/main.js"></script>'; // Namenspaket (ski-alpin/namenspaket.js) läuft direkt vor dem Spielstart
  if (h.split(haupt).length !== 2) throw new Error('ski-alpin/index.html: js/main.js nicht gefunden');
  h = h.replace(haupt, '<script src="js/namenspaket.js"></script>\n' + haupt);
  // Jede Datei trägt ihre eigene Kennung: Nach einem Update lädt der Browser nur, was sich geändert hat
  const kz = p => sha256(readFileSync(join(dst, p))).slice(0, 10);
  h = h.replace(/(src|href)="((?:js|css)\/[^"?]+)"/g, (_, a, u) => `${a}="${u}?v=${kz(u)}"`);
  const sw = "<script>if('serviceWorker' in navigator&&!window.Capacitor&&(location.protocol==='https:'||location.hostname==='localhost')){var fgSw=function(){if(!fgSw.x){fgSw.x=1;navigator.serviceWorker.register('sw.js').then(function(r){return r.active&&r.update();}).catch(function(){});}};window.FG_BEREIT?fgSw():addEventListener('fg-bereit',fgSw);setTimeout(fgSw,60000);}</script>";
  writeFileSync(f, inBody(h, code + (web ? sw : '')));
  if (!web) return;
  const files = { './': kz('index.html') };
  for (const p of listFiles(dst).map(p => relative(dst, p).replaceAll('\\', '/'))) files[/^(js|css)\/[^/]+\.(js|css)$/.test(p) ? `${p}?v=${kz(p)}` : p] = kz(p);
  writeFileSync(join(dst, 'sw.js'), readFileSync(R('ski-alpin', 'sw.js'), 'utf8').replace('__ID__', id).replace('__FILES__', () => JSON.stringify(files)));
}

if (mode === 'app') {
  const d = R('app', 'dist');
  rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
  for (const f of ['skisprung.jpg', 'ski-alpin.jpg']) copyFileSync(R('hub', f), join(d, f));
  writeFileSync(join(d, 'index.html'), readFileSync(R('hub', 'index.html'), 'utf8').replaceAll('__APP_VERSION__', v.name));
  for (const f of ['site.css', 'legal.css', 'impressum.html', 'datenschutz.html']) copyFileSync(R('website', f), join(d, f));
  cpSync(R('website', 'fonts'), join(d, 'fonts'), { recursive: true });
  mkdirSync(join(d, 'img')); copyFileSync(R('website', 'img', 'icon-fabiangames.png'), join(d, 'img', 'icon-fabiangames.png'));
  copyFileSync(R('website', 'img', 'fabiangames.svg'), join(d, 'fabiangames.svg'));
  skisprung(join(d, 'skisprung'), '../index.html');
  skiAlpin(join(d, 'ski-alpin'), '../index.html', false);
  console.log(`App-Inhalt: ${d}, Version ${v.name}`);
} else {
  if (!existsSync(out)) mkdirSync(out, { recursive: true });
  cpSync(R('website'), out, { recursive: true });
  skisprung(join(out, 'spielen'), '../');                       // Adresse bleibt: installierte Home-Bildschirm-Apps und Links laufen weiter
  skiAlpin(join(out, 'ski-alpin', 'spielen'), '../../', true);
  console.log(`Website: ${out}, Version ${v.name}`);
}
