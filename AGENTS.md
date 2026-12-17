# AGENTS.md
Zentraler Universal 3D Viewer. Originalauflösung erhalten. STL, 3MF, GLB, OBJ lokal einlesen; keine Modelldateien, Zugangsdaten oder Uploads ins öffentliche Repository. Mobile Bedienung, Drag-and-drop, scrollbare Bereiche ohne Textüberlappung. Vor Veröffentlichung Importtests, GPU-Picking, Schnitt, Gruppen und Cache-Update prüfen. Bei komplexen Änderungen Codex/Claude um unabhängigen Review bitten. Status in Docs/PhaseLog.md dokumentieren.


## UI-Regel
Der 3D-Viewer bleibt während der Werkzeugbedienung sichtbar. Werkzeug-Dock unabhängig scrollbar und einklappbar, keine unbeschränkt über dem Viewer wachsenden Menüs. Mobile Touch-Ziele und frei zugängliche Auswahl-Schnellaktionen erhalten. Sichtbarkeitswerkzeuge niemals mit Geometrielöschung verwechseln.

## Sichtschutz und Gesten
Bei aktivem Schnitt dürfen nur aktuell sichtbare, vollständig auf der erhaltenen Seite liegende Dreiecke farblich geändert werden. Dies gilt für Pinsel, Radierer, manuelle Flächenübernahme und Undo/Redo. Der vollständige Export bleibt unabhängig von der Darstellung. Bei Malwerkzeugen beginnt eine Hintergrundgeste immer als Navigation und darf nicht unterwegs zum Malen wechseln.

## Stabile Bedienelemente
Numerische Werte und Statusmeldungen dürfen durch wechselnde Zeichenanzahl, Dezimalkomma oder Vorzeichen keine Bedienelemente in andere Zeilen verschieben. Feste Grid-Spalten und Wertfelder, tabellarische Ziffern und getrennte Scrollbereiche verwenden; bei unterschiedlichen Fenstergrößen responsiv prüfen. Direkte 3D-Griffe während einer Ziehgeste stabil halten.

## Farbauftrag
Markierung ist Vorschau, erfolgreiche Farbübernahme muss tatsächliche RGB-Daten und Grafikpuffer ändern. Bei null Änderungen begründen und Auswahl erhalten. Status im festen Viewerbereich sichtbar halten. Farb-/Schnittschutz niemals zur Fehlerumgehung abschalten.

## Sichtbarkeitsprüfung auf Retina
Kein starres Gesamtpixellimit für die verpflichtende Sichtprüfung. GPU-Readback blockweise mit fester Speichergrenze; keine Qualitätsreduktion oder Umgehung des Schnittschutzes.

## Automatisches Färben
Hover-Vorschau strikt von echten Modellfarben trennen. Mausrad-Stufen müssen nachvollziehbar sein, Klick übernimmt die vollständige freigegebene Formauswahl einschließlich kameraverdeckter Rückseiten, solange kein expliziter Sichtschutz aktiv ist. Bei Schnitt, Ausblendung, Farbfilter oder aktiviertem „nur sichtbare Flächen“-Modus ist ein aktueller Sichtnachweis zwingend. Kamerawechsel erhält die Auswahlidentität; veralteter Sichtnachweis darf nicht benutzt werden.

## Auswahl und Kameranavigation
Kamerabewegung darf eine bestehende automatische Auswahl nicht löschen. Auswahlidentität von Sichtbarkeitsnachweis trennen; vor Farbcommit bei aktivem Sichtschutz aktuelle Sichtbarkeit und Schnittschutz neu prüfen. Navigation darf nicht als Farb-Tap gewertet werden.

## Geometriegebundene Auswahl
Auswahl darf nicht auf den ursprünglichen sichtbaren Kameraausschnitt reduziert werden. Vollständigen erkannten Formbereich erhalten und im normalen Smart-Modus vollständig übernehmen. Sichtbarkeit nur bei explizit aktivem Sichtschutz als harte Farbänderungsgrenze prüfen. Restflächenbereinigung muss denselben Geltungsbereich einhalten. Touch-Navigation und Farbcommit ausdrücklich trennen.

## Farbinvariante Formauswahl
Standard-Smart-Auswahl ausschließlich geometrisch. RGB darf weder Kandidaten, Reihenfolge, Startstufe noch Hover-Wiederverwendung beeinflussen. Farbgrenzen nur in ausdrücklich gewähltem Farbmodus. Expliziten Farbschutz beim Farbcommit weiterhin erzwingen.

## MeshSplitter-Auswahlkern
Beta- und stabile Hauptversion getrennt halten, bis tatsächlicher Geräte-/Modelltest bestanden ist. Originalgeometrie und RGB-Freiheit der Standardformauswahl garantieren; keine tolerante Verschweißung ohne Topologiebeleg. Vergleich auf identischen Startdreiecken per Face-ID-IoU; keine privaten Meshes/Startkoordinaten veröffentlichen.

## Mehrfinger-Navigation
Zwei Touch-Kontakte auf dem Viewer haben Vorrang vor Pinsel und Radierer, unabhängig von Modelltreffern. Ein laufender Strich wird ohne Farbcommit verworfen; bereits erfasste Kontakte werden mit ihren aktuellen Koordinaten an die Kamerasteuerung übergeben. Bis alle Kontakte losgelassen sind, beginnt kein neuer Farbstrich. Hintergrundnavigation bleibt unverändert. Dritter Kontakt darf keine ungewollte Einfingerrotation auslösen. Pointercancel und lostpointercapture müssen Eingabezustände freigeben. Türkise Formauswahl bei Navigation erhalten.


