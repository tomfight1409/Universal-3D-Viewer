# Lokale Oberflächenreparatur in V2.14 Beta

Die [Beta](../viewer-v214-beta.html) arbeitet in der importierten Auflösung. Der Reparaturbereich enthält die bisherige automatische Reparatur und daneben manuelle Werkzeuge für beschädigte Oberflächen.

## Einfachmodus ab Beta R3

**Reparatur** öffnen, **Markieren** drücken und die Vertiefung antippen oder über den Bereich streichen. Weitere Striche ergänzen die Markierung. **Reparieren** füllt die geometrisch erkannten Vertiefungen in diesem Bereich und sichert Vorher- und Nachherstand. **Rückgängig** stellt den Ausgangsstand wieder her.

**Empfindlichkeit** ist der einzige Regler. Bei 100 % kommen auch flache, ausreichend erkennbare Krater infrage. Ein niedrigerer Wert beschränkt die Reparatur auf deutlichere Vertiefungen. Die Einstellung wirkt auch auf eine bestehende Markierung. Absichtliche Öffnungen bleiben beim Auffüllen offen. Findet die Prüfung keine geeignete Vertiefung, bleibt die Markierung für weitere Striche oder einen anderen Reglerwert verfügbar.

Die folgenden Werkzeuge sind unter **Experte** erreichbar.

## Einen Krater bearbeiten

1. Datei öffnen oder auf die Ansicht ziehen. **Modell reparieren → Auffüllen → Bereich markieren** wählen. Über die Vertiefung malen und etwas unbeschädigte Oberfläche am Rand einbeziehen.
2. Weitere Striche ergänzen die Auswahl. **Bereich abziehen** schaltet auf Subtraktion um. Der Detailpinsel verwendet die feinere Pixelabtastung des Farbeditor-Pinsels. Beim Lasso auf der gewünschten Oberfläche beginnen. Die intelligente Auswahl verfolgt zusammenhängende Flächen ab dem Startdreieck, begrenzt durch geodätischen Abstand und Normalenwinkel.
3. **Navigieren** erlaubt Drehen, Zoomen und Verschieben. Türkis markiert den inneren Arbeitsbereich, Blau den Übergang und Gelb den fixierten Rand. Die Markierung gehört zu den Dreiecken der aktuellen Modellrevision. Gegenüberliegende Flächen und weitere Streben jeweils ausdrücklich auswählen.
4. **Vorschau** zeigt die neue Geometrie in den Modellfarben. **Vorher anzeigen** schaltet bei gleicher Kamera und Beleuchtung um. **Übernehmen** schreibt vollständige Vorher- und Nachherstände in die lokale Projektsicherung. **Vor Reparatur zurück** lädt die vorherige Geometrie mit beiden Farbständen. Der Browser benötigt Speicherplatz für die beiden Stände. Unter **Speichern** lässt sich ein Stand als Projektdatei ausgeben.
5. Meldet die Anpassung unzureichende Evidenz, eine kleinere, geometrisch zusammengehörige Schadstelle mit erkennbarem gesundem Umfeld markieren. Ein vollständig zerstörter Querschnitt kann mehrere plausible Sollformen haben.

Der bestehende geometrische MeshSplitter-Auswahlkern ist ebenfalls angebunden. Unter **Färben → Automatisch** eine Formstufe wählen und **Für Reparatur markieren** antippen. Der Reparaturbereich übernimmt die ausgewählten Face-IDs der aktuellen Modellrevision. Gerade bei Rohren kann so auch ein verdeckter Teil des Umfangs erfasst werden.

## Werkzeuge und Maße

| Werkzeug | Vorgesehene Änderung |
| --- | --- |
| Glättung | Kleine positive und negative Abweichungen zur lokalen Referenzfläche gedämpft korrigieren. |
| Auffüllen | Punkte unterhalb der geschätzten Sollfläche nach außen anheben. |
| Abtragen | Herausragende Punkte zur Sollfläche zurücknehmen. Richtungsbasierte Abstandsprüfung begrenzt den Abtrag. |
| Rekonstruktion | Innenfläche anhand gesunder Nachbargeometrie projizieren und geeignete innere Kanten neu vernetzen. |
| Gebogenes Rohr | Verlauf und wechselnde Radien aus gemessenen Querschnitten ableiten. Unzureichende Umfangsabdeckung, unstetige Abschnitte oder uneindeutige Form können die Vorschau verhindern. |
| Rohrmantel neu aufbauen (Vollumfang) | Mit **Rohrstreifen** längs über die sichtbare Rohrwand ziehen. Zwei Schnitte begrenzen den Bereich rund um das Rohr. Die Vorschau lässt die äußeren Kragen fest und baut dazwischen eine neue Wand aus gemessenen Querschnitten auf. Beide Farbstände müssen im Abschnitt jeweils einheitlich sein. |
| Ausgewählten Lochrand schließen | Eine einzige vollständig markierte, gerichtete Randkontur untersuchen und eine Ersatzfläche mit festem Anschluss vorschlagen. |

Im Expertenmodus liegen Radius in CSS-Bildpunkten, Stärke in Prozent sowie maximale Verschiebung, Zielkantenlänge und Dünnwand-Schwelle in Modelleinheiten. Bei STL und OBJ hängt die physische Einheit vom Import ab. Die Verschiebungsgrenze gilt pro bearbeitetem Bestandspunkt. Die Zielgröße steuert eine begrenzte lokale Verfeinerung. Kleine oder scharfe Merkmale und konservativ abgelehnte Kanten können andere Größen behalten.

## Geometrische Evidenz

