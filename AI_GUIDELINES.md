# AI Guidelines
Siehe AGENTS.md. Keine ungeprüfte Behauptung zur Druckbarkeit, Wandstärke oder CAD-Genauigkeit. Funktionen und Grenzen klar benennen. Originaldaten unverändert lassen. Keine externen Bibliotheken ohne Lizenz- und Datenschutzprüfung.


## Lokale Reparatur

Rekonstruktionsgüte am tiefsten Krater, an Querschnitten und freien Zwischenräumen messen. Quelle und Auflösung der Referenz sowie Messbedingungen angeben. Persönliche Geometrie bleibt auf dem Gerät. Die Beratung durch Claude erfolgt mit ausgewählten Codeausschnitten. [Validierung](Docs/RepairValidation.md)

Bei der Rekonstruktion gefalteter Flächen dürfen neu bestätigte Innenfaces schon beim Markieren sichtbar in die Auswahl aufgenommen werden. Ein geschlossener Körper kann sowohl poröse Krater als auch tatsächliche Durchgänge enthalten. Orientierte Quellnaht und lokale Topologie vor jedem Ersatz vergleichen. [R5-Prüfmethode](Docs/Remeshing.md)

Für die Bewertung einer erweiterten Reparatur zusätzlich die zuletzt geprüfte Reparatur mit derselben Kamera und demselben Tiefenstrahlenfeld vergleichen. Sowohl lokale Verbesserungen als auch mögliche Verschlechterungen an bereits gefüllten Flanken festhalten. [Erfahrungen am Bügel](Docs/LessonsLearned.md)

Bei einem durch die Reparatur entfallenden Luftabschnitt den räumlichen Zusammenhang der Luft und ihre ursprünglichen Begrenzungsflächen prüfen. Eine gefaltete Kraterlippe und ein dahinter verlaufender Durchgang können am selben Blickstrahl auftreten. [Digitaler Nachweis](Docs/LessonsLearned.md)

Ab R11 beziehen sich Aussagen über flächige Reparaturwirkung auf feste Messstellen im gesamten gemeldeten Ausschnitt. Überstände, unveränderte Extremstellen und die Kosten des Gesamtlaufs separat angeben. [Prüfung](Docs/TrikeValidation.md)

## R12 · Automatische Tiefenreparatur

Den Offline-Pilot und die registrierte Nutzeransicht separat auswerten. Vor einer Erfolgsaussage zuerst am Original prüfen, ob beide Messungen denselben Ort erfassen. Weder Pilotdaten noch Bildkoordinaten, Test-IDs, Modellfarben oder eine feste Weltachse dürfen die Abschnittssuche steuern. Die unabhängigen Kriterien stehen in [R12-ContourValidation.md](Docs/R12-ContourValidation.md).

## R12b · Aussagekraft bei Rohrübergängen

Zusätzliche Messstellen auf einem Teilbogen getrennt von geschlossenen Rohrabschnitten und von vollständig reparierten Kratern zählen. Immer auch den direkten Abstand zum vorherigen Entwicklungsstand auswerten. Ein kleinerer Messfehler allein belegt keine wiederhergestellte Rundung.

## R12c · Begriffe im Reparaturbericht

Ein untersuchter Rand ist ein Versuch. Erst eine bestätigte und gespeicherte Ersatzfläche zählt als reparierte Mulde. Messpunkte, Mulden und Netzdreiecke getrennt ausweisen. Die Abweichung zur geschätzten Rundung schließt auch einen Materialüberschuss ein.

## R13 · Formbeleg vor Materialänderung

Die automatische Tiefenreparatur darf lokale Sollflächen nur aus geometrischen Nachbarn ableiten. Kameradaten, Referenzstrahlen, Modellnamen und Farben sind keine Suchmerkmale. Einen Höhenfehler gegen die bekannte synthetische Sollfläche getrennt vom geschätzten Abstand im Referenzmodell angeben. Zusätzliche Bereiche im Gesamtmodell belegen für sich keinen Fortschritt am Bügel.

## R14 · Vertiefungen neben Durchgängen

Die äußere Hüllfläche ist eine Schätzung. Vor dem Auffüllen müssen umlaufende geometrische Stützen, ein geschlossener Boden und ausreichend freier Raum nachweisbar sein. Bei widersprüchlicher Evidenz die betroffene Stelle erhalten. Die Anzahl korrigierter Flächen sagt nichts über die tiefste Stelle aus. [Messverfahren](Docs/RepairValidation.md)

## R15 · Tiefe Sacktaschen

