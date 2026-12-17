# Unabhängige Prüfung zu V2.14

## Claude Code am 10.12.2026

Claude Code 2.1.317 war lokal vorhanden. Nach der vom Nutzer abgeschlossenen Anmeldung bestätigten Statusabfrage und technische Antwort die Verbindung. Die CLI arbeitete im Ausgabemodus ohne Werkzeuge, ohne Sitzungswiederaufnahme und ohne zusätzliche MCP-Server. Der Review erhielt ausgewählte JavaScript-Quellen. Private Modellgeometrie und Bilder blieben lokal.

Die Einstiegsfrage betraf den unveränderlichen Rand einer ausgewählten Fläche. Claude benannte den gesamten Vertexfächer und die paarweise Teilung einer gemeinsamen Kante. Die Prüfungen vergleichen Koordinaten außerhalb der Auswahl, Kanteninzidenz und Orientierung. Indexnummern werden nach einem Topologiewechsel neu vergeben. Die Unverändertheit außerhalb der Zone bezieht sich auf Geometrie und Farben.

Ein umfassenderer Review-Aufruf endete am gesetzten Kostenlimit ohne verwertbare Antwort. Eine zweite, auf Sicherung und Modellwechsel begrenzte Anfrage an Sonnet lieferte zwei Hinweise.

| Hinweis | Entscheidung und Kontrolle |
| --- | --- |
| Nach erfolgreicher Vorher-Sicherung und anschließendem Fehler können dauerhaft gespeicherte Stände ohne erkennbaren Bezug zurückbleiben. | Vollständigen Vorher-Stand unter eigenem Namen sichern. Nach einem späteren Fehler die Liste der Sicherungen auffrischen und den Namen anzeigen. Die Kopie bleibt für den Nutzer erreichbar. Je eine fehlgeschlagene Vorher- und Nachher-Schreiboperation im Browser nachgestellt. |
| Ein Fehler in der Anzeige nach dem Modellwechsel kann eine Rückladung erfordern. Auch die Rückladung kann fehlschlagen. | Bei fehlgeschlagener Anzeige den vollständig erfassten Vorher-Stand laden. Schlägt auch das fehl, die Arbeitsansicht leeren und auf die benannte Sicherung verweisen. Die vorgeschlagene konkrete Ursache „geworfener Fehler aus refreshBackupList“ trifft hier nicht zu, weil die Funktion ihre asynchronen Fehler selbst behandelt. Der doppelte GPU-Fehler bleibt ein eigener Fehlerpfad. |

Für den später entwickelten Rohrmantel prüfte Claude die Naht- und Schnittvalidierung in einer eigenen Leserunde. Die Ausnahme für einen bereits im Bestand vorhandenen Schnitt war bei zwei abgeschnittenen Randdreiecken zu weit gefasst. Dieselbe oder eine rechtmäßig benachbarte Quellfläche darf keine neu entstandene Überlappung rechtfertigen. Die Korrektur erhält diese Abgrenzung. Den zweiten, bedingten Hinweis auf einen gerundeten Koordinatenschlüssel haben wir am vollständigen Code überprüft. Die Nahtidentität nutzt bereits die exakten ausgegebenen Float32-Koordinaten.

## Unabhängiger Codex-Review

Ein zweiter Entwickler prüfte die UI und Sicherung, ein weiterer die Neuvernetzung. Während der Worker-Rechnung waren Schutzparameter änderbar. Sie sind jetzt während der Berechnung gesperrt. Ein Werkzeugwechsel räumt die Reparaturvorschau auf. Die erste Markierung bereitet die Lesedaten vor und die Worker-Terminierung verwirft veraltete Antworten. Ein neu gespeicherter, vollständiger Vorher-Stand macht die Wiederherstellung unabhängig von einem möglicherweise in einem anderen Tab gelöschten früheren Datensatz.

Beim Rohrmantel prüft ein weiterer Regressionstest eine getrennte Strebenspitze, die ein Ersatzdreieck mittig berührt. Das ursprüngliche Schnittprädikat ließ die punktförmige Berührung zu. Mit der gemeinsamen Kontaktprüfung wird der Vorschlag abgelehnt. Die neu berechneten Koordinaten, Farbeltern und ersetzten Dreiecke am geprüften Lenker blieben bitgleich.

Zwei disjunkte Face-Paare konnten dieselbe neue Diagonale erzeugen. Das lieferte eine vierfach inzidente Kante. Die Neuvernetzung führt jetzt eine Menge vorgeschlagener Diagonalen. Außerdem wurde eine isolierte Spitze nachgestellt, die eine neue Lochkappe von unten berührt. Die Kontaktprüfung berücksichtigt solche Berührungen. Beide Fälle stehen im [Regressionstest](../tests/surface-remesh-v214.test.cjs).

Ein separater Test prüfte nach dem Neuaufbau eines Rohrmantels die geometriegebundene Auswahl auf der sichtbaren und der verdeckten Seite. Ein anderer Prüfer wertete Querschnitte, Kanten am Anschluss und renderbare Projektstände am echten Modell aus. Die erste Tiefenverbesserung mit steileren Facetten wurde verworfen. Nach dem Wechsel zur Neuvernetzung fiel unabhängig eine Durchmesserabweichung bis 0,05795 mm auf. Der ergänzte Querschnittsschutz senkte diese auf höchstens 0,00724 mm in denselben 13 Messschnitten. [Trike-Prüfung](TrikeValidation.md)

## Leserückfragen zum Füllpinsel (Beta R2)

Zwei begrenzte CLI-Runden mit Claude Code, ohne Werkzeugfreigabe. Die erste betraf die Frage, ob man aus einer einseitigen Rohrmarkierung einen ganzen Sollumfang ableiten kann. Claude wies auf Innenbohrungen, doppelt geschnittene Bögen und uneindeutige Wandseiten hin. Beim echten Bügel lieferten nur vier von 73 untersuchten Schnitten unabhängige Formstützung. Der Füllpinsel extrapoliert hier keinen Umfang.

In der zweiten Runde fiel auf, dass zwei getrennte Ringe beide auf einer absichtlichen Mulde liegen können. Den Fehler auf einem gekrümmten Testrohr mit breiter Innenmulde reproduziert. Durch Beschränkung auf den Auswahlsaum allein ließe sich die gesunde Form innerhalb einer größeren Markierung nicht beurteilen. Stattdessen verlangt der Füllpinsel zusätzliche Evidenz im unmittelbaren Nachbarring des Bodens. Der Regressionstest enthält die beabsichtigte Innenmulde, zwei künstliche Krater und einen Vergleich ganz ohne Schäden. Anhand der Geometrie allein bleibt die Absicht hinter einer scharf eingeprägten, kraterförmigen Delle offen. [Regressionstest](../tests/surface-fit-v214.test.cjs) · [Realmodellprüfung](TrikeValidation.md)

## Direktübernahme und Wiederherstellung (Beta R3)

