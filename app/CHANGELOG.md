# Änderungen

Die Version steht nur an einer Stelle: `app/package.json` → `"version"`. Daraus entstehen beim Bauen
`versionName`/`versionCode` der App, die Angabe auf der Website und der Cache-Name des Service Workers.
Für ein neues Release: Version erhöhen, hier einen Abschnitt `## <version>` ergänzen, pushen.

## 1.79.0

- **Online-Duell sicherer:** Raumcodes mit 128 Zufallsbits und Prüfzeichen (27 Zeichen, „Code kopieren“/„Einladen“), Ende-zu-Ende-Verschlüsselung und Fälschungsschutz (AES-GCM), Prüfung aller Nachrichten, Mengenbegrenzung, bereinigte Namen. Alte 4-stellige Codes funktionieren nicht mehr – beide Handys brauchen diese Version.
- **Updates im Browser:** Hinweis „Neue Version verfügbar“, das Spiel selbst wird immer zuerst frisch geladen (offline weiter aus dem Cache).
- **App:** richtige Versionsnummer (statt 1.0), R8-Optimierung im Release-Build, Sicherung nur der Spielstände, keine leeren Cordova-Dateien mehr.
- **Download:** SHA-256-Prüfsummen auf der Website und im Release, zusätzlich AAB für Google Play.
- Siegerehrung schärfer, neue Pokale, Kamerafahrt während der Hymne; Wald und präparierter Schnee an den Schanzen (Stand 170–178).