Bei der Automatik getrennt belegen, ob sich eine echte Vertiefung mit Boden, ein offener Netzrand oder ein Kanal mit zweitem Ausgang hinter einer sichtbaren Öffnung verbirgt. Die Zahl der geschlossenen Taschen am Gesamtmodell und die Änderung am untersuchten Ausschnitt getrennt ausweisen. [Prüfung](Docs/TrikeValidation.md)

## R16 · Größenangaben

Kraterweite am tatsächlichen Öffnungsrand messen und von Resttiefe, Hub und Rissbreite unterscheiden. Bei fehlender Dateieinheit eine ausdrückliche Zuordnung für den Größenfilter verwenden. [Bedienung](Docs/LocalSurfaceRepair.md)

## R17 · Größenwahl

Die Breite einer lokalen Rinne ist ein Schätzwert quer zum Verlauf. Ein offener Riss erfordert eine eigene Netzprüfung und Bestätigung. Umfang, Grenzen und die Prüfung am realen Modell stehen in [LocalSurfaceRepair](Docs/LocalSurfaceRepair.md) und [TrikeValidation](Docs/TrikeValidation.md).

## R18 · Teilhöhen

Die Füllhöhe bezieht sich auf zusätzlich belegte Restmulden der automatischen Tiefenreparatur. Bei abgewiesener Teilhöhe keine andere Höhe übernehmen. Überhöhungen bei der Bewertung mitzählen. [Verfahren](Docs/Architecture.md)

## R19 · Getrennte Wandflächen

Ein gemeinsamer Punkt allein belegt keine Verbindung zweier Oberflächen. Nur vollständige, über Originalkanten orientierte Fächer getrennt verfolgen. Teilhöhe, Rückwand, freien Durchgang und absolute Abweichung zur Rundung unabhängig prüfen. [Verfahren](Docs/Architecture.md)

## R20 · Rückseiten in der Tiefenreparatur

Die neue Flankensuche ist auf den automatischen Tiefenmodus mit positiver Füllhöhe beschränkt. Keine Kamera-, Farb- oder Referenzdaten zur Formsuche nutzen. Einen freien Luftweg und eine unveränderte Wand getrennt bewerten. [Messverfahren](Docs/TrikeValidation.md)

## R21 · Beidseitige Korrektur

Vor dem Absenken prüfen, ob eine Erhebung auch gegenüber den lokalen Nachbarn und entlang des Profils belegt ist. Änderungen an gesunden Stellen und Überstände separat auswerten. Eine niedrigere mittlere Abweichung kann beides verdecken. [Prüfung](Docs/RepairValidation.md)

## R22

Die Vollkörperoption kann die Topologie ändern. Innenporen, ungewollte zusätzliche Hohlräume und benachbarte Durchgänge separat prüfen. Eine geschlossene Dreieckshülle allein ist kein Nachweis eines massiven Querschnitts. [Verfahren und Grenzen](Docs/LocalSurfaceRepair.md)

## R23

Positive lokale Krümmung kann auch an einer Innenwand auftreten. Änderungen der Anschlusskorrektur immer an einer beabsichtigten Öffnung mit weiter entfernter Gegenwand und an einer echten Delle prüfen. Glattere Kanten und tiefste Reststellen getrennt berichten.

## R24

Die automatische Außenkontur muss ohne vorgegebene Grundform, Farbinformationen, Kameraposition und Modellkennung suchen. Den Erfolg an festen Messstrahlen und den Erhalt benachbarter Luftwege getrennt belegen. Eine Zahl gefüllter Mulden allein sagt nichts über die gewünschte Stelle aus.

## R25

Punktzahl, Zahl der Mulden und gemessene Tiefe getrennt ausweisen. Die Abweichung zur lokalen Sollfläche ist eine Schätzung. Neue Korrekturen an der letzten abgenommenen Version messen. [Verfahrensgrenzen](Docs/R25-Contour.md)

## R26 · Nachweis einer Füllung

Tiefenmessungen unter einem festen Rand, Abweichungen zur geschätzten Außenkontur und freie Luftwege getrennt ausweisen. Ein Messstrahl kann seitlich unterhöhlte Bereiche verfehlen. Referenzdaten ausschließlich zur Auswertung verwenden.

## Modellbibliothek

Lokalen Viewer und [Online-Bibliothek](bibliothek/README.md) getrennt halten. Keine implizite Übertragung von Projekten, Originaldateien oder lokalen Sicherungen. Freigaberechte müssen auch für Vorschaubilder und direkte Downloads gelten.
