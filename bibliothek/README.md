# Modellbibliothek für den Universal 3D Viewer

[Galerie öffnen](https://modellbibliothek-3d.rvjq5mghqh.chatgpt.site/) · [Meine Modelle](https://modellbibliothek-3d.rvjq5mghqh.chatgpt.site/?verwaltung=1)

## Ein Modell teilen

1. In der [Verwaltung](https://modellbibliothek-3d.rvjq5mghqh.chatgpt.site/?verwaltung=1) mit dem hinterlegten ChatGPT-Konto anmelden. Unter **Gästepasswort** das gemeinsame Passwort zweimal eingeben und speichern. Mindestens zehn Zeichen verwenden. Bis dahin bleibt der Zugang geschlossen. Das Passwort separat an die gewünschten Gäste geben.
2. **Modell hochladen** wählen und eine Datei öffnen. Im lokalen Editor bearbeitete Modelle zuerst als 3MF exportieren. Vorschau, Name und optionalen Ordner prüfen. Die Angaben sind für berechtigte Besucher sichtbar. **Privat hochladen** speichert die erzeugten Dateien online.
3. **Zugriff** wählen und **Speichern** drücken. **In der Bibliothek** zeigt das Modell allen Gästen mit Passwort. **Mit Passwort und Link** verlangt zusätzlich den Modelllink. **Privat** erlaubt ausschließlich dem Eigentümer Zugriff. Bei Bedarf ein Ablaufdatum setzen. Es gilt einschließlich des gewählten Tages in der lokalen Zeitzone beim Speichern.
4. Zum Teilen die [Adresse der Bibliothek](https://modellbibliothek-3d.rvjq5mghqh.chatgpt.site/) oder den kopierten Modelllink weitergeben. Gäste können Modelle betrachten und als 3MF oder STL herunterladen. Sie können weder hochladen noch die Bibliothek bearbeiten.

Wer das Passwort kennt, kann es weitergeben. Mit **Passwort ändern** oder **Zugang sperren** werden alle Gastanmeldungen ungültig. Eine Sitzung gilt höchstens acht Stunden. Gäste können sich selbst abmelden. Die Verwaltung bleibt separat geschützt. Das angemeldete Eigentümerkonto hat in der Galerie auch ohne Gastpasswort Zugriff.

Mit **Verwalten** lässt sich ein einzelner Link ersetzen oder die Freigabe zurücknehmen. Eine Sperre gilt für neue Anfragen. Bereits übertragene Daten, laufende Downloads und weitergegebene Kopien bleiben außerhalb der Kontrolle der Bibliothek. Frühere Einzelpasswortmodelle sind bis zur erneuten Freigabe nur für den Eigentümer sichtbar.

## Dateien

- Die lokale Vorschau nimmt 3MF, STL, OBJ und GLB an. STL und OBJ werden in Millimetern interpretiert. Maße vor der Freigabe prüfen.
- Der Browser erzeugt ein Standard-3MF mit Geometrie und erkannten Farben, ein binäres STL in Millimetern ohne Farben und ein PNG. Slicerprofile, private Notizen, Texturen und eingebettete Projektdateien werden nicht übernommen. Herstellerspezifische Farbmarkierungen können fehlen. Die Originaldatei lokal aufbewahren.
- Obergrenzen der Anwendung sind 512 MiB Eingabe, acht Millionen Dreiecke, 320 MiB erzeugtes 3MF und 2 MiB PNG. Speicher und Laufzeit des jeweiligen Browsers können früher begrenzen. Die Bibliothek führt keine Reparatur und keine automatische Reduktion aus.

## Entwicklung

Der Ordner ergänzt einen separaten Vinext-Starter für ChatGPT Sites mit dessen serverseitigem `app/chatgpt-auth.ts`, Worker und Build-Integration. Der statische Viewer lädt keine Modelle automatisch hoch. Das Dienstkonto für die Verwaltung wird im Hosting als `LIBRARY_OWNER` mit der bestätigten E-Mail des Eigentümers eingerichtet. Keinen Wert ins Repository schreiben. Der lokale Testnutzer ist nur in der Entwicklungsumgebung auf Loopback zulässig.

- Im Viewer-Verzeichnis `node bibliothek/prepare.cjs <separates-Starterverzeichnis>` ausführen. Das kopiert Anwendung, Schema, Migrationen und öffentliche Ressourcen, baut den Import und Export aus den Viewer-Quellen neu und setzt die Bindungen für D1 und R2. Bei Änderungen an Import oder Export diesen Schritt wiederholen.
- Im Starter Abhängigkeiten installieren, alle ausstehenden SQL-Migrationen der Reihe nach auf die lokale D1 anwenden, TypeScript mit `tsc --noEmit` prüfen und den lokalen Sites-Vorschauserver mit DB und BUCKET auf 127.0.0.1 Port 4173 starten. Die Integration mit `node bibliothek/check-local.cjs <separates-Starterverzeichnis>` aus dem Viewer-Verzeichnis prüfen. Nur die lokale Testdatenbank verwenden.
- D1 speichert Rechte, Metadaten und den Uploadstatus. Der private R2-Speicher enthält Datenblöcke bis 8 MiB. Erst nach Größen- und SHA-256-Prüfung aller Teile sowie Abgleich der Prüfsummenliste wird der Eintrag als vollständig und privat angezeigt. Abgebrochene Uploads über 24 Stunden und angefangene Löschungen werden beim nächsten Upload in kleinen Gruppen erneut bereinigt.
- Jede Anfrage für Vorschau, Metadaten und Downloads prüft die aktuelle Freigabe. Ein Freigabewechsel oder Passwortwechsel ersetzt den zufälligen Link. Die globale Zugangskontrolle prüft serverseitig die Sitzung gegen die aktuelle Passwortgeneration. Pro Modell existiert kein zusätzliches Passwort. Die Freigabe schützt keine weitergegebenen Downloads.
- Bei Veröffentlichung nur den geprüften separaten Starter bauen und bereitstellen. Testdaten, lokale Modelle, Sicherungen und Zugangsdaten bleiben außerhalb des Pakets. [Prüfstand und Grenzen](../Docs/PhaseLog.md)
