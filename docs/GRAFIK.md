# Grafik & Leistung (Stand 1.80.0)

## Wie ein Bild entsteht

1. `loop()` (requestAnimationFrame): Bildratenbegrenzung (Menü 45 Hz, Akku/Hitze 31 Hz), Physik `stepJump`, dann `draw()`.
2. `draw()` → `glFrame()`: Render-Auflösung `G3.rs` (dynamisch, mit Hysterese, Untergrenze je Stufe `minRs`) setzt die Größe der WebGL-Zeichenfläche; die 2D-Ebene bleibt immer in voller Auflösung.
3. Kamera, Nebel, Wetter; `dynPrep`: bewegliche Modelle (Ski, Hilfskörper, Schattenwurf) werden in feste, wiederverwendete Puffer gebaut (alle 1–3 Bilder je Stufe).
4. Schattenkarte des 3D-Athleten (eigener Framebuffer, 512–4096 px je Stufe), nur wenn der Springer groß genug im Bild ist.
5. Ab „Hoch“: Szene in eine Textur (`G3.pp.sc`), sonst direkt in den Bildschirm-Puffer (dort mit MSAA).
6. Himmel, dann statische Szene in räumlichen Blöcken: Sichtkegel-Test je Block, Sortierung nah→fern, Detailstufen (nah mit Zweigen / normal / fern).
7. Zuschauer, Fahnen, Netze, Werbung, Flutlicht; 3D-Athlet (eigenes Programm, Texturen, Schattenkarte).
8. Durchsichtiges zuletzt: Linien, Schnee/Regen (je ein Zeichenaufruf als Punktwolke), Lichteffekte.
9. Nachbearbeitung (Hoch+): Bloom (halbe Auflösung), optional Tiefenschärfe und Umgebungsverdeckung (Ultra Realistic), dann **ein** Abschluss-Durchgang: FXAA, Farbabstimmung (S-Kurve, Sättigung, kühle Schatten/warme Lichter), Bloom, Vignette, Korn, Bewegungsunschärfe.
10. `glOverlay()` + `drawHud()`: 2D-Ebene (Atemwolken, Blendenflecke, Lampenschein, Schneestaub, Anzeigen). Seit 1.80.0 nur gelöscht, wenn darauf gezeichnet wurde.

Typische Last (gemessen, 800×450): 85–210 Zeichenaufrufe, 85–400 Tsd. Dreiecke je Bild, 35–60 MB Texturen; JS-Zeit 2–6 ms je Bild.

## Mess-Anzeige

Einstellungen › FPS-Anzeige (oder `?debug=1` / `#debug=1`), standardmäßig aus. Zeigt Bilder/s, Bildzeit Ø / p95 / max (letzte 240 Bilder), JS-Zeit,
Zeichenaufrufe und Dreiecke je Bild (Zähler nur aktiv, solange die Anzeige an ist), geschätzten Grafikspeicher (Texturen ×4 B/px, Mipmaps +⅓, Puffer, Bildschirm-Puffer inkl. MSAA), Render-Auflösung und Pufferpixel.

## Messmethode vorher/nachher

- `ftime.py`: deterministische Uhr und fester Zufall, gleicher Sprung, je Phase 30 Bilder, Bildzeit inkl. GPU (readPixels erzwingt das Fertigrechnen und Auflösen des MSAA-Puffers), Median + p95.
- `heap.py` / `gc.py`: Speicher-Neuanlage je Bild (CDP-Sampling bzw. `performance.memory`).
- `ctx.py`: Kontextverlust und -wiederherstellung (`WEBGL_lose_context`) und Stufenwechsel über die MSAA-Grenze, mit Bildern und Fehlerprotokoll.
- Bildvergleich gleicher Bilder vorher/nachher (Pixel-Differenz).

Die Messumgebung rendert in Software (SwiftShader). Absolute Werte sind daher nicht mit Handys vergleichbar, Unterschiede von ±5 % sind Rauschen.

## Ergebnisse 1.80.0