Claude Code prüfte lesend den Wechsel zwischen Berechnung und Sicherung. Der vorhandene Undo-Handler prüft die Freigabe und behandelt Sicherungsfehler. Der einfache Button prüft zusätzlich die laufende Reparatur und übernimmt die tatsächliche Rückmeldung, wenn die Wiederherstellung ausgeführt wurde. Ändert sich nach dem Schreiben der Vorher-Sicherung der Modellstand, führt die Sicherungsliste beim betroffenen Stand einen Hinweis mit Namen. Eine fehlgeschlagene Übernahme lässt sich im Browser mit derselben Auswahl wiederholen. Die echte Rückkehr zum unveränderten Vierfarbenmodell wurde unabhängig kontrolliert. [Prüfung](RepairValidation.md)

## Breite Pinselmarkierungen am Scheinwerferbügel (R4, 11.12.2026)

Claude Code prüfte lesend den Füllpfad anhand des Quelltexts. Als mögliche Ursachen nannte Claude einen zu früh akzeptierten Gesamtfit oder widersprüchliche lokale Ziele. An zwei fotoähnlichen breiten Markierungen am Vollmodell verwarf R3 bereits den Gesamtfit. Pro Maske fand der lokale Prüfschritt jeweils zwei Referenzen, aus denen kein anhebbarer Punkt hervorging. Der Winkeltest löste in beiden Fällen nicht aus. Ein pauschaler Vorrang des lokalen Schätzers oder eine Freigabe widersprüchlicher Ziele wäre durch diese Reproduktion unbegründet. Aus dem Review übernommen wurde die Gegenprobe an absichtlich konkaven Formen.

In der zweiten Leserunde wies Claude auf gemeinsame Quelldreiecke zwischen Anpassung und Gegenprobe sowie auf eine mögliche Verwechslung mit konstruierten Nuten und Senkungen hin. Die mittlere radiale Gegenprobe eines Querprofils muss nun auf anderen Dreiecken liegen. Ein gemeinsamer Fächer um einen einzigen Pol zählt nicht als unabhängige Bestätigung. Benachbarte Dreiecke dürfen für die stetige Flächeninterpolation einzelne Ecken teilen. Eine eigens konstruierte V-Nut reproduzierte den Fehlvorschlag. Die Korrektur schützt gleichartig fortlaufende Kanten an den Nutflanken. Die Regression prüft die V-Nut, eine gerundete Nut, eine konische Senkung mit Durchgang und drei schmale reparierbare Krater.

## Auswahl und Rekonstruktion einer gefalteten Kraterwand (R5)

Zwei begrenzte Leserunden mit der angemeldeten lokalen Claude-Code-CLI. Die erste betraf Sollquerschnitte mit variabler Rundung, die Unabhängigkeit der Radiusmessung und die Eignung von Punktprojektionen bei Hinterschneidungen. Messschnitte im Original zeigen am Scheinwerfer einen Übergang vom ovalen Schaft zum breiten Anschluss. Die Implementierung schätzt die Kraterschulter lokal. Ein gemeinsamer Rohrdurchmesser über die ganze Markierung ist an diesem Übergang ungeeignet.

Im zweiten Review ließ sich Claudes Beispiel eines gezackten Vorsprungs auf einer gekrümmten Wand synthetisch reproduzieren. Die Auswahl verlangt jetzt zusätzlich eine nach innen gerichtete Vertiefung gegenüber der zugehörigen Schulter. Die gespiegelte Vertiefung bleibt auswählbar. Aus dem Hinweis zum Abstand zwischen den Prüfstellen entstand der Test mit gedrehter Diagonale und eine adaptive Prüfung der gesamten Fläche. Die Hinweise zur verunreinigten Referenz führten zu einer Gegenprobe, die jeweils einen zusammenhängenden Schulterquadranten vollständig aus der Anpassung entfernt. Der Worker liest angrenzende gesunde Flächen über die Original-Kantenverbindungen. Der Auswahlsaum begrenzt die Änderungen.

Unabhängige Codex-Prüfer haben die Auswahl anhand tatsächlicher GPU-Treffer, den zuvor gefalteten Krater, die Nahtwinkel, zehn Querschnitte, die unveränderten Außenflächen, den regulären Vierfarbenexport und die Wiederherstellung am vollständigen Modell geprüft. Ein zusätzlicher Test erfasst ein winziges getrenntes Teil ganz innerhalb des von Alt- und Ersatzfläche umschlossenen Raumes. [Prüfung am Trike](TrikeValidation.md)

## Erweiterte Empfindlichkeit (Beta R6)

Die angemeldete lokale Claude-Code-CLI empfahl für die obere Reglerhälfte den Vergleich mit identischer Eingabemaske, den Erhalt bereits erkannter Mulden und eine Gegenprobe mit quantisiertem Rauschen. Der Test für den Punkt-Füllpfad verwendet deshalb zwei getrennte flache Mulden, einen tiefen Referenzkrater, einen einzelnen tiefen Ausreißer und eine verrauschte Ebene. Die älteren Schwellen für 0 bis 100 % bleiben im bisherigen Rechenpfad. [Regression](../tests/surface-fit-v214.test.cjs)

Im zweiten Lesereview beschrieb Claude einen einzelnen abgesunkenen Eckpunkt, der im zusätzlichen Rundungspfad als kleine Mulde erscheinen konnte. Die Gegenprobe reproduzierte den Befund. Der Rundungspfad verlangt nun mehrere abgesunkene Punkte mit unterschiedlichen Richtungen. Quantisierte Einzelabweichungen von 0,020, 0,025 und 0,035 mm bleiben liegen. Eine zusammenhängende flache Mulde wird weiter erkannt. Der unabhängige Abgleich am vollständigen Modell prüfte die Kompatibilität der bisherigen Reglerhälfte und die tatsächlichen zusätzlichen Vertiefungen im Browser. [Rundungstests](../tests/surface-round-v214.test.cjs) · [Realmodell](TrikeValidation.md)

## Gesamtmodell und höherer Reglerbereich (Beta R7)

In der ersten Leserunde empfahl die lokale Claude-Code-CLI eine getrennte Gegenprobe an einer konstruierten Öffnung sowie den Vergleich aller Vertex-Vorkommen und beider Farben an einer Naht. Auf den Hinweis zum Kandidatenbudget wurde beim Trike die Zahl der zuerst untersuchten geometrischen Kandidaten der Zahl der tatsächlich im Detail geprüften gegenübergestellt. Ein erster Durchlauf prüfte 16.000 von 98.399 Kandidaten im Detail. Diese Hauptspeichergrenze erwies sich bei der gemessenen Laufzeit als zu restriktiv.

In der zweiten Leserunde schlug Claude eine niedrig aufgelöste Kegelsenkung sowie schmale V-Nuten in drei Richtungen als Gegenproben vor. Eine geschlossene Bohrungsgeometrie erzeugte im ersten Entwurf 16 Vorschläge, die Kegelsenkung 17. Der überarbeitete Kern prüft die geometrische Abdeckung des Kraterbodens, durchlaufende Kerben und gleichmäßig geneigte Kegelfächer. Die beiden Öffnungen sowie 40°-Nuten in drei Orientierungen blieben in den anschließenden Tests vollständig erhalten. Die unabhängige Code- und Modellprüfung verglich zusätzlich die gesicherten Browserdaten mit den Originalfarben und prüfte Kontakt, Nahtwinkel sowie Außenmaße. [Gegenproben](../tests/surface-auto-v214.test.cjs) · [Originalmodell](TrikeValidation.md)

