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