## Dateidialog und Touch-Trefflächen
Datei-Eingabefelder sind vollständig aus Layout und Hit-Testing entfernt (`hidden`, `display:none`, `pointer-events:none`). Jede Dateiauswahl hat genau einen sichtbaren nativen Button; nur dessen synchroner Click ruft das zugehörige Input auf. Keine transparenten Datei-Inputs oder umschließenden Labels über Werkzeugen, keine globalen Touch-/Click-Weiterleitungen. Deaktivierungszustand sichtbar am Button spiegeln. Mobile Toolbar und Werkzeug-Dock müssen unabhängig scrollbar bleiben; prüfen, dass alle benachbarten Buttons ihren eigenen Trefferbereich behalten.


## Lokaler Kameradrehpunkt
Beim Beginn einer Orbit-Geste nach Zoom/Verschieben den Fokus auf den sichtbaren Bereich nahe der Bildschirmmitte setzen (Schnitt/Filter/ausgeblendete Dreiecke respektieren). Re-Ankern muss Kamera-Translation, Perspektivabbildung und orthografischen Maßstab vor der ersten Rotation erhalten. Bei leerem Bildzentrum auf der bisherigen Tiefenebene am Bildschirmzentrum drehen. Kein GPU-Readback pro Bewegungsereignis, nur einmal je Orbit-Geste. Einpassen setzt Fokus zurück. A/B-Kamera speichert auch Fokus und Orthomaßstab.


## Geometrische Randvervollständigung
Vor dem Farbcommit darf der Geometrie-Worker konservative, zusammenhängende Randergänzungen als zusätzliche Vorschaukandidaten liefern. Originalkandidaten bleiben erhalten; nahe, aber nicht identische natürliche Formstufen nicht pauschal zusammenfassen. Kein RGB als Eingang, keine Geometrieänderung, nur eindeutige Originalkantennachbarschaft. Flächen-, Dreiecks-, Arbeits- und Randkontaktlimits; keine Teilübernahme unvollständig untersuchter Restkomponenten. Stärkere Erweiterung nur als auswählbare Vorschau. Schnitt-/Hidden-Masken und bestehender Commit-Schutz bleiben zwingend. Semantische Bauteilgrenzen bei nahtloser Geometrie nicht garantieren.


## Kontinuierlicher Pinsel – lückenfreier Farbauftrag
Die zusammenhängende Auswertung darf nur tatsächlich im Strich-Pixelbereich erfasste, je Abdruck farblich zulässige und kantenverbundene Dreiecke vereinigen. Optionale, standardmäßig aktivierte Kleinstfleckenbereinigung nur innerhalb derselben sichtbaren Strichfläche, mit vollständig durch Zielfarbe umschlossener kleiner Restkomponente, begrenzter Fläche/Dreieckszahl und maximal 45° Kantenschutz. Die separate Option erlaubt solche Kleinstflecken trotz Ausgangsfarbbegrenzung; explizite Farb-/Flächenlocks, Schnitt-/Sichtschutz und Undo bleiben zwingend. Keine pauschale Übermalung von nicht sichtbaren oder nicht rastererfassten Flächen. Radierer behält Importfarben-Logik.


## Werkzeugübergreifende Kleinstrestflächen
Einfarbige Smart-, Geometrie-, Flächenpinsel- und Farbbereichsübernahme nutzen denselben lokalen, vollständig umschlossenen Restflächenkern; auch gemischte Vertexfarben können eine Restkomponente bilden. Erneutes Überstreichen/Auswählen bereits zielfarbiger Flächen muss kleine angrenzende Lücken prüfen dürfen. Opt-out, begrenzte Komponentengröße, Originalkantenschutz und explizite Locks gelten; Flächenpinsel-Ergänzungen bleiben innerhalb Radius und sichtbarer Fläche. Einzeldreieck, globaler Farbersatz, Radierer und mehrfarbige Foto-/Korrekturvorschläge nicht stillschweigend erweitern. Kontinuierlicher Pinsel darf ohne expliziten Sichtschutz intern höher aufgelöste GPU-IDs lesen, unter festen Speicher-/Arbeitsgrenzen und mit Wiederherstellung der normalen Ansicht; kein geometrisch unbelegtes Malen auf verdeckte Dreiecke.


## Export darf Farbstand nicht unnötig blockieren
Bei exakt identischen Eckpunkten nach Indexierung standardmäßig unverändert mit sichtbarer Warnung exportieren; optional ausdrücklich gewählte Exportkopie ohne die flächenlosen Dreiecke anbieten. Geometriequalität ist kein Sperrgrund für die Sicherung. Wenn optionale Reparatur fehlschlägt, unveränderte Exportkopie mit Warnung schreiben. Bambu-Farbformat-Inkompatibilität darf nicht blockieren: Standard-3MF als Rückfall mit allen Farben und Formatwarnung. Importhinweise informieren ohne Zwangsabbruch. Keine Änderung des geöffneten Modells, der Originaldatei, Undo-Historie, IDs oder Farbwerte der übrigen Dreiecke. Index- und RGB-Ströme gemeinsam filtern; Anzahl entfernter Dreiecke anzeigen, keine stillen sonstigen Reparaturen. Vor Geräteabnahme echten Download und erneuten Import testen. Bestehende Arbeit im geöffneten alten Tab nicht durch Neuladen gefährden; lokal ausführbare Rettungsfunktion ist nur für den dokumentierten Altfehler bestimmt.


