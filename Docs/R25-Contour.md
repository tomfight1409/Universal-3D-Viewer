# R25 · Lokale Rekonstruktion mit einer virtuellen Kugel

## Auswahl der Verfahren

Gesucht ist eine Ergänzung für kleine, geschlossene Dellen auf unregelmäßigen Flächen. Freie Durchgänge, gesunde Formteile und beide Farbströme haben Vorrang. Die folgende Auswahl beruht auf den Verfahrensbeschreibungen. Es gab keinen vergleichenden Lauf kommerzieller Produkte am Privatmodell.

| Verfahren | Entscheidung für R25 |
|---|---|
| [MeshInspector Rewrap](https://meshinspector.com/knowledge-base/mesh-repair/rewrap/) | Die rollende Kugel liefert die Idee für die Größenbegrenzung. Wir erzeugen keine neue Modellhülle und bestimmen keine Kugel aus den globalen Extremwerten. Keine Einbindung von [MeshLib](https://meshlib.io/documentation/License.html). |
| [Morphologisches Schließen](https://scikit-image.org/docs/stable/api/skimage.morphology) | Eine diskrete Dilatation und Erosion mit derselben kugelförmigen Höhenfunktion liefert eine lokale Obergrenze. Ein möglicher Hub ist noch kein Nachweis eines Schadens. |
| [Blender Fair Tangency](https://docs.blender.org/manual/en/4.0/sculpt_paint/sculpting/editing/sculpt.html) und [CGAL Fairing](https://doc.cgal.org/4.12.1/Polygon_mesh_processing/group__PMP__meshing__grp.html) | Randneigung und minimale Biegung als Ziel. Eigene einseitige Höhenoptimierung mit festem Außenrand. Keine Übernahme von Blender-Code oder dem [CGAL-Paket](https://doc.cgal.org/latest/Manual/packages.html). |
| [Blender Voxel Remesh](https://docs.blender.org/manual/en/5.1/sculpt_paint/sculpting/tool_settings/remesh.html), [OpenVDB](https://www.openvdb.org/documentation/doxygen/LevelSetFilter_8h_source.html) und [MeshLab Screened Poisson](https://www.meshlab.net/) | Als Verfahren für einen Neuaufbau interessant. Ein kompletter Neuaufbau gefährdet die eindeutige Farbzuordnung. Eine Rasterweite müsste sich zusätzlich an den kleinsten zu schützenden Luftwegen orientieren. Keine neue Laufzeitabhängigkeit von [OpenVDB](https://www.openvdb.org/license/) oder [MeshLab](https://github.com/cnr-isti-vclab/meshlab/blob/main/LICENSE.txt). |

R25 ist eine eigene JavaScript-Implementierung. Die jeweiligen Lizenzbedingungen wären bei Einbindung von Quellcode oder Binärpaketen erneut zu prüfen. Für die kleinen Gleichungssysteme wurde kein zusätzlicher WebAssembly-Baustein benötigt.

## Ablauf im Geometrie-Worker

1. Im automatischen Außenkonturmodus die geometrische Suchreihenfolge wiederverwenden. Vorbereitete Farbflächen kommen ausschließlich in die zusätzliche Belegmenge. Sie erweitern frühere Freigaben nicht.
2. Um jeden Kandidaten einen lokalen Tangentialrahmen aufbauen. Geschlossene geordnete Dreiecksfächer, positive Projektionsfläche und genau eine Umdrehung prüfen. Der Median der anliegenden Kantenlängen ist die lokale Längeneinheit. Die Stützpunkte sind reale Netzpunkte. Es gibt keine Rasterung des Gesamtmodells.
3. Für einen Abstand d im projizierten Gebiet gilt K(d) = √(r² − d²) − r bis zum Radius r = 3,8 lokale Einheiten. Größere Abstände tragen nichts bei. An jedem Stützpunkt erst das Maximum der Nachbarhöhen plus K berechnen, dann das Minimum dieser Werte minus K am jeweiligen Zielpunkt. Der Wert kann zwischen Stützpunkten vom kontinuierlichen Kugelkontakt abweichen. Er ist eine zusätzliche Grenze für den Hub.
4. Eine quadratische Anpassung ohne den Mittelpunkt, die Streuung radialer Steigungen, die beiden Hauptrichtungen der Dreieckssteigungen und ein tiefer Pfad bis in den zweiten Ring dienen als Gegenproben. Damit bleiben in den Tests gleichförmige Mulden, Kegelsitze, Nuten, Nutenden und Kreuzungen erhalten. Absicht und Beschädigung können geometrisch gleich aussehen.
5. Die flächengewichtete Summe der quadrierten diskreten Laplace-Werte auf den Höhen minimieren. Negative Kantengewichte werden gekappt. Projizierte Gauß-Seidel-Schritte bleiben zwischen Ausgangshöhe und Kugelgrenze, Hub zusätzlich höchstens 0,62 lokale Einheiten und höchstens die eingestellte Verschiebung. Bei fehlender Konvergenz nach 40 Durchgängen entfällt der Vorschlag. Die Stärke skaliert den zulässigen Hub.
6. Im regulären Fall sind höchstens zwölf Punkte variabel. Zwei feste Ringe liefern Lage und Neigung. An bereits aufgebauten breiten Anschlüssen die neu indizierte Endgeometrie messen und nur einen bisher unberührten Mittelpunkt je Vorschlag zulassen. Fehlende Randgleichungen können hier entfallen, der zentrale Fächer muss vollständig bleiben.
7. Beide Farbströme, Sperren, unveränderliche Stützflächen, freie Außenseite, zusammenhängende Rückwand sowie den Bewegungsraum gegen frühere und gleichzeitige Eingriffe prüfen. Bei negativen lokalen Flächenindizes handelt es sich um getrennte, feste Ersatzdreiecke. Die abschließende gemeinsame Prüfung kontrolliert Abstände, Faltungen, Schnittpaare und Kantenwinkel. Ein nachträglicher Einzelpunktentzug wäre ohne erneute Prüfung unsicher.
8. Maximal 160.000 Kandidaten untersuchen und 2.800 Vorschläge mit bis zu 140.000 Farbflächen vorbereiten. Bei 1.500 geplanten Bewegungen keine weitere Stelle im jeweiligen Durchgang beginnen. Die gemeinsamen Prüfbudgets gelten zusätzlich. Die Anzahl korrigierter Punkte steht im Prüfbericht. Entfallene oder begrenzte Prüfungen bedeuten keine vollständige Abnahme des Modells.

## Prüfung und Grenzen

Mit `node --test tests/surface-fair-v214.test.cjs` werden die analytischen Gegenproben wiederholt. Der [Trike-Vergleich](TrikeValidation.md) trennt den vollständigen Ablauf vom Zusatznutzen gegenüber R24. Der Schritt verändert keine Topologie. Tiefe Falten, Verzweigungen und echte Öffnungen erfordern andere Nachweise. Eine Erhöhung der Kugelgröße allein ist keine sichere Möglichkeit, sie zu schließen.
