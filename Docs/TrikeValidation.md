# Prüfung am Vierfarben-Trike

Am 10.12.2026 wurde die vom Nutzer nachgereichte Vierfarben-Farbeditor-Datei im Originalmaßstab geprüft. Die 3MF enthält 2.268.770 Dreiecke und 1.127.590 Eckpunkte. Der tatsächliche Viewerimport ergab eine Gruppe, 70 Geometrieblöcke und vier RGB-Werte. Die exakte koordinatenbasierte Indexierung ergab dieselbe Eckpunktzahl. Die 3MF enthält keine separat gespeicherte Reparaturmaske. Die beiden unten beschriebenen Testflächen wurden am sichtbaren Lenker gewählt. Ob sie genau der ursprünglich gemeinten Markierung entsprechen, ist offen.

Alle ungerichteten Kanten des originalen Indexstroms wurden gezählt. Null Kanten sind offen. Sechs Dreiecke wiederholen mindestens einen Vertexindex. Dadurch treten drei Kanten mit identischen Endpunkten und sechs mehr als doppelt belegte Kanten auf. Ohne diese sechs Dreiecke hat jede verbleibende Indexkante zwei Inzidenzen. Insgesamt haben 22 Dreiecke geometrisch Fläche null. Der lokale Test behält diese Bestandsfehler außerhalb der Arbeitszone bei.

## Messverfahren

- **Test A, Füllpinsel am Lenkerbogen.** Eine lokale Sichtmaske enthält 333 Originaldreiecke. Für jedes Querprofil wurde aus zwei unveränderten Schulterstreifen ein quadratischer Tiefenverlauf bestimmt. 10.407 Strahlen im inneren Streifen wurden vor und nach dem Eingriff mit identischer Projektion verglichen. Das zu prüfende Füllverfahren erhielt diese unabhängige Tiefenreferenz nicht. Weitere drei Ebenenschnitte prüfen Durchmesser und minimale Breite der Rohrkontur.
- **Test B, gekrümmtes Rohr am gegenüberliegenden Lenker.** Zwischen zwei axialen Schnitten liegen 8.857 kantenverbundene Dreiecke, über den Umfang verteilt. Die untersuchte Mittellinienlänge beträgt etwa 8,99 mm. In 13 festen Stationsebenen wurden die tatsächlichen Dreiecke geschnitten. In jeder Ebene wurde der Radius auf 360 gleichmäßig verteilten Winkeln gemessen. Als Vergleichsform dient pro Station ein robuster Fourier-Fit zweiter Ordnung am ursprünglichen Umfang. Damit können Exzentrizität und eine elliptische Grundform im Referenzmaß berücksichtigt werden. Die Vergleichsform ist für beide Zustände identisch. Berichtet wird der positive radiale Rückstand. Gemessen wurden außerdem größter und kleinster Feret-Durchmesser sowie der Abstand zur nächstgelegenen getrennten Schnittkontur.
- **Sichtkontrolle.** Kamera, Projektion, Bildausschnitt, Beleuchtung und Darstellungsfarbe sind für jedes Vorher-Nachher-Paar identisch. Der Detailausschnitt B zeigt dieselbe Stelle wie bei der beanstandeten frühen Berechnung. Ein zweites Paar zeigt die Nachbarstrebe. Es handelt sich um Renderings der tatsächlichen Dreiecke. Die Quelle und die resultierenden Prüfbilder verbleiben im privaten Projektprüfordner.
- **Facetten.** Zusätzlich zur Kratertiefe wurden die Winkel zwischen Normalen benachbarter Dreiecke geprüft. Für den Vergleich werden dieselben Kanten mit mindestens einem verschobenen Nachbarface im Originalindex ausgewertet. Für neu erzeugte Faces werden die Orientierung zum Elterndreieck und die tatsächliche Zahl flächenloser Dreiecke getrennt geprüft.
- **Abgrenzung.** Beide Tiefenreferenzen sind lokale Schätzungen. Ein maßhaltiger Sollkörper des ursprünglichen gesunden Lenkers liegt nicht vor. Die 13 Querschnitte liefern Stichproben des Rohrs und seines Abstands zur Nachbarstrebe. Diese Werte sind keine Toleranzvorgabe des Nutzers.

## Diagnose des frühen Prototyps

Der erste geprüfte Rohrvorschlag verbesserte die größte radiale Tiefe von 0,07034 auf 0,05911 mm. Im gleichen Ausschnitt wurden die Facetten deutlich steiler. An 2.278 Kanten mit geändertem Nachbarface stieg das 95. Perzentil des Diederwinkels von 51,15 auf 82,53 Grad. Die Zahl der Kanten über 60 Grad stieg von 58 auf 322. Am frühen Füllpinsel A stieg das entsprechende Perzentil von 50,60 auf 77,17 Grad. Vorher-Nachher-Detailbilder und Messwerte dieses verworfenen Zwischenstands wurden vor der Korrektur lokal gesichert.

## Füllpinsel und formgeschützte Punktverschiebung

| Messung | Vorher | Nachher |
|---|---:|---:|
| A · P95 Tiefenabweichung an den Schultern | 0,04113 mm | 0,03681 mm |
| A · P99 / größter lokaler Rückstand | 0,04616 / 0,05321 mm | 0,04098 / 0,04661 mm |
| A · P95 Diederwinkel an 286 betroffenen Nachbarkanten | 40,98° | 37,97° |
| A · Zahl betroffener Kanten über 60° | 1 | 1 |
| B · P95 / P99 radialer Rückstand bei Punktverschiebung | 0,01354 / 0,03641 mm | 0,01193 / 0,03569 mm |
| B · größte radiale Tiefe bei Punktverschiebung | 0,07034 mm | 0,07017 mm |
| B · P95 Diederwinkel an 4.969 betroffenen Nachbarkanten | 45,56° | 44,98° |
| B · Zahl betroffener Kanten über 60° | 79 | 67 |

Der Füllpinsel A verschob 62 Punkte um maximal 0,00802 mm. Das orientierte Volumen nahm um 0,000135 mm³ zu. Die größten Durchmesser in den drei Schnitten betrugen vor und nach dem Eingriff 0,95606, 0,93506 und 0,91609 mm. Auch die jeweiligen minimalen Breiten blieben gleich. Außerhalb der Auswahl blieben sämtliche Koordinaten bitgenau erhalten. Im bewegten Bereich traten keine neue Nullfläche und keine Inversion gegenüber der Ausgangsnormale auf.

Die punktweise Rohrrekonstruktion B verschob 1.268 Punkte. An den gemessenen Schnitten änderte sich der größte Durchmesser um höchstens 0,00129 mm. Der kleinste gemessene Abstand zur Nachbarstrebe blieb bei 0,41021 mm. Die tiefste Vertiefung blieb nahezu bestehen. Die Bilder der getrennten Mantelrekonstruktion zeigen, wie sich das Ergebnis bei einem tatsächlichen Ersatz der lokalen Dreiecke unterscheidet.

## Ersatz der Rohrwand im Test B

Im gemessenen Rohrabschnitt ersetzt der Modus „Rohrmantel neu aufbauen“ 6.623 Dreiecke durch 9.421. Das vollständige Vergleichsprojekt enthält 2.271.568 Dreiecke, 1.128.989 Eckpunkte und alle vier Modellfarben. Das maximale Ausmaß der lokal rekonstruierten radialen Abweichung vom Ausgangsnetz betrug laut Rekonstruktionskern 0,06235 mm. Der Volumenunterschied über die Ersatzfläche betrug +0,00822 mm³.

| Unabhängige Messung am vollständigen Modell | Vorher | Nachher |
|---|---:|---:|
| P95 radialer Rückstand | 0,01354 mm | 0,00843 mm |
| P99 radialer Rückstand | 0,03641 mm | 0,01518 mm |
| Größter gemessener radialer Rückstand | 0,07034 mm | 0,04034 mm |
| Größter Durchmesser über alle 13 Schnitte, Wertebereich | 0,90513–1,03660 mm | 0,90297–1,03411 mm |
| Kleinste Breite über alle 13 Schnitte, Wertebereich | 0,84673–0,89886 mm | 0,84656–0,89822 mm |
| Kleinster gemessener Abstand zur Nachbarstrebe | 0,4102055 mm | 0,4102074 mm |
| P95 Diederwinkel innerhalb der ersetzten Rohrwand | 40,53° | 10,19° |
| Anzahl innerer Kanten über 60° | 128 von 9.881 | 1 von 14.078 |
| P95 Diederwinkel an denselben 107 Nahtkanten | 21,501° | 21,505° |

Der größte Durchmesser einer einzelnen Schnittstation änderte sich um höchstens 0,00724 mm, ihre kleinste Breite um höchstens 0,00299 mm. Ein früher Versuch mit elliptisch angepassten Querschnitten hatte den größten Durchmesser einer Station um 0,05795 mm verkleinert. Die Berücksichtigung der gemessenen äußeren Kontur begrenzte diesen Effekt im geprüften Bereich. In der Gesamtansicht wird die Längsfurche im ersetzten Abschnitt deutlich schwächer. Die Detailansicht zeigt die verbleibende Furche am Übergang zum festgehaltenen Rohrende.

Die portable U3DV wurde mit dem regulären Projektformat erzeugt, erneut geöffnet und vollständig gegen die Ausgangsblöcke und die dokumentierten Farbeltern geprüft. Außerhalb der ersetzten Faces sind Koordinaten und beide RGB-Ströme bytegleich. Die vollständige Kanteninzidenz behielt 0 offene Kanten sowie die bereits vorhandenen degenerierten und mehrfach belegten Kanten. Die Zahl der Nullflächen blieb bei 22. Kein neues Dreieck war gegenüber der Normale seines Farb-Elternfaces invertiert. Die BVH-Prüfung aller betroffenen Faces gegen die Gesamtszene mit einer Objektgruppe ergab vor und nach dem Ersatz jeweils null geometrische Konfliktpaare für den verwendeten Dreieckstest.

Ein durchgehender Strich mit 66 unterschiedlichen sichtbaren Treffern auf der realen Lenkerstrebe ergab im Auswahlkern 9.789 Flächen und zwei geschlossene Schnittgrenzen. Die Überlappung mit der separat eingegrenzten 8.857-Face-Referenz betrug 85,09 % nach Intersection-over-Union. Die für Messungen verwendete feste Auswahl und das mit dem Strich gewählte Gebiet haben leicht unterschiedliche Endpunkte.

## Vollmodell und Wiederherstellung

Der zusätzliche Node-Lauf mit Erkennung 50 % und Dickenhinweis 0,5 mm untersuchte alle 2.268.770 Faces strukturell. Er schloss 6.292 der aufwendigeren räumlichen Stichproben ab. Die Kriterien für Krater und Porosität erfassten bei diesen Einstellungen 418.248 beziehungsweise 242.510 Faces. Die Zahlen sind geometrische Hinweise auf einzelnen Faces. Sie bedürfen der lokalen Prüfung. Der Prozess auf Apple M4 mit 16 GiB erreichte 256,1 MiB Spitzen-RSS. Die Messung bezieht sich auf die Node-Analyse einschließlich Eingabe und Beschleunigungsstruktur. Weitere Laufbedingungen und synthetische Gegenproben stehen in der [Prüfübersicht](RepairValidation.md).

Im getrennten Browserdurchlauf wurden Datei-Eingabefeld, echtes WebGL2-Picking per Lasso, Vorschau, Vergleichsschalter, Übernahme und Rückkehr über die Oberfläche bedient. Chrome 158 mit SwiftShader auf dem Mac speicherte das Modell in einer echten IndexedDB. SHA-256 aller rückgelesenen Positions- und Farbblöcke wurde gegen die jeweiligen GPU-Daten geprüft. Die Messung bewertet Datenintegrität. Für Hardwarebeschleunigung, Safari und das physische iPhone gelten die Grenzen der Prüfübersicht.

Im abschließenden echten Browserlauf wurde der Rohrstreifen über Mausereignisse auf der sichtbaren Oberfläche neu gezogen. Die tatsächliche GPU-Face-ID diente zur Positionierung des Testzeigers auf denselben Referenzflächen. Der Strich ergab 9.789 Faces. Der Viewer ersetzte bei 0,2 mm Zielkantenlänge 7.031 Dreiecke durch 9.285. Nach der Übernahme enthielt der Viewer 2.271.024 Dreiecke und vier Modellfarben. Nach „Vor Reparatur zurück“ stimmten alle Positions- und RGB-Blöcke im Grafikpuffer bitgenau mit dem Ausgangszustand überein. Ein leicht anders verlaufender Strich mit 9.828 Faces wurde bei 0,6 mm Zielkante wegen einer unzureichenden Dreiecksqualität am Anschluss abgelehnt. Die Geometrie blieb bei diesem Versuch erhalten.

Die Ersatzdreiecke des separat vermessenen 8.857-Face-Abschnitts aus dem Browser-Worker stimmten bytegleich mit den Eingaben für das portable Projekt überein. Die fertige Datei mit 2.271.568 Dreiecken und allen vier Farben ließ sich über das Datei-Eingabefeld wieder öffnen.

Die zuerst bereitgestellte Bambu-Datei mit 2.244.821 Dreiecken diente ergänzend als Importregression für die separate Modellkomponente, zusammengesetzte Transformationen und vier Filamentfarben.

Im installierten Safari 26.4 wurden am vollständigen Modell Import, vier Farben, WebGL2, Analysemarkierungen und IndexedDB-Rücklese aller 70 Blöcke geprüft. Der Rohrstrich mit Übernahme und Rückkehr wurde in Chrome ausgeführt. Eine Prüfung auf einem physischen iPhone steht aus.

## Gemeldeter iPhone-Fall am Scheinwerferbügel

Drei Nutzerfotos zeigen „Auffüllen“ mit dem normalen Reparaturpinsel auf der sichtbaren Seite des roten Bügels unter den Scheinwerfern bis zum breiten Anschluss. Gemeldet wurden 6.168 markierte Dreiecke. Auf demselben Vierfarbenmodell ergaben zwei nachgezogene Pinselstriche im Desktopbrowser 6.174 Faces. Dieser Nachbau entspricht dem erkennbaren Bauteil. Die genaue Auswahl des iPhones ist unbekannt. Die veröffentlichte Ausgangsversion lehnte die neue Maske mit derselben Meldung zum uneindeutigen gesunden Rand ab. Für den Vergleich mit der Korrektur waren die 6.174 Face-IDs bitgleich.

„Auffüllen“ mit 85 % Stärke und maximal 1 mm Verschiebung bewegte 17 Eckpunkte auf 50 Faces um höchstens 0,01149 mm. Zur unabhängigen Tiefenschätzung wurden an 615 sichtbaren Messstellen jeweils 72 ursprüngliche Schulterproben in Radien von 0,11 bis 0,20 mm robust quadratisch angepasst. Auf dem schmalen Schaft im ersten Drittel zwischen Lampenfuß und breitem Anschluss sank die Tiefe der markierten Vertiefung von **0,02778 auf 0,01764 mm**. Die größte gemessene Tiefe auf der porösen Anschlussseite blieb bei **0,06243 mm**. An dieser Stelle lagen alle drei Eckpunkte im fixierten Rand. Insgesamt umfasste die Auswahl 3.067 Randfaces, 881 Übergangsfaces und 2.226 Innenfaces.

