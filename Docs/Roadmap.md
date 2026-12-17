# Roadmap
V2.0: Messung, Schnitt, A/B-Vergleich, Farbe/Objektsichtbarkeit und Explosionsansicht.
Nächste Phasen: Geräteabnahme und Regression; räumliche Indexierung für geometrischen Modellvergleich und Wandstärkenanalyse; STEP-Import mittels geeignetem CAD-Kernel/WASM; vollständiger Bambu-3MF-Import mit externen Komponenten und dokumentiertem Paint-Decoder; optional lokale Farbkorrekturwerkzeuge.


## V2.1
Farbeditor und Standard-3MF-Export implementiert. Nächste Phasen: Geräteabnahme, kontinuierlicher Pinsel, Farbgrenzenglättung, Wandstärkenprüfung, STEP und Bambu-Dekodierung.

## V2.2
Automatische Farbkorrektur mit Vorschau und Schutz implementiert. Nächste Phasen: reale iPhone-/Trike-Abnahme, kontinuierlicher Pinsel, Wandstärken/Geometrieanalyse, STEP, Bambu-Farbdekodierung.

## V2.3
Intensiv, Referenzpunkte, vier Zielfarben und Fehlerliste implementiert. Nächste Phase: praktische iPhone-Abnahme, geschützte Details und Korrekturqualität bei Trike weiter prüfen; erst dann kontinuierlicher Pinsel und Geometrie-/Wandstärkenanalyse.

## V2.4
Geometriebasierte Flächenauswahl, gerader Rohr-Fit, sichtbares Lasso und Referenzfoto-Pipette implementiert. Nächste Phasen: echte iPhone-Abnahme, robustere Bauteilgrenzen und Mehrfach-Fits für gebogene Rohre, optionale registrierte Mehrbild-Farbprojektion, kontinuierlicher Pinsel, Geometrie- und Wandstärkenprüfung, STEP/Bambu-Kompatibilität.

## V2.5
Magnetische Zweifarbgrenzen und lokale Begrenzung umgesetzt. Nächste Phasen: echte Geräteabnahme, bessere segmentbezogene Bauteilgrenzen, robuste gebogene Rohrverfolgung, Symmetrie, kontinuierlicher Pinsel und registrierte Referenzbildprojektion; geometrische Prüfung erst nach stabiler Farbkorrektur.

## V2.6
Experimentelle gebogene Rohrverfolgung und lokale Formwechsel-Bremse implementiert und an synthetischen Modellen sowie Trike erprobt. Priorität: praktische iPhone-Abnahme, bessere Abdeckung der Rohrquerschnitte und Formgrenzen an glatten Übergängen; danach Symmetrie, kontinuierlicher Pinsel und registrierte Mehrbildprojektion.

## V2.7
Spiegelauswahl mit strenger und flächenorientierter Zuordnung implementiert. Nächste Phasen: Geräteabnahme, kontinuierlicher Pinsel mit sauberer Touch-Navigation und Undo-Transaktionen, robustere Symmetrie bei abweichenden Netzen, registrierte Referenzbildprojektion; danach Geometrieprüfung.

## V2.8
Kontinuierlicher Pinsel, Farbradierer und optionale strenge Spiegelung implementiert. Nächste Priorität: echte Geräteabnahme, große Trike-Datei mit Strich-/Undo-/Export-Tests; danach registrierte Mehrbildprojektion und Geometrieprüfung.

## V2.9
Kalibrierte Einzelbildprojektion implementiert; als nächste Phase zuerst reale Trike-/iPhone-Abnahme, Verbesserung der Referenzregistrierung und Mehrbildfusion, danach Geometrie- und Wandstärkenprüfung.

## V2.9.1
Exportformat, Bambu-Ganzdreieckszuweisung und expliziter iOS-Speicherschritt korrigiert; nächste Priorität tatsächliche Safari- und Bambu-Abnahme, bevor weitere große Funktionen ergänzt werden.

