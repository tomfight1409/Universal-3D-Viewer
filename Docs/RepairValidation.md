# Digitaler Prüfstand der V2.14 Beta

Getestet am 10.12.2026 auf einem Mac mini M4 mit 16 GB. Die Großnetzprüfung lief mit Node v24.15.0. Der Browserlauf verwendete Chrome 158.0.8127.108, einen echten WebGL2-Kontext mit SwiftShader und eine echte IndexedDB. Der Smartphone-Test nutzte einen emulierten Viewport mit 390 × 844 CSS-Pixeln. Zusätzlich öffnete die System-WKWebView ein 512-Dreieck-OBJ per Drag-and-drop. WebGL2, Reparaturworker, sichtbare Markierungen und die IndexedDB-Rücklese beider Farbstände funktionierten. Im installierten Safari 26.4 bestanden sowohl der 512-Face-Test als auch die Vollmodellprüfung. Das echte Trike wurde über die lokale Dateiübergabe mit 2.268.770 Dreiecken und allen vier Farben geladen. Analyse, sichtbare Markierungen und die IndexedDB-Rücklese aller 70 Blöcke mit beiden Farbdaten wurden geprüft. Ein erster Hintergrundlauf lieferte innerhalb des Zeitlimits kein Ergebnis. Safari-WebDriver meldete deaktivierte Remote-Automation. Die vollständige manuelle Bedienung in Safari und der Test auf einem physischen iPhone bleiben offen.

## Reproduzieren

Im Repository genügen Node und für den Browsertest eine vorhandene Chrome-Installation. Die synthetischen Testnetze werden mit festen Parametern in den Tests erzeugt.

```sh
node --test tests/*.test.cjs
node tests/surface-large-v214.cjs
node tests/surface-browser-v214.cjs
```

Auf macOS prüft `python3 tests/surface-safari-v214.py` den installierten Safari. Mit `--trike "/Pfad/zur/Vierfarben-Datei.3mf"` öffnet der Prüfer die Referenzdatei über einen ausschließlich an Loopback gebundenen Testserver. Safari während des Prüflaufs im Vordergrund lassen.

Der Chrome-Browserlauf nimmt bei Bedarf den Chrome-Programmpfad als erstes Argument. Er erzeugt ein eigenes temporäres Profil und prüft den Viewer auf Loopback. Für die Vollmodell-Diagnose kann ein privater Dateipfad über die Umgebungsvariable `SURFACE_MODEL` übergeben werden.

| Modell oder Ablauf | Geprüfte Eigenschaft |
| --- | --- |
| Zylinder mit mehreren Vertiefungen | Vorzeichen des Füllens, Annäherung an den bekannten Sollradius, feste Außenflächen |
| Gebogenes Rohr mit Kratern und variablem Radius | Querschnittsanpassung, Verlauf, begrenzte Verschiebung und Ablehnung unzureichender Evidenz |
| Eng benachbarte Rohre | Kantengebundene Auswahl und Abstand der anderen Schale |
| Kugel mit Beulen und Vertiefungen | Geschlossene Kanten, Orientierungen, Formfehler und orientiertes Volumen |
| Ebene mit großer, konkaver oder gekrümmter Öffnung und schmaler Spalte | Randinzidenzen, Anschluss, Farbe, Nullflächen und unbeabsichtigter Kontakt |
| Konstruktive Öffnung | Regelmäßiger Rand als möglicher Designhinweis, keine lokale Kappe ohne markierten geschlossenen Rand |
| Dünne Wände | Begrenzung der Bewegung in Richtung eines nahen Gegenlagers |
| Mehrfarbige Dreiecke | Getrennte aktuelle und ursprüngliche Farben, geschützte Nähte, unveränderte Quellblöcke |
| 2.097.152 synthetische Dreiecke | Aufbau in Originalauflösung, lokale und globale Analyse, Prozess-Spitzenspeicher |
| 2.268.770 echte Dreiecke | Import von vier Farben, Vollmodell-Diagnose, lokale Messung am Lenker und Wiederherstellung |

Im abschließenden Lauf von `node --test tests/*.test.cjs` bestanden alle 54 Testeinträge. Der separate Chrome-Browsertest und die Großnetzprüfung liefen zusätzlich.

## Messergebnisse

- Die geschlossene Kugelprobe mit 5.616 Faces hatte vor der Korrektur ein Volumen von 266,799696, danach 267,329760 bei einem Referenzvolumen von 267,329761 in kubischen Modelleinheiten. Die Mindestqualität betrug in beiden Ständen 0,149147. Der Test prüft auch Öffnungen, Orientierungswechsel und unveränderte Faces außerhalb des Eingriffs.
- Beim echten Browserlauf mit synthetischer farbiger Kraterfläche erfasste das Lasso 530 von 2.048 Dreiecken. 45 verschobene Punkte reduzierten die maximale Tiefe von 0,60 auf 0,09 Modelleinheiten. Die Prüfflächen außerhalb des Bereichs und beide RGB-Ströme blieben gleich. Undo stellte die ursprüngliche Tiefe wieder her. Eine lokale Rekonstruktion erzeugte 2.320 Faces und verwarf die alten Auswahl-IDs. Ein neuer Farbauftrag an einem angeklickten Dreieck, Farb-Undo und Redo wurden direkt am GPU-Farbpuffer nachgezählt. Anschließend stellte die Geometriewiederherstellung die 2.048 Ausgangsfaces wieder her.
- Je ein absichtlich ausgelöster IndexedDB-Schreibfehler vor und nach der Vorher-Sicherung ließ Modell und Übernahmevorschlag im Browser nutzbar. Die anschließende Übernahme sowie Wiederherstellung gelangen. Bei einem zweiten GPU-Fehler während der Rückladung bleibt die Wiederherstellung aus der benannten Vorher-Sicherung erforderlich.
- Beim synthetischen Großmodell umfasste ein lokaler Diagnoselauf 328 von 328 räumlich geprüften Faces. Ein gemessener Node-Prozess erreichte rund 235 bis 239 MiB Spitzen-RSS in zwei Läufen. Das ist der Wert dieses Prozesses einschließlich Testnetz und Baum. Der gesamte Browser mit GPU und IndexedDB hat einen anderen Speicherbedarf.
- Beim Vollscan der korrigierten Trike-Datei wurden alle 2.268.770 Faces strukturell untersucht. Für die aufwendigeren räumlichen Fragen wurden 4.249 Stichproben abgeschlossen. Die Diagnose ist deshalb kein vollständiger Nachweis der Schnittfreiheit. Im ursprünglichen indexierten Netz wurden null offene Randkanten nachgezählt. [Prüfung am Referenzmodell](TrikeValidation.md)
- In der Smartphone-Ansicht blieb das 372 px breite Werkzeugdock horizontal innerhalb des Viewports. Seine längeren Inhalte ließen sich vertikal scrollen. Die bestehenden Import-, Auswahl-, Farb-, Export- und Undo-Tests liefen zusätzlich. Beide Beta-Seiten wurden aus dem Service-Worker-Cache aufgerufen.

Der Vollumfangstest im Browser zog einen einzigen Mausstrich längs über ein gekrümmtes, ovales OBJ-Rohr mit 5.664 Faces. GPU-Farbproben belegten die Markierung auf Vorder- und Rückseite sowie eine unmarkierte Kontrollfläche. Von 3.792 ausgewählten Faces wurden 3.360 durch 4.352 ersetzt. Nach Rückkehr stimmten die Positions- und Farbprüfsummen des Ausgangsmodells wieder. Beide Stände ließen sich aus IndexedDB lesen. Der Test lässt sich mit `SURFACE_TUBE_ONLY=1 node tests/surface-browser-v214.cjs` einzeln ausführen.

