# V2.14 R12 – zusammenhängende Konturrekonstruktion (Entwicklungskandidat)
Stand 14.12.2026. Branch feat/v214-r12-contour, Basis main 6b2b41a1e75a8540fdb37bf0cace31632046a224 (R11). Keine Änderung an main, stabiler Version oder Pages.

## Ausgangslage
Docs/TrikeValidation.md, R11 (13.12.): 110/817 tiefe Proben verbessert (13,46 %); 27/30 Bereiche ohne Medianverbesserung >0,002 mm; Maximum 0,16157 mm; 3/8.786 absolute Abstände verschlechtert. R10/R11 Chrome Einzelmessung 37,3/89,4 s, bei 300 % Empfindlichkeit, Füllen/Rekonstruktion 100 %, Glätten/Abtrag 0 %. 39.444 Kanalwandpaare unverändert, seitlicher 0,486-mm-Luftweg an Stelle 11 offen. Das sind historische Realmodellwerte, keine R12-Messung.

## Implementierung
- surface-field-v214.js: zusätzliche Kandidaten aus schon untersuchten R11-Suchregionen, fünf benachbarte Schnitte in einer gemeinsamen Tangentialkarte, zwei Stützproben je Seite und Schnitt, zwei belegte Endkappen, Normalen- und Höhenkonsistenz, verschiedene Stützfaces; interpolierte konservative Höhe unter beiden R11-Referenzflächen, keine Extrapolation. Vier Prüfrichtungen. Regelmäßige Mulden/Kegel/Nuten weiterhin ablehnen. Geschlossener Disk, fester Rand, ursprüngliche Triangulierung und Farbherkunft, Rückwand im gleichen Bauteil, Kontakt-/Sweep-/Ersatzflächenvalidierung bleiben zwingend.
- surface-auto-v214.js: zusätzlicher Pfad erst nach R11-Basis-, Flanken-, Feld- und Zusatzreparaturen; frühere Quellen, Stützfaces und Punktkorrekturen behalten Vorrang; räumliche Konflikte verwerfen. Versuch zur Vereinigung überlappender Patches zeigte keine zusätzliche Wirkung im Test und wurde NICHT übernommen.
- Worker, UI, Cache und Betaseite versioniert; bestätigte Konturflächen separat ausgewiesen. Keine neue Topologie.
- Kosten: Kantenbelege innerhalb desselben ursprünglichen Netzes wiederverwenden (max. 60k Cache-Einträge); Seed-Fans mit Konflikten früh überspringen; zusätzlich maximal 96 Sites, 192 Charts/Validierungskandidaten, 600k Chart-Besuche und 12 Mio. Chart-Proben, 2,4 Mio. Rückwand-Walk-Besuche, 18 Mio. Ray- und 9,6 Mio. Kontaktbudget-Einheiten pro Objekt. 40k gespeicherte zusätzliche Regionsfaces (inkl. Mehrfachzählung). Diese Budgets begrenzen die zusätzliche Arbeit, beweisen keine schnellere End-to-End-Zeit. Bestehende R11-Prüfungen nicht reduziert.

## Geprüft
Tatsächliche JavaScript-Geometriekerne im isolierten Ausführungswerkzeug, Test- und Assert-Adapter, kein Node-CLI-Gesamtlauf. Fünf neue Testgruppen in tests/surface-contour-r12.test.cjs: fünf Schnitte und Interpolation, fehlende Endstütze/gesperrte Belege, echte synthetische raue geschlossene Körper mit Ersatzflächenvalidierung und Ablehnung von Farb-/Schutz-/Budgetkonflikten, Arbitration und Schutz glatter/regelmäßiger Schalen/Kegelsenkungen/Nuten, vierfarbige Materialisierung mit bytegleichen beiden RGB-Arrays und unveränderten Außenfaces. Alle fünf Gruppen bestanden. Syntax der geänderten Module, Inline-Skripte, 407 eindeutige HTML-IDs geprüft.
Ein früherer Lauf vor den zusätzlichen Fitbudgets: 4 gültige R11- und 5 gültige R12-Einzelvorschläge (bis 24 Sites, nicht disjunkt). In der integrierten Feld-Arbitration auf dem bekannten rauen Körper: 2 R11-/2 R12-Flächen, 144 unveränderte Ersatzface-IDs, 28 zuvor bewegte Punkte in einem weiteren Vergleich; kein zusätzlicher akzeptierter R12-Patch. Auch gedrehter Körper und fünf Varianten mit veränderten Kraterabständen/-größen zeigten keine zusätzliche integrierte Abdeckung. Glatt, Bowl, Cone und Groove blieben unverändert. Kein Gewinn am Gesamtmodell belegt. Kein Vergleich mit dem tatsächlichen R11-Ausgabemodell oder den registrierten Messstrahlen. Kein physisches iPhone, Browser, Node-Gesamtsuite oder unabhängiger Claude-/Codex-Review.