## Verdeckte Krater am Scheinwerferbügel · R7

Auf die Nutzerfrage zur unsichtbaren Taschenwand empfahl Claude Code im lokalen Lesemodus, die vorhandene lokale Ersatzfläche mit festem Anschluss über eine geometrische Taschensuche zu erschließen. Als Startpunkte schlug Claude kurze Strahlen in Normalenrichtung vor. Das tatsächliche Originalnetz ergab bei 0,20 mm Strahllänge auf 319 von 341 Dreiecken der bekannten Tasche einen zweiten, nicht inzidenten Treffer. In den unmittelbar angrenzenden drei Ringen lieferten auch 4 von 57 Dreiecken einen Treffer. Der Test begann jeweils im Flächenschwerpunkt und übersprang Dreiecke mit gemeinsamem Eckpunkt. Die reguläre 300-%-Vorauswahl enthält im Vollmodell 98.399 Punkte, davon 22 auf der vermessenen Tasche.

Das Ergebnis stützt Strahlen als Suchhinweis. Vor einem tatsächlichen Ersatz sind ein umlaufender tragfähiger Rand, die Zuordnung zum selben Bauteil, eine plausibel geschlossene Tasche sowie eine unabhängig bestätigte gekrümmte Sollfläche zu prüfen. Eine topologische Scheibe allein unterscheidet einen Schaden nicht von einer gewollten Blindbohrung. Die 0,20 mm gehören zum Versuch am Trike. Eine allgemeine Einstellung müsste den Maßstab aus der lokalen Geometrie ableiten. Die Strahlprobe führt keine Reparatur aus. [Prüfung am Modell](TrikeValidation.md)

## R8 · Automatische Suche nach verdeckten Kratertaschen

Zwei lesende CLI-Runden mit angemeldetem Claude Code 2.1.341, ohne Werkzeuge oder Schreibzugriff. In Runde eins empfahl Claude einen lokalen Kragen um eine rückgefaltete Fläche, unabhängige Schulteranpassung und getrennte Prüfungen für Rückwand, Durchgänge, Bohrungen und Nachbarteile. Der implementierte Minimum-Cut bestimmt mögliche Kragen aus der Geometrie im Dreiecksgraphen. Einfache Scheibentopologie allein reicht als Beleg für eine Reparatur nicht aus.

Beim Lesen der Implementierung fand Claude unter anderem fehlende Meldungen über erschöpfte Prüfbudgets und die Gefahr unbeschränkter Kandidatenspeicherung bei stark verrauschten Netzen. Der endgültige Finder begrenzt Kandidaten räumlich und zeitlich über Operationsbudgets. Die UI weist auf übersprungene Prüfungen hin. Das Trike erreichte einzelne lokale Budgets. Zur möglichen Abhängigkeit von den 14 Suchrichtungen wurde außerdem das gesamte Referenznetz um drei Achsen gedreht und erneut ohne Vorgabe des Bügels untersucht. Randhöhe, Naht und Farben werden für jede tatsächlich übernommene Kappe erneut geprüft.

Die unabhängige digitale Abnahme meldete einen Fehler, den der erste Code-Review nicht ergeben hatte. Einige Außenkanten waren trotz geschlossener Naht und kollisionsfreiem Ergebnis stark geknickt. Der Einzelnachweis je alter und neuer Kante wurde in die Kandidatenauswahl aufgenommen und am Original erneut geprüft. [Winkel, Kratertiefen und begrenzte Aussage zur ursprünglichen Form](TrikeValidation.md)

Bei der von Claude angeregten Rotation des vollständigen Trikes um 17°, 23° und 31° entlang der drei Achsen gab die automatische Suche bei 300 % 157 Kandidaten aus. Ein daraus validierter Ersatz enthielt wieder alle 341 Referenzfaces. Dies ist ein zusätzlicher Orientierungstest. Vollständige Rotationsinvarianz ist offen.

## R9 · Rinnenflanken und Werkzeugstärken

Claude Code 2.1.341 wurde angemeldet und in zwei begrenzten, rein lesenden CLI-Runden ohne Werkzeuge befragt. Für die Flanke empfahl Claude zwei unabhängige gesunde Schulterbereiche, den Erhalt echter Durchgänge und vier getrennte Werkzeugstärken. Diese Anforderungen wurden anhand der tatsächlich gespeicherten Oberfläche getestet.

Der anschließende Code-Review fand drei konkrete Wechselwirkungen. Eine breitere Rinnenkappe konnte eine bereits zulässige zweite Kappe verdrängen. Beim Zuschalten eines manuellen Zusatzwerkzeugs konnten bereits validierte Basispunkte herausfallen. Bei verschiedenen Objektgruppen fehlte der erweiterte Wandabstand über das Bewegungsende hinaus. Die Integration reserviert nun die Basiskappen vor jeder Erweiterung, erhält geprüfte Primärverschiebungen und berücksichtigt bei Glättung und Abtrag auch den längeren Prüfraum zwischen Objektgruppen. Die Frage, ob ein BVH-Treffer fälschlich das Prüfbudget beendet, wurde am Rückgabepfad geprüft. Ein regulärer früher Treffer gibt `true` zurück, ein erschöpftes Budget `false`. [Referenzmodell](TrikeValidation.md) · [Regressionen](RepairValidation.md)

## R10 · Gegenflanke und Durchgang

Claude Code 2.1.341 wurde angemeldet und in zwei lesenden CLI-Runden ohne Werkzeuge befragt. Für die geometrische Unterscheidung empfahl Claude lokale Rohrkoordinaten, anliegende gesunde Querschnitte und eine Kontrolle des freien Lumens am fertigen Netz. Die Implementierung nutzt für die wechselnde Form der Flanke zwei unabhängige lokale Schulteranpassungen. Die Nachprüfung erfasst tatsächlich zusammenhängende Lufträume und vergleicht deren beide Begrenzungsflächen.

Im zweiten Review wies Claude darauf hin, dass zwei einzeln zulässige Flächen einander Rückwandbelege entziehen oder zusammen einen sehr engen Spalt verengen können. Der endgültige Worker protokolliert die wirklich benutzten Stützfaces und prüft konkurrierende ursprüngliche und neue Bewegungsräume gemeinsam. Zwei zusätzliche Gegenproben stellen den Austausch einer benötigten Rückwand und eine auf etwa einen Float32-Schritt zusammenschrumpfende Lücke nach.

