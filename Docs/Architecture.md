# Architektur
Statische PWA, WebGL2; Import in Worker oder kompatiblem Hauptthread-Modus. Importierte Dreiecke in Float32-/RGB8-Chunks, GPU-Puffer ohne automatische Reduktion. Modellgruppen aus 3MF-Objekten/GLB-Knoten; Clipping, Farbe und Explosion als GPU-Uniforms. Picking rendert drei Ein-Pixel-Pässe mit 24-Bit-Koordinaten. A/B lädt nur eine Datei gleichzeitig. Keine Uploads. Service Worker cacht App-Dateien, nicht Modelldateien.


## V2.1
editor-core.js: positionsbasierte Netzindizierung, Vertex-Inzidenz, Kanten-BFS, ZIP/CRC/XML-Export. editor.js: GPU-Readback und Face-ID-Picking, lokale Farbänderungen mit Undo/Redo, UI. CPU-Kopien nur bei Bearbeitung.

## V2.2
auto-color.js: typed-array edge graph pro Importgruppe, konservative Flächen-/Grenzanalyse, RGB-Palettenabgleich. editor.js: nichtdestruktive GPU-Vorschau, lokale Schutzmasken und globale Schutzfarben, Undo-Transaktion mit individuellen Zielwerten.

## V2.3
color-advanced.js: flächenbasierte Inselprüfung, iterative lokale Kanten-Glättung, begrenzte Dijkstra-Mehrquellen-Ausbreitung, zusammenhängende Fehlergruppen mit Flächen-/Bounds-Auswertung. editor.js: Referenzpunkte, selektive Vorschau und explizite Übernahme.

## V2.4
geometry-select.js: kantenbasierte Flood-Auswahl, planare Filter, Normalenkovarianz/Jacobi-Eigenvektor und Kreis-Fit für gerade Zylinder, Auswahlmorphologie, Scanline-Lasso. editor.js: Auswahlmasken pro Objekt, GPU-Picking, Vorschau/Schutz, Foto-Pipette, Konfliktwachen mit Auto-Korrektur.

## V2.5
magnetic.js: geodätisch begrenztes Band, binärer Maxflow/Min-Cut mit geometrischen Kosten, Schutz und optionalem räumlichem Radius. editor.js: Magnetmodus, Modellfarbpipette, Bereichspunkte, selektive Vorschau und Undo über bestehenden Auto-Review.

## V2.6
part-boundary.js: iterativer lokaler Zylinderfit mit Achsen-, Radius- und Kontinuitätsprüfung, begrenzte Traversierung; zweiring-geglättete lokale Krümmungssignatur mit seed-relativen Schranken und geodätischer Reichweite. editor.js routet neue Werkzeuge in bestehende Geometrieauswahl, Schutz und Undo.

## V2.7
symmetry.js: lokaler räumlicher Hash reflektierter Quellen, Normalen-/Flächenfilter, gegenseitig beste Paare oder Mehrfachziele, Schutz und Rechenlimits. editor.js: ursprüngliche und gespiegelte Masken, Vorschau, Entfernen und vorhandene Undo-Transaktion.

## V2.8
stroke-brush.js: begrenzte Strichabtastung, sichtbarer Face-ID-Puffer, lokale verbundene Auswahl pro Abdruck. editor.js: Capture-Pointer-Ereignisse, SVG-Strichvorschau, explizite Navigation, gespeicherte Import-RGB-Kopie, Undo-Transaktionen mit optionalem After-Buffer für den Radierer, SymmetryColor für opt-in Spiegelung.

## V2.9
photo-projection.js: projektive/affine Kamera-Schätzung, Clip-Matrix, RGB-Klassifizierung und kompakte sichtbarkeitsbasierte Abstimmung. editor.js: lokale Foto-/Punktverwaltung, offscreen WebGL-FBO mit Depth und Face-ID, Konturüberlagerung, nichtdestruktive Vorschau und bestehende Undo-Transaktion.

## V2.9.1
export-3mf.js: synchronisierte Material-/Ganzdreiecks-Palette, blockweiser ZIP-Writer mit raw/zlib/STORE-Fallback. editor.js: Blob-Link mit Lebenszyklus und optionalem Web Share, vorbereitete Datei wird bei Änderungen invalidiert.

## V2.9.2
visibility.js: unabhängige Sichtbarkeitsmasken, Vertexattribut-Erzeugung, Face-ID-Auswertung. index.html: GPU-Discard vor normalem Rendering und Picking. editor.js: Auswahl-/Sichtbarkeitshistorie, optionaler Sichtschutz, Depth-Readback vor manuellem Farbcommit, globale Werkzeuge gesperrt bei Sichtbegrenzung; Export bleibt vollständig.

## V2.9.3
clip-drag.js: projektive Achsenabbildung und Drag-Umrechnung. index.html: getrenntes Grid-Layout mit festem Viewer, scrollbarem Dock, kompakter Toolbar und Overlay-Griff. editor.js: Dock-Zustand, Schnellaktionen und bestehende Clipping-/Sichtbarkeitsanbindung.

## V2.9.4
surface-section.js: lokale Normalenglättung über eindeutige Kanten, Ebenenanker und Offset, projizierte Ziehachse und Ebenenpolygon. index.html: beliebige GPU-Clipping-Normale mit optionalem Objektgruppen-Scope. editor.js: Flächenauswahl, Offset/Griff, Sitzungs-Wiederverwendung und bestehende Sichtschutz-Anbindung.

## V2.9.5
section-orientation.js: lokale Rotation, projizierte Dreieckspunktberechnung und Halbseitenlogik. editor.js: gedrosseltes Hover-Picking, SVG-Richtungspfeile, zwei Winkelregler mit persistentem Schnittzustand. index.html: temporäre Shader-Tönung ausschließlich bei normalem Rendern.

## V2.9.6
edit-visibility.js: analytischer Dreiecks-Halbraumtest und Gestenentscheidung; editor.js: GPU-Trefferprüfung am Gestenbeginn, Sichtschutz im Farbcommit und Transaktionsprüfung für Undo/Redo.

## V2.9.7
section-gizmo.js: begrenzte Drag-Winkel, feste Griffanordnung und lokalisierte Dezimalwerte. editor.js: Pointer-Capture für die zwei Winkelgriffe, unabhängige Reset-Aktionen, synchroner Schnittzustand. index.html: feste CSS-Grid-Tracks, reservierte Wert- und Statusfelder.

## V2.9.8
Versionierter stroke-brush-v298.js mit begrenzter sichtbarer Ersatz-Seed-Suche, editor.js mit explizitem Direkt-Malmodus, Markierung→Farbcommit und sichtbarer Nulländerungs-Diagnose.

## V2.9.9
visible-readback.js: ID-Auswertung in Zeilenblöcken; strokeCommit übernimmt die ID-Maske der unveränderten Strichansicht.

## V2.10
smart-area.js: begrenzte geometrische Kandidaten, Formwachstum, Farbfleck, Schale und Zwischenstufen. editor.js: Hover-/Stufen-/Klick-Controller und Sichtbarkeitsnachweis; separater GPU-Highlight-Kanal.

## V2.10.1
Smart-Controller: persistente Face-ID-Auswahl, separater Schnitt-/Filterzustand, automatische Fixierung bei Navigation, frische Sichtbarkeitsprüfung beim Commit.

## V2.10.2
smart-area-v2102.js behält optional verdeckte Kandidaten; Auswahl an Modell-Epoch gebunden. Versionierter Editor, zentraler Kamera-Gesten-Hook, Touch-Übernahmeleiste und frischer Sichtbeleg beim Commit.

## V2.10.3
smart-area-v2103.js: RGB-freie geometrische Standardkandidaten; editor-v2.10.3.js: getrennte Auswahlbasis und Commit-Schutz.

## V2.11 Beta
mesh-shape-v211.js: speicherbewusste geometrische Analyse und Auswahl. mesh-shape-worker-v211.js: Worker/Cache. smart-area-v211-client.js: Worker-Adapter, legacy Farbe separat. editor-v2.11-beta.js und viewer-v2.11-beta.html: isolierte UI, bestehender Sichtschutz unverändert.

## V2.11.2 Beta
Smart-Commit trennt geometrische Face-ID-Auswahl von Kameraokklusion. Nur `visibilityScope()` erzwingt `captureVisible()`; `limitVisible` schützt weiterhin Schnitt, ausgeblendete Flächen und explizite Farb-/Flächenlocks. Dieselbe Maske gilt für lokale Restflächenbereinigung. UI zeigt den Geltungsbereich.


