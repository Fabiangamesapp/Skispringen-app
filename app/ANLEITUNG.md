# Skisprung Weltcup – Android-App, STORE-VERSION (Stand 170)

Die App ist eine **WebView-Hülle (Capacitor)** um dasselbe Spiel wie im Browser. Spielcode, Physik und Grafik sind identisch. Die App ergänzt nur, was ein Browser nicht darf.

```
www/                     das Spiel (index.html), Offline-Unterstützung (sw.js), Manifest, Icons
resources/               App-Icon (1024×1024) und Startbild (2732×2732)
android-extras/          MainActivity.java – Android-spezifische Leistungseinstellungen (siehe unten)
package.json             Capacitor-Pakete
capacitor.config.json    App-Name, App-ID de.fabiangames.skisprung (vor dem Hochladen auf deine eigene ändern, falls du schon eine andere im Play Store angelegt hast)
```

## Was die App zusätzlich macht

| Punkt | Wie |
|---|---|
| 90/120/144 Hz | `MainActivity` fordert die höchste Bildrate des Displays an. Ohne das bleiben viele Handys in Apps auf 60 Hz. Das Spiel erkennt die Rate selbst und hält 120 → 90 → 60, je nachdem was das Handy schafft. |
| Überhitzung | Android meldet die Gerätetemperatur an das Spiel. Ab „mittel“ höchstens 60 Bilder/s, ab „schwer“ 30 Bilder/s. Danach geht es automatisch wieder hoch. |
| Akku | Im Hintergrund pausiert das Spiel. In Menüs läuft es mit weniger Bildern. Der „Akkusparen“-Schalter begrenzt auf 30 Bilder/s. |
| Display | Bleibt während des Spielens an, Vollbild ohne Statusleiste, Querformat fest. |

## Einrichten (einmalig, am Computer mit Node.js und Android Studio)

```bash
npm install
npx cap add android
npx @capacitor/assets generate --assetPath resources
```

Dann `android-extras/MainActivity.java` nach
`android/app/src/main/java/de/fabiangames/skisprung/MainActivity.java` kopieren (die vorhandene Datei ersetzen).

```bash
npx cap sync
npx cap open android      # in Android Studio: Build › Generate Signed App Bundle / APK
```

Nach jedem Spiel-Update: die neue `www/index.html` hineinkopieren und `npx cap sync` ausführen.

## Hinweis

Das ist die Store-Version: erfundene Springer und Sponsoren, keine FIS- oder Olympia-Logos – derselbe Stand wie die Website-Version. Echte Orts- und Schanzennamen bleiben.
