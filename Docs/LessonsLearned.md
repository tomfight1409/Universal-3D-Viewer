# Lessons learned
Die iOS-Dateivorschau ist kein verlässlicher WebGL/Worker-Host; statische HTTPS-PWA verwenden. Große 3MF-Dateien entpacken sich zu erheblich größeren XML-Daten. Keine automatische Mesh-Reduktion; GPU-Speicher begrenzen, A/B nacheinander laden. Farbgruppen nicht als physische Bauteile ausgeben. Syntaxprüfung ersetzt keinen realen WebGL-Test.


## V2.1
Base-Material-Farben dürfen keine Vertexgradienten bilden; gemischte Vertexfarben benötigen Materials Extension. Farbe ändern ist keine geometrische Reparatur.

## V2.2
Farbfehler sind heuristisch: kleine gewollte Details können ähnlich aussehen. Vorschau und Schutz vor jeder Übernahme; keine stillschweigende Geometrieänderung.

## V2.3
Echter Trike-Test zeigt: mehr Korrekturen bedeuten nicht automatisch höhere Qualität. Große Farbfehler werden sichtbar; gleichzeitig können echte Blinker und Kennzeichen verschwinden. Daher standardmäßig keine Auswahl, gezielte Prüfung und explizite Übernahme.

## V2.4
Farbunabhängige Geometrieauswahl behebt am Trike größere Farbflecken gezielt. Rohr-Fit muss bei Mehrdeutigkeit ablehnen; Radius-/Winkelgrenzen und Vorschau sind unverzichtbar. Foto-Pipette ist keine registrierte Texturprojektion.

## V2.5
Eine kürzere Farbkante ist kein Nachweis richtiger Bauteilfarbe. Globale Min-Cut-Vorschau kann gewollte Details ummalen; lokale Begrenzung, Schutz und explizite Übernahme bleiben notwendig.

## V2.6
Ein synthetischer Rohrbogen kann vollständig erkannt werden, während echte KI-Meshes lokale Lücken behalten. Strengere Formgrenzen verhindern im Test Übergriffe, begrenzen aber auch legitime Flächen; daher als optionales Werkzeug mit Vorschau statt automatischer Komplettsegmentierung.

## V2.7
KI-generierte linke und rechte Oberflächen können unterschiedlich trianguliert und asymmetrisch sein. Strenge Paarung ergibt viele Lücken; Mehrfachziele sind nur Vorschläge. Toleranz nicht blind erhöhen. Beide Seiten optisch kontrollieren.

## V2.8
Touch-Rotation und Malen müssen klar getrennt sein. Ein GPU-Readback pro Strich statt pro Bewegung reduziert Synchronisationsaufwand. Radierer darf weder Geometrie entfernen noch pauschal grau färben; importierte Vertexfarben erhalten. Simulierte Tests ersetzen keinen Geräte-/WebGL-Test.

## V2.9
Referenzbildfarben dürfen nur nach bestätigter Kameraregistrierung übertragen werden; tiefe/verdeckt liegende Oberflächen bleiben ohne Bildbeleg unverändert. Reprojektionsfehler ist kein semantischer Qualitätsnachweis. Ein Einzelbild deckt nicht das ganze Modell ab.

## V2.9.1
Standardfarben und Bambu paint_color müssen bei jeder Änderung konsistent sein. Asynchrone Dateierzeugung und direkte Nutzeraktion zum Speichern trennen. Dateiintegrität und Farbzuordnung mit großem Modell unabhängig prüfen; keine Garantie für Slicer-Profile oder iOS-Speicherverhalten.

## V2.9.2
Ausblenden darf niemals geometrische Löschung sein. Sichtbarkeitsmasken müssen Rendering UND Picking beeinflussen, und Farbcommits müssen auch verdeckte, nicht nur ausgeblendete Dreiecke berücksichtigen. Ausblendauswahl darf Farbschutz nicht aufheben. Export unabhängig von Darstellung.

## V2.9.3
Werkzeugmenüs dürfen die Modellansicht nicht verdrängen. Interaktionen direkt in der Ansicht und getrennt scrollbare, einklappbare Werkzeuge bevorzugen. Ziehen einer Schnittebene ist eine Darstellungsoperation; versteckte Geometrie bleibt beim Export erhalten.

## V2.9.4
Eine frei orientierbare Schnittebene muss am gewählten Oberflächenpunkt verankert sein. Mesh-Normalen lokal glätten, nicht über scharfe Kanten mitteln. Schnitt und Gizmo getrennt schalten, damit freigelegte Flächen ohne störenden Griff bearbeitet werden können.

## V2.9.5
Schnittebene vor Klick visuell verständlich machen; Vorhersage und Übernahme müssen bei gültigem Hover dieselbe Richtung verwenden. Drehung und Verschiebung getrennt bedienbar halten.

## V2.9.6
Ein sichtbares Fragment allein reicht bei einer Schnittebene nicht: Ein angeschnittenes Dreieck muss vor Farbänderung vollständig geschützt bleiben. Gestenbesitz beim ersten Pointer-Down festlegen. Undo/Redo darf unter Sichtbegrenzung keinen verdeckten Farbzustand ändern.

## V2.9.7
Zahlenlänge und Vorzeichen dürfen das Layout nicht bestimmen. Feste Wertspalten statt inhaltsabhängigem Flex-Wrapping; aktive Drag-Griffe nicht unter dem Cursor neu anordnen.