## V2.9.2
Dreiecksweises Ausblenden/Isolieren und sichtbar begrenzte Farbkorrektur umgesetzt. Nächste Priorität: praktische Abnahme an verdeckten Radläufen, Browser-/iPhone- und 3MF-Exporttest.

## V2.9.3
Kompakter Arbeitsbereich, direktes Ausblenden und ziehbare Schnittebene umgesetzt. Priorität: tatsächliche mobile Layout- und Bedienabnahme, ggf. lokal begrenzte Schnittbox, danach weitere Farbwerkzeuge.

## V2.9.4
Flächenbasierte Schnittanalyse und freiorientierter Normalen-Ziehgriff ergänzt. Priorität bleibt praktische Abnahme am Trike sowie Safari-/iPhone-/Exporttest.

## V2.9.5
Hover-Richtung und lokale Winkelregler implementiert. Nächste Priorität: reale Geräteabnahme; optional direkte 3D-Drehringe.

## V2.9.6
Automatische Hintergrundnavigation und strenger Schnitt-Farbschutz implementiert. Nächste Priorität: reale Geräteabnahme und großer Trike-Farbtest.

## V2.9.7
Direkte Winkelgriffe, getrennte Resets und stabile Zahlenfelder implementiert. Nächste Priorität reale Desktop-/Safari-/iPhone-Abnahme, insbesondere schmaler Dock und Pointer-Gesten.

## V2.9.8
Farbauftrag und Rückmeldung verbessert. Benutzerabnahme von direktem Pinsel, markierter Farbübernahme und Schnittschutz vor weiteren Erweiterungen.

## V2.9.9
Schnitt-Farbauftrag bei großen Framebuffern korrigiert. Geräteabnahme; als nächstes MeshSplitter-inspirierte automatische Hover-Auswahl.

## V2.10
MeshSplitter-inspirierte automatische Hover-Farbübernahme umgesetzt. Priorität: praktische Abnahme auf dem Mac mit aktivem Schnitt und Trike, danach Leistungsoptimierung und glattere Bauteilgrenzen.

## V2.10.1
Auswahl bei Kameranavigation erhalten. Nächste Priorität iPhone-/Mac-Praxistest und Schnitt-Farbauftrag.

## V2.10.2
Gesamte Formauswahl bei Kameradrehung erhalten, Touch-Commit getrennt. Nächste Priorität Geräteabnahme mit realem Modell und aktivem Schnitt.

## V2.10.3
Farbinvariante Formauswahl ergänzt. Nächste Priorität Geräteabnahme und Verbesserung geometrischer Grenzen am Trike.

## V2.11 Beta
Geometriekern und Worker umgesetzt; lokale Referenzvergleiche bestanden. Offene Abnahme: echte WebGL-Bedienung, Safari, Mac-Laufzeit/Speicher und iPhone-Testwürfel. Erst danach Hauptversion umstellen.

## V2.12 – einfacher Viewer und Geometriereparatur
1. Kompakte Bedienung mit drei Hauptfarbwerkzeugen, Pinseloptionen/Expertenmodus, Speichern und Reparatur als Hauptaktionen: erste Beta implementiert.
2. Netzdiagnose: flächenlose Dreiecke, offene/mehrfach belegte Kanten, Orientierungsfehler, kleine schließbare Dreieckslöcher: implementiert als Zahlenbericht. Markierte Fehlerpositionen, getrennte Körper, Wandstärken: offen.
3. Reparaturkern: flächenlose Dreiecke entfernen und optionale kleine Dreieckslöcher als separate Projektkopie schließen: implementiert. Mehrkantige Löcher, Risse, Duplikate, robustes Matching und Geometrie-Undo in der Sitzung: offen.
4. Lokale Oberflächenglättung und Vorher/Nachher-Vorschau: offen. Farberhalt und geometrische Maßgrenzen zuerst absichern.
5. Farbgrenzen verbessern, anschließend Belastungs-/Regressionstests mit realen Modellen, iPhone, Mac und Bambu Studio: offen.


