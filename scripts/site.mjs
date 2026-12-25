// Stellt die Website-Angaben zum Release fertig:
//   node scripts/site.mjs _site <apk> [aab]
// - __APP_VERSION__ / __APK_SHA256__ / __APK_MB__ in Startseite und Spielseiten ersetzen
// - download/SHA256SUMS.txt (Prüfsummen von APK, AAB und ZIP)
// - release-notes.md (Abschnitt der aktuellen Version aus app/CHANGELOG.md) für das GitHub-Release
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { appVersion, sha256, ROOT } from './lib.mjs';

const [site, apk, aab] = process.argv.slice(2);
if (!site || !apk) { console.error('Aufruf: node scripts/site.mjs <site-Ordner> <apk> [aab]'); process.exit(2); }
const v = appVersion();
const files = [apk, aab, join(site, 'download', 'Skisprung-Weltcup-App.zip')].filter(f => f && existsSync(f));
const sums = files.map(f => `${sha256(readFileSync(f))}  ${basename(f)}`);
writeFileSync(join(site, 'download', 'SHA256SUMS.txt'), sums.join('\n') + '\n');
const apkSha = sums[0].split(' ')[0];

for (const page of ['index.html', 'skisprung/index.html', 'ski-alpin/index.html']) {
const ip = join(site, page);
let s = readFileSync(ip, 'utf8');
s = s.replaceAll('__APP_VERSION__', v.name).replaceAll('__APK_SHA256__', apkSha)
     .replaceAll('__APK_MB__', (statSync(apk).size / 1048576).toFixed(1).replace('.', ','));
if (/__[A-Z0-9_]+__/.test(s)) { console.error(`${page}: unbekannter Platzhalter übrig`); process.exit(1); }
writeFileSync(ip, s);
}

// Release-Notes: Abschnitt „## <version>“ aus dem Changelog, sonst ein kurzer Standardtext
const cl = existsSync(join(ROOT, 'app', 'CHANGELOG.md')) ? readFileSync(join(ROOT, 'app', 'CHANGELOG.md'), 'utf8') : '';
const sec = new RegExp(`^## \\[?${v.name.replaceAll('.', '\\.')}\\]?[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(cl);
const notes = [`# FabianGames ${v.name}`, '', sec ? sec[1].trim() : 'Verbesserungen und Fehlerbehebungen.', '',
  '## Prüfsummen (SHA-256)', '', '```', ...sums, '```', '',
  'Prüfen unter Linux/macOS: `sha256sum -c SHA256SUMS.txt` · Windows: `certutil -hashfile FabianGames.apk SHA256`'].join('\n');
writeFileSync(join(ROOT, 'release-notes.md'), notes + '\n');
console.log(`Website: Version ${v.name}, APK ${apkSha.slice(0, 16)}…`);