An den betroffenen Kanten sank das 95. Perzentil des Diederwinkels von 38,83° auf 24,32°. Außerhalb der Auswahl blieben sämtliche Koordinaten bitgenau erhalten. Zwölf geprüfte Querschnitte behielten ihre äußeren Durchmesser, kleinsten Breiten und Abstände zu den benachbarten Schnittkonturen. Die Prüfung aller 50 betroffenen Faces gegen die Gesamtszene ergab vor und nach der Änderung null Konfliktpaare. Es entstanden keine flächenlosen oder umgedrehten Faces. Vorschau, gleicher Kameravergleich, Übernahme, Sicherung und Rückkehr liefen im echten Chrome-Browser mit WebGL2/SwiftShader. Alle 70 Original- und aktuellen RGB-Blöcke stimmten nach Übernahme mit dem Vorher-Stand überein. Nach der Rückkehr entsprach auch die Geometrie im GPU-Puffer wieder vollständig dem Ausgangsstand. Der erneute Versuch auf dem physischen Nutzer-iPhone steht aus.

**Erprobte Auswahlhilfe.** Nach der Markierung auf „Navigieren“ wechseln und die gelbe Kraterschulter aus einem anderen Winkel ansehen. Erneut „Bereich markieren“ wählen und mit einem normalen Pinselstrich quer über die Schulter hinausziehen. Im Versuch blieb die bestehende Auswahl bei einer Orbitdrehung von 49° in Richtung Unterseite erhalten. Ein zusätzlicher Strich vergrößerte sie auf 6.340 Faces. 84 zuvor gelbe Faces lagen danach im türkisen Inneren, darunter eine Messstelle mit 0,03814 mm Rückstand. Weitere 27 wurden blau. Die Vorschau gab weiterhin dieselben 17 Punkte zur Bewegung frei. Im türkisen Innenbereich prüft das Werkzeug die umgebende Geometrie, bevor es eine Änderung vorschlägt.

## Einzelner Tipp im Einfachmodus (Beta R3)

Mit der unverkleinerten Vierfarben-3MF wurde am Messpunkt A am roten Scheinwerferbügel „Markieren“, ein einzelner Klick und „Reparieren“ geprüft. Die Empfindlichkeit stand auf 100 %. Der Standardpinsel erfasste in Chrome 102 Dreiecke. 17 Punkte bewegten sich um höchstens 0,00570 mm. Die Tiefe an A sank von 0,02778 auf 0,02186 mm. Alle 46 betroffenen Faces liegen in der Markierung. Bei identischer Kamera und Beleuchtung wurde die Form verglichen. Beide vollständigen Sicherungen mit je 70 Blöcken waren lesbar. Nach „Rückgängig“ stimmten die Prüfsummen sämtlicher GPU-Positions- und Farbpuffer mit dem Ausgangszustand überein.

In Mobile Safari 26.3 auf dem iPhone-17-Pro-Simulator (iOS 26.3.1) traf Apple XCTest mit einem Fingertipp dieselbe Modellfläche. Bei dem an den Bildschirm angepassten Bildausschnitt wurden 104 Dreiecke erfasst, 20 Punkte um höchstens 0,00578 mm bewegt und beide Modellstände mit 2.268.770 Dreiecken gesichert. Eine Wiederholung auf dem physischen Nutzergerät steht aus.

## Breiter Strich aus dem iPhone-Foto (Beta R4, 11.12.2026)

Zwei am Foto nachgezogene Strichpaare am roten Bügel unter den Scheinwerfern wurden auf der ursprünglichen Vierfarben-3MF bei voller Empfindlichkeit verglichen. R3 markierte 1.677 bzw. 1.955 Faces und bewegte jeweils null Punkte. Bei gleichem Bildausschnitt und denselben Strichen enthielt der GPU-Abdruck dieselben IDs. Der R4-Pinsel markierte daraus 1.845 bzw. 2.175 zusammenhängende Faces. Alle zusätzlich markierten Faces waren tatsächlich im jeweiligen sichtbaren Pinselabdruck enthalten.

R4 hob bei den beiden Markierungen 52 bzw. 54 Punkte um maximal 0,00742 mm an. Im unabhängigen, vor der Änderung festgelegten Kameraraster sank die geschätzte Kratertiefe an drei mindestens 0,20 mm voneinander entfernten Stellen von 0,03093 auf 0,02437 mm, von 0,01387 auf 0,00770 mm und von 0,03422 auf 0,02868 mm. Die größte gemessene Tiefe auf vollständig beweglichen Faces fiel von 0,04076 auf 0,03665 mm. Der tiefste **markierte** Wert von 0,08822 mm blieb auf einem Dreieck mit drei fixierten Eckpunkten erhalten. Diese Werte betreffen die geschätzte **Tiefe**, nicht den Durchmesser eines offenen Lochs. Den exakten Strich des Nutzers enthält der Screenshot nicht.

Die Chrome-Übernahme und Rückkehr nutzten alle 2.268.770 Faces sowie die 70 Modellblöcke. Beide Farbstände und die Geometrie außerhalb der Auswahl waren bitgleich. Der Vergleich verwendet dieselbe Kamera und Beleuchtung. Für die spätere Nachprüfung ist der Flächenkern mit SHA-256 `916e7eef1e593882107d39f96653f46dec2a03dd57f23f3aa6bf3fca1149f358` identifiziert.

Bei der zweiten Desktop-Markierung betrafen die Änderungen 191 Dreiecke und ergaben rechnerisch +0,000106 mm³ Volumen. Es entstanden keine flächenlosen, umgekehrten oder sich neu schneidenden Dreiecke. In vier durch betroffene Dreiecke geführten Schnitten änderte sich der gemessene Durchmesser um höchstens 0,00058 mm. Die geprüften Freiräume zu benachbarten Konturen wurden nicht enger. Die separate vierfarbige Ergebniskopie wurde mit dem tatsächlichen Viewer-Importer erneut geöffnet und gegen den bearbeiteten Stand verglichen.

Mobile Safari 26.3 auf dem iPhone-17-Pro-Simulator (iOS 26.3.1) markierte mit zwei Touchstrichen 2.021 Faces und hob 55 Punkte an. An fünf getrennten Messstellen sank die Tiefe um mindestens 0,002 mm. Beide Sicherungen enthielten alle 70 Blöcke mit beiden Farbständen. Nach Rückgängig entsprachen die GPU-Daten und das gerenderte Bild bitgenau dem Ausgangszustand. Die Prüfung am physischen Nutzertelefon steht aus.

## V2.14 Beta R5 · Rundung am Scheinwerferbügel

In Desktop-Chrome 159 mit WebGL2/SwiftShader wurde das vollständige Original mit 2.268.770 Dreiecken geöffnet. Zwei breite überlappende Striche entlang des Bügels wurden im Einfachmodus anhand des Fotos nachgezogen. Die exakten Face-IDs des Nutzer-iPhones sind unbekannt. Die bestätigte R5-Markierung umfasst 2.851 Faces. Ein Druck auf **Reparieren** füllte 14 Stellen. 936 ursprüngliche Faces wurden durch 660 ersetzt. Die exportierte 3MF enthält 2.268.494 Dreiecke und vier Farben.

Die Tiefen sind Abstände zur unabhängig geschätzten Rundung aus 72 Schulterproben. Kamera, Beleuchtung, 2.608 ursprüngliche Messstrahlen und Referenzflächen blieben für den Vorher-Nachher-Vergleich identisch.

| Messgröße | Original | R5 |
|---|---:|---:|
| Tiefste ursprüngliche Stelle am Anschluss | 0,08822 mm | 0 mm Resttiefe, 0,00247 mm über der Schätzung |
| Zwei Messstrahlen im Krater am schlanken Schaft | 0,03093 / 0,04076 mm | 0,00655 / 0,01439 mm |
| Mittlere Rinne | 0,03422 mm | 0,00889 mm |
| Größte Resttiefe über alle Messstrahlen | 0,08822 mm | 0,05207 mm |
| 95. Perzentil der Tiefen | 0,03491 mm | 0,02947 mm |

261 Messstrahlen wurden um mehr als 0,002 mm flacher, zwei um mehr als 0,002 mm tiefer. Von den ursprünglich tiefsten zehn Prozent halbierte sich die Tiefe bei 81 von 261 Proben. Der größte gemessene Überstand zur geschätzten Schulter betrug 0,01106 mm. Zehn Schnittlagen zeigten keinen messbaren Verlust an Nachbarabstand. In den sieben ovalen Schnitten änderte sich die lange Breite um 0 mm und die kurze um höchstens 0,00603 mm. Das orientierte Volumen nahm um 0,00345 mm³ zu. Die mittlere Dreiecksqualität (Median) verbesserte sich von 0,826 auf 0,913. Das schmalste neue Dreieck fiel von 0,148 auf 0,077 auf der normierten Qualitätsskala. Alle 170 orientierten Randkanten schlossen exakt an. Es entstanden keine neuen Nullflächen oder gemessenen Kollisionen.

An einer Restmulde enthält der vierte Nachbarring 118 Eckpunkte, 321 eindeutige Kanten und 200 Dreiecke mit drei Randkonturen. Das zusammenhängende orientierte Netzstück hat dort einen zusätzlichen Durchgang. Aus der Datei lässt sich seine gestalterische Absicht nicht sicher ableiten. Eine örtliche Ersatzfläche auf einer bestätigten Flanke hebt die mittlere Rinne an. Weitere Restmulden bleiben sichtbar.

Eine zweite Markierung mit einem einzigen breiten Zickzackstrich erfasste 3.295 Dreiecke und füllte 16 Stellen. Sie halbierte ebenfalls 81 der 261 tiefsten Proben. Bei zehn Messstrahlen nahm die Tiefe um mehr als 0,002 mm zu. Daher ist das zuerst untersuchte Strichpaar die bereitgestellte Vergleichsdatei.

Geometrie und beide Farbströme außerhalb der Reparatur waren bitgleich. Der reguläre 3MF-Download wurde vollständig erneut eingelesen. Positions- und RGB-Daten aller Eckpunkte sowie die unveränderten Archivteile einschließlich Filamentfarbkonfiguration wurden geprüft. Die vollständige Wiederherstellung aus IndexedDB stimmte mit den ursprünglichen GPU-Daten überein. Modell und Bildvergleiche liegen ausschließlich im lokalen Projekt. [Mobile-Safari-Prüfung](RepairValidation.md)

## V2.14 Beta R6 · Empfindlichkeit am gleichen Bügel

Die Desktop-Prüfung verwendete für alle drei Stufen dasselbe vollständige Vierfarbenmodell, dieselbe Kamera und dieselben 2.851 markierten Originaldreiecke. Bei 0, 50 und 100 % ergab der Vergleich der Ersatzkoordinaten, Dreiecke und Farbzuordnungen mit dem veröffentlichten R5-Code jeweils bytegleiche Ergebnisse.

| Messung auf der Desktop-Markierung | 100 % | 150 % | 200 % |
|---|---:|---:|---:|
| Aufgefüllte Stellen | 14 | 19 | 21 |
| Alte → neue Dreiecke im Reparaturbereich | 936 → 660 | 979 → 703 | 990 → 714 |
| Tiefe an einer zusätzlichen flachen Mulde | 0,00759 mm | 0,00759 mm | 0,00000 mm |
| Tiefe an einer zweiten Mulde | 0,01059 mm | 0,00636 mm | 0,00636 mm |

Der Nullwert bezeichnet die erreichte geschätzte Schulterhöhe an einem festen Messstrahl. Ein weiter außen gewählter Schulterbereich ergibt dort bei 200 % eine Resttiefe von 0,00103 mm. Im festen Raster über den gesamten Bügel wurden zwei von 2.608 Proben gegenüber 100 % um mehr als 0,002 mm flacher. Keine wurde um diesen Betrag tiefer. Die größte Resttiefe blieb bei 0,05207 mm. An den zehn Querschnitten blieben die Nachbarabstände erhalten. Die größte Änderung der kleinen Querschnittsweite gegenüber dem Original betrug 0,00603 mm. Alle 214 äußeren Nahtkanten schlossen exakt an. Es entstanden keine neuen Nullflächen, festgestellten Überschneidungen oder Nahtwinkel über 60°.

Bei der Mobilprüfung wurde eine eigene Markierung aus zwei Pinselstrichen auf 2.937 Dreiecken festgehalten. Bei 100 % füllte der Einfachmodus 12 Stellen (834 → 470 Dreiecke), bei 200 % waren es 20 (917 → 553). Unabhängige lokale Normalprofile bestätigten bei den acht zusätzlichen Stellen eine um 0,00116 bis 0,00710 mm geringere Tiefe. Im festen Raster wurden fünf Proben um mehr als 0,002 mm flacher, keine um diesen Betrag tiefer. Die größte Resttiefe betrug auch hier 0,05207 mm. Die ursprüngliche unbeschädigte Modelloberfläche ist unbekannt. [Browser- und Exportprüfung](RepairValidation.md)

## Beta R7 · Detailpinsel bei 100 und 300 %

Im Einfachmodus wurden die beiden gespeicherten Pinselstriche mit derselben Kamera auf dem vollständigen Vierfarben-Trike wiederholt. Pro Strich lieferte das GPU-Picking bei beiden Einstellungen dieselben 719 bzw. 732 sichtbaren Dreiecke innerhalb des Pinselradius von 11,2 CSS-Pixeln. Der höhere Winkelspielraum des Pinsels und die Prüfung verdeckter Kraterflächen ergaben auf diesen Wegen unterschiedliche Markierungen.

| Gemeinsamer Regler | Markierte Originaldreiecke | Aufgefüllte Stellen |
|---|---:|---:|
| 100 % | 821 | 3 |
| 300 % | 1.236 | 11 |

Die 300-%-Kopie enthält 2.268.866 Dreiecke. Projektsicherung, Rückgängig und Rückimport des regulären 3MF-Exports wurden bei beiden Stufen im Browser geprüft. Positionen und vier Farben stimmten beim Rückimport mit der jeweiligen gesicherten Reparatur überein. Mit der Breite des Pinsels ändert sich die sichtbare Abdeckung gegenüber den älteren R6-Vergleichen.

### Gesamtmodell ohne Markierung bei 300 %

Desktop-Chrome untersuchte alle 2.268.770 Originaldreiecke. Von 98.399 erkannten geometrischen Kandidaten wurden alle ausgewertet. Die gesicherte Reparatur bewegte 2.420 Eckpunkte in 307 zusammenhängenden Punktgruppen. 7.655 Dreiecke waren betroffen. Die anderen 2.261.115 Dreiecke waren bitgleich. Der Median der Verschiebung betrug 0,00338 mm, das Maximum 0,02374 mm. Die Oberfläche meldete den Abschluss rund 10,7 Sekunden nach dem Klick auf dem Test-Mac. Die höchste beobachtete Summe des residenten Speichers der Headless-Chrome-Prozesse betrug rund 1.855 MiB in 21 Stichproben mit Software-Rendering.