## Projektsicherung vor weiteren Funktionen
Abgeschlossene Farboperationen (einschließlich Undo/Redo) müssen zentral eine lokale Sicherung anstoßen. CPU-RGB-Zustand vor GPU-Upload vollständig übernehmen; Vorschauen nicht sichern. IndexedDB: pro Sitzung eigene ID, ursprüngliche Geometrie und Originalfarben einmalig, geänderte RGB-Blöcke und Metadaten in derselben atomaren Transaktion. Erfolg ausschließlich nach oncomplete; Fehler/Quota sichtbar, letzte erfolgreiche Sicherung nicht überschreiben oder fälschlich aktualisieren. Keine automatische Löschung fremder oder älterer Sicherungen. Wiederherstellung vor Modellwechsel auf Vollständigkeit prüfen. Separate portable .u3dv-Projektdatei unabhängig von 3MF und Geometrieprüfung, ohne Upload. Speicher kann durch Browser/iOS geräumt werden; externe Kopie empfehlen. Rückgängig-Historie, temporäre Vorschauen, Kamera und Schutzmasken nicht Bestandteil von Format v1. Stabile Version erst nach realer Geräteabnahme ersetzen.


## Integrität portabler Projektdateien
Neue U3DVPRJ2-Dateien enthalten CRC32 des JSON-Kopfs und je Geometrie-/Originalfarben-/RGB-Block. Prüfsummen und Längen vor Modellwechsel prüfen; bei Fehler alte Anzeige nicht ersetzen. U3DVPRJ1 weiterhin lesbar, jedoch ohne Prüfsummenschutz. IndexedDB-Schema bleibt unverändert. CRC32 erkennt versehentliche Datenkorruption, ist keine kryptografische Authentifizierung.


## Detailpinsel und optionale Kanten-Restkorrektur
Detailpinsel ist ein ausdrücklich gewähltes Bildschirm-Werkzeug: vollständige Strichkapsel rasterisieren, alle direkt GPU-sichtbaren Face-IDs treffen (auch getrennte kleine Fragmente), kein Ausgangsfarb-/Kantenwinkel-Filter und keine Spiegelung in diesem Modus; explizite Locks, Schnittschutz und Undo bleiben erhalten. Keine ungeprüfte Übernahme unsichtbarer Dreiecke. Optionaler Schalter für Kleinstflecken an Kanten ist standardmäßig aus und erlaubt ausschließlich vollständig von Zielfarbe umschlossene, größenbegrenzte Restkomponenten ohne Winkelgrenze; normaler Farbauftrag bleibt winkelbeschränkt. Keine globale automatische Umfärbung.


## V2.12 kompakter Arbeitsbereich und Geometriereparatur
Separate Beta-Seite, bisherige V2.11 und stabile Hauptseite nicht ersetzen. Drei sichtbare Hauptfarbwerkzeuge (Pinsel/Radierer/Automatisch), Detailpinsel als Pinseloption. Fortgeschrittene Werkzeuge und Erklärungen im Expertenmodus; aktive Schnitt-/Sicht-/Mess-/Auswahl-/Navigationszustände dürfen nicht unsichtbar werden. Native Buttons, bestehende IDs und unabhängiger Dock-Scroll. Reparatur zunächst ausschließlich als neue .u3dv-Kopie, nie live auf dem geöffneten Farbstand. Exakte gemeinsame Kanten, keine globale Verschweißung oder Neuvernetzung. Flächenlose Dreiecke optional entfernen, winzige dreieckige Löcher nur bei eindeutiger orientierter Grenze und übereinstimmenden Original-/aktuellen Farben, Lochverschluss standardmäßig aus. Unklare Öffnungen, Risse, Glättung, größere Löcher nicht automatisch verändern. Analysebericht ist kein Nachweis druckbarer Geometrie. Vor Ausweitung Reparaturvorschau, lokale Undo-/Sicherungsstrategie und reale Geräteabnahme.


## Direkte Reparatur und Entwickler-Markierungen (V2.12.1)
Geometriereparatur im geöffneten Arbeitsbereich nach erfolgreicher lokaler Sicherung des exakten Vorher-Stands UND eines validierten neuen Projektstands mit eigener ID. Keine Ersetzung vor beiden erfolgreichen Transaktionen. Bei Speicherfehler geöffnetes Modell beibehalten, bei GPU-/Ladefehler Vorher-Stand erneut laden oder dessen lokale Wiederherstellung anbieten. Aktiver Schnitt, Filter, Explosion, Auswahl oder expliziter Farb-/Flächenschutz muss vor Geometrieänderung beendet werden. Rückkehr zur vorherigen Geometrie sichert auch zwischenzeitliche Farbänderungen des reparierten Projekts. Unveränderte Float32- und RGB-Werte erhalten; keine alten Face-IDs/Undo-Historie auf neue Topologie übertragen. Entwicklerdetails standardmäßig geschlossen; nur dort nicht interaktive Röntgenmarkierungen tatsächlich geplanter bzw. ausgeführter Reparaturen anzeigen, räumlich/auf Bildschirm gruppieren und Anzahl nennen. Markierungen nicht als Modellfarben exportieren. Reparatur ist keine vollständige Druckbarkeitsprüfung. iPhone-/IndexedDB-/WebGL-Abnahme vor stabiler Freigabe.


## Mehrfachauswahl, Modellfarben und Reparaturanzeige (V2.12.2)
Automatisches Färben: nacheinander angetippte geometrische Formkandidaten addieren, frühere Auswahl behalten, überlappende Face-IDs pro Objekt deduplizieren. Feiner/Gröber nur für zuletzt gewählte Fläche; explizite Rücknahme der letzten bzw. aller Auswahlen; gemeinsamer Farbauftrag erst über Einfärben. Bestehende Schutz-/Sicht-/Schnitt- und Undo-/Autosicherungsregeln erhalten. Geometrieerkennung und Farbauswahl getrennt halten. Palette aus exakten geladenen RGB-Eckpunktwerten, aktuelle und ursprüngliche Farben ohne Annäherung; benutzerdefinierte Farbe weiterhin möglich. Begrenzung bei sehr vielen unterschiedlichen Farben kennzeichnen. Bambu-Malmarkierungen und externe 3MF-Komponenten nicht als vollständig dekodiert ausgeben. Reparaturanalyse öffnet bei gefundenen Reparaturstellen Entwicklerdetails automatisch; Benutzer kann zuklappen. Positionsmarker auch bei flächenlosen Dreiecken, größere Kontrastmarken und gruppierte Zahlen, eigener Einpassen-Button. Kein Farbauftrag durch Marker. Vergleich mit aktueller MeshSplitter-SSD-Version erst nach Quellcodeübergabe.


