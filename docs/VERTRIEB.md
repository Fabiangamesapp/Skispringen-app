# Veröffentlichen: GitHub-Release, Google Play, F-Droid

## Automatisch bei jedem Push (GitHub Actions)

1. `app/package.json` → `"version"` erhöhen (z. B. 1.79.0 → 1.80.0) und in `app/CHANGELOG.md` einen Abschnitt `## 1.80.0` schreiben.
2. Pushen. Der Workflow
   - minifiziert und stempelt das Spiel (Version + Hash),
   - führt die Tests aus (bricht bei Fehlern ab – dann wird nichts veröffentlicht),
   - baut APK und AAB, signiert beide mit dem eigenen Schlüssel (Secrets `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASS`),
   - veröffentlicht die Website mit APK, ZIP und `download/SHA256SUMS.txt` (die APK-Prüfsumme steht auch auf der Startseite),
   - legt das Release `v1.80.0` mit APK, AAB, Prüfsummen und den Changelog-Notizen an. Gibt es das Release schon, passiert nichts.

Prüfsumme kontrollieren: `sha256sum -c SHA256SUMS.txt` (Linux/macOS: `shasum -a 256 Skisprung-Weltcup.apk`, Windows: `certutil -hashfile Skisprung-Weltcup.apk SHA256`).

## Wichtig ab 2027: Android-Entwicklerverifizierung (auch für die APK von der Website)

Google verlangt schrittweise, dass jede App auf zertifizierten Android-Geräten von einem **verifizierten Entwickler**
registriert ist – auch außerhalb von Google Play. Seit 30.09.2026 gilt das in Brasilien, Indonesien, Singapur und Thailand,
ab 2027 weltweit. Ohne Registrierung lässt sich die Website-APK dann nur noch über einen umständlichen Weg (bzw. ADB)
installieren. Empfehlung: in der **Android Developer Console** (für Verbreitung außerhalb von Play) oder der Play Console
die Identität bestätigen und den Paketnamen `de.fabiangames.skisprung` mit dem Signaturzertifikat der APK registrieren.
Für Hobby-Entwickler gibt es ein Konto mit begrenzter Verbreitung. Aktueller Stand: developer.android.com/developer-verification

## Google Play (AAB)

1. Entwicklerkonto unter play.google.com/console anlegen (einmalig 25 US-$, Identitätsprüfung). Neue Konten müssen vor der
   Veröffentlichung einen geschlossenen Test mit mindestens 12 Testern über 14 Tage durchführen.
2. App anlegen: Name „Skisprung Weltcup“, Paketname ist fest `de.fabiangames.skisprung`.
3. **Play App Signing** einschalten und den eigenen Schlüssel (`fabiangames.jks`) als **Upload-Schlüssel** verwenden.
   Google signiert die ausgelieferte App mit einem eigenen App-Signaturschlüssel. Folge: Die Play-Version und die APK von
   der Website haben verschiedene Signaturen und lassen sich **nicht gegenseitig** überinstallieren. Alternativ beim
   Einrichten „App-Signaturschlüssel hochladen“ wählen (Export mit Googles PEPK-Werkzeug) – dann bleibt es ein Schlüssel.
4. `Skisprung-Weltcup.aab` aus dem Release hochladen (Interner Test → Geschlossener Test → Produktion).
5. Pflichtangaben: Datenschutz-URL (`…/datenschutz.html`), Fragebogen **Datensicherheit** (keine Daten erhoben/geteilt;
   Online-Duell: verschlüsselte Übertragung des Spielernamens, nicht gespeichert), **Inhaltseinstufung** (IARC), Zielgruppe
   (nicht für Kinder unter 13 vorgesehen, sonst gelten die Familien-Richtlinien), Screenshots 16:9, Symbol 512 px, Grafik 1024×500.
6. `targetSdkVersion` kommt aus Capacitor 7 (API 35) und erfüllt die aktuelle Play-Vorgabe. Mit jedem Capacitor-Update prüfen.

## F-Droid

F-Droid baut Apps **selbst aus dem Quelltext** und nimmt nur freie Software auf.

- Voraussetzung: eine freie Lizenz für das ganze Repository (z. B. GPL-3.0 oder MIT) – derzeit gibt es **keine LICENSE-Datei**.
  Die eingebetteten Fremdmodelle müssen ebenfalls frei sein (Rocketbox: MIT ✔, Skibrille: CC BY-SA 4.0 ✔ – Angaben stehen im Spiel).
- Keine proprietären Bibliotheken (Capacitor ist MIT ✔, keine Google-Dienste ✔). Das Online-Duell über fremde Server
  bekommt dort den Hinweis „NonFreeNet“.
- Weg: Merge-Request in `gitlab.com/fdroid/fdroiddata` mit `metadata/de.fabiangames.skisprung.yml` (Build-Rezept: `npm ci`,
  `npx cap add android`, `npx cap sync`, `node scripts/android-config.mjs`, Gradle `assembleRelease`). Updates erkennt F-Droid
  an Git-Tags (`v1.80.0`). Alternativ ohne Prüfung: ein eigenes F-Droid-Repository (`fdroidserver`) auf GitHub Pages.
- Auch hier signiert F-Droid mit eigenem Schlüssel, außer bei „Reproducible Builds“ (gleiche APK wie das Release).