## V2.11.3 Beta
Pinsel-Capture speichert aktuelle Pointerpositionen in Map. Bei zweitem Touch Übergabe an zentrale Kamera-Pointermap (`pts`), Strichabbruch ohne Commit; normaler Pointerdown des zweiten Kontakts vervollständigt Pinch. Kamera verwendet bei >=2 Kontakten das erste Paar und ignoriert zusätzliche Bewegungen für die Kamera. Kein paralleler Paint- und Navigationsbesitz.


## V2.11.4 Beta
Native `button[data-file-picker]` öffnet nur sein verborgenes Input synchron im Click-Handler. `syncFilePickerButtons` spiegelt Input-Disabled-Zustände nach dem Editor-UI-Update; alle vier Inputs ohne Layout- oder Pointer-Fläche. Bestehende Import-/Foto-Change-Handler und Drag-and-drop bleiben unverändert.


## V2.11.5 Beta
Kamera nutzt vollständige Fokus-Translation in X/Y/Z. `orbitSurfaceDepth` liest einen kleinen zentralen Pixelbereich (Pick-Modus 4, Tiefe entlang Kameraachse), `nearestOrbitDepth` wählt den nächsten sichtbaren Pixel. `orbitRebase` verlegt den Drehpunkt auf den Bildschirmmittelstrahl bei dieser Tiefe, ohne die vorherige View-Matrix zu ändern. Projektion verwendet für Near/Far weiterhin die Tiefe der ursprünglichen Modellmitte. Pro Orbit-Geste einmal; Fallback auf vorherige Tiefenebene. Orthomaßstab und A/B-Fokus bleiben erhalten.


## V2.11.6 Beta
`mesh-shape-v211.js` ergänzt geometrische Kandidaten im Worker über `refineBoundary` (bounded complement-component flood, exact manifold edge adjacency, signed angles, area/perimeter support). Originalkandidaten bleiben verfügbar; kleine Ergänzung kann Startvorschau werden; breite Ergänzung ist explizite Stufe. Existing worker cache and masked-selection isolation remain unchanged. No RGB or geometry mutation.


## V2.11.7 Beta
`stroke-brush-v2117.js` sammelt sichtbare Face-ID-Kandidaten je Pinselabdruck, verbindet sie über das gesamte Strichgebiet und ergänzt optional kleinste vollständig umschlossene Farblücken. `strokeGraphData` behält nur Kantennachbarschaft und Flächeninhalt für eine Objektgruppe. Grenzen, Locks, Sichtbeweis und Undo bleiben im bestehenden Editor-Commit. Kein Ersatz der stabilen Pinseldatei.


## V2.11.8 Beta
`applyWithResidual` vereinigt einfarbige Flächenübernahmen mit `SmartResidual.find`, begrenzt Ergänzungen über Gruppen, Kanten, Schutz, Sichtbeweis und ggf. Pinselradius. Der Farbcommit bleibt einmalig im bestehenden Undo-Modell. `captureStrokeAt` nutzt temporäre Pickauflösung unter `strokeSampleScale`-Grenzen, normaler Render wird in finally wiederhergestellt.


## V2.11.9 Beta
`export-repair-v2119.js` filtert wiederholte Indizes und zugehörige RGB-Tripel in einer Exportkopie. Unbetroffene Gruppen und gültige Farbsegmente bleiben unverändert; Export nutzt bestehendes Safe3MF. `export-recovery-v2119.js` ist ein isoliertes, nur manuell gestartetes Alt-Tab-Rettungsskript, kein normaler Anwendungsbestandteil.


## V2.11.10 Beta
`export-policy-v21110.js` trennt Geometriewarnung und Export: unverändert standardmäßig, optional flächenlose Dreiecke nur in Exportkopie entfernen, bei Reparaturfehler unverändert sichern. Der bestehende 3MF-Schreiber bleibt unverändert. Erzwungener Bambu-Modus fällt ausschließlich bei Format-Inkompatibilität auf Standard-3MF zurück. Andere technische Fehler werden ehrlich gemeldet; keine falsche Erfolgsmeldung. Importhinweise nicht blockierend. Persistente Sicherung bleibt eine eigene noch offene Phase.


## V2.11.11 Beta
`ProjectBackup21111`: IndexedDB v1, Stores meta(id), geometry([id,i]), colors([id,i]); Revisionscheck und atomare Farbtransaktionen. Separates binäres Format U3DVPRJ1, JSON-Kopf plus Float32-Positions-/Original-RGB-/aktuellen RGB-Blöcken. Editor verwaltet je Sitzung dirty Blockindex-Set, eine laufende Transaktion und Folgesicherung. `applyOp` übernimmt CPU-RGB vor Sicherungsanstoß und GPU-Upload. `hydrateProject` rekonstruiert Editorgruppen/Chunks inklusive Originalfarben aus validierten Projektblöcken. `.u3dv` wird vor regulärem Import abgefangen. Lokale Sicherung und 3MF-Export unabhängig.


## V2.11.12 Beta
`project-backup-v21112.js` schreibt U3DVPRJ2: 16-Byte-Präfix (Magic, Headerlänge, Header-CRC32), JSON-Kopf mit Block-CRC32, anschließend unveränderte Positions-/Original-/aktuelle Farbbytes. Reader erkennt U3DVPRJ1 (12-Byte-Präfix, keine CRC) und V2. Prüfsumme vor Übergabe an Viewer. IndexedDB v1 und Editor-API `ProjectBackup21111` bleiben kompatibel.


## V2.11.13 Beta
`stroke-brush-v21113.js` ergänzt `collectDetail`: begrenzte Kapsel-Rasterisierung der originalen Strichsegmente, direkte Face-ID-Sammlung ohne Graph-Wachstum. Editor wählt diese Variante ausdrücklich im Detailmodus; dieselbe Stroke-Transaktion, Sichtschutz und Sicherung. `paintGapCorners` erlaubt Winkel 180° ausschließlich beim bestehenden lokal begrenzten Restflächenabschluss, nicht beim normalen Farbauftrag.


## V2.12.0 Beta
Separate UI und Editor-Controller mit CSS-Einfachmodus und explizitem Expertenzustand; vorhandene Farb-/Schnitt-/Export-/Backup-Module gemeinsam genutzt. MeshRepair212.analyze arbeitet mit unveränderten indizierten Originalkoordinaten, Vertex-Inzidenz und orientierten Kanten, begrenzter Grenzkantenliste und kleinen Dreiecks-Lochkandidaten. copyRows filtert Geometrie und beide Farbströme gemeinsam und fügt ausschließlich freigegebene Lochflächen hinzu. ProjectBackup21111.pack (U3DVPRJ2) schreibt eine neue Kopie; keine Änderung an GPU, Farb-Undo oder lokalem Quellstand. Plan an Modell-Epoch und Farbversion gebunden, nach Farboperationen verworfen.


## V2.12.1 Beta
`MeshRepair212.copyRows` kompakt pro betroffenem Originalblock (statt vieler Views mit gemeinsamen Backing-Buffern); `projectData` validiert Geometrie/RGB/Original-RGB und Gesamtzahl für receive(). `ensureRepairBackup` wartet auf erfolgreich gespeicherte aktuelle Revision; `repairPrepare` schreibt Nachher-Stand mit separater ID vor Modellwechsel. `repairReplace` übernimmt Projekt und Kamera; Fehlerpfad `repairRollback`; `undoRepair` erhält auch spätere Farbänderungen per Sicherung. `collectMarks` und `screenMarks` gruppieren Weltkoordinaten und Bildschirmprojektionen. Separates nicht interaktives SVG-Overlay, niemals GPU-Farb-/Exportkanal; Entwicklerdetails steuern Anzeige. Bereits ausgeführte Markierungen bleiben bei Farbänderungen erhalten, geplante Kandidaten werden invalidiert. Lokale Datenbank und .u3dv-Format unverändert.


