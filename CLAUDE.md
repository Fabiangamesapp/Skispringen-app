# CLAUDE.md – Skisprung Weltcup 2026/27 (FabianGames)

Antworten auf Deutsch, kurz. Nur lesen, was die Aufgabe braucht.

## Token sparen (wichtig)
- `app/www/index.html` hat ≈ 4,6 MB / 11 000 Zeilen, mit Base64-Zeilen bis 900 kB. **Nie ganz lesen, nie `cat`.**
- Suchen immer gekürzt: `grep -n "begriff" app/www/index.html | cut -c1-200`; lesen: `sed -n 'A,Bp' … | cut -c1-600`.
- Inhaltsverzeichnis: `grep -n "^// =====" app/www/index.html | cut -c1-110`. Zeilennummern verschieben sich, daher nach Abschnitt oder Funktion suchen.
- Nicht lesen: `CHANGELOG.md` komplett, `*-data.js`, `three.min.js`, `athlete3d.js`, `textures.js`. Details nur bei Bedarf: `docs/GRAFIK.md` (Rendern), `docs/MODULPLAN.md`, `docs/VERTRIEB.md`.

## Technik und Struktur
Reines HTML/CSS/JavaScript ohne Framework, eigener WebGL1-Renderer, 2D-Canvas für Anzeigen, WebAudio. Android über Capacitor 7. Node 22 für Build und Tests.

| Pfad | Zuständig für |
|---|---|
| `app/www/index.html` | **komplettes Skisprungspiel** (Stil, Daten, Logik, Grafik; alles global) |
| `app/www/sw.js`, `manifest.webmanifest` | Offline-Betrieb, Installation |
| `app/package.json` | **einzige Quelle der Versionsnummer** (gilt für beide Spiele) |
| `app/android-extras/`, `scripts/android-config.mjs` | Android-Anpassungen |
| `ski-alpin/` | zweites Spiel (Three.js), eigenständig, bei Skisprung-Aufgaben nicht anfassen |
| `hub/`, `website/` | Startbildschirm der App, Website mit Impressum und Datenschutz |
| `scripts/`, `tests/` | Build, automatische Tests |
| `.github/workflows/website.yml` | Push auf `main`: testen, APK/AAB bauen, Website veröffentlichen, Release anlegen |

Erzeugt, nie von Hand ändern: `app/dist/`, `_site/`, `app/android/`.

### Einstiege in `app/www/index.html`
- Physik: `flightStep`, `stepJump`, „PHYSIK-KERN“, „Luftpolster“ · Punkte: `score` · Schwierigkeit: `DIFF`
- Eingabe: `press`, `release`, `INPUT` · Schleife: `loop` → `draw` → `glFrame` · Grafikstufen: niedrig, mittel, hoch, ultra, real
- Kameras: `VIEWS` (pov, tv, regie, chase) · Fluganzeige: `drawPosture`
- Menüs: `menu`, `hub`, `settings` · Wettkampf: `startComp` · Karriere: `newCareer`, `S`, `EVENTS`
- Speichern: `save`, `load` · Sprachen: `tr`, `LG`, `setLang` · Namenspaket: `pk…`
- Laufzeit: `J` = aktueller Sprung, `COMP` = Wettkampf, `HILL` = Schanze, `S` = Karriere, `G3` = Renderer

## Starten und testen
```bash
python3 -m http.server 8080 -d app/www        # http://localhost:8080  (?debug=1 = Messanzeige)
(cd app && npm install --no-save --no-audit --no-fund playwright-core@1)   # einmalig, braucht Google Chrome
node tests/run.mjs app/www                    # Pflicht: Punkte, Physik, Online-Prüfung, Offline-Start
node tests/gfxswitch.mjs app/www              # bei Shader-/Grafikänderungen (bis 10 min)
node tests/duell.mjs app/www                  # bei Online-Änderungen
node tests/freunde.mjs app/www                # Bestweiten mit Freunden (Abschnitt „BESTWEITEN MIT FREUNDEN“, Zustand FRD, fr…)
node tests/alpin-duell.mjs                       # Ski Alpin online (2-Spieler-Karriere auf zwei Handys: js/online.js + js/duo.js; Bestenliste mit Freunden: js/liga.js)
```
`tests/hub.mjs` und `tests/paket.mjs` prüfen App und Website zusammen. `minify` und `stamp` verändern `app/www` direkt, daher den kompletten Build nur in einer Kopie oder in GitHub Actions ausführen.

## Technische Besonderheiten
- Physik läuft in festen Schritten, unabhängig von der Bildrate. Gleicher Startwert muss gleiche Ergebnisse liefern.
- Neue Uniforms auch in die Liste `UNI` eintragen; es gibt mehrere Shader-Varianten.
- Texte: Deutsch ist die Quelle. Englisch in `I18N_EN`, alle anderen Sprachen nach Position in `I18N_KEYS`/`I18N_X`. Neue Zeile überall an derselben Stelle ergänzen.
- `__APP_VERSION__` und `__BUILD_ID__` sind Platzhalter für den Build: stehen lassen.
- Spielstände liegen in `localStorage` (`skisprung_…`, Namenspaket `fg_paket`).
- Echte Tests auf Handys sind nicht automatisiert (`docs/GERAETETEST.md`). Nie behaupten, etwas sei dort getestet.

## Regeln für Änderungen
1. Vorher `git fetch` und `git pull --rebase`: Am Repository wird parallel gearbeitet.
2. Klein und gezielt ändern, kein Umbau, keine neuen Abhängigkeiten, nichts Ungefragtes.
3. Vor dem Ersetzen prüfen, dass die Textstelle genau einmal vorkommt. Datei nicht neu formatieren.
4. Flüssigkeit geht vor Effekt: Grafikänderungen vorher und nachher messen.
5. Nur Assets mit geprüfter freier Lizenz. Keine Schlüssel, Passwörter oder Namenspaket-Codes einchecken (Repository ist öffentlich).
6. Release nur auf Wunsch: Version in `app/package.json` erhöhen, oben in `app/CHANGELOG.md` einen Abschnitt `## x.y.z` mit „Skisprung: …“ ergänzen, testen, pushen.
   Jeder Push auf `main` veröffentlicht. Nur bauen und testen: Zweig `fabiangames-…`.

## Muss erhalten bleiben
- Spielstände aller Versionen und ihre Umstellung beim Laden, 3 Speicherplätze, `localStorage`-Schlüssel
- App-Kennung `de.fabiangames.skisprung`, Signaturschlüssel, Adresse `…/Skispringen-app/spielen/`
- Karriere mit Weltcup, Continental Cup, Sommer-Grand-Prix, Tournee, WM, Skiflug-WM, Olympia, Team/Mixed, Damen und Herren
- Einzelwettkampf, freies Training, Tutorial, 2-Spieler-Karriere (ein Gerät und online)
- Absprung-Timing, Flugsteuerung, Telemark, Böen, Stürze, Verletzungen, Punktewertung mit Wind und Luke
- Schwierigkeitsstufen, alle Kameras, Zeitlupe, Siegerehrung, Kommentator, Musik, Shop, Athleten-Editor
- 11 Sprachen, Namenspaket, Offline-Betrieb, alle Grafikstufen samt Absturzschutz, Marke FabianGames

Links: [Startseite](https://fabiangamesapp.github.io/Skispringen-app/) · [Skispringen](https://fabiangamesapp.github.io/Skispringen-app/spielen/)