Zwei weitere Einwände wurden am vollständigen Aufrufpfad geprüft. Bereits die geometrische Suche bestätigt die Ausgangstasche. Eine fehlende Basiskappe darf die eigenständig validierte Nachbarflanke zulassen. Der Suchlauf fügt sämtliche Faces jedes angenommenen zusätzlichen Kragens vor der Farbübertragung in die gemeinsame Face-Liste ein. Erschöpfte oder begrenzte Detailsuchen werden gemeldet. Die Obergrenzen können beeinflussen, welche Kandidaten bei besonders vielen Schäden erreicht werden. [Referenzprüfung](TrikeValidation.md)

## R11 · Mehrere Vertiefungen nebeneinander, 13. Dezember 2026

Claude Code 2.1.341 war angemeldet. In zwei lesenden CLI-Runden ohne Werkzeuge ging es zunächst um den Unterschied zwischen glatteren Flächen und erhaltenen Durchgängen, dann um die konkrete Änderung am Worker. Für den ersten Punkt haben wir die Kontrolle am fertigen Netz übernommen. Die Lage beider Kanalwände und die Tiefe an festen Bildstrahlen sind getrennte Messgrößen. Eine modellweite Genus- oder Durchmessergarantie lässt sich daraus nicht ableiten.

Im zweiten Review fand Claude ein ungenutztes gemeinsames Arbeitsbudget. Der neue Code begrenzt jetzt pro Objekt die Zahl der Feinprüfungen, die Suche nach verbundenen Rückwänden, Strahlabfragen und Kontaktprüfungen. Auch verworfene Kandidaten verbrauchen dieses Budget. Ein Test erzwingt die Erschöpfung beim ersten Strahl und weist nach, dass kein unvollständig geprüftes Ergebnis übernommen wird. Eine leere Stichprobe bei der Prüfung regelmäßiger Mulden wird vorsorglich abgelehnt. Ein tatsächlicher Absturz wurde dabei nicht beobachtet.

Die Begrenzung auf eine Auswertung je Bodenpunkt bei der zusätzlichen breiten Flankensuche bleibt bestehen. Ein überlappender Suchbereich könnte günstigere Randbedingungen bieten. Der Verzicht auf diese Wiederholung kann die Trefferzahl senken. Für die zusätzliche Muldensuche werden deshalb auch versetzte Mittelpunkte geprüft. Die Schutztests für konkurrierende Festpunkte und beide Farbströme bleiben erhalten. [Abnahme](TrikeValidation.md)

## 14.12.2026 · R12 · zwei lesende Runden

Claude Code 2.1.341 war lokal angemeldet. Kurze technische Anfrage zur Verfolgung getrennter Schleifen und anschließend Review der übergebenen Quelltextausschnitte über die CLI ohne Werkzeuge oder Schreibrechte. Keine privaten Modelldateien. Codex hat die Änderungen durchgeführt und geprüft.

1. **Zuordnung.** Anstelle einer Zuordnung nur nach Schwerpunktabstand empfahl Claude, die zusammenhängende Mantelfläche zwischen zwei Schnitten mit zwei eindeutigen Randkomponenten und Eulerzahl null zu verlangen. Umgesetzt mit reziproken Indexkanten, Orientierung, Radius- und Schwerpunktkontrolle. Die zusätzlich empfohlene Nachführung der Ebenennormalen bleibt offen.
2. **Implementierung.** Die ursprüngliche Normierung der Cholesky-Prüfung wurde vor der Zerlegung gesichert. Gegen Überschreitung der Hubgrenze durch Float32-Rundung wird zum Ausgangspunkt zurückgenommen. Unvollständige Farbarrays werden vor der Teilmengenauswahl abgelehnt. Kontakt- und Hindernisprüfungen teilen sich je Gruppe begrenzte Ressourcen. Der vermutete Verlust der Standard-Feldsuche bestätigte sich beim Nachlesen nicht. Nur die zusätzliche Konturprüfung ist im Standardmodus ausgenommen.

Claude hatte keinen vollständigen Einblick in alle aufgerufenen Hilfsfunktionen. Die Gruppenprüfung, Cache-Inhalte und Sicherung wurden separat geprüft. Offene Risiken sind engste Freiräume zwischen zwei gleichzeitig bearbeiteten Wänden, gefaltete Konturen und starke Bögen. Der unabhängige Browserlauf mit Originalmodell und Kontrollrastern ist in [R12-ContourValidation.md](R12-ContourValidation.md) dokumentiert. Es gibt keine pauschale Freigabe durch den Review.

## R12b · 14.12.2026 · Unterbrochene Querschnitte

Zwei lesende Beratungen per lokaler Claude-Code-CLI. Claude erhielt die Fragestellung und für die zweite Runde Quelltextauszüge. Ausführung, Änderungen und Messungen lagen bei Codex. Keine privaten Modell- oder Referenzdateien übermittelt.

1. Claude empfahl die Fortsetzung einzelner Wandsektoren ab dem letzten vollständigen Querschnitt und eine gesonderte Prüfung von Luftverbindungen. Übernommen wurden die lokale Fortsetzung, Stützpaare, Rückwand und Sperren. Eine räumliche Klassifikation aller Luftverbindungen steht aus.
2. Der Review wies auf bewegliche Gegenflächen, mögliche Scheinvertiefungen an Krümmungen, zu große Arbeit pro Abschnitt und die Mindestzahl der Schnitte hin. Die Prüfung speichert jetzt die getroffene Fläche, verwirft konkurrierende Bewegungen und reserviert den Beleg. Zusätzlich gelten Normalen- und Verlaufskontrollen, lokale Arbeitsgrenzen, die Prüfung auf acht Schnitte und eine explizite Sperre bereits bewegter Punkte.

Die bestehende Rundung begrenzt den Hub bereits nach Float32-Konvertierung. Ein zweites Rundungsverfahren war entbehrlich. Bei manueller Auswahl darf eine rückwärtige Fläche außerhalb der Markierung als stationärer Messbeleg dienen. Eine Beschränkung auch der Lesemenge auf die sichtbare Pinselspur würde diese Prüfung bei einseitigen Markierungen verhindern. Die gruppenübergreifende Prüfung liegt im Editorablauf außerhalb der übergebenen Auszüge. [Testprotokoll](RepairValidation.md)

## R12c · 15.12.2026

Die angemeldete lokale Claude-Code-CLI beantwortete zunächst die Entwurfsfrage und prüfte anschließend lesend Auszüge aus dem neuen Reparaturkern. Sie erhielt keine privaten Modelldateien. Codex hat die Änderungen und Testläufe ausgeführt.