## Prüfumfang

Alle Ergebnisse betreffen digitale Modelle. Die unabhängige Referenz zur Tiefe am realen Lenker ist eine lokale Schätzung aus den unveränderten Schulterflächen. Eine Soll-CAD-Geometrie des intakten Lenkers liegt nicht vor. Die automatische Schadensklassifizierung ist eine Heuristik. Für die Trike-Befunde, die Modellzuordnung und die Grenzen der geprüften Bereiche siehe [TrikeValidation.md](TrikeValidation.md).

## Pinselvorschau auf dem Smartphone (Beta R2)

Mit `SURFACE_FEEDBACK_ONLY=1 node tests/surface-browser-v214.cjs` lässt sich der UI-Fall reproduzieren. In Chromium mit 390 × 844 CSS-Pixeln und Touch-Eingabe 17.244 Dreiecke markieren, untersuchen, eine Ablehnung beim unpassenden Lochwerkzeug und dann die Füllvorschau an derselben Markierung prüfen. Beim Antippen erschien sofort der Rechenzustand. Die Ablehnung war unter der Taste vollständig lesbar. Die Füllvorschau meldete 793 verschobene Punkte und gab Übernehmen frei.

Die geometrische Gegenprobe verwendet einen einseitigen Ausschnitt mit 7.716 Dreiecken auf einem gekrümmten Rohr mit Öffnung, Absatz und konstruktiver Mulde. Der Test prüft die tatsächliche Abweichung an zwei gesetzten Kratern und die Position jedes verschobenen Punktes. Die getrennte Prüfung am Scheinwerferbügel verwendet die unverkleinerte Vierfarben-3MF und eine aus normalen Pinselgesten neu gewonnene Auswahl. [Messwerte und Grenzen](TrikeValidation.md)

Im iPhone-17-Pro-Simulator mit iOS 26.3.1 und Mobile Safari 26.3 lief der Viewer mit WebGL2. Die vollständige Vierfarben-3MF und die reproduzierte Auswahl mit 6.174 Faces ergaben im Viewer eine Ablehnung beim unpassenden Lochwerkzeug und eine Füllvorschau mit 17 verschobenen Punkten bei maximal 0,01149 mm. Die Auswahl blieb erhalten und Übernehmen war bei der Füllvorschau aktiv. Für diesen Vergleich wurden die im Desktopbrowser gewonnenen IDs über die vorhandene Formauswahl gesetzt. Im ersten Lauf lag das Ende des längeren Hinweises unter dem sichtbaren Dockausschnitt. Das Dock rückt bei einem Ergebnis jetzt so weit nach, dass Meldung und Übernahme bei ausreichender Höhe zusammen sichtbar sind. Im erneuten Lauf war der komplette Hinweis sichtbar. Zwei mit Apple XCTest ausgelöste Fingertipps auf den sichtbaren Vorschauknopf wurden in Safari als vertrauenswürdige Touch- und Klickereignisse erfasst. Eine getrennte Pinselgeste erfasste im Simulator 20.105 Dreiecke am synthetischen Testmodell. Der Simulator ersetzt keinen Test auf dem physischen iPhone. Die vollständige Node-Suite bestand mit 55 Tests.

## Einfachmodus (Beta R3)

56 Node-Tests bestanden. Bei identischer Auswahl und Stärke enthält der synthetische Test drei Vertiefungen. 100 % Empfindlichkeit erfasst alle drei, 70 % die mittlere und große und 0 % nur die große. 100 % und der bisherige Expertenpfad liefern dieselben Koordinaten. Alle bestehenden Form-, Wand- und Kollisionsprüfungen bleiben wirksam.

Im WebGL2-Browsertest wurde eine Expertenmarkierung in den Einfachmodus übernommen. Ein absichtlich fehlgeschlagener Sicherungsvorgang ließ die Markierung für den nächsten Versuch nutzbar. Änderungen am Regler, direkte Übernahme und Rückkehr funktionierten. Nach einem neuen echten Touch-Pinselpunkt funktionierte die Reparatur auch mit im Hintergrund eingestelltem Experten-Rohrstreifen und aktivierter Subtraktion. Prüfbefehl `node tests/surface-browser-v214.cjs`. Vollmodell und Grenzen stehen im [Trike-Bericht](TrikeValidation.md).

## Breite Markierung aus dem R3-Nutzerbericht

Zwei anhand des iPhone-Fotos nachgezogene Strichpaare am realen Vierfarbenmodell reproduzierten in R3 die gemeldete Ablehnung. Die Wiederholungen verwenden denselben Bildausschnitt und dieselben Strichkoordinaten. GPU-Treffer, verbundene Auswahl und angehobene Punkte werden getrennt gezählt. Kratertiefen werden an festen Bildstrahlen im Vorher- und Nachhermodell gegen dieselbe umgebende Ausgangsgeometrie gemessen. Die tiefste Stelle im fixierten Rand geht gesondert in die Auswertung ein. [Messwerte und Grenzen](TrikeValidation.md)

Im mobilen Browsertest bleibt nach einem Reparaturversuch auf einer ebenen Stelle die Auswahl erhalten. Der Status erklärt das Ergebnis neben der Schaltfläche. Die Liste gespeicherter Projektstände erhält bei dieser Nulländerung keinen zusätzlichen Eintrag.

## R5 · Einfachmodus mit lokaler Neuvernetzung

75 automatische Tests und der separate WebGL2-Browsertest bestanden.

Der automatisierte Lauf `node --test tests/*.test.cjs` prüft unter anderem die gespiegelte Beule auf einer gekrümmten Wand, den geschlossenen Körper mit Durchgang, eine fremde Strebe im Pinselbild, die mit einer unsicheren Schulter verwechselbare Nut, die Kontamination eines Schulterquadranten, eingehüllte Kleinteile, Naht, Topologie, beide Farbeltern und das Abstandslimit im Dreiecksinneren. `node tests/surface-browser-v214.cjs` prüft den vollständigen Einfachmodus, einen fehlgeschlagenen Sicherungsversuch, die Wiederholung, Undo, die Cache-Dateiliste und das scrollbare Dock bei 390 CSS-Pixeln.

Das vollständige Vierfarben-Trike wurde in Desktop-Chrome und in Mobile Safari auf dem iPhone-17-Pro-Simulator bearbeitet, exportiert, wieder importiert und über die Sicherung zurückgesetzt. Die Simulator-Markierung umfasst 2.938 Dreiecke. 832 wurden durch 468 ersetzt. 148 orientierte Nahtkanten, null neue Nullflächen und die vollständige Rückkehr zum Original wurden geprüft. Sieben ovale Querschnitte ergaben maximal 0,00052 mm Änderung der kleinen Breite. Die große Breite und der gemessene Freiraum blieben erhalten. Der tatsächlich ausgeführte Code, beide RGB-Ströme, der reguläre Export, die erneuten Geometriedaten, die Rückkehr zum Originalbild und der Integritätsvalidator wurden geprüft. Beim mittleren Messstrahl in der Touch-Markierung blieb eine Rinne mit 0,03422 mm. Vier Alternativen erzeugten dort deutlich schärfere Anschlusskanten. Die tiefste ursprüngliche Stelle mit 0,08822 mm erreichte auch im Simulator die geschätzte Schulterhöhe (0,01139 mm darüber). Ein physisches iPhone steht als gesonderter Praxistest aus. [Desktop-Messungen und Messmethode](TrikeValidation.md)

Im Desktop-Lauf über beide Markierungen mit Export lag der höchste im Abstand von 1,25 Sekunden beobachtete Summenwert des residenten Speichers der Chrome-Prozesse bei 2.129 MiB. Gemeinsam genutzte Seiten können mehrfach enthalten sein. Kurze Spitzen zwischen den Stichproben sind unbekannt.