## V2.12.1 – direkte Reparatur und Diagnoseansicht
Direktes Übernehmen kleiner Reparaturen in derselben Sitzung mit lokaler Vorher-/Nachher-Sicherung und Rückkehrbutton implementiert. Entwicklerdetails mit räumlichen Reparaturmarkierungen und gruppierten Anzahlen implementiert; bisher nur flächenlose Dreiecke und kleine dreieckige Löcher. Risse, Glättung, größere Löcher, Reparaturbereich mit Pinsel und farbige Netzfehlerdiagnose für nicht reparierbare Stellen bleiben nächste Phasen. Praktische Browser-, IndexedDB-, iPhone-/Mac- und Trike-Abnahme ausstehend.


## V2.12.2 – Mehrfachauswahl, Modellpalette, Reparaturstellen
Mehrfachauswahl beim automatischen Färben, gemeinsamer Farbauftrag und genaue aktuelle/originale RGB-Modellpalette implementiert. Reparaturstellen automatisch anzeigen, kontrastreiche Positionsmarker, Cluster und Einpassen-Aktion. Formerkennungsalgorithmus unverändert; aktuelle MeshSplitter-3D-Quellen für Vergleich noch ausstehend. Reale Geräteabnahme und Bambu-Importprüfung bleiben offen.


## V2.12.5 – Original-MeshSplitter Auswahl
Geometrischer Originalkern aus Transfer 1d01328 kompiliert, Hybridworker mit Original für kleine Netze/streng verbundene kleine Schalen, aktualisierte kompakte Auswahl bei großen/geschützten Netzen; Rückfall auf bisherigen Kern im Expertenmodus. 30 Referenz-Seeds und isolierte Integrationsprüfungen durchgeführt. Nächste Priorität reale Trike-/iPhone-/Mac-Abnahme und gezielte Vergleichsmessungen, insbesondere Startstufe und Restflächen. SDF, ROI Scissor, lokale Dreiecksunterteilung, Rissverschluss/Glättung weiterhin separate Entwicklungsphasen.


## V2.12.6 – kantentreue Startauswahl
Konservative Bewertung der Originalkanten bereits vorhandener Formkandidaten integriert. Neue Startstufe in 3/30 übergebenen Referenzpunkten besser, 27 gleich; ursprüngliche V2.12.5-Startlogik als Expertenschalter. Nächste Schritte: reale Trike-Prüfung, gezielte Formgrenzen bei weichen Übergängen und lokale Randvervollständigung; SDF/ROI und konforme lokale Dreiecksunterteilung bleiben separate Aufgaben.


## V2.12.7 – lokale geometrische Auswahlrandglättung
Optionale, begrenzte Randkorrektur als zusätzliche Vorschauvariante integriert. Sie entfernt einzelne Auswahlausläufer oder ergänzt Einbuchtungen auf ausreichend glatter Geometrie, ohne Modell oder Startauswahl zu ändern. Auf 30 bekannten Referenzpunkten keine Variante erzeugt; gezielt ausgefranste ebene Testmaske korrigiert. Nächste Priorität: reale Trike-Abnahme, geometrische Form-/Dickenanalyse (SDF) für weiche Übergänge, anschließend konforme lokale Dreiecksunterteilung; Reparatur von Rissen und Oberflächen getrennt.


## V2.12.8 – lokale Dickenanalyse (Beta)
Experimentellen richtungsbasierten Dickenkandidaten als opt-in Expertenmodus integriert. Künstlicher geschlossener Stufenkörper (1/4 Modell-Längeneinheiten) liefert korrekte lokale Dickenwerte und vollständige dünne Zone in einer vorgegebenen Testauswahl. Default unverändert. Vollständige SDF, weiche Formübergänge realer Modelle, große Netze, dünne Wände und unabhängige Referenzprüfung weiterhin offen. Nächste Phasen: echte Modellabnahme und lokale konforme Dreiecksunterteilung; Risse/Oberflächenglättung separat.