- Claude schlug einen scheibenförmigen Eingriff, eine Sichtprüfung der Umgebung und den Schutz des eingeschlossenen Luftraums vor. Übernommen wurden der Randtest, eine verbundene Rückwand, Strahlen und die Prüfung des eingeschlossenen Volumens. Ein globales Voxelraster hätte eine vom kleinsten zu schützenden Spalt abhängige Auflösung erfordert. Die lokale Prüfung kann weiterhin eine blinde Gestaltungsvertiefung mit einem Schaden verwechseln.
- Der Quellreview wies auf veraltete Referenzen und angenäherte Gegenflächen hin. Die Prüfung verwendet nun zusätzlich die unveränderte Teilmenge der Stützflächen, reserviert deren Belege und prüft den Raum über der neuen Fläche auch gegen die früheren Zielpositionen. Die bestehenden Kontrollen für fremde Objektgruppen und die Float32-Rundung waren bereits vorhanden. Die Referenz für eine frühere Bewegung wird über alle betroffenen Quelldreiecke abgesichert. Nur reine Flächenersetzungen werden angefügt. Die synthetische Zusatzprobe mit einem zuvor verschobenen Fremdkörper führt wie gefordert zur Ablehnung.
- Ein separater lesender Codex-Review reproduzierte einen Eingriff in eine kleinere ebene Sackmulde mit nur punktweise verbundenen Bodenteilen. Die Flächenprüfung zählt jetzt auch getrennt triangulierte koplanare Anteile. Der zweite Hinweis betraf die Meldung vor dem Abschluss der Projektsicherung. Vor der Bestätigung zeigt der Bericht jetzt den geplanten Ersatz. Beide Bohrungsvarianten gehören zum Regressionstest.

## R13 · 15.12.2026 · Formen und Wandabstand

Die angemeldete lokale Claude-Code-CLI 2.1.341 beantwortete eine Entwurfsfrage und prüfte anschließend einen begrenzten Quellauszug lesend ohne Werkzeuge. Codex implementierte und prüfte die Änderungen. Keine privaten Modelldateien an Claude übergeben.

- Übernommen wurden der Beleg einer konvexen Schnittgeraden durch zwei Gruppen von Flächennormalen und erhaltene Kantenstücke zu beiden Seiten. Der äußere Rand bleibt unverändert. Eine ungeprüfte Höhenreserve wurde verworfen. Für ungültige Startpunkte oder fehlgeschlagene erneute Anpassung entfällt der Vorschlag. Wiederholte Erhebungen und erschöpfte Prüfbudgets werden separat behandelt.
- Claude wies auf die Richtung beim Abtragen und lückenhafte Abstandsproben hin. Die Referenznormale bleibt auch für eine Erhebung nach außen gerichtet. Die Suche nach tragendem Material läuft in Gegenrichtung. Nur die Prüfung der Kuppenhöhe erhält das umgekehrte Vorzeichen.
- Ein unabhängiger lesender Codex-Review reproduzierte zwei Fehlentscheidungen. Eine ebene Kuppe wurde entfernt. Eine schmale Spitze zwischen den Strahlen ließ rechnerisch nur 0,00001 mm Restwand. Jetzt schützen die Prüfung koplanarer Teilflächen und ein durchgehendes Prüfvolumen unter jedem neuen Dreieck diese beiden Testfälle. Der Gruppenvergleich umfasst auch den Platz hinter dem Abtrag. Die [Gegenproben](RepairValidation.md) bleiben als Tests erhalten.

## R14 · 15.12.2026 · Freiraum und mehrstufiges Auffüllen

Claude Code 2.1.341 stand lokal angemeldet zur Verfügung. Vor der Implementierung fand eine technische Entwurfsberatung statt. Nach dem Prototyp folgte eine lesende Codeprüfung. Beide Aufrufe erfolgten ohne Werkzeuge und ohne persistente Sitzung. Nur die technische Fragestellung und beim Review die relevanten Quelltexte wurden bereitgestellt. Private Modell- und Messdaten blieben lokal. Codex implementierte und prüfte die Änderungen.

- Übernommen wurden unabhängige Messringe, Winkelgruppen und die getrennte Prüfung von Boden, Rand und Freiraum. Für eine allgemeine Fläche wird die lokale Sollhöhe in einer Tangentialebene geschätzt. Eine globale Zerlegung aller Luftkomponenten, ein Achsspline und unbegrenzte Eingriffstiefe wurden nicht umgesetzt. Die bekannten Luftwege dienen der unabhängigen Abnahme.
- Der Review benannte eine Lücke zwischen einzelnen Strahlen und mögliche gegenseitige Einengung durch zwei spätere Änderungen. Für jedes neue Dreieck prüft die Implementierung zusätzlich den ganzen nach außen überstrichenen Raum durch Beschneiden der Hindernisdreiecke an den fünf Begrenzungsebenen. Nachfolgende Eingriffe respektieren diesen Freiraum. Der Test mit einem schmalen Hindernis löst genau diese Ablehnung aus.
- Das Suchvolumen enthält nun auch die äußeren Strahlursprünge bei schräger Orientierung. Ungültige Elternbezüge brechen die Auswertung vor der Übernahme ab. Das Paarbudget wurde erhöht und bleibt begrenzt.
- Die vermutete generelle Blockade der Nachfüllung ließ sich nicht bestätigen. Der temporäre Sicherheitsring gehört nicht zu den ausgegebenen Änderungs-IDs. Ein zweiter Hub und eine kontrollierte Teilablehnung sind im Test reproduzierbar. Die Stufe läuft einmal am Ende der Pipeline. Auf eine erneute Reparatur des übernommenen Modells folgt ein neuer Indexaufbau.

## R15 · 15.12.2026 · Tiefe Sacktaschen

Zwei rein beratende Runden mit angemeldeter lokaler Claude-Code-CLI 2.1.341 ohne Werkzeuge oder Modellübertragung. Vor der Umsetzung empfahl Claude einen kurzen trennenden Rand nach geodätischer Suche und die Prüfung des vollständigen Innenbereichs. Übernommen wurden begrenzte Dijkstra-Fronten und die Prüfung einer geschlossenen Tasche. Die vorgeschlagene Zulassung zusätzlicher Henkel und das Entfernen separater Innenschalen entfielen. Der Schutz verbundener Durchgänge hat Vorrang.

Im Code-Review nannte Claude Speicherbedarf langer ID-Listen als Zeichenketten, einen verlorenen Grenzhinweis beim frühen Rücksprung und einen fehlenden Schutz bei unbekanntem Randpunkt. Übernommen wurden ein numerischer 53-Bit-Schlüssel nur für die Suchwiederholung, die frühe Weitergabe der Grenze und eine explizite Randprüfung. Die bisherige Ersatzgeometrie enthält nur geänderte Flächen. Unveränderte Anschlüsse werden aus dem Original bestimmt. Vier synthetische Paare mit identischer Mündung und unterschiedlichem Innenraum sowie der reale Gesamtlauf prüfen die Abgrenzung. Claude führte selbst keine Geometrietests aus.

## R16 · 15.12.2026 · Bereich und Prüfgrenzen

Claude Code wurde vor der Umsetzung und zum Diff rein lesend ohne Werkzeuge befragt. Berücksichtigt wurden die feste Randgeometrie, die Einheit nach Import, die Trennung von ausgeschaltetem Filter und Nullbereich sowie die Zahl der ausgeschlossenen Verschlüsse. Für den Grenzvergleich bleibt der tatsächliche Abstand ungerundet. Am Beispiel zweier knapp unter und über 1 mm breiter Mündungen würde eine Rundung vor dem Vergleich die falsche Entscheidung liefern.