## V2.9.8
Ein gesperrtes Stempelzentrum darf nicht alle erlaubten Nachbarpixel verhindern. Markierungs- und Malmodus unterscheidbar machen; Erfolg durch tatsächliche Farbarrays prüfen und Nulländerung erklären.

## V2.9.9
Displayauflösung darf eine notwendige Sicherheitsprüfung nicht komplett blockieren. Speicher durch Zeilenblöcke begrenzen; bereits belegte Sichtbarkeit nur bei unverändertem Zustand wiederverwenden.

## V2.10
Mehrere diskrete Formkandidaten sind bei komplexen Meshes nützlicher als ein einziger Sensitivitätswert. Die markierte Vorschau muss unabhängig von Materialfarben sein und darf keine Sichtbarkeitsprüfung beeinflussen.

## V2.10.1
Kamerazustand darf Sichtbarkeitsbelege invalidieren, aber nicht die Auswahlidentität. Vor Übernahme neuen Beleg erfassen; Navigationstaps ausschließen.

## V2.10.2
Persistenter Zustand allein genügt nicht, wenn Kandidaten auf den anfänglichen sichtbaren Ausschnitt beschränkt sind. Geometrieauswahl und sichtbaren Farbcommit getrennt halten. Browsercache mit versionierten Scripts entschärfen.

## V2.10.3
Auch ein zusätzlicher Farbkandidat oder RGB-Cachevergleich kann die geometrische Stufenauswahl beeinflussen. Farbinvarianz mit identischer Geometrie und unterschiedlichen Farben testen.

## V2.11 Beta
Übereinstimmende Dreieckszahlen allein reichen nicht; konkrete Face-ID-IoU messen. Tolerante Verschweißung kann ein geschlossenes Mesh verschlechtern. Startstufe nicht ohne brauchbaren Formvergleich auf ganze Schale setzen.

## V2.14 · Bezugsfläche, Nachbarschaft und Sicherung

Bei einem geschlossenen, innen porösen Netz sagt die Zahl offener Randkanten wenig über die erforderliche Formkorrektur. Füllwirkung gegen unveränderte Schulterflächen und in mehreren Querschnitten messen. Die tiefste Stelle und der Abstand zur Nachbarstrebe können sich anders entwickeln als der Mittelwert. Ein für die lokale Rohrmessung schräg liegender erster Schnitt kann oval sein. Für die endgültige Form erst den Tangentenverlauf aus mehreren Schnitten bestimmen und den Querschnitt daran erneut messen. [Realmodellprüfung](TrikeValidation.md)

Im Codex- und Claude-Review zeigte sich, dass Bitgleichheit außerhalb der Auswahl, Kanteninzidenz und Wiederherstellung getrennte Prüfungen benötigen. Bei gleichzeitig geplanten Flips die vorgeschlagenen Diagonalen mitverfolgen. Vor dem Modellwechsel einen vollständigen benannten Stand dauerhaft sichern. Reproduzierbare Tests und Befunde stehen in [ClaudeReview.md](ClaudeReview.md) und [RepairValidation.md](RepairValidation.md).


Die erste Rohrkorrektur verringerte am Lenker die maximale Kratertiefe, erzeugte zugleich zahlreiche neue harte Facetten. Paare tatsächlicher Renderings mit identischer Kamera und Beleuchtung machten das sichtbar. Zur Abnahme deshalb die Diederwinkel vor und nach der Korrektur auswerten, bei Rohrersatz auch die festen Anschlüsse. Hinzu kommen Quermaße, Abstand zur nächsten Strebe, Kratertiefe und die Verteilung der Dreiecksqualität. [Messverfahren und Zwischenstand](TrikeValidation.md)

Eine Vollumfangsauswahl am Rohr und ein Pinselstrich über seine sichtbare Seite sind unterschiedliche Abnahmetests. Im zweiten Fall können zwischen Kraterfacetten kleine Auswahlgrenzen liegen. Hier lagen am Modell zwei der tiefsten Messpunkte auf Dreiecken mit drei fixierten Ecken. Die Markierung deshalb aus tatsächlichen Pinselgesten gewinnen, Lage der Tiefenproben zu den fixierten Rändern prüfen und sowohl die Wirkung auf den ganzen Bereich als auch auf die tatsächlich beweglichen Krater berichten. [Reproduktion am vierfarbigen Trike](TrikeValidation.md)

Der Vollumfang eines Rohrs, die Kontur einer Öffnung und der sichtbare Boden eines Kraters verlangen unterschiedliche Nachweise. In einem gemeinsamen einfachen Markierwerkzeug führten ihre Meldungen laut Nutzer regelmäßig in die falsche Richtung. Für die häufige Aufgabe des Kraterfüllens einen eindeutig benannten Arbeitsablauf und nur die fachlich wirksame Empfindlichkeit anbieten. Den gesamten Ablauf mit einem einzelnen Fingerziel am realen Modell und einer wiederherstellbaren Übernahme prüfen. [Messpunkt A](TrikeValidation.md)

## Breite Pinselstriche auf porösen Oberflächen (11.12.2026)