## V2.12.2 Beta
`ViewerWorkflow2122.union` vereinigt sortierte Kandidaten-IDs pro Objektgruppe über kompakte Byte-Masken. `smartPinned` speichert frühere gewählte Kandidaten, `smartResult` die aktuelle Stufenliste, `smartCombined` die gemeinsame Vorschau/Commit-Menge. Nur expliziter Einfärbeauftrag übernimmt RGB-Änderungen über vorhandene Auswahl-/Undo-/Sicherungslogik. `palette` liest tatsächliche Vertex-RGB-Bytes (begrenzte Zahl unterschiedlicher Werte), `mergePalette` hält aktuelle/originale Werte verfügbar. Farbauswahl über bestehendes `paintColor`-Feld; keine geometrische Inferenz aus Palette. Reparaturmarker bleiben separate SVG-Überlagerung; Analyse öffnet Details bei Stellen, `repairShowMarks` setzt `fit`, kontrastreiche Einzel-/Clusterzeichen. Lokale Datenbank, Projektformat, Reparaturkern und Geometrieauswahl unverändert.


## V2.12.3 Beta
`repairPrepare` schließt die Entwicklerdetails und leert das SVG erst nach erfolgreicher Übernahme. `repairMarks` bleibt als Sitzungsdiagnose für `repairShowMarks` erhalten. Bei Fehler nach erfolgreichem Rollback werden vorherige Positionsdaten wieder eingesetzt.


## V2.12.4 Beta
`simpleDetailBrush` wählt den bestehenden `detail`-Modus direkt; `simpleBrush` wählt `stroke`. `simpleUI` synchronisiert vier exklusive Aktivzustände und vorhandene Sperren. Kein neuer Farbalgorithmus.


## V2.12.5 Beta
`meshsplitter-original-v2125.js` kompiliert 17 geprüfte Originalmodule 1d01328. `meshsplitter-hybrid-v2125.js` verwaltet wahlweise Original- oder kompakten Analysezustand; Teilnetzextraktion aus streng orientierter Indexnachbarschaft, Face-ID-Rückabbildung und Oversized-Memo. `mesh-shape-v2125.js` ist kompakte V2.11-Ableitung mit Original-areaZeroIndex und feinerer Zwischenleiter; Original-Quellbundle bleibt unverändert. `mesh-shape-worker-v2125.js` kopiert Antworten und trennt maskierte Requests vom Cache; `smart-area-v2125-client.js` kapselt Ressourcengrenze, Abbruch und Rückfall auf vorherigen Client. Experte → Auswahlkern zeigt tatsächlichen Pfad. RGB-unabhängige Geometrie, bestehende GPU-Picks/Mehrfachauswahl/Commit-/Undo-/Backup-Pfade. Details in Docs/MeshSplitterTransfer.md.


## V2.12.6 Beta
`mesh-boundary-rank-v2126.js` bewertet ausschließlich die Startposition in vorhandenen Kandidatenlisten anhand längengewichteter konkaver Originalkanten und physischer Flächengröße; `meshsplitter-hybrid-v2126.js` ruft den Rangkorrektor auf unmaskierten Original-/kompakten Kandidaten auf, ohne Face-IDs zu ändern. Worker `mesh-shape-worker-v2126.js` trennt Cache nach `preferBoundary`, Client `smart-area-v2126-client.js` überträgt den Modus. Expertenauswahl `original` reproduziert V2.12.5 ohne neue Rangkorrektur, `legacy` erhält V2.11. Farbspeicherung, Geometrie und Reparatur bleiben unverändert.


## V2.12.7 Beta
`MeshBoundarySmooth2127.variant` ergänzt optional eine sortierte Vorschauvariante und die zugehörigen Basis-/Variantenindizes, ohne Kandidaten zu überschreiben. `MeshSplitterHybrid2127` führt die begrenzte Randbewertung nach bisheriger Startstufenwahl auf unmaskierten Original- bzw. Kompaktkandidaten aus; Schalen-IDs werden anschließend zurückabgebildet. Neuer Worker/Client, unveränderter Originalbundle. `smartSmooth` wechselt in der bestehenden Auswahlstufenlogik zwischen Originalrand und geglätteter Vorschau; bestehende Mehrfachauswahl/Commit/Undo/Autosicherung unverändert.


## V2.12.8 Beta
`MeshThickness2128.prepare` prüft die exakte geschlossene, orientierte Einzelschale und erzeugt einen lokal begrenzten BVH; `sample` schätzt per fünf gerichteten Strahlen den lokalen Durchmesser, `select` wächst ausschließlich innerhalb des bisherigen Kandidaten, `variant` erzeugt eine optionale Teilmengenvorschau. `MeshSplitterHybrid2128` integriert dies nur auf ausdrückliche Anforderung im kleinen Originalpfad, passt bei zusätzlicher Stufe die Vorschauindizes der Randglättung an, bildet lokale Face-IDs zurück. Worker `mesh-shape-worker-v2128.js` cachet nach Dickenmodus; Client `smart-area-v2128-client.js` sendet Flag nur bei Engine `thickness`. `smartThickness` toggelt die Variante ohne Farb-/Geometrieänderung. Unveränderte Originalauswahl/Backup/Repair-Pfade.


## V2.12.9 Beta
`MeshRefine2129.plan` baut auf PaintCore.indexGroup/adjacency auf und erzeugt eine lokale, gruppenbezogene Teilungsplanung entlang der Vereinigung der markierten Flächen; geteilte Kanten werden bei beiden Face-Inzidenzen übernommen. `children` trianguliert ohne Positionsänderungen der ursprünglichen Vertices, `copyRows` schreibt kompakte neue Chunks mit identischen aktuellen/originalen Facefarben. Editor `refineSelection` prüft und bestätigt den Plan, verwendet die bestehenden Vorher-/Nachher-Sicherungs- und Modellwechselpfade, stellt Zielfarbe und Kamera soweit möglich wieder her und wechselt zum Detailpinsel. `repairReplace`/`repairRollback` akzeptieren optional den Ziel-Dock; `repairUndo.kind='refine'` und `refineUndo` nutzen die vorhandene sichere Rückkehr. Geometriewechsel invalidiert alte Face-IDs/Undo; Projektdatenformat bleibt unverändert. Keine Änderung des MeshSplitter-Kerns oder Standardfarbauftrags.


## V2.13.0 Beta
`MeshRepair2130` erweitert die vorherige Analyse um schmale gerichtete Vierkanten-Randschleifen, begrenzte geometrische Plausibilitäts-/Farbprüfung, zwei Face-Patches pro Kandidat. `copyRows` liefert `sealed` als Zahl reparierter Spalten neben `removed` und `filled`. `collectMarks`/`screenMarks` zählen `cracks` separat, SVG-Legende R/Violett. Editor `repairOptions`, `repairAnalyze` und `repairPrepare` integrieren opt-in, Grenzwerte, Bericht und konsistente Gesamtstellenzahl; unveränderte lokale Projekttransaktion und Modellübernahme. Keine Änderung der Geometrieauswahl/Netzverfeinerung oder Projektdatei-Spezifikation.


## V2.13.1 Beta
`MeshSmooth2131.analyze` plant lokal begrenzte, nicht benachbarte Vertex-Projektionen auf einen nahezu planaren geschlossenen Einring. `positions` erzeugt ausschließlich bei betroffenen Chunks neue Positionsarrays; beide Farbarrays werden beibehalten. `MeshRepair2131` erweitert den bisherigen Analyse-/Kopierpfad um `smoothing`, `smoothReason`, `smoothed` und `maxMove`; `collectMarks`/`screenMarks` zählen Glättungspunkte separat. Editor prüft Opt-in/Analysezustand, Bewegungsgrenzen, Markierungsanzahl und nutzt bestehende Vorher-/Nachher-Projekttransaktionen und Modellübernahme. Keine Änderung der Formauswahl, Farbwerkzeuge oder Projektdateispezifikation.


## V2.13.2 Beta
`MeshPolygonHoles2132` erhält exakte Randkanten und Farbcallback aus der Reparaturanalyse; berechnet 2D-Projektion, Ear-Clipping und begrenzte lokale Konfliktprüfung. `MeshRepair2132` führt Polygonvorschläge separat, verwendet die bestehende Kopie und Lochmarkierung, liefert `polygonFilled`. Editor erfordert Opt-in und aktuellen Analysezustand, zählt Polygonlöcher als eine Stelle pro Patch; bestehende sichere Übernahme/Undo unverändert. Vorherige Reparaturmodule bleiben im Repository. Keine Änderung der Formauswahl, Farbwerkzeuge oder Projektdateispezifikation.