Claude wies auf eine echte Einschränkung hin. Ausgefilterte, bereits vollständig geprüfte Taschen verbrauchen weiter das Suchbudget. Bei ausgeschöpften Grenzen kann derselbe Wiederholungslauf passende spätere Stellen erneut verfehlen. Die vorgeschlagene Freigabe zusätzlicher Suchplätze wurde bewusst zurückgestellt. Sie würde je nach Bereich unterschiedliche Konkurrenten zulassen. Das Limit bleibt sichtbar. Am Trike blieb die neue Stufe mit sechs geprüften Verschlüssen unter der Grenze von 192. Frühere Stufen meldeten weiterhin Prüflimits. Der Browserstart, die Einheitenwahl und das Zusammenwirken der Teilbereiche wurden separat geprüft.

## R17 · 15.12.2026 · Zwei lesende Runden

Claude Code war lokal angemeldet. In der Entwurfsfrage warnte Claude davor, die Ausdehnung der Ersatzfläche mit der Rinnenbreite gleichzusetzen. Übernommen wurden die lokale Hauptachse, Querprofile auf der Sollfläche und die gemeinsame Entscheidung für zugeordnete Flanken. Beim anschließenden Review des Quelltexts wies Claude auf die Einschränkung durch das Seitenverhältnis und auf Wechselwirkungen mit späteren Stufen hin. Die modellabhängige Obergrenze steht jetzt am Rissregler. Der Vollmodellversuch belegte zwei zusätzliche Punktbewegungen bei frühem Aussortieren. Die Ausgabe wird deshalb erst nach der gemeinsamen Prüfung gefiltert.

Eine separate Basisfläche wird bei ausgeschlossener kombinierter Rekonstruktion bewusst nicht nachträglich eingesetzt. Deren Anschluss wäre gegen die endgültige Umgebung erneut zu prüfen. Unabhängig validierte breitere Vertiefungen behalten eigene Maße. Die Prüfung bestätigte, dass Erweiterung und Referenz denselben lokalen Rahmen nutzen und der Standardkern das Verhältnis an beiden Längskanten prüft. Begrenztes Prüfvolumen und konservative Boxen können zulässige Risse auslassen. Claude erhielt nur die technische Frage und Codeauszüge, keine privaten Modelldaten.

## R18 · 15.12.2026 · Zwei lesende Runden

Claude Code war lokal angemeldet und beantwortete eine technische Entwurfsfrage sowie eine Prüfung des Quellcode-Diffs ohne Werkzeuge oder Modellzugriff. Übernommen wurden der unveränderte Rückfall bei null, eine lokale Zielreserve, feste Nähte und die erneute Volumenprüfung am tatsächlich gerundeten Ergebnis. Auf die vorgeschlagene automatische Ersatzhöhe wurde verzichtet. Eine abgewiesene Einstellung soll keinen anderen Hub auslösen. Die Freiraumprüfung des Referenzkanals ist ein separater Abnahmetest, keine universelle Hohlraumerkennung.

Im zweiten Durchgang wies Claude auf frühere Reservierungen, das Flächenlimit, ebene Böden und kleine Teilhöhen hin. Die lokalen Boxlisten beginnen leer. Das Limit zählt auch reservierte Vorschläge. Die neue Freiraumsäule wird direkt gegen Originaldreiecke und die von `previousGeometry` aufgebauten früheren Flächen geprüft. Vorher reservierte Säulen sperren zusätzlich die neue Box. `planarFloor` prüft die koplanare Fläche im Verhältnis zum Quadrat des Mündungsradius. Ein Test legt einen ebenen Boden unter einen gefalteten Rand und erzwingt zusätzlich den ursprünglichen Randvorschlag. Beide Varianten bleiben geschützt. Die Mindestwirkung und die zweite Prüfung einer Teilhöhe bleiben bewusst erhalten. Eine unsichere Teilhöhe darf ausfallen. Frühere Teilflächen, Farbgrenzen und die Nullstellung sind eigene Gegenproben.

## R19 · 15.12.2026 · Zwei lesende Runden

Claude Code beantwortete die technische Frage zu steilen Rändern und seitlichen Hohlräumen und prüfte anschließend den Quellcode-Diff ohne Werkzeuge oder Modellzugriff. Die Randstützen orientieren sich an der erfassten Lippe. Bei stark gefalteten Taschen mit Punktkontakt werden die festen Tangenten und zusätzlich die Rückwand geprüft. Die vorgeschlagene reine Achsenbetrachtung hätte die am selben Punkt getrennt verlaufenden Wände nicht unterschieden.

Der Review zeigte, dass eine überschrittene Grenze der Zusatzsuche die regulären Höhenvorschläge beschneiden konnte. Beide Grenzen sind getrennt. Bei unvollständigem Fächerverzeichnis entfällt der neue Suchweg. Gegenprobe mit 16.001 Punktkontakten bestanden. Im Vollmodell waren die geordneten Suchergebnisse vor und nach dieser Korrektur bei 0, 75 und 100 % identisch.

Weitere Hinweise wurden am Code nachgeprüft. Der verpflichtende Strahlentreffer je Ausgangsdreieck bleibt in `rearWall` vor der Prüfung des Verbindungswegs erhalten. Die zusätzlichen Zeugen allein genügen nicht. Der Eintritt folgt dem kürzesten Weg, beide Fächer gemeinsam sind unzulässig. Offene Nachbarn scheitern in `region`, bereits ersetzte Randnachbarn in `build`. Die neue Stütze bleibt nahe an der ursprünglichen Flanke, während der Regler die Mitte steuert. Der Rückfall bei null durchläuft diesen Schritt nicht. Eine freistehende Spitze ohne Verbindung zur Außenwand wurde in der Gegenprobe abgewiesen. Die Prüfung bleibt lokal begrenzt.

## R20 · 15.12.2026 · Zwei lesende Runden

Claude Code war angemeldet. In Runde eins empfahl Claude, eine lokale Verengung und das Ende eines Hohlraums getrennt nachzuweisen, die vorzeichenbehaftete Höhe nach Float32-Rundung zu prüfen und gegenüberliegende Wände zu schützen. Die untersuchten Reststellen wiesen auch seitliche Luftwege auf. Ein vollständiger Verschluss wäre damit unzureichend begründet. R20 beschränkt die neue Korrektur auf eine Flanke mit unveränderter Randkontur.

In Runde zwei prüfte Claude den ersten Diff ohne Werkzeugzugriff. Hinweise betrafen den Fall ohne früheren Treffer, die Reglergrenzen, schon bewegte Gegenflächen und die Größe der zusätzlichen Farbdaten. Ein neuer Test führt die Automatik ausschließlich mit einem Flankentreffer aus. `previousGeometry` berücksichtigt auch reine Punktänderungen. Die Gruppenprüfung folgt in `surface-ui-v214.js`. Die Empfindlichkeit ist bereits auf 0 bis 3 begrenzt. Eine geänderte Werkzeugstärke verwirft den Suchplan. R20 begrenzt den Vorschlag nun vorab auf den maximalen Weg und prüft Teilstufen nochmals.