Ein erfolgreicher Tipp auf einen einzelnen Krater deckt einen langen Strich über einen gekrümmten Bügel nicht ab. Zwei breite Striche am Trike lieferten unter R3 dieselbe Ablehnung wie beim Nutzer. Für eine belastbare Wiederholung die sichtbaren GPU-Treffer, den tatsächlich markierten Bereich und das Ergebnis der Formanpassung getrennt prüfen. Referenz- und Kontrollmessungen eines Kraterprofils können trotz verschiedener Radien auf demselben großen Dreieck liegen. Für die geometrische Gegenprobe auch die beteiligten Dreiecke und ihre Richtung um den Krater prüfen. Ein zusätzlicher Versuch, örtliche Rauigkeit über mehrere Glättungsskalen zu entfernen, erfasste eine konstruierte Rille. Dieser Versuch wurde verworfen. Messungen und Grenzen am Trike stehen im [Prüfbericht](TrikeValidation.md).

## Gefaltete Krater bei geschlossener Oberfläche (V2.14 R5)

Die sichtbare Markierung am vierfarbigen Trike umschloss eine stark gefaltete Kraterwand mit 341 verdeckten Faces. Der frühere Pinsel setzte am dort unterbrochenen Auswahlrand feste Punkte. Der tiefste Messstrahl blieb bei 0,08822 mm, obwohl andere Stellen flacher wurden. Erst die Identifikation der zusammenhängenden Kratertasche beim Markieren und ihr örtlicher Ersatz mit unveränderter Randnaht erreichten an diesem Strahl die geschätzte Schulterhöhe.

Eine scheinbar ähnliche Rinne enthält im untersuchten Nachbarring einen tatsächlichen Durchgang. Von außen ähnliche Schäden können topologisch grundverschieden sein. Für weitere Reparaturverfahren Originalkanten, Randschleifen, Oberflächenorientierung und Euler-Charakteristik des jeweiligen Ausschnitts bestimmen. Eine Gegenprobe an einer geschlossenen Nut mit Durchgang sowie feste Messstrahlen über die gesamte ursprüngliche Markierung unterscheiden gezielte Füllungen von unbeabsichtigter Formänderung. Die digitale Prüfung ermittelt die Abweichung zur lokalen Schätzung. Die historische unbeschädigte Modellgeometrie ist unbekannt. [Messungen und Grenzen](TrikeValidation.md)

## Kleine zusätzliche Füllstellen messen (Beta R6)

Am Vierfarben-Trike lag eine neu erkannte Mulde zwischen den 2.608 festen Vergleichsstrahlen. Für die zusätzliche Stelle die tatsächlichen alten und neuen Faces bestimmen und beide Oberflächen entlang derselben lokalen Normalen gegen zwei unveränderte Schulterbereiche messen. Die festen Messstrahlen über den gesamten Bügel ergänzen diese Detailmessung weiterhin. Ein erster Kandidat verringerte die Tiefe, erzeugte am Anschluss aber einen Winkel von 72,8° gegenüber zuvor 36,5°. Bei solchen flachen Füllungen lohnt sich der Erhalt der ursprünglichen Dreiecksverbindungen mit einer gemeinsamen Prüfung aller vorgeschlagenen Bewegungsschritte. [Prüfung am Trike](TrikeValidation.md)

## Vollmodellsuche auf beschädigten Oberflächen (Beta R7)

Eine lokale Reparaturmarkierung gibt einen Hinweis auf die Absicht des Nutzers. Bei der automatischen Suche auf allen Bauteilen fehlt dieser Hinweis. Zwei umlaufende Schulterprofile können auch über einer gewollten Bohrung oder feinen umlaufenden Fuge liegen. Am Vierfarben-Trike war bei zwei benachbarten Punkten am schwarzen Gehäuse über der Vordergabel eine Überschreitung der unabhängig geschätzten Schulterhöhe sichtbar. Im überarbeiteten Modell blieben beide Punkte unverändert. Die Tiefenprüfung eines vorhandenen Bodens, Gegenproben an geneigten Nuten und niedrig aufgelösten Kegelsenkungen sowie ein zweites Höhenprofil gehören deshalb zur Prüfung der automatischen Füllung. Modellweit ausgeführte Reparaturen an der früher manuell markierten Problemstelle gesondert messen. [Prüfergebnisse und Grenzen](TrikeValidation.md)

## Sichttreffer und vollständige Kratertasche getrennt prüfen (R7)

Für den Scheinwerferbügel wurden vier Mengen separat gemessen: die vom Pinsel tatsächlich getroffenen Originaldreiecke, das geometrisch vervollständigte Gebiet, die ersetzten Dreiecke und der Tiefengewinn am vorab festgelegten Messstrahl. Eine Tasche kann weitgehend verdeckt sein und trotzdem aus einem Außenstrich rekonstruiert werden. Ebenso kann die kameraunabhängige Vorauswahl bereits Punkte in dieser Tasche enthalten, während die anschließende Punktreparatur die gefaltete Innenwand beibehält. Zur Diagnose deshalb denselben Krater durch alle Bearbeitungsschritte verfolgen. [Messwerte und Grenzen](TrikeValidation.md)

## Verdeckte Taschen und einzeln geprüfte Nahtkanten

Am Trike mit 2.268.770 Dreiecken reduzierte der reine Gesamtmodell-Punktfüller R7 den tiefsten Messwert am Bügel nicht. Eine gefaltete Innenwand lässt sich über einen kurzen Kragen im Dreiecksgraphen lokalisieren. In R8 umfasst der automatisch rekonstruierte Teil der Bügelfläche alle 341 zuvor unabhängig dokumentierten Taschenfaces. Der digitale Nachweis vergleicht denselben Strahl vor und nach der Reparatur sowie die Restabweichung an weiteren 240 Strahlen.

