# Universal 3D Viewer · V2.0

## Phase 1 (V2.0)
- Zwei-Punkt-Abstandsmessung mittels GPU-Oberflächen-Picking; Originaleinheiten und sichtbare Geometrie.
- X/Y/Z-Clipping ohne Netzänderung.
- A/B-Dateivergleich mit Abmessungen und Dreieckszahl; eine Datei zur Zeit im GPU-Speicher, gemeinsame Blickrichtung.
- Farbfilter, Sichtbarkeit und Explosionsdarstellung separat importierter 3MF-Objekte und GLB-Knoten.
- Unveränderte Originalauflösung und lokale Dateiverarbeitung; keine Modelle im Repository.

## Grenzen
Keine STEP-Unterstützung, keine vollständige Bambu-Malmarkierungsdekodierung oder externen 3MF-Komponenten, keine automatische Wandstärkenprüfung oder Mesh-Reparatur. STL/OBJ als Einzelnetz, keine automatische Komponentenerkennung. Clipping erzeugt keine geschlossene Schnittfläche. GLB-Texturen weiterhin nicht unterstützt. A/B ist kein automatischer Formabweichungsvergleich. GPU-Picking und WebGL-Shader müssen auf iOS praktisch geprüft werden. JavaScript-Syntax wurde kontrolliert, echter Geräte- und Browsertest steht aus.

Vorversion: viewer-v1.2.html. Bei Änderungen immer Importregression, Testwürfel, mobile Bedienung und Service-Worker-Update prüfen.


# Universal 3D Viewer V2.1

Farbeditor: GPU-Triangle-Picking, exakte positionsbasierte Indizierung pro Importgruppe, gemeinsame Kanten für Flächenfüllung und Pinsel, Farbpipette, globaler Farbersatz, Objektfarbe, Undo/Redo mit 48 MiB Budget. Pinsel als einzelner Oberflächentipp (kein kontinuierlicher Strich); Drehung durch Ziehen. Farben werden pro Dreieck bearbeitet, kein geometrisches Remeshing. Standard-3MF-Export mit Core-Basematerials und bei Bedarf Materials-Extension-Colorgroup für Vertexfarben, Einheiten bleiben erhalten; STL/OBJ Einheit explizit bestätigen. Keine Slicer-Projekte, keine Reparatur, keine Garantie für Manifold oder Bambu-AMS-Import. Exakter Koordinatenabgleich kann innerhalb einer Gruppe koinzidente Vertices zusammenfassen. Degenerierte Indizes blockieren Export. Importwarnungen werden vor Export angezeigt. Der Editor hält CPU-Kopien erst bei erster Bearbeitung; große Modelle können auf Mobilgeräten Speichergrenzen erreichen. A/B-Neuladen verwirft nicht exportierte Änderungen nur nach Bestätigung. V2.0 bleibt als Rückfallversion.

Tests: JS-Syntax, synthetische Kantenverbindung vs. Punktkontakt, Farbschranke, Vertexindizierung, XML-Dreieckszahl/Escaping, CRC32 geprüft. Browser-/iPhone-Rendering und kompletter großer 3MF-Export sind noch zu testen.