Der Worker indiziert exakte Float32-Positionen innerhalb einer Importgruppe. Vertex-Inzidenzen und orientierte Kantennachbarn begrenzen die Auswahl. Ein räumlicher Baum über vollständige Dreiecksboxen beschleunigt Schnitt- und Abstandsfragen. Analyse und Auswahl lesen keine Farbwerte. Bei der Reparatur werden die aktuellen und die importierten Farben separat geprüft.

**Schäden untersuchen** analysiert die Auswahl oder, bei leerer Auswahl, die Modellgruppen. Es gibt getrennte Hinweise für offene oder regelmäßige Ränder, Rissspalten, positive und negative Krümmungsabweichungen, poröse Oberflächen, schlechte Dreiecksformen, ungleichmäßige Größen, nichtmannigfaltige Inzidenzen, Orientierung, Kreuzungen und nahe gegenüberliegende Flächen. Pro Klasse erscheinen Dreieckszahl, zusammenhängende Bereiche und Ausdehnung. Die globalen räumlichen Detailproben haben ein Arbeitsbudget. Der Bericht weist die tatsächlich geprüfte Anzahl aus. Eine geometrisch regelmäßige Öffnung kann konstruktiv gewollt sein. Die Hinweise sind keine automatische Genehmigung zum Lochverschluss.

Robuste lokale Anpassungen vergleichen Umgebungspunkte und Flächennormalen. Ebenen, Krümmungsverläufe, Kugel-, Zylinder- und Kegelmodelle werden nur bei hinreichender Stützung verwendet. Scharfe Kanten, fester Außenring, Farbgrenzen, Abstandsproben und Orientierung der betroffenen Dreiecke begrenzen den Eingriff. Bei offenen oder invertierten Schalen hängt das Vorzeichen von der lokalen Orientierung ab. Richtungsproben ergeben keine vollständige Wandstärkenmessung. Für die geometrische und gerätespezifische Abnahme siehe [Prüfbericht](RepairValidation.md).

Beim vollständigen Rohrmantel prüft der Formschutz das gemessene Querprofil jeder Station in mehreren Richtungen. Die Vorschau zeigt die größte dabei gemessene relative Änderung. Die Prüfgrenze von 2 % dient der Beta zur Ablehnung unsicherer Vorschläge. Eine konkrete Maßtoleranz für das eigene Modell muss separat bewertet werden.

## Einseitige Auswahl mit dem Füllpinsel (Beta R2)

Für einen Krater **Auffüllen** wählen und Boden plus ein Stück der umgebenden intakten Oberfläche markieren. Der gelbe Rand ist fixiert. Liegt der Kraterboden im gelben Streifen, die Markierung dort ergänzen. **Schäden untersuchen** erstellt den Befund. **Vorschau** zeigt die berechnete Form mit den Modellfarben, der Anzahl verschobener Punkte und der größten Verschiebung. **Vorher anzeigen** behält Kamera und Beleuchtung bei. Erst **Übernehmen** schreibt die Reparatur. Wenn die Geometrie keine begründete Änderung zulässt, erscheint der Grund unter der Vorschautaste und die Auswahl bleibt bearbeitbar.

Lässt sich über eine zusammenhängende Auswahl keine gemeinsame Sollfläche bestimmen, prüft der normale Füllpinsel einzelne örtliche Vertiefungen. Er verfolgt verbundene Flächen bis zur Schulter, schätzt die Krümmung aus zwei getrennten Ringen und prüft jeden Ring an den Messwerten des anderen. Die direkten Nachbarn des Kraterbodens müssen die lokale Vertiefung zusätzlich bestätigen. Nur gestützte Punkte im markierten Inneren oder Übergang dürfen sich heben. Ein gekrümmter Rohrabschnitt mit Anschluss kann daher einen kleinen lokalen Vorschlag ergeben, obwohl der Verlauf des gesamten Rohrs unbekannt ist. [Prüfung am Scheinwerferbügel](TrikeValidation.md)

## Breite Markierungen im Einfachmodus (R4)

Beim Streichen über ein gekrümmtes Teil verwendet der Pinsel die im Strich tatsächlich sichtbaren Dreiecke. Er verfolgt benachbarte Dreiecke auf derselben sichtbaren Seite und hält an scharfen Übergängen an. Eine quer zum Strich verlaufende Kraterwand kann dadurch auch weiter hinten im Strich zur Markierung gehören.

**Reparieren** prüft innerhalb der Markierung mehrere kleine Vertiefungen. Bei unregelmäßiger Vernetzung nutzt die Anpassung zusätzlich Querschnitte mit Stützpunkten auf beiden Seiten des Kraters. Die Rückmeldung nennt nach der Übernahme die größte tatsächliche Anhebung. Kann die Geometrie keine Änderung stützen, bleibt die Markierung erhalten.

## Bügel und gefaltete Krater im Einfachmodus (Beta R5)

**Markieren** wählen, über die beschädigte Stelle streichen und **Reparieren** drücken. Die türkis angezeigte Fläche umfasst auch bestätigte Kraterwände unter dem Strich. Die Empfindlichkeit bestimmt, wie deutlich sich eine Vertiefung von ihrer Umgebung abheben muss. Die Rückmeldung nennt bei einer Rekonstruktion die Zahl der aufgefüllten Stellen. **Rückgängig** stellt Geometrie und Farben aus der Sicherung wieder her.

Der Viewer schätzt die Rundung für jede Stelle aus den umliegenden Flächen. So kann er mehrere Krater an einem gebogenen oder breiter werdenden Bügel gemeinsam bearbeiten. Bei einem verdeckten, gefalteten Krater kann er dessen Wände und Boden durch eine neue zusammenhängende Fläche ersetzen. Das Ergebnis am Scheinwerferbügel ist mit verbleibenden Vertiefungen und der Messmethode dokumentiert. [Trike-Prüfung](TrikeValidation.md)