Eine geschlossene orientierte Naht und gute durchschnittliche Winkel genügen für die Freigabe einer neu vernetzten Rundung nicht. Im verworfenen Lauf verschlechterte sich eine einzelne Naht von rund 5° auf 179°. Daraufhin wurde jede neue Nahtfacette mit dem früheren Innenface an derselben originalen Außenkante verglichen. Im geprüften Stand kamen an 460 Nahtkanten keine neuen Übergänge über 60° hinzu. Angrenzende echte Durchgänge sowie offene und unklare Fälle benötigen weiterhin eigene Belege. [Prüfung und Grenzen](TrikeValidation.md)

## R9 · Bei Erweiterung eines rekonstruierten Randes das vorherige Ergebnis mitmessen

Ein einzelner besserer Tiefenstrahl verbarg bei der ersten Rinnenerweiterung einen Rückgang auf einer zuvor gut rekonstruierten Teilfläche. Mit derselben Kamera und Beleuchtung trafen 7.427 Bildstrahlen im Vergleich zur R8-Oberfläche mehr als 0,002 mm tiefer. Nach Einbeziehen der vorigen Kappe als örtlicher Höhenreferenz blieben 27 solche Treffer bei 238.694 gemeinsamen Bildstrahlen. Der mittlere Rinnenstrahl verbesserte sich in beiden Versuchen um 0,02694 mm. Für vergleichbare Folgeänderungen daher Ausgangsmodell, bisher beste Reparatur und neuen Stand am selben Strahlenfeld vergleichen. Die Messung gilt für den geprüften Bildausschnitt. Auf einer weiteren Flanke blieb die vollständig rekonstruierbare Kontur ungeklärt. [Messwerte und Grenzen](TrikeValidation.md)

## R10 · Unterhöhlte Vorderlippe und geschützten Durchgang unterscheiden

Beim Verfüllen der zweiten Flanke am Trike verschwanden entlang zweier Blickstrahlen Luftabschnitte unter einer fast unveränderten Außenfläche. Ein einzelner Tiefenstrahl hätte sowohl auf einen verschlossenen Durchgang als auch auf eine gefüllte Kraterlippe hindeuten können. Die räumliche Zusammenhangsprüfung mit zwei Rasterweiten (0,0020 und 0,0012 mm) identifizierte eine nach außen mündende Unterhöhlung der beschädigten Vorderseite. Ihre Öffnung wurde zusätzlich durch einen kollisionsfreien Weg an den Originaldreiecken nachgewiesen. Der benachbarte Kanal bildete in beiden Auflösungen einen getrennten, weiterlaufenden Luftraum.

Für die Abnahme beide Wände des geschützten Kanals über die gesamte untersuchte Region erneut schneiden. Nur den Querschnitt an der tiefsten Stelle oder die Gesamtzahl der Löcher zu vergleichen, würde eine örtliche Verengung übersehen. Am Trike blieben beide Wandpositionen auf 39.444 Strahlen gleich. Die Unterscheidung gilt für den geprüften Ausschnitt und die dokumentierte räumliche Auflösung. [Realmodellprüfung](TrikeValidation.md)

## R11 · Den tatsächlich beanstandeten Ausschnitt messen

Auf der Nutzeransicht von R10 waren neben der erfolgreich geprüften Rinne weitere Vertiefungen sichtbar. Ein früher Versuch erhöhte die Zahl der Füllungen im Gesamtmodell, erreichte aber keinen der 817 tieferen Messstrahlen in dieser Ansicht um mehr als 0,002 mm. Erst die Auswertung über den ganzen Bügel zeigte, wie lokal der Gewinn war. Bei dicht benachbarten Kratern kann die Normale des tiefsten Punktes auf eine Wand zeigen. Versetzte Ansatzpunkte mit eigener Schulterprüfung erreichten weitere Bereiche.

Eine breite Anpassung hob die Oberfläche am dritten festen Strahl um knapp 0,01 mm über die unabhängige Referenz. Deshalb verbleibt ein Teil der berechneten Anhebung als Reserve. Bei künftigen Vergleichen auch den absoluten Abstand und den Überstand ausweisen. Ein auf null begrenzter Tiefenwert allein verdeckt zu hoch aufgefüllte Stellen. [Messverfahren und Grenzen](TrikeValidation.md)

## R12 · Die Wirkung am richtigen Ort messen

Der Offline-Pilot wirkte gut, die vom Nutzer gezeigten Vertiefungen blieben sichtbar. Der Vergleich am Original zeigte räumlich getrennte Messbereiche. Kein einziger der 1.715 bewegten Punkte gehört zu den 5.100 Flächen der erweiterten Nutzeransicht. Künftig vor dem Übertragen einer Erfolgsquote die räumliche Überschneidung am unveränderten Modell messen. Hohe Dreiecksqualität und viele bewegte Punkte können mit unveränderter Kratertiefe einhergehen.

Eine Verfolgung über angrenzende Schnitte darf ein Nachbarrohr nicht wegen eines ähnlichen Mittelpunkts auswählen. Der Vorschlag aus dem Claude-Review, das Band über die Kanten zu verfolgen und beide Ränder sowie die Eulerzahl zu prüfen, hat die synthetischen Kontrollen bestanden. Im realen Ausschnitt erreicht das Verfahren nur die Trefferdreiecke von 192 der 817 tiefen Messstrahlen. An einer seitlich offenen Vertiefung schneidet die vermeintliche Auffüllstrecke den nachgewiesenen Luftweg. Die pauschale Außenhülle reicht als Entscheidungskriterium nicht aus.

