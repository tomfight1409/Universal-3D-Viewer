# Claude
Beachte AGENTS.md und AI_GUIDELINES.md. Review der Matrixrechnung, GPU-Pick-Präzision, 3MF-Instanzen, iOS-Speicher und Service-Worker-Aktualisierung.


## Review V2.14

Claude Code wird für begrenzte, lesende Reviews eingesetzt. Nach zwei Review-Runden je Abschnitt nur bei kritischen Fehlern weiter iterieren. Bitte insbesondere die vollständigen Punktfächer am Rand, Original-/Editierfarben in Kindfaces, gemischte Rohrquerschnitte, Modellwechsel und Ausfälle der Projektsicherung prüfen. Stand und offene Punkte stehen in [ClaudeReview.md](Docs/ClaudeReview.md) und [HANDOFF.md](HANDOFF.md).

Für den R5-Review die geometrische Zugehörigkeit von verdeckten Faces, die unabhängig gestützte Schulterhöhe und die Erhaltung von Durchgängen separat am tatsächlich quantisierten Ersatznetz prüfen. [Review-Ergebnisse](Docs/ClaudeReview.md) · [Trike-Vergleich](Docs/TrikeValidation.md)

Bei Änderungen an kombinierten R9-Werkzeugen besonders den Vorrang bereits geprüfter Reparaturen und die Wandabstände zwischen separaten Objektgruppen beachten. [R9-Review](Docs/ClaudeReview.md)

Bei der R10-Flankenprüfung sind die stationären Schulter- und Rückwandbelege Teil der kombinierten Reparatur. Bei benachbarten Vorschlägen deren gegenseitigen Zugriff auf diese Belege prüfen. [Review](Docs/ClaudeReview.md)

Ab R11 bei neuen Suchstufen die gemeinsamen Arbeitsgrenzen pro Objekt, die gegenseitige Reservierung von Rückwand- und Schulterbelegen sowie die Füllhöhe nach Float32-Rundung prüfen. [R11-Review](Docs/ClaudeReview.md)

## R12 · Prüfumfang

Lesend prüfen, höchstens zwei Runden je Entwicklungsabschnitt außer bei kritischen Fehlern. Zurückweisung bei unvollständigen Querschnitten, Mehrdeutigkeit, überlappenden Zonen, fehlender Rückwand, unvollständigen Farbbelegen und erschöpftem Prüfbudget besonders beachten. Keine privaten Referenzmodelle oder Messpunkte übermitteln. Befunde und tatsächlich geprüfte Grenzen in [ClaudeReview.md](Docs/ClaudeReview.md) festhalten.

## R12b · Prüfung der lokalen Fortsetzung

Bei Teilbögen besonders auf scheinbare Vertiefungen durch Achsenversatz, die gleichzeitige Bewegung der Gegenwand und die Grenzen von Maske und Objektgruppe achten. Eine nur zur Abstandsprüfung gelesene Gegenfläche darf außerhalb einer Markierung liegen. Ihre Eckpunkte im Zusatzschritt sperren. [Befunde](Docs/ClaudeReview.md)

## R12c · Prüfauftrag für Änderungen an tiefen Mulden

Bei der unabhängigen Prüfung den Übergang zwischen der bisherigen Reparatur und der neuen Ersatzfläche betrachten. Besonders wichtig sind die tatsächlichen Float32-Positionen, der freie Raum über dem Ersatz, festgehaltene Rückwände, getrennte ebene Bodenstücke und die Zuordnung beider Farbströme. Einzelheiten in [ClaudeReview.md](Docs/ClaudeReview.md).

## R13 · Lesende Gegenprüfung

Bei Vorschlägen zur Flächenrekonstruktion zuerst die geometrischen Gegenbeispiele und die getrennten Grenzen der Rohr-, Flächen- und Kantenerkennung prüfen. Für eine Beule ist die Referenznormale nach außen gerichtet. Den Abstand ins Material und das Vorzeichen des Höhenfehlers getrennt beurteilen. [Review und Entscheidungen](Docs/ClaudeReview.md)

## R14 · Freiraum vor neuen Dreiecken

Bei einem Review der Tiefenreparatur die gesamte Fläche zwischen den Strahlen und den gemeinsamen Bewegungsraum mehrerer Eingriffe einbeziehen. Zwischen Originalflächen, zuvor eingesetzten Dreiecken und den unveränderten Zeugen der Umgebung unterscheiden. [Bewertung der Hinweise](Docs/ClaudeReview.md)

## R15 · Prüfung des Kraterverschlusses