## R6 · Vergleich von 100 bis 200 % Empfindlichkeit

81 automatisierte Tests sowie der separate WebGL2-Browsertest bestanden. Geprüft wurden abgestufte Erkennung flacher Mulden, einzelne Ausreißer auf einer quantisierten Oberfläche, absichtliche Nuten und Bohrungen, benachbarte Teile, Farbgrenzen, die bisherige Reparatur bei 100 %, der Rückgriff auf diesen Stand bei einer abgelehnten Zusatzreparatur und die Wiederherstellung nach einer fehlgeschlagenen Sicherung.

Desktop-Chrome und Safari 26.3 im iPhone-17-Pro-Simulator (iOS 26.3.1) führten den normalen Ablauf auf dem vollständigen Vierfarben-Trike aus. Ein Touch-Zug im Simulator erreichte 200 %. Für die Paarvergleiche wurde pro Browser dieselbe Eingabemaske verwendet. Die 3MF-Exporte ließen sich erneut über die Dateiauswahl öffnen. Die Rücklese verglich die Koordinaten und Farben aller Dreiecksecken in ihrer logischen Reihenfolge. Die Blockaufteilung des GPU-Puffers darf sich beim Neuimport ändern. Die Wiederherstellung lieferte die ursprünglichen Geometrie- und Farbdaten. Die Prüfung im Simulator lässt die Bedienung und Speichergrenzen eines physischen iPhones offen. [Messungen am Bügel](TrikeValidation.md)

## R7 · Detailpinsel und Automatik

Der mobile Browsertest prüft die unveränderte Beschriftung „Markieren“ in beiden Tastenzuständen, den aktiven Detailpinsel und die Übereinstimmung von sichtbarer Strichbreite und übermitteltem Radius. Eine 82° geneigte sichtbare Nachbarfläche bleibt bei 200 % außerhalb der Markierung und wird bei 300 % erfasst. Fehlende Pixeltreffer begrenzen die Auswahl auch bei 300 %. Abgestufte synthetische Mulden prüfen die tatsächliche Wirkung des Reglers beim Auffüllen.

Die Gesamtmodelltests enthalten gezielte Gegenproben an schrägen Nuten, Sacklöchern, Durchgangsbohrungen und Kegelsenkungen mit zwei Netzringen. Weitere Tests prüfen verschiedene aktuelle und ursprüngliche Farben, getrennte Farbnähte, Mehrgruppenreparatur, unabhängige Nachbarobjekte, gesperrte Bearbeitung im Schnitt, leere Ergebnisse, Abbruch beim Auslesen und Rückgängig nach der Sicherung. Der vollständige Trike-Lauf wurde sowohl im Desktopbrowser als auch in Mobile Safari im Simulator wiederholt. [Ergebnisse am Originalmodell](TrikeValidation.md)

Ein simulierter GPU-Ladefehler nach beiden erfolgreichen Sicherungen stellte die ursprünglichen Grafikpuffer und Farben wieder her. Die Oberfläche zeigte die Wiederherstellung an. Beim Abbruch während der ersten blockweisen GPU-Auslese ging der nächste Start erneut durch sämtliche ursprünglichen Blöcke.

## V2.14 Beta R8

Die Testmodelle für die kamerafreie Suche enthalten einen verdeckten Taschenboden, einen unregelmäßigen Durchgang, eine getrennte Rückwand, einen erhabenen Gegenkörper und einen rotationssymmetrischen Hinterschnitt. Variierte Lage und Skalierung, begrenzte Prüfbudgets, schwierige Nähte sowie die Kombination von lokalen Ersatzflächen mit disjunkten Punktkorrekturen werden separat geprüft. Der Browserablauf verwendet den einfachen Gesamtmodell-Knopf. Beim Trike wurden die Ausgaben von 100 und 300 %, beide Farbströme, der reguläre 3MF-Rückimport und die vollständige Rückkehr aus der Sicherung untersucht. Mobile Safari 26.3 auf dem iPhone-17-Pro-Simulator meldete bei 300 % ebenfalls 27 Kratertaschen und 2.407 angehobene Punkte. Nach Rückgängig stimmten die ursprünglichen Grafikblöcke wieder überein. Ein physisches iPhone ist für R8 offen. [Messwerte und Prüfdaten](TrikeValidation.md)

Der abschließende Node-Lauf bestand 101 Tests. Der WebGL2-Browsertest prüfte an einem zusammenhängend geladenen Testobjekt mit 8.654 Dreiecken die gemeinsame Übernahme einer rekonstruierten Tasche und 39 Punktkorrekturen samt Farbzuordnung und Rückgängig. Eine separate Fläche im Füllvolumen verhinderte dort die Übernahme.

## V2.14 Beta R9

113 Node-Tests bestanden. Die neue gefaltete Referenzfläche prüft die Rinnenflanke an mehreren festen Strahlen, Farbgrenzen und die feste Naht. Weitere Gegenproben umfassen einen einzelnen rauen Grat, beabsichtigte scharfe Rippen, symmetrische Beulen, Nuten, Lochränder und eine dünne Nachbarwand unter dem Inneren eines Dreiecks. Die Priorität disjunkter Basisscheiben und der Erhalt bereits geprüfter manueller Punktbewegungen sind separat durch Regressionstests abgedeckt.

Der WebGL-Browsertest prüfte vier erreichbare Stärkeregler auf 390 Pixel Breite, den Aus-Zustand, markierungsfreie Übernahme und Rückkehr nach simuliertem GPU-Fehler. Bei einem schmalen separaten Nachbarobjekt im Wandprüfraum sperrte der Browser den Abtrag. Mobile Safari 26.3 auf einem iPhone-17-Pro-Simulator öffnete das ursprüngliche Vierfarben-Trike. Per Touch wurden 300 % Empfindlichkeit und alle vier Stärken auf 100 % eingestellt. Die Reparatur dauerte einschließlich Übernahme 28,5 s und meldete 2.407 Anhebungen, 25 Glättungen, 90 Abträge, 27 Taschen und eine angrenzende Rinnenflanke. Per Rückgängig stimmten die ursprünglichen Grafikblöcke wieder überein. Das physische iPhone bleibt offen. [Messwerte und Grenzen](TrikeValidation.md)

## V2.14 Beta R10

126 Node-Tests bestanden. Zwei unregelmäßige Krater auf einer gekrümmten Fläche, gedrehte und skalierte Varianten, eine glatte Schulter, eine durchlaufende Nut und eine konstruktive Bohrung dienen als Geometriegegenproben. Weitere Tests prüfen beide Farbströme, Stärkeeinstellung, die Rückwand als feste Referenz, erschöpfte Budgets und Raumkonflikte im kombinierten Modell. Ein einzelner gemeinsamer ortsfester Nahtpunkt wird bei strikter räumlicher Trennung korrekt zugelassen. Zwei nur zufällig lagegleiche Eckpunkte, sich kreuzende Bewegungsräume und fast aufgebrauchte getrennte Zwischenräume werden zurückgewiesen.

Der WebGL-Test prüfte den normalen Gesamtlauf an mehreren Objektgruppen, deren Farbherkunft, Sicherung und Wiederherstellung sowie den mit 390 Pixel Breite erreichbaren Werkzeugbereich. In Mobile Safari 26.3 auf dem iPhone-17-Pro-Simulator dauerte der unmarkierte Ein-Klick-Lauf am vollständigen Vierfarben-Trike mit 300 % Empfindlichkeit und allen vier Stärken auf 100 % einschließlich Übernahme 55,3 s. Ein Touch öffnete die Stärkeregler. Rückgängig stellte die Geometriepuffer des Originals exakt wieder her. Ein physisches iPhone wurde für R10 nicht vermessen. [Abnahme am Referenzmodell](TrikeValidation.md)