Frühe Varianten ohne vollständige Stützflächensperre oder mit mehr Verschlechterungen wurden verworfen. Unbewegliche Referenzflächen dürfen als Gegenwand dienen, wenn ihre drei Punkte unveränderlich bleiben. An bereits ersetzten Flächen muss zusätzlich der veränderte Raum berücksichtigt werden. [Prüfbelege und Grenzen](R12-ContourValidation.md)

## R12b · Schutz einer Gegenfläche über mehrere Vorschläge

Am Übergang zu einer Aufweitung kann die Folge vollständiger Ringe abbrechen, während Teile der Außenwand eindeutig verbunden bleiben. Ein einzelner Sollradius für die Fortsetzung würde die Krümmung mitmessen. Stattdessen die gemessenen Stützpaare in zwei Entfernungsbereichen getrennt auswerten. Ein glatter Krümmer dient als Gegenprobe.

Ein positiver Rückwandtest allein reicht bei mehreren Änderungen im selben Netz nicht aus. Die konkrete Fläche als Beleg aufbewahren. Bewegt sich einer ihrer Eckpunkte im selben Vorschlag, den gestützten Hub verwerfen. Nach Annahme auch spätere Hübe auf dieser Fläche sperren. Der Hinweis stammt aus der zweiten lesenden Prüfung durch Claude. Die zusätzlichen Sperren haben im lokalen Vorvergleich die Zahl weiterer Verschiebungen von 107 auf 74 reduziert. Die kleinere Zahl ist kein Maß für die Formtreue. Ausschlaggebend bleiben unabhängige Oberflächen- und Durchgangsmessungen am [Original](TrikeValidation.md).

## R12c · Boden und Mündung getrennt prüfen · 15.12.2026

Eine unregelmäßige Begrenzung allein belegt keinen Oberflächenschaden. Im synthetischen Test verschwand der flache Boden einer Sackmulde trotz geschützter Ränder. Die erste Korrektur übersah eine kleinere Variante, deren Bodendreiecke einander teilweise nur an einem Eckpunkt berührten. Die Prüfung der koplanaren Gesamtfläche im tiefen Teil der Mulde schützt beide Fälle. Das positive Gegenstück mit zerklüftetem Boden wird weiterhin gefüllt. Reproduzierbar mit `node --test tests/surface-basin-v214.test.cjs`. Die relativen Grenzwerte sind Heuristiken.

Eine zweite Fehlerquelle sind veraltete Stützflächen nach einer früheren Reparatur. Im Anschluss an den Claude-Review prüfen wir zusätzlich die unveränderten Messbelege und die tatsächlichen Endlagen. Ein vollständig eingeschlossenes kleines Teil kann jeder Schnittprüfung mit der Außenfläche entgehen. Deshalb prüft der Test auch einen Körper, der erst durch eine vorherige Bewegung zwischen Boden und Ersatz liegt. Der Neuaufbau unterbleibt dann.

Für die Bewertung zählt der Betrag der Abweichung zur geschätzten Rundung. Ein früher Versuch überfüllte einzelne Proben. Der Vergleich mit derselben Messreihe erfasst auch diese Verschlechterung. Eine kleinere mittlere Tiefe belegt für sich weder die Wiederherstellung des tiefsten Punkts noch durchgehend freie Luftwege.

## R13 · 15.12.2026 · Die Fläche zwischen Messstrahlen prüfen

Bei der digitalen Gegenprobe lag eine schmale Erhebung der Rückseite zwischen den Eckpunkt- und Schwerpunktstrahlen. Ein zulässiger Abtrag hätte nur 0,00001 mm Restwand gelassen. Die automatische Beulenprüfung schneidet jetzt benachbarte Dreiecke gegen das gesamte dreieckige Schutzvolumen. Sie verwirft den Eingriff auch bei einer separaten Objektgruppe direkt unter der neuen Fläche. Für eine ebene Kuppe entscheidet die Richtung des Höhenfehlers, während die äußere Normale unverändert bleibt. Beide Fehler sind durch reproduzierbare Gegenproben abgedeckt. Die Schutzweite ist lokal und relativ zur Geometrie. Aussagen zu tatsächlicher Festigkeit oder druckbaren Wandstärken folgen daraus nicht.

Beim zusätzlichen Auffüllen gefalteter Randbereiche am Trike verringerte eine Variante mehrere Abstände, hob andere Punkte jedoch über die angenäherte Rundung hinaus. Auch die begrenzte Variante überschritt an einer Stelle 0,002 mm Verschlechterung. Die zusätzliche radiale Prüfung bleibt auf Flächen ohne Rückfaltung beschränkt. Den absoluten Abstand in beide Richtungen prüfen und den Ausgangsstand als eigene Vergleichsbasis behalten.

## R14 · 15.12.2026 · Was eine scheinbare Bodenfläche belegt

Ein regelmäßig abgesenkter Boden auf einer Sattelfläche passierte die bisherige Prüfung gegen eine Ebene. Die Streuung seiner Abstände zur rekonstruierten Umgebung erkennt diesen Fall auch bei gekrümmtem Grund. Dasselbe synthetische Modell bleibt nach der Korrektur unverändert. Unregelmäßige Testmulden auf Ebene, Kuppel und Sattelfläche lassen sich weiterhin abflachen.

Ein freier Strahl durch die Dreiecksmitte belegt keinen freien Raum vor dem gesamten Dreieck. Aus der lesenden Prüfung mit Claude entstand eine Gegenprobe mit schmalem Hindernis. Die Prüfung des ganzen Dreiecksprismas weist den Eingriff zurück. Für mehrere Änderungen im selben Lauf muss der Platz auch nach der ersten Freigabe reserviert bleiben.