## Empfindlichkeit bis 200 % (Beta R6)

Im Einfachmodus den Bügel markieren, die **Empfindlichkeit** einstellen und **Reparieren** drücken. **100 %** bleibt die Standardeinstellung. Oberhalb davon prüft der Viewer zusätzliche Größen von Kraterschultern und kleinere zusammenhängende Vertiefungen. Die Sollhöhe leitet sich weiterhin von der Umgebung der einzelnen Stelle ab. An gesunden oder mehrdeutigen Flächen können mehrere Einstellungen dasselbe Ergebnis liefern. Falls die zusätzlichen Flächen bei der abschließenden Geometrieprüfung ausscheiden, prüft der Viewer die Markierung bei 100 % erneut und nennt die verwendete Einstellung bei der Übernahme.

## Detailpinsel und Gesamtmodell im Einfachmodus (Beta R7)

„Markieren“ aktiviert den Detailpinsel. Der sichtbare Strich hat 11,2 CSS-Pixel Radius. Derselbe Radius begrenzt die Pixeltreffer und die Prüfung verdeckter Kraterflächen. Ein zweiter Druck auf „Markieren“ schaltet zurück zur Navigation. Der Tastenzustand wird farblich und mit `aria-pressed` angezeigt. Im Expertenmenü können andere Auswahlwerkzeuge gewählt werden.

Ein gemeinsamer Regler von 0 bis 300 % steuert die manuelle und die automatische Reparatur. Beim Zeichnen legt er fest, wie stark sich zwei benachbarte, sichtbar getroffene Flächen gegeneinander neigen dürfen. Bei 100 % gilt der bisherige Winkel, bei 300 % folgt die Markierung auch steileren Flanken innerhalb des Detailstrichs. Beim Reparieren prüft eine höhere Einstellung zusätzlich flachere geschlossene Vertiefungen. Dafür müssen die Referenzbereiche um den Krater genügend übereinstimmen.

„Gesamtes Modell reparieren“ benötigt keine Markierung. Die Taste durchsucht die Objektgruppen in Originalauflösung nach Vertiefungen und sichert übernommene Füllungen zusammen in einem rückgängig machbaren Schritt. „Reparieren“ bearbeitet weiter nur die eigene Markierung.

## Verdeckte Kratertaschen im Gesamtmodell ab Beta R8

Datei öffnen, **Reparatur** öffnen und **Gesamtes Modell reparieren** drücken. Die Standardeinstellung beträgt 100 %. Der Regler bis 300 % lässt zusätzlich schwächere Vertiefungen zur Prüfung zu. Die Kamera kann beliebig stehen. Die Taste durchsucht auch die verdeckten Innenflächen. Sind eine blinde Tasche und die Rundung ihres Randes geometrisch belegt, ersetzt der Viewer die gefaltete Innenwand durch eine an den Rand angeschlossene Oberfläche. Eine gewöhnliche Mulde kann er weiterhin durch das Anheben einzelner Punkte füllen.

Der Abschluss nennt die tatsächlich rekonstruierten Taschen und angehobenen Punkte. Eine zusätzlich gemeldete Prüfgrenze bedeutet, dass für einzelne Kandidaten der Rechenaufwand zu groß war. Bereits bestätigte Reparaturen sind gesichert. **Rückgängig** stellt das Modell vor diesem Durchlauf wieder her. Mehrdeutige Öffnungen können sichtbar bleiben. [Beispiel am Trike](TrikeValidation.md)

## R9 · Werkzeugstärke bei markierter und automatischer Reparatur

Die vier Regler unter **Reparaturstärken** gelten für die Markierung und für das gesamte Modell. Die mit **Aus** beschriftete Nullstellung deaktiviert das jeweilige Werkzeug. Rechts nimmt die Wirkung von **Wenig** bis **Sehr grob** zu.

| Regler | Geometrische Wirkung |
|---|---|
| Glätten | Rundet örtlich belegte, unregelmäßige Spitzen, Kerben und raue Kanten. |
| Auffüllen | Hebt vorhandene Punkte einer Vertiefung zur geschätzten gesunden Fläche an. |
| Abtragen | Senkt einen belegten, über die gesunde Fläche hinausragenden Fehler. |
| Rekonstruktion | Erlaubt einen lokalen Neuaufbau. Je höher die Stärke, desto größer darf die Abweichung zwischen altem Netz und rekonstruierter Rundung sein. Die neue Haut muss vollständig an den ursprünglichen Rand passen. |

Auffüllen und Rekonstruktion sind anfangs voll aktiviert. Glätten und Abtragen lassen sich bei Bedarf zuschalten. Der separate Regler **Empfindlichkeit** steuert die Erkennung. Die vier Werkzeugstärken bestimmen die Bearbeitung einer gefundenen Stelle. Die Bestätigung im Einfachmodus nennt die tatsächlich angewandten Änderungen. **Rückgängig** holt den gesicherten Stand vor dem gesamten Durchlauf zurück.

## R10 · Suchumfang und zweite Rinnenflanke

**Gesamtes Modell reparieren** untersucht jede geladene Objektgruppe in Originalauflösung. Dafür kann die Auswahl leer sein. Auch mit einer vorhandenen Markierung läuft die Suche modellweit. Die Zahl der untersuchten Dreiecke bezieht sich auf diese erste Prüfung. Der Worker untersucht örtliche Verdachtsstellen genauer und kann in einem Durchgang mehrere Krater und Rinnen auf verschiedenen Bauteilen reparieren. Wo eine zuverlässige Form, Farbzuordnung oder ein freier Arbeitsraum fehlt, lässt er die Stelle aus. Die Meldung „Prüfgrenze“ weist auf begrenzte Detailsuchen hin. Für eine gezielte Reparatur innerhalb einer Markierung gibt es **Reparieren**.