## V2.13.3 Beta
`MeshRepair2133.analyze` klassifiziert die Kante beim ersten gültigen Face. Über vorhandene Vertex-CSR-Inzidenzen wird die kürzere Liste durchsucht; Folgefaces mit früherem gültigem Nachbarface werden übersprungen. `scanVisits` dokumentiert die algorithmische Arbeit. Keine Änderung der Reparaturplanstruktur außer Zusatzfeld, keine Änderung der Topologie, Kopier-, Sicherungs- oder Farbfunktionen. Alte Version bleibt im Repository.


## V2.13.4 Beta
`ViewerWorkflow2134.union` wählt zwischen Sparse-Sortierung, Run-Bitset und Byte-Maske, gibt sortierte eindeutige Gruppen-IDs zurück. `forEachChunk` ordnet diese linear den vorhandenen Chunk-Intervallen zu; `forEachMask` erzeugt und übergibt je Chunk genau eine Vertexattributmaske. `smartShow` registriert aktive GPU-Attribute vor Upload für Fehlercleanup, `smartStep` und identische `smartPrepare`-Treffer überspringen unnötige Neubauten; `smartCommitCurrent` nutzt typisierte lokale IDs und den unveränderten `applyWithResidual`-Pfad. Keine Änderung der MeshSplitter-Analyse oder Projektgeometrie.


## V2.14 · Lokale Reparatur

Die neue HTML-Seite bindet `editor-v214.js` auf Basis des transaktionalen V2.13.5-Editors ein. Der Importer liest bei 3MF auch paketinterne Komponentenreferenzen und überträgt Modellfarben. Neue Worker- und UI-Module arbeiten pro Importgruppe. Der Worker indexiert bei Bedarf Positionsblöcke, ermittelt orientierte Kantennachbarn, baut für räumliche Abfragen einen Morton-sortierten Bounding-Volume-Baum auf und führt Klassifikation, Oberflächenanpassung und lokale Neuvernetzung aus. Eine Worker-Instanz hält jeweils eine Gruppe. Abbruch beendet die Instanz.

Die UI zeigt temporäre VAOs für betroffene Grafikblöcke. CPU-Quellgeometrie, GPU-Picking und Farbsicherung beziehen sich während der Vorschau auf den ursprünglichen Modellstand. Nur markierte und geprüfte Dreiecke liefern Ersatzflächen. Beide gesicherten Farbströme und die Geometrie gehen durch das bestehende IndexedDB-Projektformat. Der bestehende Modellwechsel verwirft veraltete Masken und Face-IDs. [Oberflächenanpassung](LocalSurfaceRepair.md) · [Neuvernetzung](Remeshing.md)

## Sichtbare Pinselstriche und lokale Kraterprofile (R4)

Im Einfachmodus übergibt der Editor mit dem GPU-Abdruck die Blickrichtung oder bei perspektivischer Projektion die Kameraposition in Modellkoordinaten. Der Worker geht nur über gemeinsam orientierte Nachbarkanten innerhalb des sichtbaren Abdrucks und der räumlichen Reichweite. Er prüft die Kameraseite jedes Dreiecks. Der Startwinkel eines langen Strichs begrenzt dadurch die sichtbare Kraterwand nicht mehr. Die vorbereitete Markierung bleibt an die aktuelle Modellrevision gebunden.

Der Füllpinsel ermittelt die Höhe aus umlaufenden Schultern. Bei unregelmäßiger Abtastung durch Netzpunkte kann er dafür die ursprünglichen Dreiecksflächen an gerichteten Querschnitten abtasten. Geprüfte Punkte durchlaufen vor der Übernahme dieselben Rand-, Farb-, Winkel-, Wand- und Schnittprüfungen wie die übrigen Füllvorschläge.

## Lokale Rundung in V2.14 Beta R5

Beim einfachen Pinsel zeichnet der Editor die Pixel-IDs und Projektionsmatrix desselben Pick-Durchgangs auf. Der Reparaturcontroller übersetzt den begrenzten RGBA-Ausschnitt im vorhandenen Speicher in gruppenlokale Face-IDs und übergibt den Puffer an den Worker. `surface-footprint-v214.js` untersucht eingeschlossene Lücken in der Strichmaske auf demselben Bauteil. Die vollständige Auswahl mit den dabei bestätigten Kratertaschen erscheint vor dem Reparaturklick. Bei Abwahl betroffener Faces verfällt der zugehörige Nachweis.

`surface-round-v214.js` passt lokale Schultern an und erzeugt Ersatzdreiecke. Der Worker prüft die ausgegebenen Float32-Dreiecke und ihre Eltern über `surface-remesh-v214.js`. Fehlt eine geeignete Rundung, ist der bisherige lokale Füllpfad weiterhin erreichbar. Sicherung, Blockmaterialisierung beider Farbströme und Vergabe neuer Face-IDs laufen über die vorhandene Geometrietransaktion. [Bedienung](LocalSurfaceRepair.md) · [Prüfung der Neuvernetzung](Remeshing.md)

## V2.14 Beta R7 · Auswahl und automatische Füllung

Im Einfachmodus werden Pinselradius und Auswahlempfindlichkeit zu Beginn jedes Strichs erfasst. Der Detailstrich und die Bestimmung verdeckter Kraterbereiche verwenden denselben Bildschirmradius. Die geometrische Auswahlempfindlichkeit bestimmt den Winkel zwischen benachbarten sichtbaren Flächen, die Füllempfindlichkeit die Schwellen und Schulterprofile der anschließenden Auswertung.

Für die Vollmodellsuche verwendet die Oberfläche pro Objektgruppe einen Worker. `scanModel` meldet die betroffenen ursprünglichen Faces zurück. Erst dann liest die Oberfläche für diese begrenzte Menge aktuelle und ursprüngliche Farben und schickt sie mit der Scan-ID an `autoModel`. Bewegungen eines Eckpunkts betreffen sämtliche zugehörigen Dreiecke. Die Übernahme mehrerer Gruppen verwendet die gemeinsame Geometrie- und Sicherungstransaktion des Editors. [Bedienung](LocalSurfaceRepair.md)

## V2.14 Beta R8 · Kamerafreie Taschensuche

Der Gesamtmodell-Worker verbindet die vorhandene lokale Punktkorrektur mit der gefalteten Oberflächenrekonstruktion. Die Module `surface-pockets-v214.js` und `surface-neck-v214.js` liefern lokale Kandidaten aus dem Originalindex. Die Farbprüfung erfolgt nach der Geometriesuche. Im zweiten Worker-Aufruf erzeugt `rebuildPockets` nur die belegten Ersatzflächen. Der Editor verarbeitet disjunkte Punktbewegungen und Ersatzdreiecke gemeinsam mit den bisherigen Sicherungs- und Rückkehrfunktionen. Der Finder begrenzt lokale und kumulierte Arbeit und meldet ausgelassene Prüfungen. [Geometrieverfahren](Remeshing.md)

## R9 · Gemeinsame Werkzeugstärken

Die UI übergibt die vier unabhängigen Stärken als Teil des Auftrags. `surface-tools-v214.js` sucht auf dem indizierten Originalnetz nach räumlich begrenzten, rauen Formabweichungen. Der Gesamtmodellscanner nutzt dafür bei aktivem Füllwerkzeug denselben Durchgang über die Punktnachbarschaften. Die lokale Variante beschränkt bewegliche Punkte auf vollständige, markierte Dreiecksfächer. Die spätere Prüfung beider Farbströme und der physischen Bewegungsräume gilt bei jeder Stärke. In einer Übernahme können disjunkte Ersatzflächen, Anhebungen, Abtrag und Glättung gemeinsam gesichert werden. Die Vorschau bindet die Stärken an den zugehörigen Suchlauf.

## R10 · Unabhängige Flanke im Gesamtmodell

Der Worker baut einen zusätzlichen, topologisch verbundenen Suchbereich um geometrisch erkannte Taschen auf. Die erste Stufe liest die beiden Farbströme für sämtliche benötigten Quellfaces ein. In `surface-flank-v214.js` sucht die zweite Stufe nach nach innen geknickten Punktfächern und einer eigenständig belegten gesunden Schulter. Das gewählte Ersatznetz meldet die tatsächlich benötigten Rückwand- und Schulterfaces an die Zusammenführung zurück. Dort erhalten diese Flächen Vorrang gegenüber weiteren Änderungen. Alle aktiven Werkzeuge werden wie bisher in einer Geometrietransaktion zusammengeführt. [Verfahren](Remeshing.md)

## R11 · Verteilte Suche nach mehreren Mulden