## Offene Abnahme vor Veröffentlichung
1. Auf Projekt-Mac: node --test tests/*.test.cjs; zusätzlich Browser- und Mobile-Safari-Ablauf mit vorhandenen Prüfskripten.
2. Unmarkiert das Original bei den R11-Einstellungen in sauberem Browser öffnen, einmal reparieren, normal exportieren, unabhängig rückimportieren.
3. Identische registrierte 8.786 Strahlen, 817 tiefe Proben, 14 Einzelstellen, 30 Felder; R11/R12 jeweils gegen dieselbe Referenz. Ziel: mehr als 110 tiefe Proben näher an Sollhöhe, niedrigere Resttiefe als 0,16157 mm; keine neuen Verschlechterungen >0,002 mm gegenüber R11. Vorab festgelegte Strahlen nicht für Kandidatensuche verwenden.
4. 39.444 Kanalwandpaare, 228 Durchgangsfaces, seitlicher 0,486-mm-Luftweg, 157 Rinnenstrahlen, Anschlusskanten, Kollisionsprüfung, vier Farben und beide Farbströme, Sicherung/Rückkehr, jeweils reproduzieren.
5. Mindestens drei gleiche Chrome-Läufe je Version, Median und Peak-RAM; Ziel R12 nicht langsamer als R11 (89,4 s bisher nur Einzelprobe). Bei fehlendem Zusatznutzen oder höherer Laufzeit nicht freigeben. Private Modelle und Messdaten nicht ins öffentliche Repository übernehmen.


## Fortsetzung: Diagnose vor Tiefenreparatur

Drei lokale Neuvernetzungsversuche mit dem vorhandenen Geometriekern wurden auf dem bekannten künstlichen rauen Körper ausgeführt: Ersatzdisk durch vorhandene Triangulation mit gepaarten Höhenproben, qualitätsgesteuerte innere Kantenflips, konforme Dreiecksunterteilung mit Anhebung der neuen Mittelpunkte. Kein Versuch lieferte unter den beibehaltenen Schutzbedingungen eine zusätzlich akzeptierte tiefe Kontur. Keiner dieser experimentellen Algorithmen wurde in den Branch übernommen. Keine neue Tiefenreparaturfunktion als fertig ausgeben.

Stattdessen enthält R12 jetzt ein Kontur-Prüfprotokoll im Reparaturdock. Die Arbeitszähler werden vom tatsächlichen Worker-Ergebnis über die Gruppen zusammengeführt, auch wenn keine Geometrieübernahme möglich ist. Kein Upload, keine Face-IDs, keine Koordinaten; Zähler sind weder eindeutige Schadstellen noch disjunkte Kategorien. Bedeutungen: reservedFan = frühere Quelle oder Stützface; reference = keine gültige Sollflächenanpassung; regularOrChannel = konservative Form-/Nutenablehnung; crossSections = keine vollständige Konturstütze; diskOrColorOrSeam = zusammengefasste Ablehnung bei Patchaufbau (nicht separat als bewiesener Farbfehler interpretieren); rearWall = fehlgeschlagener Rückwandnachweis; contactOrSweep = geometrische Kontakt-/Sweep-Prüfung; supportConflict, pointConflict, patchConflict = konkurrierende Belege/Änderungen; validated und accepted = einzelne validierte bzw. wirklich reservierte Vorschläge; budget = Prüflimit. sites/charts/candidates sind Arbeitszähler. Der Rest des Kernalgorithmus und die Schutzgrenzen sind unverändert.

Isolierte Ausführung der tatsächlichen Kernfunktionen: rauer Testkörper reservedFan=14, sites=4, charts=12, crossSections=8, diskOrColorOrSeam=16, reference=2; keine neue akzeptierte Kontur. Nutgegenprobe sites=61, charts=68, regularOrChannel=60, reference=8; keine Reparatur. Erschöpfte Probe vor Beginn meldet budget=1. Sechste Regressionstestgruppe hinzugefügt. Syntax der geänderten Module und eindeutige IDs geprüft. Kein realer Browserlauf oder vollständiger Node-Gesamttest in dieser Fortsetzung.

Separater lokaler Originaldateicheck: 1.127.590 Vertices, 2.268.770 Faces. Anhand der bereits vorhandenen älteren Glättungstestdatei (NICHT R11) wurden 19.765 geänderte Vertices und 39.962 daran inzidente Originalfaces identifiziert. Qualitätsmaß q=4*sqrt(3)*Fläche/Summe der drei quadrierten Kantenlängen (1=gleichseitig). Median 0,70552; Minimum 0,00603; 213 Faces q<0,1 und 2.043 q<0,2. Das belegt ungünstige Dreiecksformen in dieser früheren Arbeitsregion, nicht die Ursache jeder sichtbaren Vertiefung. Die tatsächliche R11-Referenzkamera, Messstrahlen und Ausgangsexporte liegen nur auf dem Projekt-Mac. Die Originaldatei wurde nicht verändert. Keine privaten Koordinaten oder Modellgeometrie veröffentlicht.

Nächster konkreter Schritt am Projekt-Mac: R12-Branch in eigenem Worktree öffnen, vollständige Tests ausführen, Kontur-Protokoll des markierungsfreien Laufs mit 300 % und unveränderten R11-Werkzeugstärken sichern. Die 27 kaum verbesserten Felder mit den privaten Referenzproben korrelieren. Einen zusammenhängenden Defektbereich mit unabhängig belegter Sollkontur und festem Außenrand als eigene Testgeometrie rekonstruieren, bevor ein weiterer globaler Reparaturpfad aktiviert wird. Keine Lockerung des Durchgangsschutzes. Main/Pages bleiben unverändert.


## Realmodell-Pilot: durchgehende radiale Kontur, noch kein Viewer-Algorithmus

Original 3MF, nicht der R11-Export; private Auswahl über die ältere Glättungstestdatei und manuell getrennte Rohrkonturen. 22 horizontale Schnitte in einem rund 4,2 mm langen Abschnitt (180 Winkelproben/Schnitt); die größere der beiden getrennten Konturen verfolgt. Zwei robuste Fourier-Profile (bis vier Winkelharmonische, quadratische Abhängigkeit von der Schnittebene) aus alternierenden Schnitten, konservative kleinere Sollradien, keine Extrapolation. Median der Modellabweichung 0,00274 mm; 90. Perzentil 0,01749 mm, Maximum 0,05150 mm. Profile sind geschätzte Form, kein CAD-Soll. Nur ausgewählte, zur verfolgten Kontur passende Vertices radial nach außen bewegen; unsichere Vorhersagen, Farbnähte, komplette Endschnitt-Faces und nicht ausgewählte Punkte sperren. Lokale Parameterschwellen in mm: Hublimit 0,035, Fitdifferenz 0,025, Konturzuordnung 0,022, Radiusintervall 0,2–0,8, Endübergang 0,45, Reserve 0,007. Iterative Reduktion bei Flächen-/Normalen-/Qualitätsverletzungen, finale Float32-Ausgabe.

| Probe | Originaltiefe >=0,015 mm | Absoluter Sollabstand um >0,002 mm verbessert | Verschlechtert in allen Proben | Max. Tiefe vorher/nachher |
|---|---:|---:|---:|---|
| 22 Anpassungsschnitte / 3960 Proben | 449 | 370 | 0 | 0,07402 / 0,06984 mm |
| 21 zusätzliche Mittelschnitte / 3780 Proben, nicht beim Fit verwendet | 419 | 342 | 2 | 0,07154 / 0,06432 mm |

Kein tiefer Messpunkt verschlechterte sich in diesen beiden Rastern um >0,002 mm. Die zwei übrigen Verschlechterungen im zusätzlichen Raster bleiben offen. Vor Fixierung der vollständigen Endschnittfaces waren vier weitere Verschlechterungen im Anpassungsraster vorhanden; diese wurden beseitigt. Benachbarte Strebe in den zusätzlichen 21 Schnitten exakt unverändert; kleinste abgetastete Konturpunktabstände zwischen beiden Streben 0,60115 mm (22 Schnitte) bzw. 0,63995 mm (21 zusätzliche), jeweils unverändert. Abgetastete Abstände sind kein globaler Wandstärkennachweis.

1.715 Vertices geändert, 4.474 tatsächlich betroffene Faces (4.482 in der konservativen Kandidatenprüfung), maximaler Hub 0,02115 mm, keine neue Nullfläche, kleinste Normalskalarprodukt 0,90056, Flächenverhältnisse 0,7003–1,4407, kleinstes relatives Dreiecksqualitätsverhältnis 0,80349. VTK-Intersection-Gegenprobe im vollständigen AABB-Umfeld (7.414 Faces) an nicht indexbenachbarten Paaren mit betroffenen Faces: 5.402 Original-/5.304 Ergebnispaare nach AABB-Filter; null Treffer in beiden Zuständen. Keine neuen exakten Koordinatenkollisionen bei bewegten Vertices. Gemeinsame Indexvertices wurden beim Schnitttest ausgenommen; kein allgemeiner kontinuierlicher Sweep- oder Selbstüberschneidungsnachweis. 3MF-Paket erneut gelesen, alle 1.127.590 Positionswerte exakt wie erwartet, unveränderte Face-Indizes und sämtliche Dreiecksattribute inkl. Bambu-Malfarbe byteidentisch, alle übrigen ZIP-Einträge unverändert. Keine Neuvernetzung durchgeführt.

Offline-Kern tools/r12_section_reference.py (NumPy/SciPy) und tools/test_r12_section_reference.py: fünf echte Python-unittest-Tests lokal bestanden; erneute Ausführung des Kerns reproduzierte exakt alle 1.715 veränderten Positionen der privaten Testdatei. Querschnittsextraktion und Auswahl waren ein separater privater Versuch; Kern setzt vorab klassifizierte geschlossene Kontur und Auswahl voraus. Keine Modelldatei, Koordinaten oder Messstrahlen öffentlich hochgeladen. Die Testdatei ist separat und nicht als endgültig repariertes Modell freigegeben.

Nächster Schritt: konturgebundene automatische Abschnittserkennung (zwei getrennte Schleifen, stabile Zuordnung auch an Bögen und Verzweigungen, Nachbarabstand und Öffnungsschutz) und sichere lokale Neuvernetzung für die verbleibenden tiefsten Krater. Den Python-Kern erst nach getrenntem Sicherheitsnachweis in JavaScript/Worker übertragen. R11-Raster (817 tiefe Proben, 39.444 Kanalwandpaare etc.) und Laufzeitvergleich sind weiterhin offen; die neuen Zahlen sind nicht vergleichbar mit R11. Main/Pages bleiben unverändert.


## Fortsetzung: lokale Kanten-Neuvernetzung und zweiter Füllschritt

Offline auf der vorherigen R12-Konturversuch-Geometrie (nicht dem R11-Export): 3.120 geeignete Vertices in der separat identifizierten Rohrkontur, 6.077 lokale Faces nach Farb-/Endschutz. 167 Kandidaten erfüllten die Bedingungen; 129 disjunkte innere Kantenflips gewählt (258 Face-Indextripel geändert), keine neuen Vertices oder Faces. Bestehende reziproke Kante, neue Diagonale darf global nicht existieren, identische vollständige Nicht-Index-Dreiecksattribute, keine Änderung an Farbgrenzen, Endbereichen oder Nachbarstrebe. Qualitätszuwachs je Paar mindestens 12 % und 0,025, gerichtete Flächenprüfung, Flächensumme und 7 lokale Schnitte × 7 Winkelproben als konservativer Vergleich gegen beide Konturfits. Median der jeweils kleinsten Paarqualität von 0,48172 auf 0,74619. Neuer generischer Offline-Kern tools/r12_edge_refinement.py reproduzierte exakt alle 129 Flips; drei Python-unittest-Tests bestanden (Qualität/Arbitration, Farbschutz/Masken, fehlender oder schlechter Vergleich). Synthetischer Vergleichsadapter testet die Auswahl, kein Realmodellvergleich. Die radialen Prüffunktionen und Auswahl stammen aus dem privaten Pilot; der Kern erwartet sie als Callback.

Danach ausschließlich zuvor veränderte Vertices weiter radial anheben, Gesamthub gegen das Original begrenzen (0,035 mm); bei Verletzung der Qualitäts-/Flächen-/Normalengrenzen gegen vorherige Geometrie und ursprüngliche unveränderte Konnektivität zurückskalieren. 1.421 Punkte zusätzlich verändert, max. Zusatzhub 0,01537 mm, max. Gesamthub 0,02381 mm; insgesamt weiterhin 1.715 Vertices gegenüber Original verändert.

| Raster | Tiefe Proben im Original | Verbesserte tiefe Proben bisher / neu | Zusätzlich verbesserte Proben >0,002 mm (alle) | Neu verschlechterte Proben >0,002 mm vs. vorherige Testdatei | Maximale Resttiefe bisher / neu |
|---|---:|---:|---:|---:|---:|
| 22 Schnitte | 449 | 370 / 383 | 208 | 0 | 0,069835 / 0,064606 mm |
| 21 zusätzliche Mittelschnitte | 419 | 342 / 363 | 191 | 0 | 0,064320 / 0,063762 mm |

Nur Kantenflips, vor zweitem Füllschritt: 371/449 und 345/419 tiefe Proben verbessert (12 bzw. 10 weitere Proben >0,002 mm gegenüber erster R12-Datei), keine zusätzlichen Verschlechterungen. Der kombinierte Versuch verbessert vor allem den zweiten radialen Schritt; keine vollständige Wiederherstellung der tiefsten Krater. Zusätzliche Mittelschnitte dienen weiterhin dem Vergleich, sind nicht neue R11-Messpunkte. Beide getrennten Schleifen in allen 43 Schnitten erhalten, Nachbarstrebe exakt unverändert, kleinste abgetastete Konturabstände unverändert 0,60115 / 0,63995 mm. Keine neuen flächenlosen Dreiecke in den geprüften bewegten Fans, gerichtete Randkanten und Kanteninzidenz für alle 3.734 geprüften lokalen Kanten gleich oder Austausch 0/0 ↔ 1/1. VTK-Endgeometrieprüfung an 4.069 nicht indexbenachbarten überlappenden AABB-Kandidaten nach zweitem Füllschritt: null Treffer. Keine globale oder kontinuierliche Sweep-Garantie. Original-3MF und die getrennte Testdatei mit Zip-Integritätsprüfung erneut gelesen: 1.127.590 Positionswerte und 2.268.770 Faces entsprechen exakt den erwarteten Arrays; alle Nicht-Index-Attribute, Farbwerte und anderen ZIP-Einträge unverändert. Kein Browser-/Slicer-/Drucktest. Keine private Geometrie im Repo. Die Datei ist ein Teststand, nicht als fehlerfrei freigegeben.

Nächster Schritt: den isolierten Abschnitt aus dem Pilot in eine allgemeine geometriegebundene automatische Konturverfolgung überführen. Nicht einfach mehr Glättungsdurchgänge stapeln. R11-Messraster, Vollmodell-Laufzeit und Integration in JS/Worker bleiben offen. Main/Pages nicht geändert.

## Browserprototyp am 14. Dezember 2026

**Entwicklungsstand mit bestandenen Schutzprüfungen und verfehltem Wirkungsziel am abgebildeten Bügel.** Die ältere Offline-Reihe oben bleibt ein separater Versuch. Die folgenden Ergebnisse stammen aus dem unveränderten vierfarbigen Original, mit leerer Markierung und dem normalen Knopf für das Gesamtmodell.

### Abgleich der beiden übergebenen Testdateien

3MF und STL des Neuvernetzungsversuchs wurden auf der Projekt-SSD gesichert und vollständig ausgelesen. Die Reihenfolge und alle Float32-Ecken der 2.268.770 Dreiecke stimmen überein. Gegen das Original mit 1.127.590 Punkten ergeben sich 1.715 veränderte Punkte, maximal 0,02381 mm Hub und 258 geänderte Indextripel. Nicht-Index-Attribute, vier Farbwerte und übrige Archiveinträge der 3MF stimmen mit der Quelle überein. Die frühere Datei des ersten Konturversuchs war lokal nicht auffindbar. Die damaligen Schnittzahlen wurden in dieser Runde nicht erneut gemessen.

Keiner der 1.715 Punkte gehört zu den 3.346 ursprünglichen Eckpunkten der 5.100 Flächen der erweiterten Nutzeransicht. Die kleinste räumliche Distanz zwischen diesen beiden Punktmengen beträgt rund 9,21 mm. Das erklärt, warum sich die Pilotquote nicht auf das Foto übertragen lässt.

Als nachträgliche Gegenprobe verändert R11 direkt 91 der 1.715 ursprünglichen Punkte, R12 verändert 940. Nach den Ersatzflächen bleiben 1.702 Punkte in beiden Ergebnissen direkt vergleichbar. Der Median des euklidischen Abstands zu den korrespondierenden Punkten der Testdatei sinkt von 0,00636 auf 0,00509 mm. 482 Punkte kommen um mehr als 0,002 mm näher, 10 entfernen sich entsprechend. Die Testdatei ist eine Vergleichsform, kein Beleg für die gesunde Sollfläche. Diese Prüfung zählt weder als Tiefenmessung noch als bestandenes R11-Raster.

### Vom Einzelabschnitt zum vollständigen Testlauf

Im ersten isolierten Durchlauf wurde nur ein geometrisch gefundener Abschnitt ausgewertet. Für die Vollmodellprüfung verwendet der Worker die bestehende Feldsuche, lokale Normalentensoren und vollständige, über ein zusammenhängendes Mantelband verbundene Querschnitte. Pro Schnitt werden 96 Richtungen abgetastet. Unsichere Winkel bleiben aus der Anpassung und der Punktbearbeitung ausgeschlossen. Zwei getrennte Fits aus geraden und ungeraden Schnitten verwenden je vier Fourier-Harmonische und quadratischen Längsverlauf. Zehn robuste Gewichtungsrunden begrenzen den Einfluss tiefer Messpunkte.

Bei Radius R müssen am einzelnen Punkt die Modelle bis 0,043 R übereinstimmen und das gemessene Profil bis 0,044 R passen. Der kleinere Sollradius wird bei 300 % um mindestens 0,015 R und mindestens 70 % der Modellabweichung reduziert. Gegenüberliegende Schultern, Rückwand und ein konsistenter vollständiger Fächer sind weitere Bedingungen. Der Hub ist auf das kleinere von 0,065 R und der maximalen Verschiebung begrenzt, mit Stärke und weichem Endübergang skaliert. Der zweite Schritt nutzt dieselbe Ausgangsgeometrie und dieselbe Obergrenze. Das sind experimentelle Modellparameter, keine allgemeinen Drucktoleranzen.

Die Suche umfasst alle 2.268.770 Dreiecke. 932 vertiefte Ansätze führten zu 17 erkannten Abschnitten. Zwei wurden ausgelassen. In 15 Abschnitten wurden 5.561 Punkte angehoben, davon 3.831 im zweiten Schritt weiter angehoben. Der größte zusätzliche Hub beträgt 0,01645 mm. Einschließlich der 2.398 R11-Anhebungen ergeben sich 7.959 Punkte und höchstens 0,20463 mm Hub. Das Prüflimit wurde erreicht. 618 Stopps wegen offener Ränder oder möglicher Verzweigungen sind Arbeitszähler. Die Zahl der tatsächlichen Durchgänge lässt sich daraus nicht ableiten.

### Vorab festgelegte Gegenprobe

Die Messstrahlen und die Kameraregistrierung sind aus der Suche ausgeschlossen. Als Verbesserung zählt eine Verringerung des absoluten Abstands zur gleichen geschätzten Rundung um mehr als 0,002 mm. Ein Überschießen zählt mit.

| Messgröße | R11 | R12 |
|---|---:|---:|
| Tiefproben gegenüber R10 verbessert | 110 / 817 | 111 / 817 |
| Davon Abstand mindestens halbiert | 58 | 58 |
| Resttiefe, 95. Perzentil | 0,05296 mm | 0,05296 mm |
| Größte Resttiefe | 0,16157 mm | 0,16157 mm |
| Feste Einzelstellen verbessert | 1 / 14 | 1 / 14 |
| Zusammenhängende Felder mit verbessertem Median | 3 / 30 | 3 / 30 |
| Alle Proben verbessert gegenüber R10 | 147 / 8.786 | 151 / 8.786 |
| Alle Proben verschlechtert gegenüber R10 | 3 / 8.786 | 3 / 8.786 |

Gegenüber R11 kommen vier Proben näher und keine verschlechtert sich um mehr als 0,002 mm. Die größte Verschlechterung beträgt 0,00077848 mm. Nur eine zusätzliche tiefe Probe verbessert sich von 0,019322 auf 0,016599 mm. Kein weiterer Gewinn über 0,005 mm. Keine der 14 festen Einzelstellen ändert sich. Der ungerundete Maximalwert von 0,1615679474 mm ist identisch. Nur das Ziel von mehr als 110 tiefen Treffern ist knapp erreicht. Weder Maximum noch Anzahl verbesserter Felder erfüllen das Wirkungsziel.

Die nachträgliche Zuordnung der ursprünglichen Trefferdreiecke zum unveränderten Suchplan zeigt nur einen überlappenden Abschnitt mit 15 Schnitten. Er deckt 654 der 5.100 Flächen, 1.564 von 8.786 Strahlen und 192 von 817 tiefen Treffern ab. Die tiefste Stelle liegt außerhalb. Von 14 direkt in der erweiterten Ansicht gestarteten Ansätzen scheitern zehn an der Querschnittsform, zwei an einer zu kurzen Folge mit Verzweigungsverdacht, einer an der lokalen Suchgrenze und einer an offenem oder unklarem Rand. Diese Ansätze sind unabhängig von den 14 festgelegten Einzelstellen. Die erfolgreiche Folge beginnt außerhalb der Ansicht.

### Geometrie, Farben und Wiederherstellung

- Die zusätzlichen 553 disjunkten Kantenwechsel betreffen 1.106 Dreiecke. An gleichen Endpositionen steigt die mediane Mindestqualität der Paare von 0,48270 auf 0,73202. Alle 553 erreichen beide geforderten Zuwächse. Von 6.083 möglichen unabhängigen Projektionsproben sind 4.035 beidseitig auswertbar. Die stärkste lokale Absenkung beträgt 0,000581 mm. Einzelne Paare mit bewegtem Rand eignen sich nicht für eine isolierte Volumenbilanz.
- Gegenüber R11 sind alle 2.398 Punktänderungen und 4.564 Ersatzdreiecke samt Elternzuordnung erhalten. Die 320 zusätzlich veränderten Komponenten mit festem Rand haben positive Volumendifferenzen, zusammen +0,023221 mm³. Gegen das Original beträgt die Änderung +0,057878 mm³. Die Ergebnisgröße bleibt wie R11 bei 2.268.508 Dreiecken.
- Gegen das Original sind 30.672 Quellflächen betroffen. Außerhalb sind die Daten bitgleich. In 638 geänderten Komponenten stimmen gerichtete Ränder und Eulerzahl. Keine neue Nullfläche, kein neuer Orientierungsumschlag, keine neue Anschlusskante über 60° unter 3.476 Nahtkanten. Die Prüfung der 30.410 geänderten Zielflächen gegen das Modell findet keine Überschneidung. 118.649 fast ebene Kontrollumgebungen bleiben unberührt. Keine allgemeine Garantie für beliebige Modelle.
- Beide Flanken, alle 157 Rinnenstrahlen, beide Kontrollwände an 39.444 Positionen, 228 Durchgangsdreiecke und der 0,486 mm lange seitliche Luftweg bleiben geschützt. Einzelheiten in [TrikeValidation.md](TrikeValidation.md).
- Alle drei Durchläufe je Stand liefern innerhalb der jeweiligen Version identische Änderungsdaten. Abbruch, Rückgängig und Wiederherstellung wurden geprüft. Je 70 Blöcke vor und nach der Reparatur stimmen mit der unabhängigen Rekonstruktion einschließlich beider Farbströme überein. Beim ersten R12-Lauf wurde der reguläre 3MF-Download unabhängig geprüft und frisch im Browser importiert. Alle Eckpositionen und vier Farben stimmen überein.

### Laufzeit

Headless Chrome 159 mit WebGL 2 und SwiftShader auf demselben Mac. Je Lauf frisch geladenes Original, 300 % Empfindlichkeit, Auffüllen und Rekonstruktion 100 %, Glätten und Abtragen aus. R11 aus dem unveränderten Hauptzweig, R12 mit 100 % Tiefenstärke. Vom Betätigen bis zur Abschlussanzeige, ohne Export und Wiederherstellung.

| Stand | Lauf 1 | Lauf 2 | Lauf 3 | Median | Höchste beobachtete Summe der Chrome-RSS |
|---|---:|---:|---:|---:|---:|
| R11 | 84,648 s | 86,893 s | 85,427 s | 85,427 s | 1.964 MiB |
| R12 | 88,740 s | 89,313 s | 90,056 s | 89,313 s | 2.245 MiB |

Der Median steigt um 3,886 s oder rund 4,5 %. Die RSS-Stichproben können gemeinsam genutzten Speicher mehrfach erfassen und Spitzen verpassen.

| R12-Phase | Median |
|---|---:|
| Modellvorbereitung | 1,245 s |
| Schadenssuche | 35,817 s |
| Prüfung und Reparatur der bisherigen Verfahren | 46,704 s |
| Querschnitte | 1,062 s |
| Konturanpassung und Zuordnung | 0,983 s |
| Neuvernetzung | 0,166 s |
| Netz- und Kontaktprüfung im zusätzlichen Schritt | 1,623 s |
| Projektsicherung | 1,221 s |
| Grafikübernahme | 0,207 s |

Meldungswege, restliche UI-Arbeit und Rundung sind nicht vollständig auf die Phasen verteilt. Einzelmediane summieren sich nicht zwingend zur Gesamtlaufzeit. Der größte Aufwand liegt weiter in der bisherigen Suche und Prüfung. Ein gesonderter WebAssembly-Port der kleinen Konturanpassung ist damit nicht begründet.

Die Geräteprüfung und die getrennten manuellen Versuche stehen in [RepairValidation.md](RepairValidation.md). Die privaten Ergebnisdateien liegen unter `.private-v214/r12-abnahme/` mit dem Präfix `R12-Ende-`. Das Prüfblatt liegt unter `.private-v214/r12/output/pdf/`. Keine Veröffentlichung auf der Hauptseite oder GitHub Pages.

## R12b · Lokale Fortsetzung am Rohrübergang · 14.12.2026

Zuerst wurde ein bisher kaum verbessertes Stück des linken Schafts isoliert betrachtet. Dort endet eine Folge von 15 geschlossenen Schnitten. Der lokale Vorversuch mit einem Anschluss erhöhte die Zahl verbesserter tiefer Proben von 111 auf 118. Diese Zwischenstufe war eine Messung am Rechner. Die nachfolgenden Zahlen stammen aus dem integrierten, unmarkierten Browserlauf mit allen automatisch gefundenen Abschnitten. Keine vom Test vorgegebenen Startpunkte, Farben oder Ansichten in der Suche.

Ergebnisse am erneut geladenen vierfarbigen Original mit 2.268.770 Dreiecken, Standardeinstellungen der Vergleichsreihe wie oben. Alle Dreiecke durchlaufen die Suche. Die anschließende vertiefte Prüfung bleibt begrenzt und meldet das Erreichen einer Prüfgrenze. Aus 17 erkannten Rohrabschnitten wurden 15 übernommen. Insgesamt 8.033 angehobene Punkte, davon 5.635 im Tiefenmodus einschließlich 74 zusätzlichen Punkten auf vier Teilbögen. 1.106 Dreiecke neu vernetzt, 3.831 Punkte im zweiten Füllschritt. Größter Hub im Tiefenmodus 0,01645 mm. Einschließlich der Standardverfahren 0,2046 mm.

Im direkten Vergleich mit R12 blieben alle 7.959 zuvor verschobenen Punktpositionen sowie die Ströme für ersetzte Dreiecke, neue Dreiecke und deren Herkunft bytegleich. Bei 19 der 8.786 Sichtstrahlen verringerte sich die absolute Abweichung um mehr als 0,002 mm. Darunter sind elf der 817 tiefen Proben. Der größte zusätzliche Gewinn beträgt 0,00623 mm, der größte Verlust 0,00130 mm. Ein Feld von acht Messpunkten verbessert sich im Median von 0,01712 auf 0,01466 mm.

| Festes Kriterium ab R10 | R11 | R12 | R12b |
|---|---:|---:|---:|
| Tiefe Proben mit mehr als 0,002 mm Gewinn | 110 / 817 | 111 / 817 | 122 / 817 |
| Felder mit Mediangewinn über 0,002 mm | 3 / 30 | 3 / 30 | 4 / 30 |
| Größte Resttiefe in mm | 0,16157 | 0,16157 | 0,16157 |

Das Ziel für die größte Resttiefe bleibt verfehlt. Der ungerundete Messwert ist identisch. 26 von 30 Feldern bleiben unter der Verbesserungsschwelle. Die drei bereits vorhandenen Überschreitungen der Fehlerschwelle durch Überstände gegenüber R10 bestehen fort. Kein zusätzlicher Verlust über 0,002 mm gegenüber R11 oder R12. [Durchgang und Detailmessungen](TrikeValidation.md).

### Laufzeiten auf dem Projekt-Mac

Je drei Läufe mit Chrome 159, WebGL 2 und SwiftShader. R11 und R12 aus den bereits gesicherten Reihen derselben Umgebung. R12b dreimal frisch mit unveränderter Eingabedatei, null ausgewählten Dreiecken, 300 % Empfindlichkeit, 100 % Tiefenstärke. Ergebnisse, Farbdaten und Sicherungen wurden abgeglichen. Der Unterschied der Mediane R12b zu R12 beträgt 0,012 s und ist im Verhältnis zur Streuung der Einzelläufe gering.

| Stand | Lauf 1 | Lauf 2 | Lauf 3 | Median | Höchste beobachtete Summe der Chrome-RSS |
|---|---:|---:|---:|---:|---:|
| R11 | 84,648 s | 86,893 s | 85,427 s | 85,427 s | 1.964 MiB |
| R12 | 88,740 s | 89,313 s | 90,056 s | 89,313 s | 2.245 MiB |
| R12b | 89,565 s | 88,787 s | 89,325 s | 89,325 s | 2.073 MiB |

| Phase | R12 | R12b |
|---|---:|---:|
| Vorbereitung | 1,245 s | 1,208 s |
| Schadenssuche | 35,817 s | 35,734 s |
| Standardprüfung und Reparatur | 46,704 s | 46,199 s |
| Querschnitte | 1,062 s | 1,104 s |
| Kontur und Zuordnung | 0,983 s | 1,396 s |
| Neuvernetzung | 0,166 s | 0,165 s |
| Netz- und Kontaktprüfung | 1,623 s | 1,617 s |
| Projektsicherung | 1,221 s | 1,224 s |
| Grafikübernahme | 0,207 s | 0,211 s |

Die Phasen sind getrennte Mediane der im Bericht angezeigten Zeiten. Die RSS-Stichproben messen keine garantierte Speicherobergrenze. Vor einem Geräteversprechen fehlen Messungen auf einem physischen iPhone. Lokale Rohdaten liegen unter `.private-v214/r12-abnahme/R12b-*`, der direkte Vergleich unter `.private-v214/r12b/Direktvergleich.json`.

## R12c · Prüfung geschlossener tiefer Mulden · 15.12.2026

Ausgangsstand 828fd84 auf `feat/v214-r12-contour`. Der erste Versuch am Bügel überfüllte einzelne Messpunkte. Nach der Prüfung der Randneigung und des unveränderten Anteils der Umgebung wurde die vollständige Automatik mit dem vierfarbigen Original ausgeführt. Die Testkamera und die vorab festgelegten Messpunkte dienen ausschließlich dem Vergleich. Das unbekannte ursprüngliche CAD-Profil wird durch die unveränderte Referenzschätzung angenähert.

**Drei Browserläufe ohne Markierung** mit 2.268.770 Dreiecken, 300 % Empfindlichkeit, 100 % Tiefenstärke und unverändertem Werkzeugprofil. Alle drei Läufe erzeugten dieselben Bewegungen, Ersatzflächen, Herkunftsdaten und gesicherten Ergebnisblöcke. Der Scan erfasst alle Dreiecke. Die Prüfung einzelner Kandidaten erreicht weiterhin ein Arbeitslimit. Die neue Stufe untersucht 2.303 Randvarianten und rekonstruiert 16 tiefe Mulden im gesamten Modell. Das ist keine Zählung der Löcher am Bügel.

| Kriterium am Bügel mit R10 als Bezug | R11 | R12 | R12b | R12c |
|---|---:|---:|---:|---:|
| Tiefe Messpunkte mit mehr als 0,002 mm geringerer absoluter Abweichung | 110 / 817 | 111 / 817 | 122 / 817 | 159 / 817 |
| Bereiche mit entsprechendem Mediangewinn | 3 / 30 | 3 / 30 | 4 / 30 | 6 / 30 |
| Größte Resttiefe in mm | 0,16157 | 0,16157 | 0,16157 | 0,16157 |

Gegenüber R12b sind 43 der 8.786 Messpunkte um mehr als 0,002 mm näher an der geschätzten Rundung, davon 37 tiefe. Kein zusätzlicher Verlust über 0,002 mm. Die größte Verschlechterung beträgt 0,00149 mm. Die drei bereits in R12b vorhandenen Überschreitungen gegenüber R10 bestehen weiter. Gegenüber R11 sind es 66 verbesserte Messpunkte, davon 49 tiefe, ebenfalls ohne zusätzlichen Verlust über der Prüftoleranz.

Zwei Felder am Schaft mit 17 bzw. 24 Messpunkten erreichen im Median 0,01691 statt 0,03053 mm und 0,01435 statt 0,03534 mm. Der größte Einzelgewinn beträgt 0,07661 mm. Unter den 14 festgelegten Einzelstellen verbessert sich gegenüber R12b nur Stelle 5 über die Schwelle, von 0,03904 auf 0,01730 mm. Gegenüber R10 sind es jetzt die Stellen 3 und 5. Die stärkste Restvertiefung liegt unverändert bei 0,1615679474 mm. Damit ist das Ziel einer tatsächlich geringeren maximalen Resttiefe verfehlt. [Kontrollen am Durchgang](TrikeValidation.md)

### Lokale Ersatzflächen und Gesamtmodell

- Alle 8.033 vorherigen Punktverschiebungen und alle früheren Ersatzdreiecke samt Herkunft bleiben bytegleich. Die neuen 16 Bereiche ersetzen weitere 529 durch 719 Dreiecke an 129 unveränderten gerichteten Nahtkanten. Die Volumendifferenz ist in jedem dieser Bereiche positiv, zusammen +0,000976 mm³. Die mediane Dreiecksqualität dieser Teilmenge steigt von 0,828 auf 0,915, das Minimum von 0,232 auf 0,336. Maß für die Qualität ist das Vierfache der Fläche mal √3 geteilt durch die Summe der quadrierten Kantenlängen.
- Inklusive früherer Stufen bleiben 15 von 17 Rohrabschnitten, 5.635 im Tiefenmodus angehobene Punkte und 1.106 durch Kantenwechsel neu vernetzte Dreiecke. Der maximale Hub einschließlich der neuen Ersatzflächen liegt im Tiefenmodus bei 0,09585 mm, insgesamt bei 0,2046 mm. Der einzelne bereits in R12b beobachtete negative Volumenbeitrag eines Kantenpaars mit bewegtem Rand gegenüber R11 bleibt unverändert. Isolierte Paare mit bewegtem Rand sind keine abgeschlossenen Volumenkörper.
- Gegenüber dem Original ergeben sich 2.268.698 Dreiecke und +0,05919 mm³. Außerhalb der 31.510 betroffenen Quelldreiecke ist die Geometrie bitgleich. Gerichtete Naht und Eulerzahl stimmen in 675 Komponenten. 3.605 Anschlusskanten wurden geprüft, keine neue über 60°. Der größte Winkelzuwachs ist 35,27°. Es gibt keine neuen Nullflächen, Orientierungsumschläge oder nachgewiesenen Überschneidungen der 31.438 geänderten Zielflächen mit dem Modell. Alle 118.649 fast ebenen Kontrollumgebungen blieben unangetastet.

### Zeitvergleich auf dem Projekt-Mac

Chrome 159 mit WebGL 2 und SwiftShader. R11 bis R12b sind die archivierten Messreihen. R12c wurde dreimal neu gemessen. Der Median steigt gegenüber R12b um 2,655 Sekunden, rund 3 %. Die Phasen sind getrennte Mediane aus dem Bericht. Die Summe der beobachteten Prozessspeicher ist keine garantierte Obergrenze.

| Stand | Lauf 1 | Lauf 2 | Lauf 3 | Median | Höchste beobachtete Summe der Chrome-RSS |
|---|---:|---:|---:|---:|---:|
| R11 | 84,648 s | 86,893 s | 85,427 s | 85,427 s | 1964 MiB |
| R12 | 88,740 s | 89,313 s | 90,056 s | 89,313 s | 2245 MiB |
| R12b | 89,565 s | 88,787 s | 89,325 s | 89,325 s | 2073 MiB |
| R12c | 91,980 s | 93,532 s | 91,080 s | 91,980 s | 2071 MiB |

| Phase | R12b | R12c |
|---|---:|---:|
| Vorbereitung | 1,208 s | 1,194 s |
| Schadenssuche | 35,734 s | 35,183 s |
| Standardprüfung und Reparatur | 46,199 s | 46,502 s |
| Querschnitte | 1,104 s | 1,068 s |
| Kontur und Zuordnung | 1,396 s | 1,388 s |
| Neuvernetzung | 0,165 s | 0,166 s |
| Netz- und Kontaktprüfung | 1,617 s | 1,644 s |
| Tiefe Mulden | – | 3,015 s |
| Projektsicherung | 1,224 s | 1,227 s |
| Grafikübernahme | 0,211 s | 0,206 s |

R12c bleibt ein Entwicklungsstand. Die größte Restvertiefung, die Wiederherstellung der vollständigen Rundung und die Abnahme auf einem physischen iPhone bleiben offen.

## R13 · 15.12.2026 · Erweiterung über Rohrformen hinaus

Im Chrome-Gesamtmodelltest wurde jeweils das vierfarbige Original mit leerer Markierung, 300 % Empfindlichkeit, 100 % Tiefenstärke und aktivierter Beulenprüfung geladen. Alle drei Läufe lieferten identische Geometrie und Sicherungen. Abbruch und Rückkehr zum Vorher-Stand gelangen jeweils. Die automatischen Prüfgrenzen wurden angezeigt.

| Stand | Lauf 1 | Lauf 2 | Lauf 3 | Median | Höchste beobachtete Summe der Chrome-RSS |
|---|---:|---:|---:|---:|---:|
| R12c | 91,980 s | 93,532 s | 91,080 s | 91,980 s | 2.071 MiB |
| R13 | 97,182 s | 95,187 s | 95,049 s | 95,187 s | 2.091 MiB |

Der Median steigt um 3,207 s. Die zusätzliche Formprüfung berichtet im Median 1,030 s. Die Laufzeitdifferenz enthält auch Schwankungen der übrigen Phasen. Die RSS-Stichproben summieren Chrome-Prozesse und können gemeinsam genutzten Speicher mehrfach erfassen. Der anschließende zusätzliche Schutzraum hinter einem Abtrag für andere Objektgruppen ist in der Zeitreihe noch nicht enthalten. Am einteiligen Trike gab es keinen solchen Abtrag.

Alle früheren 8.033 Punktbewegungen und sämtliche R12c-Ersatzdreiecke bleiben erhalten. Die zwei zusätzlichen Eingriffe ersetzen zusammen 29 durch 83 Dreiecke mit 17 unveränderten gerichteten Randkanten. Das Volumen steigt gegenüber R12c um rund 0,00003765 mm³. Der Median der Dreiecksqualität in diesen beiden Bereichen steigt von 0,783 auf 0,900. Insgesamt 2.268.752 Ergebnisdreiecke, 31.539 betroffene Quelldreiecke und rund 0,05923 mm³ Volumenzuwachs zum Original. Die Geometrie außerhalb ist bitgleich. Keine neuen Nullflächen, keine Treffer in der lokalen Überschneidungsprüfung, unveränderte orientierte Randgraphen und Eulerzahlen je betroffener Komponente, kein neuer Anschluss über 60°. Der vollständige 3MF-Rückimport stimmt in den 70 geprüften GPU-Blöcken für Positionen und Farben überein. Beide Farbströme wurden getrennt im Projekt geprüft.

Die [Messungen am Bügel](TrikeValidation.md) ergeben gegenüber R12c keine zusätzliche Verbesserung. Ein weitergehender Versuch mit rückgefalteten Flächen verschlechterte einzelne absolute Abstände auch bei begrenzter Höhe und wurde verworfen.

Die separate Chrome-Endkontrolle mit dem erweiterten Abstandsvolumen ergab wieder exakt dieselben sechs Änderungsdaten und eine bytegleiche 3MF-Datei wie Lauf 1. Dieser Lauf war parallel zur Simulatorprüfung und ist getrennt von der Zeitreihe. In Safari 26.3 auf dem simulierten iPhone 17 Pro dauerte der Lauf am Original 114,7 s bis zur Übernahme. Nach Rückgängig stimmten die GPU-Prüfsummen der Positionen mit dem Ausgangszustand überein. Kein Test auf physischer iPhone-Hardware und keine Freigabe für die Hauptseite.

## R14 · 15.12.2026 · Vergleich mit R13

Drei vollständige, unmarkierte Chrome-Läufe am vierfarbigen Trike mit Kontrollabbruch und Rückkehr. Chrome 159 im Headless-Betrieb auf dem Projekt-Mac, WebGL 2 mit SwiftShader. Sichtbare Bearbeitungszeit 98,697, 98,538 und 98,093 s. Der Median steigt gegenüber den 95,187 s von R13 um 3,351 s. Die zusätzliche Außenkontur benötigt im Median 2,030 s. Median der höchsten stichprobenartig summierten Prozess-RSS je Lauf rund 2.009 MiB. Gemeinsame Speicherseiten können mehrfach gezählt sein. Die drei Änderungsdatensätze und die geprüften Sicherungsinhalte sind identisch.

Die bisherige Modellsuche besuchte alle 2.268.770 Dreiecke. Die Zusatzstufe prüfte 809 Randvarianten in den erfassten Nachbarschaften. 37 Eingriffe im Modell, darunter 20 Nachbesserungen. Das sind weder 37 zusätzliche Löcher am Bügel noch eine vollständige Erfassung sämtlicher Schäden. Prüfgrenzen wurden erreicht. 8.033 bestehende Punktbewegungen blieben bitgleich. Insgesamt 6.861 ersetzte und 7.315 neue Dreiecke. Ergebnis 2.269.224 Dreiecke, 0,060007 mm³ Volumenzuwachs zum Original, rund 0,000779 mm³ zusätzlich zu R13. Die Medianqualität in der untersuchten Änderungsmenge stieg von 0,79565 auf 0,81260.

Keine neuen Nullflächen, lokalen Mannigfaltigkeitsfehler oder erkannten Kontakte im untersuchten Änderungsumfang. Gleiche gerichtete Anschlusskanten und Eulerzahl je geprüfter Komponente. Keine neue Naht über 60 Grad. Bei zehn Querschnitten kein messbarer Verlust des Nachbarabstands. An sieben ovalen Schnitten beträgt die größte Änderung der kleineren Breite 0,00656 mm, die größere blieb gleich. [Tiefen und Durchgänge](TrikeValidation.md)

## R15 · 15.12.2026 · Vollständige Füllung eng begrenzter Taschen

Die sechs zusätzlichen Verschlüsse ersetzen 202 Dreiecke durch 246. In der früheren Muldenstufe kam ein weiterer geprüfter Ersatz von 25 durch 45 Dreiecke hinzu. Alle 8.033 bisherigen Punktverschiebungen sind bitgleich zu R14. Insgesamt 7.088 ersetzte und 7.606 neue Dreiecke, 2.269.288 im Ergebnis. Volumenänderung zum Original +0,060363 mm³. Die Medianqualität im Änderungsbereich steigt von 0,79588 auf 0,81312.

Bei 699 Änderungskomponenten gleiche gerichtete Randgraphen und Eulerzahl. 3.802 orientierte Anschlusskanten identisch. Keine neuen erkannten Nullflächen, lokalen Mannigfaltigkeitsfehler, Selbstkontakte im geprüften Bereich oder neuen Nahtwinkel über 60 Grad. Außerhalb der bestätigten Änderungsmenge bitgleiche Daten. [Abstände und Gegenproben](TrikeValidation.md)

## R17 · 15.12.2026 · Rückvergleich mit markierter Kontur

Die gespeicherte Detailpinselspur am vierfarbigen Vollmodell wurde bei 25 und 100 % wiederholt. Jeweils 1.185 markierte Dreiecke, 38 beziehungsweise 36 bewegte Punkte und acht neu vernetzte Dreiecke. Maske, Punkt-IDs, Positionen, Ersatzflächen, Eltern und Kinder stimmten pro Stärke bytegenau mit R16 überein. GPU, beide Farbströme, Sicherung und Wiederherstellung wurden geprüft. Die nachfolgende Korrektur betrifft ausschließlich den unmarkierten Pfad. [Gesamtmodell](TrikeValidation.md)

## R18 · 15.12.2026 · Markierter Rückvergleich

Im Vollmodell mit demselben Detailpinselverlauf bei 25 % und 100 % Reparaturstärke geprüft. Je 1.185 markierte Dreiecke. Maske, verschobene Punkt-IDs, Positionen, Ersatzflächen, neue Dreiecke und Eltern waren jeweils bytegleich mit R17. Die neue Füllhöhe wird ausschließlich an die unmarkierte Gesamtmodellreparatur übergeben.

## R19 · 15.12.2026 · Detailpinsel

Der identische markierte Verlauf am vollständigen vierfarbigen Original erfasste bei 25 und 100 % jeweils 1.185 Dreiecke. Maske, Punkt-IDs, Positionen, Ersatzflächen, neue Dreiecke und Eltern waren jeweils bytegleich mit R18. Rückkehr zur Ausgangsgeometrie in beiden Läufen geprüft. Die neue Suche greift ausschließlich bei aktiver Füllhöhe am Gesamtmodell.

## R20 · Ergänzende Gegenprobe

Für die automatische Tiefenreparatur die gesamte Folge der Materialübergänge über die erste Wand hinaus vergleichen. Beide Ausgangsstrahlen separat auswerten. [Messwerte und Grenzen](TrikeValidation.md) · [Gerätetests](RepairValidation.md)

## R21 · Prüfbezug für den Umfang

Die zusätzliche Korrektur nutzt die Profilfolge nur innerhalb geprüfter Enden. Bei der Auswahl direkt vom Strich getroffene und über den Profilverlauf ergänzte Dreiecke getrennt zählen. Auf demselben Original die Änderung über zwölf Umfangssektoren, die festen Tiefenstrahlen und das benachbarte Luftvolumen getrennt prüfen. [Auswertung](TrikeValidation.md)

## R22 · Geänderte Topologie

Die bisherige Gleichheit der Eulerzahl bleibt für die übrigen Patches zwingend. Für den massiven Mantel müssen die gerichteten Außenkanten exakt übereinstimmen und die Euleränderung muss der berechneten Zahl entfernter Tunnel, Punktfächer und verschlossener innerer Enden entsprechen. Zusätzlich alle resultierenden Flächen des Abschnitts auf Schalenanschluss prüfen. Bei vollständig ersetztem Messring fehlt die Zuordnung über unveränderte Face-IDs. Dann nur bei genau einem geometrisch passenden Ring in derselben Messebene vergleichen. [Ergebnis](TrikeValidation.md)