## Reparaturmarkierungen nach erfolgreicher Übernahme
V2.12.3: Nach erfolgreich lokal gesichertem und geladenem repariertem Modell Entwicklerdetails schließen und SVG-Markierungen sofort entfernen. Positionsdaten für „Stellen zeigen“ in der Sitzung behalten. Bei fehlgeschlagener Reparatur geplante Stellen anzeigen; nach erfolgreichem Rückladen die vorherigen Markierungen wiederherstellen. Keine Geometrie-/Farbänderung durch Anzeige.


## Direkter Detailpinsel im einfachen Menü (V2.12.4)
Vier direkt erreichbare Farbwerkzeuge: Pinsel, Detailpinsel, Radierer und Automatisch. Normaler Pinsel wählt stets stroke, Detailpinsel stets detail. Nur aktives Werkzeug markiert; bestehende Busy-/Auswahlsperren und Expertenoptionen bleiben erhalten. Zweispaltige Anordnung für mobile Bedienung.


## Originaler MeshSplitter-Transfer (V2.12.5)
Originalquelle 1d01328 aus Nutzer-ZIP vor Kompilierung gegen SHA-256-Manifest prüfen und Quellalgorithmus nicht stillschweigend ändern. `areaCandidates` ohne RGB-/Regionlabels aufrufen; exakte Face-ID-Rückabbildung bei Schalenlokalisierung, Originaldaten und Farbcommit unberührt. Originalanalyse nur innerhalb Ressourcenlimits (200k Touch / 400k Desktop + Vertexlimit); große Schalen und restriktive Sichtbedingungen über kompakte Variante mit aktualisierten Original-Startstufenregeln und 1,6er Übergängen. Kein ungeprüfter globaler Farbauftrag, keine neue Topologie. Maskierte Ergebnisse nicht mit unmaskierten Cache-Einträgen verwechseln. Worker-Ergebnisse kopieren, nicht Originalcache transferieren. Vorherigen Kern als Expertenschalter erhalten; tatsächlichen Pfad anzeigen. Abweichungen und Testgrenzen in Docs/MeshSplitterTransfer.md pflegen.


## Kantentreue Startstufe (V2.12.6)
Neue rein geometrische Rangkorrektur darf ausschließlich vorhandene kleinere natürliche Formkandidaten (keine Brücken) mit Seed und mindestens acht Faces bevorzugen; gewichtete konkave Originalkanten (Kantenlänge), kaum offene/ungültige Randanteile, schwacher bisheriger Rand, mindestens 60 % der physischen Fläche des bisherigen Vorschlags. Maximal 250.000 untersuchte Faces, keine Änderung der Kandidaten-IDs oder Originalgeometrie. Bei aktiver Sperrmaske und nichtmannigfaltiger Originaladjazenz keine Rangkorrektur. V2.12.5-Vergleich bleibt als Expertenoption verfügbar; Cache nach Rangmodus trennen. Keine behauptete allgemeine Überlegenheit aus kleinen Referenzstichproben.


## Optionale Auswahlrandglättung (V2.12.7)
Reine geometrische Auswahlmaske, keine Geometrie- oder RGB-Änderung. Nur natürliche Form-/Ebenenkandidaten, 12–100.000 Faces, maximal 60.000 Randkandidaten, exakt reziproke orientierte Indexkanten, drei unterschiedliche Nachbarfaces und gültige Normalen; keine Änderung über >25° Kantenwinkel. Eine einzige nicht-kaskadierende Runde, seed geschützt. Nur Randdreiecke mit genau einem gleich markierten Nachbarn und mindestens 8 % lokaler Randlängenersparnis umschalten; maximal 512 bzw. 4 % Faces und 3 % physische Fläche. Keine automatische Übernahme: Originalstartstufe bleibt gleich; Vorschauvariante nur bei tatsächlichem Unterschied. Bei Sperrmaske oder nichtmannigfaltiger Originaladjazenz deaktiviert. Auswahlwechsel über Rand glätten/Originalrand oder Mausrad, zuvor gewählte Flächen unverändert. Kein Beleg für bessere semantische Formerkennung; echte Modelltests offen.


## Experimentelle Dicken-Auswahl (V2.12.8)
Dickenanalyse ausschließlich ausdrücklich im Experten-Auswahlkern „MeshSplitter · Dickenanalyse (Beta)“ anfordern. Richtungsbasierte lokale Schätzung nach SDF-Grundidee, keine vollständige SDF-Segmentierung und keine kalibrierte Wandstärkenmessung. Nur eine exakt indizierte, geschlossene, reziprok orientierte, zusammenhängende Schale mit positivem orientiertem Volumen und gültigen Normalen (maximal 60.000 Faces); natürliche Startkandidaten mit 12–6.000 Faces. BVH mit begrenzter Strahl-Arbeit (3 Mio. Besuche), fünf Strahlen (Normalrichtung und ±15° in zwei Tangentenrichtungen), mindestens drei konsistente Austrittstreffer. Seed-verbundene Teilmenge des vorhandenen Kandidaten, Grenze nur bei Dicke >=1,7 x Seed-Schätzung, mindestens drei abgelehnte dickere Randfaces; unklare Messung bricht Vorschlag ab. Keine Änderung der Startauswahl, RGB oder Positionen. Vorschauoption und Originalauswahl jederzeit umschaltbar; bei Schnitt-/Sichtmaske, nichtmannigfaltigem Netz oder Ressourcenüberschreitung kein Vorschlag. Cache nach Dickenmodus trennen. Keine vermeintliche Druckbarkeits-/Wandstärkengarantie, keine Behauptung realer Verbesserung ohne Geräteabnahme.