Der Worker lädt `surface-field-v214.js` für die automatische Rekonstruktion. Die geometrische Vorauswahl erfasst unregelmäßige Bodenpunkte und vergleicht Paare gegenüberliegender Flächen auf zwei Radien. Die Feinsuche wechselt zwischen räumlich verteilten Kandidaten, Punkten an bestätigten Taschen und versetzten Mittelpunkten im selben zusammenhängenden Netz. Jeder Punkt benötigt eine eigene Bestätigung. Modellname, Kameradaten, Referenzpositionen und RGB-Werte gehen nicht in die Suche ein.

Die Feinauswahl ist auf 14.000 Prüfzentren und 175.000 gespeicherte lokale Dreiecksvorkommen je Objekt begrenzt. Zur Übernahme prüft der Worker höchstens 1.600 Stellen und 6.000 konkrete Flächenvorschläge. Rückwand- und Kontaktprüfungen haben gemeinsame und lokale Arbeitsgrenzen. Erst nach Rückgabe der benötigten Original-IDs prüft der Worker die tatsächlichen Farbströme und Sperren. Die Gesamtmodellreparatur reserviert zuerst die bewährten Kappen, Gegenflanken und Bewegungsräume der Punktkorrekturen. Sie schützt die für spätere Teilprüfungen erforderlichen stationären Flächen in beide Richtungen. Der Editor sichert den gesamten Plan als eine Geometrieänderung. [Netzprüfung](Remeshing.md)

## R12 · Verfolgung kurzer Rohrabschnitte im Worker

Die Geometriesuche in `surface-auto-v214.js` nutzt Kandidaten der bestehenden Feldsuche. Für Markierungen wählt `surface-worker-v214.js` über die Auswahl verteilte Startflächen. `surface-sections-v214.js` schätzt aus dem flächengewichteten Normalentensor der Kantennachbarschaft eine lokale Achse. Die kleinste Eigenrichtung muss unterscheidbar sein. Pro Ansatz werden projizierte Höhen zwischengespeichert. Jede Schnittebene folgt reziproken Originalkanten von einer Startfläche zurück zum Anfang. Der orientierte Flächeninhalt trennt Innen- und Außenseite. Der Schwerpunkt und der flächengleiche Radius dürfen sich schrittweise ändern.

Zwischen zwei Ebenen wird nur die über tatsächliche Kanten erreichbare Komponente verfolgt. Beide Schleifen müssen vollständig und eindeutig sein. Im beschnittenen Band heben sich Randkanten und Randecken bei der Euler-Prüfung auf. Das Band muss χ = 0 haben. Abzweigung, weitere Schleife, fehlender Nachbar oder mehrdeutiger Ebenentreffer beenden die Folge. Die 10 bis 25 parallelen Schnitte pro lokalem System erfassen mäßige Biegungen über bewegliche Mittelpunkte. Eine fortlaufend gedrehte Schnittebene für starke Krümmung fehlt.

`surface-depth-v214.js` übernimmt nur unregelmäßige Folgen mit zwei belastbaren Konturmodellen. Ein Plan hält Schnitte, Modelle und die sortierte Flächenmenge bis zur Farbabfrage. Die Suche ist farbunabhängig. Jetzt erst prüft der Worker an jedem vollständigen Fächer ursprüngliche und aktuelle Farben sowie Sperren. Die markierte Variante darf über den Rand hinaus messen, aber dort nichts verändern. Die Gesamtvariante reserviert zuvor bearbeitete Flächen, Anschlüsse und Stützpunkte. Konkurrierende Vorschläge werden begrenzt oder ausgelassen. Es gibt keine gemeinsame Neuoptimierung früherer Reparaturen.

Die Geometrie bleibt bis zur Übernahme unverändert. Punktverschiebungen und orientierte Ersatzdreiecke mit Elternzuordnung gehen gemeinsam durch die vorhandene Materialisierung und die gruppenübergreifende Abstandsprüfung. Erst nach den beiden Sicherungen wird die Darstellung ersetzt. Die UI misst Zeiten an Worker- und Transaktionsgrenzen. Gemeinsame Grenzen je Gruppe begrenzen die Anzahl der Verfolgungen, Flächen, Nachbarschaftsbesuche, Hindernispaare und Kontaktprüfungen. Auch bei vollständiger Erstsuche kann eine vertiefte Prüfung ihr Limit erreichen.

## R12b · Geprüfte Wandstücke am Ende eines Rohrabschnitts

`surface-arc-v214.js` arbeitet im selben Worker wie die Kontursuche. Bei einem vorzeitig endenden Ringverlauf bestimmen acht vorhandene Schnitte am Ende die örtliche Richtung. Diese Richtung begrenzt den Suchraum und die Zuordnung zur Wand. Sie gibt keinen Sollzylinder vor. Die Suche folgt den vorhandenen Kanten der nach außen gerichteten Wand. Höchstens 7.000 Dreiecke pro Fortsetzung und 60.000 Besuche für die Vorbereitung. Die Farbanforderung vereint die nötigen Dreiecke und beschränkt sie bei manueller Verwendung auf die Markierung.

Erst nach Annahme des geschlossenen Abschnitts prüft der Worker zusätzliche Punkte. Zwei getrennte Abstandsbereiche mit je 16 Richtungen liefern gegenüberliegende Stützpaare in Längs- und Umfangsrichtung. Die Schätzung berücksichtigt die verschiedenen Entfernungen der Stützpunkte, die Übereinstimmung der beiden Mediane und den lokalen Tiefenverlauf. Ein mit der Entfernung stark anwachsender Rückstand kann durch die Krümmung entstehen. Bei unklarer Zuordnung entfällt die Bewegung. Der Rahmen führt keine beliebigen Verzweigungen nach.

Erforderlich sind ein geschlossener Dreiecksfächer mit einheitlichen aktuellen und ursprünglichen Farbwerten, ein freier Strahl nach außen und eine gegenüberliegende Wand desselben Abschnitts. Der Zusatzschritt verwirft Bewegungen, deren Gegenfläche sich im selben Vorschlag bewegen würde, und sperrt verwendete Gegenflächen für alle weiteren Teilbögen. Die Maske begrenzt alle Schreibzugriffe. Der Worker prüft die eigene Gruppe. Der bestehende Abgleich mit anderen Objektgruppen erfolgt separat in `surface-ui-v214.js`.

Der Zusatzhub bleibt unter der kleineren Grenze aus 2,8 % des örtlichen Radius und dem eingestellten Höchstwert, jeweils skaliert mit der Stärke. Die gemeinsame Prüfung berücksichtigt frühere Bewegungsräume, Winkel, Flächen und Abstände. 900 Besuche pro lokaler Abtastung, drei Millionen pro Teilbogen und 14 Millionen insgesamt begrenzen die Anpassung. Bei einem Abbruch des Bogens wird kein Teilergebnis dieses Bogens übernommen. Keine weitere Kantenänderung im Zusatzschritt.

## R12c · Tiefe Mulden im Gesamtmodell

Der Worker lädt `surface-basin-v214.js` für die automatische Tiefenreparatur mit aktiver Rekonstruktion. Die Standardreparatur und der manuelle Pfad laufen wie in R12b. Die neue Stufe verarbeitet die bereits lokalisierten Gebiete des vorhandenen Gesamtscans. Der Farbabgleich erfolgt erst an einer konkreten Fläche. Die Suche erhält keine Kamera- oder Referenzpunkte.

1. An nach innen versetzten Punkten mit mehreren abrupten Neigungswechseln wächst die verbundene Fläche jeweils bis zur niedrigsten Stelle ihres aktuellen Randes. Fünf örtliche Richtungen berücksichtigen Faltungen. Der Rand muss eine einzelne Scheibe umschließen. Kontur, Normalen, unregelmäßige Bodenform und Verteilung der Knicke müssen zusammenpassen.
2. Drei Ringe mit je 16 Strahlen prüfen die Umgebung. Je Ring müssen mindestens elf Treffer auf derselben erreichbaren Außenfläche liegen, davon mindestens acht außerhalb bisheriger Eingriffe. Die quadratische Anpassung des Ausgangsprofils und diejenige seiner unveränderten Teilmenge müssen bei zwei Reichweiten zusammenpassen. Das sind überlappende Stichproben. Der geschätzte Mittelpunkt dient als Plausibilitätsprüfung. Die neue Innenfläche bleibt an den tatsächlichen Rand und dessen Neigung gebunden.
3. Die Stufe prüft die verbundene Rückwand unter den Quelldreiecken, den Abstand zum Bestand und den Raum zwischen alter und neuer Fläche. Ein zweiter räumlicher Index enthält nur die bereits geänderten Dreiecke an ihren tatsächlichen Zielpositionen. Für fremde Objektgruppen gilt weiterhin die Prüfung des gesamten eingeschlossenen Bereichs vor dem Speichern.
4. Eine neue Fläche verschiebt keine Randpunkte. Sie darf weder die bisherigen Eingriffe noch deren reservierte Stützflächen ersetzen. Hinzu kommen unveränderliche Belege der akzeptierten neuen Mulden. Die vorherigen Punktverschiebungen und die Herkunft der neuen Dreiecke bleiben erhalten. Die Anzeige unterscheidet geplante Änderungen von der erfolgreich gespeicherten Übernahme.