An den zehn geprüften Bügelquerschnitten ergab sich kein messbarer Verlust an Breite oder Nachbarabstand. Am Bügel lagen neun bewegte Eckpunkte, und einer der 2.608 festen Messstrahlen wurde um mehr als 0,002 mm flacher. Die Tiefen am schwer beschädigten Anschluss (0,08822 mm) und an der mittleren Rinne (0,03422 mm) blieben bestehen. Der gezielte Reparaturpinsel erfasst dort zusätzlich gefaltete Kraterflächen.

Das unabhängige Prüfprogramm fand an den 7.655 betroffenen Faces keine neue Überschneidung, Nullfläche, Orientierungsumkehr oder neue Kante über 60°. Alle vier Farben, der vollständige 3MF-Rückimport und die Wiederherstellung aus der Sicherung wurden geprüft. 118.649 ursprünglich fast ebene Eckpunkte blieben unverändert. Von 260 untersuchten Punktbewegungen ließen sich 90 zusätzlich mit zwei unabhängigen Schultermaßen bestätigen. Bei den übrigen 170 reichte die gesunde Umgebung für diesen unabhängigen Vergleich nicht aus. Die ursprüngliche Designabsicht bleibt bei einzelnen Kerben offen.

Mobile Safari 26.3 auf dem iPhone-17-Pro-Simulator (iOS 26.3.1) lud das vollständige Vierfarbenmodell. Die unmarkierte Ein-Knopf-Reparatur bei 300 % meldete ebenfalls 2.268.770 untersuchte Dreiecke und 2.420 angehobene Punkte. Rückgängig stellte die Geometrie aller ursprünglichen GPU-Blöcke wieder her. Ein physisches iPhone wurde für R7 nicht geprüft.

## R7 · Verdeckter Boden mit einem zusammenhängenden Strich

Am unverkleinerten Vierfarben-Trike wurde die aus R5 bekannte Tasche mit 341 verdeckten Faces erneut bei fester Kamera geprüft. Im Einfachmodus bei 300 % begann der Detailpinsel auf der gesunden Oberfläche. Vier überlappende Zickzackbahnen in einem durchgehenden Strich über die gesamte Mündung und etwas über beide Ränder hinaus ergaben 1.000 markierte Originaldreiecke. Der Pinsel traf 7 der 341 Taschenfaces direkt. Die geometrische Vervollständigung erfasste alle 341, die sich auch im tatsächlichen Ersatznetz als entfernte Originalfaces nachweisen ließen. Der reguläre Viewer meldete vier lokal aufgefüllte Stellen.

Am vorab festgelegten tiefsten Messstrahl stieg die Oberfläche aus 0,08822 mm Tiefe auf 0,00666 mm über die aus dem gesunden Rand geschätzte Schulter. Andere Vertiefungen blieben sichtbar. Im festen Ausschnitt mit 2.608 Strahlen betrug die größte Resttiefe 0,05207 mm. Gegenüber dem Original wurden 90 Proben um mehr als 0,002 mm flacher und fünf um mehr als 0,002 mm tiefer. Bei einem zweiten Versuch mit zwei zusätzlichen Strichen waren die rekonstruierten Koordinaten und Dreiecke bitidentisch. Der reguläre Export wurde mit allen 2.268.476 Dreiecken und allen vier Farben rückgelesen. Rückgängig stellte die ursprünglichen Grafikdaten wieder her. Desktop-Chrome benutzte die veröffentlichte R7-Implementierung, die Ein-Strich-Geste wurde in diesem Versuch nicht auf einem physischen iPhone geprüft. Lokale Bildanleitung, Strichdaten und geprüfte 3MF liegen in `.private-v214/innenkontur/`.

Die Empfehlung für eine künftige kamerafreie Erkennung und die getrennte Strahlprobe stehen im [Claude-Review](ClaudeReview.md). Die neue Messung bestätigt den vorhandenen manuellen R7-Ablauf.

## R8 · Gesamtmodellreparatur am verdeckten Bügelkrater

Das vollständige Vierfarben-Trike wurde in Desktop-Chrome für jeden Versuch neu importiert. Im Einfachmodus wurde bei leerer Auswahl einmal **Gesamtes Modell reparieren** angeklickt. Die Automatik erhielt ausschließlich das Originalmodell und die gewählte Empfindlichkeit. Die bekannten Messstellen wurden erst am fertigen Ergebnis ausgewertet.

| Empfindlichkeit | Untersuchte Dreiecke | Lokal rekonstruierte Taschen | Zusätzlich angehobene Punkte | Zeit bis zur Abschlussmeldung |
|---|---:|---:|---:|---:|
| 100 % (Standard) | 2.268.770 | 27 | 1.212 | 12,2 s |
| 300 % | 2.268.770 | 27 | 2.407 | 15,6 s |

Bei beiden Stufen erfasste der Gesamtmodellknopf alle 341 Originaldreiecke der verdeckten Referenztasche. Zusammen mit ihrer Schulter wurden 419 Dreiecke durch 107 ersetzt. Die R7-Gesamtmodellreparatur hatte den tiefsten Messstrahl bei 0,08822 mm belassen. In R8 lag die Oberfläche dort 0,01178 mm über der aus der gesunden Umgebung geschätzten Kontur. Im Taschenbereich mit 240 identischen Messstrahlen sank die größte verbleibende Vertiefung von 0,08822 auf 0,01916 mm, das 95. Perzentil von 0,06614 auf 0,01465 mm. Im größeren Bügelausschnitt mit 2.608 Strahlen verblieben bis zu 0,05207 mm. Die mittlere Rinne blieb 0,03422 mm tief.

Alle 27 Ersatznetze waren bei 100 und 300 % byteidentisch. Bei 300 % blieben 2.258.566 der 2.268.770 ursprünglichen Dreiecke bitgleich. Im angrenzenden Bereich mit einem Durchgang blieben alle 228 geprüften Dreiecke unverändert. An zehn Bügelquerschnitten blieb der kleinste Abstand zu Nachbarteilen erhalten. Die größere Breite an den sieben ovalen Querschnitten blieb gleich, die kleinere wuchs an der stärksten Stelle von 0,56275 auf 0,56603 mm. Der Nachtest der 460 Anschlusskanten ergab keine neu über 60° geknickte Naht. Die Untersuchung aller veränderten Dreiecke gegen das restliche Netz fand keine Überschneidungen und keine neuen Nullflächen. Bei 118.649 ursprünglich fast ebenen Eckpunktumgebungen blieb jede angrenzende Fläche erhalten.

Abbruch vor der Übernahme ließ das ursprüngliche Modell und die Sicherungen unverändert. Die 70 Geometrie- und Farbblöcke beider Sicherungsstände sowie das Ergebnis von Rückgängig wurden im Browser geprüft. Beim erneuten Import des regulären 300-%-3MF-Downloads stimmten alle Eckpunkte seiner 2.268.242 Dreiecke und alle vier Farben mit dem unabhängig zusammengesetzten Ergebnis überein. In 24 Stichproben lag die größte RSS-Summe der am Test beteiligten Chrome-Prozesse bei 2.053 MiB (Software-WebGL; gemeinsam belegte Seiten können mehrfach zählen).

Bei 300 % wurden 4.638 geometrische Startkandidaten untersucht. An acht lokalen Stellen war das Prüfbudget für eine vollständige Entscheidung erschöpft. Die Oberfläche wies auf diese Grenze hin. Gleiche Kamera und Beleuchtung, feste Messstrahlen, Winkelvergleich und rückgeprüfte 3MF sind privat unter `.private-v214/gesamtkrater/` archiviert. Dies ist eine digitale Prüfung am Referenzmodell.

## R9 · Werkzeugstärken und die mittlere Rinne am Scheinwerferbügel

Der reguläre Knopf **Gesamtes Modell reparieren** untersuchte im Einfachmodus das frisch importierte Vierfarben-Trike mit 2.268.770 Dreiecken bei leerer Auswahl. Die vier Werkzeugstärken standen im Standard auf 0 % Glättung, 100 % Auffüllen, 0 % Abtragen und 100 % Rekonstruktion. Im zweiten Lauf waren alle vier Regler auf 100 %.

| Einstellung | Punkte angehoben | Punkte geglättet | Punkte abgetragen | Taschen rekonstruiert | Zeit bis zur Abschlussmeldung |
|---|---:|---:|---:|---:|---:|
| Standard, 100 % Erkennung | 1.212 | 0 | 0 | 27 | 13,3 s |
| Alle vier Werkzeuge sehr grob, 300 % Erkennung | 2.407 | 25 | 90 | 27 | 16,0 s |

Beide Einstellungen hoben die Flanke einer angrenzenden Rinne an. Am vorab festgelegten mittleren Messstrahl sank die Tiefe von 0,03422 mm in R8 auf 0,00728 mm in R9. Die benachbarte Rinnenflanke blieb am zweiten festen Strahl 0,03608 mm tief. Im Rinnenbereich wurden vier von 157 festen Proben um mehr als 0,002 mm flacher. Keine wurde um mehr als diesen Betrag tiefer. Im nahen Bildausschnitt von 0,47 × 0,42 mm trat die Oberfläche gegenüber R8 auf 0,00885 mm² projizierter Fläche um mehr als 0,002 mm vor und auf 0,000022 mm² entsprechend zurück. Das Maß beschreibt die Blickprojektion. Den verdeckten Krater aus R8 erfasste R9 weiterhin mit allen 341 ursprünglichen Faces. Dort blieben unter 240 Strahlen höchstens 0,01916 mm Tiefe.

Drei zusätzliche Querschnitte durch die Rinne und zehn bisherige Bügelquerschnitte zeigten keinen messbaren Verlust an Abstand zur Nachbarkontur. In der Mitte wuchs die kleinere Ovalbreite von 0,55588 auf 0,56674 mm. Die größere Breite blieb 0,62419 mm. Änderungen an den 228 überwachten Dreiecken am benachbarten Durchgang, neue Schnittpaare, Nullflächen oder neue Knicke über 60° an den 463 Anschlusskanten wurden bei beiden Stufen nicht gefunden.

Bei maximaler Einstellung betrafen die gegenüber R8 zusätzlichen oder geänderten Punktbewegungen auch 15 Eckpunkte mit ursprünglich über 60° geknickten Kanten, bis 86,06°. Unter den 118.649 fast ebenen Eckpunktumgebungen blieb jede angrenzende Fläche unverändert. Eine gesonderte manuelle Probe setzte nur den Abtragsregler ein. Der gleiche echte Pinselstrich markierte 193 Originaldreiecke. Derselbe Punkt einer vorhandenen Beule wurde bei 50 % um 0,000514 mm und bei 100 % um 0,001024 mm abgesenkt.

In der groben Einstellung änderten sich 10.924 ursprüngliche Dreiecke. Der lokale 3MF-Download wurde mit allen 2.268.312 Ergebnisdreiecken und allen vier Farben vollständig rückgelesen. Die Positions- und Farbblöcke beider Sicherungsstände sowie Rückgängig wurden im Browser geprüft. Dies ist eine digitale Prüfung am Referenzmodell. Die Nahansichten von Original, R8 und R9, Messdaten und die rückgeprüfte 3MF liegen in `.private-v214/r9-abnahme/`.

## R10 · Zweite Rinnenflanke und dahinterliegender Durchgang

Am frisch importierten Vierfarben-Trike wurde **Gesamtes Modell reparieren** ohne Markierung aufgerufen. Beide Browserläufe untersuchten 2.268.770 ursprüngliche Dreiecke. Die Standard-Werkzeugstärken waren 0 % Glättung, 100 % Auffüllen, 0 % Abtragen und 100 % Rekonstruktion.

| Einstellung | Angehobene Punkte | Geglättete Punkte | Abgetragene Punkte | Rekonstruierte Taschen | Zusätzliche Gegenflanken | Zeit bis zur Abschlussmeldung |
|---|---:|---:|---:|---:|---:|---:|
| Standard, 100 % Erkennung | 1.209 | 0 | 0 | 27 | 19 | 41,3 s |
| Alle vier Werkzeuge sehr grob, 300 % Erkennung | 2.398 | 25 | 90 | 27 | 19 | 38,2 s |

Am vorab festgelegten Strahl der zweiten Rinnenflanke sank die Tiefe von 0,03608 auf **0,00476 mm**. Das entspricht 86,8 % gegenüber R9. Drei aus den ursprünglichen Schultern abgeleitete Vergleichsflächen ergaben dort Resttiefen von 0,00396 bis 0,00599 mm. Von 157 festen Messstrahlen wurden 37 um mehr als 0,002 mm flacher. Keiner wurde um mehr als 0,002 mm tiefer. Das 95. Perzentil sank von 0,03132 auf 0,01541 mm. Die größte Resttiefe in diesem Feld beträgt 0,02427 mm. Die erste Rinnenflanke blieb am bisherigen Messstrahl 0,00728 mm tief. Der ursprüngliche 0,08822-mm-Krater erreichte an seinem tiefsten Messstrahl weiter die geschätzte Sollfläche.

In zwei räumlichen Abtastungen ließ sich eine kleine Unterhöhlung bis zur sichtbaren Mündung verfolgen. Diese Falte wurde aufgefüllt. Der dahinterliegende Kanal war separat messbar. An 39.444 Strahlen im Raster von 0,0012 mm blieben die Höhen beider Kanalwände bitgleich, am Zielstrahl auch die lichte Weite von 0,02863 mm. Ein weiterer benachbarter Durchgang behielt alle 228 überwachten Dreiecke. Im zentralen Ovalquerschnitt durch die Gegenflanke wuchs die kleinere Breite von 0,55971 auf 0,56889 mm, die größere blieb 0,62140 mm.

Beide Einstellungen erzeugten dieselben 3.017 Ersatzdreiecke. Beim strengsten Lauf änderten sich 11.616 ursprüngliche Dreiecke. Das Volumen stieg gegenüber dem Original um 0,03148 mm³. Unter den 691 unverändert angeschlossenen Randkanten entstand kein neuer Knick über 60°. Der Schnittpaartest der geänderten Dreiecke gegen das Vollmodell fand keine Überschneidungen. Die lokalen Prüfungen fanden keine neuen Nullflächen oder offenen Kanten. Alle 118.649 fast ebenen Kontrollumgebungen blieben geometrisch unverändert. An 2.304 gepaarten Oberflächenproben in den zusätzlichen Flanken betrug die stärkste örtliche Absenkung 0,00509 mm. Die Software meldete an beiden Stufen das erreichte Prüflimit und mögliche Reststellen.