## V2.12.9 – lokale Dreiecksunterteilung am Auswahlrand
Explizite Aktion Randnetz verfeinern im automatischen Farbwerkzeug, kantenkonforme Teilung mit exakten Mittelpunkten und RGB-Erhalt, direkte Weiterarbeit im Detailpinsel, Vorher-/Nachher-Sicherung und Rückkehr implementiert. Synthetischer geschlossener Würfel 12 → 38 → 56 Faces, geschlossene orientierte Kanten nach beiden Schritten. Nächste Priorität echte Trike-/Safari-/iPhone-Abnahme; bei Bedarf lokal feinere Teilung während des Pinselstrichs bzw. entlang definierter Farbkonturen, separate Rissreparatur und lokale geometrische Oberflächenglättung. Vollständige SDF, ROI Scissor und generelle Verbesserung komplexer Formübergänge weiterhin offen.


## V2.13.0 – erste automatische Spaltenreparatur
Kleine, schmale, nahezu ebene vierkantige Randschleifen optional mit zwei Dreiecken schließen, gleiche Umgebungsfarben übernehmen, Reparaturstellen anzeigen und direkt in gesicherten Modellstand übernehmen. Synthetischer Schlitzkörper 58 → 60 Faces, offene Kanten 4 → 0. Unregelmäßige, mehrkantige oder verzweigte Risse sowie getrennte oder versetzte Rissufer weiterhin offen. Nächste Phase: begrenzte geometrische Oberflächenglättung, anschließend reale Geräte-/Modellabnahme; keine Vermischung mit Farbmaskenglättung.


## V2.13.1 – lokale Oberflächenglättung (Beta)
Optionale Korrektur kleiner isolierter Beulen/Vertiefungen mit nahezu planarem Nachbarring, Farb- und Außenmaßschutz, Bewegungsgrenze und gelben Vorschaupunkten integriert. Geschlossener 320-Face-Testkörper: isolierte +/-0,04 Modelleinheiten auf lokale Ebene korrigiert, Dreiecksindizes und Außenmaße unverändert. Nächste Priorität reale Safari-/iPhone-/Mac-/Trike-Abnahme; erweiterte flächige Glättung, größere Gruppen, komplexe Risse und adaptive Teilung direkt beim Malen bleiben offen. Erst nach realer Abnahme eine stabile Freigabe erwägen.


## V2.13.2 – mehrkantige ebene Öffnungen
Optionale Polygonlochreparatur für 4–24 Randkanten (auch konkav) mit Originalvertices, Farbübernahme und begrenzter Konfliktprüfung. L-förmiger Testkörper 186 → 192 Dreiecke, 8 → 0 offene Kanten. Weiter offen: stark gekrümmte/verzweigte Risse, versetzte Rissufer, flächige Glättung. Priorität reale Modell- und Browserabnahme vor weiteren umfassenden Geometriefunktionen.


## V2.13.3 – Stabilisierung großer Modelle, Phase 1
Kantendiagnose reduziert redundante Inzidenzbesuche, ohne zusätzliche globale Kanten-Map. Vergleich synthetisches Netz mit 1.008.200 Faces: 18.122.050 → 13.578.777 Inzidenzbesuche bei identischem Befund. Neun Vergleichsprüfungen einschließlich degenerierter, offener, nichtmannigfaltiger und falsch orientierter Netze. Nächste Priorität UI-Reaktionsfähigkeit, Speicherprofil und echte Mac-/Safari-/iPhone-/Trike-Abnahme; tatsächliche Laufzeitverbesserung noch nicht gemessen.


