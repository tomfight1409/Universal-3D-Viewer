# V2.13.5 – transaktionaler Farbauftrag (Kandidat)

10.12.2026, separater Zweig `fix/v2135-color-transaction`. Main und Pages bleiben auf V2.13.4. Editor-Baseline 6ee0a6984865b58938dda8678c6df406cd2b89b4; Kandidat 9c01128923389834da1d3d2ecc423570b904629b, Commit 7ee3304dd139b495bbcbe168c4510df66317b309.

## Befund und Korrektur

Bisher änderte applyOp die CPU-Farbarrays, löschte die Auswahl und startete die Sicherung vor dem GPU-Upload. Aufrufer verschoben History/Redo bereits vorher. Ein GPU-Fehler konnte daher nach scheinbar erfolglosem Farbauftrag einen veränderten CPU-/Sicherungsstand hinterlassen.

Der Kandidat prüft die gespeicherten alten/neuen Farbbytes gegen den aktuellen CPU-Stand, ändert die Bytes, lädt alle betroffenen Chunks auf die GPU und stellt beim Uploadfehler die CPU-Farben mit der inversen Operation wieder her. GPU-Rückübertragung wird versucht; wenn sie scheitert oder der Kontext verloren ist, werden weitere Farbtransaktionen bis zum erneuten Laden des Modells blockiert. History/Redo, Auswahl und Sicherungsrevision werden erst nach erfolgreichem Upload geändert. Die beiden automatischen Farbkorrektur-/Fotovorschläge werden erst danach verworfen. Keine Änderung der Geometrie, Schutz-/Schnittregeln oder Undo-Budgetgrenze. Bestehende Undo-Daten statt zusätzlicher vollständiger Farbkopie verwenden.

## Prüfung

JS-Syntax des gesamten Editor-Kandidaten per Function-Kompilierung geprüft. 15 isolierte Assertions mit tatsächlichen neuen Funktionsdefinitionen, synthetischen Farbarrays und simuliertem GPU-Upload bestanden: zweiter Chunk-Upload scheitert, CPU und simulierte GPU wiederhergestellt, History/Redo/Sicherung/Auswahl unverändert, erfolgreicher Commit, fehlgeschlagenes Undo, Rückkehr zur neuen Farbe bei Undo-Fehler, exaktes Undo aller neun Bytes, Redo, nichtflacher Radierer, Radierer-Undo, individuelle Facefarben, vorheriger Kontextverlust, veralteter Farbstand, fehlgeschlagener GPU-Rollback, Sperre weiterer Transaktionen.

## Offene Prüfung / Freigabebedingung

Kein echter WebGL-Kontext, keine Safari-/iPhone-/Trike-/IndexedDB-Abnahme, keine unabhängige Claude-/Codex-Prüfung. Insbesondere tatsächliche Browser-Kontextwiederherstellung, bestehende Vorschaupfade und Aufrufer für Undo/Redo, Fehler nach erfolgreichem GPU-Upload in UI-/Sicherungshooks und Performance der zusätzlichen Bytevalidierung auf Millionen Faces prüfen. Der isolierte Test ruft die Undo-/Redo-Kernoperation direkt auf, nicht die tatsächlichen DOM-Handler. Bei GPU-Rollback-Fehler können die angezeigten Farben abweichen; CPU-Rückkehr im getesteten Pfad bleibt exakt. Keine generelle Transaktionsgarantie für beliebige spätere UI-/Speicherfehler. Vor Integration: unabhängiger Review, reproduzierbarer Browser-/Gerätetest, Dokumentations- und Versions-/Cache-Update. Nicht als ausgelieferte V2.13.5 ausgeben.
