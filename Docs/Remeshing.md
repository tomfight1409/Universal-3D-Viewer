# Neuvernetzung und Lochfüllung

V2.14 ersetzt ausschließlich ausgewählte lokale Dreiecke oder fügt einer ausdrücklich gewählten offenen Kontur neue Dreiecke hinzu. Die alten Face-IDs gelten bis zum Modellwechsel. Der GPU-Pick, die Auswahl, die Farb-Historie und die Topologie werden mit dem neuen Modell neu aufgebaut.

## Geschlossene Oberflächen

Die Rekonstruktion passt die vorhandenen Punkte zuerst an die geschätzte Form an. Auf dieser Fläche prüft der Worker innere Kantenpaare. Eine längere Kante kann in beiden inzidenten Dreiecken gleichzeitig geteilt werden. Der neue Mittelpunkt muss exakt in Float32 darstellbar sein. Ein lokaler Diagonalentausch ist bei einem koplanaren, konvexen Paar möglich, wenn sich die schlechtere der beiden Dreiecksqualitäten verbessert. Bestehende oder bereits vorgeschlagene Diagonalen und gesperrte Randbereiche sind ausgeschlossen. Die Betageschwindigkeit und die erreichbare Zielgröße hängen von der Anzahl zulässiger Kantenpaare ab.

Ein Kinddreieck erbt seine flache aktuelle und seine flache ursprüngliche Facefarbe separat von der dokumentierten Elternfläche. Ein Flip über unterschiedliche Farbpaarungen ist gesperrt. Faces mit Vertexfarbverlauf können ohne Topologieänderung bestehen bleiben. Die Neuvernetzung lehnt sie für diese Farbübertragung ab. Quelle, Vorschau und Projektsicherung haben separate Datenstände.

## Vollständiger Rohrmantel

Ein markierter Streifen benötigt zwei einfache geschlossene Randkonturen und eine zusammenhängende Wand. Der Worker sucht zwei Querschnitte mit einem festen Kragen innerhalb der Auswahl. Er schneidet die bestehenden Randdreiecke an ihren gemeinsamen Kanten. Dazwischen verbindet er geschätzte, entlang der gemessenen Mittellinie orientierte Querschnitte und blendet den Übergang in die ursprüngliche Oberfläche ein. Jede neue Fläche erhält eine Quellfläche für aktuelle Farbe und Importfarbe. Das Werkzeug verlangt für jeden der beiden Farbstände eine einheitliche Farbe.

Vor der Vorschau prüft der Worker unter anderem die gerichtete Kanteninzidenz am alten Rand, die Orientierung, abgeschnittene Randdreiecke, Abstände und mögliche Überschneidungen des neuen Netzes mit sich und dem Bestand. Die Schrittweite folgt dem Zielmaß innerhalb lokaler Arbeits- und Speichergrenzen. Ist die Auswahl mehrdeutig oder überschreitet die Prüfung das Budget, meldet der Viewer den Grund. Die tatsächliche Maßänderung am Referenzrohr ist im [Trike-Bericht](TrikeValidation.md) vermessen.

## Offene Oberflächen

Der Lochmodus verlangt genau einen geschlossenen, eindeutig gerichteten Loop mit 3 bis 256 Randkanten. Er prüft sämtliche Inzidenzen an jedem Eckpunkt sowie die beiden Farbstände. Eine einfache Projektion mit konsistenter Umgebungsausrichtung bildet die Parameterebene. Konkave Ränder werden durch Ohrabschneiden trianguliert. Bei größeren konvexen Rändern reduziert eine Folge innerer Ringe die Länge der radialen Kanten. Höhe und Krümmung der neuen Innenfläche werden aus Randpunkten und den benachbarten Normalen geschätzt. Die Vorschau prüft die Dreiecke auf Orientierung, Qualität, bestehende Diagonalen, Überlappungen und unbeabsichtigte Berührungen im Bestand. Die neuen Dreiecke werden vor dem Speichern in der Vorschau dargestellt.

Getestet sind unter anderem eine gekrümmte 48-Kanten-Öffnung, ein konkaver Ausschnitt und eine schmale längere Spalte. Verzweigte Risse, mehrere konkurrierende Ränder, stark gefaltete Konturen und farblich mehrdeutige Kappen können eine Ablehnung ergeben. Eine gewollte Bohrung kann geometrisch genauso aussehen wie eine Fehlstelle. Der Nutzer bestimmt mit der Auswahl und der Übernahme, welche Öffnung geschlossen werden soll.