Die zusätzliche Suche betrachtet höchstens 8.000 Startpunkte, 28 Wachstumsschritte je Richtung, 128 Flächen je wachsender Scheibe und 4.500 verschiedene Randvarianten pro Gruppe. Bei maximal 96 neuen Mulden oder erschöpften Arbeitsbudgets endet die Suche. Für die Kombination gelten höchstens 160.000 Ersatzdreiecke. Abbruch über den bestehenden Worker. Die Vollmodellsuche kann eine Prüfgrenze erreichen, bevor jede Variante untersucht ist.

## R13 · Automatische Formprüfung im Worker

`surface-auto-v214.js` ruft beim Tiefenlauf zuerst `SurfaceReconstruct214.prepare` auf. Die Suche bewertet Richtungswechsel in den Punktnachbarschaften und verteilt bis zu 3.200 lokale Maxima über räumliche Zellen. Pro Stelle prüft sie bis zu zehn Nachbarringe. Zwei getrennte äußere Punktbänder liefern quadratische Flächen, die jeweils die Messungen des anderen Bandes erklären müssen. Scheitert diese Prüfung, kommen zwei ebene Flanken mit gemeinsamem geradem Grat infrage. Als Übergabe reichen Startindex, Ringzahl, ein kompaktes Höhenprofil für wiederholte Erhebungen und die für Farbe und Sperren benötigten Face-IDs.

Nach Standard-, Rohr- und Muldenreparatur berechnet `apply` die Form neu. Ein weiterer Durchlauf prüft höchstens 640 zu schwach gefaltete Muldenkandidaten mit abwechselnden radialen Messrichtungen. Überhänge sind hier ausgeschlossen. Beide Verfahren achten auf frühere Änderungen und reservierte Stützflächen. Der Worker liefert nur geprüfte lokale Ersetzungen. Die vorhandene Gruppenprüfung, die beiden Speichertransaktionen und der Aufbau neuer Geometrie- und Farbpuffer bleiben im Editor. Der Prüfbericht trennt untersuchte Ansätze von übernommenen Stellen und nennt erreichte Grenzen.

## R14 · Außenkontur im Worker

`surface-auto-v214.js` übergibt nach der bisherigen Vollmodellsuche die erfassten Nachbarschaften an `surface-envelope-v214.js`. Die neue Stufe arbeitet ausschließlich in der intelligenten Tiefenreparatur mit aktiver Rekonstruktion. Die geometrische Vorauswahl liefert zusätzliche Face-IDs für die beiden Farbströme. Ihre Kandidaten bleiben im Worker. Nach Rohr-, Mulden- und Formprüfung folgen die Prüfung der Außenkontur und die gemeinsame Rückgabe an die bisherige Sicherung und Übernahme.

Die Suche begrenzt sich auf 400.000 Vertices der erfassten Umgebung, höchstens 200.000 auffällige Vertices, 4.000 neue Kandidaten und insgesamt 4.600 Varianten einschließlich früherer Ersatzflächen. Pro Gruppe höchstens 160 angenommene Eingriffe in dieser Stufe und 160.000 Ersatzdreiecke insgesamt. Die übrigen Grenzen für BVH, Kontaktprüfungen und Arbeit pro Nachbarschaft gelten zusätzlich. Die ursprüngliche Auflösung bleibt erhalten. Der Bericht weist die Prüfzeit separat aus. Ein erreichtes Limit kann unbearbeitete Stellen hinterlassen.

## R15 · Automatischer Kraterverschluss im Worker

`surface-auto-v214.js` ruft beim Tiefenlauf mit aktiver Rekonstruktion die geometrische Suche aus `surface-closure-v214.js` auf. Die zusätzliche Menge für die Farbprüfung enthält die vollständigen Punktfächer der Kandidaten. Der gemeinsame Prüfbereich kann auch einer früheren Stufe erstmals den vollständigen Nachbarschaftsnachweis geben. Die Prüfung umfasst daher stets die resultierende Gesamtänderung.

Nach der Außenkontur aus R14 folgen die Verschlüsse. Der Worker verwendet deren reservierte Freiräume und den tatsächlichen Stand der Ersatzdreiecke. Das Ergebnis enthält wie bisher nur die Änderungen mit Elternbezügen, Bericht und Arbeitsgrenzen. Die UI zählt freigegebene Verschlüsse separat, meldet eine Übernahme erst nach erfolgreicher Sicherung und zeigt erreichte Grenzen weiterhin an. Der markierte Pfad bleibt getrennt. Eigene Cache-Kennung `214r15` einschließlich des neuen Moduls.

## R16 · 15.12.2026 · Bereichsprüfung nach der Randbestimmung

`editor-v214.js` liefert die bekannte Skalierung in mm je koordinierter Modelleinheit. Bei fehlender Skalierung fordert die Bedienoberfläche eine Einheit für den Filter an. Bei Wechsel der Modellgeneration wird eine manuelle Einheitenwahl verworfen. Nur der unmarkierte Tiefenlauf mit aktivem Filter übergibt `craterRange` an den Worker. Die Grenzen sind ganzzahlige Hundertstelmillimeter. Verglichen wird mit der ungerundeten räumlichen Randspannweite aus den transformierten Geometriekoordinaten.

`surface-closure-v214.js` misst den endgültigen festen Rand nach der Begrenzung auf die innere Tasche. Erst nach den bisherigen Nachweisen und Reservierungen entscheidet der Bereich über die Ausgabe. So kann beim Überspringen einer Mündung keine konkurrierende Variante derselben Tasche innerhalb der Gruppe nachrücken. Ausgeschlossene Vorschläge liefern keine Ersatzdreiecke, Eltern, Volumenboxen oder Hubwerte an die Übernahme. Die Auswahl der Größe ändert keine Modellmaße. Die UI zählt die wegen Größe ausgelassenen Vorschläge getrennt. Cache-Version `214r16`.

## R17 · Breitenfilter vor der Ausgabe

`repair-width-v214.js` verwaltet Regler, Einheit und die zusätzliche Rissprüfung. Der Editor fordert zunächst alle vierkantigen Spalten im erweiterten Suchbereich an. Erst nach der Abgrenzung zur Polygonlochsuche filtert er die Vorschläge. Eine Änderung am Filter verwirft den bisherigen Prüfplan. Ein konservativer Test der Begrenzungsboxen gegen fremde Dreiecke aller Gruppen überspringt Konflikte und unvollständig geprüfte Stellen nach 12 Millionen Dreiecksbesuchen.

`surface-groove-v214.js` schneidet die Originaldreiecke an der doppelten lokalen Anpassungsabweichung. Die flächengewichteten Momente der projizierten Teilflächen bestimmen die Hauptachse. An 33 Stationen werden zusammenhängende Querintervalle getrennt ausgewertet. Maßgeblich ist die größte 3D-Sehne zwischen den auf die Sollfläche zurückgerechneten Endpunkten. Bei der Erweiterung zählt nur der neu erfasste Anteil. Zusammengehörige Flanken verwenden das Maximum der gültigen Einzelwerte. Die Messung schätzt eine lokale Breite, bei kurzen oder stark gekrümmten Abschnitten kann sie abweichen.

`surface-auto-v214.js` behält ausgeschlossene Abschnitte bei der Belegungs- und Kontaktprüfung bei, vererbt den Ausschluss bei einer späteren gemeinsamen Konturanpassung auf den gesamten Ersatz und entfernt erst zum Schluss ihre Quellflächen, Eltern und Kinder aus dem Änderungsplan. Der Worker erhält keine Modellnamen, Farbhinweise oder Messkoordinaten als Suchkriterium.