## Lokale, kantenkonforme Netzverfeinerung (V2.12.9)
Ausschließlich explizite Aktion „Randnetz verfeinern“ auf vorhandener automatischer Auswahl, keine automatische Geometrieänderung beim Färben. Originalkoordinaten beibehalten, nur exakt Float32-darstellbare und reversibel geprüfte Kantenmittelpunkte einfügen. Randfaces beider Auswahlseiten und direkt angrenzende Faces an gemeinsam geteilten Kanten konform unterteilen. Kanten nur bei genau zwei orientiert reziproken, nicht degenerierten, flach eingefärbten (aktuelle und Original-RGB) Faces mit unterschiedlichen gegenüberliegenden Vertices teilen. Kollision mit vorhandenen Vertices oder anderen Mittelpunkten auslassen. Orientierung, positive Fläche, Flächensumme und Anzahl (+2 Faces je geteilter Kante) prüfen. Nicht betroffene Daten und beide Farbströme unverändert, keine neuen Farbwerte. Ressourcenlimits: 250.000 ausgewählte Faces insgesamt, 4.000 Randfaces und 12.000 Kanten je Gruppe, 24.000 zusätzliche Faces insgesamt, vorhandenes Face-ID-Limit. Keine Verfeinerung bei aktiven Schnitt-/Sicht-/Schutz-/Vorschauzuständen. Vor Bestätigung Anzahl nennen; Vorher-/Nachher-Stand separat lokal sichern, erst dann Modell ersetzen. Alte Face-IDs und Farb-Undo-Historie nach Geometriewechsel nicht weiterverwenden. Ziel-RGB und Kamera soweit möglich erhalten, Detailpinsel aktivieren. Vorher-Rückkehr mit Sicherung späterer Änderungen und Fehler-Rollback wie bei Reparatur. Dies ist eine begrenzte Vorverfeinerung für anschließendes Malen, keine exakte brush-getriebene Farbgrenzentrennung, keine Reparatur von bestehenden Netzfehlern und keine nachgewiesene allgemeine Wasserdichtigkeit.


## Schmale Spalten reparieren (V2.13.0)
Nur ausdrücklich aktivierte Riss-/Spaltenoption, standardmäßig aus, mit Vorschau und Bestätigung. Erkennung auf exakt indizierten, einfachen gerichteten Vierkanten-Randschleifen innerhalb einer Objektgruppe, vier unterschiedliche Randfaces und Vertices, keine mehrfach belegten Randvertices, keine vorhandenen Diagonalen. Zwei nahezu parallele lange Kanten und zwei kurze Gegenkanten, mindestens 5:1 Verhältnis, Winkel-/Konvexitäts-/Planaritätsprüfung und lokal gleichgerichtete Randnormalen. Breite max. 0,05 % Modellspannweite und bei bekannten Einheiten max. 0,15 mm, Länge max. 2 % und 3 mm. Identische flache aktuelle und ursprüngliche Farben aller vier Randfaces erforderlich. Zwei neue orientierte Faces, keine Verschiebung oder globale Verschweißung. Violette Positionsmarker und R-Zahl je Spalte, nach erfolgreicher Reparatur automatisch ausblenden. Sicherungs-/Rollback-/Rückkehrregeln wie vorher. Absichtliche Schlitze können dieselbe Geometrie haben: explizite Bestätigung erforderlich. Keine allgemeine Riss-, Selbstüberschneidungs- oder Druckbarkeitsgarantie.


## Lokale geometrische Glättung (V2.13.1)
Nur ausdrücklich aktivierte Reparaturoption, standardmäßig aus, nach Aktivierung erneut prüfen. Kein globaler Laplace-Filter. Nur Gruppen ohne erkannte Nullflächen, offene/mehrfach belegte Kanten oder Orientierungsfehler, bis 200.000 Dreiecke. Isolierter Punkt mit eindeutigem geschlossenem, konvexem und nahezu planarem Nachbarring aus 4–16 Faces; identische flache aktuelle und ursprüngliche Farben aller inzidenten Faces. Normalen-/Flächenprüfung, Ziel innerhalb des Rings, maximal 0,2 % Modellspannweite und 0,1 mm bei bekannten Einheiten; Radius höchstens 8 % Modellspannweite bzw. 2 mm. Alle ursprünglichen Extrempunkte schützen, keine Erweiterung der Gruppen-AABB. Keine benachbarten Punktverschiebungen im selben Durchgang, keine Kollision mit vorhandenen oder neuen Punktkoordinaten, maximal 512 Punkte je Gruppe und 2048 je Übernahme. Alle Vorkommen eines indizierten Punkts gemeinsam ändern, Faceanzahl und beide RGB-Ströme erhalten. Gelbe G-Marker, explizite Bestätigung, Vorher-/Nachher-Sicherungen und Rückkehr. Absichtliche Details können dennoch betroffen sein; kein allgemeiner Kollisions-, Wandstärken- oder Selbstüberschneidungsnachweis. Größere Netze, flächige Unebenheiten und gekrümmte Oberflächen sind noch nicht unterstützt.


