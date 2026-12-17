# Skisprung Weltcup – Website von FabianGames

Eigenständige Website mit dem Spiel zum Direkt-Spielen, der Android-App (APK) und dem App-Paket (ZIP).
Läuft auf GitHub Pages: kostenlos, über https, **Besucher brauchen kein Konto** – weder bei GitHub noch bei Claude.

```
website/                 die Startseite (index.html), Bilder, Schriften (alles lokal, keine fremden Server)
app/                     das Spiel (www/) und das Android-Projekt (Capacitor)
.github/workflows/       baut bei jeder Änderung automatisch die APK und veröffentlicht die Website
```

Nach dem Veröffentlichen liegt unter deiner Adresse:

| Adresse | Inhalt |
|---|---|
| `…/` | Startseite mit Download-Knopf |
| `…/spielen/` | das Spiel im Browser (auch iPhone; „Zum Home-Bildschirm“ macht es zur App, läuft offline) |
| `…/Skisprung-Weltcup.apk` | Android-App |
| `…/download/Skisprung-Weltcup-App.zip` | Spiel + App-Projekt als ZIP |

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

## Vor dem Veröffentlichen beachten

Eine öffentliche Website aus Deutschland braucht in der Regel ein **Impressum** und eine **Datenschutzerklärung** (mit echtem Namen und ladungsfähiger Anschrift). Beides ist in diesem Paket noch nicht enthalten.

## Entwicklung, Version und Release

- **Version:** nur in `app/package.json` → `"version"`. Der Build überträgt sie in die App (`versionName`, `versionCode` = MAJOR·1 000 000 + MINOR·1000 + PATCH), auf die Website und in den Cache-Namen des Service Workers (`scripts/stamp.mjs`, `scripts/android-config.mjs`, `scripts/site.mjs`).
- **Neues Release:** Version erhöhen, Abschnitt in `app/CHANGELOG.md` ergänzen, pushen → GitHub Actions testet, baut APK + AAB, veröffentlicht die Website mit Prüfsummen und legt das Release `v<version>` an.
- **Tests:** `node tests/run.mjs app/www` (braucht `playwright-core` und Google Chrome) – Punktewertung, Physik (reproduzierbar), Online-Prüfung, Offline-Start.
- Weitere Unterlagen: [Modulplan](docs/MODULPLAN.md) · [Vertrieb: Release, Google Play, F-Droid](docs/VERTRIEB.md) · [Checkliste Gerätetest](docs/GERAETETEST.md)
