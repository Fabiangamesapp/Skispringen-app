# Änderungen

Die Version steht nur an einer Stelle: `app/package.json` → `"version"`. Daraus entstehen beim Bauen
`versionName`/`versionCode` der App, die Angabe auf der Website und der Cache-Name des Service Workers.
Für ein neues Release: Version erhöhen, hier einen Abschnitt `## <version>` ergänzen, pushen.

## 1.80.0

- **Mess-Anzeige erweitert** (Einstellungen › FPS-Anzeige oder `?debug=1`, standardmäßig aus): Bilder/s, Bildzeit Ø/p95/max, Zeichenaufrufe, Dreiecke, Grafikspeicher (Texturen + Puffer), Render-Auflösung.
- **Weniger Grafikspeicher bei Hoch/Ultra/Ultra Realistic:** das Bildschirm-MSAA war dort wirkungslos (die Szene läuft über die Nachbearbeitung mit FXAA) und wird nicht mehr angelegt – Bild nachweislich gleich. Mittel/Niedrig behalten MSAA. Rückfall: `localStorage skisprung_msaa=1`.
- **2D-Ebene** (Anzeigen über dem 3D-Bild) wird nur noch gelöscht, wenn darauf gezeichnet wurde: im Sprung bleibt sie in ~94 % der Bilder unberührt (vorher zweimal pro Bild gelöscht).
- **Hintergrund:** die Bildschleife hält an, solange App oder Tab verdeckt sind.
- Grafikbericht und Gerätetest-Liste: `docs/GRAFIK.md`.

## 1.79.0

- **Online-Duell sicherer:** Raumcodes mit 128 Zufallsbits und Prüfzeichen (27 Zeichen, „Code kopieren“/„Einladen“), Ende-zu-Ende-Verschlüsselung und Fälschungsschutz (AES-GCM), Prüfung aller Nachrichten, Mengenbegrenzung, bereinigte Namen. Alte 4-stellige Codes funktionieren nicht mehr – beide Handys brauchen diese Version.
- **Updates im Browser:** Hinweis „Neue Version verfügbar“, das Spiel selbst wird immer zuerst frisch geladen (offline weiter aus dem Cache).
- **App:** richtige Versionsnummer (statt 1.0), R8-Optimierung im Release-Build, Sicherung nur der Spielstände, keine leeren Cordova-Dateien mehr.
- **Download:** SHA-256-Prüfsummen auf der Website und im Release, zusätzlich AAB für Google Play.
- Siegerehrung schärfer, neue Pokale, Kamerafahrt während der Hymne; Wald und präparierter Schnee an den Schanzen (Stand 170–178).