## V2.14 Beta R11 · 13. Dezember 2026

134 Node-Tests bestanden. Die neue Serie prüft getrennte raue Mulden, gedrehte Geometrie, beide Farbebenen, feste Punkte und die Ablehnung von regelmäßigen Schalen, Senkungen und Nuten. Weitere Tests decken den Vorrang früherer Punktänderungen, gemeinsam genutzte Rückwandbelege, überlappende Suchbereiche und einen bewusst erschöpften Strahlprüfvorrat ab.

Der WebGL-Test in Chrome 159 bestand mit STL, OBJ, GLB, getrennten Objektgruppen, GPU-Auswahl und Farbübernahme, Schnitt, Sicherung und Rückkehr nach simulierten Fehlern. Das Werkzeugmenü blieb bei 390 Pixel Breite ohne seitlichen Überlauf scrollbar. 137 Cache-Einträge wurden geprüft. Der [separate 3MF-Test](TrikeValidation.md) umfasst den Rückimport, einen Abbruch und die geometrische Auswertung.

Im iPhone-17-Pro-Simulator mit Mobile Safari 26.3 öffnete der Test das vollständige Vierfarben-Trike über den Drop-Pfad, stellte per Touch 300 % Empfindlichkeit und alle vier Stärken auf 100 % und führte den Gesamtmodelllauf ohne Markierung aus. Nach 107,0 Sekunden meldete der Viewer 2.398 Anhebungen, 25 Glättungen, 90 Abtragpunkte, 27 Taschen, 19 Gegenflanken, eine angrenzende Flanke und 33 weitere Vertiefungen. Die Rückkehr stellte die ursprünglichen GPU-Positionsprüfsummen wieder her. Dieser Lauf hat andere Werkzeugstärken als die Desktop-Gegenprobe. Ein physisches iPhone und ein Probedruck wurden nicht geprüft.

## R12 · Prüfstatus am 14.12.2026

| Stufe | Ergebnis |
|---|---|
| Implementiert | Optionale intelligente Tiefenreparatur im einfachen Menü für Markierung und Gesamtmodell, Bericht, begrenzte Kantenwechsel, zweiter Hub und Zeitmessung |
| Synthetisch | 148 Node-Tests und acht Python-Tests bestanden. Acht neue Node-Fälle umfassen unter anderem gedrehte gebogene Rohre bei zwei Maßstäben, veränderliche ovale Querschnitte, Nachbarrohr, offenen Rand, regelmäßige Nut, Endschutz, Farbmasken, Teilmengen und Kantenwechsel. |
| Tatsächliches Modell | Ein vierfarbiges Trike mit 2.268.770 Dreiecken. In drei gleichartigen Durchläufen je Version identische Änderungsdaten. Schutznachweise bestanden, sichtbares Ziel verfehlt. |
| Browser | Chrome 159 mit WebGL 2 und IndexedDB. Regulärer 3MF-Export, frischer Rückimport, Wiederherstellung und Abbruch geprüft. Synthetisch zusätzlich 390-Pixel-Ansicht, Umschalten, Bericht bei ungeeigneter Markierung, Sicherungsfehler, Schnitt, Gruppen, GPU-Auswahl, Dateiablage per Drag-and-drop und Offline-Cache mit 139 Einträgen. |
| Safari-Simulator | iPhone 17 Pro, Safari 26.3. Originalmodell unmarkiert bei 300 % und Tiefenstärke 100 % in einem Lauf bis Übernahme rund 104,3 s. 15 Abschnitte, 1.106 neu vernetzte Dreiecke und ursprüngliche GPU-Positionsprüfsumme nach Rückgängig. Modus programmgesteuert gewählt, Schaltfläche per Touch. |
| Physisches iPhone | Ausstehend. Kein Nachweis der realen Speichergrenzen oder Geräteleistung. |
| Veröffentlichung | Keine Freigabe. Stabile Seite und R11 unverändert. Kein Druckversuch. |

Zwei gespeicherte Detailpinselverläufe wurden am Vollmodell je bei 25 und 100 % geprüft. Bei 1.059 markierten Dreiecken ließ sich kein sicherer Abschnitt bestätigen. Bei exakt gleicher breiterer Maske von 1.185 Dreiecken wurden 27 bzw. 24 Punkte verschoben, je acht Dreiecke neu vernetzt. Größter Hub 0,003324 bzw. 0,005527 mm. Die Stärke steuert den Zielhub. Die abschließenden Prüfungen können bei höherer Stärke mehr Punkte ausschließen. Farben, Sicherung und Rückkehr wurden geprüft.

Reproduzierbare Tests aus dem Projektstamm über `node --test tests/*.test.cjs`, `python3 -B -m unittest discover -s tools -p 'test_r12*.py'` und `node tests/surface-browser-v214.cjs` mit installiertem Chrome. Die privaten Modellprüfungen sind separat in [R12-ContourValidation.md](R12-ContourValidation.md) beschrieben.

## R12b · Prüfstatus am 14.12.2026

| Stufe | Ergebnis |
|---|---|
| Implementiert | Lokale Fortsetzung an übernommenen Rohrabschnitten im manuellen und im automatischen Tiefenmodus. Anzahl und Zusatzpunkte im Bericht. |
| Synthetisch und Regression | 150 Node-Tests und acht Python-Tests erfolgreich. Die zwei zusätzlichen Fälle prüfen unter anderem Öffnungsrand, feste Enden, getrenntes Nachbarrohr, altes Ergebnis, Masken, beide Farbströme, fehlende oder gleichzeitig bewegte Gegenflächen, glatten Krümmer und Arbeitsgrenzen. |
| Tatsächliches Modell | Drei unmarkierte Läufe am vierfarbigen Original. Gleiche Änderungsdaten und Sicherungsinhalte. [Ergebnisse](R12-ContourValidation.md). Die tiefe Rinne bleibt sichtbar. |
| Desktop-Browser | Chrome 159 mit WebGL 2 und IndexedDB. Abbruch, Übernahme, Rückgängig, Wiederherstellung und vollständiger 3MF-Rückimport. 2.268.508 Ausgabedreiecke, vier Farben, 70 Blöcke mit bitgleicher Geometrie und Farbzuordnung. Beide internen Farbströme gegen die erwarteten Daten geprüft. |
| Bedienung und Fehlerfälle | Synthetischer Browserlauf einschließlich Import, Drag-and-drop, GPU-Auswahl, Gruppen, Schnitt, Sicherungsfehlern, 390-Pixel-Ansicht und Cache mit 140 Dateien bestanden. |
| Markierung am Original | Derselbe gespeicherte Detailpinselverlauf, gleiche 1.185 Dreiecke bei 25 und 100 %. 38 bzw. 36 Punkte bewegt, davon 11 bzw. 12 im Zusatzschritt. Je acht Dreiecke neu vernetzt. Größter Hub 0,003324 bzw. 0,005527 mm. Farben, Sicherung und Rückkehr geprüft. Ein größerer Hub kann zum Ausschluss zusätzlicher Punkte führen. |
| Safari im Simulator | Safari 26.3 auf simuliertem iPhone 17 Pro. Originalmodell per Drag-and-drop, Modus programmgesteuert und Gesamtmodell per Touch ohne Markierung. 100,7 s bis zur Übernahme in einem Lauf. Bericht mit 74 zusätzlichen Punkten auf vier Teilbögen. Nach Rückgängig stimmten die Prüfsummen der GPU-Positionen mit dem Ausgangszustand überein. |
| Physisches iPhone | Ausstehend. Die Simulatorzeit ist keine Gerätemessung. |
| Veröffentlichung | Entwicklungszweig. Keine Freigabe, kein Druckversuch. |