R10 sucht im Umfeld einer bestätigten Kratertasche auch an der gegenüberliegenden Rinnenflanke eine eigene gekrümmte Außenfläche. Am vierfarbigen Trike genügt die Standardeinstellung. [Messwerte, Durchgang und Grenzen](TrikeValidation.md)

## R11 · Kleine Vertiefungen neben tiefen Falten

Für die automatische Suche **Reparatur** öffnen und **Gesamtes Modell reparieren** drücken. Eine Markierung ist dafür entbehrlich. Der Schalter prüft alle Objektgruppen unabhängig von der Kamera. Bei hoher Empfindlichkeit untersucht er auch flachere Stellen. Die Stärke **Rekonstruktion** muss für die zusätzlichen Flächen größer als null sein. In der Grundeinstellung ist sie aktiv.

Der Viewer prüft, ob die Rundung auf mehreren Seiten einer Mulde zusammenpasst und ob dahinter Material zum selben Bauteil gehört. Er lässt unsichere Stellen und erkennbare regelmäßige Vertiefungen aus. Der Hinweis auf eine Prüfgrenze bedeutet, dass die Feinauswertung begrenzt war. Die Zählung untersuchter Dreiecke bezieht sich auf den Suchlauf. Sie sagt nichts darüber aus, wie viele Vertiefungen vollständig verschwunden sind. Mit **Rückgängig** lässt sich der gesicherte Zustand zurückholen.

## Intelligente Tiefenreparatur · R12 im Entwicklungszweig

Im einfachen Reparaturmenü steht der Modus neben der voreingestellten **Standard-Reparatur**. Für das ganze Modell **Intelligente Tiefenreparatur** wählen und **Gesamtes Modell reparieren** drücken. Es ist keine Markierung nötig. Die Grundreparatur verwendet dabei Auffüllen und Rekonstruktion mit 100 %, Glätten und Abtragen mit 0 %. Die Reparaturstärke von 5 bis 100 % regelt den zusätzlichen radialen Hub. Die Empfindlichkeit beeinflusst die Erkennung. Die vier einzelnen Regler bleiben im Standardmodus verfügbar.

Für eine lokale Bearbeitung mit **Markieren** den Detailpinsel verwenden und **Reparieren** drücken. Hier greift nur die Tiefenreparatur innerhalb der Markierung. Ist die Kontur nicht belastbar, bleiben Auswahl und Modell erhalten. Der aufklappbare Bericht trennt erkannte und gesicherte Abschnitte, veränderte Punkte, neu vernetzte Dreiecke, maximalen Hub, Prüfstopps und Laufzeiten. Mehrere Stopps können dieselbe Öffnung betreffen. Nach erfolgreicher Übernahme führt **Rückgängig** zum gesicherten Ausgangsmodell.

Das Verfahren hebt belegte Vertiefungen einer vorhandenen Wand an. Offene Ränder, Verzweigungen und unklare Rückwände können die Verfolgung stoppen. Eine wiederhergestellte ursprüngliche Form ist nicht garantiert.

## V2.14 Beta R12b · Teilbögen im Tiefenmodus

„Intelligente Tiefenreparatur“ einschalten und „Gesamtes Modell reparieren“ drücken. Eine Markierung ist hierfür unnötig. „Markieren“ und „Reparieren“ beschränken den Eingriff weiterhin auf ausgewählte Flächen. Der Standardmodus bleibt voreingestellt.

Die Angabe „davon auf … Teilbögen“ im Bericht zählt zusätzliche Punktbewegungen innerhalb der Gesamtsumme des Tiefenmodus. Ein Teilbogen ist ein geprüfter Bereich an einem Rohrübergang. Mehrere Teilbögen können am selben Bauteil liegen. Weder diese Zahl noch die Prüfstopps an möglichen Öffnungen geben die Zahl geschlossener Löcher an. [Grenzen am Referenzmodell](TrikeValidation.md).

## R12c · Ohne Markierung

Unter **Reparatur** die **Intelligente Tiefenreparatur** wählen und **Gesamtes Modell reparieren** drücken. Die Messreihe verwendet 300 % Empfindlichkeit und 100 % Tiefenstärke. Die zusätzliche Suche beginnt automatisch nach der Rohrprüfung. Im Bericht stehen untersuchte Randvarianten, übernommene Mulden und die Zahl der ersetzten und neuen Dreiecke getrennt. Mit **Rückgängig** lässt sich der gesicherte Ausgangsstand laden.

Ein sichtbarer dunkler Fleck kann auch zu einem seitlichen Durchgang gehören. Unklare Stellen bleiben bestehen. Die automatische Suche hat feste Arbeitsgrenzen. Der markierte Modus und die Standardreparatur bleiben auf dem Funktionsstand von R12b.

## R13 · Flächen und Kanten ohne Markierung

Im einfachen Menü **Reparatur → Intelligente Tiefenreparatur → Gesamtes Modell reparieren** wählen. Die Empfindlichkeit beeinflusst, welche Unregelmäßigkeiten geprüft werden. Die Reparaturstärke steuert die Annäherung an die geschätzte Form. Der Haken **Beulen am gesamten Modell abtragen** ist im Tiefenmodus anfangs gesetzt. Wer nur auffüllen möchte, nimmt den Haken heraus. Die Anwendung zeigt den Prüfbericht und nach erfolgreicher Sicherung **Rückgängig** an.