Bei künftigen Reviews auf den tatsächlichen Gegenpart jeder Randkante nach früherer Neuvernetzung achten. Prüfen, ob ein größerer Umfang der Farbprüfung zuvor zurückgestellte ältere Kandidaten freigibt. [Review und Entscheidungen](Docs/ClaudeReview.md)

## R16 · Größenfilter prüfen

Die neue Größenbegrenzung gilt ausschließlich für die Schlussstufe der Tiefenreparatur am Gesamtmodell. Bei Grenztests die ungerundete räumliche Randspannweite prüfen. Bei großen Kandidatenmengen auch die bleibenden Suchgrenzen berücksichtigen. [Review](Docs/ClaudeReview.md)

## R17 · Prüfschwerpunkt

Bei Änderungen an Breitenfiltern besonders auf Folgeänderungen nach dem Ausschluss einer Fläche achten. Verschobene Punkte, Eltern und neue Dreiecke einzeln vergleichen. Siehe [ClaudeReview](Docs/ClaudeReview.md).

## R18 · Prüfung der Füllhöhe

Den Nullvergleich mit R17, reservierte Ränder und die getrennte Freigabe der Teilhöhe prüfen. Auf Bodenschutz auch unter einer gefalteten Lippe achten. [Lesender Review](Docs/ClaudeReview.md)

## R19 · Review der Restmulden

Bei der Kontrolle die hintere Wand auch im Fall eines Punktkontakts als eigenständige Geometrie verfolgen. Ihre Erreichbarkeit ersetzt keinen Rückwandtreffer. Begrenzung der zusätzlichen Suche gegen den normalen Reparaturweg prüfen. [Ergebnisse](Docs/ClaudeReview.md)

## R20 · Flanken prüfen

Bei einem Review der Flankenkorrektur die freie Sicht nach außen in der gesamten Gruppe, die vorherigen Ersatzflächen und die getrennte Prüfung weiterer Objektgruppen berücksichtigen. Eine örtlich plausible Gegenwand allein reicht für die Freigabe nicht aus. [Prüfung und Grenzen](Docs/ClaudeReview.md)

## R21 · Unabhängige Konturprüfung

Beim Review der Konturkorrektur echte Stützflächen von der Reservierung eines ganzen Profilabschnitts unterscheiden. Ein unsicheres Profil darf nicht in der Freiformkorrektur wieder bearbeitet werden. Gegen die Sollform des synthetischen Modells und die reale Durchgangsprüfung kontrollieren. [Bewertung](Docs/ClaudeReview.md)

## R22 · Prüfschwerpunkt

Bei Vollkörperänderungen zuerst [Remeshing](Docs/Remeshing.md) und [Referenzprüfung](Docs/TrikeValidation.md) lesen. Besonders auf mehrdeutige Innenkonturen, freistehende Teile im Arbeitsvolumen, Durchgänge außerhalb der Außenhaut, Rückfall bei Konflikten und die unveränderten Importfarben achten. Die Prüfgeometrie bleibt lokal.

## R23 · Prüfauftrag

Bei `surface-joint-v214.js` auf Erhalt aller früheren Hübe, Farb- und Stützflächen sowie der Konturen des freien Nachbarwegs achten. Die Zusatzflächen dürfen keine alten Verfahren erweitern. [Review und Grenzen](Docs/ClaudeReview.md)

## R24 · Prüfschwerpunkt

Bei Freiformänderungen getrennt prüfen, ob eine echte Stützfläche oder ein entfallener Punktkontakt vorliegt. Die tatsächliche neue Naht einschließlich Herkunft beider Farbströme und den Erhalt von Durchgängen untersuchen. Ergebnisse in [ClaudeReview.md](Docs/ClaudeReview.md) dokumentieren.

## R25 · Prüfauftrag

Bei der Konturkorrektur besonders auf die Unterscheidung zwischen Punktverteilung und Flächenneigung, fortgesetzte Nuten, feste Rückwände und die tatsächliche Endgeometrie achten. [Review](Docs/ClaudeReview.md)

## R26 · Prüfung am Anschluss

Beim Review die in beiden Reihenfolgen gültigen Stützflächen, Rückwände und Austrittsstrahlen kontrollieren. Hinweise und Entscheidungen stehen in [ClaudeReview.md](Docs/ClaudeReview.md).

## Reviews der Modellbibliothek

[Anleitung](bibliothek/README.md) und [Review](Docs/ClaudeReview.md) beachten. Gastrechte, Linkwechsel, Schutz unvollständiger Uploads und beide Downloadformate mit generierten Daten prüfen. Keine privaten Modelle oder Geheimnisse an Review-Werkzeuge übermitteln.