| Stufe | MSAA vorher → jetzt | Bildzeit Flug vorher → jetzt (SwiftShader) | Bild |
|---|---|---|---|
| Niedrig | 4× → 4× | 283 → 283 ms | unverändert |
| Mittel | 4× → 4× | 281 → 283 ms | unverändert |
| Hoch | 4× → aus | 157 → 152 ms (p95 195 → 163) | identisch (max. Abweichung 6/255 = JPEG) |
| Ultra | 4× → aus | 235 → 229 ms | identisch |
| Ultra Realistic | 4× → aus | 116 → 120 ms | identisch |

Grafikspeicher-Ersparnis durch das entfallene MSAA ≈ Pufferpixel × 32 Byte: 11 MB bei 800×450, rechnerisch bis ~80 MB bei 2400×1080 (je nach Treiber weniger, Kachel-GPUs halten MSAA teils nur im Chip).

2D-Ebene: im Sprung in 564 von 600 Bildern nicht mehr gelöscht/neu übertragen, im Menü in 79 von 120 (vorher jedes Bild zweimal gelöscht).

Speicher-Neuanlage: 0,26–0,8 MB je Bild (früher ~3 MB, schon reduziert). Größte Rest-Quellen: Hilfskörper `buildBody`, Kugeln `sph`, Ski, Blockliste in `glDrawChunks`.

## Rückfallschalter

- `localStorage.skisprung_msaa = '1'` → immer MSAA (alte Einstellung). Startet die Nachbearbeitung nicht, schaltet das Spiel selbst auf MSAA zurück.
- `window.CXALL = true` → 2D-Ebene wieder jedes Bild löschen.
- Grafikstufen bleiben die Hauptschalter: Niedrig ohne Schatten/Nachbearbeitung, Mittel mit MSAA ohne Nachbearbeitung.

## Geprüft und schon vorhanden (kein Umbau nötig)

Dynamische Auflösung mit Hysterese, UI in voller Auflösung · zusammengefasste statische Geometrie mit Sichtkegel-Test, Sortierung und Detailstufen · Schnee/Regen in einem Zeichenaufruf · Schattenkarte nur bei sichtbarem Springer, Größe je Stufe · Mipmaps + anisotrope Filterung (bis 8×) auf Boden, Material- und Athleten-Texturen · Kontextverlust/-wiederherstellung · Menü- und Akku-Drosselung, Pause ohne Zeichnen.

## Bewertet, nicht umgesetzt

- **Instancing** (ANGLE_instanced_arrays): Bäume/Tribünen sind schon zu großen Blöcken zusammengefasst; die Zahl der Zeichenaufrufe (≤ 210) ist für Mittelklasse-Handys unkritisch.
- **ACES-Tonemapping:** braucht HDR-Zwischenbilder (Float-Texturen, auf vielen Mittelklasse-GPUs in WebGL1 nicht renderbar); auf dem 8-Bit-Bild wäre es nur eine weitere Farbkurve und würde den abgestimmten Look ändern.
- **KTX2/Basis:** eingebettete Fotos/Texturen ~0,6 MB JPEG; der Großteil des Grafikspeichers sind zur Laufzeit gemalte Texturen (Werbung, Fahnen, Zuschauer, Startnummern), die sich nicht vorab komprimieren lassen. Ersparnis geschätzt 5–10 MB Grafikspeicher bei +~200 KB Transcoder – lohnt erst bei mehr Fototexturen.

## Auf echten Geräten prüfen

1. Mess-Anzeige an, je Stufe Anlauf/Flug/Landung: Bildzeit Ø und p95, Render-Auflösung (%), VRAM.
2. Hoch/Ultra: Kanten (Ski, Schanzentisch, Werbebanden) wie in 1.79.0? Bildrate gleich oder besser?
3. Wechsel Mittel ↔ Hoch in den Einstellungen: kurzer Neuaufbau, danach Bild und Athlet korrekt.
4. App in den Hintergrund und zurück (auch während eines Sprungs): Pause, kein schwarzes Bild.
5. Länger spielen (10 Sprünge): Wärme/Akku, ob die Auflösung stabil bleibt.
6. Geräte: Mittelklasse Android (Adreno 6xx, Mali-G57/G68), älteres Android (Mali-G52/Adreno 5xx), iPhone (Safari) und ein Desktop-Browser.