Die Suche umfasst alle Objektgruppen. Aufwendige Prüfungen sind begrenzt. Die Automatik kann kleine unregelmäßige Krater in ebenen und allmählich gekrümmten Flächen, unregelmäßige Beulen und Ausbrüche an geraden konvexen Kanten bearbeiten. Für die Kante braucht sie zwei ebene Flanken und erhaltene Abschnitte auf beiden Seiten des Schadens. Gewollte Reliefs können wie Schäden aussehen. Bei unklarer Form, offener Rückseite, möglichem Kontakt oder geschützter Farbe bleibt der Vorschlag aus. Eine sichere Unterscheidung jeder beabsichtigten Vertiefung ist aus dem Dreiecksnetz allein unmöglich.

Die manuelle Tiefenreparatur bleibt auf die markierte Rohrfläche beschränkt. Der Standardmodus bleibt voreingestellt. Offene Ränder und konstruktive Durchgänge sind kein Ziel dieser neuen Flächenrekonstruktion.

## R14 · Zusammenhängende Mulden ohne Markierung

Im einfachen Menü unter Reparatur den Modus „Intelligente Tiefenreparatur“ wählen und „Gesamtes Modell reparieren“ drücken. Die Empfindlichkeit beeinflusst die Erkennung. Die Stärke begrenzt den Eingriff. Der Schalter für Beulen betrifft den Abtrag. Die zusätzliche Auffüllung arbeitet ohne Abtrag. Markieren, Standardmodus und manuelle Rohrbearbeitung bleiben unverändert.

Um eine Vertiefung zu erkennen, prüft die Suche, wie weit eine von außen angesetzte Kugel bei verschiedenen Neigungen mit den beiden Nachbarringen kollidieren würde. Mehrere Schwellwerte fassen benachbarte Punkte zusammen. Nur eine topologische Scheibe mit einer einfachen projizierten Randkontur kann weiterkommen. Drei umlaufende Messringe auf der angrenzenden Fläche liefern je 20 Richtungen. Gegenüberliegende Messungen, getrennte Winkelgruppen und robuste quadratische Anpassungen müssen zusammenpassen. Die konservativste Schätzung samt Fehlerreserve begrenzt die Füllhöhe.

Der Ansatz benötigt keine feste Rohrachse. Er setzt eine lokal als Höhenfeld beschreibbare Außenkontur voraus. Rückfaltungen, ein fehlender oder zweifelhafter Boden sowie geschützte Nachbarflächen können eine Füllung verhindern. Auch eine regelmäßig abgesenkte Fläche mit der Krümmung der Umgebung kann ein Gestaltungselement sein. Eine eindeutige Erkennung der gestalterischen Absicht aus dem Netz ist nicht möglich.

## R15 · Enge Öffnungen mit nachgewiesenem Boden

In „Intelligente Tiefenreparatur“ sucht „Gesamtes Modell reparieren“ ohne Markierung zusätzlich nach tiefen, innen gefalteten Taschen. Der Regler für Empfindlichkeit beeinflusst die Auswahl der Startkanten. Die Stärke begrenzt zusammen mit dem zulässigen Hub die Tiefe einer vollständigen Füllung. Reicht der Hub nicht aus, entfällt dieser Verschluss. Der markierte Detailpinsel und der separate Verschluss ausgewählter offener Lochränder behalten ihre bisherige Funktion.

1. An abrupten Knicken wächst die Nachbarschaft nach kürzester Weglänge entlang ursprünglicher Kanten. Pro Start höchstens 48 abgearbeitete Punkte. Unvollständige Fächer, verzweigte Grenzen und isolierte Nachbarbauteile genügen nicht.
2. Ein Kandidat benötigt eine zusammenhängende Scheibe mit einer gerichteten Randkurve aus 3 bis 14 Kanten. Die Öffnung muss kompakt sein. Die Wand muss sich nach innen zurückfalten, der Boden unterschiedlich tief liegen und durch Material gestützt sein. Flache regelmäßige Bohrungsböden werden gesondert geprüft.
3. Flache Randdreiecke größerer Mündungen bleiben wenn möglich erhalten. Die verbleibende Scheibe durchläuft die Formprüfung erneut. Die Automatik verwendet die Normalen direkt an den aktuellen Anschlusskanten und begrenzt die Abweichung von der lokalen Randebene.
4. Farbgrenzen, nicht nachgewiesene Rückwände, gefährdete Stützflächen, belegte Freiräume, zu große Knicke oder Kontakte verhindern die Übernahme. Hinweise zur [Neuvernetzung](Remeshing.md).

Die Suche ist geometrisch und begrenzt. Ein konstruktiv gewollter Sackraum kann wie ein Schaden aussehen. Die Stufe erkennt keine allgemeine Konstruktionsabsicht. Offene Ränder ohne nachgewiesenen Boden, Durchgänge und größere verzweigte Hohlräume werden hier nicht pauschal verschlossen.

## R16 · 15.12.2026 · Kratergröße begrenzen

Unter „Reparatur“ den Modus „Intelligente Tiefenreparatur“ wählen und „Kratergröße begrenzen“ einschalten. Mit „Von“ und „Bis“ lassen sich 0,00 bis 1,00 mm in Schritten von 0,01 mm einstellen. Plus und Minus erlauben einzelne Schritte. Wird eine Grenze über die andere bewegt, folgt die zweite bis zum selben Wert. Bei STL und OBJ die tatsächliche Dateieinheit für den Filter wählen.