Beim stärkeren Nachfüllen am Trike vergrößerte sich der absolute Fehler an einer Stelle um rund 0,0027 mm. Eine begrenzte zweite Anhebung und konsequenter Schutz der Stützflächen erhalten einen kleineren, gemessenen Fortschritt. Die maximalen Abweichungen separat ausweisen. Die bloße Anzahl verbesserter Proben beweist keine vollständige Wiederherstellung. [Abnahme](TrikeValidation.md)

## R15 · 15.12.2026 · Die kleinste sichere Öffnung prüfen

Eine passende Außenkontur allein genügt bei gefalteten Taschen nicht. Eine erste Variante bezog ein flaches Nachbardreieck aus dem geschützten Durchgang ein. Bei der engeren Grenze bleiben flache Randfacetten im Bestand, anschließend muss der vollständige Nachweis für die kleinere Tasche erneut gelingen. Am Referenzmodell blieben damit 228 überwachte Dreiecke und beide Kanalausgänge unverändert. Die Schnitte belegen zwei tatsächliche Füllungen am Bügel. Für die tiefste Reststelle liegt kein sicherer Verschluss vor.

Die isolierte Stufe ersetzte 202 Dreiecke durch 246. Der vollständige Browserlauf bearbeitete zusätzlich eine bereits früher untersuchte Mulde mit 25 alten und 45 neuen Dreiecken. Der größere Bereich für die Nachbarschaftsprüfung ist auch für vorangehende Stufen sichtbar. Deshalb immer den gesamten Browserlauf gegen die letzte Version prüfen, auch bei bitgleichen Ergebnissen der neuen Einzelstufe. [Prüfprotokoll](RepairValidation.md)

## R16 · Größenfilter an der tatsächlichen Mündung

Eine auf zwei Nachkommastellen gerundete Anzeige kann zwei Öffnungen beiderseits einer Grenze gleich aussehen lassen. Für die geometrische Freigabe den Abstand am endgültigen festen Rand ungerundet in Millimeter umrechnen. Im synthetischen Test um 1,00 mm entscheidet der Filter auf den beiden Seiten der Grenze unterschiedlich. Beim Vergleichen von Reglerstellungen dasselbe Ausgangsmodell verwenden, weil ein zweiter Lauf auf einem schon reparierten Modell die Menge der Kandidaten verändert.

## R17 · Reservierungen bis zum Abschluss der Reparatur erhalten

Beim frühen Weglassen einer einzelnen Rinnenfläche stieg die Zahl der verschobenen Punkte im Trike-Test von 8.033 auf 8.035. Eine engere Auswahl hatte damit weitere Änderungen ausgelöst. Die gesamte akzeptierte Geometrie bleibt jetzt während der Folgeprüfungen reserviert. Erst bei der Ausgabe werden die ausgeschlossenen Ersatzflächen samt zugehörigen Kinddreiecken entfernt. Im erneuten Lauf bis 0,10 mm waren die Punkt-IDs und Koordinaten bytegleich zum Vollbereich. Eine nachträgliche Konturanpassung gab in der Gegenprobe mit umgekehrtem Bereich noch sechs andere Quellflächen frei. Der Ausschluss muss auch auf nachfolgende Ersatzflächen vererbt werden. Für mehrstufige Filter die tatsächlichen Änderungsmengen prüfen. Eine kleinere Gesamtzahl an Dreiecken allein genügt nicht.

## R18 · Resttiefe auf noch unbearbeiteten Flächen prüfen

Im Vierfarbenmodell lagen die 40 verbliebenen Messpunkte über 0,05 mm auf unveränderten Quellflächen. Eine stärkere Verschiebung der bereits ersetzten Punkte konnte sie nicht erreichen. Zwei benachbarte koplanare Dreiecke am oberen Rand können bei einer rückgefalteten Mulde wie ein ebener Boden aussehen. Deshalb zusätzlich den tieferen Teil prüfen und einen wirklich ebenen Boden als Gegenprobe behalten.

Bei der ersten digitalen Anpassung lag ein Messpunkt rund 0,007 mm über der lokalen Referenz. Eine aus der Randstreuung bestimmte Höhenreserve verringerte dort den absoluten Restabstand auf rund 0,0003 mm. Der Test erfasst auch Überhöhungen. Geringe Teilhöhen können an einer Hinterschneidung unzulässig sein, obwohl eine höhere Kappe passt. Jeden angeforderten Zwischenstand auf Fläche, Anschluss und Kollision prüfen. Grenzen und Gegenbeispiele stehen in [TrikeValidation.md](TrikeValidation.md).

## R19 · Getrennte Wände am gemeinsamen Punkt

Beim Trike führte die Suche über alle Dreiecke eines Eckpunkts aus einer tiefen Tasche in eine zweite Wand. Eine dichtere Abtastung allein kann diesen Unterschied verdecken. Zwei vollständige, kantenweise getrennte Fächer am selben Punkt sind einzeln zu verfolgen. Die feste Seite muss unabhängig über die Außenwand erreichbar sein. Am geprüften Bügel blieben die sieben Dreiecke der beiden benachbarten Fächer erhalten. Zwei Messstellen derselben Tasche liegen jetzt unter 0,01 mm Resttiefe.