## Mehrkantige Lochreparatur (V2.13.2)
Nur ausdrückliche Checkbox und neue Analyse. Einfache, eindeutig gerichtete geschlossene Randkontur mit 4–24 verschiedenen Vertices, maximal min(3 % Modellspannweite, 5 mm bei bekannten Einheiten) Durchmesser. Nahezu planare Kontur (1e-6 relativ zum Durchmesser), passende Umgebungsnormalen und identische flache aktuelle/originale Farben. Ohrabschneiden mit konkaven Konturen, Randpunkte erhalten, n−2 nicht degenerierte orientierte Dreiecke, Flächensumme und Selbstkreuzung der Randkontur prüfen. Keine schon vorhandene innere Diagonale; begrenzte Überschneidungsprüfung mit vorhandenen Faces derselben Gruppe, konservative Ablehnung nichtplanarer Konflikte und überlappender Patch-AABBs. Vorhandene Dreieckslöcher/Spalten nicht doppelt reparieren; keine Verschweißung oder Punktverschiebung. Maximal 256 Vorschläge pro Gruppe, 3 Mio. Facebesuche je Gruppe. Türkise Lochmarker, Bestätigung und Vorher-/Nachher-Sicherungen. Kein Nachweis vollständiger Kollisionsfreiheit zwischen Objektgruppen, keine Reparatur verzweigter oder stark gekrümmter Risse. Kein Druckbarkeitsversprechen.


## Stabilisierung großer Netze (V2.13.3)
Kantendiagnose exakt und ohne globale zusätzliche Kanten-Map. Jede ungerichtete Kante am kleinsten nicht degenerierten Face-ID vollständig klassifizieren; bei späteren Faces nach früherer Inzidenz abbrechen. Kürzere der beiden Vertex-Inzidenzlisten verwenden, Orientierungs- und Nichtmannigfaltigkeitszählung sowie Boundary-Reihenfolge und Sperrvertices erhalten. Analyse-Limits und Reparaturregeln unverändert. Messungen von Inzidenzbesuchen als algorithmische Arbeit kennzeichnen, nicht als gemessene Browsergeschwindigkeit. Keine neue Geometriefunktion ohne praktische Abnahme behaupten.


## Große Modelle – Auswahlperformance (V2.13.4)
Mehrfachauswahl muss exakte, eindeutige, sortierte Face-IDs liefern; alle Eingabeindizes prüfen. Einzelne bereits sortierte Auswahl ohne Kopie, kleine Vereinigungen über sortierte Teilmengen statt vollständigen Netzscan, große zusammenhängende über Wort-/Bitmaske, stark verstreute große Auswahlen über Byte-Maske. Keine Vereinfachung oder Reduzierung des Modells. Vorschau/Commit linear über sortierte Chunks, temporäre Vorschau-Masken einzeln erzeugen; keine erneute Übertragung bei unveränderter Auswahlstufe oder erneutem Treffer derselben verfügbaren Vorschau. GPU-Fehler dürfen keinen teilweise übernehmbaren Zustand hinterlassen. Schutz-, Sicht-, Farb-, Undo- und Sicherungsregeln unverändert. Benchmarks nur mit genauer Testumgebung und Stichprobengröße angeben, keine Gerätegarantie aus isolierten ID-Tests.


## Lokale Oberflächenreparatur V2.14 Beta

Getrennte Einstiegsseite `viewer-v214-beta.html` und Editor `editor-v214.js`. Die frühere Beta ist unter `viewer-v2135-beta.html` verfügbar. Bei Geometrieänderungen vollständige Wiederherstellbarkeit und die Gültigkeit von Auswahl-IDs prüfen. Private Modellstände, Renderings und lokale Prüfdaten gehören ausschließlich in den ignorierten Ordner `.private-v214/`. Tests und Grenzen stehen in [RepairValidation.md](Docs/RepairValidation.md), der unabhängige Review in [ClaudeReview.md](Docs/ClaudeReview.md).

## Referenzprüfung für lokale Rundungen

Bei Änderungen an der R5-Auswahl oder Rekonstruktion den gespeicherten Pinselverlauf am Vollmodell zusätzlich zu den synthetischen Gegenproben prüfen. Beim Vergleich dieselben Bildstrahlen und Referenzschultern wie im Ausgangsstand auswerten. Private Modelldateien und Ansichten unter den ignorierten lokalen Ergebnissen halten. [Prüfstand](Docs/TrikeValidation.md)

Für die Gesamtmodellreparatur ab R8 zusätzlich das unveränderte Referenzmodell ohne Markierung über den regulären Button öffnen und reparieren. Auswahl-IDs und Kameradaten dürfen nur zur anschließenden Auswertung verwendet werden. Die Winkel jeder ursprünglichen Anschlusskante vor und nach der Reparatur vergleichen. [Abnahme](Docs/TrikeValidation.md)

Bei der Rinnenprüfung ab R9 den unmarkierten Gesamtmodelllauf zusätzlich gegen die letzte abgenommene Reparatur vergleichen. Dieselben Rinnenstrahlen und drei benachbarte Durchgangsquerschnitte verwenden. Für die Werkzeugwirkung eine markierte Stelle mit identischem Pinselstrich bei zwei Stärken prüfen. [Messverfahren](Docs/TrikeValidation.md)

Für Änderungen an der Gegenflanke ab R10 zusätzlich den zweiten festen Rinnenstrahl und beide Wände des räumlich verbundenen Nachbarkanals im ursprünglichen und im reparierten Modell messen. Lokale Unterhöhlungen und durchlaufende Luftwege anhand der tatsächlichen Geometrie zuordnen. [Prüfbeleg](Docs/TrikeValidation.md)

Bei weiteren Änderungen der automatischen Muldensuche die registrierte R10-Ansicht und die vorab festgelegten 14 Einzelstellen, 30 Bereiche und 8.786 Messstrahlen als separate Gegenprobe erhalten. Für den Vergleich des absoluten Abstands auch zu hoch aufgefüllte Punkte mitzählen. Die Prüfgeometrie darf keinen Einfluss auf die Suchreihenfolge haben. [R11-Messverfahren](Docs/TrikeValidation.md)

## R12 · Entwicklung auf feat/v214-r12-contour