„Gesamtes Modell reparieren“ führt die bisherige Suche und alle Schutzprüfungen aus. Der Filter begrenzt ausschließlich das abschließende Verschließen tiefer Krater mit nachgewiesenem Boden aus R15. Er misst die längste direkte Verbindung zwischen zwei Punkten des endgültigen Öffnungsrandes. Beide Grenzen sind eingeschlossen. Ein Bereich von 0,00 bis 0,00 mm lässt alle echten Kraterverschlüsse aus. Abschalten stellt die bisherige Automatik ohne zusätzliche Größenbegrenzung wieder her.

Andere Schritte wie das Anheben flacher Mulden, die Rinnenreparatur und die separate Behandlung offener Netzränder laufen nach ihren bisherigen Regeln. Der Bereich gilt auch nicht für die manuelle Markierung. Eine größere Obergrenze erhöht weder die Erkennungsempfindlichkeit noch den erlaubten Hub. Für den direkten Vergleich vor dem nächsten Versuch „Rückgängig“ wählen oder das Original erneut öffnen.

## R17 · Rinnen und Risse nach Breite auswählen

Beide Filter sind zunächst aus. „Von“ und „Bis“ gelten einschließlich der Grenzen. Die Tasten ändern den Wert um 0,01 mm bis maximal 1,00 mm. Wenn die Datei keine eindeutige Einheit liefert, diese für den aktiven Filter angeben.

* Unter „Intelligente Tiefenreparatur“ die „Rinnenbreite begrenzen“ und „Gesamtes Modell reparieren“ wählen. Es zählt die geschätzte lokale Querbreite der Vertiefung. Eine zusammen rekonstruierte Tasche und ihre Flanken bleiben eine Einheit. Die übrigen Arbeitsschritte, der separate Kraterfilter und die manuelle Markierung bleiben unabhängig.
* „Offene Risse prüfen …“ führt aus der einfachen Ansicht zu den Reparaturmöglichkeiten im Expertenmodus. „Offene Risse schließen“ und „Rissbreite begrenzen“ einschalten. „Modell prüfen“ wählen, violette Markierungen kontrollieren und nur gewünschte Reparaturarten mit „Jetzt reparieren“ bestätigen. Auch ein konstruktiver Schlitz kann die Kriterien erfüllen.

Bei einem annähernd ebenen, vierkantigen Riss zählt die längere der beiden kurzen Kanten. Beide Längskanten müssen mindestens fünfmal so lang sein. Die Grenze von 2 % Modellspannweite bleibt bestehen. Damit 1 mm überhaupt möglich ist, steigt die maximale Länge bei ausdrücklich eingeschaltetem Breitenfilter von 3 auf 6 mm. Unter 250 mm Modellspannweite liegt die mögliche Breite deshalb unter 1 mm. Ohne Filter gelten die bisherigen Grenzen. Stark gekrümmte, verzweigte und längere offene Risse bleiben außerhalb dieses Werkzeugs.

## R18 · Füllhöhe für Restmulden

Im einfachen Menü unter „Intelligente Tiefenreparatur“ wirkt der neue Regler auf „Gesamtes Modell reparieren“. Bei 0 % bleibt die bisherige Reparatur aktiv. In Schritten von fünf Prozent lässt sich die zusätzliche Füllung bis zur geschätzten Rundung anheben. 100 % bezieht sich auf das geometrisch geprüfte Ziel der jeweiligen Mulde. Eine kleine Reserve berücksichtigt den unebenen Rand. Die Reparaturstärke begrenzt den Hub. Die Kratergröße grenzt auch diese Mündungen ein. Für Risse und Rinnen gelten weiterhin die jeweiligen Breitenregeln.

Zum Vergleichen vor jedem neuen Lauf „Rückgängig“ verwenden oder dieselbe Originaldatei neu öffnen. Bei geringer Füllhöhe kann die neue Fläche die gefaltete Innenwand schneiden oder am Anschluss zu steil werden. Dann lässt der Viewer die betreffende Mulde aus. Bei fehlendem Boden oder unklarer Gegenwand bleibt die Stelle ebenfalls unverändert. Im Bericht steht, wie viele zusätzliche Mulden freigegeben wurden. Standardmodus und markierte Reparatur behalten ihre bisherigen Einstellungen.

## R19 · Füllhöhe an schrägen Rändern

Für die tiefen Restmulden am Referenzbügel die Originaldatei öffnen, „Intelligente Tiefenreparatur“ wählen und Empfindlichkeit auf 300 %, Reparaturstärke und „Füllhöhe für Restmulden“ auf 100 % stellen. Die Größenbegrenzung für Krater blieb im Test aus. Einmal „Gesamtes Modell reparieren“ drücken. Bei 75 % ließ die Prüfung die neue Tasche am Bügel aus. Ein höherer Wert kann eine andere Zahl von Mulden freigeben. Die Höhe ist relativ zur geschätzten Form und kein Materialauftrag in Millimetern.

Der Viewer kann jetzt einzelne tiefe Taschen mit punktförmigem Kontakt zur Nachbarwand getrennt verfolgen. An schrägen Rändern behält er mehr von der Ausgangsform. Echte Durchgänge, ungeklärte Wandverläufe und unzulässige Teilhöhen bleiben ausgespart. Für einen Vergleich zum Ausgangsstand zurückkehren. [Messwerte und Grenzen](TrikeValidation.md)

## R20 · Ohne Markierung am Rand einer Vertiefung auffüllen

Das Original öffnen und „Intelligente Tiefenreparatur“ wählen. Für den geprüften Lauf Empfindlichkeit auf 300 %, Reparaturstärke und Füllhöhe für Restmulden auf 100 % setzen. Auffüllen und Rekonstruktion stehen auf 100 %, Glättung und Abtragen auf 0 %. Größenfilter bleiben aus. Einmal „Gesamtes Modell reparieren“ drücken. Für einen zweiten Vergleich zuerst „Rückgängig“ verwenden.

