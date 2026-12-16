# Plan: index.html schrittweise in Module aufteilen

Ausgangslage: eine `index.html` mit ≈ 3,4 MB, davon ≈ 1,2 MB JavaScript und ≈ 2,0 MB eingebettete Daten (Base64:
JPEG-Texturen 0,62 MB, Schriften 0,27 MB, PNG 0,23 MB, 3D-Modell 0,92 MB). Klassische Skripte, alle Funktionen global.

**Grundsatz:** jeder Schritt ist einzeln test- und rückgängig zu machen. Nach jedem Schritt laufen `tests/run.mjs`
und ein Durchlauf von Karriere, Team, Mixed, Tournee und Skiflug. Die Datei für das Claude-Artefakt bleibt
eine einzelne HTML-Datei – der Bundler erzeugt sie am Ende wieder.

| Schritt | Inhalt | Nutzen | Risiko |
|---|---|---|---|
| 1 ✅ | Auslieferung minifizieren (`scripts/minify.mjs`, esbuild), Quelle bleibt lesbar | −0,2 MB roh, −4 % gzip | gering: globale Namen bleiben |
| 2 | Eingebettete Daten als Dateien (`assets/*.jpg|woff2|glb`), im Service Worker vorab laden | −0,5 MB (kein Base64-Aufschlag), Texturen parallel/zwischengespeichert | mittel: Ladereihenfolge, Offline-Liste |
| 3 | JavaScript unverändert in Dateien schneiden, Reihenfolge wie bisher, `<script src>` | Git-Diffs lesbar, Editor-Unterstützung | gering: nur Verschieben |
| 4 | esbuild bündelt die Dateien wieder zu **einer** HTML (Artefakt) bzw. `game.js` (Web/App) | ein Build für alle 4 Ausgaben statt 4 Patches | gering |
| 5 | Echte Module, eines nach dem anderen, mit `export`/`import` und einem globalen Kompatibilitätsobjekt | Kapselung, testbar | mittel – je Modul |
| 6 | Tests je Modul (Physik und Punkte ohne Browser mit Node) | schnell, deterministisch | gering |

Reihenfolge der Module in Schritt 5 (von wenig zu viel Abhängigkeit):

1. `net/` – Online-Duell (MQTT-Client, Krypto, Prüfung; ≈ 25 kB) – hat fast keine Abhängigkeiten
2. `audio/` – Ton und Musik (`snd*`, `mus*`)
3. `scoring/` – Punktewertung, Wind/Luke, Wertungsrichter (`score`, `windComp`, `gatePts`, `judgeScores`)
4. `physics/` – Anlauf, Absprung, Flug, Landung (`stepJump`, `doTakeoff`, Schanzengeometrie)
5. `career/` – Kalender, Saison, Wertungen, Speicherstand (`S`, `EVENTS`, `save`)
6. `render/` – WebGL (`G3`, `gl*`, Bäume, Springer) – am größten, zuletzt
7. `ui/` – Menüs, Shop, TV-Grafiken

Werkzeug: **esbuild** (schnell, keine Konfiguration nötig, schon im Build). Vite lohnt erst ab Schritt 5,
wenn ein Entwicklungsserver mit Neuladen gewünscht ist.