## Verfahrens- und Lizenzentscheidung

- CGAL bietet Werkzeuge für isotropes Remeshing und Lochreparatur. Ein nativer oder WebAssembly-Build benötigt eine Integration der konkreten Pakete mit ihrer Lizenz und ihren Datenstrukturen. Die Betaversion nutzt einen eigenen, begrenzten JavaScript-Kern. [CGAL Polygon Mesh Processing](https://doc.cgal.org/latest/Polygon_mesh_processing/index.html) · [Lizenzierung je Paket](https://www.cgal.org/license.html)
- Earcut ist ein zweidimensionaler Polygontriangulator unter der ISC-Lizenz. Für räumliche Löcher blieben Formschätzung, Farbübertragung und Kontaktprüfung zusätzlich erforderlich. [Earcut](https://github.com/mapbox/earcut) · [Lizenz](https://github.com/mapbox/earcut/blob/main/LICENSE)
- Meshoptimizer bietet Vereinfachungs- und Optimierungsverfahren unter der MIT-Lizenz. Ein Kantenkollaps erfordert hier zusätzliche Freigaben für Farbnähte, Identität und dünne Nachbargeometrie. [Meshoptimizer](https://github.com/zeux/meshoptimizer) · [Lizenz](https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md)

Constrained Delaunay, flächendeckendes isotropes Remeshing mit Kollaps und eine implizite Volumenrekonstruktion sind mögliche Erweiterungen. Insbesondere eine implizite Rekonstruktion müsste nahe Streben und gewollte Hohlräume anhand eigener Tests trennen. Die ausgelieferte Implementierung enthält keine Laufzeitbibliothek oder WASM-Datei dieser Projekte.

## Gekrümmte Ersatzfläche aus der Kraterschulter (R5)

Die Reparatur nutzt vorhandene Randkoordinaten als Zwangskanten. Ein unterschneidender Krater kann dabei viele übereinander gefaltete alte Dreiecke durch wenige Außenflächen ersetzen. Der Worker prüft am fertig quantisierten Ergebnis jede orientierte Nahtkante, die Kanteninzidenz, den Zusammenhang der Fläche, ihre Euler-Charakteristik und das Paar aus aktueller und importierter Farbe. Die räumliche Prüfung erfasst Kontakte mit dem Bestand und Kontakte innerhalb des Ersatznetzes. Bei getrennten Modellgruppen prüft der Controller die Arbeitsräume aller entfernten und neu entstandenen Faces.

Das Abstandslimit gilt über die Dreiecksfläche in beiden Richtungen. Liegen alle drei Ecken innerhalb des Limits zu demselben Zieldreieck, gilt die Schranke wegen der Konvexität seines Abstands auch im Inneren. Andernfalls kann eine Mittelpunktprobe den gesamten Teilbereich abdecken, wenn ihr Abstand plus Umkreisradius ab dem Mittelpunkt klein genug ist. Verbleibende Dreiecke werden für die Prüfung entlang ihrer längsten Kante geteilt. Bei ausgeschöpftem Budget entfällt die Übernahme. Ein Regressionstest kippt die Diagonale eines windschiefen Vierecks. Seine ursprünglichen Eckpunkte und Schwerpunkte unterschreiten das Limit, die Diagonalenmitte überschreitet es. [Regressionstest](../tests/surface-remesh-v214.test.cjs)

Bei der Rundung wird für jede ersetzte zusammenhängende Fläche außerdem der Raum zwischen Original und neuer Haut auf eingeschlossene Nachbargeometrie geprüft. Ein orientierter Strahl durch die verbleibenden Dreiecke unterscheidet den Innenraum anhand der alten und der neuen Fläche. Damit fällt auch ein kleiner Nachbarkörper auf, der die neue Fläche nirgends berührt.

## Vom verdeckten Boden zur Mündung in Beta R8

Der Worker sucht Zusammenhangskomponenten von nach innen gewandten Dreiecken relativ zu 14 räumlich verteilten Richtungen. Verteilung und Vorzeichen der Knickwinkel kennzeichnen gefaltete Oberflächen. Auf dem lokalen Dreiecksgraphen verbindet der Finder jede solche Komponente mit einer Quelle und den äußeren Suchring mit einer Senke. Die Kapazität zwischen zwei Nachbardreiecken ist die Länge ihrer gemeinsamen Kante. Ein minimaler Schnitt liefert den möglichen Kragen einer breiteren, verborgen liegenden Tasche. Der Suchraum endet nach 16 Kantenschritten. Große oder geometrisch glatte Defekte liegen außerhalb dieser Erkennung.

Vor dem Aufbau der Ersatzfläche müssen die entfernten Dreiecke eine zusammenhängende Scheibe mit einer einzelnen Randkontur bilden. Der Viewer prüft die tatsächliche, verbundene Rückwand mit Strahlen und schätzt die Außenhaut aus der umgebenden Geometrie. Getrennte Sektoren der Schulter müssen konsistente Flächen liefern. Jedes neue Dreieck erhält ein beidseitig farblich geprüftes Ursprungsdreieck. Alte und neue Positionen begrenzen den auf Kollision geprüften Raum. Überlappende Bewegungsbereiche entfallen. Der vollständige Farb- und Geometriestand wird als eine rückgängig machbare Transaktion gesichert.

Die Passung am festen Rand wird an jeder einzelnen Kante geprüft. Bei den vollständig automatischen Kappen verhindert eine zweite Prüfung örtlich stark neu geknickte Innenflächen. Sehr unregelmäßige Nachbarflächen können dadurch eine Reparatur ausschließen. [Implementierung der Kragensuche](../surface-neck-v214.js) · [Unabhängige Messung](TrikeValidation.md)

## R9 · Rekonstruktion der angrenzenden Rinnenflanke

Für die automatische Erweiterung bleibt zuerst ein bereits geprüfter Taschenrand mit seiner rekonstruierten Kappe verfügbar. Der Worker verfolgt abgesenkte Abschnitte des Randes im ursprünglichen Dreiecksgraphen. Zwei unabhängig aus dem Umfeld angepasste Schulterflächen müssen die Absenkung stützen. Jede erweiterte Scheibe durchläuft erneut die Farb-, Orientierungs-, Naht- und Abstandsprüfungen. Auch die vormals geglättete Oberfläche innerhalb der Basiskappe dient als Höhenreferenz. Bereits zulässige Basisscheiben haben Vorrang bei räumlichen Konflikten und gemeinsamem Dreiecksbudget. Wo eine Erweiterung scheitert, bleibt die Basisscheibe verwendbar. [Referenzprüfung](TrikeValidation.md)

## R10 · Zweite Flanke neben einer gefalteten Rinne

Im begrenzten Nachbarschaftsbereich jeder gefundenen Tasche bewertet der Worker weitere unregelmäßige Vertiefungen. Er bildet einen eigenen lokalen Rahmen und passt zwei quadratische Schulterflächen an abwechselnde Winkelsektoren an. Die Höhe und Normale der vorgeschlagenen Oberfläche müssen zu gesunden, erhaltenen Schultern ringsum passen. Nur eine zusammenhängende gefaltete Scheibe mit fester Naht und geometrisch nachgewiesener Rückwand kommt für den Ersatz infrage. Die Prüfschritte für Materialgrenzen, Abstand, Selbstüberschneidungen und die angesetzten Nahtwinkel gelten weiter.

Zwei unabhängig geprüfte Änderungen können sich an genau einem festen ursprünglichen Randpunkt treffen. Dafür müssen alle übrigen alten und neuen Eckpunkte jeder Änderung strikt auf ihrer eigenen Seite derselben Trennebene liegen. Dieselben Koordinaten bei unterschiedlichen Quellindizes reichen für diese Ausnahme nicht aus. Bei nahen getrennten Kappen werden ursprünglicher Abstand und kleinster Hub mitgeprüft. Tatsächlich als Rückwand oder Schulter benötigte Dreiecke bleiben auch bei einem gemeinsamen Durchlauf erhalten. [Regressionen](RepairValidation.md)

## R11 · Muldenboden und breite Falten

Auf einem einseitig sichtbaren Boden bleibt die lokale Dreiecksanordnung erhalten. Die inneren Punkte bewegen sich nur aufwärts entlang der Flächennormale. Maßgeblich ist die niedrigere von zwei räumlich getrennt angepassten Höhen abzüglich ihrer Unsicherheit. Zur fixierten Randkurve nimmt der Hub stetig ab. Die Prüfung verwirft unter anderem glatte Schalen, erkennbare konische Senkungen und durchlaufende Nuten.

Für zurückgefaltete Wände untersucht die Automatik zusätzlich breitere Umgebungen. Sie bildet eine neue Dreiecksfläche bei festem Rand. An jedem neu erzeugten inneren Punkt bleiben bei dieser breiten Anpassung 22 % der ermittelten Anhebung als Sicherheitsabstand zur extrapolierten Höhe stehen. Bezug ist jeweils die äußerste ursprüngliche Schicht. Dieser experimentelle Anteil ist kein kalibriertes Maß. Das quantisierte Ergebnis durchläuft erneut die Winkel-, Naht-, Abstands- und Kontaktprüfungen. Alle Ersatzdreiecke führen einen Herkunftsnachweis auf ein ursprüngliches Dreieck. Beide Farbströme müssen jeweils über die betreffende Grenze hinweg einheitlich sein.

## R12 · Innere Diagonalen auf der rekonstruierten Rohrwand

Die Tiefenreparatur übernimmt das Auswahlprinzip von `tools/r12_edge_refinement.py`. Eine gemeinsame Kante benötigt ein orientiert reziprokes Paar mit vier verschiedenen zulässigen Punkten. Die neue Diagonale darf noch nirgends bestehen. Alle Fächer müssen im erlaubten Bereich liegen und in beiden Farbströmen einheitlich sein. Das verhindert auch eine neue T-Verbindung am äußeren Rand. Ein Flip fügt weder Punkte noch Flächen hinzu.

Die jeweils kleinere normierte Dreiecksqualität muss mindestens 0,18 erreichen und um mindestens 0,025 und 12 % steigen. Flächensumme und Normalen bleiben begrenzt. Sieben radiale Proben je Ausgangsdreieck vergleichen die zwei Triangulierungen mit beiden Sollprofilen. Der mittlere Nutzen muss positiv sein, die größte zulässige lokale Verschlechterung beträgt 0,00085 des lokalen Radius. Die Auswahl ist punktdisjunkt. Der Bereich zwischen den Diagonalen wird gegen Nachbarn und andere Änderungen geprüft. Nach höchstens einem zusätzlichen Hub auf bereits verschobenen Punkten folgen die Prüfungen erneut. Ohne bestätigten Flip bleibt der erste sichere Stand.

Kantenteilung allein erzeugt keine neue Sollkontur. Kollaps und adaptive Ersatznetze ändern Punktzuordnung, Randbelege und gegebenenfalls Farbherkunft. Für die neu verfolgten Abschnitte liegt kein messbarer Vorteil dieser Alternativen vor. Sie bleiben für diesen Schritt offen. Die vorhandenen eigenständigen Verfahren für Ersatzflächen und Netzverfeinerung bleiben getrennt.

## R12c · Geschlossene Mulden mit gefaltetem Boden

Die gesamte zusammenhängende Innenfläche einer bestätigten Mulde kann durch eine neue Triangulierung an der vorhandenen Naht ersetzt werden. Die Auswahl beschränkt sich auf bereits erfasste Flächen und deren belegten Anschluss. Eine reguläre Aussparung, ein unklarer Rückweg zur Rückwand oder konkurrierende Geometrie verhindern den Ersatz. Auch kleine koplanare Teile eines Bodens können auf eine gewollte Vertiefung hinweisen.

Die Randkoordinaten bleiben unverändert. Neue Punkte liegen zur Prüfung bereits als Float32 vor. Gerichtete Randkanten, Euler-Charakteristik, Nahtwinkel, Zuordnung der Farbquellen, Abstandsgrenze, Kontakttests und die Windungszahl zwischen altem Boden und Ersatz sichern den Übergang. Diese Prüfungen beweisen keine gestalterische Absicht. Insbesondere unregelmäßige, gewollte Vertiefungen bleiben eine Grenze.

## R13 · Neuvernetzung an örtlich belegten Formen

Die neue Flächenprüfung verwendet einen zusammenhängenden Ausschnitt mit einem einzigen festen Rand. Innere Punkte folgen der lokalen Referenznormalen. Ein Wechsel der inneren Diagonale muss die schlechtere Dreiecksqualität verbessern, die Orientierung erhalten und die Materialrichtung am Kreuzungspunkt respektieren. Bei einer geraden Kante wird jeder Schnittpunkt auf einer inneren Kante genau einmal angelegt und von beiden Dreiecken verwendet. Der Anschlussrand darf keinen zusätzlichen Punkt benötigen.

Das Verfahren verarbeitet je Ausschnitt nur einheitliche aktuelle und einheitliche ursprüngliche Farben. Diese beiden Farben dürfen sich voneinander unterscheiden. Auch nach einer Diagonaländerung bleibt damit die Farbzuordnung eindeutig. Die Ersatzdaten durchlaufen die vorhandenen Float32-, Anschluss- und Kontaktprüfungen. Beim Abtragen wird jedes neue Dreieck entlang der Richtung ins Material zu einem Prisma erweitert. Die räumliche Suche liefert potenzielle Fremddreiecke zum Zuschneiden an den Seitenflächen. Der Abstand beträgt mindestens das Maximum aus halber lokaler Abtastweite und doppelter größter Verschiebung. Dieser geometrische Schutz ist keine Mindestwandstärke für eine bestimmte Fertigung.

## R14 · Bereits eingesetzte Flächen

Die neue Stufe wertet durch gemeinsame Originalkanten verbundene Ersatzbereiche als Einheit. Bei einem Teiltreffer bleibt der frühere Ersatz erhalten. Bei gleichem Rand dürfen nur innere Punkte des bereits geprüften Netzes nach außen rücken. Der Hub nimmt am Rand ab. Vorher und nachher müssen alle Dreiecke zur Projektionsrichtung zeigen und die lokale Volumendifferenz muss positiv sein. Bei erweitertem Rand werden frühere Flächen in die Höhenanpassung der neuen Triangulierung einbezogen. Die ursprünglichen Randkoordinaten, die Orientierung und beide Farbzuordnungen sind verbindlich.

Erst nach Prüfung werden sämtliche Kinder einer abgelösten Komponente aus dem Ergebnis entfernt. Jedes neue Dreieck erhält einen Bezug zum ursprünglichen Eingabenetz. Die Kontrollen umfassen auch das vorangehende Zwischenergebnis. Der von jedem neuen Dreieck über zwei lokale Radien nach außen überstrichene Raum wird gegen Nachbardreiecke geprüft. Dessen Begrenzungsbox sperrt konkurrierende Eingriffe in der gleichen Stufe. Diese lokale Freiraumprüfung kann auch ungefährliche Vorschläge abweisen.

## R15 · Neuvernetzung der gesamten Sacktasche

Die Scheibenprüfung verlangt eine einfache orientierte Schleife und Eulerzahl 1. Für i innere Punkte und m Randpunkte müssen 2i + m − 2 Dreiecke vorliegen. Zusätzlich werden Zusammenhang, Rand, Form und Rückwand geprüft. Die innere Wand samt Taschenboden wird durch eine Triangulierung an den unveränderten Randpunkten ersetzt. So bleibt kein alter Boden als zusätzliche Innenschale unter einer Abdeckung liegen.

Pro gerichteter Randkante wird genau eine umgekehrte Kante gesucht. Bei einem bereits ersetzten Nachbarn erfolgt die Zuordnung über die beiden exakten Float32-Endpunkte in der bisherigen Ersatzgeometrie. Fehlende oder mehrdeutige Zuordnungen verwerfen den Kandidaten. Geprüft werden beide Anschlusszustände, positiver lokaler Volumengewinn, freie Umgebung, Berührungen, Ausrichtung, Hub, aktuelle und ursprüngliche Farben. Bei Erfolg werden Stützflächen und beanspruchter Raum für spätere Kandidaten gesperrt. Die neuen Dreiecke erhalten geprüfte Elternbezüge. Alte Auswahl-IDs sind nach dem Geometriewechsel ungültig.

Die zusätzliche Suche begrenzt die Zahl der Starts auf 320.000, der einzeln verfolgten Fronten auf 160.000, der vorgemerkten Stellen auf 4.000 und der Verschlüsse auf 192. Weitere Grenzen gelten für lokale Prüfungen, Kontaktpaare und Strahlen. Die numerische Prüfsumme vermeidet doppelte Suchen. Ein gleicher Wert kann höchstens einen Vorschlag auslassen. Geometrie, Farben und Freigabe hängen stets an den vollständigen Referenzen.

## R21 · Reihenfolge der Bearbeitung

Die Konturkorrektur folgt den Ersatzflächen der Tiefenreparatur. Sie verschiebt bestehende Punkte und erzeugt keine weiteren Dreiecke. Die Prüfung bei voller Stärke vergleicht frühere Ersatzkoordinaten, Eltern, entfernte Faces und Positionen aller bereits bewegten Punkte bitweise mit R20. Geänderte Indizes werden weiterhin allein beim Aufbau des gesicherten Modellstands vergeben.

## R22 · Vollkörper zwischen zwei Schnitten

Die Suche folgt reziproken Originalkanten innerhalb zweier Schnittebenen. Die äußeren Schnittzüge müssen geschlossen und hinreichend kompakt sein. Der Mantel darf nur kleine, innenliegende und entgegengesetzt orientierte Nebenringe an den Enden verschließen. Eine kurze Zusatzsuche über die Anschlusskanten identifiziert zurücklaufende Poren. Abgetrennte Fremdkörper, durchlaufende zweite Wände, unklare Verzweigungen und unzureichende Formstützung führen zur Ablehnung. Die Geometrie kann die Absicht eines konstruierten Kanals nicht sicher erkennen.

Jeder Schnitt hat einen eigenen Schwerpunkt und 64 Winkelproben. Die konvexe Hüllkurve liefert pro Richtung eine äußere Stütze. Gewichtete Nachbarwerte glätten diese entlang der Achse und über den Umfang. Die Änderung der gemessenen Breiten in 32 Richtungen darf an keiner Innenstation über 4 % liegen. Das orientierte Differenzvolumen muss positiv und kleiner als 28 % des geschätzten Abschnittsvolumens sein. Diese Grenzen sind Heuristiken. Das Verfahren setzt mindestens vier topologische Henkel und mehrere geometrische Schadensmerkmale voraus. Ein einzelner Tunnel und regelmäßig glatte Profile reichen nicht aus.

Kanten teilen sich exakt denselben Float32-Schnittpunkt. Die äußeren Fragmente bleiben an der Originalnaht. Das Ersatznetz wird auf Kantenbelegung, Orientierung, Kontakte, Abstand und Kollisionen geprüft. Berühren sich zwei neue Dreiecke nur in einer gemeinsamen Ecke, lässt sich in einzelnen Fällen über eine achsparallele Trennebene exakt nachweisen, dass jede weitere Überschneidung unmöglich ist. Der übrige Kontaktprüfer bleibt aktiv. Die angeschlossenen Innenringe werden separat trianguliert. Die erwartete Änderung der Eulerzahl berücksichtigt Endkappen, getrennte Teilstücke und mehrfach belegte Punktfächer. Frühere Reparaturarten behalten ihre bisherigen Topologieregeln.

Arbeitsgrenzen sind 18 Millionen Besuche bei der Profilverfolgung, acht Millionen für die räumliche Vorprüfung und 55.000 neue Dreiecke im Vollkörperschritt je Objektgruppe. Weitere Prüfgrenzen des Netzprüfers gelten unabhängig davon. Die lokale Auflösung an den Anschlüssen kann sehr schmale Dreiecke ergeben. Eine globale Vereinfachung findet nicht statt.

## R23 · Anschluss nach dem Vollkörperaufbau

Die Nachbearbeitung verwendet die neu erzeugten Dreiecke als feste Kollisionsgeometrie. Sie übernimmt die schon validierten Ersatzpositionen und Elternbeziehungen unverändert und verschiebt ausschließlich zuvor unbearbeitete Originalpunkte mit vollständigem Dreiecksfächer. Die Zahl neuer Dreiecke durch diese Stufe ist null. Der Netzvergleich gegen R22a steht in [TrikeValidation.md](TrikeValidation.md).

## R24 · Lokaler Ersatz einer Sackmulde

Ein geeigneter Ausschnitt besitzt eine zusammenhängende orientierte Scheibe mit einem Rand von 4 bis 32 Punkten und maximal 512 Quelldreiecken. Die Projektion muss einen innen liegenden Mittelpunkt zulassen. Das Verfahren schätzt die mittlere Höhe durch halbe radiale Ableitungen am Rand, passend zu lokal quadratischem Verlauf. Median und Streuung begrenzen den Einfluss fehlerhafter Stützflächen. Es probiert nur eine begrenzte Absenkung des Zentrums. Fester Rand, Orientierung, Fläche, Winkeländerung, Materialzuwachs, Flächenkontakt, Einschluss und Abstand zur Ausgangsfläche werden geprüft. Die lokale Näherung kann keinen scharfen Grat fortsetzen.

An der Naht eines Vollkörpers kann die Mulde erst nach dem Zuschnitt sichtbar werden. Für diese Fälle baut der Worker einen lokalen räumlichen Index aus geänderter Geometrie, unveränderten Nachbarn und den tatsächlich eingefügten Dreiecken auf. Positive oder nullwertige Quellindizes bezeichnen das Original, negative Indizes kodieren mit bitweiser Inversion die jeweilige Zwischenfläche. Ein einzelner Ausschnitt muss ursprüngliche Faces und Zwischenflächen desselben Vollkörpers enthalten. Zugelassen ist nur der schmale Übergang am belegten breiten Ende. Beim Zusammensetzen entfallen ausschließlich die betroffenen Zwischendreiecke. Neue Dreiecke erben über ihre Randkante den ursprünglichen Elternindex. Alle anliegenden aktuellen sowie importierten Farbwerte müssen je Datenstrom einheitlich sein.

Bei zwei vollständigen geschlossenen Dreiecksfächern an einem gemeinsamen Punkt müssen beide Änderungen getrennte Ränder und kollisionsfreie Füllvolumina haben. Hinterlegte Rand- oder Gegenwandmessungen bleiben gesperrt. Die Eulerzahl des gesamten geänderten Ausschnitts kann durch aufgelöste gemeinsame Punkte steigen, obwohl jede Scheibe für sich ihre Eulerzahl behält. Solche Kontakte getrennt von geschlossenen Kanälen zählen.

## R25 · Bestehendes Netz weiterverwenden

Das neue lokale Fairing erzeugt keine Dreiecke. Es hält die älteren Ersatzflächen fest und verändert bisher unveränderte Eckpunkte entlang einer lokal geschätzten Normalen. Fehlende Topologie und tiefe überhängende Taschen bleiben Aufgabe separater Verfahren. [Verfahrensvergleich und Quellen](R25-Contour.md)

## R26 · Enge Mündungen, seitlich erweiterte Taschen

Ausgehend von einem starken Knick verfolgt die Suche vier bis acht orientierte Kanten mit zusammenpassenden äußeren Normalen. Sie sperrt die Kanten der Mündung und untersucht die innere Komponente mit 12 bis 256 Dreiecken. Ein vollständiger einfacher Rand, die Topologie einer Scheibe, deutliche Tiefe, seitliche Aufweitung, raue Innenwand und zwei tragende Reihen äußerer Flächen sind Voraussetzungen. Die Grenzen sind Erkennungsheuristiken. Auch konstruktive Vertiefungen können ähnlich aussehen.

Der Ersatz nutzt für jede Randkante ein Dreieck bis zum gemeinsam angepassten Mittelpunkt. Jede Fläche behält einen ursprünglichen Farbgeber. Die Prüfung verlangt einheitliche aktuelle und ursprüngliche Farben in den beteiligten Fächern. Bereits bewegte Randpunkte bleiben in ihrer geprüften Position. Frühere Ersatzflächen und bewegte Innenpunkte sind als neue Innenfläche gesperrt. Rückwände, vollständige Kontaktfächer und Stützflächen werden reserviert. Zwei neue Oberflächen dürfen sich gegenseitig keinen geprüften Austrittsstrahl verstellen.

Pro Objekt gelten unter anderem 1,8 Millionen Suchschritte, 5.000 verschiedene Randfolgen, 192 Vorschläge und bis zu 24 Übernahmen. Der erste erreichte Grenzwert kann spätere Regionen ausschließen. Die berichtete Tiefenangabe der Tasche bezieht sich auf die bisherige Innengeometrie unter der Randebene. Sie ist keine gemessene Bewegung jedes entfernten Punktes.
