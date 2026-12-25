# FabianGames – Website, Spiele und Android-App

FabianGames ist der Herausgeber, die Spiele liegen als eigene Ordner in diesem Repository. Die Website läuft auf GitHub Pages:
kostenlos, über https, **Besucher brauchen kein Konto** – weder bei GitHub noch bei Claude.

```
website/                 Startseite von FabianGames, Seite je Spiel (skisprung/, ski-alpin/), Impressum, Datenschutz, Bilder, Schriften
app/www/                 Spiel „Skisprung Weltcup“ (Quelle)
ski-alpin/www/           Spiel „Ski Alpin World Cup“ (Quelle), ski-alpin/sw.js = Vorlage für den Offline-Speicher
hub/                     Startbildschirm der App (Spielauswahl) und bridge.js (Knopf „Alle Spiele“, Zurück-Taste)
app/                     Android-Projekt (Capacitor). Inhalt der App ist app/dist, das scripts/build.mjs erzeugt
scripts/build.mjs        setzt App (app/dist) und Website (_site) zusammen; die Spielquellen bleiben dabei unverändert
.github/workflows/       baut bei jeder Änderung an main die App und veröffentlicht die Website
```

| Adresse | Inhalt |
|---|---|
| `…/` | Startseite von FabianGames mit allen Spielen und App-Download |
| `…/spielen/` | Skisprung Weltcup im Browser (Adresse unverändert, Spielstände bleiben) |
| `…/ski-alpin/spielen/` | Ski Alpin World Cup im Browser |
| `…/skisprung/`, `…/ski-alpin/` | Seite zum jeweiligen Spiel |
| `…/FabianGames.apk` | Android-App mit beiden Spielen (`…/Skisprung-Weltcup.apk` ist dieselbe Datei für alte Links) |
| `…/download/Skisprung-Weltcup-App.zip` | Skisprung + App-Projekt als ZIP |

**Wichtig:** Die App-Kennung `de.fabiangames.skisprung` und der Schlüssel dürfen sich nicht ändern, sonst lässt sich die App nicht mehr
über die alte installieren und die Karrieren wären weg.

**Neues Spiel aufnehmen:** Quelle in einen eigenen Ordner legen, in `scripts/build.mjs` eintragen, Karte in `hub/index.html` und
`website/index.html` ergänzen, `tests/hub.mjs` erweitern.

**Erst testen, dann veröffentlichen:** Zweige mit dem Namen `fabiangames-…` werden gebaut und getestet, aber nicht veröffentlicht.

## Einrichten (einmalig)

1. Auf **github.com** ein kostenloses Konto anlegen.
2. Neues Repository anlegen: Name z. B. `skisprung-weltcup`, **Public**, leer lassen.
3. Alle Dateien aus diesem Paket hochladen – am einfachsten lässt du das Claude machen: GitHub in den Claude-Einstellungen unter „Konnektoren“ verbinden und Bescheid sagen.
4. Im Repository: **Settings → Pages → Source: „GitHub Actions“**.
5. Für eine App, die sich später per Update überinstallieren lässt: **Settings → Secrets and variables → Actions → New repository secret**
   - Name `ANDROID_KEYSTORE_B64` – Wert: kompletter Inhalt der Datei `ANDROID_KEYSTORE_B64.txt`
   - Name `ANDROID_KEYSTORE_PASS` – Wert: Inhalt der Datei `ANDROID_KEYSTORE_PASS.txt`

   Diese beiden Dateien sind dein privater App-Schlüssel: **nicht ins Repository legen, nicht weitergeben, sicher aufbewahren.** Ohne sie baut der Ablauf eine Test-APK; die lässt sich installieren, aber jedes Update verlangt dann, die alte App vorher zu löschen.
6. **Actions → „App bauen und Website veröffentlichen“ → Run workflow.** Nach etwa 5–10 Minuten ist alles online unter
   https://fabiangamesapp.github.io/Skispringen-app/ (Groß-/Kleinschreibung beachten)

Jede spätere Änderung (z. B. eine neue `app/www/index.html`) baut die APK neu und aktualisiert die Website automatisch.

## Entwicklung, Version und Release

- **Version:** nur in `app/package.json` → `"version"`. Der Build überträgt sie in die App (`versionName`, `versionCode` = MAJOR·1 000 000 + MINOR·1000 + PATCH), auf die Website und in den Cache-Namen des Service Workers (`scripts/stamp.mjs`, `scripts/android-config.mjs`, `scripts/site.mjs`).
- **Neues Release:** Version erhöhen, Abschnitt in `app/CHANGELOG.md` ergänzen, pushen → GitHub Actions testet, baut APK + AAB, veröffentlicht die Website mit Prüfsummen und legt das Release `v<version>` an.
- **Tests:** `node tests/hub.mjs app/dist _site` (App-Paket und Website) und `node tests/run.mjs app/www` (braucht `playwright-core` und Google Chrome) – Punktewertung, Physik (reproduzierbar), Online-Prüfung, Offline-Start.
- Weitere Unterlagen: [Modulplan](docs/MODULPLAN.md) · [Vertrieb: Release, Google Play, F-Droid](docs/VERTRIEB.md) · [Checkliste Gerätetest](docs/GERAETETEST.md)