Abbruch, je 70 Blöcke der beiden Projektsicherungen und Rückgängig wurden im Browser geprüft. Der reguläre 3MF-Download wurde erneut über den Dateidialog geöffnet und zusätzlich unabhängig vollständig gegen die erwarteten Positionen und Farbherkünfte geprüft. Alle 2.268.448 Ergebnisdreiecke und alle vier Farben stimmten. Gleiche Modellansichten, Wandschnitt, Messdaten und die rückgeprüfte 3MF liegen privat unter `.private-v214/r10-abnahme/`. Die Angaben sind digitale Modellmessungen. Die konstruktive Sollkontur wurde aus der Umgebung geschätzt.

## R11 · Restvertiefungen in der gemeldeten Bügelansicht

Am 13. Dezember 2026 wurde das vierfarbige Original in zwei getrennten Chrome-Sitzungen mit R10 (Git `2bdbf334`) und R11 neu geöffnet. Im Einfachmodus blieben 0 Dreiecke markiert. Die Empfindlichkeit betrug 300 %, die vier Werkzeugstärken lagen bei 0 % Glättung, 100 % Auffüllen, 0 % Abtragen und 100 % Rekonstruktion. **Gesamtes Modell reparieren** lief jeweils einmal vollständig. Der R10-Kontrolllauf reproduzierte die gemeldeten 2.398 Anhebungen, 27 Taschen, 19 Gegenflanken und eine angrenzende Flanke.

Die Kamera für die Auswertung wurde an die Nutzeraufnahme angepasst. Bei einer Bildbreite von 980 Pixeln betrug der Median der Abweichung 0,87 Pixel an 354 Passpunkten. Beide Modellansichten wurden mit identischer Projektion und Beleuchtung aus den tatsächlichen Dreiecken gerendert. Die Automatik erhielt weder Bilddaten noch Messstellen.

Für 8.786 feste Sichtstrahlen lieferten zwei quadratische Anpassungen an die R10-Umgebung konsistente Vergleichshöhen mit höchstens 0,012 mm Unterschied. Die 817 Strahlen mit mindestens 0,015 mm Ausgangstiefe sind eine Teilmenge. Als Verbesserung zählt hier, dass der absolute Abstand zur geschätzten Rundung um mehr als 0,002 mm sinkt. Damit gehen auch Überstände in die Bewertung ein. Die Schwellen dienen dem Versionsvergleich. Die ursprüngliche Konstruktionsform ist unbekannt.

| Bügelabschnitt in der gemeldeten Ansicht | Tiefe Proben in R10 | Davon näher an der Rundung in R11 |
|---|---:|---:|
| Schaft links | 113 | 28 |
| Schaftmitte | 367 | 43 |
| Breiter Ansatz | 337 | 39 |
| Gesamt | 817 | 110 |

Bei 58 der 817 tiefen Proben halbierte sich die Abweichung mindestens. Nur an einer von 14 vorab festgelegten auffälligen Stellen änderte sich die Tiefe. Sie sank am schmalen Schaft von 0,03211 auf 0,00333 mm. In 3 von 30 zusammenhängenden Feldern mit mindestens sechs tiefen Proben sank der Median der Vertiefung um mehr als 0,002 mm. Im gesamten tiefen Teil des Rasters blieben das 95. Perzentil bei 0,05296 mm und das Maximum bei 0,16157 mm. Es sind weiterhin zahlreiche Vertiefungen sichtbar. Von allen 8.786 Proben verbesserten sich 147 und verschlechterten sich drei um mehr als 0,002 mm. Der größte Überstand an den um mehr als 0,002 mm angehobenen Proben betrug 0,01183 mm.

Im früheren Bügelausschnitt wurden gegenüber R10 weitere 96 von 2.608 Strahlen um mehr als 0,002 mm flacher und keiner entsprechend tiefer. Die beiden Rinnenstrahlen blieben bei 0,00728 und 0,00476 mm. An den jeweils drei Kontrollquerschnitten beider Flanken entsprachen die Breiten und Abstände denen von R10. Alle 39.444 Höhenpaare der Kanalwände und die 228 überwachten Dreiecke am benachbarten Durchgang blieben gegenüber dem Original unverändert. An zwei auffälligen Stellen mit seitlichen Öffnungen blieben je 65 Tiefenprofile gegenüber R10 gleich. An Stelle 11 blieb der schon im Original nachgewiesene 0,486 mm lange seitliche Luftweg frei.

Der R11-Lauf untersuchte 2.268.770 Dreiecke. Alle 2.398 Anhebungen und 3.017 Ersatzdreiecke samt Farbherkunft der R10-Kontrolle blieben erhalten. Die Automatik ergänzte Material in 34 weiteren Bereichen des Gesamtmodells. Sie meldete die erreichte Prüfgrenze. Gegenüber dem Original änderten sich 12.408 Dreiecke, das Volumen stieg um 0,03466 mm³. Unter 5.036 gepaarten Oberflächenproben in den zusätzlichen Bereichen betrug die stärkste lokale Absenkung 0,00264 mm. An den 1.264 Anschlusskanten entstand kein neuer Knick über 60°. Der Vergleich der geänderten Dreiecke mit dem Vollmodell fand keine Überschneidungen. Die lokalen Prüfungen fanden keine neuen offenen Kanten oder Nullflächen. Alle 118.649 fast ebenen Kontrollumgebungen blieben geometrisch unverändert.

Der einzelne Lauf bis zur Abschlussmeldung dauerte in Headless-Chrome 159 mit Software-Rendering auf dem Test-Mac 89,4 s gegenüber 37,3 s bei R10. Die höchste beobachtete Summe des residenten Speichers der Chrome-Prozesse betrug rund 1.667 MiB in 93 Stichproben. Abbruch, je 70 Blöcke der beiden Projektsicherungen und Rückgängig wurden im Browser geprüft. Beim Rückimport des regulären 3MF-Downloads und der unabhängigen Prüfung stimmten alle 2.268.508 Ergebnisdreiecke und vier Farben mit der gesicherten Reparatur überein. Die privaten Dateien unter `.private-v214/r11-abnahme/` enthalten den Export, beide Gesamtansichten und getrennte Bilder für feste Messstellen und gezielt verbesserte Details. Diese digitale Gegenprobe belegt eine Teilverbesserung. Druckversuch und vollständige Wiederherstellung der Sollkontur bleiben offen.

## R12 · Automatische Tiefenreparatur am vierfarbigen Trike

Stand 14.12.2026. Dasselbe Original, registrierte Ansicht, Beleuchtung und feste Strahlen wie bei R11. Bei leerer Auswahl und 300 % Empfindlichkeit verbessert der zusätzliche Lauf mit 100 % Stärke gegenüber R11 eine von 817 festen tiefen Proben um mehr als 0,002 mm. Im gesamten Raster sind es vier von 8.786 ohne neue Verschlechterung dieser Größe. Die tiefste Stelle bleibt bei 0,16157 mm. Die 14 Einzelstellen und alle 30 Feldmediane gewinnen gegenüber R11 weniger als die Prüftoleranz. Gemessen ab R10 sind 111 statt 110 tiefe Proben und weiterhin 3 von 30 Feldern verbessert. Die geschätzte Rundung ist kein bekanntes CAD-Soll.

Die zwei festen Rinnenstrahlen bleiben bei 0,00728 und 0,00476 mm. Die 157 Rinnenproben zeigen keine zusätzliche Änderung über 0,002 mm. An den jeweils drei Nachbarschnitten beider Flanken bleiben Abmessungen und Abstände zu getrennten Konturen gegenüber R11 gleich. 39.444 Wandpaare beidseits, 228 Durchgangsdreiecke und je 65 Tiefenprofile an Stellen 7 und 11 blieben erhalten. Keiner von 34.118 freien Hintergrundstrahlen wurde verdeckt.

Der 0,486 mm lange geprüfte Luftweg an Stelle 11 ist weiter offen. Die untere Schranke für den Abstand der Prüflinie zu den umgebenden Dreiecken bleibt 0,00187 mm. Die tiefste Rasterprobe liegt rund 0,01535 mm von dieser Linie entfernt. Bei der benachbarten Einzelstelle 11 schneidet die gedachte Strecke vom sichtbaren Boden zur geschätzten Zielhöhe entlang des Bildstrahls die Prüflinie. Ein pauschaler Auffüllbefehl bis zur Hüllkontur würde diesen Nachweis gefährden. Das ist keine Messung der gesamten Öffnungsbreite.

Die im Offline-Pilot veränderten Punkte und die erweiterte Kameraansicht sind räumlich getrennt. [Messverfahren, Abgleich und Zeitreihe](R12-ContourValidation.md). Die privaten Ansichten und der Rückimport liegen unter `.private-v214/r12-abnahme/R12-Ende-Lauf-1-*`, die nachträgliche Zuordnung unter `.private-v214/r12/`.

## R12b · Wirkung am Schaft und freier Nachbarkanal

14.12.2026. Gleiche Ansicht und Beleuchtung aus den tatsächlichen Browserergebnissen von R12 und R12b. Im Bild bleibt der Unterschied gering. Von 8.786 Strahlen sind gegenüber R11 23 um mehr als 0,002 mm näher an der geschätzten Kontur, gegenüber R12 sind es 19. An den 14 Extremstellen beträgt der höchste zusätzliche Gewinn gegenüber R12 rund 0,00040 mm. 122 von 817 Tiefproben gegenüber R10 verbessert. Der größte Abstand bleibt unverändert. Die beiden festen Rinnenstrahlen bleiben bei 0,00728 und 0,00476 mm. Keine Änderung über der Prüfschwelle an den 157 Rinnenstrahlen. An den beiden Reihen mit jeweils drei Schnitten stimmen die Abmessungen und Abstände zu getrennten Konturen mit R11 überein.

Der 0,486 mm lange geprüfte Luftweg bleibt mit mindestens 0,00187 mm Abstand der Prüflinie zu den umgebenden Dreiecken offen. 39.444 Wandpaare beidseits unverändert, ebenso die 228 überwachten Dreiecke. Die je 65 Tiefenprofile an Stellen 7 und 11 blieben erhalten. Keiner von 34.118 zuvor offenen Hintergrundstrahlen wurde verdeckt.

Insgesamt änderten sich 30.981 Ausgangsdreiecke. Das Netz außerhalb dieses Bereichs blieb bitgleich. In den geänderten Bereichen keine neuen flächenlosen Dreiecke, Überschneidungspaare, umgekehrten Punktdreiecke oder neuen Anschlusswinkel über 60°. Alle 3.476 gerichteten Anschlusskanten blieben erhalten. Die berechnete Volumenänderung des gesamten Reparaturlaufs beträgt +0,05821 mm³ gegenüber dem Original. Die Prüfung deckt keine beliebigen weiteren Modelle ab.

[Messverfahren und Laufzeiten](R12-ContourValidation.md). Privater Bildvergleich unter `.private-v214/r12b/output/pdf/Trike-R12b-Buegelvergleich.pdf`.

## R12c · Durchgang und Rundung am Bügel · 15.12.2026

Unmarkierter Gesamtmodelllauf am vierfarbigen Original. Den Durchgang gegen die Ausgangsgeometrie geprüft, den zusätzlichen Nutzen gegen R12b. Die Auswertung nutzt dieselbe Kameraposition, Bildregistrierung, Beleuchtung und feste Schätzung der Rundung. Das private Prüfblatt zeigt den Bereich mit dem größten Zusatzgewinn sowie die unveränderte tiefste Stelle. [Messwerte und Laufzeiten](R12-ContourValidation.md)

- Die 39.444 geprüften oberen und unteren Wandhöhen stimmen paarweise überein. Alle 228 überwachten Umgebungsdreiecke und die 97 Flächen des benachbarten Kerns blieben unverändert. Der 0,486 mm lange seitliche Luftweg hat an 487 Stützstellen weiterhin einen positiven Abstand zur Geometrie. Die konservative Abstandsuntergrenze beträgt 0,001872 mm. Weglänge und Abstandsuntergrenze sind keine Angabe der Kanalbreite oder der Druckbarkeit.
- Die jeweils 65 Tiefenprofile an den Stellen 7 und 11 blieben gleich. Keiner der 34.118 zuvor offenen Kontrollstrahlen wurde versperrt. Die 157 Rinnenstrahlen zeigen keine zusätzliche Verbesserung oder Verschlechterung über 0,002 mm gegenüber R11. Die je drei Schnitte an Rinne und Gegenflanke stimmen in den gemessenen Abmessungen und Abständen mit R11 überein.
- In zehn weiteren Schnitten kein gemessener Verlust des Nachbarabstands. In den sieben ovalen Profilen bleibt die große Breite gleich. Die kleine Breite ändert sich gegenüber dem Original maximal um 0,00656 mm, wie in R12b. Diese Stichproben belegen keine allgemeine Maßhaltigkeit.
- Die tiefste Stelle liegt nahe der seitlichen Luftverbindung. Der bisherige Luftwegnachweis bleibt maßgeblich. Eine vollständige Außenhaut darüber lässt sich aus dem geschätzten Rohrquerschnitt allein nicht rechtfertigen.

## R13 · 15.12.2026 · Gesamtmodell und unveränderte Bügelansicht

Unmarkierter Lauf am vierfarbigen Original mit 2.268.770 Dreiecken. In der zusätzlichen Formerkennung wurden 3.200 von 88.616 lokalen Maxima näher untersucht. Die radiale Nachprüfung rekonstruierte zwei kleine unregelmäßige Mulden. Die Ebenen-, Kanten- und Abtragsverfahren lieferten an diesem Modell keinen zusätzlichen bestätigten Eingriff. Ihr positiver Nachweis stammt aus [synthetischen Tests](RepairValidation.md).

- Gegen R12c sind an allen 8.786 festgelegten Strahlen die absoluten Abstände zur geschätzten Rundung identisch. 14 Einzelstellen, 30 Bereiche und die 157 Rinnenstrahlen liefern keinen weiteren Gewinn. Die größte Restabweichung bleibt 0,161568 mm. Gegen R10 sind 159 von 817 tiefen Proben und sechs von 30 Feldern um mehr als 0,002 mm verbessert. Über alle 8.786 Strahlen bleiben die drei bereits bekannten Verschlechterungen gegenüber R10 bestehen.
- Die beiden neuen Mulden liegen abseits dieser Messpunkte. Ihre größte Randspannweite beträgt 0,1121 bzw. 0,0909 mm. Die Tiefe des tiefsten Eckpunkts unter der gemeinsamen lokalen Randebene sinkt von 0,0161 auf 0,0068 mm bzw. von 0,0181 auf 0,0095 mm. Die Ebene geht durch den Mittelwert der Randpunkte mit flächengewichteter Normale. Diese Messung beschreibt die Abflachung. Die tatsächliche Sollform ist unbekannt.
- Beide Wände an 39.444 Paaren, die 97 Kerndreiecke und 228 umgebenden Dreiecke bleiben erhalten. Der 0,486 mm lange geprüfte Luftweg ist offen. 34.118 Hintergrundstrahlen bleiben frei. In zehn untersuchten Schnitten ist kein Verlust des Nachbarabstands gemessen. Keine Aussage zu ungemessenen Kanälen oder Druckbarkeit.
- Die manuelle Detailpinselprobe mit denselben 1.185 Dreiecken bei 25 und 100 % ist je Stufe in Auswahl, Punktbewegung, Elternzuordnung und Ersatzdreiecken bytegleich mit R12c. Sie bleibt ein eigener Vorgang. [Zeitreihe](R12-ContourValidation.md)

