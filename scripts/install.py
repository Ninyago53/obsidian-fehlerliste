#!/usr/bin/env python3
"""Überträgt das Plugin in einen Vault: python3 scripts/install.py "/Pfad/zum/Vault"

Die Fächer- und Farbvorgaben eines bereits installierten Plugins bleiben erhalten.
data.json, Einträge und Tabelle werden nicht angefasst.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PERSONAL = ("COLORS", "SUBJECTS")


def line(name, text):
    found = re.findall(rf"^const {name} = .*$", text, re.M)
    if len(found) != 1:
        sys.exit(f"„const {name}“ nicht eindeutig gefunden – nichts geändert.")
    return found[0]


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    vault = Path(sys.argv[1]).expanduser()
    if not (vault / ".obsidian").is_dir():
        sys.exit(f"Kein Obsidian-Vault: {vault}")
    target = vault / ".obsidian" / "plugins" / "fehlerliste-notion-farben"
    code = (ROOT / "main.js").read_text(encoding="utf-8")
    installed = target / "main.js"
    if installed.exists():
        old = installed.read_text(encoding="utf-8")
        for name in PERSONAL:
            code = code.replace(line(name, code), line(name, old))
    target.mkdir(parents=True, exist_ok=True)
    installed.write_text(code, encoding="utf-8")
    for name in ("manifest.json", "styles.css"):
        shutil.copyfile(ROOT / name, target / name)
    print("Plugin übertragen. Obsidian neu laden, damit die Änderung aktiv wird.")


if __name__ == "__main__":
    main()