## R18 · Ergänzung nach dem Kraterverschluss

Bei positiver Füllhöhe sammelt `surface-closure-v214.js` aus den bereits besuchten Dijkstra-Fronten bis zu 4.000 zusätzliche Randvarianten. Der erste Suchlauf, seine Reihenfolge und der Umfang des RGB-Nachweises bleiben identisch. Fehlen Farbwerte für den vollständigen Kragen, fällt die Variante aus. Auch ausgelassene Krater behalten ihren Platz und ihre Nachbarschaft gesperrt.

`surface-envelope-v214.js` prüft diese Varianten nach den bisherigen Stufen. Frühere Ersatzflächen sind fest. Die quadratische Anpassung verwendet drei Messringe und Gegenrichtungen. Nur bei tiefer, rückgefalteter Geometrie mit gut ausgerichteter Schulter darf eine flache Facettengruppe unmittelbar an der Lippe aus der Bodenprüfung herausfallen. Tiefere Facetten bleiben im Test. Es folgen Rückwandbeleg, Höhenreserve entsprechend der Randstreuung, Naht-, Abstands-, Volumen- und Kontaktprüfung.

`surface-round-v214.js` bestimmt die oberste ursprüngliche Schicht je neuem Innenpunkt. Der wirksame Anteil zwischen ihr und dem Ziel ergibt sich aus Füllhöhe mal wirksamer Reparaturstärke. Die ursprüngliche Naht bleibt fest. Eine Teilhöhe erfordert erst die Freigabe bei voller Füllhöhe und dann einen vollständigen Neuaufbau samt Kontrolllauf für den gewünschten Anteil. Bei Ablehnung bleibt der Ort reserviert. Die endgültige Gruppenkontrolle und beide Projektsicherungen bleiben verbindlich.

## R19 · Zwei geschlossene Dreiecksfächer an einem Punkt

Bei aktiver Füllhöhe erkennt `splitFans` in `surface-footprint-v214.js` zwei vollständige, disjunkte Zyklen mit reziproken, entgegengesetzt gerichteten Kanten. Für diese Zusatzsuche gelten 6 bis 24 inzidente Dreiecke pro Punkt. Die ursprüngliche Suche in `surface-closure-v214.js` läuft weiter. Bei Kontakt kann sie einmal vom selben regulären Startpunkt aus den kürzesten Kantenweg mit dem zugehörigen Eintrittsdreieck verfolgen. Höchstens 16.000 geteilte Punkte, 40.000 Wiederholungen, 20.000 untersuchte Randvarianten und 1.000 zusätzliche Vorschläge. Ein unvollständiges Verzeichnis getrennter Fächer wird verworfen.

Hinter den regulären Vorschlägen prüft `surface-envelope-v214.js` kompakte, stark gefaltete Taschen. Die Tangenten der unveränderten Randdreiecke schätzen die Zielhöhe wie beim Kraterverschluss. Ein Punktkontakt ist nur im Inneren zulässig. Genau ein vollständiger Fächer gehört zur Ersatzfläche. Der andere bleibt mindestens einen halben lokalen Mündungsradius hinter dem tiefsten Randpunkt entlang der Normalen. Seine Dreiecke müssen auch ohne die Tasche über die Außenwand erreichbar sein und werden als Stützen reserviert. Für jedes ursprüngliche Dreieck bleibt ein echter Rückwandtreffer erforderlich. Geprüft werden beide Farbströme, Schutzbereiche, Freiraum vor der Füllung, Volumen, Anschlusswinkel und Kontakte. Die reale Teilhöhe wird erneut geprüft.

Bei weniger stark gefalteten Mulden mit schrägem Rand legt `followLip` in `surface-round-v214.js` einzelne neue Stützpunkte näher an die gemessene Flanke. Nur Punkte mit genau einer eindeutigen Randkante und demselben obersten Quelldreieck kommen infrage. Die Originalnaht bleibt fest. Die Prüfung verwendet die gerundeten Float32-Koordinaten. Es gibt keine Modellnamen, Farbwerte, Ansichtskoordinaten oder Referenz-IDs als Suchkriterien.

## R20 · Lokale Korrektur an offenen Flanken

`surface-auto-v214.js` fordert Farbbelege für die Zusatzsuche separat im gemeinsamen sortierten Index an. Die früheren Suchstufen behalten ihre bisherigen zulässigen Flächen. Sperren aus dem gemeinsamen Farbnachweis bleiben wirksam. Die Zusatzsuche läuft nur im Worker für die automatische Tiefenreparatur mit aktiver Füllhöhe sowie positiver Füll- und Rekonstruktionsstärke.

`rimSites` in `surface-closure-v214.js` sucht geschlossene Fächer mit vier bis neun Dreiecken, wechselnd konkaven und konvexen Falten und einer nahen Gegenwand. Ein kurzer Weg über gemeinsame Kanten muss zur getroffenen Gegenfläche führen. Die Umgebung bleibt fest. Das Ziel liegt zwischen der ursprünglichen Mitte und dem Mittelwert der Ringpunkte. Die mittlere Flächennormale begrenzt den Hub nach der Float32-Rundung. Jede beteiligte Ausgangsfläche muss einen positiven Anteil der Verschiebung entlang ihrer eigenen Normale haben.

`applyRims` prüft Rückwand, reservierte Bereiche, beide Farbströme und den vollständig begrenzten Schritt mit `guardLift`. Bei geringerer Stärke wird der freigegebene Schritt skaliert und die Zwischenform erneut geprüft. Die vierfache Abstandsreserve wird gegen frühere Änderungen und neue Nachbarn abgegrenzt. `clearRay` durchläuft die vorhandene räumliche Baumstruktur. Zwei benachbarte von 24 schrägen Richtungen müssen vor und nach der Korrektur bis aus der Gruppe frei sein, auch gegenüber der Geometrie früherer Schritte. Bei unvollständiger Strahlprüfung entfällt die Stelle. Der Test belegt einen Außenbezug in der Gruppe. Er kann die gestalterische Absicht einer Öffnung nicht bestimmen.

Die Suche begrenzt die Arbeit nach der ersten Winkelprüfung auf 180.000 Fächer. Bei 1.400 Vorschlägen oder ab 50.000 bereits gesammelten Nachbarflächen beginnt keine weitere Aufnahme. Die Zahl neuer Vertices und Dreiecke ist null. Die bestehende Kollisionsprüfung zwischen Gruppen, Sicherung und Wiederherstellung folgen wie bisher.

## R21 · Kontur und Auswahl

`surface-ui-v214.js` setzt im einfachen Konturmodus explizite Parameter, unabhängig von verborgenen Reglern. `surface-worker-v214.js` bearbeitet `contourBand` vor der Anzeige der Markierung. Der Detailstrich muss benachbarte Stationen einer geschlossenen Profilfolge treffen. Nur vollständige Dreiecke zwischen diesen Stationen werden ergänzt. Beim Commit bleibt der markierte Bereich die Grenze.

`surface-auto-v214.js` führt zunächst den bestehenden Gesamtmodellweg einschließlich Ersatzflächen aus. Stützflächen der Gegenwand und früherer Prüfschritte bleiben gesperrt. Die weitergehende räumliche Reservierung eines Rohrabschnitts sperrt zusätzlich das freie Verfahren. `SurfaceDepth214.polish` arbeitet auf den ursprünglichen Punktindizes. Es fügt nur disjunkte Bewegungen hinzu. Ein räumlicher Index über die vorherigen Endpositionen und Ersatzflächen ergänzt die Kollisionsprüfung gegen das ursprüngliche Netz. Der vorhandene Wächter prüft unter anderem die geänderten Dreiecke und den erweiterten Verschiebungsbereich. Die strenge gruppenübergreifende Prüfung erhält die neuen Punkt-IDs als `featureVertices`.

Im Profil werden zwei versetzte Anpassungen und paarweise Messungen im Winkel- und Längsverlauf verglichen. Über die direkten Nachbarn interpolierte radiale Abweichungen mit Mean-Value-Koordinaten gleichen lineare Drift aus. Abtrag erfordert zusätzlich eine lokale Spitze in Längsrichtung. Auf freien Flächen prüfen zwei robust gewichtete quadratische Anpassungen im Tangentialkoordinatensystem das Vorzeichen. Bei einem steilen, rundum ansteigenden unregelmäßigen Boden wird nur ein Teilweg zum Randmittel erwogen. Dafür sind Rückwand und benachbarte freie Schrägstrahlen erforderlich. Die neue Stufe ändert keine Dreiecksindizes. Die früheren lokalen Ersatzflächen bleiben mit ihren beiden Farbströmen erhalten.