## R14 · 15.12.2026 · Tiefe, Luftweg und Zugänge

Das private vierfarbige Original mit 2.268.770 Dreiecken wurde im einfachen Modus ohne Markierung über „Gesamtes Modell reparieren“ geprüft. Intelligente Tiefenreparatur, 300 % Empfindlichkeit, 100 % Stärke. Die Referenzstrahlen wurden erst auf das Ergebnis angewendet. Die Tiefe bezieht sich auf die aus den umliegenden Schultern geschätzte Form. Gezählt wird eine Änderung des absoluten Abstands um mehr als 0,002 mm einschließlich möglicher Überfüllung.

| Prüfung | R13 | R14 |
|---|---:|---:|
| Tiefenproben näher an der Rundung als in R10, von 817 | 159 | 177 |
| Proben mit Restabstand unter 0,015 mm, von 817 | 102 | 111 |
| Median des absoluten Abstands der 817 Proben in mm | 0,02103 | 0,02073 |
| Felder mit verbessertem Median gegenüber R10, von 30 | 6 | 7 |
| Verbesserte Einzelstellen gegenüber R10, von 14 | 2 | 3 |
| Resttiefe über 0,05 mm, Anzahl Messpunkte | 43 | 43 |
| Größte Resttiefe in mm | 0,161568 | 0,161568 |

Direkt gegenüber R13 verbessern sich 20 der 8.786 Proben, darunter 18 tiefe. Keine Verschlechterung über der Prüfschwelle, größte Zunahme rund 0,000901 mm. Die stärkste lokale Abnahme geht von 0,034864 auf 0,004007 mm. Im zusätzlichen Feld mit 51 Proben sinkt der Median von 0,022288 auf 0,018978 mm. Gegenüber R10 bleiben drei Verschlechterungen über der Schwelle bestehen. Die 157 Rinnenproben ergeben vier Verbesserungen gegenüber dem bisherigen R11-Vergleichsstand. Die beiden festen Rinnenabstände liegen bei 0,00728 und 0,00471 mm. Der maximale Restfehler und die Anzahl tiefer Reststellen verhindern eine Abnahme als vollständige Rekonstruktion.

Beide Kanalwände bleiben an 39.444 Messpaaren identisch. 97 Kerndreiecke und 228 überwachte Umgebungsdreiecke unverändert. Kein Verlust unter 34.118 offenen Sichtstrahlen, alle Materialübergänge der je 65 Profile an den Stellen 7 und 11 gleich. 487 Stützstellen entlang des 0,486 mm langen Luftwegs ergeben weiterhin mindestens 0,001872 mm Abstand zur Oberfläche unter Berücksichtigung der Abtastung. Das ist keine Öffnungsweite.

Zusätzlich wurden die beiden Endpunkte des Weges entlang der Blickrichtung bis ins Freie geprüft. Projektion der vor den Endpunkten liegenden Dreiecksanteile ergibt am Original sowie bei R13 und R14 freie Strahlen mit rund 0,00965 und 0,00479 mm Mindestabstand zum Netz. Die Achsen liegen rund 0,20649 mm auseinander. Der gemeinsame Schnitt durch diese Achsen ist bei R13 und R14 deckungsgleich. In der Schnittebene liegt Material zwischen beiden Zugängen. Die Verbindung verläuft teilweise aus der Ebene heraus. Am Messpunkt 11 würde ein durchgehender Hub bis zur geschätzten Zielhöhe einen dieser Zugänge versperren. Das belegt einen realen Konflikt an dieser Stelle. Die konstruktive Absicht und die Ursache der übrigen Restvertiefungen bleiben offen.

## R15 · 15.12.2026 · Zwei gefaltete Taschen am Bügel

Drei vollständige, unmarkierte Läufe am vierfarbigen Original mit 2.268.770 Dreiecken. Bei 300 % Empfindlichkeit und 100 % Tiefenstärke erhielten alle Läufe bitgleiche Änderungsdaten. Die Suchstufe untersucht im gesamten Objekt 126.658 Starts, 48.105 unterschiedliche Fronten und 316 Randvarianten. Sie schließt sechs Taschen. Die neue Suche selbst erreichte hier kein Limit. Andere Stufen meldeten weiterhin Prüfgrenzen.

Am Bügel sinkt der Abstand zur geschätzten Kontur bei zwei im Schnitt nachgewiesenen Füllungen von 0,07155 auf 0,01508 mm und von 0,05648 auf 0,00883 mm. Beide Schnittfenster zeigen einen tatsächlichen Materialzuwachs ohne lokalen Abtrag. Gleiche Kamera, Beleuchtung und Maßstäbe im privaten Bildvergleich. Das Ausmaß der Füllung ist digital am Netz gemessen. Die Zielkontur bleibt eine Schätzung.

| Messung | R14 | R15 |
| --- | ---: | ---: |
| Messpunkte tiefer als 0,05 mm von 8.786 | 43 | 40 |
| Ursprünglich tiefe Proben mit absolutem Restabstand unter 0,015 mm von 817 | 111 | 120 |
| Gegen R10 um mehr als 0,002 mm näher, tiefe Proben | 177 | 189 |
| Größte Resttiefe in mm | 0,16157 | 0,16157 |

Gegen R14 liegen 22 Proben mehr als 0,002 mm näher, darunter 12 tiefe. Keine liegt um mehr als 0,002 mm weiter weg. Größte Verschlechterung 0,00167 mm. Überfüllung zählt bei allen absoluten Abständen mit. Bei den 14 festgelegten Einzelstellen und den Medianen der 30 Bereiche kein weiterer Gewinn über dieser Schwelle. Gegen R10 bleiben drei bessere Einzelstellen und sieben bessere Bereichsmediane sowie drei schlechtere Messstrahlen im Gesamtraster. Proben zählen keine Löcher.

Die 97 Kerndreiecke und 228 überwachten Umgebungsdreiecke am Durchgang blieben unangetastet. 39.444 Wandpaare beiderseits des Kanals sind identisch zum Original. Die je 65 Tiefenstrahlen an den Stellen 7 und 11 sowie 34.118 zuvor freie Sichtstrahlen zeigen keine Blockade. Die 0,486 mm lange räumliche Prüflinie behält bei 487 Proben eine konservative untere Abstandsgrenze von 0,00187 mm. Die beiden Austrittsstrahlen haben weiter mindestens rund 0,00965 und 0,00479 mm Abstand zum Netz. Das sind lokale Messungen ohne Aussage zur Druckbarkeit der Öffnung.

## R16 · 15.12.2026 · Getrennte Größenbereiche

Drei vollständige Läufe über „Gesamtes Modell reparieren“ am jeweils unveränderten vierfarbigen Original. Keine Auswahl, 300 % Empfindlichkeit, 100 % Tiefenstärke. A und B sind die beiden im R15-Schnitt belegten Taschen mit 0,09116 und 0,13953 mm Randspannweite. Die Resttiefen sind Abstände zur geschätzten Kontur.

| Bereich in mm | Verschlüsse insgesamt | Wegen Größe ausgelassen | Resttiefe A in mm | Resttiefe B in mm | Messpunkte über 0,05 mm |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0,00 bis 1,00 | 6 | 0 | 0,01508 | 0,00883 | 40 |
| 0,00 bis 0,10 | 4 | 2 | 0,01508 | 0,05648 | 41 |
| 0,10 bis 1,00 | 2 | 4 | 0,07155 | 0,00883 | 42 |

Die Vollbereichsdaten stimmen bitgenau mit R15 überein. Das unabhängige Auslesen der sechs Randkurven und der Vergleich aller Eltern, Ersatzdreiecke, verschobenen Punkte und Masken bestätigen in beiden Teilläufen genau die erwarteten Teilmengen. Beide Grenzen sind einschließlich, hier lag keine Öffnung exakt bei 0,10 mm.

In allen drei Läufen blieben die 228 überwachten Umgebungsdreiecke, 39.444 Wandpaare und beide Ausgänge des Nachbarkanals unverändert. Keine neuen erkannten lokalen Nullflächen oder Kontakte, identische gerichtete Naht und Eulerzahl pro Änderungskomponente, Wiederherstellung geprüft. Die tiefste Reststelle von 0,16157 mm blieb erhalten. Diese Prüfung weist keine neuen Treffer gegenüber R15 nach.

## R17 · 15.12.2026 · Rinnenbreite und offene Risse

Vierfarbiges Original mit 2.268.770 Dreiecken. In Chrome jeweils neu eingelesen. Gesamtes Modell ohne Markierung, Tiefenmodus, 300 % Empfindlichkeit, 100 % Stärke, Kratergrößenfilter aus. Im Vollbereich stimmen die Masken, verschobenen Punkte, Eltern und neuen Dreiecke mit R16 und dem ungefilterten Kontrolllauf überein. Alle vier Farben blieben beim erneuten Einlesen der 3MF erhalten.

Die Messung der 24 Abschnitte im **gesamten Modell** ergab geschätzte Querbreiten von 0,01969 bis 0,11950 mm. 12 liegen bei höchstens 0,04 mm, 20 bei höchstens 0,05 mm. Diese beiden Anzahlen sind aus den ungerundeten Messwerten abgeleitet. Am Bügel bleiben trotz Vollbereich Vertiefungen mit bis zu 0,162 mm Abweichung. Das ist eine Tiefenangabe. Der Breitenregler ändert die Auswahl der Rekonstruktionen.

Das ursprüngliche indexierte Netz hat null offene Kanten. Nach dem Ausklammern von 22 flächenlosen Dreiecken in der separaten Rissdiagnose erscheinen 48 offene Kanten. Die Prüfung mit 0,00 bis 1,00 mm ergab keinen geeigneten vierkantigen Riss. Der positive Test für den Verschluss eines Risses ist deshalb ein synthetischer Test.

Beim Bereich ab 0,10 mm weichen zwei Hintergrundstrahlen vom historischen Stand R11 ab, einer je Richtung. Der strikte Vergleich mit R11 schlug deshalb fehl. Gegen das Original blieb die Hintergrundmaske im Prüfausschnitt deckungsgleich. Der abweichende Materialtreffer hat exakt die ursprüngliche Tiefe und liegt auf einem unveränderten Originaldreieck. Im Vollbereich entsprechen die zwei Strahlen R11. Für den Durchgang wurden zusätzlich die Wände und beide Ausgänge geometrisch geprüft.

| Breite in mm | Abschnitte im Bereich | Ausgelassene Originalflächen | Ausgelassene neue Dreiecke | Bügelproben über 0,05 mm Tiefe von 8.786 |
|---|---:|---:|---:|---:|
| 0,00 bis 1,00 | 24 | 0 | 0 | 40 |
| 0,00 bis 0,10 | 23 | 56 | 86 | 40 |
| 0,10 bis 1,00 | 1 | 1.070 | 1.222 | 60 |

Für den Vergleich wurde die Messung der Breiten und zugehörigen Quellflächen lokal mitprotokolliert. Der vollständige Messlauf und die Browsergeometrie stimmten bytegenau überein. Bei beiden eingeschränkten Bereichen entsprachen die fehlenden Quellflächen genau den Ausschlüssen. Die übrigen Eltern, Dreiecke und alle 8.033 verschobenen Punkte waren bytegleich. In allen drei Läufen blieben 39.444 Wandpaare, 228 Umgebungsdreiecke und die beiden gemessenen Ausgangsabstände von rund 0,00965 und 0,00479 mm unverändert. Das sind Abstände der Prüfstrahlen zur Geometrie, keine Durchmesser. Der geprüfte Weg blieb über 0,486 mm frei. Die Prüfung belegt den digitalen Zustand. Aus den kleinen Abständen folgt keine Zusage für einen Ausdruck.

Keine neue lokale Nullfläche, kein erkannter neuer Kontakt und keine neue Naht über 60° in den geprüften Änderungen. Abbruch, Sicherung und Wiederherstellung bestanden. Die Anwendung meldet weiterhin eine Prüfgrenze.

## R18 · 15.12.2026 · Füllhöhe am Vierfarbenmodell

Drei separate Chrome-Läufe über den regulären Button, jeweils mit demselben Original aus 2.268.770 Dreiecken, ohne Markierung, Empfindlichkeit 300 %, Reparaturstärke 100 %, Breitenfilter aus. Referenz ist der vollständige R17-Lauf. Die Kameradaten, Referenzpunkte und Zuordnungen gehen nur in die Auswertung ein. Die 8.786 festen Messpunkte zählen den absoluten Abstand zur geschätzten Rundung, einschließlich Überhöhungen. Die letzte Spalte zählt ausschließlich Resttiefen oberhalb der Schwelle.

| Füllhöhe | Zusätzliche Mulden am Modell | Davon in der Bügelansicht sichtbar | Alte / neue Dreiecke zusätzlich | Über 0,002 mm näher / weiter | Über 0,05 mm tief |
|---|---:|---:|---:|---:|---:|
| 0 % | 0 | 0 | 0 / 0 | 0 / 0 | 40 |
| 75 % | 2 | 1 | 31 / 79 | 5 / 0 | 40 |
| 100 % | 11 | 3 | 360 / 450 | 12 / 2 | 39 |

Sichtbar bedeutet, dass mindestens ein ursprüngliches Dreieck der zusammenhängenden Zusatzfläche in der registrierten Bügelansicht liegt. Bei 100 % sank die Resttiefe an einer neu erreichten Messstelle von 0,05135 auf 0,00027 mm. Bei 75 % blieb sie unverändert. An einer zweiten Stelle betrug sie 0,02446, 0,00197 und 0,00130 mm bei 0, 75 und 100 %. Größte lokale Zunahme des absoluten Fehlers gegenüber R17 rund 0,00351 mm. Die größte Abweichung im Messfeld blieb bei 0,16157 mm. Die Referenz ist eine lokale Schätzung. Auch der offene Kanal fällt in das Messfeld. Die Zahl der Messpunkte ist keine Lochanzahl.

Bei allen drei Läufen blieben 97 Kanalflächen und 228 Umgebungsdreiecke unverändert. 39.444 Wandpaare waren deckungsgleich, je 65 Strahlen an den beiden Kontrollstellen hatten dieselben Materialübergänge. Der geprüfte 0,486 mm lange Luftweg blieb mit einer rechnerischen Untergrenze von 0,001872 mm frei. Beide Ausgangsstrahlen hatten unverändert rund 0,00965 und 0,00479 mm Abstand zur Geometrie. Die Werte belegen den digitalen Durchgang. Eine Druckprobe fehlt.

