// Passt das von Capacitor erzeugte Android-Projekt an (läuft nach „npx cap add android“):
//   node scripts/android-config.mjs app/android
// - versionName/versionCode aus app/package.json
// - Release: R8 (minify) + shrinkResources (Capacitor liefert eigene Keep-Regeln für Plugins mit)
// - Sicherung: nur die Spielstände (WebView-localStorage), per Backup-Regeln für Android ≤ 11 und ≥ 12
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { appVersion, ROOT } from './lib.mjs';

const and = process.argv[2] || join(ROOT, 'app', 'android');
const v = appVersion();
const must = (s, re, what) => { if (!re.test(s)) throw new Error(`build.gradle: ${what} nicht gefunden – Capacitor-Vorlage geändert?`); };

// 1) build.gradle
const gp = join(and, 'app', 'build.gradle');
let g = readFileSync(gp, 'utf8');
must(g, /versionCode \d+/, 'versionCode'); must(g, /versionName "[^"]*"/, 'versionName');
g = g.replace(/versionCode \d+/, `versionCode ${v.code}`).replace(/versionName "[^"]*"/, `versionName "${v.name}"`);
must(g, /release \{\s*minifyEnabled false/, 'release/minifyEnabled');
g = g.replace(/release \{\s*minifyEnabled false/, 'release {\n            minifyEnabled true\n            shrinkResources true');
writeFileSync(gp, g);

// 2) Backup-Regeln
const xml = join(and, 'app', 'src', 'main', 'res', 'xml');
mkdirSync(xml, { recursive: true });
for (const f of ['backup_rules.xml', 'data_extraction_rules.xml'])
  copyFileSync(join(ROOT, 'app', 'android-extras', 'res', 'xml', f), join(xml, f));

const mp = join(and, 'app', 'src', 'main', 'AndroidManifest.xml');
let m = readFileSync(mp, 'utf8');
if (!/android:allowBackup="true"/.test(m)) throw new Error('AndroidManifest: allowBackup nicht gefunden');
m = m.replace('android:allowBackup="true"',
  'android:allowBackup="true"\n        android:fullBackupContent="@xml/backup_rules"\n        android:dataExtractionRules="@xml/data_extraction_rules"');
// Vibration (Landungen, Rutschen, Stangen): Ohne diese Berechtigung ignoriert das WebView navigator.vibrate
if (!/<\/manifest>/.test(m)) throw new Error('AndroidManifest: Ende nicht gefunden');
if (!m.includes('android.permission.VIBRATE')) m = m.replace('</manifest>', '    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>');
writeFileSync(mp, m);

// 3) leere Cordova-Platzhalter entfernen (keine Cordova-Plugins im Einsatz). Muss NACH „npx cap sync“ laufen,
//    weil sync sie neu anlegt. Capacitor (JSExport) fängt das Fehlen ab und schreibt nur eine Log-Zeile.
if (process.argv.includes('--strip-cordova')) for (const f of ['cordova.js', 'cordova_plugins.js']) {
  const p = join(and, 'app', 'src', 'main', 'assets', 'public', f);
  if (existsSync(p)) {
    if (readFileSync(p, 'utf8').trim().length > 400) throw new Error(`${f} ist nicht leer – Cordova-Plugin im Einsatz? Nicht entfernen.`);
    rmSync(p);
  }
}
console.log(`Android: versionName ${v.name}, versionCode ${v.code}, R8 an, Backup nur Spielstände`);
