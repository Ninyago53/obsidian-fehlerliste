# Installation

| Deine Situation | Abschnitt |
| --- | --- |
| Ich fange neu an | [A. Vorbereiteter Vault](#a-einfachster-start-eigener-vorbereiteter-vault) |
| Ich habe schon einen Obsidian-Vault, aber noch keine Fehlerliste | [B. In einen bestehenden Vault installieren](#b-in-einen-bestehenden-vault-installieren) |
| Ich habe schon eine ältere Fehlerliste mit Einträgen | [C. Ältere Fehlerliste aktualisieren](#c-ältere-fehlerliste-aktualisieren) |
| Meine Einträge liegen in einem anderen Vault oder Ordner | [D. Vorhandene Einträge übernehmen](#d-vorhandene-einträge-übernehmen) |

Du brauchst Obsidian Desktop ab Version 1.14.4.

## A. Einfachster Start: eigener, vorbereiteter Vault

1. Öffne die [Downloads der neuesten Version](https://github.com/Ninyago53/obsidian-fehlerliste/releases/latest).
2. Lade **Fehlerliste-Starter-Vault.zip** herunter und entpacke sie. Auf macOS genügt ein Doppelklick.
3. Öffne Obsidian. Über den Vault-Wechsler unten links **Anderen Vault öffnen → Ordner als Vault öffnen** wählen.
4. Wähle den entpackten Ordner **Fehlerliste**. Nicht den übergeordneten Downloads-Ordner und nicht nur den Unterordner Fehlerliste-Notion wählen.
5. Öffne **Einstellungen → Externe Erweiterungen** (englisch **Community plugins**). Erlaube Community-Erweiterungen, wenn du den enthaltenen Code verwenden möchtest, und schalte **Fehlerliste** ein.
6. Öffne **Fehlerliste – Start** und dort **Fehlerliste öffnen**. Die Tabelle ist zunächst leer. Über **Neuer Fehler** legst du deinen ersten Eintrag an.

Die Tabelle, Eigenschaftstypen und der Vorlagenordner sind bereits vorbereitet. Aktivieren musst du die Erweiterung selbst; dafür gibt es keine Installation im Hintergrund.

## B. In einen bestehenden Vault installieren

Vorher eine Sicherung des Vaults erstellen. Lade **Fehlerliste-Plugin.zip** von den Releases herunter und entpacke sie.

### Plugin richtig ablegen

1. In Obsidian unter **Einstellungen → Externe Erweiterungen** neben den installierten Erweiterungen das Ordnersymbol wählen.
2. Den entpackten Ordner **fehlerliste-notion-farben** direkt in diesen `plugins`-Ordner kopieren.
3. So muss die Struktur aussehen:

```text
Dein Vault/
└── .obsidian/
    └── plugins/
        └── fehlerliste-notion-farben/
            ├── main.js
            ├── manifest.json
            └── styles.css
```

Keinen zusätzlichen Ordner wie „Obsidian-Erweiterung“ dazwischenschieben. Versteckte Dateien lassen sich im macOS-Finder mit **Cmd+Shift+.** anzeigen, unter Windows über **Ansicht → Anzeigen → Ausgeblendete Elemente**.

4. Obsidian neu starten und **Fehlerliste** in den externen Erweiterungen aktivieren.
5. Beim ersten Start im Einrichtungsdialog **Fehlerliste einrichten** wählen. Falls der Dialog nicht erscheint: **Cmd/Ctrl+P → Fehlerliste: Fehlerliste einrichten**.

Der Assistent ergänzt nur Dateien, die noch fehlen:

```text
Dein Vault/
├── Fehlerliste – Start.md
└── Fehlerliste-Notion/
    ├── Fehlerliste.base
    ├── Einträge/
    └── Vorlagen/
        └── Neuer Fehler.md
```

Es wird weder dein gesamter Vault ersetzt noch eine vorhandene Fehlerliste überschrieben. Falls bereits eine gleichnamige Tabelle mit abweichenden Spalten existiert, wird diese beibehalten. Ein Name, der bereits als Datei statt als benötigter Ordner existiert, muss vorab geklärt werden.

### Eigenschaftstypen bei bestehenden Vaults

Falls Auswahlfelder als normaler Text erscheinen: In einer Fehlernotiz links neben dem Eigenschaftsnamen den Typ wählen.

| Eigenschaft | Typ |
| --- | --- |
| Fehlerbeschreibung | Text |
| Fach | Liste |
| Klausur | Liste |
| Wo Fehler | Text |
| Status | Liste |
| Datum | Datum |

Obsidian verwendet Eigenschaftstypen vaultweit. Prüfe vorhandene andere Verwendungen, bevor du einen Typ änderst. Der Assistent verändert deine bisherigen Typ-Einstellungen nicht automatisch.

Die Vorlage ist optional: Unter **Einstellungen → Vorlagen** kannst du **Fehlerliste-Notion/Vorlagen** auswählen. Wenn du schon einen Vorlagenordner verwendest, behalte ihn. Das Formular und das automatische Datum funktionieren ohne Änderung dieser Einstellung.

## C. Ältere Fehlerliste aktualisieren

Deine Einträge sind normale Markdown-Dateien und liegen getrennt vom Plugin. Beim Update tauschst du nur drei Programmdateien aus.

1. **Sicherung anlegen:** Obsidian vollständig beenden (Mac: **Cmd+Q**) und den ganzen Vault-Ordner kopieren.
2. **Neue Version laden:** [Fehlerliste-Plugin.zip](https://github.com/Ninyago53/obsidian-fehlerliste/releases/latest/download/Fehlerliste-Plugin.zip) herunterladen und entpacken.
3. **Plugin-Ordner öffnen:** Im Vault zu `.obsidian/plugins/fehlerliste-notion-farben` gehen. Der Ordner `.obsidian` ist versteckt: Auf dem Mac blendet ihn **Cmd+Shift+.** im Finder ein, unter Windows **Ansicht → Anzeigen → Ausgeblendete Elemente**.
4. **Drei Dateien ersetzen:** `main.js`, `manifest.json` und `styles.css` aus dem entpackten Ordner hineinkopieren und das Überschreiben bestätigen.
5. **Obsidian öffnen.** Unter **Einstellungen → Externe Erweiterungen** steht bei **Fehlerliste** jetzt die neue Versionsnummer. Falls die Erweiterung aus ist, wieder einschalten.

| Das bleibt unberührt | Das ersetzt du |
| --- | --- |
| `Fehlerliste-Notion/Einträge/` – deine Fehler | `main.js` |
| `Fehlerliste-Notion/Bilder/` und `Fragen.md` | `manifest.json` |
| `Fehlerliste-Notion/Fehlerliste.base` – Tabelle, Filter, Spalten | `styles.css` |
| `data.json` im Plugin-Ordner – Farben und entfernte Fächer | |

**Bitte vermeiden:**

- Nicht den ganzen Plugin-Ordner löschen und neu anlegen, sonst geht `data.json` mit deinen Einstellungen verloren.
- Nicht den Starter-Vault über deinen Vault kopieren. Er enthält eine leere Tabelle und würde deine `Fehlerliste.base` ersetzen.
- Die Einrichtung musst du nicht noch einmal ausführen. Falls doch, behält sie vorhandene Dateien.

Hattest du Fächer oder Farben direkt in der alten `main.js` geändert, gehen diese Änderungen verloren. Fächer aus deinen Einträgen erkennt das Plugin trotzdem; ihre Farben stellst du unter **Fächer** neu ein.

**Zurück zur alten Version:** Die drei Dateien der [früheren Version](https://github.com/Ninyago53/obsidian-fehlerliste/releases) auf demselben Weg einsetzen.

## D. Vorhandene Einträge übernehmen

Für Einträge aus einem anderen Vault oder einem anderen Ordner:

1. Das Plugin nach Abschnitt A oder B installieren und **Fehlerliste einrichten** ausführen.
2. Obsidian beenden und die Markdown-Dateien deiner alten Einträge nach `Fehlerliste-Notion/Einträge/` **kopieren**. Die Originale behältst du, bis alles stimmt.
3. Eingefügte Bilder nach `Fehlerliste-Notion/Bilder/` kopieren und die Dateinamen beibehalten.
4. Farben und Einstellungen übernimmst du bei Bedarf, indem du die alte `data.json` in den neuen Plugin-Ordner kopierst.
5. Obsidian wieder öffnen.

Damit ein Eintrag alle Spalten füllt, braucht er oben diese Eigenschaften mit genau diesen Namen:

```yaml
---
Fehlerbeschreibung: Vorzeichen beim Umstellen vergessen
Fach:
  - Mathematik
Klausur:
  - NEIN
Wo Fehler: Blatt 3
Status:
  - mid
Datum: 2026-10-24
---
```

Fehlt eine Eigenschaft, bleibt die Spalte leer.

## Alltag

- Den Tab **Fehlerliste** anheften, wenn du ihn immer griffbereit haben möchtest.
- Mit **Neuer Fehler** oder **Cmd/Ctrl und +** eine Beschreibung eingeben. Fächer kannst du auswählen oder neu eintippen.
- **Fächer** verwaltet verfügbare und entfernte Auswahlwerte. Entfernen und endgültiges Löschen eines Fachs löschen keine Fehlernotizen.
- Über **Schnellfilter** eine Teilmenge zeigen. **PDF** exportiert die aktuelle Ansicht.
- In Textfeldern werden `$$ ... $$` inline gesetzt. Zum Weiterschreiben die gewünschte Stelle anklicken und anschließend mit Enter bestätigen oder eine andere Zelle wählen.
- Die Tabelle braucht einen sichtbaren Datumswert: Neue Dateien im Ordner **Fehlerliste-Notion/Einträge** bekommen bei laufender Erweiterung das lokale Tagesdatum. Bereits vorhandene Datumswerte werden beibehalten.

## Wenn etwas fehlt

**Nach dem Update steht noch die alte Versionsnummer da:** Obsidian ganz beenden und neu öffnen. Prüfe, ob die drei Dateien direkt in `fehlerliste-notion-farben` liegen und nicht in einem weiteren Unterordner.

**Plugin erscheint nicht:** Ordnerstruktur oben prüfen und Obsidian neu starten. Die drei Dateien müssen direkt im Plugin-Ordner liegen.

**Tabelle leer:** Neue Einträge müssen im Unterordner **Fehlerliste-Notion/Einträge** liegen. Aktive Filter prüfen. Der Starter enthält absichtlich keine persönlichen oder beispielhaften Fehlernotizen.

**Fachspalte fehlt:** Oben unter **Eigenschaften** das Feld **Fach** einblenden. Die Daten sind dadurch normalerweise nicht gelöscht.

**Formel bleibt Quelltext:** Erst die Zelle verlassen. Auf korrekt geschlossene `$$` achten. Ein Beispiel ist `$$\frac{1}{k^3}$$`.

**Neue Obsidian-Version verursacht Probleme:** Erweiterung deaktivieren und einen [Issue](https://github.com/Ninyago53/obsidian-fehlerliste/issues) mit Obsidian-/Plugin-Version und einer anonymisierten Beschreibung anlegen. Die eigentlichen Daten bleiben Markdown-Dateien.

Offizielle Grundlagen: [Obsidian-Erweiterungen aktivieren](https://docs.obsidian.md/Plugins/Getting%20started/Build%20a%20plugin), [Bases](https://obsidian.md/help/bases), [Eigenschaften](https://obsidian.md/help/properties).