Die Nullstellung ergab dieselben Punkt-IDs, Positionen, Ersetzungen, Eltern und neuen Dreiecke wie R17. Alle früheren Punktänderungen und Ersatzdreiecke blieben auch bei positiver Füllhöhe bytegleich erhalten. Die drei vollständigen Läufe dauerten rund 96, 109 bzw. 100 Sekunden für 0, 75 bzw. 100 % in dieser Testumgebung. Die Prüfgrenze wurde weiterhin gemeldet. Keine vollständige Beseitigung der Vertiefungen.

## R19 · 15.12.2026 · Punktkontakte und Überhöhungen

Vierfarbiges Original mit 2.268.770 Dreiecken, Chrome 159 auf dem Mac mit WebGL 2 über SwiftShader. Jeweils frischer Import, keine Markierung, „Intelligente Tiefenreparatur“, Empfindlichkeit 300 %, Reparaturstärke 100 %, Auffüllen und Rekonstruktion 100 %, Glättung und Abtrag 0 %, Größenfilter aus. Auswertung mit identischer Kamera und Beleuchtung. Unveränderte 14 Einzelstellen, 30 Bereiche und 8.786 Messstrahlen der registrierten Ansicht. Die Kamera und die Messwerte dienen ausschließlich der Auswertung.

| Füllhöhe | Zusätzliche Mulden am Gesamtmodell | Davon im Bügelbild | Restproben tiefer als 0,05 mm | Zeit bis zur Übernahme |
|---|---:|---:|---:|---:|
| 0 % | 0 | 0 | 40 | 129 s |
| 75 % | 3 | 1 | 40 | 104 s |
| 100 % | 12 | 4 | 37 | 105 s |

Ein Lauf je Einstellung, keine Geschwindigkeitsgarantie. Nullstellung bytegleich mit R17 und R18. Gegenüber R18 bei voller Höhe kam eine tiefe Tasche mit 84 Quelldreiecken hinzu. Die sieben Dreiecke beider rückwärtigen Fächer blieben unverändert. Die vier Stellen A bis D entsprechen dem lokalen Bildvergleich. Positive Werte liegen unter der geschätzten Rundung, negative darüber.

| Messstelle | R17 in mm | R18 bei 100 % in mm | R19 bei 100 % in mm |
|---|---:|---:|---:|
| A · tiefe Tasche | 0,09575 | 0,09575 | 0,00963 |
| B · dieselbe Tasche | 0,07646 | 0,07646 | 0,00969 |
| C · schräger Rand | −0,00427 | −0,00695 | −0,00438 |
| D · zweiter Rand | 0,00136 | −0,00487 | 0,00009 |
| Mitte zwischen C und D | 0,05135 | 0,00027 | 0,00413 |

Im direkten Vergleich zu R18 verbesserten sich 13 absolute Abstände um mehr als 0,002 mm. Ein Abstand nahm um mehr als 0,002 mm zu, die Vertiefung zwischen C und D. Keine zusätzliche Überhöhung über dieser Änderungsschwelle. Gegenüber R17 verbesserten sich 23 absolute Abstände um mehr als 0,002 mm, keiner verschlechterte sich über diese Schwelle hinaus. Die größte Abweichung im Messfeld bleibt 0,16157 mm. Die 37 Restproben umfassen auch den geschützten Durchgang. Daraus lässt sich keine Lochzahl ableiten. Die Anwendung meldet weiterhin eine Prüfgrenze.

Alle drei Ergebnisse behielten die 97 Kanalflächen und 228 Nachbarflächen. 39.444 Wandpaare waren deckungsgleich, je 65 Kontrollstrahlen an beiden Stationen hatten unveränderte Materialübergänge. Auf dem 0,486 mm langen Luftweg blieb die rechnerische Untergrenze des Freiraums bei 0,001872 mm. Die beiden Ausgangsstrahlen hatten unverändert rund 0,00965 und 0,00479 mm Abstand zur Geometrie. Das sind digitale Abstände zum jeweiligen Strahl und keine Durchmesser.

Bei 100 % entstanden 2.269.336 Dreiecke. Volumenänderung des gesamten Modells rund +0,0612 mm³. Unveränderte Geometrie außerhalb der gemeldeten Bereiche, keine neuen Nullflächen, festgestellten Kontakte oder zusätzlichen Nahtwinkel über 60° im geprüften Bereich. Anschlusskanten und Euler-Werte der Ersatzflächen, beide Farbströme und Rückkehr über 70 Blöcke geprüft. 3MF unabhängig eingelesen und im Browser wieder geöffnet. Alle Koordinaten und Farben stimmten überein. Das Original blieb erhalten.

Die abschließende Trennung der beiden Suchgrenzen ließ die Vorschlagslisten bei allen drei Einstellungen unverändert. Der erneut über die Oberfläche ausgeführte 100-%-Lauf lieferte bytegleiche Punkt-IDs, Positionen, Flächenauswahl, Ersetzungen, neue Dreiecke und Eltern.

## R20 · 15.12.2026 · Automatische Flankenkorrektur

Drei vollständige Läufe in Chrome am unveränderten vierfarbigen 3MF mit 2.268.770 Dreiecken. Keine Markierung, Empfindlichkeit 300 %, Reparaturstärke 100 %, Werkzeugstärken in der Reihenfolge Glätten, Auffüllen, Abtragen und Rekonstruktion 0, 100, 0 und 100 %. Größenfilter aus. Alle Vergleiche mit R19 bei gleicher Reglerstellung. Keine Prüfstrahlen im Suchverfahren.

| Füllhöhe | Zusätzliche Punkte im Modell | Resttiefe links in mm | Resttiefe rechts in mm | Proben tiefer als 0,05 mm |
|---|---:|---:|---:|---:|
| 0 % | 0 | 0,08081 | 0,07804 | 40 |
| 75 % | 10 | 0,06347 | 0,07060 | 40 |
| 100 % | 9 | 0,06320 | 0,06293 | 37 |

Beide Stellen liegen an derselben Flanke und blieben unter R19 bei allen drei Höhen gleich. Je nach Höhe geben die früheren Reparaturen unterschiedliche Nachbarschaften frei. Die Zahl neuer Treffer ist kein Gütemaß. Bei 100 % veränderten sich vier der 8.786 festen Proben, zwei davon um mehr als 0,002 mm. Kein absoluter Abstand und kein Überstand über die geschätzte Form nahm zu. Ein bereits unter R19 verbliebener Überstand von 0,00438 mm blieb gleich. Gegen R10 verbesserten sich 281 absolute Abstände um mehr als 0,002 mm, keiner verschlechterte sich über diese Schwelle hinaus.

Im vergrößerten Ausschnitt mit gleicher Kamera und Beleuchtung änderten sich 6.169 Bildstrahlen um mehr als 0,00001 mm in Kameratiefe. Keiner lag über der zwischen den Referenzproben linear interpolierten Rundung. Diese zusätzliche Stichprobe verwendet dieselbe Schätzung und liefert keine unabhängige CAD-Sollfläche. Sichtstrahlen können beim Anheben auf eine andere Dreiecksfläche treffen. Der größte zusätzliche tatsächliche Punktweg betrug 0,00652 mm. Die tiefste Stelle im festen Messfeld blieb bei 0,16157 mm. Mehrere tiefe Stellen haben seitlichen Zugang zu weiteren Hohlräumen. Ein vollständiger Verschluss ist nicht belegt.

Im ersten Versuch änderten sich drei von 65 Kontrollstrahlen der zweiten Station hinter der sichtbaren Wand. Die zusätzliche Außenprüfung ließ diese Stelle aus. Danach blieben in allen drei Läufen die 97 Kanalflächen und 228 Nachbarflächen unverändert. Alle 39.444 Wandpaare waren deckungsgleich, je 65 Kontrollstrahlen an beiden Stationen hatten dieselben Materialübergänge. Auf dem 0,486 mm langen geprüften Luftweg blieb die rechnerische Untergrenze des Freiraums bei 0,001872 mm. Der Abstand zum ersten Ausgangsstrahl sank bei voller Höhe von 0,009649 auf 0,009550 mm. Bei 0 und 75 % blieb er unverändert. Am zweiten Ausgang blieben es 0,004790 mm. Diese Abstände sind keine Durchmesser. Beide Ausgänge blieben offen.

Bei 100 % ergeben sich 2.269.336 Dreiecke und eine Volumenänderung von rund +0,06120 mm³ gegenüber dem Original. Die Zusatzstufe änderte 59 Originaldreiecke an neun Punkten. Die Ersatzdreiecke, ihre Eltern und alle früher bewegten Punktpositionen blieben bei jeder Höhe bitgleich zu R19. Bei 0 % waren auch die Änderungsmaske und alle Punktdaten identisch. Keine Übertragung von privaten Modellen oder Kameradaten ins Repository.

## R21 · 15.12.2026 · Umfang, Rückseite und Resttiefe

Drei voneinander unabhängige Läufe in Chrome am vierfarbigen Original mit 2.268.770 Dreiecken. Ohne Markierung über „Außenkontur rekonstruieren“ und „Gesamtes Modell reparieren“. Die Messstellen wurden erst nach dem Lauf ausgewertet. Für das Original wurde das unveränderte Netz separat in dieselbe Ansicht projiziert. Die gespeicherten Sollabstände der festen Referenz stammen aus der R10-Ansicht. Sie sind keine Messung des unbearbeiteten Originals. Die 8.786 festen Bildstrahlen im Bügelbereich beziehen sich auf dieselbe geschätzte Form. „Tief“ bedeutet mehr als 0,05 mm darunter. Mehrere Strahlen können denselben Krater treffen.

| Stand | Bewegte Punkte im Modell | Zusätzliche Konturpunkte höher / tiefer | Tiefe Messpunkte | Größte Resttiefe in mm |
|---|---:|---:|---:|---:|
| Original | – | – | 99 | 0,16157 |
| R10 | – | – | 51 | 0,16157 |
| R20 bei voller Füllhöhe | 8.042 | – | 37 | 0,16157 |
| R21 mit 25 % | 8.330 | 217 / 110 | 51 | 0,16157 |
| R21 mit 75 % | 8.420 | 219 / 114 | 42 | 0,16157 |
| R21 mit 100 % | 8.377 | 223 / 112 | 37 | 0,16157 |

Bei 100 % blieben gegenüber R20 alle früher bewegten Punktpositionen, Ersatzkoordinaten, Eltern und zu ersetzenden Dreiecke bitgleich. 335 weitere Punkte mit maximal 0,00614 mm Weg beeinflussten 1.624 zusätzliche Dreiecke. Auf 41 Bildstrahlen änderte sich der Abstand zur Referenz. Vier absolute Abstände sanken um mehr als 0,002 mm, keiner stieg um mehr als diesen Wert. Kein neuer Vorzeichenwechsel über die Sollfläche. An sechs bereits erhöhten Proben stieg der Überstand um bis zu 0,000574 mm. Im Ausschnitt A sank die Resttiefe von 0,01447 auf 0,01187 mm. Im Ausschnitt B blieb sie bei 0,16006 mm. Bei 25 und 75 % wechselten gegenüber R20 bei voller Höhe ein bzw. zwei Werte auf die hohe Seite. Dabei ändern sich auch die zugelassenen Ersatzflächen der vorherigen Stufen.

Gegenüber dem unveränderten Original wurden bei 100 % insgesamt 692 absolute Abstände um mehr als 0,002 mm besser und 73 schlechter. Gegen R10 waren es 284 Verbesserungen und drei Verschlechterungen. Die frühere einseitige Muldentiefe ergibt gegen R10 285 bessere und keine schlechtere Probe über dieser Schwelle. Diese Zählweise lässt Überstände unberücksichtigt.

Der separat verfolgte Profilabschnitt umfasst 1.496 ursprüngliche Dreiecke und 602 auswertbare Punkte ohne Endringe. Von zwölf Umfangssektoren enthalten neun bewegte Punkte. R20 bewegte 54 dieser Punkte, R21 bei voller Stärke 64. Der quadratische Mittelwert der Winkel an den Innenkanten lag im Original bei 27,195°, in R20 bei 22,702° und in R21 bei 22,670°. Das 95. Perzentil lag bei 65,78°, 50,18° und 49,95°. Die mittlere absolute radiale Abweichung zur gemeinsamen Profilanpassung sank von 0,006890 auf 0,006872 mm gegenüber R20. Diese Referenz ist kein unabhängiges CAD-Modell. Die Änderung ist klein. Der Bügel wurde nicht vollständig glatt.

Alle drei Läufe bewahrten 97 Flächen des Kanals und 228 umgebende Flächen. Alle 39.444 gegenüberliegenden Wandmessungen sowie je 65 Folgen von Materialübergängen an zwei Stationen blieben identisch. Für den geprüften 0,486 mm langen Luftweg blieb die rechnerische Untergrenze des freien Abstands bei 0,001872 mm. Bei 100 % sank der Abstand am ersten Ausgangsstrahl gegenüber dem Original wie in R20 von 0,009649 auf 0,009550 mm. Bei 25 und 75 % blieb er unverändert. Am zweiten Ausgang blieb er immer bei 0,004790 mm. Diese Werte sind keine Durchmesser. Beide Ausgänge waren frei.

Beim identischen manuellen Detailstrich ergaben 1.185 direkt markierte und 709 ergänzte Dreiecke dieselbe Auswahl von 1.894 Dreiecken bei 25 und 100 %. Größter Punktweg 0,00435 bzw. 0,01253 mm, 96 bzw. 93 bewegte Punkte. Die Orientierung und Freigabe hängen von der jeweiligen Schrittweite ab. Alle bewegten Punktfächer und Eltern der Ersatzflächen lagen innerhalb der angezeigten Auswahl. Beide Läufe kehrten zum Ausgangsstand zurück.

## R22 · Automatischer Vollkörper am vierfarbigen Original

Vollmodell mit 2.268.770 Dreiecken, keine Markierung, Methode „Außenkontur rekonstruieren“. Die Messkoordinaten, Ausschnitte und Kameradaten wurden nur für die nachträgliche Auswertung verwendet. Der Nutzer bestätigte am 15.12.2026, dass der innenliegende Kanal unter der Rinne gefüllt werden soll. Der benachbarte Durchgang bleibt frei. Die frühere Forderung nach unveränderten Höhen beider Wände gilt für die Innenfüllung deshalb nicht mehr. Die alte Messung wurde zusätzlich weitergeführt.

### Schaft bei 100 %

Ein Abschnitt mit 63 Querschnitten wurde neu aufgebaut. 5.354 Dreiecke wurden durch 8.732 ersetzt. Die Euleränderung von +61 entspricht der vorherberechneten Bilanz aus 21 Henkeln, vier ursprünglichen Teilstücken im Schnittbereich, neun inneren Endkonturen und sieben zusätzlichen Punktfächern. Die übrigen Änderungen behielten ihre Eulerzahl. Alle 13.022 gerichteten Randkanten der gesamten geänderten Fläche stimmen überein. Alle neuen Mantelflächen gehören zur selben zusammenhängenden Schale. Das Modell hat weiterhin 56 kantenverbundene Komponenten und 126 bereits zuvor als nichtmannigfaltig klassifizierte Kanteninzidenzen. Keine neuen offenen Kanten oder entarteten Dreiecke. Unter den geprüften geänderten Dreiecken vor der Reparatur sieben Überschneidungspaare, danach null.