## V2.13.4 – Stabilisierung, erste Performancephase
Adaptive Vereinigung großer Mehrfachauswahlen, lineare Chunk-Zuordnung für GPU-Vorschau/Farbauftrag, unnötige Vorschau-Uploads vermieden und Fehlerpfad verbessert. Synthetische Tests mit 2,26 Mio. Face-IDs; keine geometrische Modellreduktion. Nächste Priorität reale Browserabnahme (Trike/Mac/iPhone), danach Import-, GPU-, Sicherungs- und Export-Speicherprofil. Keine weitere breite Feature-Erweiterung vor praktischer Abnahme.


## V2.14 Beta

Manuelle lokale Reparatur und rücknehmbare Geometrieübernahme sind als separate Beta verfügbar. Für die nächste Freigabe offen bleiben der Praxistest auf physischem iPhone und der vollständige manuelle Safari-Bedienablauf, die Bewertung der verbliebenen tiefen Stellen am Lenker sowie zusätzliche unabhängige Referenzmodelle. Bei großflächigen Rissen mit Verzweigungen und unvollständigen Rohrquerschnitten die Formevidenz vor einer weiteren Rekonstruktionsstufe untersuchen. [Prüfstand](RepairValidation.md)

## Nach Beta R5

Für verbleibende Rinnen am Bügel ist ein Verfahren mit erhaltener Innenseite und mehreren fixierten Teilkonturen offen. Der Originalausschnitt an einer Rinne enthält einen echten Durchgang. Für künftige Varianten dieselben Messstellen vorab festlegen, auch die größte verbleibende Tiefe, Nahtwinkel und Querschnitte vergleichen und den einfachen Touchablauf mit dem vollständigen Trike wiederholen. [Prüfung am Referenzmodell](TrikeValidation.md)

Die markierungsfreie Erkennung gefalteter, blinder Taschen ist in R8 am Originalbügel geprüft. Offen bleiben die sichere Wiederherstellung der übrigen Rinnen neben echten Durchgängen und der physische iPhone-Test. Bei künftigen Erweiterungen dieselben Messstellen sowie die verbliebenen Durchgänge vergleichen. [Referenzprüfung](TrikeValidation.md)

## Nach Beta R9

Für die gegenüberliegende Rinnenflanke fehlt eine unabhängig bestätigte Ersatzfläche. Einen breiteren Neuaufbau an beiden Schultern und festen Querschnitten prüfen. Die bestehende Referenz misst an 157 vorab festgelegten Strahlen. Besonders den seitlichen Rest, unveränderte Durchgänge und zuvor erreichte Rundungen mitbewerten. [Realmodellabnahme](TrikeValidation.md)

## Nach Beta R10

Die zweite Bügelflanke ist mit einer eigenständigen Schulteranpassung im Gesamtmodellpfad erfasst. Offen bleiben unklare Sollformen, sehr eng benachbarte Änderungen ohne beweisbare Trennung und die Abdeckung bei ausgeschöpftem Prüfbudget. Die 157 festen Rinnenstrahlen und die räumlich klassifizierten Luftintervalle im Nebenkanal bilden den Vergleichsstand für weitere Verfahren. [R10-Prüfung](TrikeValidation.md)

## Nach Beta R11

In der gemeldeten Bügelansicht bleiben viele Vertiefungen sichtbar. Für den nächsten Schritt an den 27 bisher kaum verbesserten Bereichen getrennt feststellen, ob eine geschlossene Mulde, eine Falte oder ein seitlicher Luftweg vorliegt. Eine zusammenhängende Konturanpassung über benachbarte Schnitte soll gegenüber R11 mehr Flächen erreichen, ohne belegte Durchgänge oder bereits gute Stellen zu verändern. Die verlängerte Laufzeit des automatischen Suchlaufs und die drei verschlechterten Abstände im Messraster bleiben offene Punkte. [Messwerte](TrikeValidation.md)