Die Befehle aus dem Abschnitt R12 gelten weiterhin. Die privaten Daten zur Messung am Original liegen getrennt vom Repositoryinhalt. [Vergleich und Einschränkungen](TrikeValidation.md).

## R12c · Teststand 15.12.2026

- `node --test tests/*.test.cjs` ergab 156 bestandene Tests. Sechs neue Tests in `tests/surface-basin-v214.test.cjs` prüfen eine echte Höhenkorrektur mit geschlossenem Anschluss, Drehung und Maßstab, zwei getrennte Mulden, Herkunft beider Farben, Reservierungen, Verschiebungsgrenzen, Bohrungen, Durchgang, fehlende Rückseite und einen eingeschlossenen Körper vor und nach einer vorausgehenden Bewegung.
- `python3 -B -m unittest discover -s tools -p 'test_r12*.py'` ergab acht bestandene Referenztests. `node tests/surface-browser-v214.cjs` bestand in Chrome 159 einschließlich Importproben, Wiederherstellung, zwei simulierten Sicherungsfehlern, Grafikfehler, mobiler Bedienung mit 390 Pixeln Breite und Cache. 141 Anwendungsdateien der lokalen Vorschau gegen den Prüfstand verifiziert.
- Drei vollständige unmarkierte Reparaturen des vierfarbigen Originals. Abbruch vor Übernahme, Wiederherstellung und Sicherungsblöcke geprüft. Beim ersten Lauf zusätzlich vollständiger 3MF-Download mit Rückimport über den Dateidialog sowie unabhängige Kontrolle aller Dreiecksecken und der Farbzuordnung. Vorher und nachher jeweils 70 geprüfte Blöcke. Der lokale Projektstand enthält beide Farbströme. 3MF ist kein Ersatz für die Projekthistorie.
- Manuelle Gegenprobe mit demselben gespeicherten Detailpinselverlauf auf 1.185 Dreiecken bei 25 und 100 % Tiefenstärke. Gleiche Auswahl, größter Hub 0,003324 und 0,005527 mm. Die beiden Ergebnisse stimmen in Auswahl, Bewegungen und Ersatzgeometrie jeweils byteweise mit R12b überein. Rückkehr zum Original in beiden Läufen.
- Safari 26.3 im Simulator eines iPhone 17 Pro, ein Gesamtlauf mit Originaldatei. Ohne Markierung meldet Safari ebenfalls 16 zusätzliche Mulden. Rund 105,5 s bis zur Übernahme. Prüfsummen der Positionspuffer nach Rückkehr identisch. Keine Übertragung der Chrome-Messungen auf reale Mobilgeräte. Ein physisches iPhone und ein Probedruck stehen aus.

[Geometrie und Laufzeiten](R12-ContourValidation.md) · [Kanalprüfung](TrikeValidation.md) · [Unabhängige Prüfung](ClaudeReview.md)

## R13 · 15.12.2026 · Automatische Flächen und Kanten

Die 16 zusätzlichen Fälle in `tests/surface-reconstruct-v214.test.cjs` nutzen das reproduzierbare Raster aus `tests/surface-slab-v214.cjs`. Es hat 25 × 25 Punkte je Seite und 0,25 mm Rasterabstand. Der Algorithmus erhält keine Referenzfunktion. Die Nachprüfung vergleicht die Eckpunkthöhen mit der bekannten Funktion, die gerichteten Randkanten und die geschlossene Gesamtvernetzung. Die Eingabe bleibt unverändert.

| Synthetisches Beispiel bei 300 % Empfindlichkeit und 100 % Stärke | Größter Höhenfehler vorher | Danach | Dreiecke im Eingriff |
|---|---:|---:|---:|
| Ebene mit Krater | 0,458 mm | unter 0,001 mm | 30 → 30 |
| Sattel mit Krater | 0,458 mm | 0,0026 mm | 30 → 30 |
| Gerade konvexe Kante mit versetztem Netz | 0,458 mm | unter 0,001 mm | 30 → 42 |
| Kuppel mit Beule | 0,458 mm | 0,0032 mm | 30 → 30 |

Die versetzte Kante benötigt sechs gemeinsam genutzte Teilungspunkte. Weitere Prüfungen betreffen beide Vorzeichen auf glatten Grundformen, eine gedrehte Fläche, halbe Stärke, deaktivierten Abtrag, beide Farbströme und eine Punktsperre. Offene Fläche, ebene Sackmulde, Nut, glatte Erhebung, ebene Kuppe, Wiederholung, dünne Rückwand und versetzte Rückwandspitze blieben in diesen Beispielen erhalten. Die Werte sind Eckpunktfehler dieser Testgeometrien. Sie begründen keine allgemeine Genauigkeit.

172 JavaScript-Tests mit `node --test tests/*.test.cjs` und acht Python-Tests mit `python3 -B -m unittest discover -s tools -p 'test_r12*.py'` bestanden. `node tests/surface-browser-v214.cjs` bestand in Chrome 159 einschließlich Import, Schnitt, Gruppen, GPU-Auswahl, Speicherfehlern, Offline-Wechsel und mobiler Breite 390 px. Die neue mobile Probe öffnet eine geschlossene Platte als Projekt. Sie prüft den ausgeschalteten Abtrag, die Sperre bei einem separaten Nachbardreieck unter der Fläche und die erfolgreiche Übernahme mit zwei Sicherungen bei freier Umgebung.

## R14 · 15.12.2026 · Prüfung der Außenkontur

- Implementiert im Worker der separaten Beta. Nur die automatische Tiefenreparatur führt den neuen Schritt aus. Kein Wechsel der Standardeinstellung.
- Synthetisch geprüft mit `node --test tests/*.test.cjs` (180 bestanden), `python3 -B -m unittest discover -s tools -p 'test_r12*.py'` (8 bestanden). Die acht neuen Tests in `surface-envelope-v214.test.cjs` prüfen unter anderem Resttiefe auf drei Grundformen, unveränderte Randpunkte, Durchgang durch einen geschlossenen Körper, ein Hindernis zwischen Prüfstrahlen, geschützte Flächen, Farbgrenzen in beiden Datenströmen, Hubgrenzen, ungültige Zuordnungen und atomare Nachfüllung.
- Browserprüfung über `node tests/surface-browser-v214.cjs` bestanden. Bei 390 Pixel Breite keine zusätzliche horizontale Ausdehnung. Zwei simulierte Sicherungsfehler und 143 Cache-Dateien geprüft. Lokale Testseite aus denselben 143 Dateien separat per SHA-256 abgeglichen.
- [Drei Vollmodellläufe](R12-ContourValidation.md) im Chrome-Browser bestanden. Erster Lauf mit Download und vollständigem Rückimport der 3MF, unabhängigem Vergleich der Eckpunkte und Farben sowie erneuter Anzeige über WebGL. Lokale Projektsicherung, Abbruch, Rückkehr und beide Farbströme geprüft. Die zusätzliche Geometrieprüfung fand keine Kollisionspaare an den geänderten Dreiecken. Eine globale Druckfreigabe folgt daraus nicht.
- Manueller Vergleich am Trike mit demselben gespeicherten Strich und 1.185 markierten Dreiecken bei 25 und 100 % Stärke. Größter Hub 0,003324 und 0,005527 mm. Die sechs Änderungsdaten einschließlich Geometrie und Elternzuordnung waren jeweils bytegleich zu R13.
- Safari 26.3 im iPhone-17-Pro-Simulator mit der vollständigen Originaldatei. Touch-Bedienung, Gesamtmodelllauf ohne Markierung, 37 Eingriffe der Außenkontur, etwa 123,4 s bis zur Übernahme. Rückkehr auf die ursprünglichen Grafikdaten bestätigt. Gerätetest mit einem physischen iPhone, Probedruck und stabile Freigabe offen.
- [Am Bügel](TrikeValidation.md) ist eine Verbesserung in einem weiteren Feld belegt. Die stärksten Restvertiefungen bleiben bestehen. Die angestrebten 500 verbesserten Proben und eine maximale Resttiefe unter 0,05 mm sind nicht erreicht.