Eine pauschal abgesenkte Füllung bewahrte den schrägen Rand nicht hinreichend. Das Abstützen einzelner neuer Punkte auf der gemessenen Flanke reduziert den Überstand. Dabei kann in der Mitte etwas Tiefe zurückbleiben. Deshalb beide Randwerte, den ursprünglichen Überstand und die Mitte mit identischen Strahlen prüfen. [Digitaler Vergleich und Grenzen](TrikeValidation.md)

## R20 · Lokale Rückwand und Zugang von außen getrennt prüfen

Eine eingedrückte Außenflanke und eine Falte tief im Material können dieselben lokalen Kriterien erfüllen. Beim ersten Trike-Lauf blieben alle 39.444 Wandpaare des festen Luftwegs gleich, obwohl sich an einer zweiten Messstation drei von 65 Strahlen weiter innen änderten. Die Prüfung aller Materialübergänge erfasste den Unterschied. Zwei benachbarte freie Blickrichtungen aus dem lokalen Dreiecksfächer vor und nach der Bewegung schlossen diesen Fall aus. Im zweiten Lauf stimmten wieder alle 65 Übergangsfolgen je Station. Der Abstand zum ersten Ausgangsstrahl sank geringfügig, der Luftweg blieb frei. Die Sichtprüfung ist eine konservative Stichprobe und keine Erkennung der Konstruktionsabsicht. [Referenzlauf](TrikeValidation.md)

## R21 · Intakte Gegenseite als Gegenprobe

Die erste beidseitige Profilkorrektur senkte am einseitig eingedrückten Testoval 147 Punkte ab. Alle 152 zusätzlichen Verschiebungen vergrößerten dort den Abstand zur bekannten Sollform. Eine gut passende mittlere Kurve allein konnte die gesunde Gegenseite der Delle nicht zuverlässig schützen. Deshalb die Radialabweichung zusätzlich mit den unmittelbaren Nachbarn interpolieren. Für Abtrag eine lokale Spitze in beiden Längsrichtungen verlangen. Am gleichen Testoval blieb danach der zusätzliche Abtrag aus. Auf der Variante mit beidseitiger Rauheit gab es weiterhin Korrekturen in beiden Richtungen zur bekannten Referenz.

Ein erweiterter Suchbereich erfasste bei einer separaten Probe fünf Dreiecke des benachbarten Trike-Kanals. Diese Erweiterung wurde verworfen. Der volle Lauf bei unverändertem engeren Bereich bewahrte die geprüften Kanalwände, erreichte aber die tiefsten Stellen nicht. Diese Grenze steht neben den Winkel- und Tiefenergebnissen in der [Trike-Prüfung](TrikeValidation.md). Die freie Flächenkorrektur, der Abtrag und der topologische Verschluss brauchen jeweils eigene Gegenproben. Eine Gesamtzahl geänderter Punkte belegt keine lokalisierte Verbesserung.

## R22 · Innenkanal und freier Durchgang getrennt kontrollieren

Am Trike waren zwei Prüfkriterien zunächst gegensätzlich. Der frühere Vergleich der beiden Kanalwände verlangt an 39.444 Stellen Luft. Nach Nutzerklärung vom 15.12.2026 soll der feine Kanal **im** Schaft gefüllt werden. Der freie Durchgang **neben** dem Schaft bleibt geschützt. Den alten Wandvergleich als Beleg erhalten. Zusätzlich den Materialzustand an den ursprünglichen Luftproben und die Folge der Materialwechsel in umlaufenden Schnitten kontrollieren. Für den Nachbardurchgang die ursprünglichen Flächen, einen zusammenhängenden Luftweg und beide Ausgänge gesondert vergleichen.

Die erste kurze Rekonstruktion hat gleichzeitig die Reparatur einer Mulde am Anschluss verhindert. Ein achsparalleler Schutzkasten reservierte am schrägen Bauteil zu viel Fläche. Den Querschnitt bis zu geprüften Enden verfolgen, die Sperre mit den tatsächlichen Schnittebenen begrenzen und anschließend die Anschlussfragmente mit der übrigen Reparatur auf Berührung prüfen. Im ersten Entwurf blieben 52 von 8.786 Messwerten tiefer als 0,05 mm, nach der Korrektur bei voller Stärke 33. Der Maximalfehler am Ansatz blieb unverändert. [Prüfung und Grenzen](TrikeValidation.md)

## R22a · Vorreparatur als eigener Testfall

Die Tiefenreparatur änderte die geschätzte Achsrichtung am selben Startdreieck geringfügig. Eine Schnittebene traf daraufhin die Spitze einer Falte als zusätzliche positive Kontur. R22 beendete die Suche vor den Poren. Bei der kurzen Strecke blieben alle vier Anschlussversuche ohne die erforderlichen inneren Verbindungen. Höhere Glättungsstärke hilft dabei nicht.

Markierungsfreie Reparaturen auch auf einem exportierten Zwischenstand testen. Bei einer streifenden Ebene zuerst die lokale Verbindung und beide benachbarten Schnitte belegen, dann die Achse unabhängig neu schätzen und alle Prüfungen wiederholen. Auf dem untersuchten Schaft sank die Zahl der Schnitte mit zusätzlichen Materialübergängen von 48 auf null. Die Grenzwerte sind Heuristiken. [Messungen und Grenzen](TrikeValidation.md)

## R23 · Innenwand und Mulde unterscheiden