## R12 – Konturrekonstruktion (14.12.2026, Entwicklungskandidat)
Zusätzliche zusammenhängende Querschnittskontur im Zweig feat/v214-r12-contour implementiert, fünf synthetische Testgruppen bestanden. Einzelvorschläge validiert; kein zusätzlicher Erfolg in integrierten synthetischen Fällen nachgewiesen. Keine Freigabe und keine Änderung von main. Verbleibende 27 Bereiche, offene Durchgänge, 8.786 Referenzstrahlen, reale End-to-End-Laufzeit und vollständiger Vierfarben-Export nach [R12-ContourValidation.md](R12-ContourValidation.md) prüfen.


## R12 – Realmodell-Pilot mit radialen Querschnitten
Auf getrenntem Entwicklungszweig offline 22 Querschnitte am Originalrohr angepasst, 370/449 tiefe Proben verbessert; in 21 zusätzlichen Schnitten 342/419 verbessert, zwei andere Proben verschlechtert. Vier Farben und Face-Attribute erhalten; Nachbarstrebe in Zusatzschnitten unverändert. Python-Referenzkern und fünf bestandene unittest-Tests. Keine Integration in den Viewer, keine R11-Vergleichsmessung; automatische Abschnittserkennung und Neuvernetzung noch offen. Siehe Docs/R12-ContourValidation.md.

## Nach dem ersten R12-Browserprototyp

R12 bleibt Entwicklung. Als Nächstes an einer einzelnen geschlossenen, bisher nicht erreichten Vertiefung zwischen Schaft und Ansatz die fehlende Querschnittszuordnung untersuchen. Kandidaten für stärker wechselnde Krümmung mit einer lokal nachgeführten Schnittebene prüfen. An der Aufweitung muss die tatsächliche Luftverbindung vor der Zielkontur bestimmt werden. Überlappende Zonen nur mit gemeinsamer erneuter Prüfung verändern. Keine generelle Lockerung der Wand- oder Durchgangsgrenzen.

Vor Ausweitung [Wirkungsziele und feste Gegenproben](R12-ContourValidation.md) wiederholen, einschließlich gleicher Kameraposition, Regressionskontrolle, drei Laufzeiten je Version und Test auf einem physischen iPhone. Split, Kollaps, adaptive Ersatznetze und WebAssembly erst bei gemessenem Vorteil integrieren.

## Nach R12b

Die teilweise Weiterverfolgung am Schaft erreicht ein zusätzliches Messfeld. Die tiefe Aufweitung bleibt offen. Dort zuerst die zusammenhängenden Luftwege gegen Sackmulden abgrenzen und die Verzweigung in lokalen Schnitten prüfen. Nur bei eindeutig zuordenbaren gegenüberliegenden Wänden und erhaltenem Luftweg eine gemeinsame Ersatzfläche erproben. Den direkten Vergleich mit R12b und die festen Gegenproben beibehalten. Die Schutzabstände bleiben bestehen.

## R12c · Stand 15.12.2026

Der automatische Tiefenmodus kann zusammenhängende, stark gefaltete Innenflächen mit festem Rand ersetzen. Die nächste offene Aufgabe ist die Trennung von Oberflächenschäden und seitlich verbundenen Hohlräumen am Übergang zu einer breiteren Form. Dafür den freien Raum und die Wand auf beiden Seiten des vermuteten Außenprofils gemeinsam verfolgen. Eine über die Öffnung fortgesetzte Rundung allein genügt nicht. Vor einer Ausweitung dieselben festen Messstellen und Kanalwände, weitere Modelle mit konstruktiven Aussparungen und ein physisches iPhone prüfen. R11 bleibt öffentlich verfügbar.

## R13 · 15.12.2026 · Nächste Abnahme

Die zusätzliche Formerkennung im automatischen Tiefenmodus ist implementiert. Für eine breitere Freigabe weitere unabhängige Modelle mit absichtlichen Profilen und unregelmäßigen reliefartigen Details einbeziehen. Am breiten Bügelansatz bleibt die geometrische Trennung zwischen seitlichem Durchgang und stark überhängender Mulde offen. Zusätzliche Verbesserungen gegen R12c bei gleicher Kamera, beiden Kanalwänden und identischen Messstrahlen nachweisen. Die Abnahme auf einem physischen iPhone bleibt erforderlich.