Die Modellprüfung durch Codex fand danach drei veränderte Strahlen an einer Innenwand. Der ergänzte Außenbezug über die räumliche Baumstruktur wurde mit Gegenmodellen und am Trike überprüft. Dieser letzte Schritt war nicht Teil des Claude-Diffs. Keine Modelldaten an Claude übermittelt.

## R21 · Entwurf und Gegenprüfung am 15.12.2026

Claude Code 2.1.341 wurde vor der Umsetzung und einmal zur Prüfung des ersten Diffs mit deaktivierten Werkzeugen befragt. Keine Modelldatei und keine Prüfkoordinaten übermittelt. Claude empfahl eine gemeinsame Sollkontur für beide Bedienwege, getrennte Vorzeichen, Radiusgrenzen, einen festen Öffnungsschutz und den Rückfall auf die bisherigen Schritte. Die bestehenden versetzten Profilanpassungen mit lokaler Bestätigung blieben erhalten. Ein bloßes Verändern der Glättungsordnung hätte die Formreferenz beim Ziehen des Reglers verändert.

Im Review fragte Claude nach früheren Punktbewegungen, der Schnittstelle für Flächensperren, der freien Nachbearbeitung abgelehnter Profilstellen, Teilabbrüchen und der Reglerwirkung. Der vorhandene räumliche Index enthält sowohl die veränderten Dreiecke als auch die Ersatzflächen. Die nachfolgenden Prüfungen der Reservierungen verwenden nur `has` und `add`. Übernommen wurden die zusätzliche Sperre aller verfolgten Profilbereiche auch in der automatischen Freiformstufe, der Abbruch unvollständiger Konturarbeit und ein Hinweis auf verworfene Korrekturen. Die Grundreparatur bleibt aktiv und wird im Menü erläutert. Die anschließende lokale Interpolation, die Prüfung steiler Böden und die Verschärfung des Abtrags wurden mit eigenen Tests geprüft. Dafür gab es keine dritte Claude-Runde.

## R22 · Zwei beratende Runden am 15.12.2026

Claude Code 2.1.341 wurde über die angemeldete CLI mit deaktivierten Werkzeugen befragt. Im Entwurf empfahl Claude zwei feste äußere Anschlusskonturen, die Prüfung des gesamten eingeschlossenen Volumens und die getrennte Bewertung innenliegender Poren und fremder Flächen. Wir haben die zwei äußeren Anschlusskonturen übernommen. In der Praxis schneiden die Ebenen zusätzlich kleine, nach innen gerichtete Porenkonturen. Deshalb werden diese gesondert geprüft und ihre Abschlüsse in der Eulerbilanz erfasst.

In der zweiten Runde prüfte Claude den Kern und dessen Integration lesend. Übernommen wurden die zusätzliche Prüfung gegen die vorherigen Änderungen, der einmalige Rückfall bei verworfenen Reservierungen und das direkte Schreiben der Kindkoordinaten in ein Float32Array. Der gruppenübergreifende Schutz erfolgt zusätzlich im Editor. Die Zuordnung der Elternfarben erfolgt beim Materialisieren aus den Originalblöcken. Veraltete Optionen verwerfen die laufende Berechnung weiterhin. Der Hinweis auf eingeschlossene Luft hinter den Enden bleibt relevant. Ein massiver Abschnitt ist kein Nachweis für das gesamte Bauteil. Die anschließenden Anpassungen an den Anschlüssen und am Kontaktprüfer wurden lokal geprüft. Eine dritte Runde fand nicht statt.

## R22a · 15.12.2026 · Vorreparierter Schaft

Zwei lesende Runden mit der lokalen CLI. Claude wies auf die Gefahr hin, kleine fremde Spitzen mit dem Mantel zu vereinigen. Die zusätzliche Kontur bleibt ein Ausschlussgrund für diesen Schnitt. Nur bei reziproker Kantenverbindung im engen Schnittband und zwei passenden Nachbarschnitten darf eine unabhängige Achsmessung beginnen. Die Insel fließt nicht als Stützprofil ein. Die zweite Messung muss selbst alle Schutzprüfungen bestehen.

Im Review die Anrechnung der Arbeit auf das gemeinsame Budget und die explizite Prüfung auf vorhandene Enden übernommen. Im Code nachgeprüft, dass die Flächensumme doppelt zählt, beide Schnittlisten vorliegen und der Wiederholungszweig keinen ungültigen Track indiziert. Die geometrische Abnahme erfolgte separat auf dem Mac.

## R23 · 15.12.2026 · Verbreiterungen und Bohrungen

Claude Code war angemeldet. Zwei rein beratende CLI-Runden ohne Werkzeuge oder private Modelle. Die Entwurfsempfehlung war, eine Vertiefung nur bei gesichertem Rand zu ergänzen und den Luftweg nach der Quantisierung zu vermessen. Für diesen Schritt genügt eine begrenzte Anhebung im bestehenden Netz. Ein vollständiger volumetrischer Verschluss oder eine universelle Luftwegklassifikation wurde nicht umgesetzt.

Im Review wurde eine Lücke an breiteren Bohrungen deutlich. Ein kurzer Strahl vor einer konkaven Innenwand konnte die Gegenseite verfehlen. Jetzt prüft ein Halbstrahl den gesamten lokalen Netzausschnitt. Ein synthetischer breiter Innenmantel ist als Gegenprobe hinzugekommen. Die Hinweise zu zusätzlichen Suchflächen und zur Gruppenprüfung wurden am Code nachverfolgt. Zusätzliche Farbindexeinträge werden durch `solid.reserve` vor den früheren Verfahren entfernt. `sweptBoxes` berücksichtigt die neuen Punkte als strenge Prüffälle. Bekannte Budgetfehler verwerfen nur die Zusatzkorrektur. Ein pauschales Abfangen unerwarteter Programmfehler wurde verworfen.

Die ergänzende lesende Codex-Prüfung führte zu ausdrücklichen Sperren für frühere Verschiebungen und Stützflächen, einer lokalen Farbindextabelle und dem Ausschluss der Suchmengen aus dem Ergebnisbericht. Die Sollhöhe leitet sich nur aus dem eigenen zusammenhängenden Dreiecksfächer ab. Die Prüfung auf den Originalgeräten bleibt offen.

## R24 · 16.12.2026 · Außenkontur und Punktkontakte

Claude Code war lokal angemeldet und antwortete in zwei lesenden CLI-Runden. Die Entwurfsfrage betraf freie Konturen und die Abgrenzung zum Durchgang. Übernommen wurden der feste Stützrand und die örtliche Schätzung der Flanken. Für kleine sternförmige Mündungen genügt ein direkt prüfbares Netz mit einem inneren Punkt. Eine allgemeine biharmonische Rekonstruktion ist damit weiterhin offen.