## R15 · 15.12.2026 · Automatischer Kraterverschluss

- `node --test tests/*.test.cjs` bestand 187 Tests, `python3 -B -m unittest discover -s tools -p 'test_r12*.py'` acht. In `tests/surface-closure-v214.test.cjs` besitzen vier Paare mit 5, 7, 9 und 11 Sektoren jeweils dieselbe Öffnung. Nur die Sacktasche mit belegtem Boden wird ersetzt. Weitere Gegenproben betreffen Farbdaten beider Stände, gesperrte Stützflächen, Hubgrenze, eine benachbarte Fläche und ausgeschöpfte Suchbudgets.
- `node tests/surface-browser-v214.cjs` bestand einschließlich zweier simulierter Speicherfehler, 144 Cache-Ressourcen und Layout bei 390 CSS-Pixeln. Lokale R15-Vorschau mit identischen Prüfsummen aller 144 App-Dateien. Private und Git-Pfade liefern HTTP 404.
- Drei Chrome-159-Läufe am vierfarbigen Original ohne Auswahl über „Gesamtes Modell reparieren“. Empfindlichkeit 300 %, Tiefenstärke 100 %, Auffüllen und Rekonstruktion je 100 %, Glätten und Abtragen aus. Laufzeiten 95,514 / 95,874 / 96,501 s. Höchster beobachteter RSS-Stichprobenwert 2.270,5 MiB. Kein geräteübergreifender Geschwindigkeits- oder Speichergrenzwert. Abbruch, Übernahme, Sicherungen und Rückkehr zum Original geprüft. Alle drei Läufe mit identischen Änderungsdaten. Erneuter 3MF-Import mit 2.269.288 Dreiecken, vier Farben und exakten Eckpunkt- und Farbwerten. Beide lokalen Farbströme unabhängig geprüft.
- Der identische breite Detailpinselstrich über 1.185 Dreiecke mit 25 und 100 % ergibt wie R14 maximal 0,003324 und 0,005527 mm Hub. Jeweils identische Geometrie- und Elternbezüge zum entsprechenden R14-Lauf, Rückkehr zum Original geprüft.
- Safari 26.3 im iPhone-17-Pro-Simulator mit vollständigem Original und ohne Markierung. Sechs gemeldete Verschlüsse, 114,1 s bis zur Übernahme. GPU-Prüfsumme nach Rückgängig wieder wie vor dem Lauf. Keine Abnahme auf einem physischen Telefon, kein Probedruck und keine allgemeine Freigabe sämtlicher Formtypen.

[Geometrie und Grenzen](R12-ContourValidation.md) · [Bügel und Nachbarkanal](TrikeValidation.md).

## R16 · 15.12.2026 · Millimeterbereich

- 189 Tests mit `node --test tests/*.test.cjs` sowie acht Python-Tests bestanden. Der erweiterte Einzeltest `node --test tests/surface-closure-v214.test.cjs` umfasst auch zwei maßstäbliche Varianten derselben Öffnung knapp unter und knapp über 1 mm. Bei einem Bereich von 0,99 bis 1,00 mm wird ausschließlich die kleinere geschlossen. Zusätzliche Gegenproben mit 0,00 bis 0,00 mm, umgerechneten Einheiten, ungültigen Werten, größerem Krater und durchgehender Öffnung.
- `node tests/surface-browser-v214.cjs` bestand in Chrome einschließlich 390 CSS-Pixeln, unbekannter OBJ-Einheit, gegenseitiger Begrenzung beider Schieber, unveränderter Markierung und zwei simulierter Speicherfehler. Alle 144 von der Vorschau ausgelieferten App-Dateien stimmten mit den archivierten Prüfsummen überein. Private Modell- und Git-Pfade waren nicht abrufbar.
- Safari 26.3 im iPhone-17-Pro-Simulator mit zwei synthetischen Objekten und 16.384 Dreiecken. Bereich eingeschaltet und per Touch von 1,00 auf 0,99 und zurück auf 1,00 mm geändert. Panel ohne horizontales Überlaufen. Vollständige Reparatur und Rückkehr zur vorherigen GPU-Prüfsumme bestanden. Physischer iPhone-Test offen.
- Unverändertes vierfarbiges Referenzmodell in Chrome. Bei 0,00 bis 1,00 mm bitgleiche Punkt-, Dreiecks-, Masken- und Elternbezüge zum R15-Lauf. Browserexport nach erneutem Einlesen mit vier Farben und 2.269.288 Dreiecken. Manueller Detailpinsel bei 25 und 100 % mit identischen Ergebnissen zu R15. [Teilbereiche und Durchgang](TrikeValidation.md).

## R17 · 15.12.2026 · Rinnen und Risse

* 196 Node-Tests und acht Python-Tests bestanden. Neue Gegenproben in `tests/repair-width-v214.test.cjs` betreffen gedrehte und parallele Rinnen, Schrägen, Messgrenzen, ungültige Einheiten, gepaarte Flanken, vollständige Elternzuordnung, beide Farbströme und einen Fremdkörper im offenen Spalt. `tests/surface-envelope-v214.test.cjs` prüft die Vererbung eines Ausschlusses bei einer zweiten Rekonstruktion.
* Chrome mit WebGL und IndexedDB über `node tests/surface-browser-v214.cjs`. Ein 5 × 1 mm großer offener OBJ-Spalt bleibt ohne Einheitenwahl gesperrt. Bei 0,99 mm kein Vorschlag, bei 1,00 mm ein Vorschlag. Änderung der Grenze verwirft den Plan. Übernahme mit Bestätigung von acht auf zehn Dreiecke und Rückkehr zu acht. Die Tests umfassen Import, Drag-and-drop, Sichtschutz, GPU-Auswahl, Gruppen, Sicherungsfehler und Offline-Aufruf beider Betas. 145 Cache-Einträge. Bei 390 px Breite kein horizontaler Überlauf.
* Safari 26.3 im iPhone-17-Pro-Simulator mit 16.384 Dreiecken in zwei Gruppen. Beide Breitenregler per Touch von 1,00 auf 0,99 und zurück, Steuerelemente innerhalb der Dockbreite, Gesamtmodelllauf und Rückkehr zum vorherigen GPU-Stand. Nach der letzten Änderung der Ausschlussvererbung wiederholt. Der vollständige Trike-Test lief in Chrome.
* [Trike-Prüfung](TrikeValidation.md) und [Bedienung](LocalSurfaceRepair.md). Physisches iPhone, Probedruck und stabile Freigabe offen.

## R18 · 15.12.2026 · Restmulden

199 Node-Tests und acht Python-Tests bestanden. Neue Gegenproben in `tests/surface-closure-v214.test.cjs` prüfen stufenweise Füllhöhen, unveränderte Nähte und Eltern, einen abgewiesenen Zwischenstand, echte Durchgänge, einen ebenen Boden unter einem Hinterschnitt, Breitenfilter, gesperrte Stützflächen sowie beide Farbströme. Mobiler Chrome-Test mit 390 px Breite und 145 Cache-Dateien bestanden. Safari 26.3 im iPhone-17-Pro-Simulator mit 16.384 Dreiecken prüfte den Touch-Regler von 0 auf 100 %, die Breitenwahl und die Wiederherstellung. Es gab dabei keine zusätzliche freigegebene Restmulde.