Standard-Reparatur als Voreinstellung erhalten. Bei Änderungen der intelligenten Tiefenreparatur die markierte Variante und den ungeführten Gesamtmodelllauf getrennt prüfen. Für jeden Abschnitt zwei durchgängige Konturen am Anfang und Ende, eindeutige Verbindung über den Mantel, vollständige fixierte Endflächen und Schutz beider Farbströme nachweisen. Frühere Reparaturen und ihre Stützflächen sperren. Keine Messdaten oder Modelle einchecken. Vor einer Freigabe [R12-Abnahme](Docs/R12-ContourValidation.md) einschließlich Wiederherstellung und drei Läufen je Stand wiederholen. R11 und die stabile Version bleiben bis dahin erhalten.

## R12b · Teilbögen prüfen

Eine unterbrochene Ringfolge darf nur an einem tatsächlich übernommenen Abschnitt lokal weiterverfolgt werden. Kein offenes Ende überbrücken. Den Zusatzschritt separat gegen denselben Lauf mit deaktivierten Teilbögen prüfen. Frühere Punktpositionen, Neuvernetzung, stationäre Gegenflächen, Öffnungsränder und beide Farbströme erhalten. Bei Änderungen des Workers alle Cache- und Importpfade gemeinsam aktualisieren.

## R12c · Tiefe Mulden

Bei Änderungen an `surface-basin-v214.js` zusätzlich die kleine und die große ebene Sackmulde sowie den durchgehenden Kanal, die fehlende Rückseite und das eingeschlossene Fremdteil in `tests/surface-basin-v214.test.cjs` prüfen. Für den Trike-Vergleich alle bisherigen Verschiebungen und Ersatzflächen auf Erhalt prüfen. Randversuche getrennt von Übernahmen zählen. [Abnahme](Docs/R12-ContourValidation.md)

## R13 · Automatische Flächen und Kanten

Die zusätzliche Formerkennung gehört ausschließlich zum Gesamtmodell im Tiefenmodus. Bei Änderungen die geschlossenen Prüfkörper in `tests/surface-reconstruct-v214.test.cjs` und die mobile Gesamtmodellprüfung in `tests/surface-browser-v214.cjs` ausführen. Ebene Kuppen, wiederholte Reliefs, schmale Rückwandspitzen zwischen Messstrahlen und Nachbargruppen als Gegenproben erhalten. Bei neuem Abtrag das gesamte Schutzvolumen prüfen. Nur die geprüfte Differenz gegenüber R12c als neuen Nutzen ausweisen. [Prüfprotokoll](Docs/RepairValidation.md)

## R14 · Gemeinsame Mulden und Nachfüllung

Im Tiefenmodus zusätzliche Prüfungen aus `tests/surface-envelope-v214.test.cjs` ausführen. Unmarkiert das ganze Modell über die Bedienoberfläche prüfen. Direkten Vergleich gegen R13 und Langzeitvergleich gegen R10 getrennt ausweisen. Die Abweichung zur lokalen Sollfläche als Betrag auswerten. Vorherigen Ersatz nur als vollständige zusammenhängende Komponente ablösen und feste Messstrahlen ausschließlich zur Auswertung verwenden. [Trike-Prüfung](Docs/TrikeValidation.md)

## R15 · Schutz bei engen Öffnungen

Beim Ändern der Kratersuche den paarweisen Test derselben Mündung mit Sackboden und mit Durchgang ausführen. Am Vollmodell die Änderungsbereiche aller Stufen einschließlich zusätzlich freigegebener Vorgängertreffer prüfen. Deckungsgleiche Schnitte durch neue Füllungen sowie den Abstand beider Ausgänge des benachbarten Luftwegs nachweisen. Private Ansichtsdaten bleiben außerhalb der Anwendung und der Versionsverwaltung. [Messverfahren](Docs/TrikeValidation.md)

## R16 · Größenfilter für tiefe Krater

Bei Änderungen am Größenfilter in der vollständigen Tiefenreparatur die Fälle aus, voller Bereich und getrennte Teilbereiche prüfen. Vergleiche die freigegebenen Randgruppen, Eltern und neuen Dreiecke anhand der tatsächlichen Öffnungsweite. Bei unbekannter Dateieinheit keine stillschweigende Millimeterannahme. [Funktionsumfang](Docs/LocalSurfaceRepair.md)

## R17 · Rinnen und offene Risse

Breitenfilter getrennt testen. Beim Gesamtmodell die ungefilterten Ersatzflächen, Eltern und Punktpositionen gegen den Vollbereich und zwei Teilbereiche vergleichen. Vor der Ausgabe keine belegte Stelle freigeben. Für Risse den 5 × 1 mm großen Prüfspalt, ein Hindernis, fehlende Einheiten, ungültige Altvorschläge und die Rückkehr nach Übernahme prüfen. [Abnahme](Docs/RepairValidation.md)

## R18 · Füllhöhe für Restmulden

Bei Änderungen an der Füllhöhe 0 %, Teilhöhe und 100 % jeweils vom unveränderten Ausgangsstand aus prüfen. Vollständig gesperrte Vorstufen, koplanare Randfacetten, ebene Böden unter Hinterschneidungen und Durchgänge gesondert testen. Frühere Ersatzdreiecke, beide Farbströme und den Betrag der Abweichung zur lokalen Rundung vergleichen. [Abnahme](Docs/TrikeValidation.md)

## R19 · Punktkontakte und schräger Muldenrand

Bei Änderungen an der Füllhöhe die getrennten Dreiecksfächer in `tests/surface-closure-v214.test.cjs` prüfen. Der hintere Fächer muss vollständig erhalten bleiben. Die Geometrie der gemeinsamen Spitze darf keinen Weg zu einem anderen Bauteil freigeben. Begrenzte Zusatzsuche und reguläre Vorschläge getrennt testen. Am Original die beiden Überhöhungen, die benachbarte Mitte und die beiden tiefen Proben derselben Tasche einzeln vergleichen. [Prüfprotokoll](Docs/TrikeValidation.md)