Am Trike verschob ein erster Versuch zwei Punkte an sieben Dreiecken der erweiterten Durchgangsprüfung. Eine positive Abweichung zur Nachbarschaft reicht als Füllkriterium nicht aus. Auch die einem Hohlraum zugewandte Wand ist konkav. Die Korrektur jetzt auf die belegte Verbreiterung außerhalb des Halses beschränken, die eigene zusammenhängende Umgebung zur Höhenbestimmung verwenden und die Normalrichtung auf Gegenwände im ganzen lokalen Prüfnetz prüfen. Ein früher abgebrochener Strahl ließ eine weiter entfernte Bohrungswand unberücksichtigt.

Im Original blieben danach 228 von 228 kontrollierten Dreiecken unverändert. Weniger schroffe Kanten und flachere kleine Dellen traten zugleich mit 33 unveränderten tiefen Bildproben auf. Anzahl bewegter Punkte und mittlere Glättung ersetzen daher keine Tiefenmessung oder Prüfung eines durchgehenden Luftwegs. Die Grenzwerte sind dimensionslose Suchparameter des Viewers. Sie sind keine Fertigungsmaße. [Digitale Messung](TrikeValidation.md).

## R24 · 16.12.2026 · Zwei Dreiecksfächer an einem gemeinsamen Punkt

Bei der Kontrolle am vierfarbigen Trike ließ sich eine Sackmulde einzeln schließen. In der Gesamtmodellreparatur blieb die Resttiefe bei 0,09571 mm. Der vorherige Ersatz einer Nachbarmulde hatte zwei punktweise Berührungen wie dauerhaft benötigte Gegenwände gesperrt. Sieben Dreiecke waren betroffen. Ein gemeinsamer Punkt genügt weder als Beleg für einen offenen Luftweg noch für eine zusammenhängende Wand.

Die beiden geschlossenen Dreiecksfächer getrennt verfolgen. Messstrahlen und Randstützen haben Vorrang. Erst wenn die erste Seite vollständig ersetzt wurde, der Berührpunkt entfällt und sich die neuen Flächen nicht schneiden, die zweite Seite neu bewerten. Der digitale Test ergibt 0,03248 mm Resttiefe. Ein anderer Defekt wurde erst im neu zusammengesetzten Netz der Endnaht erkennbar. Dort sank die Resttiefe von 0,07022 auf 0,02852 mm. Die Öffnungen an drei nachgewiesenen Luftwegen blieben frei. Die beiden aufgelösten Punktkontakte erklären eine Änderung der Eulerzahl um zwei über den Vollkörperanteil hinaus. Das ist keine allgemeine Toleranz für Topologieänderungen. [Messung](TrikeValidation.md)

## R25 · Nuten von Dellen trennen

Ein Gitter mit gleich gerichteten Diagonalen lieferte unter einer geraden Nut scheinbar zweidimensionale Stützung. Die erste Fassung hob auf einer geschlossenen Prüfplatte drei Punkte des Nutbodens an. Der Punktabstand allein sagt zu wenig über die Form aus. Die Streuung der projizierten Flächensteigungen, radiale Steigungen und ein tiefer Weg bis in den zweiten Ring schützen im geprüften Fall Nut, Nutende, Kreuzung und Kegelsitz. Die asymmetrische Delle wird weiterhin angehoben. Beleg in `tests/surface-fair-v214.test.cjs`. Eine weniger kantige Oberfläche kann dabei unveränderte tiefe Reststellen haben. Beide Größen getrennt messen. Kein allgemeiner Nachweis der konstruktiven Absicht.

## R26 · 16.12.2026 · Ränder erhalten und die Tiefe separat prüfen

Ein bereits verschobener Punkt am Rand einer tiefen Tasche kann einen sicheren Verschluss verhindern, wenn seine gesamte Umgebung pauschal gesperrt wird. Im vierfarbigen Trike ließ sich die Mündung am aktuellen Netz prüfen und ihr Rand unverändert übernehmen. Rückwände und auch die weiter außen zur Formerkennung gelesenen Dreiecke müssen über alle nachfolgenden Eingriffe hinweg gültig bleiben.

Eine der beiden zusätzlich gefüllten Taschen lag zwischen den festen Messstrahlen. Für die Abnahme sind deshalb auch Schnitte durch die tiefsten Innenpunkte und ein Vergleich der Randwinkel wichtig. Umgekehrt sind hohe Tiefenmesswerte neben einem Durchgang kein Beweis für fehlendes Material. [Messverfahren und Grenzen](TrikeValidation.md)

## 17.12.2026 · Freigabe eines 3D-Modells

Beim Teilen einer Slicerdatei können Einstellungen, Notizen und Vorschaubilder mit übertragen werden. Die Bibliothek erstellt vor dem bewussten Upload beide Downloads aus der eingelesenen Geometrie neu. Dabei können herstellerspezifische Farben oder Texturen fehlen. Originale behalten. Die Sichtbarkeit erst nach Abgleich der vollständigen Blockliste erlauben und bei jedem Abruf erneut prüfen. Ein lokal geprüfter Transfer über mehrere Blöcke war bytegleich. Widerruf sperrt neue Anfragen, bereits geladene Kopien bleiben erhalten. [Tests](PhaseLog.md)

Ergänzung zur Bibliothek v2. Eine Einzelfreigabe schützt die restliche Galerie nicht. Für ein gemeinsames Passwort muss jeder Abruf noch vor der Modellabfrage eine gültige Gastanmeldung oder die Eigentümerberechtigung prüfen. Im lokalen Test blieb auch ein zuvor funktionierender kopierter Direktlink nach der Abmeldung gesperrt.