R20 kann eine eingedrückte Flanke anheben, selbst wenn ein Verschluss der ganzen Vertiefung einen Luftweg gefährden würde. Bei aktivem Kraterfilter zählt hier die größte Entfernung zweier Punkte am festen Rand. Eine Füllhöhe von 0 % lässt die Zusatzkorrektur aus. Die Standardreparatur und „Markieren“ bleiben unverändert. [Trike-Vergleich](TrikeValidation.md)

## R21 · Außenkontur rekonstruieren

In der einfachen Reparatur den Modus „Außenkontur rekonstruieren“ wählen und „Gesamtes Modell reparieren“ drücken. Alternativ zuerst „Markieren“ verwenden, die türkise Auswahl von allen Seiten prüfen und „Reparieren“ drücken. „Rückgängig“ stellt den vorherigen Stand wieder her. Standard bleibt voreingestellt. Der Tiefenmodus mit einzeln einstellbaren Größenfiltern bleibt separat verfügbar.

Im Konturmodus gibt es nur die Reparaturstärke von 5 bis 100 %. Sie steuert den Anteil der Formkorrektur. Die Grundreparatur bleibt aktiv. Bei einer niedrigen Stufe können ganze Reparaturstellen wegfallen oder andere Stellen freigegeben werden. 50 % bedeutet daher weder halbes Volumen noch halb so viele Änderungen. Die Automatik verwendet die hohe Suchstufe, lässt alle Größen zu und erlaubt das Absenken belegter Spitzen. Begrenzungen aus dem Tiefenmodus wirken hier nicht. Bei der Gesamtmodellreparatur ist die zusätzliche Füllhöhe freigegeben. Der Detailpinsel benutzt dieselbe Konturprüfung auf der sichtbaren Markierung einschließlich eventuell ergänzter Profilrückseiten. Die zusätzlichen Suchschritte für tiefe Krater im Gesamtmodell laufen nur über den Gesamtmodellknopf.

Die Kontur wird aus lokalen Querschnitten und den Abweichungen zur unbeschädigten Umgebung geschätzt. Mittelachse, Querschnitt und Radius können sich ändern. Die Schnitte haben innerhalb eines Abschnitts eine gemeinsame Achsrichtung mit wandernden Mittelpunkten. Starke Knicke können die Verfolgung beenden. Im Übergangsbereich untersucht die Automatik auch unregelmäßige Nachbarschaften. Wiederkehrende Formdetails, Wände und Durchgänge lassen sich anhand einer einzelnen Netzdatei nicht immer sicher von Schäden unterscheiden. Eine Ablehnung oder eine erreichte Prüfgrenze kann sichtbare Mulden zurücklassen.

## R22 · Vollkörper ohne Markierung

In „Reparatur“ die Methode „Außenkontur rekonstruieren“ wählen und „Gesamtes Modell reparieren“ drücken. Die Automatik prüft alle Objektgruppen. Für jeden erkannten Bereich gelten eigene Prüfgrenzen. Geeignete stark poröse Abschnitte ersetzt sie durch einen geschlossenen Mantel. Kleine innere Kanäle können verschwinden. Bei technischen Bohrungen den ursprünglichen Stand behalten und das Ergebnis vor dem Export prüfen. „Rückgängig“ stellt den Vorherstand wieder her.

Der einzige Regler bestimmt, wie stark die Außenkontur der einzelnen Schnitte über den Umfang und entlang der Achse geglättet wird. Die freigegebene Füllung ist auch bei geringer Stärke vollständig vorgesehen. 100 % ist die Voreinstellung. Das manuelle Markieren bleibt beim bisherigen Verfahren. Die Standard-Reparatur bleibt die vorausgewählte Methode.

Der Viewer ändert das Netz. Die tatsächliche Fülldichte beim Drucken legt der Slicer fest. Der Prüfbericht zählt nur tatsächlich übernommene Abschnitte als Vollkörper. Die Meldung bezieht sich auf diese Abschnitte. Sie bescheinigt weder eine vollständig glatte Oberfläche an Verzweigungen noch die Druckbarkeit des Gesamtmodells.

## R22a · Nachmessung an einer Falte

Nur „Außenkontur rekonstruieren“ über „Gesamtes Modell reparieren“. Scheitern alle Anschlussversuche an zu geringer Porosität und traf genau eine Suchstation eine winzige separate positive Kontur, kann eine zweite Messung folgen. Die Kontur darf höchstens zwölf Schnittpunkte haben und muss weniger als 0,005 % der Hauptfläche sowie weniger als 12 % des Radius in der Ausdehnung erreichen. In einem Band von ±0,005 Radien müssen sich reziproke Kanten bis zum Hauptrand verfolgen lassen. Auf beiden Seiten sind normale Profile mit passenden Mittelpunkten und Radien erforderlich.

Das ursprüngliche Profil bleibt abgelehnt. Am gleichen Startdreieck wird die Achse mit 768 statt 1.152 Nachbarflächen neu bestimmt. Die komplette Profilfolge, beide Anschlüsse, Kollisions-, Topologie- und Farbschutz werden erneut geprüft. Die betroffenen Flächen der kleinen Kontur müssen zum Ersatz gehören. Höchstens ein zweiter Versuch pro Kandidat und vier je Gruppe nach der regulären Suche, innerhalb ihres Arbeitsbudgets. Keine neue Einstellung.

## R23 · Breite Anschlüsse