## R14 · 15.12.2026 · Restliche Rückfaltungen

Vor einer weiteren Ausweitung die tiefsten verbleibenden Messungen nach Art der Umgebung trennen. Bei einem offenen seitlichen Luftweg ist die geschätzte Außenhöhe allein kein Füllziel. Für seitlich überhängende und mehrfach durchstoßene Bereiche wäre eine räumliche Trennung zwischen Kraterboden, Durchgangswänden und zusammenhängendem Außenraum zu prüfen. Das Verfahren zuerst an geschlossenen Gegenmodellen mit zwei eng benachbarten Öffnungen und anschließend am unveränderten Gesamtmodell erproben. Mindestabstand im Durchgang und maximale absolute Resttiefe zusammen beurteilen. Reales iPhone und praktische Beurteilung bleiben offen.

## R15 · 15.12.2026 · Stand und nächste Prüfung

Die automatische Tiefenreparatur verschließt nun eng begrenzte, nach innen gefaltete Sacktaschen. Offen bleiben unregelmäßige breitere Taschen und Bereiche mit mehr als einer Mündung. Als Nächstes bei den übrigen tiefen Stellen die verbundenen Luftwege räumlich verfolgen und prüfen, ob sich ihre Seitenwände unabhängig von den Ausgängen rekonstruieren lassen. Unklare Öffnungen beibehalten. Weitere Gegenproben mit absichtlich geformten Sacklöchern und die Abnahme auf einem physischen iPhone stehen aus.

## R16 · 15.12.2026 · Kratergröße

Optionaler Bereich von 0,00 bis 1,00 mm für den abschließenden Verschluss tiefer Krater. Für Risse und Rinnen wäre die lokale Breite quer zum Verlauf getrennt von der Länge zu bestimmen. Eine freie Wahl der Kratergröße genügt dafür nicht. Die getrennte Rekonstruktion beschädigter Wände neben Durchgängen bleibt offen.

## R17 · Breitenwahl

Die getrennten Größenfilter für Krater, Rinnenflanken und offene Vierkantspalten sind in der Entwicklungsfassung verfügbar. Offen bleiben die Abnahme auf einem physischen iPhone, bessere Breitenmessung an stark gebogenen und verzweigten Rinnen sowie eine sparsamere Nachbarprüfung bei vielen offenen Rissen.

## R18 · Füllhöhe

Als Nächstes unklare Rückwände und verbliebene Vertiefungen getrennt auswerten. Die Reserve gegen Überfüllung an weiteren realen Modellen prüfen. Die Durchgangsprobe und der Vergleich gegen die Nullstellung bleiben erhalten. Geräteabnahme mit dem vollständigen Modell auf einem physischen iPhone steht aus.

## R19 · Nächste Prüfung am Bügel

Die verbleibenden Messstellen nach durchlaufenden Luftwegen, absichtlichen Profilen und tatsächlich geschlossenen Taschen trennen. Die größte Abweichung und beide Wände des Nachbarkanals weiter separat messen. An der Mitte unter dem korrigierten Rand prüfen, ob eine engere Abstützung den verbleibenden Rückstand ohne neue Beule reduziert. Physisches iPhone mit dem Vollmodell und Druckprobe bleiben offen.

## R20 · Verbleibende tiefe Stellen

Vor einem weiteren Flächenersatz den Verlauf der seitlichen Luftwege über mehrere zusammenhängende Schnitte untersuchen. Für eine geschlossene Sackmulde den Boden und die erreichbare Außenseite nachweisen. Den Abstand zu beiden Ausgangsstrahlen und die Materialübergänge auch hinter der ersten Wand weiter prüfen. Den Versuch mit einer abgedeckten und einer offenen Flanke auf weitere reale Modelle ausweiten.