[Trike am Desktop](TrikeValidation.md) in drei Chrome-Läufen geprüft. Abbruch, Sicherung und Wiederherstellung von Geometrie und Farbblöcken bestanden. Keine neue lokale Nullfläche, keine erkannte neue Kollision, keine neue Naht über 60° und keine Umkehr in den geprüften Änderungen. Im 100-%-Lauf stimmen alle Eckpunkte und Farbwerte des erneut importierten 3MF-Exports mit dem erwarteten Stand überein. Das vollständige Trike wurde in dieser Runde nicht auf einem physischen iPhone getestet.

## R19 · 15.12.2026 · Getrennte Wandflächen

202 Node-Tests und acht Python-Tests bestanden. In `tests/surface-closure-v214.test.cjs` treffen sich zwei geschlossene Taschen nur an einer Spitze. Der hintere Fächer bleibt unverändert. Eine abgebrochene Kante, eine gesperrte Spitze, eine Farbgrenze im zweiten Fächer, ein zu enger Größenbereich und ein nur punktförmig anliegender Fremdkörper verhindern die Übernahme. 16.001 Punktkontakte prüfen den Rückfall bei unvollständigem Fächerverzeichnis.

Chrome 159 mit 390 px Breite prüfte unter anderem die 145 Cache-Dateien, GPU-Rückkehr und Sicherungsfehler. Safari 26.3 im iPhone-17-Pro-Simulator prüfte am 16.384-Dreiecke-Modell die Füllhöhe von 0 bis 100 %, die Rinnenbreite, die Darstellung und die Rückkehr. Dort wurde keine zusätzliche Restmulde freigegeben. Der [Trike-Volltest](TrikeValidation.md) lief auf dem Mac im Desktop-Browser. Das Vollmodell auf physischem iPhone und eine Druckprobe bleiben offen.

## R20 · 15.12.2026 · Offene und verdeckte Flanken

208 Node-Tests und acht Python-Tests bestanden. Die sechs Fälle in `tests/surface-rims-v214.test.cjs` prüfen eine Falte mit fester Öffnung im Vergleich zu einer eingeschlossenen Falte, fehlender Rückwand, getrennter Gegenfläche, geringem Abstand und glatter Form. Getestet wurden außerdem Teilhöhen, Verschiebungsgrenze, Breitenfilter, beide Farbströme, Sperren, ein Lauf ohne vorherige Treffer sowie Strahlrichtung und erschöpftes Budget. Chrome 159 bei 390 px Breite prüfte Cache, GPU-Rückkehr und Sicherungsfehler. Safari 26.3 im iPhone-17-Pro-Simulator prüfte am Modell mit 16.384 Dreiecken Regler, Breitenwahl und Rückkehr. Dort wurde keine zusätzliche Restmulde freigegeben.

[Trike am Mac](TrikeValidation.md) mit 100, 75 und 0 % Füllhöhe über den regulären Button geprüft. Beobachtete Laufzeiten rund 112, 102 und 102 Sekunden. Höchster Stichprobenwert der Prozessspeichersumme bei 100 % rund 2.111 MiB, kein zeitlich lückenloser Spitzenwert. Das Programm meldet weiter eine Prüfgrenze. Abbruch, Rückkehr, Sicherung und 70 Datenblöcke einschließlich beider Farbströme geprüft. Keine neue Nullfläche, gefundene lokale Überschneidung oder zusätzliche Naht über 60°. Unveränderte Daten außerhalb der gemeldeten Bereiche. Der 100-%-Export wurde unabhängig eingelesen und im Browser wieder geöffnet. Koordinaten und Farben stimmten überein. Beim markierten Pinselvergleich mit 25 und 100 % waren Auswahl, Punktdaten, Dreiecke und Eltern zur jeweiligen R19-Probe bytegleich. Vollmodell auf physischem iPhone und Druckversuch bleiben offen.

## R21 · 15.12.2026

211 Node-Tests und acht Python-Tests bestanden. Die neue Gegenprobe prüft ein gebogenes ovales Profil neben einer zweiten Strebe, positive und negative Abweichungen zur bekannten Sollform, Ausdehnung des Detailstrichs, beide Farbströme und gesperrte Flächen. Eine rechteckige Platte prüft eine Delle und eine Spitze, den fixierten Rand, die ebene Gegenseite, einen steilen Boden mit fixierter Lippe sowie die fehlende Rückseite.

Chrome mit 390 Pixel breitem Viewport prüfte den Moduswechsel, das einzelne sichtbare Einstellfeld, seine Trefferfläche und 145 Cache-Dateien. Im iPhone-17-Pro-Simulator mit Safari 26.3 wurde am Modell mit 16.384 Dreiecken die Stärke per Touch von 100 auf 5 und zurück gestellt. Übernahme und Rückkehr zum ursprünglichen Grafikpuffer bestanden. Kein Test des Vollmodells auf einem echten iPhone.

Die drei Browserläufe am [Trike](TrikeValidation.md) prüften Abbruch, Übernahme und vollständige Wiederherstellung. Unveränderte Außenbereiche und Farbströme, keine neuen Nullflächen, übereinstimmende orientierte Anschlusskanten, keine neuen starken Knicke oder Kollisionen im Prüfumfang. Ausgabe bei voller Stärke mit 2.269.336 Dreiecken, vier Farben und +0,06083 mm³. Die exportierte 3MF wurde erneut über den Dateidialog geladen und unabhängig rückgelesen. In allen drei Läufen meldete die Suche eine Prüfgrenze. Ein vollständig untersuchtes Modell garantiert keine Bearbeitung jeder einzelnen Schadstelle. Keine Druckabnahme.

Chrome 159 im Headlessbetrieb mit SwiftShader brauchte vom Start der Gesamtmodellreparatur bis zur Meldung der Übernahme rund 123 s bei 100 %, 102 s bei 75 % und 102 s bei 25 %. Die größte stichprobenartig beobachtete Summe des residenten Speichers der jeweiligen Chrome-Prozessgruppe betrug rund 2.095, 2.191 bzw. 2.144 MiB. Parallele Tests, gemeinsam genutzte Speicherseiten und Stichprobenabstände begrenzen die Aussagekraft. Keine garantierte Spitzenbelegung oder Geräteleistung.

## R22 · Vollkörperprüfung vom 15.12.2026

`tests/surface-solid-v214.test.cjs` erzeugt einen elliptischen Schaft mit vier rücklaufenden Tunneln und zusätzlichen Dellen. Die Gegenproben umfassen einen einzelnen Tunnel, eine offene Naht, ein intaktes Profil, ein eingeschlossenes Fremdteil, einen durchgängigen Innenkanal und einen benachbarten Kanal. Die Tests prüfen unter anderem beide Farbströme, Sperren, Elternzuordnung, Euleränderung und bei zwei Reglerstellungen 144 einzelne Radialrichtungen. Ein zunächst fälschlich als Kollision bewertetes Dreieckspaar hatte genau eine gemeinsame Ecke. Die jetzige Prüfung verwendet dafür eine exakte Trennebene ohne zusätzliche Toleranz.