## R22 · Automatische Vollkörper

Der Worker lädt den neuen Geometriekern `surface-solid-v214.js` im Gesamtmodell mit aktiver Konturrekonstruktion. Die rein geometrische Suche nutzt die verfolgten Profile der Tiefenreparatur. Die zusätzlichen Flächen für die Farbprüfung werden vor den übrigen Reparaturschritten aus deren Zuordnung entfernt. Erst der Abgleich beider Farbstände und der gesperrten Punkte reserviert die geprüften Bereiche. Die bisherigen Stufen arbeiten mit diesen Sperren. Bei nachträglichen Konflikten wird einmal ohne Vollkörperreservierungen gerechnet.

Alte und neue Dreiecke jedes Mantels einschließlich des gesamten Änderungsvolumens gehen in die gruppenübergreifende Schutzprüfung ein. Die neuen Dreiecke beziehen beide Farbströme über ihre ursprünglichen Eltern. Der gesamte Vorgang nutzt dieselbe Übernahme, Projektwiederherstellung und neue Indizierung wie die Tiefenreparatur. Die frühere Beta und die stabile Seite bleiben getrennt.

## V2.14 R23 · Nachbearbeitung am Profilende

`surface-solid-v214.js` übergibt die gemessenen Endzentren und den lokalen Radius. `surface-joint-v214.js` sammelt im Worker während der Suche farbunabhängig zusätzliche Nachweise, maximal 24.000 Dreiecke je Ende und 48.000 insgesamt. `solid.reserve` entfernt zusätzliche Indizes aus dem Zugriff früherer Verfahren. Erst nach erfolgreichem `solid.combine` folgt die lokale Neuberechnung. Die Prüfregionen bleiben im Worker.

Das Prüfnetz enthält den tatsächlichen Zwischenstand mit Stützflächen, verschobenen Punkten und Ersatzdreiecken einschließlich fremder Oberflächen im räumlichen Ausschnitt. Lokale Grenzen sind 95.000 ursprüngliche und 115.000 Dreiecke insgesamt sowie 8.000 Kandidaten. Original- und aktuelle Farbgrenzen, frühere Bearbeitungen, Stützflächen und Sperren bleiben fix. Schon bei einem ausgeschöpften Prüfbudget entfällt der optionale Zusatzschritt. Unerwartete Fehler brechen die Transaktion vor der Übernahme ab. Der gemeinsame Rückgabestand enthält sortierte Punkt- und Flächenlisten, unveränderte Ersatzdaten und zusätzliche Punkte für die gruppenübergreifende Abstandsprüfung. Sicherung und Wiederherstellung bleiben gemeinsam.

## V2.14 R24 · Konturen ohne Profilvorgabe

`surface-auto-v214.js` ruft `SurfaceFreeform214.prepare` im unmarkierten Außenkonturmodus auch ohne Vollkörperfund auf. Die Suche benötigt nur Indexnachbarschaft, Punkte, Flächen und Normalen. Eine Byte-Maske pro gerichteter Kante und eine typisierte Warteschlange tragen vier wachsende Winkelstufen. Bei gleichem kleinsten Face und gleicher Komponentengröße ist eine erneute Vermessung entbehrlich, da Komponenten nur zusammenwachsen. Je Gruppe höchstens 24.000 untersuchte Komponenten, 2.500 Vorschläge, 2.000 vertieft geprüfte Stellen und 120.000 zusätzliche Farbbelege. Frühere Verfahren erhalten ihre bisherigen Eingabemengen.

`apply` prüft gegen die tatsächlich übernommenen Änderungen einschließlich Vollkörper und Anschluss. Rückwandstrahlen treffen im ursprünglichen Suchbaum auf bereits entfernte Faces. Die Sperrmenge enthält deshalb sowohl jedes verworfene Quelldreieck einer angenommenen Füllung als auch die gemessenen Gegenwände. Separate Mengen für feste Punktkontakte und echte Stützflächen lassen die zweite Hälfte einer punktberührenden Mulde nur nach vollständigem Ersatz der ersten zu. Die Detailprüfung der Schnittnaht verwendet das fertig zusammengesetzte lokale Netz. Die Schleifen teilen Prüfgrenzen für Strahlen, Kontaktpaare und Ersatzvalidierungen. Auch gescheiterte Versuche verbrauchen Budget.

Die Ergebnisdaten durchlaufen den bestehenden Worker-, Sicherungs- und Rückkehrpfad. `depth.freeform` enthält die zusätzlichen Füllungen und getrennte Zähler für Paar- und Nahtfälle. Bei den Nahtfällen bezeichnet `retired` die Zahl ersetzter Zwischendreiecke. Die Netzbilanz berücksichtigt sie einmal. Die Zuordnung beider Farbströme erfolgt über dieselben ursprünglichen Eltern-IDs. [Verfahren und Grenzen](Remeshing.md)

## R25 · Abschließende Formkorrektur

`surface-auto-v214.js` stellt im automatischen Außenkonturmodus die vorhandene geometrische Suchreihenfolge für `surface-fair-v214.js` bereit. Zusätzliche Farbflächen bleiben über die bestehende Reservierung von den Vorgängerschritten getrennt. Der Worker prüft erst die R24-Flächen und danach die lokale Korrektur. Ein separater Sammler erhält deren tragende Rückwände über Kandidatenwechsel hinweg. Die abschließende Prüfung verwendet die Bewegungsliste, beide unveränderten Farbströme und die bisherigen Prüfungen für Nachbargruppen und Sicherung. [Details](R25-Contour.md)

## R26 · 16.12.2026 · Letzte Stufe im Worker

Nach der Konturanpassung übergibt `surface-auto-v214.js` die belegten Rückwände und den vollständigen Reparaturplan an `surface-throat-v214.js`. Die Stufe setzt einen bestätigten Vollkörper mit Anschlussregion voraus. `Joint.localMesh` bildet die lokal bereits reparierte Geometrie ab. Nur erhaltene ursprüngliche Dreiecke dürfen zur neuen Tasche gehören. Die unveränderte Umgebung stützt den Verlauf. `Free.check` und `Basin.combine` prüfen und verbinden Teilpläne. `depth.throat` zählt neue Verschlüsse separat, der Worker übernimmt den kombinierten Plan in die bestehenden Prüf-, Sicherungs- und Rückkehrwege. Standardreparatur und Pinsel bleiben getrennt.

## Online-Modellbibliothek v1

Die [Modellbibliothek](../bibliothek/README.md) ist eine eigenständige Anwendung mit öffentlicher WebGL-Ansicht und serverseitiger Eigentümerprüfung. Der lokale Editor öffnet nur eine externe Seite. Ein separater Worker verwendet die vorhandenen Viewer-Codecs, erstellt Standard-3MF und STL und übergibt die Geometrie für das Vorschaubild. D1 verwaltet die Rechte und den Status, R2 enthält die privaten Datenblöcke. Der Server prüft jede Modellanfrage und streamt einen Block nach dem anderen. Der lokale Service Worker speichert keine freigegebenen Downloads.

## Bibliothek v2 · Gemeinsamer Gästezugang

Nur die Einstiegsseite ist ohne Zugang aufrufbar. Die API weist anonyme Modellanfragen vor der Modellsuche zurück. Die Kontoverwaltung der Plattform identifiziert den Eigentümer. Der davon getrennte gemeinsame Gastzugang verwendet einen gesalzenen PBKDF2-Nachweis und einen serverseitig gespeicherten Prüfwert. Gastanmeldungen erhalten ein zufälliges HttpOnly-Cookie. D1 enthält dessen SHA-256-Wert, die Passwortgeneration und das Ablaufdatum. Passwortwechsel oder Sperrung wechseln die Generation und entziehen allen bisherigen Sitzungen die Berechtigung. Private Modelle bleiben gesperrt. Die frühere Bezeichnung „public“ bezeichnet intern ausschließlich die Liste nach Anmeldung. Frühere Einzelpasswortmodelle sind nur dem Eigentümer zugänglich. Migration 0002 ergänzt zwei Tabellen ohne Modelländerungen.
