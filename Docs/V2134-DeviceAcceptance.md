# V2.13.4 – Geräteabnahme und Review

Stand: 10.12.2026. Beta, keine stabile Freigabe. Die stabile Startseite bleibt unverändert.

## Zusätzlicher lokaler Kerncheck

Der aktuelle Git-Blob `3ca8fc65443cc72786b38046274aa1873dd92ad7` von `viewer-workflow-v2134.js` wurde direkt in einer JavaScript-Ausführungsumgebung geprüft. Synthetischer ID-Raum: 2.268.770 Faces, drei Chunks (1.000.000 / 1.000.000 / 268.770). Zwei überlappende ID-Bereiche und die beiden äußeren IDs ergaben exakt 375.002 eindeutige IDs. Die GPU-Vorschau-Eingabemasken enthielten 150.001 / 225.000 / 1 markierte Faces, bei jedem Face identische Werte für alle drei Vertices. Vier ungültige Eingaben (-1, 2.268.770, NaN, 1,5) wurden abgewiesen. Keine echte Geometrie, kein echter GPU-Upload und keine Browserzeitmessung.

## Phase A – kurzer iPhone-Praxistest

Beta: https://tomfight1409.github.io/Universal-3D-Viewer/viewer-v2.12-beta.html?v=2134

1. Originaldatei lokal laden, ohne Netzreduktion. Ladeerfolg, sichtbare Dreiecksanzahl und ungefähre Ladezeit notieren. Bei Tab-Neustart oder Fehler abbrechen.
2. Automatisch / Nur Geometrie wählen. Zwei getrennte Oberflächen antippen. Beide müssen markiert bleiben. Modell drehen und zoomen; Markierungen müssen auf den gleichen geometrischen Bereichen bleiben. Die letzte Auswahl entfernen und erneut wählen.
3. Zielfarbe auswählen und Einfärben antippen. Nur zulässige Flächen ändern; Rückgängig und Wiederholen prüfen. Bei aktivem Schnitt oder Schutz separat mit einer kleinen Auswahl testen. Detailpinsel bei aktivem Schnitt ausprobieren.
4. Reparaturdiagnose auf einer Arbeitskopie ausführen. Fehlerstellen anzeigen, bei Bedarf einpassen. Nur eindeutig gewünschte Reparaturen bestätigen; nach erfolgreicher Übernahme müssen die Marker verschwinden. Vorher-Rückkehr prüfen.
5. Lokale Projektsicherung abwarten, Seite neu öffnen und Wiederherstellung kontrollieren. Optional Arbeitskopie exportieren und in unabhängigem Viewer/Slicer öffnen; Originaldatei behalten.

Notieren: Gerät, Betriebssystem, Browser, angezeigte Version, Dateiformat, Facezahl, Schritt, tatsächliches Ergebnis; bei Fehler Screenshot oder Bildschirmaufnahme ohne private Inhalte. Keine Gerätegarantie bei bestandenem Kerncheck.

## Phase B – unabhängiger Claude-/Codex-Review

Prüfe AGENTS.md und HANDOFF.md, anschließend die aktuelle Beta auf main. Schwerpunkt: viewer-workflow-v2134.js, editor-v2.12-beta.js, mesh-repair-v2133.js, lokale Sicherung und Cache-Versionierung. Prüfe insbesondere Chunk-Grenzen, Fehler bei GPU-Uploads / Kontextverlust, Schutz- und Schnittmasken beim Farbcommit, Auswahlpersistenz bei Kameranavigation und Rückkehr nach Geometrieänderung. Stelle reproduzierbare Befunde mit Datei, Zeile, Schweregrad und kleinstem Testfall zusammen; unterscheide bestätigte Fehler von Vermutungen. Keine neuen Funktionen, keine Änderung der stabilen Seite, keine Veröffentlichung privater Modellgeometrie. Review zunächst lesend durchführen.

## Freigabe

A und B sind offen. Keine Freigabe aufgrund synthetischer Tests allein. Bei einem reproduzierbaren Fehler gezielt korrigieren und nur die betroffenen Tests wiederholen. Keine neue Geometriefunktion als Voraussetzung für die Geräteabnahme.