214 Node-Tests und acht Python-Tests bestanden. Chromium prüfte unter anderem Import, Auswahl, Schnitt, Gruppen, Vorschau, Sicherungsfehler, Wiederherstellung, mobile Dockbreite und den Cache mit 146 Dateien. Im iPhone-17-Pro-Simulator mit Safari 26.3 wurden 16.384 Dreiecke in zwei Objekten, Touch-Bedienung, Stärkeregler und Rückkehr geprüft. Dort wurde kein Vollkörperabschnitt freigegeben. Der reale Modelltest lief auf dem Mac im automatisierten Chrome-Browser mit SwiftShader. Keine vollständige Prüfung am physischen iPhone und keine Druckprobe.

Am Original ergab derselbe manuelle Detailstrich 1.185 direkte und 709 ergänzte Dreiecke. Bei 25 % bewegten sich 96 Punkte um höchstens 0,00435 mm, bei 100 % 93 Punkte um höchstens 0,01253 mm. Beide Male wurden Geometrie und Farbstände wiederhergestellt. Der automatische Vollkörperlauf und seine Grenzen stehen in [TrikeValidation](TrikeValidation.md).

## R22a · 15.12.2026

215 Node- und acht Python-Tests bestanden. Der neue synthetische Fall prüft genau eine Nachmessung an einer streifenden Falte, Ablehnung einer größeren Verzweigung und Erhalt des intakten Profils. Browserprüfung einschließlich GPU-Rückkehr, Sicherungsfehlern, mobiler Breite und Cache mit 146 Dateien. Im iPhone-17-Pro-Simulator mit Safari 26.3 liefen die Touch-, Regler- und Wiederherstellungstests am kleinen Zweigruppenmodell. Kein Test am physischen iPhone.

Vollmodell im automatisierten Chrome auf dem Mac mit SwiftShader. Beim Original alle sechs Änderungsfelder und die gesicherten Modellblöcke identisch zu R22. Beim vorreparierten Modell 2.273.018 Dreiecke nach der Reparatur. Im Messlauf 2.774 identische gerichtete Ersatzrandkanten, erwartete Euleränderung +61, keine neue Nullfläche, keine erkannten Schnittpaare an den geänderten Dreiecken und unveränderte Geometrie außerhalb des Arbeitsbereichs. Beide Farbströme und Positionen gegen die 70 Sicherungsblöcke geprüft. Abschlusslauf nach Budgetkorrektur mit identischen Änderungsfeldern und Modellblöcken. Abbruch, Rückkehr, 3MF-Export und erneuter Import mit vier Farben und allen 70 Grafikblöcken geprüft. [Trike-Grenzen](TrikeValidation.md)

## R23 · Abschlusskontrolle

`node --test --test-concurrency=1 tests/*.test.cjs` mit 220 bestandenen Tests einschließlich fünf Anschlussprüfungen. Dazu acht Python-Prüfungen, die mobile Browserprüfung mit 147 Cache-Dateien, GPU-Fehler und simuliertem Sicherungsfehler sowie die Bedienprobe im iPhone-Simulator. Die beiden unmarkierten Modellläufe und ihre Grenzen stehen in [TrikeValidation.md](TrikeValidation.md). Die tiefe Reststelle am Übergang bleibt bestehen. Keine stabile Freigabe.

## R24 · 16.12.2026 · Freie Außenkonturen

16 neue Tests in `tests/surface-freeform-v214.test.cjs`. Dieselbe lokale Beschädigung liegt auf sechs geschlossenen Prüfkörpern mit ebenem oder rechteckig begrenztem Feld, ovalem Querschnitt, wechselnder Krümmung, Freiform und Kuppel. Direkt und über `Auto.scan/repair` jeweils ohne erkannten Vollkörper. Die neuen Eckpunkte weichen in Prüfrichtung weniger als 0,035 Modelleinheiten von der bekannten Referenz ab. Der direkte Test überprüft zusätzlich das Ersatznetz. Die Formen belegen eine Auswahl von Geometrien.

Gegenproben für Durchgang, plane und konische Sackbohrung, eingeschlossene Fremdgeometrie, Grat, Sperren, beide Farbströme und Prüfkosten. Eigene Prüfungen für Nahtzusammensetzung und entfallene Punktkontakte. Gesamtlauf `node --test --test-concurrency=1 tests/*.test.cjs` mit 236 erfolgreichen Tests, dazu acht Python-Tests. Browserprüfung über `node tests/surface-browser-v214.cjs` mit Importen, mehreren Gruppen, GPU-Rückkehr, simulierten Sicherungsfehlern, 390 px Breite und 148 Cachedateien. Touch-, Scroll- und Rückkehrprobe in Safari 26.3 im iPhone-17-Pro-Simulator mit synthetischem Modell. Die [Trike-Messungen](TrikeValidation.md) erfolgten auf dem Mac.

## R25 · 16.12.2026

241 Node-Tests und acht Python-Tests erfolgreich. Die neue Datei `tests/surface-fair-v214.test.cjs` prüft die asymmetrische Delle, Drehung, Stärke, Höhenbegrenzung, unveränderte Eingabedaten, regelmäßige Nut, Nutende, Kreuzung, Kante, quadratische Mulde, Kegelsitz, fehlende und zu dünne Rückwand, Farbströme, Sperren, frühere Bearbeitungen und die Trennung von anderen Betriebsarten. Mobile Chromium-Prüfung bei 390 CSS-Pixeln mit 149 Cache-Dateien und zwei simulierten Speicherfehlern bestanden. Die lokale Vorschau lieferte alle 149 Dateien mit identischer Prüfsumme und sperrte die geprüften internen Pfade. [Messwerte beider Vollmodelle](TrikeValidation.md) und [Verfahrensgrenzen](R25-Contour.md).

Safari 26.3 im iPhone-17-Pro-Simulator mit 16.384 Dreiecken in zwei Objekten. Der erste schnelle Wechsel von 0,99 auf 1,00 mm am Rinnenregler endete ohne bestätigte Änderung. Mit 0,55 statt 0,18 s Wartezeit nach dem Scrollen funktionierten Plus/Minus, Konturstärke 100 → 5 → 100 %, Reparatur, GPU-Rückkehr und Rissregler. Ursache des ersten Zeitablaufs ungeklärt. Keine Änderung der Touch-Bedienung. Kein Trike-Lauf auf einem physischen iPhone.

## R26 · 16.12.2026

249 JavaScript-Tests mit `node --test --test-concurrency=1 tests/*.test.cjs` und acht Python-Tests mit `python3 -B -m unittest discover -s tools -p 'test_r12*.py'` bestanden. Acht Tests in `tests/surface-throat-v214.test.cjs` prüfen unter anderem Maßstab und Drehung, Taschen mit und ohne zweiten Ausgang, benachbarte Bohrungen, Gegenkörper, Farbe, feste Ränder, unvollständige Regionen und doppelte Eingangs-IDs.

`node tests/surface-browser-v214.cjs` mit Chromium, 390 Pixel Breite, Vorschau, Rückkehr, GPU, zwei simulierten Speicherfehlern und 150 Cache-Dateien bestanden. Safari 26.3 im iPhone-17-Pro-Simulator mit 16.384 Dreiecken prüfte Touch-Bedienung, Rinnen- und Rissbreite, Konturstärke, Reparatur und GPU-Rückkehr mit Pause nach dem Scrollen. Kein Vollkörper an diesem kleinen Prüfkörper. Weder schneller Wechsel ohne Pause noch Trike auf physischem iPhone abgenommen.

Zwei vollständige Chromium-Läufe mit den privaten Trike-Dateien. Abbruch ohne geänderte Sicherung, Wiederherstellung und erneuter Browserimport der 3MF mit vier Farben und je 70 geprüften Grafikblöcken erfolgreich. Beide Farbströme in der Sicherung kontrolliert. [Messwerte und Grenzen](TrikeValidation.md).
