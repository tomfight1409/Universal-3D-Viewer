# AGENTS.md
Zentraler Universal 3D Viewer. Originalauflösung erhalten. STL, 3MF, GLB, OBJ lokal einlesen; keine Modelldateien, Zugangsdaten oder Uploads ins öffentliche Repository. Mobile Bedienung, Drag-and-drop, scrollbare Bereiche ohne Textüberlappung. Vor Veröffentlichung Importtests, GPU-Picking, Schnitt, Gruppen und Cache-Update prüfen. Bei komplexen Änderungen Codex/Claude um unabhängigen Review bitten. Status in Docs/PhaseLog.md dokumentieren.


## UI-Regel
Der 3D-Viewer bleibt während der Werkzeugbedienung sichtbar. Werkzeug-Dock unabhängig scrollbar und einklappbar, keine unbeschränkt über dem Viewer wachsenden Menüs. Mobile Touch-Ziele und frei zugängliche Auswahl-Schnellaktionen erhalten. Sichtbarkeitswerkzeuge niemals mit Geometrielöschung verwechseln.

## Sichtschutz und Gesten
Bei aktivem Schnitt dürfen nur aktuell sichtbare, vollständig auf der erhaltenen Seite liegende Dreiecke farblich geändert werden. Dies gilt für Pinsel, Radierer, manuelle Flächenübernahme und Undo/Redo. Der vollständige Export bleibt unabhängig von der Darstellung. Bei Malwerkzeugen beginnt eine Hintergrundgeste immer als Navigation und darf nicht unterwegs zum Malen wechseln.

## Stabile Bedienelemente
Numerische Werte und Statusmeldungen dürfen durch wechselnde Zeichenanzahl, Dezimalkomma oder Vorzeichen keine Bedienelemente in andere Zeilen verschieben. Feste Grid-Spalten und Wertfelder, tabellarische Ziffern und getrennte Scrollbereiche verwenden; bei unterschiedlichen Fenstergrößen responsiv prüfen. Direkte 3D-Griffe während einer Ziehgeste stabil halten.

## Farbauftrag
Markierung ist Vorschau, erfolgreiche Farbübernahme muss tatsächliche RGB-Daten und Grafikpuffer ändern. Bei null Änderungen begründen und Auswahl erhalten. Status im festen Viewerbereich sichtbar halten. Farb-/Schnittschutz niemals zur Fehlerumgehung abschalten.

## Sichtbarkeitsprüfung auf Retina
Kein starres Gesamtpixellimit für die verpflichtende Sichtprüfung. GPU-Readback blockweise mit fester Speichergrenze; keine Qualitätsreduktion oder Umgehung des Schnittschutzes.

## Automatisches Färben
Hover-Vorschau strikt von echten Modellfarben trennen. Mausrad-Stufen müssen nachvollziehbar sein, Klick nur aktuelle sichtbare und freigegebene Vorschau übernehmen; Kamera- oder Schnittwechsel invalidiert veraltete Vorschau.

## Auswahl und Kameranavigation
Kamerabewegung darf eine bestehende automatische Auswahl nicht löschen. Auswahlidentität von Sichtbarkeitsnachweis trennen; vor Farbcommit aktuelle Sichtbarkeit und Schnittschutz neu prüfen. Navigation darf nicht als Farb-Tap gewertet werden.

## Geometriegebundene Auswahl
Auswahl darf nicht auf den ursprünglichen sichtbaren Kameraausschnitt reduziert werden. Vollständigen erkannten Formbereich erhalten, Sichtbarkeit erst beim Commit als harte Farbänderungsgrenze prüfen. Touch-Navigation und Farbcommit ausdrücklich trennen.

## Farbinvariante Formauswahl
Standard-Smart-Auswahl ausschließlich geometrisch. RGB darf weder Kandidaten, Reihenfolge, Startstufe noch Hover-Wiederverwendung beeinflussen. Farbgrenzen nur in ausdrücklich gewähltem Farbmodus. Expliziten Farbschutz beim Farbcommit weiterhin erzwingen.

## MeshSplitter-Auswahlkern
Beta- und stabile Hauptversion getrennt halten, bis tatsächlicher Geräte-/Modelltest bestanden ist. Originalgeometrie und RGB-Freiheit der Standardformauswahl garantieren; keine tolerante Verschweißung ohne Topologiebeleg. Vergleich auf identischen Startdreiecken per Face-ID-IoU; keine privaten Meshes/Startkoordinaten veröffentlichen.