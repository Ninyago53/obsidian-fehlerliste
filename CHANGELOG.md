# Änderungen

## 1.8.0

- ⌘ + + oder Strg + + öffnet in der Fehlerliste das Formular für einen neuen Fehler.
- Die Schrift vergrößerst du dort jetzt mit ⌘ + Umschalt + + oder Strg + Umschalt + +. Verkleinern bleibt bei ⌘ + − oder Strg + −.

## 1.7.1

Flüssigeres Bearbeiten von Texten:

- Ein Klick genügt, um eine Beschreibung oder Fundstelle zu bearbeiten, mit und ohne Formeln.
- Der Cursor steht dort, wo du hinklickst, auch in Texten mit Formeln, Aufzählungen, Code und Bildern.
- Beim Öffnen und Verlassen gleiten die Zeilen darunter an ihren Platz. Die angeklickte Zelle bleibt möglichst unter dem Mauszeiger.
- Der Rahmen um das bearbeitete Feld ist wieder vollständig zu sehen, und beim Tippen bleibt Abstand zum unteren Rand.

## 1.7.0

Flüssigere Tabelle:

- Die Liste springt nach einer Änderung nicht mehr nach oben, sondern bleibt bei den Einträgen, die gerade zu sehen sind.
- Änderungen, Filter und neue Einträge bauen nur noch betroffene Zeilen neu auf. Beim Öffnen erscheinen zuerst die sichtbaren Zeilen.
- Roher LaTeX-Text und farblose Felder blitzen nicht mehr kurz auf. Bilder reservieren ihren Platz, Zeilen wachsen beim Tippen sofort mit.
- Kurze Übergänge für verschobene und neue Zeilen, Dialoge und Knöpfe. Die Systemeinstellung „Bewegung reduzieren“ wird beachtet.
- In schmalen Fenstern werden die Spalten gleichmäßig schmaler, statt dass eine einzelne zusammengedrückt wird.

## 1.6.4

- Ist der Schnellfilter auf bestimmte Fächer eingestellt, wird das Fach eines neu eingetragenen Fehlers dort automatisch ergänzt. Ohne Fachfilter bleibt der Schnellfilter unverändert.

## 1.6.3

- ⌘Z nimmt nach einer Bild- oder Filteränderung nur diese Änderung zurück. Später geschriebener Text und spätere Tabellenänderungen bleiben erhalten.
- Malzeichen und Potenzen wie `2*3*4` oder `x**2 + y**2` werden nicht mehr als Fettschrift dargestellt.
- Können nach dem Anlegen eines Eintrags die Einstellungen nicht gespeichert werden, entsteht beim erneuten Speichern kein doppelter Eintrag mehr.

## 1.6.2

- „Entfernt“ in der Fächerverwaltung lässt sich per Klick ein- und ausklappen; der Zustand bleibt gespeichert.
- Die Knöpfe entfernter Fächer passen auch bei längeren Namen in eine Zeile.
- `scripts/install.py` überträgt den Entwicklungsstand in einen Vault und behält dessen Fächer.

## 1.6.1

- Entfernte Fächer lassen sich endgültig löschen; Einträge bleiben erhalten.
- Entfernte und ausgeblendete Werte sind auch per Tastatur nicht mehr wählbar.
- Nur getippte, nicht gespeicherte Fachnamen werden nicht mehr als Fach angelegt.
- Ausgeblendete Fächer werden nach dem Start von Obsidian richtig erkannt.
- Neu hinzugefügte Fächer werden sofort vorgeschlagen.
- Nach dem Speichern wird der bereits offene Listen-Tab verwendet.

## 1.5.0

Erste öffentliche Version. Übernimmt die lokal entwickelte Fehlerliste mit Fachfarben, Inline-LaTeX, automatisch ergänztem Datum, Schnellfiltern, PDF-Export, Fächerverwaltung und Glasdarstellung.

Neu für die Weitergabe:

- Einrichtungsassistent in bestehenden Vaults, der vorhandene Dateien beibehält.
- Leerer Starter-Vault mit vorbereiteten Eigenschaftstypen und Vorlage.
- Getrenntes Plugin-Paket, Installationsanleitung und Datenschutzbeschreibung.
- Reproduzierbare Downloadpakete, automatisierte Tests und Release-Workflow.
- Allgemeine Beispiel-Fächer; keine persönlichen Notizen oder Einstellungen.

Obsidian Desktop ab 1.14.4; keine offizielle Community-Veröffentlichung. Versionsabhängige interne Anbindungen sind dokumentiert.
