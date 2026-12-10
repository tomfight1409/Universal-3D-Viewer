# V2.13.5 – transaktionaler Farbauftrag (Kandidat)

10.12.2026, separater Zweig `fix/v2135-color-transaction`. Main und Pages bleiben auf V2.13.4. Editor-Baseline 6ee0a6984865b58938dda8678c6df406cd2b89b4; Kandidat 9c01128923389834da1d3d2ecc423570b904629b, Commit 7ee3304dd139b495bbcbe168c4510df66317b309.

## Befund und Korrektur

Bisher änderte applyOp die CPU-Farbarrays, löschte die Auswahl und startete die Sicherung vor dem GPU-Upload. Aufrufer verschoben History/Redo bereits vorher. Ein GPU-Fehler konnte daher nach scheinbar erfolglosem Farbauftrag einen veränderten CPU-/Sicherungsstand hinterlassen.

Der Kandidat prüft die gespeicherten alten/neuen Farbbytes gegen den aktuellen CPU-Stand, ändert die Bytes, lädt alle betroffenen Chunks auf die GPU und stellt beim Uploadfehler die CPU-Farben mit der inversen Operation wieder her. GPU-Rückübertragung wird versucht; wenn sie scheitert oder der Kontext verloren ist, werden weitere Farbtransaktionen bis zum erneuten Laden des Modells blockiert. History/Redo, Auswahl und Sicherungsrevision werden erst nach erfolgreichem Upload geändert. Die beiden automatischen Farbkorrektur-/Fotovorschläge werden erst danach verworfen. Keine Änderung der Geometrie, Schutz-/Schnittregeln oder Undo-Budgetgrenze. Bestehende Undo-Daten statt zusätzlicher vollständiger Farbkopie verwenden.

## Prüfung

JS-Syntax des gesamten Editor-Kandidaten per Function-Kompilierung geprüft. 15 isolierte Assertions mit tatsächlichen neuen Funktionsdefinitionen, synthetischen Farbarrays und simuliertem GPU-Upload bestanden: zweiter Chunk-Upload scheitert, CPU und simulierte GPU wiederhergestellt, History/Redo/Sicherung/Auswahl unverändert, erfolgreicher Commit, fehlgeschlagenes Undo, Rückkehr zur neuen Farbe bei Undo-Fehler, exaktes Undo aller neun Bytes, Redo, nichtflacher Radierer, Radierer-Undo, individuelle Facefarben, vorheriger Kontextverlust, veralteter Farbstand, fehlgeschlagener GPU-Rollback, Sperre weiterer Transaktionen.

## Offene Prüfung / Freigabebedingung

Kein echter WebGL-Kontext, keine Safari-/iPhone-/Trike-/IndexedDB-Abnahme, keine unabhängige Claude-/Codex-Prüfung. Insbesondere tatsächliche Browser-Kontextwiederherstellung, bestehende Vorschaupfade und Aufrufer für Undo/Redo, Fehler nach erfolgreichem GPU-Upload in UI-/Sicherungshooks und Performance der zusätzlichen Bytevalidierung auf Millionen Faces prüfen. Der isolierte Test ruft die Undo-/Redo-Kernoperation direkt auf, nicht die tatsächlichen DOM-Handler. Bei GPU-Rollback-Fehler können die angezeigten Farben abweichen; CPU-Rückkehr im getesteten Pfad bleibt exakt. Keine generelle Transaktionsgarantie für beliebige spätere UI-/Speicherfehler. Vor Integration: unabhängiger Review, reproduzierbarer Browser-/Gerätetest, Dokumentations- und Versions-/Cache-Update. Nicht als ausgelieferte V2.13.5 ausgeben.


## Speicheroptimierung des finalen Farbauftrags (10.12.2026)

Commit f38a69401f2cc97b39ab1aefe23e8d3424f49589, Editor-Blob cdc7e517cd183f9811152e767f62d29fee912c86. Neue gemeinsame colorFaceGate-Funktion bewahrt die Priorität Schutz, Schnitt, versteckt/nicht sichtbar. Bei leerem Farb-Lock-Set entfällt faceKey-Berechnung. prepareColorSelection zählt in synchronem Durchgang exakt die zu ändernden Faces und prüft das 48-MiB-Undo-Budget, bevor die Undo-Puffer zugewiesen werden. Zweiter Durchgang füllt nur endgültige Uint32-Indizes und die neun ursprünglichen RGB-Bytes pro Face. Keine zwischenzeitliche Farbmutation; keine neue Auswahlheuristik oder Geometrieänderung. Der bisherige limitVisible-Listenpfad bleibt für optionale Restflächensuche erhalten; die Optimierung betrifft die finale Vorbereitung des Farbauftrags.

105 synthetische Prüfungen/Assertions: 100 reproduzierbare Zwei-Chunk-Vergleiche mit alter Auswahl- und Undo-Vorbereitung einschließlich Schutz-/Schnitt-/Hidden-/Sichtmasken, RGB-Konflikten und Array-/Typed-Array-Eingaben; ein großer Vergleich mit 2.268.770 Face-IDs und vier zusätzliche Assertions zu exakter Anzahl/Undo-Bytes, unveränderten Eingabefarben, Budget-Ablehnung und bereits vorhandener Zielfarbe. JS-Syntax geprüft. Vollflächiger Farbwechsel erfordert 29.494.010 Bytes = ca. 28,13 MiB für Undo-Daten, unverändert gegenüber der Baseline. Entfällt: eine temporäre JS-Liste mit bis zu 2.268.770 erlaubten IDs im finalen Vorbereitungspfad. Keine gemessene Browser-RAM-Ersparnis, keine gemessene Gerätegeschwindigkeit; zusätzliche synchrone Schutzprüfung pro Face kann abhängig vom aktiven Schnitt mehr Rechenzeit benötigen. Test verwendet simulierte Schutz-/Sichtfunktionen, synthetische Farben, keine echte Trike-Geometrie. Optionale Restflächen-Set-Puffer, GPU-Upload und Autosicherung noch nicht optimiert. Unabhängiger Review und Geräteabnahme bleiben offen; main/Pages nicht geändert.
