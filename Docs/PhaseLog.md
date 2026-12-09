# PhaseLog
2026-12-09 · V2.0: Funktionsumfang und Grenzen siehe HANDOFF.md. JS-Syntax geprüft; Live- und iPhone-Test offen. V1.2 als Rückfallversion erhalten. Keine privaten Modellfiles veröffentlicht.

## Verifikation V2.0
- JavaScript-Syntax für Viewer und Service Worker erfolgreich geprüft.
- Synthetische STL und OBJ mit einem Dreieck korrekt importiert.
- Synthetische 3MF mit zwei separat benannten Objekten, zwei Farben und Build-Transformation korrekt importiert (2 Gruppen).
- Synthetische GLB mit zwei Instanzen eines Meshes und Node-Translation korrekt importiert (2 Gruppen).
- GPU-Picking-Shader auf highp Integer-Präzision korrigiert.
- Headless-Browser liefert in der Ausführungsumgebung keinen WebGL2-Kontext; reale Shader-/Interaktionsabnahme und iPhone-Test offen. Pages-Veröffentlichung der neuen Revision noch nicht extern verifiziert.


# Universal 3D Viewer V2.1

Farbeditor: GPU-Triangle-Picking, exakte positionsbasierte Indizierung pro Importgruppe, gemeinsame Kanten für Flächenfüllung und Pinsel, Farbpipette, globaler Farbersatz, Objektfarbe, Undo/Redo mit 48 MiB Budget. Pinsel als einzelner Oberflächentipp (kein kontinuierlicher Strich); Drehung durch Ziehen. Farben werden pro Dreieck bearbeitet, kein geometrisches Remeshing. Standard-3MF-Export mit Core-Basematerials und bei Bedarf Materials-Extension-Colorgroup für Vertexfarben, Einheiten bleiben erhalten; STL/OBJ Einheit explizit bestätigen. Keine Slicer-Projekte, keine Reparatur, keine Garantie für Manifold oder Bambu-AMS-Import. Exakter Koordinatenabgleich kann innerhalb einer Gruppe koinzidente Vertices zusammenfassen. Degenerierte Indizes blockieren Export. Importwarnungen werden vor Export angezeigt. Der Editor hält CPU-Kopien erst bei erster Bearbeitung; große Modelle können auf Mobilgeräten Speichergrenzen erreichen. A/B-Neuladen verwirft nicht exportierte Änderungen nur nach Bestätigung. V2.0 bleibt als Rückfallversion.

Tests: JS-Syntax, synthetische Kantenverbindung vs. Punktkontakt, Farbschranke, Vertexindizierung, XML-Dreieckszahl/Escaping, CRC32 geprüft. Browser-/iPhone-Rendering und kompletter großer 3MF-Export sind noch zu testen.

- V2.1 Export-Roundtrip: synthetischer Tetraeder (4 Dreiecke, 4 eindeutige Vertices, mehrere flache Farben und ein Vertexgradient) als 3MF/ZIP (STORE) exportiert und mit dem Viewer-Importer wieder eingelesen. Koordinaten, RGB-Werte und mm-Einheit exakt gleich; drei ZIP-Einträge und deren CRC32 geprüft. Browser-Kompression, GPU-Picking und großer Trike-Export weiterhin nicht praktisch geprüft.


