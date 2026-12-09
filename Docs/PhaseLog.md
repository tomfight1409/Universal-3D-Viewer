# PhaseLog
2026-12-09 · V2.0: Funktionsumfang und Grenzen siehe HANDOFF.md. JS-Syntax geprüft; Live- und iPhone-Test offen. V1.2 als Rückfallversion erhalten. Keine privaten Modellfiles veröffentlicht.

## Verifikation V2.0
- JavaScript-Syntax für Viewer und Service Worker erfolgreich geprüft.
- Synthetische STL und OBJ mit einem Dreieck korrekt importiert.
- Synthetische 3MF mit zwei separat benannten Objekten, zwei Farben und Build-Transformation korrekt importiert (2 Gruppen).
- Synthetische GLB mit zwei Instanzen eines Meshes und Node-Translation korrekt importiert (2 Gruppen).
- GPU-Picking-Shader auf highp Integer-Präzision korrigiert.
- Headless-Browser liefert in der Ausführungsumgebung keinen WebGL2-Kontext; reale Shader-/Interaktionsabnahme und iPhone-Test offen. Pages-Veröffentlichung der neuen Revision noch nicht extern verifiziert.