Bei 121 festen Querschnitten mit je 144 Richtungen traten im Original 2.213 und in R21 noch 2.174 Mehrfachtreffer auf. In R22 hatten alle 17.424 Strahlen im Prüffenster einen einzigen Austritt. Als zusätzliche Kennzahl sank die größte Abweichung eines radialen Messwerts vom Mittel seiner beiden Winkel-Nachbarn von 0,15062 auf 0,001405 mm. Die größte lokale Breitenänderung über die 32 geprüften Richtungen im Kern betrug 2,26 %. An den sieben bisherigen Ovalstationen änderten sich die große Breite um höchstens 0,00528 mm und die kleinere um höchstens 0,00472 mm. Wo alle ursprünglichen Bezugspunkte ersetzt wurden, wurden Mittelpunkt und Abmessungen in der gleichen Schnittebene auf eine eindeutige Entsprechung geprüft.

An der früheren Kanalmitte mit 0,02863 mm Spaltweite liegt nun Material. Von den 39.444 ursprünglichen Mittelpunkten des Luftspalts lagen 39.093 im Material. 351 blieben am Ende des Abschnitts in Luft. Dafür wurde die Zahl aller Durchtritte vom Außenraum bis zu jeder Probe auf gerade oder ungerade geprüft. Die Anzahl ist keine Volumenquote. Eine vollständig lückenlose Füllung bis in den Anschluss ist nicht belegt.

### Vergleich der Oberfläche bei 100 %

Von 2.851 festen Bildmessungen am Schaft lagen im Original 31, bei R21 drei und bei R22 keine mehr als 0,05 mm unter der geschätzten Kontur. Die größte gemessene Tiefe sank von 0,09486 über 0,06235 auf 0,02049 mm. Die mittlere absolute Abweichung sank von 0,00861 über 0,00673 auf 0,00368 mm.

Im gesamten Bildfeld einschließlich Ansatz blieben 33 von 8.786 Messwerten tiefer als 0,05 mm. Im Original waren es 99 und bei R21 noch 37. Die größte Tiefe am breiten Anschluss blieb bei 0,16157 mm. Gegenüber R21 verbesserten sich 1.354 absolute Abstände um mehr als 0,002 mm, 283 verschlechterten sich entsprechend. An 400 Messpunkten nahmen Überstände um mehr als 0,002 mm zu, maximal um 0,01879 mm. Die Zahl der Überstände von mehr als 0,01 mm sank von 1.035 auf 935. Die 8.786 Messungen beziehen sich auf geschätzte Schulterflächen, mehrere Messwerte können zum gleichen Krater gehören.

Das Gesamtmodell hat nach diesem Lauf 2.272.658 Dreiecke. Die Volumenänderung beträgt insgesamt +0,07221 mm³, davon +0,01288 mm³ am neu aufgebauten Abschnitt. Die Dreiecksqualität im veränderten Bereich stieg im Median von 0,797 auf 0,839. Die dünnste Facette verschlechterte sich von 0,00473 auf 0,00289. Positionen außerhalb der bestätigten Bereiche sowie die Zuordnung beider Farbströme wurden gegen den Ausgangsstand geprüft. Browserexport, unabhängiger Rückimport und frisches Öffnen der 3MF ergaben vier Farben und die erwarteten Positionen und Farbwerte.

### Stärkeregler und freier Durchgang

| Stärke | Punkte bewegt | Tiefe Messwerte im Gesamtbild | Davon im Schaft | Innenproben in Material | Dauer bis zur Anzeige | Größte RSS-Summe |
|---|---:|---:|---:|---:|---:|---:|
| 100 % | 8.305 | 33 | 0 | 39.093 | 131,9 s | 2.113 MiB |
| 75 % | 8.346 | 38 | 0 | 39.095 | 109,2 s | 2.077 MiB |
| 25 % | 8.256 | 39 | 0 | 39.099 | 105,8 s | 2.152 MiB |

Je ein automatisierter Chrome-Lauf mit SwiftShader auf dem Mac. Die Speichersummen sind Prozessstichproben. Sie enthalten auch gemeinsam genutzten Speicher. Die Läufe erfolgten teilweise parallel zu anderen Prüfungen. Die Zahlen sind keine isolierten Laufzeitvergleiche. Alle drei Läufe meldeten eine erreichte Prüfgrenze.

Alle drei Stärken erhielten dieselben 97 Kanalflächen und 228 Nachbarflächen, 34.118 freie Hintergrundstrahlen und die Materialübergänge aller 65 Kontrollstrahlen an Station 11. An Station 7 blieben 63 von 65 Kontrollstrahlen innerhalb der bisherigen Grenze von 10⁻¹⁰ mm. Bei zwei Strahlen änderte sich der Austritt an der durch die neue Triangulierung geteilten Rückwand um 0,000000712 bzw. 0,000000072 mm in Richtung eines größeren Luftspalts. Der frühere Gleichheitstest ist damit an diesen beiden Strahlen nicht erfüllt. Die Reihenfolge und Orientierung der Übergänge sowie die ursprüngliche Zuordnung blieben gleich. Für diese Gegenprobe wurde eine Verengung unabhängig von der Größe ausgeschlossen.

Am 0,486 mm langen benachbarten Luftweg ergaben 487 Proben einschließlich einer Schranke zwischen den Proben weiterhin mindestens 0,001872 mm freien Abstand. Die beiden Ausgangsstrahlen blieben frei. Bei 100 % sank der erste Abstand wie bei R21 von 0,009649 auf 0,009550 mm. Bei 75 % und 25 % blieb er unverändert. Der zweite Abstand betrug jeweils 0,004790 mm. Diese Werte sind Abstände der Prüflinien zur Oberfläche. Ein Probedruck steht aus.

## R22a · 15.12.2026 · Vorrepariertes Trike

Als reproduzierbare Eingabe diente der wieder importierte vierfarbige Browserexport aus der früheren Tiefenreparatur mit 2.269.288 Dreiecken. Die im Nutzerbild sichtbaren Kennzahlen stimmten vollständig mit dem R22-Kontrolllauf überein. Das belegt keine Identität der zwei Dateien. Beide Versionen liefen mit „Außenkontur rekonstruieren“ bei 100 % über „Gesamtes Modell reparieren“ ohne Markierung. Die erste Achsschätzung wurde am streifenden Schnitt vorzeitig gestoppt. R22a erkennt bei erneuter Messung 21 innere Verbindungen und ersetzt 5.397 Dreiecke durch 8.817 am Schaft.

| Messung am Zwischenstand | R22 | R22a |
|---|---:|---:|
| Vollkörperabschnitte | 0 | 1 |
| Bewegte Punkte / Absenkungen im Gesamtmodell | 8.270 / 160 | 8.158 / 127 |
| Querschnitte mit zusätzlichen Übergängen von 121 | 48 | 0 |
| Richtungen mit zusätzlichen Übergängen von 17.424 | 2.174 | 0 |
| Ursprüngliche innere Luftproben in Material von 39.444 | 0 | 39.133 |
| Größte Resttiefe an 2.851 Schaftproben | 0,06235 mm | 0,01718 mm |
| Resttiefe über 0,05 mm an 8.786 Bildproben | 39 | 35 |

311 innere Luftproben an der Endnaht bleiben frei. Alle 35 tiefen Bildproben liegen außerhalb des Schaftmessbereichs. Am Ansatz bleiben bis zu 0,16157 mm Resttiefe. Die maximale Überschreitung der lokalen Sollfläche im Schaft beträgt 0,02168 mm. Die feste Bildmessung ist eine Schätzung, keine CAD-Referenz.

Die 97 Flächen des Nachbarwegs und die 228 Flächen des erweiterten Prüfbereichs wurden über beide Elternzuordnungen bis zur Ursprungsgeometrie zurückverfolgt. Bei R22 war eine der 228 verändert, bei R22a alle geometrisch identisch. Die 487 Proben des 0,486 mm langen Wegs ergeben weiterhin mindestens 0,001872 mm freien Abstand einschließlich der Schranke zwischen Messpunkten. Beide Ausgangsstrahlen bleiben frei mit Abständen von 0,009649 und 0,004790 mm. Alle 34.118 freien Bildstrahlen bleiben frei.

Bei Station 11 unterscheiden sich sechs von 65 Kontrollstrahlen gegenüber R11. Alle 65 entsprechen dem R22-Nachlauf. Bei Station 7 ändern sich zwei Rückwandtreffer um weniger als 0,00000025 mm. Zahl und Reihenfolge der Übergänge bleiben erhalten. Die strikte Gleichheitsprobe gegenüber R11 ist damit nicht überall erfüllt. Zu den Grenzen gehören außerdem die gemeldete Prüfgrenze, frühere nichtmannigfaltige Modellstellen und der fehlende Probedruck.

## R23 · 15.12.2026 · Breiter Anschluss

Zwei vollständige Läufe über „Gesamtes Modell reparieren“ mit „Außenkontur rekonstruieren“, Stärke 100 %, ohne Markierung. Je ein Lauf am vierfarbigen Original und am früheren Tiefenreparatur-Export. Vergleich je Eingang gegen R22a. Beim Original ist der R22-Vergleichsstand durch den vorigen bytegleichen Kontrolllauf belegt. Die Kameradaten, Strahlen und Prüfbereiche werden nur für die nachträgliche Auswertung verwendet.

| Messung | Original | Vorrepariert |
|---|---:|---:|
| Dreiecke vor und nach R23 | 2.268.770 → 2.272.658 | 2.269.288 → 2.273.018 |
| Punkte bewegt, davon zusätzlich am Anschluss | 8.540 / 235 | 8.420 / 262 |
| Zusätzlich berührte Dreiecke | 834 | 934 |
| Median der zusätzlichen Bewegung in mm | 0,00221 | 0,00209 |
| Größte zusätzliche Bewegung in mm | 0,00736 | 0,00736 |
| Zusätzlicher Volumenzuwachs in mm³ | 0,000772 | 0,000784 |
| Kanten über 60° im Zusatzbereich, R22a → R23 | 92 → 80 | 90 → 76 |
| Median des Kantenwinkels | 15,87° → 13,19° | 13,77° → 11,60° |
| Resttiefe über 0,01 mm von 8.786 Bildproben | 791 → 732 | 747 → 696 |
| Resttiefe über 0,02 mm | 290 → 277 | 294 → 276 |
| Resttiefe über 0,05 mm | 33 → 33 | 35 → 35 |
| Absoluter Fehler um mehr als 0,002 mm kleiner / größer | 269 / 53 | 254 / 35 |
| Überhöhung über 0,01 mm | 935 → 944 | 965 → 976 |
| Überhöhung über 0,02 mm | 119 → 119 | 120 → 120 |

Die stärkste örtliche Verbesserung im registrierten Vergleich am Original beträgt rund 0,011 mm entlang des Bildstrahls. Der kleine Einbruch dort sinkt von 0,01891 auf 0,00795 mm. Eine andere Probe verschlechtert sich um 0,00751 mm. Die größte Überschreitung der geschätzten Kontur bleibt 0,03920 mm. Die Proben mit Resttiefe über 0,05 mm bleiben unverändert, maximal 0,16157 mm am Luftweg. Die Stichproben sind keine Anzahl von Löchern. Die geschätzte Referenzfläche ist keine bekannte Konstruktionsfläche.

**Luftweg und Schaft.** In beiden Fällen blieben alle 97 Kerndreiecke und alle 228 Dreiecke der erweiterten Prüfung geometrisch identisch zum Original. Der 0,486 mm lange Weg bleibt mit 487 Abstandsproben und Zwischenraumschranke durchgängig. Die untere Schranke des Abstandes beträgt weiter 0,001872 mm. Die freien Ausgangsstrahlen haben beim Original 0,009550 und 0,004790 mm Abstand, beim Zwischenstand 0,009649 und 0,004790 mm. In 121 Schaftquerschnitten mit 17.424 Richtungen keine zusätzlichen Übergänge. Von 39.444 ursprünglichen inneren Luftproben liegen 39.093 bzw. 39.133 im Material. Eine kleine Restzone an der Naht bleibt.

**Abweichungen an der Sichtkontur.** Vom Original aus bleiben alle 34.118 registrierten freien Bildstrahlen frei. Beim vorreparierten Stand sind 34.112 frei. Sechs streifende Bildstrahlen treffen jetzt die äußere Silhouette derselben großen Hintergrundfläche. Im gesamten Bild bleiben neun getrennte Hintergrundbereiche erhalten. Die 65 Profile an Station 7 stimmen in beiden Fällen mit R22a überein. An Station 11 ändern sich gegenüber R22a 25 bzw. 12 Profile. Darunter liegt jeweils ein streifender Strahl mit zwei zusätzlichen Oberflächentreffern vor dem früheren ersten Treffer. Der mittlere Strahl bleibt unverändert. Eine vollständige Gleichheit aller Kontrollstrahlen ist nicht gegeben.

**Integrität.** Beide bisherigen Ersatznetze, Elternzuordnungen und alle schon in R22a festgelegten Verschiebungen sind bytegleich erhalten. Außerhalb der Bearbeitungsmaske unveränderte Geometrie, keine neue Nullfläche, 3.935 bzw. 2.774 identische orientierte Anschlusskanten, keine nachgewiesenen neuen Schnittpaare im untersuchten Änderungsbereich. Abbruch, zwei Sicherungen, Wiederherstellung und erneuter Browserimport der 3MF mit vier Farben und je 70 identischen Geometrie- und Farbblöcken geprüft. Das vorhandene Modell hat weitere Problemstellen. Die Suche meldet in beiden Läufen ihre Prüfgrenze.

**Laufzeit.** Lokaler automatisierter Chromium-Lauf auf dem Mac mit Software-WebGL, je eine Messung pro Eingang. 102,36 bzw. 105,59 Sekunden bis zur Reparatur. Die höchsten stichprobenartig summierten RSS-Werte der Browserprozesse lagen bei 2.180 bzw. 2.107 MiB. Gemeinsame Speicherseiten können mehrfach gezählt sein. Keine Gerätezusage. Safari 26.3 im iPhone-17-Pro-Simulator nur an synthetischer Geometrie geprüft. Kein realer iPhone- oder Drucktest.

## R24 · 16.12.2026 · Automatische Freiformfüllung

Unmarkierter Lauf über „Außenkontur rekonstruieren“ und „Gesamtes Modell reparieren“ bei 100 % am vierfarbigen Original und am früher vorreparierten Stand. Vergleich mit R23 jeweils am gleichen Eingang. Keine Kameradaten, Farben, Modellnamen, Testkoordinaten oder Auswertungsmasken zur geometrischen Suche. Der frühere Durchlauf wurde nach einer Korrektur der Rückwandsperre wiederholt. Beide Ergebnisse stimmen in den verglichenen Punkt-, Index- und Ersatzfeldern mit dem jeweiligen ersten Durchlauf überein.