Im Review wies Claude auf scharfe Firste, absichtliche Senkungen, die schwache Aussage eines einzelnen Mittelstrahls, doppelt vermessene Kandidaten und fehlende Kosten abgelehnter Prüfungen hin. Ergänzt wurden Schutzprüfungen, mehrere Rückwandstrahlen, monotone Winkelstufen und ein gemeinsames Prüfkontingent. Der im Ausschnitt unklare Rückfall ohne Vollkörper ist durch den Gesamtmodelltest auf sechs synthetischen Formen abgedeckt. Claude hat das private Modell selbst nicht geprüft.

Die unabhängige Codex-Prüfung bestätigte geometrisch eine Sackmulde und zwei durchgängige Luftwege. Der abschließende Codecheck fand einen weiteren Fehler im ursprünglichen Suchbaum. Ein inzwischen ersetztes Dreieck hätte einer späteren Mulde als Rückwand dienen können. Die Quelle jeder angenommenen Füllung wird jetzt sofort gesperrt. [Modellprüfung](TrikeValidation.md)

## R25 · Lokale Biegung und Kugelgrenze · 16.12.2026

Claude Code 2.1.341 lokal angemeldet, kurze technische Testfrage und zwei lesende Runden ohne freigegebene Werkzeuge. Nur Verfahrensbeschreibung und relevante Quelltexte übergeben. Keine Modell- oder Bilddaten.

- Entwurf. Die Kugel kann eine Nut genauso überbrücken wie eine Delle. Deshalb nur die Höhe begrenzen, die Biegung unter festen Randbedingungen minimieren und getrennt prüfen, ob wirklich Material dahinter liegt. Einen globalen Neuaufbau und ein voll belegtes Raster haben wir verworfen. Die Kontaktbedingung auf ungleich verteilten Netzpunkten ist nur eine diskrete Näherung.
- Unabhängige Codex-Prüfung. Das erste Kriterium erkannte bei gleichgerichteten Diagonalen die Verteilung der Abtastpunkte statt der Flächenneigung. Regelmäßige Nuten und Kegelsitze wurden verändert. Jetzt die Steigungen je Dreieckssektor und die Streuung radialer Steigungen prüfen. Hohe Valenz am Rand begrenzen und Prüfräume um mögliche seitliche Float32-Rundung erweitern.
- Claude-Codeprüfung. Der Sammler für Rückwände an neuen Nähten kollidierte mit der pro Kandidat neu erzeugten Wandmenge. Getrennte Mengen eingeführt. Tiefe Fortsetzungen in den zweiten Ring schützen zusätzlich Nutenden und Kreuzungen. Abbrüche durch Quantisierung und Suchgrenzen melden. Ein ungültiger gemeinsamer Bewegungssatz bleibt vollständig verworfen. Die Vermutung eines Typfehlers bei der Randmenge ließ sich am Quelltext widerlegen, da die Scheibenprüfung intern ein Set erzeugt. Negative lokale IDs sind über das bitweise Komplement eindeutig. Der Gleichungslöser liest das untere Matrixdreieck. Der Worker lädt die neue Datei mit R25-Kennung.

Die erste Browserfassung mit 198 zusätzlichen Punkten am Original wurde nach der Prüfung verworfen. Der freigegebene Entwicklungsstand ist die strengere zweite Fassung. Ergebnisse und Grenzen stehen in [TrikeValidation.md](TrikeValidation.md).

## R26 · 16.12.2026 · Tiefe Taschen am Anschluss

Claude Code 2.1.341 wurde lokal auf Anmeldung und Erreichbarkeit geprüft. Die Einstiegsfrage betraf die Engstelle eines offenen Luftwegs. Zwei beratende Runden ohne Schreibrechte, keine Modelldaten.

1. Claude empfahl, die Mündung probeweise zu schließen und nach einem zweiten Zugang zu suchen. Die vorgeschlagene Voxelauflösung wäre bei sehr schmalen Austritten kritisch. R26 verfolgt deshalb die vorhandenen, orientierten Dreiecke hinter der gesperrten Mündung. Das prüft die Oberflächenkomponente und ersetzt keine vollständige dreidimensionale Luftweganalyse. Engstellen und beide Ausgänge werden zusätzlich am Ergebnis gemessen.
2. Beim Lesen des neuen Moduls fragte Claude nach der Gültigkeit benachbarter Stützflächen, der Nummerierung früherer Änderungen, dem Median, den Rückwandtreffern, dem Mittelpunkt und den Abbruchgrenzen. Im aufgerufenen Code setzt `backed` pro Versuch die Treffermenge neu und `backingRay` verwirft reservierte Flächen. `quant` verwendet standardmäßig den Median. `cap` setzt den Mittelpunkt an die dritte Position. Die zweite Reihe der Stützflächen benötigte einen zusätzlichen Schutz in beiden Reihenfolgen. Dieser wurde ergänzt. Doppelte Eingangs-IDs sperren die Stufe. Die Prüfung umfasst jeweils eine Objektgruppe. Ein Stützpunkt kann außerhalb der engeren Anschlussregion liegen. Die Arbeitsgrenzen gelten gemeinsam, die Ablehnungszähler erfassen nur einen Teil der verworfenen Vorschläge.

Die unabhängige Codex-Prüfung führte zu Grenzen für große Punktfächer und den rekursiven Suchlauf sowie gegenseitigen Sichtprüfungen neuer Verschlüsse. Der abschließende Browserlauf mit dem erweiterten Stützschutz wird in [TrikeValidation.md](TrikeValidation.md) getrennt von den Vorversuchen ausgewertet.

## 17.12.2026 · Eigenständige Modellbibliothek

Zwei begrenzte beratende Runden mit Claude Code, ohne Werkzeugzugriff und ohne private Modelldaten. Entwurf mit serverseitiger Eigentümerprüfung, getrennter Fertigstellung und Freigabe, erneuter Prüfung je Download und erneuerbaren Links übernommen. Im zweiten Durchgang wurden die Begrenzung von JSON ohne Content-Length, zu breite Sperren bei Fehlversuchen, Wiederholung abgebrochener Löschungen und die Kontrolle aller Uploadblöcke angesprochen. Umsetzung mit begrenztem Lesepuffer, zeitgebundenen Zählern pro Quelle und Link, erneuter Bereinigung und SHA-256-Abgleich des gesamten Blockverzeichnisses. Die lokale Integration prüft unter anderem unvollständige und widersprüchliche Uploads, den Download und den Rechtewechsel. Kein externes Sicherheitsaudit.

## 17.12.2026 · Gastzugang v2

Eine beratende Runde mit Claude Code ohne Werkzeuge. Empfehlung zur Prüfung von Nebenwegen, Caches, Widerruf und Anmeldebegrenzung aufgegriffen. Lokale Gegenproben mit getrennter Gastanmeldung und Aufruf ohne Cookie für Metadaten, Vorschau und Downloads. Nach Passwortwechsel und Sperrung verweigert die API neue Abrufe. Bereits übertragene Dateien und begonnene Downloads lassen sich dadurch nicht zurückholen. Keine Prüfung über ein verteiltes Netz von Clients.