## V2.2 · Automatische Farbkorrektur
Kleine, vollständig umschlossene gleichfarbige Inseln (relative Fläche und Dreiecksgrenze), konservative Ein-Pass-Grenzglättung, optionaler RGB-Farbabgleich zu dominanten Tönen. Manifold-Kanten und einstellbarer Normalenwinkel schützen Geometriekanten; offene oder mehrdeutige Kanten sind Barrieren. Gemischte Vertexfarben werden nicht verändert. Schutzpinsel und globaler Farbschutz; türkise Schutzvorschau. Analyse ist unverbindlich; Original, Magenta/Gelb-Markierung und Korrekturvorschau; Übernahme erzeugt einen Undo-Schritt. Kein Remeshing, keine semantische Erkennung von Kennzeichen/Leuchten, keine garantierte Fehlererkennung. Farbzuweisung bleibt dreiecksweise. Stärke 52 %, alle Methoden vorausgewählt, keine automatische Übernahme. CPU-Topologie und GPU-Vorschau können bei sehr großen Modellen die Geräte-RAM-Grenze erreichen. V2.1 als Rückfallversion.
Tests: JS-Syntax, Grenze, eingeschlossene kleine Insel, Farb- und Flächenschutz, scharfe Kante, gemischte Vertexfarben, Farbabgleich, Stärke 0, unveränderte Koordinaten/Indizes synthetisch geprüft. Browser-GPU, iPhone, vollständiges Trike und Bambu-Slicer nicht getestet.
- V2.2 zusätzlicher UI-Logiktest mit simuliertem GPU-Farbpuffer: Markierung und korrigierte Vorschau lassen CPU-Originalfarben unverändert; Verwerfen stellt GPU-Originalfarben wieder her. Übernahme als ein Undo-Schritt; Undo und Redo stellen die zwei unterschiedlichen Zielfarben korrekt wieder her. Kein echter WebGL-Gerätetest.


## V2.3 – intensive und referenzgeführte Farbkorrektur (2026-12-09)
Sanft unverändert (V2.2-Algorithmus), Intensiv: größere Farbinseln anhand Flächenanteil, Ausdehnung und Randdominanz, mehrere gewichtete Grenzglättungsschritte; Bauteilorientiert: bis zu 32 manuelle Referenzpunkte, begrenzte geodätische Mehrquellen-Ausbreitung auf Kanten-Graph; keine automatische semantische Segmentierung. Einstellbare Reichweite und Schutzmasken. Vier explizite RGB-Zielfarben optional, Standardwerte aus Trike, gemischte Vertexfarben und geschützte Flächen ausgenommen; keine Garantie für exakt vier Farben im Export. Zusammenhängende Änderungsvorschläge nach Oberflächenanteil gruppiert, paginiert, heranzoombar, Original/Markierung/alle Vorschläge/nur gewählte Vorschau. Kontrastdetails als Prüfhinweis. **Keine Korrektur vorausgewählt**; Einzelübernahme/Checkbox-Auswahl, Undo als eine Transaktion. Zoom ohne Änderung der Geometrie. Referenzmarkierungen sind projizierte Positionen, keine Verdeckungsprüfung. Alle Modelle bleiben lokal. V2.2 Rückfallversion.

Prüfung: exakte Blob-SHA 98cae8d13eb48118897bda19accdac01a4fd764b des lokal ausgeführten Intensivkerns stimmt mit GitHub überein. Privates Trike, 2.268.770 Dreiecke, 4 Farben, Kantenwinkel 45°, alle Intensivmethoden: 52 % -> 27.483 Änderungsvorschläge, 659 Bereiche, 1,4691 % Oberfläche; 100 % -> 48.514, 838 Bereiche, 3,3796 %. V2.2: 1.846/5.504 Dreiecke, 0,44/0,84 % Oberfläche. Software-Render mit identischer Kamera zeigt: größerer blauer Fleck am schwarzen Sitz korrigierbar, aber ungeprüfte Gesamtübernahme entfernt unter anderem Kennzeichenbeschriftung und Leuchten. Daher explizite Vorauswahl statt automatischer Anwendung. Zwei ausgewählte Sitzbereiche: 1.654 Dreiecke. Synthetische Intensiv-, Seed-, Schutz- und Bereichstests bestanden; simulierter GPU-Puffer: Vorschau ohne CPU-Änderung, keine Übernahme ohne Auswahl, selektive Übernahme, Undo/Redo bestanden. Keine echte WebGL/iPhone-Abnahme; tatsächliche optische Verbesserung muss je Bereich geprüft werden. Keine Modellfiles im Repo.