## R20 · Außenrand und Innenwand

Bei Eingriffen an eingedrückten Flanken dieselbe Falte frei, gekapselt und mit getrenntem Nachbarteil in `tests/surface-rims-v214.test.cjs` prüfen. Bei der Abnahme neben dem eigentlichen Luftweg auch die Materialübergänge hinter der sichtbaren Fläche und beide Abstände der Ausgangsstrahlen gesondert vergleichen. Modell, Strahlen und Kamera dienen nur der nachträglichen Prüfung. [Referenz](Docs/TrikeValidation.md)

## R21 · Außenkontur

Standard und Tiefenreparatur getrennt erhalten. In der Konturautomatik muss die Markierung bereits vor der Freigabe den erkannten Umfang zeigen. Für den Abtrag die fehlerfreie Seite eines einseitig beschädigten Ovals und zusätzlich ein gleiches Profil mit echten Erhöhungen prüfen. Beim Gesamtmodell die gesamte Prüffläche, den umlaufenden Abschnitt und den benachbarten Luftweg getrennt auswerten. [Messverfahren](Docs/TrikeValidation.md)

## R22 · Automatischer Vollkörper

Nur im Gesamtmodell mit „Außenkontur rekonstruieren“. Innere Porosität und den freien Durchgang neben dem Bauteil getrennt prüfen. Der Nutzer hat für das Referenzmodell die Füllung des feinen Innenkanals ausdrücklich bestätigt. Seine früheren Wandhöhen bleiben als Ausgangsmessung erhalten. Bei einem Vollkörper den Materialzustand an den ursprünglichen Luftproben, umlaufende Querschnitte, die gerichtete Naht und die erwartete Euleränderung messen. Die beiden Ausgänge und der gesamte benachbarte Luftweg bleiben geschützt. [Abnahme](Docs/TrikeValidation.md)

## R22a · Automatik nach einer Tiefenreparatur

Original und wieder importierten Zwischenstand getrennt über „Gesamtes Modell reparieren“ testen. Bei einer zweiten Achsmessung keine zusätzliche Kontur als Formstütze übernehmen. Alle Sicherheitsprüfungen wiederholen, einschließlich Außenweg und seiner beiden Ausgänge. Prüf-IDs nach jedem Export über die Elternzuordnung abgleichen. [Nachlauf](Docs/TrikeValidation.md)

## R23 · Breite Profilanschlüsse

Bei Änderungen an der Anschlusskorrektur den breiten Innenmantel, nahe Fremdflächen, offene Kanten, beide Farbströme und den Abbruch bei erschöpftem Budget prüfen. Beim unmarkierten Trike-Lauf Original und vorreparierten Stand getrennt gegen R22a messen. Vorherige Verschiebungen, Ersatzdaten, freie Wege und Resttiefen unabhängig von der Anzahl bewegter Punkte auswerten. [Messverfahren](Docs/TrikeValidation.md)

## R24 · Freie Konturen und gemeinsame Punkte

Den automatischen Lauf ohne Vollkörperprofil und den zweiten Lauf über eine zusammengesetzte Naht getrennt prüfen. Echte Rückwand- und Randbelege dauerhaft schützen. Bei zwei nur punktweise verbundenen Fächern vollständigen Ersatz des ersten und die Kollisionsfreiheit des zweiten nachweisen. Beim Vergleich mit R23 die abgelösten Zwischendreiecke einzeln der Naht zuordnen. Prüfungen in `tests/surface-freeform-v214.test.cjs` und [TrikeValidation.md](Docs/TrikeValidation.md).

## R25 · Schutz konstruierter Vertiefungen

Beim Ändern der Kugelgrenze oder des Fairings zuerst `tests/surface-fair-v214.test.cjs` einschließlich Nutende, Kreuzung, Rückwand und Farbsperren ausführen. Die zusätzliche Anhebung gegen R24 getrennt von der Wirkung aller Reparaturschritte messen. Änderungswinkel, feste Tiefenproben und drei freie Wege separat prüfen. Keine Prüfdaten als Eingaben verwenden. [Prüfstand](Docs/TrikeValidation.md)

## R26 · Tiefe Anschlusstaschen

Bei Änderungen an `surface-throat-v214.js` auch benachbarte Bohrungen, kleinste Austritte, Gegenkörper, bereits verschobene Randpunkte und beide Farbströme prüfen. Im Trike-Vergleich zusätzlich die Tiefe unter der festen Randebene und alle Anschlusswinkel auswerten. Die bestehenden 8.786 Messstrahlen und drei Luftwege einschließlich der Ausgänge beibehalten. [Abnahme](Docs/TrikeValidation.md)

## Optionale Modellbibliothek

Der lokale Viewer darf weder Projektstände noch geöffnete Modelle automatisch übertragen. Der separate [Bibliotheksdienst](bibliothek/README.md) nimmt nur ausdrücklich gestartete Uploads des Eigentümers an. Gäste dürfen freigegebene Modelle ansehen und als 3MF oder STL herunterladen. Bei Änderungen Freigabe, Widerruf und unvollständige Uploads lokal mit Testdaten prüfen. Keine echten Modelle oder Zugangsdaten einchecken.

Ab Bibliothek v2 müssen alle Gastzugriffe auf Modellliste, Metadaten, Vorschaubilder, STL und 3MF das gemeinsame Passwort über eine gültige Sitzung nachweisen. Auch Links allein genügen nicht. Fehlende Konfiguration sperrt Gäste. Alte Versionen ohne diese Kontrolle niemals als frei erreichbare Galerie erneut bereitstellen.