| Prüfung | Original | Vorrepariert |
|---|---:|---:|
| Dreiecke am Eingang | 2.268.770 | 2.269.288 |
| Dreiecke nach Reparatur | 2.271.658 | 2.271.822 |
| Zusätzliche Freiformfüllungen im ganzen Modell | 19 | 19 |
| Neue Quelldreiecke gegenüber R23 | 1.083 | 1.282 |
| Neu erzeugte / abgelöste Zwischendreiecke | 103 / 20 | 104 / 18 |
| Bildproben über 0,05 mm Resttiefe, R23 → R24 | 33 → 30 | 35 → 32 |
| Gesamtvolumenänderung in mm³ | +0,07684 | +0,05754 |
| Laufzeit bis zur Übernahme in s | 116,41 | 101,82 |
| Höchste beobachtete Summe der Prozess-RSS in MiB | 2.093 | 2.117 |

**Bügel.** Von 8.786 vorab festgelegten Strahlen haben sich in beiden Läufen gegen R23 fünf verbessert, keiner verschlechtert. Die Sackmulde sank von 0,09571 auf 0,03248 mm Resttiefe. Am Übergang sank sie von 0,07022 auf 0,02852 mm und an der benachbarten Probe von 0,06985 auf 0,02553 mm. Kein zusätzlicher Überschuss an diesen Messstrahlen. Der größte bisherige Überschuss von 0,03920 mm und die maximale Resttiefe von 0,16157 mm am Luftweg bleiben. Am Original treffen 15 der 30 tiefen Proben auf die erweiterte Schutzmenge. Die Zahlen beziehen sich auf die geschätzte Außenkontur im registrierten Ausschnitt. Weder Lochzahl noch ursprüngliche Sollform lassen sich daraus sicher bestimmen. Die Füllungen im Gesamtmodell sind separat gezählt.

**Freiraum.** Beide Eingänge behalten alle 97 Kern- und 228 erweiterten Kontrollflächen des Durchgangs. Mindestabstand entlang des 0,486 mm langen Kontrollwegs mit Intervallabschlag bei 487 Proben mindestens 0,00187 mm. Beide Ausgänge offen. Der kleinere gemessene Abstand an einem Ausgang liegt bei 0,00479 mm. Zwei weitere Wege von 0,380 und 0,218 mm wurden unabhängig bis zu beiden Ausgängen verfolgt. Die unteren Abstandsschranken liegen bei 0,00564 und 0,01030 mm. Die nach außen gerichteten Strahlen an allen vier Enden treffen im vollständigen Ergebnis kein weiteres Dreieck. Dies sind Abstände zu Prüfpfaden, keine Durchmesser. 121 Schaftquerschnitte mit jeweils 144 Richtungen ohne Mehrfachaustritte. Von 39.444 ursprünglichen inneren Luftproben liegen 39.096 bzw. 39.133 im Material. Am Ende des Abschnitts bleiben Reststellen. Die registrierte Silhouette des Originaleingangs stimmt mit R23 überein. Gegenüber dem Import wechseln ein Vordergrund- und ein Hintergrundpixel.

**Geometrie und Sicherungen.** Alle früheren Punktverschiebungen erhalten. Die entfernten Zwischendreiecke gehörten ausnahmslos zur alten Vollkörpernaht. Diese wurde um 14 bzw. 12 native Quelldreiecke erweitert. Die anfängliche starre R23-Prüfung aller Zwischendreiecke und die Eulerprüfung nur für den Schaft schlugen am Original an. Der Vergleich prüft daher die ausgeschiedenen Dreiecke einzeln, die genaue Herkunft der neuen Faces und alle übrigen Ersatzflächen auf identische Bytes. Bei der gerichteten Randprüfung des geänderten Gebiets stimmen 13.507 bzw. 12.635 Kanten überein. Euleränderung am Original +63, davon +61 aus dem Vollkörper und +2 aus zwei einzeln nachgewiesenen, vollständig entfallenen Punktkontakten. Beim zweiten Eingang +61 ohne dieses Paar. Die 4.028 bzw. 2.870 Ersatzrandkanten stimmen ebenfalls überein. Keine neuen Nullflächen oder lokalen Kantenfehler, außerhalb der Änderung identische Daten. Lokaler Schnittpaartest je sieben Treffer vor und null nach der Reparatur. Im Originalgebiet steigt der Median der Dreiecksqualität von 0,799 auf 0,838. Das Minimum sinkt wie bei R23 von 0,00473 auf 0,00289. Sehr schmale Dreiecke bleiben.

Je 70 Sicherungsblöcke einschließlich beider Farbströme gegen die erwarteten Daten geprüft. Abbruch, Rückkehr zum Ausgangsstand sowie beide echten 3MF-Downloads und erneuter Browserimport mit vier Farben und GPU-Vergleich erfolgreich. Das Originalergebnis zusätzlich unabhängig rückgelesen. Je eine Zeitmessung des Abschlussstands mit Chromium und Software-WebGL auf dem Mac. Gemeinsame Speicherseiten können mehrfach gezählt sein. Frühere Suchstufen melden weiterhin Prüfgrenzen. Keine vollständige Selbstüberschneidungs-, iPhone- oder Druckfreigabe.

## R25 · Lokale Kugelgrenze und Fairing · 16.12.2026

Abschlusslauf R25b gegen R24c am vierfarbigen Original und an derselben vorreparierten 3MF wie in R24. Je ein Lauf mit Chromium auf dem Mac und Software-WebGL, regulärer Button „Gesamtes Modell reparieren“, Außenkontur 100 %, keine Markierung. Die gespeicherten Prüfstrahlen und Masken dienen nur zur Auswertung.

| Messung | Original | Vorrepariert |
|---|---:|---:|
| Dreiecke Eingang → Ergebnis | 2.268.770 → 2.271.658 | 2.269.288 → 2.271.822 |
| Vollkörper / tiefe Füllungen insgesamt | 1 / 19 | 1 / 19 |
| Unverändert übernommene Punktkorrekturen aus R24 | 8.540 | 8.420 |
| Zusätzliche Punkte / Stellen gegenüber R24 | 55 / 18 | 67 / 19 |
| Davon neue Punkte an breiten Anschlüssen | 3 | 3 |
| Größter zusätzlicher Hub im Modell in mm | 0,010735 | 0,010735 |
| Innere Kanten im zusätzlichen Änderungsbereich | 253 | 317 |
| Mittlerer Winkel zwischen Nachbarflächen in Grad, R24 → R25 | 15,65 → 12,98 | 13,92 → 11,10 |
| 95. Perzentil dieser Winkel in Grad | 39,25 → 32,56 | 35,68 → 28,27 |
| Tiefenproben über 0,05 mm, R24 → R25 | 30 → 30 | 32 → 32 |
| Volumendifferenz zum jeweiligen Eingang in mm³ | +0,077435 | +0,058170 |
| Zeit bis zur Übernahme in Sekunden | 110,21 | 103,81 |
| Höchste beobachtete Summe der Prozess-RSS in MiB | 2.414 | 2.072 |

**Was sich verbessert.** Die Winkelmessung umfasst Kanten zwischen zwei Dreiecken, die an zusätzlich bewegte Punkte grenzen. Sie beschreibt die lokale Glättung. Die drei Zusatzbewegungen am breiten Anschluss des Originals betragen 0,003075, 0,001703 und 0,001622 mm. Die Vergleichsansicht zeigt oben Original und R25, unten dieselbe 0,16 mm breite Nahaufnahme des größten zusätzlichen Hubs am Anschluss in R24 und R25.

**Was offen bleibt.** An allen 8.786 festen Bügelproben sind die Tiefenwerte gegenüber R24 in beiden Läufen identisch. Kein zusätzlicher Überschuss dort. Größte Resttiefe 0,16157 mm am Luftweg. Die 19 rekonstruierten Mulden im Gesamtmodell gehören zum bisherigen Verfahren. Aus den Messpunkten lässt sich keine Anzahl verbleibender Löcher ableiten. Im Übergangsbereich des gefüllten inneren Kanals gibt es weiterhin einzelne freie Proben. Keine Behauptung einer vollständig geschlossenen, überall massiven Oberfläche.

**Durchgänge.** 97 Kern- und 228 erweiterte Kontrollflächen unverändert. Drei freie Wege von 0,486, 0,380 und 0,218 mm mit 487, 381 und 219 Proben in beiden Ergebnissen. Konservative Abstandsuntergrenzen 0,00187, 0,00564 und 0,01030 mm. Beide Enden jedes Weges frei. Die kleinste gemessene freie Distanz an den beiden Hauptausgängen liegt bei 0,00479 mm. Das ist eine digitale Prüfung, keine Garantie für einen offenen Durchgang nach dem Druck.

**Integrität.** Beide Vergleiche mit R24 bestätigen identische bisherige Zielkoordinaten, Ersatzflächen, Elternzuordnungen und Ergebnisindizes. Kein neues flächenloses Dreieck. Unbeteiligte Dreiecke bitidentisch. Die untersuchten lokalen Schnittpaare gehen je von sieben auf null zurück. Das kleinste Qualitätsmaß im geänderten Gebiet des Originals bleibt mit 0,00289 schlechter als am Eingang mit 0,00473. Sehr schmale Dreiecke bleiben erhalten. Die Topologieprüfung einschließlich orientierter Anschlusskanten, 17.424 Schaftstrahlen, vier Farben, beider Farbströme in 70 Sicherungsblöcken, Abbruch, Rückgängigmachen und frischer Browserimport der 3MF-Exporte lief erfolgreich. Speicherwerte enthalten möglicherweise mehrfach gezählte gemeinsame Seiten. Frühere Stufen melden weiterhin Prüfgrenzen. Kein vollständiger Beweis für Kollisionsfreiheit oder Druckbarkeit.

## R26 · 16.12.2026 · Tiefe Taschen am breiten Anschluss

Verglichen wurden die letzten R25-Läufe und der Stand R26b mit dem erweiterten Schutz der Stützflächen. Jeweils frischer Import in Chromium, ohne Markierung über **Gesamtes Modell reparieren**, Außenkontur 100 %, Empfindlichkeit 300 %. Eine Datei war das vierfarbige Original, die zweite der zuvor verwendete vorreparierte Stand. Kamera, Prüfpunkte, Farbdaten und bekannte Stellen bestimmen keine Suchposition. Beide Läufe fanden die gleichen zwei zusätzlichen Taschen. Die Vorfassung ohne den zusätzlichen Schutz der zweiten Stützreihe ist kein eigener Reparaturerfolg.

| Messung | Original | Vorrepariert |
|---|---:|---:|
| Dreiecke beim Import | 2.268.770 | 2.269.288 |
| Dreiecke beim Export | 2.271.588 | 2.271.752 |
| Positionsänderungen der vorangehenden Stufen, gleich R25 | 8.595 | 8.487 |
| Unveränderte Dreiecke gegenüber R25, einschließlich Herkunft | 2.271.580 | 2.271.744 |
| Unveränderte orientierte Außenkanten aller Eingriffe | 4.036 | 2.878 |
| Volumenänderung gegenüber Eingang in mm³ | +0,077625 | +0,058360 |
| Zusatzvolumen gegenüber R25 in mm³ | +0,0001903 | +0,0001903 |
| Gemessene Reparaturdauer in Sekunden | 116,1 | 111,4 |
| Größte beobachtete Summe der Prozess-RSS in MiB | 2.372 | 2.295 |

Ein Durchlauf je Eingang auf dem abschließenden Stand, teilweise parallele Prüfprogramme. Gemeinsame Speicherseiten können mehrfach gezählt sein. Keine Zeit- oder Speicherzusage.

**Rundung.** Zwei zusätzliche Taschen mit je vier Randkanten. 24 und 54 alte Flächen weichen jeweils vier neuen. Für die Schnitte am Original wurde die Ebene durch den Mittelwert der festen Randpunkte mit der flächengewichteten Randnormalen verwendet. Der tiefste Innenpunkt lag um 0,11891 bzw. 0,11019 mm darunter. Der neue Mittelpunkt liegt noch 0,00137 bzw. 0,00332 mm darunter. Die Punkte liegen seitlich versetzt. Das ist ein Vergleich der Innengeometrie mit derselben Randebene, keine bekannte historische CAD-Sollfläche. An allen acht Kanten sank der Winkel zwischen den Flächennormalen. Die Höchstwerte sanken von 158,96° auf 20,47° und von 87,09° auf 23,52°. Die Randpunkte blieben bitgleich.

**Unabhängige Tiefenproben.** Bei 8.786 vorgegebenen Bildstrahlen in beiden Läufen verbesserten sich genau zwei Beträge von 0,02398 auf 0,00587 mm und von 0,01789 auf 0,01647 mm. Keine zusätzliche Überfüllung an diesen Proben. Eine neue Tasche lag zwischen den Strahlen. Die 30 bzw. 32 Proben über 0,05 mm bleiben bestehen. Das Maximum von 0,16157 mm liegt im Bereich eines durchgehenden Luftwegs. Die Anzahl ist keine Lochzahl. Am Original blieben 34.118 zuvor freie Hintergrundstrahlen frei.

**Durchgang.** 97 Kernflächen und 228 Flächen der erweiterten Prüfung bleiben in beiden Läufen bitgleich zur Quelle. Drei durchgehende Wege wurden an 487, 381 und 219 Proben gegen die Dreiecke geprüft. Die unteren Schranken für den Abstand der jeweiligen Linie zur Oberfläche betragen rund 0,00187, 0,00564 und 0,01030 mm. Das sind keine Durchmesser. Die beiden freien Austrittsstrahlen des ersten Weges haben am Original 0,00955 und 0,00479 mm Abstand zur nächsten Fläche, am vorreparierten Modell 0,00965 und 0,00479 mm. Gegenüber R25 unverändert. Der zuvor freigegebene innere Spalt bleibt an der mittleren Messstelle im Material. Am Schaft zeigen 17.424 Radialproben keine Mehrfachtreffer.

**Grenzen.** Keine zusätzlichen Schnittpaare, neuen Nullflächen oder offenen Anschlusskanten in der lokalen Prüfung. Die schlechteste Dreiecksqualität im gesamten Eingriffsbereich des Originals bleibt mit 0,00289 unter dem Eingangswert 0,00473. Sehr schmale Dreiecke bleiben möglich. Die neue Stufe meldet am Original zehn Vorschläge und zwei Übernahmen ohne Erreichen ihrer eigenen Prüfgrenze. Frühere Stufen erreichen weiter Grenzen. Die Prüfung deckt weder jede denkbare Kollision noch die praktische Druckbarkeit der sehr schmalen Wege ab. Modelle, Schnitte, Bilder und Rohdaten bleiben privat.