## Nach R21 · Seitlich verbundene Hohlräume

Die tiefe Reststelle am Übergang bleibt offen. Nächste getrennte Untersuchung ist eine lokale Rekonstruktion des Außenmantels mit einem explizit geschützten Luftvolumen. Zunächst auf identischen Außenkonturen mit blindem Boden, seitlichem Ausgang und durchgehendem Kanal prüfen, ob der geschützte Querschnitt und beide Ausgänge erhalten bleiben. Erst nach dieser Gegenprobe die automatisch erkannten Mündungen am Original testen. Die Suchbreite allein zu erhöhen hat in einem Versuch die Kanalwand erfasst.

## Nach R22 · Anschluss an Verzweigungen

Die Außenhaut am Schaft ist deutlich ruhiger. Der breite, verzweigte Ansatz bleibt eine eigene Aufgabe. Zuerst eine seitliche Rekonstruktion mit explizit festgehaltenen Durchgangswänden testen. Bei gleicher Kameraposition die bisher tiefste Mulde am Ansatz, neue Überstände und die letzten Luftproben am Übergang gemeinsam auswerten. Vor einer stabilen Freigabe am echten iPhone mit dem vollständigen Modell prüfen.

## Nach R23 · Grenzfälle am breiten Anschluss

Für die verbliebenen tiefen Stellen den gesamten Verlauf zwischen den Mündungen bestimmen. Zunächst auf synthetischen Verzweigungen prüfen, ob eine lokal ersetzbare Sackmulde und ein Durchgang mit identisch aussehender Mündung zuverlässig getrennt werden. Erst danach eine größere Ersatzfläche mit festem Durchgangsrand erproben. Bei den bisherigen Kontrollen auch Anhebungen über die geschätzte Sollfläche mitzählen.

## Nach R24 · Offene Fälle an Verzweigungen

Die zusätzliche Suche erreicht freie und eckige Flächen unabhängig von einer Rohrachse. Der breite Anschluss bleibt teilweise unruhig. Als Nächstes zusammenhängende flache Rinnen mit mehreren Rändern getrennt von tatsächlichen Luftwegen vermessen. Zunächst auf bekannten, unbeschädigten Referenzflächen eine längere Ersatzfläche mit mehreren inneren Stützpunkten gegen den festen Rand und scharfe Merkmalslinien prüfen. Überfüllung und den Abstand zu beiden Nachbarwänden weiterhin getrennt messen. Kein allgemeines Schließen mehrdeutiger Durchgänge. Geräteabnahme am realen iPhone offen.

## Nach R25

Nächster Forschungsgegenstand sind zusammenhängende Wandflächen entlang von Durchgängen. Vor einer stärkeren Korrektur die tatsächlich freien Wege über mehrere Querschnitte mit eigener Mindestabstandsprüfung verfolgen und die gegenüberliegende Wand unangetastet lassen. Unzureichend belegte Stellen im Prüfbericht sichtbar machen. Mit den getrennten Sackmulden, Nutenden und Durchgangsproben vergleichen. Die virtuelle Kugel allein reicht dafür nicht.

## Nach R26

Die verbleibenden Messbereiche mit mehreren Ausgängen getrennt von Sacktaschen untersuchen. Für eine seitliche Korrektur erst den unveränderten freien Querschnitt entlang des vollständigen Wegs belegen. Neue Nachweise für bewusst konstruierte Hinterschneidungen und für verzweigte Anschlüsse ergänzen. Geräteabnahme mit dem Vollmodell auf dem iPhone bleibt offen.

## 17.12.2026 · Bibliothek

Galerie, Einzelmodellfreigabe und Downloads in 3MF und STL sind separat veröffentlicht. Ausstehend sind ein angemeldeter Online-Durchlauf mit eigenem Testmodell sowie die Abnahme großer Downloads auf einem physischen iPhone. [Prüfstand](PhaseLog.md)
