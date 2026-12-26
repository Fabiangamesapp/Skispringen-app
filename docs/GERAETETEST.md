# Checkliste Gerätetest (vor jedem Release)

Je Gerät: App frisch installieren **und** als Update über die alte Version (Spielstand muss bleiben).

| Gerät | Beispiel | Prüfen |
|---|---|---|
| Low-End-Android | 3–4 GB RAM, Helio G35/Snapdragon 4xx, Android 10–12 | Start < 10 s, Grafik „Automatisch“ wählt „Niedrig/Mittel“, ein ganzer Weltcup ohne Absturz, Wärme nach 15 min, keine Bildstörungen |
| Mittelklasse | Galaxy A5x, Pixel 6a | 60 FPS im Flug auf „Hoch“, Auflösung springt nicht hin und her |
| High-End, 120 Hz | Galaxy S2x, Pixel 8 | Bildrate über 60, Grafik „Ultra/Real“ |
| Tablet | 10–11″, 16:10 | Menüs nicht gestreckt, TV-Grafiken nicht zu klein, Shop-Karten in Spalten |
| Notch/Loch-Kamera | iPhone (Browser) und Android mit Ausschnitt | nichts unter der Kamera: Pause-Knopf, Topbar, Startliste, Luke, Hinweise |
| Kleines Querformat | 667×375 (iPhone SE im Browser) | keine Überlappung Startliste/Luke/Wind/Hinweise, Siegerehrung lesbar |
| Browser | Chrome Android, Safari iOS, Firefox, Desktop | Offline: einmal laden, Flugmodus, neu öffnen → Spiel startet; „Neue Version verfügbar“ erscheint nach einem Update |

Abläufe (jeweils einmal): Karriere Herren und Damen · Team · Mixed · Vierschanzentournee mit K.-o. · Skiflug/Planica 7 ·
Online-Duell zwischen zwei Handys (Code kopieren/teilen, Sprung, Ergebnis, Trennen) · App in den Hintergrund und zurück
(Spiel pausiert) · Drehung gesperrt im Querformat · Ton an/aus · Android-Zurück-Taste.

Datenschutz: in den Android-Einstellungen „Apps → Skisprung → Berechtigungen“ stehen nur Internet und Vibration. Sicherung:
`adb shell bmgr backupnow de.fabiangames.skisprung`, App löschen, neu installieren, `adb shell bmgr restore …` → Karriere wieder da.