„Außenkontur rekonstruieren“ und „Gesamtes Modell reparieren“ untersuchen alle Objektgruppen. Die bisherige Suche nach passenden Ebenen, gekrümmten Flächen, Profilen und Kanten bleibt aktiv. Der Vollkörperaufbau verlangt eine belegte Profilfolge mit sicheren Enden. Erst danach kann R23 an beiden Enden flache Vertiefungen an einer Verbreiterung ausgleichen. Die vorhandene Reparaturstärke steuert den zusätzlichen Hub. Es gibt keine neue Einstellung.

Der lokale Maßstab ist der gemessene Profilradius. An den Enden wird die zusammenhängende Umgebung bis sechs Radien Länge und 3,7 Radien seitlichem Abstand verfolgt. Eine Querschnittsschicht von einem halben Radius muss zwei Punkte im Querabstand von mehr als 2,65 Radien enthalten. Der Hals und die unmittelbare Naht bleiben fixiert. Die Prüfung ist eine Heuristik. Eine abknickende Strebe, ein Relief oder eine bewusst konkave Form können ebenfalls wie ein Anschluss aussehen.

Aus geschlossenen Dreiecksfächern ergibt sich der signierte Abstand der Nachbarpunkte längs der lokalen Normalen. Fünf gleichzeitige Ausgleichsschritte verteilen nur den positiven Anteil. Höchstens 18 % der kürzesten anliegenden Kante und 5 % des Profilradius je Punkt insgesamt, zusätzlich begrenzt durch die maximale Verschiebung. Die äußere Prüfung sucht Gegenwände im lokalen Netz. Die innere prüft nahe Rückflächen. Die gemeinsame Kontrolle der Float32-Ziele prüft Abstand, Winkel und Überlappungen. Schmale, umschlagende oder verdeckte Stellen können zurückbleiben. Diese Stufe erzeugt keine Dreiecke und verschließt keine offene Randkontur.

Bei manueller Markierung, Standardreparatur oder fehlendem Vollkörper entfällt der neue Schritt. Eine allgemeine Erkennung der gestalterischen Absicht oder der ursprünglichen CAD-Kontur ist daraus nicht ableitbar.

## R24 · Freie Außenkonturen

**Bedienung.** Wähle „Außenkontur rekonstruieren“ und „Gesamtes Modell reparieren“. Die Stärke steuert den Zielhub in der Mulde. Für den Vergleich mit den Messungen 100 % verwenden. Der Modus läuft ohne Markierung, auch an Objekten, an denen kein Rohr erkannt wird. Der Bericht zählt zusätzliche Freiformfüllungen im gesamten Modell. Die Stelle eines Treffers lässt sich aus dieser Zahl nicht ablesen.

Die Form ergibt sich aus der lokalen Umgebung. Der Worker sucht geschlossene Ränder an mehreren Winkelgrenzen, prüft den Verlauf der Flanken und leitet die Höhe in der Mitte aus den äußeren Tangenten ab. Damit können z. B. auch leicht gebogene, ovale oder ebene Stellen bearbeitet werden. Der feste Rand behält seine Punkte. Ein kleines, dichtes Dreiecksnetz ersetzt die eingesunkene Innenfläche. Bestätigte Vollkörperprofile und die Anschlussbearbeitung aus R22 und R23 bleiben eigene Verfahren.

**Grenzen.** Geeignet für kompakte, unregelmäßige Vertiefungen mit geschlossener Oberfläche und eindeutigem Rand. Es gibt keine Garantie für beliebige Formen oder die Erkennung der gestalterischen Absicht. Tiefe offene Kanäle, regelmäßige Sitze, scharfe Grate, mehrdeutige Bereiche, fehlende Gegenwände und Farbübergänge können die Füllung verhindern. Abbruchgrenzen gelten pro Rechenschritt. „Gesamtes Modell“ bezeichnet den Suchbereich. Für offene Netzkanten bleibt die gesonderte Prüfung zuständig.

## R25 · Kleine Dellen an die Außenkontur anpassen

„Außenkontur rekonstruieren“ und „Gesamtes Modell reparieren“ verwenden zusätzlich eine virtuelle Kugel und eine lokale Glättung. Eine Markierung entfällt. Der Stärkeregler begrenzt die Anhebung. Der Prüfbericht zählt zusätzlich angehobene Netzpunkte getrennt von tiefen Mulden. Eine Delle kann viele Punkte haben. Der neue Durchgang greift ausschließlich bei ausreichender geometrischer und farblicher Absicherung und ändert die Vernetzung nicht. [Verfahren und Grenzen](R25-Contour.md)

## R26 · Tiefe Taschen am Anschluss

Im Modus **Außenkontur rekonstruieren** die Stärke wählen und **Gesamtes Modell reparieren** drücken. Die Suche läuft ohne Markierung, ohne Kameradaten und ohne zusätzlichen Schalter. Der Bericht weist geschlossene Taschen am Anschluss separat aus. Vor einem Vergleich beider Versionen jeweils dasselbe Ausgangsmodell öffnen.

Eine enge Mündung kann sich unter der Oberfläche seitlich erweitern. Der Worker sucht solche Taschen an bestätigten breiten Anschlüssen und schätzt die Rundung aus den äußeren Dreiecken am festen Rand. Eine unklare Rückwand, eine zweite Öffnung, ein Konflikt mit einer geschützten Fläche oder eine nicht belegbare Form lässt die Stelle unverändert. Die Stärke begrenzt die zulässige Tiefe. Eine hohe Einstellung erzwingt keinen Verschluss. Die Zusatzsuche erfasst keine beliebigen offenen Netze oder sämtliche Freiformflächen.
