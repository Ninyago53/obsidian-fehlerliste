function moveImageLine(text, oldLine, newLine, direction = 0) {
  const lines = text.split('\n');
  const index = lines.indexOf(oldLine);
  if (index < 0) throw new Error('Der Eintrag wurde inzwischen geändert. Bitte erneut versuchen.');
  lines[index] = newLine;
  const target = Math.max(0, Math.min(lines.length - 1, index + direction));
  if (target !== index) { lines.splice(index, 1); lines.splice(target, 0, newLine); }
  return lines.join('\n');
}
const { Plugin, Modal, loadPrism, Notice, TFile, normalizePath, setIcon, parseYaml, stringifyYaml, loadMathJax, renderMath, finishRenderMath } = require('obsidian');
const ROOT = 'Fehlerliste-Notion';
const SETUP_FILES = {
  "Fehlerliste-Notion/Fehlerliste.base": "filters:\n  and:\n    - 'file.ext == \"md\"'\n    - 'file.inFolder(\"Fehlerliste-Notion/Einträge\")'\nproperties:\n  note.Fehlerbeschreibung:\n    displayName: Fehler (Beschreibung)\n  note.Fach:\n    displayName: Fach\n  note.Klausur:\n    displayName: Klausur\n  note.Wo Fehler:\n    displayName: Wo fehler\n  note.Status:\n    displayName: status\n  note.Datum:\n    displayName: Datum\nviews:\n  - type: table\n    name: Fehlerliste\n    order:\n      - note.Fehlerbeschreibung\n      - note.Fach\n      - note.Klausur\n      - note.Wo Fehler\n      - note.Status\n      - note.Datum\n    sort:\n      - property: note.Datum\n        direction: DESC\n    rowHeight: medium\n    columnSize:\n      note.Fehlerbeschreibung: 500\n      note.Fach: 170\n      note.Klausur: 100\n      note.Wo Fehler: 130\n      note.Status: 110\n      note.Datum: 120\n",
  "Fehlerliste-Notion/Vorlagen/Neuer Fehler.md": "---\nFehlerbeschreibung: \"\"\nFach: []\nKlausur:\n  - NEIN\nWo Fehler: \"\"\nStatus:\n  - mid\nDatum: \"{{date:YYYY-MM-DD}}\"\n---\n## Erklärung / richtiger Lösungsweg\n\n",
  "Fehlerliste – Start.md": "# Fehlerliste\n\n[[Fehlerliste-Notion/Fehlerliste.base|→ Fehlerliste öffnen]]\n\nDeine Fehler bleiben als Markdown-Dateien lokal in diesem Vault.\n\n## Einmal aktivieren\n1. **Einstellungen → Externe Erweiterungen / Community plugins** öffnen.\n2. Community-Erweiterungen erlauben, sofern noch deaktiviert.\n3. **Fehlerliste** aktivieren.\n4. Oben die Fehlerliste öffnen. **Neuer Fehler** legt den ersten Eintrag an.\n\n## So benutzt du sie\n- **Neuer Fehler:** Beschreibung, Fach und Fundstelle eingeben. Datum ist vorausgefüllt. In der Fehlerliste geht es auch mit **Cmd/Ctrl und +**.\n- **Fächer:** Fächer hinzufügen, aus der Auswahl entfernen oder wiederherstellen.\n- **Schwere:** gravierend / mid / leicht. **Klausur:** JA / NEIN.\n- **Formeln:** z. B. `Es gilt $$\\frac{1}{k^3}$$ für große k.` – die Formel steht im Satz.\n- Formel anklicken, um den ursprünglichen Text weiterzubearbeiten.\n- **Schnellfilter:** nach Fach und Klausur filtern.\n- **PDF:** die gefilterte Liste als PDF exportieren (Desktop).\n\nDie Beispiel-Fächer kannst du an deinen Studiengang anpassen. Es sind keine persönlichen Fehlereinträge enthalten.\n\n## Vorhandener Vault\nDu musst diesen Starter-Vault nicht verwenden: Installiere das Plugin in deinem eigenen Vault und führe über **Cmd/Ctrl+P → Fehlerliste: Fehlerliste einrichten** die Einrichtung aus. Bestehende Dateien werden nicht überschrieben.\n\n[Ausführliche Anleitung](https://github.com/Ninyago53/obsidian-fehlerliste/blob/main/docs/INSTALLATION.md)\n"
};
const COLORS = {"Physik": ["hsl(272, 40%, 89%)", "hsl(272, 40%, 28%)", "hsl(272, 40%, 50%)"], "Informatik": ["hsl(6, 62%, 89%)", "hsl(6, 62%, 28%)", "hsl(6, 62%, 50%)"], "Allgemein": ["hsl(40, 5%, 89%)", "hsl(40, 5%, 28%)", "hsl(40, 5%, 50%)"], "Technische Mechanik": ["hsl(42, 60%, 89%)", "hsl(42, 60%, 28%)", "hsl(42, 60%, 50%)"], "Mathematik": ["hsl(210, 55%, 89%)", "hsl(210, 55%, 28%)", "hsl(210, 55%, 50%)"], "Elektrotechnik": ["hsl(145, 38%, 89%)", "hsl(145, 38%, 28%)", "hsl(145, 38%, 50%)"], "JA": ["hsl(5, 75%, 89%)", "hsl(5, 75%, 28%)", "hsl(5, 75%, 50%)"], "NEIN": ["hsl(145, 38%, 89%)", "hsl(145, 38%, 28%)", "hsl(145, 38%, 50%)"], "gravierend": ["hsl(5, 75%, 89%)", "hsl(5, 75%, 28%)", "hsl(5, 75%, 50%)"], "mid": ["hsl(42, 65%, 89%)", "hsl(42, 65%, 28%)", "hsl(42, 65%, 50%)"], "leicht": ["hsl(145, 38%, 89%)", "hsl(145, 38%, 28%)", "hsl(145, 38%, 50%)"]};
const SUBJECTS = ["Physik", "Informatik", "Allgemein", "Technische Mechanik", "Mathematik", "Elektrotechnik"];
function zoomStep(event) {
  // With Shift, the plus key of a German keyboard reports "*".
  const shiftedPlus = event.shiftKey && event.key === '*' && event.code === 'BracketRight';
  if (event.key === '+' || event.key === '=' || event.code === 'NumpadAdd' || shiftedPlus) return 10;
  if (event.key === '-' || event.code === 'NumpadSubtract') return -10;
  return 0;
}
// In the list, Cmd/Ctrl and the plus key add an entry; together with Shift they enlarge the text.
function isNewEntryKey(event) {
  return zoomStep(event) > 0 && !event.shiftKey;
}
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function paint(el, value, dot=false, customColor) {
  const c = customColor || COLORS[value];
  if (!c) return;
  const key = `${c.join()}|${dot}`;
  if (el.flnPaint === key && el.classList.contains('fln-pill')) return;
  el.flnPaint = key;
  el.classList.add('fln-pill');
  el.classList.toggle('fln-dot', dot);
  el.style.setProperty('--fln-bg', c[0]);
  el.style.setProperty('--fln-text', c[1]);
  el.style.setProperty('--fln-dot', c[2]);
}


const TEXT_PROPERTIES = new Set(['Fehlerbeschreibung', 'Wo Fehler']);
const OPTION_KEYS = ['fach', 'klausur', 'status'];
// Quick filters live in the view's own filter list in the .base file, recognisable by this shape.
const QUICK_FILTERS = { Fach: /^note\.Fach\.containsAny\((.*)\)$/, Klausur: /^note\.Klausur\.containsAny\((.*)\)$/ };
// Columns may be resized by hand, but together never wider than the visible table.
const DESCRIPTION = 'note.Fehlerbeschreibung';
const DESCRIPTION_MIN = 150;
// Parts of the page this plugin decorates; everything else may change without any work here.
const WATCHED = '.bases-view, .bases-embed, .bases-header, .suggestion-container';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function inlineMath(source) {
  // Keep the argument grouped so powers and nested fractions retain their scope.
  return source.replace(/\\boxed\s*(?=\{)/g, '').trim().replace(/\s*\r?\n\s*/g, ' ');
}
function mathParts(text) {
  const parts = [];
  let last = 0;
  const pattern = /(?<!\\)(?:\$\$([\s\S]+?)(?<!\\)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?![\s$])([^\n$]+?)(?<![\\\s])\$)/g;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index) });
    parts.push({ math: inlineMath(match.slice(1).find(value => value !== undefined)), original: match[0] });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
function pastedMath(clipboard, doc) {
  const plain = clipboard.getData('text/plain');
  const html = clipboard.getData('text/html');
  let text = plain;
  if (/application\/x-tex|data-math=|data-latex=/i.test(html)) {
    const template = doc.createElement('template');
    template.innerHTML = html;
    const root = template.content;
    let found = false;
    for (const node of root.querySelectorAll('[data-math], [data-latex], .katex, math')) {
      if (!root.contains(node)) continue;
      const source = node.querySelector('annotation[encoding="application/x-tex"]')?.textContent ||
        node.dataset.latex || node.dataset.math;
      if (!source) continue;
      const wrapper = node.closest('.katex-display') || node;
      wrapper.replaceWith('\\(' + source + '\\)');
      found = true;
    }
    if (found) {
      root.querySelectorAll('script,style').forEach(node => node.remove());
      root.querySelectorAll('br').forEach(node => node.replaceWith('\n'));
      root.querySelectorAll('p,div,li,tr,h1,h2,h3,pre').forEach(node => node.after('\n'));
      text = root.textContent.trim();
    }
  }
  const parts = mathParts(text);
  if (!parts.some(part => 'math' in part)) {
    if (!/^\s*(?:[^\n=]{1,30}=\s*)?\\(?:boxed|frac|dfrac|sqrt|sum|int|begin|lim|vec|partial|alpha|beta|gamma|theta)\b/.test(text)) return null;
    return '$$' + inlineMath(text) + '$$';
  }
  const result = parts.map(part => 'math' in part ? '$$' + part.math + '$$' : part.text).join('');
  return result === plain ? null : result;
}
function formattedParts(text) {
  return mathParts(text).flatMap(part => {
    if ('math' in part) return [part];
    const parts = []; let last = 0;
    const pattern = /(?<![\\*])(\*\*|\*)(?!\s|\*)([^*]*?\S)(?<!\\)\1(?!\*)/g;
    for (const match of part.text.matchAll(pattern)) {
      // Operands on both sides mean multiplication or a power (2*3*4, x**2 + y**2), not bold.
      if (/[\p{L}\p{N}_)\]]$/u.test(part.text.slice(0, match.index)) &&
        /^[\p{L}\p{N}_(\[]/u.test(part.text.slice(match.index + match[0].length))) continue;
      if (match.index > last) parts.push({ text: part.text.slice(last, match.index) });
      parts.push({ bold: match[2] });
      last = match.index + match[0].length;
    }
    if (last < part.text.length) parts.push({ text: part.text.slice(last) });
    return parts;
  });
}
function appendFormattedPart(parent, part) {
  const doc = parent.ownerDocument;
  if ('bold' in part) {
    const strong = doc.createElement('strong'); strong.textContent = part.bold.replace(/=>/g, '⇒'); parent.appendChild(strong);
  } else if ('text' in part) parent.appendChild(doc.createTextNode(part.text.replace(/=>/g, '⇒')));
  else {
    // Use full-size fractions while keeping the formula in the surrounding line.
    try { parent.appendChild(renderMath(`\\displaystyle ${part.math}`, false)); }
    catch (_) { parent.appendChild(doc.createTextNode(part.original)); }
  }
}
// Finds the place in the original text that belongs to a position in its formatted preview.
function sourceOffset(preview, text, node, offset) {
  if (node.nodeType === 1) {
    const child = node.childNodes[offset];
    if (child) { node = child; offset = 0; }
    else { while (node.lastChild) node = node.lastChild; offset = node.nodeValue?.length || 0; }
  }
  const formulas = [];
  let at = 0;
  for (const part of mathParts(text)) {
    const length = (part.original ?? part.text).length;
    if ('math' in part) formulas.push([at, at + length]);
    at += length;
  }
  let position = 0;
  const visit = current => {
    const hit = current === node || (current.nodeType === 1 && current.contains(node));
    if (current.nodeType === 3) {
      // The preview shows arrows for => and leaves out markers; the rest is the original text.
      const plain = value => value.replace(/⇒/g, '=>');
      let start = text.indexOf(plain(current.nodeValue), position), convert = plain;
      if (start < 0) { convert = value => value; start = text.indexOf(current.nodeValue, position); }
      if (start < 0) return hit ? position : null;
      if (hit) return start + convert(current.nodeValue.slice(0, offset)).length;
      position = start + convert(current.nodeValue).length;
      return null;
    }
    const name = current.nodeName.toLowerCase();
    if (name === 'mjx-container') {
      const formula = formulas.find(([start]) => start >= position);
      if (formula) position = formula[1];
      return hit ? position : null;
    }
    if (current.classList?.contains('fln-image')) {
      const start = text.indexOf('![[', position), end = text.indexOf(']]', start);
      if (start >= 0 && end >= 0) position = end + 2;
      return hit ? position : null;
    }
    if (current.classList?.contains('fln-line-marker')) return hit ? position : null;
    for (const child of current.childNodes) {
      const found = visit(child);
      if (found !== null) return found;
    }
    return hit ? position : null;
  };
  return visit(preview) ?? text.length;
}
let prism;
function formattedLines(text) {
  const result = [];
  let start = 0;
  const blocks = /^[ \t]*```([\w+-]*)[ \t]*\r?\n([\s\S]*?)^[ \t]*```[ \t]*\r?$/gm;
  for (const match of text.matchAll(blocks)) {
    if (match.index > start) result.push(...proseLines(text.slice(start, match.index).replace(/\r?\n$/, '')));
    const language = match[1].toLowerCase();
    const code = match[2].replace(/\r?\n$/, '');
    if (!language || language === 'py' || language === 'python') {
      const python = [];
      appendPythonLines(python, code);
      result.push(...python);
    } else {
      result.push({ code, language, parts: [] });
    }
    start = match.index + match[0].length;
    if (text[start] === '\n') start++;
    if (!language || language === 'py' || language === 'python') {
      // Older entries store the explanation directly below the fence without a hash.
      const following = /^([^\r\n]+)(?:\r?\n|$)/.exec(text.slice(start));
      if (following && !/^\s*(?:```|!\[\[|--|==>)/.test(following[1]) && !/[\t$]/.test(following[1])) {
        const previous = result.at(-1);
        if (!code.trim() || !previous || previous.solution) continue;
        addSolution(result, following[1]);
        start += following[0].length;
      }
    }
  }
  if (start < text.length || !result.length) result.push(...proseLines(text.slice(start)));
  return result;
}
function appendPythonLines(result, code) {
  // Skip quoted strings, including multiline literals, before looking for comments.
  const tokens = /"{3}[\s\S]*?"{3}|'{3}[\s\S]*?'{3}|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\r\n]*/g;
  let start = 0;
  for (const match of code.matchAll(tokens)) {
    if (!match[0].startsWith('#')) continue;
    const before = code.slice(start, match.index).replace(/[ \t]+$/, '');
    if (before.trim()) result.push({ code: before.replace(/\r?\n$/, ''), language: 'python', parts: [] });
    addSolution(result, match[0]);
    start = match.index + match[0].length;
    if (code[start] === '\r') start++;
    if (code[start] === '\n') start++;
  }
  if (start < code.length) result.push({ code: code.slice(start), language: 'python', parts: [] });
}
function addSolution(lines, text) {
  const solution = text.replace(/^\s*#+\s*/, '').trim();
  if (!solution) return;
  const previous = lines.at(-1);
  if (previous?.code && !previous.solution) previous.solution = solution;
  else lines.push({ code: solution, language: 'python', parts: [] });
}
function appendCode(parent, line) {
  const code = parent.createEl('code');
  const grammar = prism?.languages[line.language];
  if (!grammar || !Object.hasOwn(prism.languages, line.language) || typeof grammar !== 'object') {
    code.textContent = line.code;
    return;
  }
  const append = (el, token) => {
    if (typeof token === 'string') el.appendText(token);
    else if (Array.isArray(token)) token.forEach(child => append(el, child));
    else append(el.createSpan({ cls: 'fln-' + token.type }), token.content);
  };
  append(code, prism.tokenize(line.code, grammar));
}
function proseLines(text) {
  const lines = [{ parts: [] }];
  // A formula stays one token, even when its LaTeX source spans several lines.
  for (const part of mathParts(text)) {
    if ('math' in part) { lines[lines.length - 1].parts.push(part); continue; }
    part.text.split(/\r?\n/).forEach((text, index) => {
      if (index) lines.push({ parts: [] });
      lines[lines.length - 1].parts.push({ text });
    });
  }
  const result = [];
  const isTableRow = line => line.parts.some(part => part.text?.includes('\t'));
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (isTableRow(line) && lines[index + 1] && isTableRow(lines[index + 1])) {
      const rows = [];
      do {
        const cells = [[]];
        const parts = lines[index].parts;
        for (const [i, part] of parts.entries()) {
          if ('math' in part) { cells[cells.length - 1].push(part); continue; }
          const value = i === parts.length - 1 ? part.text.replace(/\\ *$/, '') : part.text;
          value.split('\t').forEach((segment, column) => {
            if (column) cells.push([]);
            cells[cells.length - 1].push(...formattedParts(segment));
          });
        }
        rows.push(cells);
        index++;
      } while (lines[index] && isTableRow(lines[index]));
      index--;
      result.push({ rows, parts: rows.flat(2) });
      continue;
    }
    result.push(line);
    const first = line.parts[0];
    const marker = first && 'text' in first && /^[\t ]*(--(?!-)|==>)[\t ]*/.exec(first.text);
    if (marker) {
      line.marker = marker[1] === '--' ? '•' : '⇒';
      first.text = first.text.slice(marker[0].length);
    }
    line.parts = line.parts.flatMap(part => 'math' in part ? [part] : formattedParts(part.text));
  }
  return result;
}
function appendFormattedLines(parent, lines, renderImage) {
  const doc = parent.ownerDocument;
  for (const line of lines) {
    if ('code' in line) {
      if (line.solution) {
        const pair = parent.createDiv('fln-code-pair');
        appendCode(pair, line);
        pair.createSpan({ text: ' ⇒ ' });
        appendCode(pair, { code: line.solution, language: line.language });
      } else {
        appendCode(parent.createEl('pre', { cls: 'fln-code' }), line);
      }
      continue;
    }
    if (line.rows) {
      const table = doc.createElement('table');
      table.className = 'fln-description-table';
      const head = table.createTHead();
      const body = table.createTBody();
      line.rows.forEach((cells, index) => {
        const row = (index ? body : head).insertRow();
        for (const parts of cells) {
          const cell = doc.createElement(index ? 'td' : 'th');
          for (const part of parts) appendFormattedPart(cell, part);
          row.appendChild(cell);
        }
      });
      parent.appendChild(table);
      continue;
    }
    if (renderImage && line.parts.length === 1 && 'text' in line.parts[0] && renderImage(parent, line.parts[0].text)) continue;
    const row = doc.createElement('div'); row.className = 'fln-formatted-line';
    if (line.marker) {
      row.classList.add('fln-indented-line');
      const marker = doc.createElement('span'); marker.className = 'fln-line-marker';
      marker.textContent = line.marker; row.appendChild(marker);
    }
    const content = doc.createElement('span'); content.className = 'fln-line-content';
    for (const part of line.parts) appendFormattedPart(content, part);
    row.appendChild(content); parent.appendChild(row);
  }
}
function wrapBoldSelection(editor) {
  const doc = editor.ownerDocument;
  if (!editor.isContentEditable) {
    const start = editor.selectionStart, end = editor.selectionEnd;
    if (start == null || end == null) return;
    const replacement = `*${editor.value.slice(start, end)}*`;
    // insertText participates in the native undo history in Obsidian's Chromium.
    if (!doc.execCommand('insertText', false, replacement)) {
      editor.setRangeText(replacement, start, end, 'end');
      editor.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
    }
    editor.setSelectionRange(start + 1, end + 1);
    return;
  }
  const selection = doc.getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (!editor.contains(range.startContainer) || !editor.contains(range.endContainer)) return;
  const replacement = `*${selection.toString()}*`;
  if (!doc.execCommand('insertText', false, replacement)) {
    range.deleteContents();
    const text = doc.createTextNode(replacement); range.insertNode(text);
    range.setStart(text, text.length); range.collapse(true);
    selection.removeAllRanges(); selection.addRange(range);
    editor.dispatchEvent(new doc.defaultView.Event('input', { bubbles: true }));
  }
}

class ImageFullscreen extends Modal {
  constructor(app, src) { super(app); this.src = src; }
  onOpen() {
    this.modalEl.addClass('fln-image-fullscreen');
    this.contentEl.createEl('img', { attr: { src: this.src, alt: 'Bild in Vollbildansicht' } });
    this.contentEl.addEventListener('click', event => {
      if (event.target === this.contentEl) this.close();
    });
  }
  onClose() { this.contentEl.empty(); }
}
class NewError extends Modal {
  constructor(app, plugin) { super(app); this.plugin = plugin; }
  onOpen() {
    const c = this.contentEl;
    this.modalEl.addClass('fln-glass-modal');
    c.addClass('fln-form');
    c.createEl('h2', { text: 'Neuer Fehler' });
    const fields = {};
    const defaults = this.plugin.lastEntryDefaults();
    const field = (label, type, options) => {
      const row = c.createDiv('fln-field');
      const caption = row.createEl('label', { text: label });
      const el = row.createEl(type === 'textarea' ? 'textarea' : type === 'select' ? 'select' : 'input');
      el.id = `fln-${Object.keys(fields).length}`; caption.htmlFor = el.id;
      if (type === 'subject') {
        el.type = 'text'; el.value = options.includes(defaults.Fach) ? defaults.Fach : this.plugin.lastUsedSubject(options);
        const list = row.createEl('datalist'); list.id = `${el.id}-options`;
        el.setAttribute('list', list.id);
        el.setAttribute('placeholder', 'Fach auswählen oder neues Fach eingeben');
        for (const value of options) list.createEl('option', { value });
        const preview = row.createSpan();
        const refresh = () => {
          const value = el.value.trim(); preview.textContent = value;
          // Only a saved entry may register a subject, not every text typed here.
          if (value) paint(preview, value, false, this.plugin.subjectColor(value, false));
        };
        el.addEventListener('change', refresh); refresh();
      } else if (type === 'select') {
        const selected = defaults[label === 'status' ? 'Status' : label];
        if (selected && !options.includes(selected)) options = [...options, selected];
        for (const value of options) el.createEl('option', { value, text: value });
        if (selected) el.value = selected;
        const preview = row.createSpan();
        const refresh = () => { preview.textContent = el.value; paint(preview, el.value, label !== 'Fach'); };
        el.addEventListener('change', refresh); refresh();
      } else if (type !== 'textarea') el.type = type;
      if (type === 'text' || type === 'textarea') el.setAttribute('autocomplete', 'off');
      fields[label] = el;
      return el;
    }
    const descriptionEditor = field('Fehler (Beschreibung)', 'textarea');
    const codeButton = c.createEl('button', { text: 'Python-Code', type: 'button' });
    codeButton.onclick = () => {
      const { selectionStart: start, selectionEnd: end, value } = descriptionEditor;
      const prefix = (start && value[start - 1] !== '\n' ? '\n' : '') + '```python\n';
      const suffix = '\n```' + (end < value.length && value[end] !== '\n' ? '\n' : '');
      descriptionEditor.focus();
      descriptionEditor.setRangeText(prefix + value.slice(start, end) + suffix, start, end);
      descriptionEditor.setSelectionRange(start + prefix.length, end + prefix.length);
      descriptionEditor.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const imagePreview = c.createDiv('fln-form-images');
    const refreshImages = () => {
      imagePreview.empty();
      for (const line of descriptionEditor.value.split('\n')) this.plugin.renderImage(imagePreview, line, async (oldLine, newLine, direction) => {
        descriptionEditor.value = moveImageLine(descriptionEditor.value, oldLine, newLine, direction);
        refreshImages();
      });
    };
    descriptionEditor.addEventListener('input', refreshImages);
    c.createEl('p', { text: 'Bilder mit ⌘V einfügen. Unter dem Text kannst du ihre Größe und Position ändern.', cls: 'fln-caption' });
    field('Fach', 'subject', this.plugin.usedSubjects());
    field('Klausur', 'select', this.plugin.availableOptions('klausur', ['NEIN', 'JA']));
    field('Wo fehler', 'text').value = defaults['Wo Fehler'] || '';
    field('status', 'select', this.plugin.availableOptions('status', ['mid', 'gravierend', 'leicht']));
    field('Datum', 'date').value = today();
    const save = c.createEl('button', { text: 'Fehler speichern', cls: 'mod-cta' });
    save.title = 'Fehler speichern (⌘+Enter)';
    c.onkeydown = event => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat && !save.disabled) save.click();
    };
    save.addEventListener('click', async () => {
      if (descriptionEditor.dataset.imagePending) return new Notice('Das Bild wird noch eingefügt.');
      const description = fields['Fehler (Beschreibung)'].value.trim();
      if (!description) return new Notice('Bitte eine Fehlerbeschreibung eingeben.');
      const subject = fields.Fach.value.trim();
      if (this.plugin.hiddenSubjects.has(subject)) return new Notice('Dieses Fach ist ausgeblendet. Du kannst es unter „Fächer“ wieder einblenden.');
      if (!subject) return new Notice('Bitte ein Fach auswählen oder neu eingeben.');
      const date = fields.Datum.value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Notice('Bitte ein gültiges Datum auswählen.');
      save.disabled = true;
      try {
        await this.plugin.createEntry({ Fehlerbeschreibung: description, Fach: [subject], Klausur: [fields.Klausur.value], 'Wo Fehler': fields['Wo fehler'].value.trim(), Status: [fields.status.value], Datum: date });
        this.close();
        new Notice('Fehler gespeichert.');
        this.plugin.showList().catch(error => new Notice(`Die Fehlerliste konnte nicht geöffnet werden: ${error.message}`));
      } catch (e) { new Notice(`Speichern fehlgeschlagen: ${e.message}`); save.disabled = false; }
    });
  }
  onClose() { this.contentEl.empty(); }
}
class ConfirmDelete extends Modal {
  constructor(app, name, onConfirm) { super(app); this.name = name; this.onConfirm = onConfirm; }
  onOpen() {
    const c = this.contentEl;
    this.modalEl.addClass('fln-glass-modal');
    c.createEl('h2', { text: 'Eintrag löschen?' });
    c.createEl('p', { text: `„${this.name}“ wird in den Papierkorb verschoben.`, cls: 'fln-caption' });
    const buttons = c.createDiv('modal-button-container');
    buttons.createEl('button', { text: 'Abbrechen' }).addEventListener('click', () => this.close());
    const confirm = buttons.createEl('button', { text: 'Löschen', cls: 'mod-warning' });
    confirm.addEventListener('click', () => { this.close(); this.onConfirm(); });
  }
  onClose() { this.contentEl.empty(); }
}
class ConfirmSubjectDelete extends Modal {
  constructor(app, name, count, onConfirm) { super(app); this.name = name; this.count = count; this.onConfirm = onConfirm; }
  onOpen() {
    const c = this.contentEl;
    this.modalEl.addClass('fln-glass-modal');
    c.createEl('h2', { text: 'Fach endgültig löschen?' });
    c.createEl('p', { text: `„${this.name}“ wird noch in ${this.count} ${this.count === 1 ? 'Eintrag' : 'Einträgen'} verwendet. Die Einträge bleiben erhalten, das Fach verschwindet aber aus allen Listen. Zurückholen kannst du es nur, indem du es neu hinzufügst.`, cls: 'fln-caption' });
    const buttons = c.createDiv('modal-button-container');
    buttons.createEl('button', { text: 'Abbrechen' }).addEventListener('click', () => this.close());
    const confirm = buttons.createEl('button', { text: 'Endgültig löschen', cls: 'mod-warning' });
    confirm.addEventListener('click', () => { this.close(); this.onConfirm(); });
  }
  onClose() { this.contentEl.empty(); }
}
class SubjectManager extends Modal {
  constructor(app, plugin) { super(app); this.plugin = plugin; }
  onOpen() {
    this.modalEl.addClass('fln-glass-modal');
    const c = this.contentEl; c.addClass('fln-subject-manager'); c.empty();
    c.createEl('h2', { text: 'Fächer verwalten' });
    c.createEl('p', { text: 'Entfernte Fächer und Werte verschwinden aus der Auswahl. Unter „Entfernt“ kannst du Fächer endgültig löschen. Deine bisherigen Einträge behalten ihre Zuordnung.', cls: 'fln-caption' });
    const addRow = c.createDiv('fln-subject-add');
    const input = addRow.createEl('input', { type: 'text', attr: { placeholder: 'Neues Fach', 'aria-label': 'Neues Fach', autocomplete: 'off' } });
    const add = addRow.createEl('button', { text: 'Hinzufügen', cls: 'mod-cta' });
    add.addEventListener('click', async () => {
      const name = input.value.trim();
      if (!name) return;
      add.disabled = true;
      try { this.plugin.subjectColor(name); await this.plugin.addSubject(name); this.onOpen(); }
      catch (_) { add.disabled = false; new Notice('Das Fach konnte nicht gespeichert werden.'); }
    });
    // Removed values fold away; the state is kept for the next time the dialog opens.
    const foldable = (key, title) => {
      const details = c.createEl('details', { cls: 'fln-subject-fold' });
      details.open = !this.plugin.settings.foldedSections?.[key];
      details.createEl('summary').createEl('h3', { text: title });
      details.addEventListener('toggle', () => {
        const folded = this.plugin.settings.foldedSections || {};
        if (Boolean(folded[key]) === !details.open) return;
        this.plugin.updateSettings({ foldedSections: { ...folded, [key]: !details.open } })
          .catch(() => new Notice('Die Ansicht konnte nicht gespeichert werden.'));
      });
      return details;
    };
    for (const removed of [false, true]) {
      const values = this.plugin.subjects(true).filter(name => this.plugin.isSubjectRemoved(name) === removed);
      if (!values.length) continue;
      const section = removed ? foldable('fach', 'Entfernt') : c;
      if (!removed) c.createEl('h3', { text: 'Verfügbar' });
      for (const name of values) {
        const row = section.createDiv('fln-subject-row');
        const label = row.createSpan({ text: name });
        paint(label, name, false, this.plugin.subjectColor(name));
        const count = removed ? this.plugin.subjectEntryCount(name) : 0;
        const color = row.createEl('input', { type: 'color', cls: 'fln-subject-color', attr: { 'aria-label': `Farbe für ${name}`, title: 'Fachfarbe ändern' } });
        const context = document.createElement('canvas').getContext('2d');
        context.fillStyle = this.plugin.subjectColor(name)[2];
        color.value = context.fillStyle;
        color.addEventListener('change', async () => {
          color.disabled = true;
          try {
            await this.plugin.setSubjectColor(name, color.value);
            paint(label, name, false, this.plugin.subjectColor(name));
          } catch (_) { new Notice('Die Farbe konnte nicht gespeichert werden.'); }
          finally { color.disabled = false; }
        });
        const hidden = this.plugin.hiddenSubjects.has(name);
        const visibility = row.createEl('button', { text: hidden ? 'Einblenden' : 'Dauerhaft ausblenden' });
        visibility.onclick = async () => {
          visibility.disabled = true;
          try { await this.plugin.setSubjectHidden(name, !hidden); this.onOpen(); }
          catch (error) { visibility.disabled = false; new Notice(error.message); }
        };
        // Color and visibility only matter for removed subjects that entries still use.
        if (removed && !hidden && !count) { color.remove(); visibility.remove(); }
        const button = row.createEl('button', { text: removed ? 'Wiederherstellen' : 'Entfernen' });
        button.addEventListener('click', async () => {
          button.disabled = true;
          try { await this.plugin.setSubjectRemoved(name, !removed); this.onOpen(); }
          catch (_) { button.disabled = false; new Notice('Die Änderung konnte nicht gespeichert werden.'); }
        });
        if (!removed) continue;
        const purge = row.createEl('button', { text: 'Endgültig löschen', cls: 'fln-subject-delete' });
        const remove = async () => {
          purge.disabled = true;
          try { await this.plugin.deleteSubject(name); new Notice(`„${name}“ endgültig gelöscht.`); this.onOpen(); }
          catch (error) { purge.disabled = false; new Notice(`Löschen fehlgeschlagen: ${error.message}`); }
        };
        purge.addEventListener('click', () => count ? new ConfirmSubjectDelete(this.app, name, count, remove).open() : remove());
      }
    }
    for (const [key, title] of [['klausur', 'Klausur'], ['status', 'Status']]) {
      const values = this.plugin.settings.removedOptions[key];
      if (!values.length) continue;
      const section = foldable(key, `Entfernt – ${title}`);
      for (const name of values) {
        const row = section.createDiv('fln-subject-row');
        paint(row.createSpan({ text: name }), name, true);
        const button = row.createEl('button', { text: 'Wiederherstellen' });
        button.addEventListener('click', async () => {
          button.disabled = true;
          try { await this.plugin.setOptionRemoved(key, name, false); this.onOpen(); }
          catch (_) { button.disabled = false; new Notice('Die Änderung konnte nicht gespeichert werden.'); }
        });
      }
    }
  }
  onClose() { this.contentEl.empty(); }
}

class SetupModal extends Modal {
  constructor(app, plugin) { super(app); this.plugin = plugin; }
  onOpen() {
    this.modalEl.addClass('fln-glass-modal');
    this.contentEl.createEl('h2', { text: 'Deine Fehlerliste einrichten' });
    this.contentEl.createEl('p', { text: 'Erstellt die Tabelle, einen Ordner für Einträge und eine Vorlage. Vorhandene Dateien werden behalten.', cls: 'fln-caption' });
    const button = this.contentEl.createEl('button', { text: 'Fehlerliste einrichten', cls: 'mod-cta' });
    button.addEventListener('click', async () => {
      button.disabled = true;
      try { await this.plugin.setupVault(); this.close(); }
      catch (error) { button.disabled = false; new Notice(`Einrichtung fehlgeschlagen: ${error.message}`); }
    });
    this.contentEl.createEl('button', { text: 'Später' }).addEventListener('click', () => this.close());
  }
  onClose() { this.contentEl.empty(); }
}

module.exports = class Fehlerfarben extends Plugin {
  async onload() {
    if (loadPrism) prism = await loadPrism().catch(() => null);
    const data = await this.loadData();
    this.settings = data && typeof data === 'object' ? data : {};
    this.hiddenSubjects = new Set();
    this.settings.subjectColors = this.settings.subjectColors || {};
    this.settings.removedSubjects = Array.isArray(this.settings.removedSubjects) ? this.settings.removedSubjects.filter(s => typeof s === 'string') : [];
    for (const key of ['deletedSubjects', 'addedSubjects']) {
      this.settings[key] = Array.isArray(this.settings[key]) ? this.settings[key].filter(s => typeof s === 'string') : [];
    }
    const removedOptions = this.settings.removedOptions && typeof this.settings.removedOptions === 'object' ? this.settings.removedOptions : {};
    this.settings.removedOptions = {};
    for (const key of ['klausur', 'status']) {
      this.settings.removedOptions[key] = Array.isArray(removedOptions[key]) ? removedOptions[key].filter(s => typeof s === 'string') : [];
    }
    this.register(() => clearTimeout(this.colorSaveTimer));
    this.addCommand({ id: 'setup', name: 'Fehlerliste einrichten', callback: () => new SetupModal(this.app, this).open() });
    this.app.workspace.onLayoutReady(() => {
      if (!this.app.vault.getAbstractFileByPath(`${ROOT}/Fehlerliste.base`) && !this.settings.setupOffered) {
        this.settings.setupOffered = true;
        this.saveData(this.settings).catch(() => {});
        new SetupModal(this.app, this).open();
      }
    });
    const open = () => new NewError(this.app, this).open();
    this.addCommand({ id: 'neuer-fehler', name: 'Neuen Fehler eintragen', callback: open });
    this.addRibbonIcon('list-plus', 'Neuen Fehler eintragen', open);
    const manage = () => new SubjectManager(this.app, this).open();
    this.addCommand({ id: 'faecher-verwalten', name: 'Fächer verwalten', callback: manage });
    this.addRibbonIcon('tags', 'Fächer verwalten', manage);
    const exportPdf = () => this.exportPdf();
    this.addCommand({ id: 'pdf-export', name: 'Fehlerliste als PDF exportieren', callback: exportPdf });
    this.mathPreviews = new Map();
    this.limitedTables = new Map();
    this.undoStack = [];
    const process = () => {
      this.updateFreeTextMode();
      const tables = this.openTables();
      for (const [table, state] of this.limitedTables) if (!tables.includes(table)) this.releaseTable(table, state);
      for (const base of document.querySelectorAll('.bases-view, .bases-embed')) {
        // Scope layout and toolbar to this database, using its unique description property.
        if (!base.querySelector('[data-property="note.Fehlerbeschreibung"], [data-property="Fehlerbeschreibung"]')) continue;
        base.classList.add('fln-base');
        const shell = base.classList.contains('bases-view') ? base.parentElement : base;
        shell.classList.add('fln-shell');
        if (Number.isFinite(this.settings.fontSize)) shell.style.setProperty('--fln-font-size', `${this.settings.fontSize}px`);
        const toolbar = shell.querySelector('.bases-toolbar') || shell.querySelector('.bases-header');
        // Icon + label buttons; labels collapse to icons when the toolbar gets narrow (see styles.css).
        const add = (cls, icon, label, title, onClick) => {
          if (!toolbar || toolbar.querySelector(`.${cls.split(' ')[0]}`)) return null;
          const button = document.createElement('button');
          button.className = `${cls} fln-tool`;
          button.setAttribute('aria-label', title);
          setIcon(button.createSpan({ cls: 'fln-tool-icon' }), icon);
          button.createSpan({ cls: 'fln-tool-label', text: label });
          button.addEventListener('click', event => onClick(event, button));
          toolbar.appendChild(button);
          return button;
        };
        const questions = add('fln-questions', 'notebook-pen', 'Fragen', 'Fragennotiz öffnen', () => this.openQuestions());
        const sort = toolbar?.querySelector('[data-action="sort"], [aria-label^="Sort"], [title^="Sort"]');
        if (questions && sort) {
          let anchor = sort;
          while (anchor.parentElement !== toolbar) anchor = anchor.parentElement;
          toolbar.insertBefore(questions, anchor);
        }
        if (add('fln-filter', 'list-filter', 'Schnellfilter', 'Nach Fächern und Klausur filtern', (e, b) => this.openQuickFilter(e, b))) this.refreshQuickFilterLabel();
        add('fln-pdf', 'file-down', 'PDF', 'Als PDF exportieren (mit aktueller Sortierung und Filtern)', exportPdf);
        add('fln-manage', 'tags', 'Fächer', 'Fächer verwalten', manage);
        add('fln-new mod-cta', 'plus', 'Neuer Fehler', 'Neuen Fehler eintragen (⌘/Strg und +)', open);
        const table = tables.find(table => base.contains(table.containerEl));
        if (table) { this.limitTableWidth(table); this.refitRows(table, this.limitedTables.get(table)); }
        else this.decorateCells(base);
      }
      // Obsidian tags each property value menu with its key; choice menus get a Notion-style layout.
      for (const box of document.querySelectorAll('.suggestion-container.mod-property-value')) {
        const key = box.getAttribute('data-property-key')?.replace(/^note\./, '');
        if (!OPTION_KEYS.includes(key) || box.querySelector(':scope > .fln-option-header')) continue;
        box.classList.add('fln-option-menu');
        const header = document.createElement('div');
        header.className = 'fln-option-header'; header.textContent = 'Option auswählen oder erstellen';
        box.prepend(header);
      }
      // Native suggestion items remain editable and retain their normal behavior.
      const items = document.querySelectorAll('.suggestion-item');
      const allSubjects = items.length ? this.subjects(true) : [];
      for (const item of items) {
        const value = item.textContent.trim();
        const dot = ['JA','NEIN','gravierend','mid','leicht'].includes(value);
        const menu = item.closest('.fln-option-menu');
        const key = menu?.getAttribute('data-property-key')?.replace(/^note\./, '');
        if (menu) {
          item.classList.toggle('fln-hidden-subject', this.isOptionRemoved(key, value));
          if (key !== 'fach' || allSubjects.includes(value)) this.decorateOption(item, key, value);
          continue;
        }
        item.classList.toggle('fln-hidden-subject', this.isSubjectInput() && this.isOptionRemoved('fach', value));
        if (COLORS[value] || allSubjects.includes(value)) paint(item, value, dot, dot ? undefined : this.subjectColor(value));
      }
    };
    let timer, frame;
    // Our own changes need no second pass.
    const run = () => { clearTimeout(timer); process(); observer.takeRecords(); };
    const nextFrame = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(run); };
    const observer = new MutationObserver(records => {
      let text = false;
      for (const { type, target, addedNodes } of records) {
        const el = target.nodeType === 1 ? target : target.parentElement;
        const watched = el?.closest(WATCHED);
        if (type === 'childList' && (watched ? !el.closest('[contenteditable="true"]') :
          [...addedNodes].some(node => node.nodeType === 1 && (node.matches(WATCHED) || node.querySelector(WATCHED))))) {
          // Observers run before the browser paints, so nothing undecorated becomes visible.
          return run();
        }
        text ||= Boolean(watched);
      }
      if (text) schedule();
    });
    const schedule = () => { clearTimeout(timer); timer = setTimeout(run, 90); };
    this.scheduleRefresh = schedule;
    this.filterPropertySuggestions();
    // At startup the vault is indexed only after plugins load, so the base file is not known before this.
    this.app.workspace.onLayoutReady(() => this.loadHiddenSubjects());
    this.registerEvent(this.app.vault.on('modify', file => {
      if (file === this.baseFile()) this.loadHiddenSubjects();
    }));
    // Handle image controls before Bases' capture listeners can open the cell
    // editor and remove the image preview underneath the pointer.
    for (const type of ['pointerdown', 'mousedown', 'click', 'dblclick']) {
      this.registerDomEvent(window, type, event => {
        const controls = event.target?.closest?.('.fln-image-controls');
        if (!controls) return;
        event.stopImmediatePropagation();
        const button = event.target.closest('button');
        if (button) {
          event.preventDefault();
          if (type === 'click' && !button.disabled) button.flnImageAction?.();
        }
      }, true);
    }
    const questionViews = new Map();
    const syncQuestionViews = () => {
      const leaves = this.app.workspace.getLeavesOfType('markdown');
      const current = new Set(leaves.filter(leaf => leaf.view.file?.path === `${ROOT}/Fragen.md`)
        .map(leaf => leaf.view.containerEl));
      for (const [el, cleanup] of questionViews) {
        if (!current.has(el)) { cleanup(); questionViews.delete(el); }
      }
      for (const el of current) {
        if (questionViews.has(el)) continue;
        const win = el.ownerDocument.defaultView;
        const onKey = event => {
          if (!(event.metaKey || event.ctrlKey) || event.altKey || event.isComposing) return;
          if (this.app.workspace.activeLeaf?.view.containerEl !== el || el.ownerDocument.querySelector('.modal-container')) return;
          const step = zoomStep(event);
          if (!step) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          const percent = Math.max(70, Math.min(250, (this.settings.questionsZoom || 100) + step));
          this.settings.questionsZoom = percent;
          for (const view of questionViews.keys()) view.style.setProperty('--fln-questions-scale', percent / 100);
          this.fontSizeNotice?.hide();
          this.fontSizeNotice = new Notice(`Schriftgröße: ${percent} %`, 1800);
          this.saveData(this.settings).catch(() => new Notice('Schriftgröße konnte nicht gespeichert werden.'));
        };
        el.classList.add('fln-questions-view');
        el.style.setProperty('--fln-questions-scale', (this.settings.questionsZoom || 100) / 100);
        win.addEventListener('keydown', onKey, true);
        questionViews.set(el, () => {
          win.removeEventListener('keydown', onKey, true);
          el.classList.remove('fln-questions-view');
          el.style.removeProperty('--fln-questions-scale');
        });
      }
    };
    this.app.workspace.onLayoutReady(syncQuestionViews);
    for (const type of ['layout-change', 'file-open', 'active-leaf-change']) {
      this.registerEvent(this.app.workspace.on(type, syncQuestionViews));
    }
    this.register(() => { for (const cleanup of questionViews.values()) cleanup(); });
    this.registerDomEvent(window, 'keydown', event => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.isComposing || !this.isListActive()) return;
      const step = zoomStep(event);
      if (!step) return;
      const create = isNewEntryKey(event);
      if (document.querySelector('.modal-container')) {
        // Holding or repeating the key must not enlarge all of Obsidian behind the open form.
        if (create && document.querySelector('.modal-container .fln-form')) { event.preventDefault(); event.stopImmediatePropagation(); }
        return;
      }
      if (create) {
        event.preventDefault(); event.stopImmediatePropagation();
        if (!event.repeat) open();
        return;
      }
      const shell = this.app.workspace.activeLeaf?.view?.containerEl?.querySelector('.fln-shell') || document.querySelector('.fln-shell');
      if (!shell) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const cell = shell.querySelector('.bases-tbody .bases-td[data-property="note.Fehlerbeschreibung"], .bases-tbody .bases-td[data-property="Fehlerbeschreibung"]');
      const current = this.settings.fontSize || parseFloat(getComputedStyle(cell || shell).fontSize) || 14;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;font-size:var(--font-small);';
      shell.appendChild(probe);
      const normalSize = parseFloat(getComputedStyle(probe).fontSize) || 14;
      probe.remove();
      const percent = Math.max(70, Math.min(250, Math.round(current / normalSize * 10) * 10 + step));
      this.settings.fontSize = normalSize * percent / 100;
      document.querySelectorAll('.fln-shell').forEach(el => el.style.setProperty('--fln-font-size', `${this.settings.fontSize}px`));
      this.fontSizeNotice?.hide();
      this.fontSizeNotice = new Notice(`Schriftgröße: ${percent} %`, 1800);
      schedule();
      clearTimeout(this.fontSaveTimer);
      this.fontSaveTimer = setTimeout(() => this.saveData(this.settings).catch(() => new Notice('Schriftgröße konnte nicht gespeichert werden.')), 200);
    }, true);
    this.register(() => clearTimeout(this.fontSaveTimer));
    this.registerDomEvent(document, 'paste', event => this.pasteEntry(event), true);
    this.registerDomEvent(window, 'keydown', event => {
      if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.isComposing) return;
      const editor = event.target?.closest?.('textarea, [contenteditable="true"], [contenteditable="plaintext-only"]');
      if (!editor || editor.closest('.fln-form')) return;
      const cell = editor.closest('.fln-base .bases-td[data-property]');
      const property = cell?.getAttribute('data-property')?.replace(/^note\./, '');
      const row = editor.closest('.metadata-property[data-property-key="fehlerbeschreibung" i]');
      if (property !== 'Fehlerbeschreibung' && !row) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const doc = editor.ownerDocument;
      if (doc.execCommand('insertText', false, '\n')) return;
      if (editor.tagName === 'TEXTAREA') {
        editor.setRangeText('\n', editor.selectionStart, editor.selectionEnd, 'end');
        editor.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        doc.execCommand('insertLineBreak');
      }
    }, true);
    this.registerDomEvent(window, 'keydown', event => {
      if (event.key.toLowerCase() !== 'b' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey || event.isComposing) return;
      const editor = event.target?.closest?.('textarea, input, [contenteditable="true"]');
      if (!editor) return;
      const cell = editor.closest('.fln-base .bases-td[data-property]');
      const property = cell?.getAttribute('data-property')?.replace(/^note\./, '');
      const rowKey = editor.closest('.metadata-property[data-property-key]')?.getAttribute('data-property-key')?.toLowerCase();
      const formText = editor.closest('.fln-form') && (editor.tagName === 'TEXTAREA' || (editor.type === 'text' && !editor.hasAttribute('list')));
      if (!TEXT_PROPERTIES.has(property) && !['fehlerbeschreibung', 'wo fehler'].includes(rowKey) && !formText) return;
      event.preventDefault(); event.stopImmediatePropagation();
      wrapBoldSelection(editor);
      schedule();
    }, true);
    // Cmd/Ctrl+Z in the error list undoes the latest change, from Bases or from this plugin.
    this.registerDomEvent(window, 'keydown', event => {
      if (event.key.toLowerCase() !== 'z' || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      if (event.isComposing || !this.undoStack.length || !this.isListActive()) return;
      // Text being typed keeps its own native undo.
      const target = event.target;
      if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (document.querySelector('.modal-container')) return;
      event.preventDefault(); event.stopPropagation();
      this.undoLast();
    }, true);
    this.rowTrash = document.createElement('button');
    this.rowTrash.className = 'fln-row-trash clickable-icon';
    this.rowTrash.setAttribute('aria-label', 'Eintrag löschen');
    setIcon(this.rowTrash, 'trash-2');
    document.body.appendChild(this.rowTrash);
    this.register(() => this.rowTrash.remove());
    this.rowTrash.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation();
      const row = this.trashRow; this.hideRowTrash();
      if (row) this.deleteRowEntry(row);
    });
    this.registerDomEvent(document, 'pointermove', event => {
      if (this.rowTrash.contains(event.target)) return;
      const row = event.target?.closest?.('.fln-base .bases-tbody .bases-tr');
      if (row && !row.querySelector('.is-measuring')) this.showRowTrash(row); else this.hideRowTrash();
    });
    this.registerDomEvent(document, 'scroll', () => this.hideRowTrash(), true);
    this.registerDomEvent(document.documentElement, 'mouseleave', () => this.hideRowTrash());
    this.registerDomEvent(document, 'focusin', () => { this.updateFreeTextMode(); schedule(); });
    this.registerDomEvent(document, 'focusout', event => {
      const cell = event.target?.closest?.('.fln-base .bases-td');
      if (cell) { this.leftCell = cell; this.glideUntil = performance.now() + 250; }
      nextFrame();
    });
    this.registerDomEvent(document, 'input', () => { this.updateFreeTextMode(); schedule(); });
    // One click opens a text cell and puts the cursor where you clicked, with or without formulas.
    let pressed = null, opening = null;
    this.registerDomEvent(document, 'pointerdown', event => {
      pressed = null;
      const target = event.target;
      this.pressedRow = target?.closest?.('.fln-base .bases-tbody .bases-tr');
      this.pressedUntil = Infinity;
      if (event.button !== 0 || event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
      const cell = target?.closest?.('.fln-base .bases-tbody .bases-td');
      if (!cell || !TEXT_PROPERTIES.has(cell.getAttribute('data-property')?.replace(/^note\./, ''))) return;
      if (target.closest('.fln-image-controls') || this.editedElement(cell)) return;
      // Remember the place now: leaving another cell can move the rows before the button is released.
      pressed = { cell, x: event.clientX, y: event.clientY, offset: this.clickedOffset(cell, event.clientX, event.clientY) };
    }, true);
    for (const type of ['pointerup', 'pointercancel']) {
      this.registerDomEvent(document, type, () => { this.pressedUntil = performance.now() + 400; }, true);
    }
    this.registerDomEvent(document, 'click', event => {
      const press = pressed;
      pressed = null;
      // Dragging selects cells, as usual in Bases.
      if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) return;
      opening = press.cell;
      // Obsidian first updates its table selection; then open the native editor.
      clearTimeout(this.openTimer);
      this.openTimer = setTimeout(() => { opening = null; this.focusMathEditor(press.cell, press.offset); }, 0);
    }, true);
    this.register(() => clearTimeout(this.openTimer));
    this.registerDomEvent(document, 'click', event => {
      if (event.target?.closest?.('input, textarea, button, [contenteditable="true"], .multi-select-pill, .fln-image-controls')) return;
      const row = event.target?.closest?.('.fln-base .bases-tbody .bases-tr');
      if (!row) return;
      const cell = event.target.closest('.bases-td') || [...row.querySelectorAll('.bases-td')].find(el => {
        const rect = el.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX < rect.right;
      });
      if (!cell || cell === opening) return;
      const property = cell.getAttribute('data-property')?.replace(/^note\./, '');
      if (TEXT_PROPERTIES.has(property)) {
        this.focusMathEditor(cell);
      } else {
        const editor = cell.querySelector('input, [contenteditable="true"], select, .bases-metadata-value');
        if (editor && editor !== event.target) { editor.focus(); editor.click(); }
      }
    });
    this.register(() => { this.mathStopped = true; document.body.classList.remove('fln-text-edit'); });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    this.register(() => { observer.disconnect(); clearTimeout(timer); cancelAnimationFrame(frame); });
    this.app.workspace.onLayoutReady(() => { if (this.baseFile()) this.prepareMath(); });
    this.app.workspace.onLayoutReady(schedule);
    this.registerEvent(this.app.workspace.on('active-leaf-change', schedule));
    this.statusValues = new Map();
    this.statusWrites = new Set();
    this.app.workspace.onLayoutReady(() => {
      for (const file of this.app.vault.getMarkdownFiles()) this.ensureSingleStatus(file);
    });
    this.registerEvent(this.app.metadataCache.on('changed', file => {
      if (!this.isErrorEntry(file)) return;
      this.ensureSingleStatus(file);
      for (const state of this.limitedTables.values()) state.layoutDirty = true;
      schedule();
    }));
    // Register after initial vault indexing so existing notes are never backfilled.
    this.newDateTimers = new Set();
    this.register(() => {
      for (const id of this.newDateTimers) clearTimeout(id);
      this.newDateTimers.clear();
    });
    this.app.workspace.onLayoutReady(() => {
      this.registerEvent(this.app.vault.on('create', file => {
        if (!this.isErrorEntry(file)) return;
        const date = today();
        // Give Bases or a template time to finish supplying initial properties.
        const id = setTimeout(() => {
          this.newDateTimers.delete(id);
          this.fillNewEntryDate(file, date).catch(() => new Notice('Das Datum konnte nicht automatisch eingetragen werden.'));
        }, 400);
        this.newDateTimers.add(id);
      }));
    });
  }

  // Fails only while no entry exists yet, so that saving again never creates a duplicate.
  async createEntry(data) {
    const { vault } = this.app;
    for (const folder of [ROOT, `${ROOT}/Einträge`]) {
      if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
    }
    const stem = `${ROOT}/Einträge/${data.Datum} – Fehler`;
    let path = `${stem}.md`, n = 2;
    while (vault.getAbstractFileByPath(path)) path = `${stem} ${n++}.md`;
    const created = await vault.create(normalizePath(path), `---\n${JSON.stringify(data, null, 2)}\n---\n## Erklärung / richtiger Lösungsweg\n\n`);
    this.newEntryPath = created.path;
    const undo = { type: 'create', path: created.path };
    this.recordUndo(undo);
    const subject = data.Fach[0];
    this.settings.lastUsedSubject = subject;
    this.settings.lastEntryDefaults = { Fach: subject, Klausur: data.Klausur[0], 'Wo Fehler': data['Wo Fehler'], Status: data.Status[0] };
    this.settings.lastEntryPath = created.path;
    try {
      await this.setSubjectRemoved(subject, false);
      this.subjectColor(subject);
    } catch (_) { new Notice('Der Eintrag ist gespeichert, aber die Plugin-Einstellungen konnten nicht gespeichert werden.'); }
    // An active subject filter would hide the new entry. Without one, every subject is already visible.
    const selected = (await this.readQuickFilters()).Fach;
    if (selected.length && !selected.includes(subject) && await this.setQuickFilter('Fach', subject, true, false)) undo.filterSubject = subject;
    return created;
  }

  async setupVault({ open = true } = {}) {
    const created = [];
    for (const folder of [ROOT, `${ROOT}/Einträge`, `${ROOT}/Vorlagen`]) {
      const existing = this.app.vault.getAbstractFileByPath(folder);
      if (existing && !Array.isArray(existing.children)) throw new Error(`„${folder}“ ist bereits als Datei vorhanden.`);
      if (!existing) await this.app.vault.createFolder(folder);
    }
    for (const [path, contents] of Object.entries(SETUP_FILES)) {
      const existing = this.app.vault.getAbstractFileByPath(path);
      if (existing && Array.isArray(existing.children)) throw new Error(`„${path}“ ist bereits als Ordner vorhanden.`);
      if (existing) continue;
      await this.app.vault.create(normalizePath(path), contents); created.push(path);
    }
    this.settings.setupOffered = true;
    await this.saveData(this.settings);
    if (open) {
      const file = this.app.vault.getAbstractFileByPath(`${ROOT}/Fehlerliste.base`);
      if (file) await this.app.workspace.getLeaf(false).openFile(file);
    }
    new Notice(created.length ? 'Fehlerliste eingerichtet. Neue Einträge erstellst du mit „Neuer Fehler“.' : 'Fehlerliste ist bereits eingerichtet. Bestehende Dateien wurden beibehalten.');
    return created;
  }

  updateFreeTextMode() {
    const active = document.activeElement;
    const cell = active?.closest?.('[data-property]');
    const prop = cell?.getAttribute('data-property')?.replace(/^note\./, '');
    const tableText = cell?.closest('.fln-base') && TEXT_PROPERTIES.has(prop);
    // The Bases New dialog uses the regular Properties editor outside the table DOM.
    const row = active?.closest?.('.metadata-property[data-property-key]');
    const rowKey = row?.getAttribute('data-property-key')?.toLowerCase();
    const propertyText = active?.closest?.('.metadata-property-value') &&
      ['fehlerbeschreibung', 'wo fehler'].includes(rowKey);
    document.body.classList.toggle('fln-text-edit', Boolean(tableText || propertyText));
  }
  textEditor(cell) {
    return cell.querySelector('.bases-metadata-value .metadata-input-longtext[contenteditable="true"], .bases-metadata-value [contenteditable="true"], .bases-metadata-value textarea, .bases-metadata-value input');
  }
  // The text field in use, optionally only if it belongs to this cell.
  editedElement(cell) {
    const active = document.activeElement;
    if (!active?.closest?.('.fln-base .bases-td') || active.closest('.fln-image') || (cell && !cell.contains(active))) return null;
    return active;
  }
  clickedOffset(cell, x, y) {
    const doc = cell.ownerDocument;
    const cached = this.mathPreviews.get(cell);
    const editor = this.textEditor(cell);
    // The preview lets clicks through; make it answer for this one question.
    cached?.preview.classList.add('fln-hit-test');
    const hit = doc.caretRangeFromPoint?.(x, y);
    cached?.preview.classList.remove('fln-hit-test');
    if (!hit) return null;
    if (cached) return cached.preview.contains(hit.startContainer) ? sourceOffset(cached.preview, cached.text, hit.startContainer, hit.startOffset) : null;
    if (!editor?.isContentEditable || !editor.contains(hit.startContainer)) return null;
    const range = doc.createRange();
    range.selectNodeContents(editor); range.setEnd(hit.startContainer, hit.startOffset);
    return range.toString().length;
  }
  focusMathEditor(cell, offset = null) {
    if (!cell.isConnected) return;
    const hadPreview = this.mathPreviews.has(cell);
    this.glideUntil = performance.now() + 250;
    this.clearMathPreview(cell);
    const editor = this.textEditor(cell);
    if (!editor) return;
    editor.focus({ preventScroll: true });
    if (editor.isContentEditable) {
      const doc = editor.ownerDocument;
      const range = doc.createRange();
      range.selectNodeContents(editor); range.collapse(false);
      if (offset !== null) {
        const nodes = doc.createTreeWalker(editor, 4);
        for (let node, rest = offset; (node = nodes.nextNode()); rest -= node.length) {
          if (rest > node.length) continue;
          range.setStart(node, rest); range.collapse(true);
          break;
        }
      }
      const selection = doc.getSelection();
      selection?.removeAllRanges(); selection?.addRange(range);
    } else if (typeof editor.setSelectionRange === 'function') {
      const position = offset ?? editor.value.length;
      editor.setSelectionRange(position, position);
    }
    if (hadPreview && !reducedMotion()) editor.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
    this.updateFreeTextMode();
  }
  clearMathPreview(cell) {
    const cached = this.mathPreviews?.get(cell);
    if (!cached) return;
    cached.preview.remove(); cached.source.classList.remove('fln-math-source');
    this.mathPreviews.delete(cell);
  }
  prepareMath() {
    this.mathReady ||= loadMathJax().then(() => {
      if (!this.mathStopped) { this.mathAvailable = true; this.scheduleRefresh?.(); }
    }).catch(() => {
      this.mathReady = null; this.mathFailed = true;
      document.querySelectorAll('.fln-math-wait').forEach(cell => cell.classList.remove('fln-math-wait'));
      new Notice('Die Formeldarstellung konnte nicht geladen werden. Der LaTeX-Text bleibt erhalten.');
    });
  }
  decorateCells(base) {
    this.renderTextMath(base);
    for (const pill of base.querySelectorAll('.multi-select-pill')) {
      const prop = pill.closest('[data-property]')?.getAttribute('data-property')?.replace(/^note\./, '');
      if (!['Fach', 'Klausur', 'Status'].includes(prop)) continue;
      const value = (pill.querySelector('.multi-select-pill-content')?.textContent || pill.textContent || '').trim();
      paint(pill, value, prop !== 'Fach', prop === 'Fach' ? this.subjectColor(value) : undefined);
    }
  }
  renderTextMath(base) {
    for (const [cell] of this.mathPreviews) {
      // Rows kept for later (see fitEntryRows) also keep their finished formulas.
      if (cell.isConnected ? !cell.closest('.fln-base') : !cell.parentElement?.flnKept) this.clearMathPreview(cell);
    }
    let changed = false;
    for (const cell of base.querySelectorAll('.bases-td[data-property]')) {
      const prop = cell.getAttribute('data-property')?.replace(/^note\./, '');
      if (!TEXT_PROPERTIES.has(prop) || cell.closest('.bases-thead')) continue;
      if (cell.contains(document.activeElement) && !document.activeElement.closest('.fln-image')) {
        this.clearMathPreview(cell); continue;
      }
      const source = cell.querySelector('.bases-metadata-value') || cell.querySelector('.bases-rendered-value');
      if (!source) { this.clearMathPreview(cell); continue; }
      const text = source.textContent || '';
      const previous = this.mathPreviews.get(cell);
      if (previous?.text === text && previous.source === source && previous.preview.parentNode === source.parentNode) continue;
      this.clearMathPreview(cell);
      const lines = formattedLines(text);
      const parts = lines.flatMap(line => line.parts);
      const hasMath = parts.some(p => 'math' in p);
      if (!hasMath && !parts.some(p => 'bold' in p) && !lines.some(line => line.marker || line.rows || 'code' in line) && !text.includes('=>') && !text.includes('![[')) continue;
      if (hasMath && !this.mathAvailable) {
        // Until the renderer is ready, keep the space but do not flash the LaTeX source.
        if (!this.mathFailed) { cell.classList.add('fln-math-wait'); this.prepareMath(); }
        continue;
      }
      cell.classList.remove('fln-math-wait');
      const doc = cell.ownerDocument;
      const preview = doc.createElement('div'); preview.className = 'fln-math-preview';
      appendFormattedLines(preview, lines, (parent, line) => this.renderImage(parent, line, async (oldLine, newLine, direction) => {
        const file = this.openTables().flatMap(table => table.rows || []).find(row => row.el.contains(cell))?.entry?.file;
        if (!file || !this.isErrorEntry(file)) throw new Error('Eintrag nicht gefunden');
        await this.changeImage(file, prop, oldLine, newLine, direction);
      }));
      // Never replace source.textContent: native cell editing must receive the original LaTeX.
      source.classList.add('fln-math-source'); source.parentNode.appendChild(preview);
      this.mathPreviews.set(cell, { source, preview, text }); changed ||= hasMath;
      if (cell === this.leftCell) {
        this.leftCell = null;
        if (performance.now() < this.glideUntil && !reducedMotion()) preview.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
      }
    }
    if (changed) finishRenderMath().catch(() => {});
  }

  async changeImage(file, prop, oldLine, newLine, direction) {
    let before, after;
    await this.app.fileManager.processFrontMatter(file, data => {
      before = data[prop];
      after = data[prop] = moveImageLine(String(before || ''), oldLine, newLine, direction);
    });
    this.recordUndo({ type: 'image', path: file.path, prop, before, after });
    this.scheduleRefresh?.();
  }
  async pasteEntry(event) {
    const editor = event.target?.closest?.('textarea, [contenteditable="true"]');
    if (!editor) return;
    const prop = editor.closest('.fln-base [data-property]')?.getAttribute('data-property')?.replace(/^note\./, '');
    if (!editor.closest('.fln-form') && !TEXT_PROPERTIES.has(prop)) return;
    const files = [...(event.clipboardData?.items || [])].filter(item => item.kind === 'file' && /^image\/(png|jpeg|gif|webp)$/.test(item.type)).map(item => item.getAsFile()).filter(Boolean);
    if (event.clipboardData && (TEXT_PROPERTIES.has(prop) || editor.tagName === 'TEXTAREA')) {
      if (/^[ \t]*```/m.test(event.clipboardData.getData('text/plain'))) return;
      if (editor.tagName === 'TEXTAREA' && (editor.value.slice(0, editor.selectionStart).match(/^[ \t]*```/gm) || []).length % 2) return;
      const insert = pastedMath(event.clipboardData, editor.ownerDocument);
      if (insert && editor.ownerDocument.execCommand('insertText', false, insert)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
    }
    if (!files.length) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (editor.dataset.imagePending) return;
    editor.dataset.imagePending = 'true';
    const start = editor.selectionStart, end = editor.selectionEnd;
    const original = editor.value;
    const selection = editor.ownerDocument.getSelection();
    const range = editor.isContentEditable && selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    try {
      const folder = `${ROOT}/Bilder`;
      if (!this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
      const tokens = [];
      for (const file of files) {
        const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
        const path = `${folder}/${crypto.randomUUID()}.${ext}`;
        await this.app.vault.createBinary(path, await file.arrayBuffer());
        tokens.push(`![[${path}|320]]`);
      }
      const insert = '\n' + tokens.join('\n') + '\n';
      if (!editor.isConnected) { new Notice('Bilder gespeichert. Das Eingabefeld wurde inzwischen geschlossen.'); return; }
      editor.focus();
      if (!editor.isContentEditable) {
        if (editor.value !== original) editor.setSelectionRange(editor.value.length, editor.value.length);
        else editor.setSelectionRange(start, end);
        if (!editor.ownerDocument.execCommand('insertText', false, insert)) {
          editor.setRangeText(insert, editor.selectionStart, editor.selectionEnd, 'end');
          editor.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } else {
        if (range && editor.contains(range.commonAncestorContainer)) { selection.removeAllRanges(); selection.addRange(range); }
        if (!editor.ownerDocument.execCommand('insertText', false, insert)) throw new Error('Bild konnte nicht in das Textfeld eingefügt werden');
      }
      this.scheduleRefresh();
    } catch (error) { new Notice(`Bild konnte nicht eingefügt werden: ${error.message}`); }
    finally { delete editor.dataset.imagePending; }
  }
  renderImage(parent, line, update) {
    const match = /^\s*!\[\[([^\]|]+\.(?:png|jpe?g|gif|webp))(?:\|(\d+))?\]\]\s*$/i.exec(line);
    if (!match) return false;
    const file = this.app.vault.getAbstractFileByPath(match[1]);
    if (!(file instanceof TFile)) return false;
    const box = parent.createDiv('fln-image');
    const img = box.createEl('img', { attr: { src: this.app.vault.getResourcePath(file), alt: 'Eingefügtes Bild', draggable: 'false' } });
    const width = Math.max(60, Math.min(1600, Number(match[2]) || 320));
    img.style.width = `${width}px`;
    // Reserve the right height at once when the picture has been shown before.
    const ratios = this.imageRatios ||= new Map();
    if (ratios.has(file.path)) img.style.aspectRatio = ratios.get(file.path);
    img.addEventListener('load', () => {
      ratios.set(file.path, `${img.naturalWidth} / ${img.naturalHeight}`);
      const row = img.closest('.bases-tr');
      if (row) row.flnResized = true;
      this.scheduleRefresh?.();
    }, { once: true });
    if (!update) return true;
    const controls = box.createDiv('fln-image-controls');
    const fullscreen = controls.createEl('button', { text: 'Vollbild', attr: { 'aria-label': 'Bild im Vollbild öffnen', title: 'Bild im Vollbild öffnen' } });
    fullscreen.flnImageAction = () => {
      this.imageFullscreen?.close();
      this.imageFullscreen = new ImageFullscreen(this.app, img.src);
      this.imageFullscreen.open();
    };
    for (const event of ['pointerdown', 'mousedown', 'click', 'dblclick']) controls.addEventListener(event, e => e.stopPropagation());
    const apply = async (newLine, direction = 0) => {
      controls.querySelectorAll('button, input').forEach(el => el.disabled = true);
      try { await update(line, newLine, direction); }
      catch (error) { new Notice(`Bild konnte nicht geändert werden: ${error.message}`); }
      finally { controls.querySelectorAll('button, input').forEach(el => el.disabled = false); }
    };
    for (const [label, direction] of [['↑', -1], ['↓', 1]]) {
      const button = controls.createEl('button', { text: label, attr: { 'aria-label': direction < 0 ? 'Bild eine Zeile nach oben verschieben' : 'Bild eine Zeile nach unten verschieben' } });
      button.addEventListener('mousedown', e => e.preventDefault());
      button.flnImageAction = () => apply(line, direction);
    }
    const size = controls.createEl('input', { type: 'range', attr: { min: '60', max: '1600', step: '10', 'aria-label': 'Bildbreite' } });
    size.value = String(width);
    size.addEventListener('input', () => { img.style.width = `${size.value}px`; this.scheduleRefresh?.(); });
    size.addEventListener('change', () => { size.blur(); apply(`![[${match[1]}|${size.value}]]`); });
    return true;
  }

  async ensureSingleStatus(file) {
    if (!this.isErrorEntry(file)) return;
    const data = this.app.metadataCache.getFileCache(file)?.frontmatter;
    const key = Object.keys(data || {}).find(key => key.toLowerCase() === 'status');
    const raw = data?.[key];
    const values = (Array.isArray(raw) ? raw : [raw]).filter(value => typeof value === 'string' && value.trim());
    const previous = this.statusValues.get(file.path) || [];
    this.statusValues.set(file.path, values);
    if (!Array.isArray(raw) || raw.length <= 1 || this.statusWrites.has(file.path)) return;
    const selected = values.filter(value => !previous.includes(value)).at(-1) || values.at(-1);
    this.statusWrites.add(file.path);
    try {
      await this.app.fileManager.processFrontMatter(file, current => {
        // Do not overwrite a newer edit while this repair was waiting.
        if (JSON.stringify(current[key]) === JSON.stringify(raw)) current[key] = selected ? [selected] : [];
      });
      this.statusValues.set(file.path, selected ? [selected] : []);
    } catch (_) { new Notice('Der Status konnte nicht auf eine Auswahl begrenzt werden.'); }
    finally { this.statusWrites.delete(file.path); }
  }
  isErrorEntry(file) {
    return file?.extension === 'md' &&
      file.path.normalize('NFC').startsWith(`${ROOT}/Einträge/`);
  }
  async fillNewEntryDate(file, date) {
    if (!this.isErrorEntry(file) || this.app.vault.getAbstractFileByPath(file.path) !== file) return;
    await this.app.fileManager.processFrontMatter(file, frontmatter => {
      const key = Object.keys(frontmatter).find(k => k.toLowerCase() === 'datum') || 'Datum';
      const value = frontmatter[key];
      if (value == null || (typeof value === 'string' && value.trim() === '')) {
        frontmatter[key] = date;
      }
    });
  }
  showRowTrash(row) {
    const view = row.closest('.fln-base');
    const header = view?.querySelector('.bases-thead');
    const rect = row.getBoundingClientRect();
    const viewRect = view.getBoundingClientRect();
    const top = rect.top + 6;
    // Hide while the row is scrolled under the sticky header or out of the view.
    if (top < (header ? header.getBoundingClientRect().bottom : viewRect.top) || top + 28 > viewRect.bottom) return this.hideRowTrash();
    const right = Math.min(rect.right, viewRect.left + view.clientWidth);
    this.trashRow = row;
    this.rowTrash.style.top = `${top}px`;
    this.rowTrash.style.left = `${right - 32}px`;
    this.rowTrash.classList.add('is-visible');
  }
  hideRowTrash() {
    this.trashRow = null;
    this.rowTrash?.classList.remove('is-visible');
  }
  async deleteRowEntry(row) {
    const scrollPositions = [];
    for (let el = row.parentElement; el; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight || el.scrollTop) scrollPositions.push({ el, top: el.scrollTop, left: el.scrollLeft });
    }
    let file = null;
    for (const table of this.openTables()) {
      const match = (table.rows || []).find(r => r.el === row);
      if (match) { file = match.entry?.file; break; }
    }
    // Only notes inside the error folder can be deleted from here.
    if (!file || !this.isErrorEntry(file)) return new Notice('Dieser Eintrag konnte nicht gefunden werden.');
    const description = this.app.metadataCache.getFileCache(file)?.frontmatter?.Fehlerbeschreibung;
    const name = typeof description === 'string' && description.trim()
      ? (description.trim().length > 60 ? `${description.trim().slice(0, 60)}…` : description.trim())
      : file.basename;
    const remove = async () => {
      try {
        // Keep a copy so Cmd+Z can bring the entry back.
        const path = file.path, content = await this.app.vault.read(file);
        const releaseScroll = this.preserveDeletionScroll(scrollPositions);
        this.scheduleRefresh();
        try {
        await this.app.fileManager.trashFile(file);
        } catch (error) { releaseScroll(); throw error; }
        this.recordUndo({ type: 'delete', path, content });
        new Notice('Eintrag in den Papierkorb verschoben.');
      } catch (e) { new Notice(`Löschen fehlgeschlagen: ${e.message}`); }
    };
    // Follow Obsidian's own "confirm file deletion" setting.
    if (this.app.vault.getConfig?.('promptDelete') === false) await remove();
    else new ConfirmDelete(this.app, name, remove).open();
  }
  preserveDeletionScroll(positions) {
    this.releaseDeletionScroll?.();
    let frame, stopped = false;
    const end = performance.now() + 1200;
    const stop = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.removeEventListener(type, stop, true);
      if (this.releaseDeletionScroll === stop) this.releaseDeletionScroll = null;
    };
    const restore = () => {
      if (stopped) return;
      for (const { el, top, left } of positions) {
        if (el.isConnected) { el.scrollTop = Math.min(top, Math.max(0, el.scrollHeight - el.clientHeight)); el.scrollLeft = left; }
      }
      if (performance.now() < end) frame = requestAnimationFrame(restore);
      else stop();
    };
    this.releaseDeletionScroll = stop;
    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(type, stop, { capture: true, passive: true });
    restore();
    return stop;
  }
  hiddenFromFilters(filters) {
    const names = new Set();
    for (const rule of filters?.and || []) {
      const match = typeof rule === 'string' && /^!list\(note\.Fach\)\.contains\((.+)\)$/.exec(rule);
      if (match) {
        try { const name = JSON.parse(match[1]); if (typeof name === 'string') names.add(name); } catch (_) {}
      }
    }
    return names;
  }
  // Hiding rows by CSS leaves them reachable by keyboard, so removed values are dropped at the source.
  filterPropertySuggestions() {
    const cache = this.app.metadataCache;
    const original = cache.getFrontmatterPropertyValuesForKey;
    if (typeof original !== 'function') return;
    const filtered = key => {
      const values = original.call(cache, key);
      const name = String(key).toLowerCase();
      if (!OPTION_KEYS.includes(name) || !Array.isArray(values)) return values;
      const all = name === 'fach' ? [...new Set([...values, ...(this.settings.addedSubjects || [])])] : values;
      return all.filter(value => !this.isOptionRemoved(name, value));
    };
    const own = Object.hasOwn(cache, 'getFrontmatterPropertyValuesForKey');
    cache.getFrontmatterPropertyValuesForKey = filtered;
    this.register(() => {
      if (cache.getFrontmatterPropertyValuesForKey !== filtered) return;
      if (own) cache.getFrontmatterPropertyValuesForKey = original;
      else delete cache.getFrontmatterPropertyValuesForKey;
    });
  }
  async loadHiddenSubjects() {
    const base = this.baseFile();
    if (!base) return;
    try {
      this.hiddenSubjects = this.hiddenFromFilters(parseYaml(await this.app.vault.cachedRead(base))?.filters);
    } catch (_) { return; }
    this.scheduleRefresh?.();
  }
  async setSubjectHidden(name, hidden) {
    const file = this.baseFile();
    if (!file) throw new Error('Fehlerliste.base wurde nicht gefunden.');
    let next;
    await this.app.vault.process(file, text => {
      const data = parseYaml(text);
      const filter = data.filters;
      const rules = !filter ? [] : Array.isArray(filter.and) && Object.keys(filter).length === 1 ? filter.and : [filter];
      const rule = `!list(note.Fach).contains(${JSON.stringify(name)})`;
      const and = rules.filter(item => item !== rule);
      if (hidden) and.push(rule);
      data.filters = { and };
      if (hidden) {
        for (const view of data.views || []) {
          const { own, values } = this.splitFilters(data, view.name);
          if (!values.Fach.includes(name)) continue;
          values.Fach = values.Fach.filter(value => value !== name);
          this.writeQuickFilters(view, own, values);
        }
      }
      next = this.hiddenFromFilters(data.filters);
      return stringifyYaml(data);
    });
    this.hiddenSubjects = next;
    await this.refreshQuickFilterLabel();
  }
  baseFile() {
    const file = this.app.vault.getAbstractFileByPath(`${ROOT}/Fehlerliste.base`);
    return file instanceof TFile ? file : null;
  }
  // Prefer a tab that already shows the list, so that no other note (or the questions window) is replaced.
  async showList() {
    const { workspace } = this.app;
    const base = this.baseFile();
    if (!base) return;
    const isList = leaf => leaf?.view?.file === base;
    if (isList(workspace.activeLeaf)) return;
    const open = (workspace.getLeavesOfType('bases') || []).find(isList);
    if (open) workspace.setActiveLeaf(open, { focus: true });
    else await workspace.getLeaf(false).openFile(base);
  }
  viewName() {
    const table = this.openTables()[0];
    return table?.config?.name || table?.config?.getViewName?.() || null;
  }
  // Returns the view config in `data`, plus the user's own filters and the quick filter values.
  splitFilters(data, name) {
    const views = Array.isArray(data?.views) ? data.views : [];
    const view = views.find(v => v?.name === name) || views[0];
    const values = { Fach: [], Klausur: [] };
    if (!view) return { view, own: [], values };
    const filters = view.filters;
    const items = !filters ? [] : (Array.isArray(filters.and) && Object.keys(filters).length === 1 ? filters.and : [filters]);
    const own = [];
    for (const item of items) {
      const key = typeof item === 'string' && Object.keys(QUICK_FILTERS).find(k => QUICK_FILTERS[k].test(item.trim()));
      if (!key) { own.push(item); continue; }
      try { values[key] = JSON.parse(`[${QUICK_FILTERS[key].exec(item.trim())[1]}]`).map(String); }
      catch (_) { own.push(item); }
    }
    return { view, own, values };
  }
  writeQuickFilters(view, own, values) {
    const list = [...own];
    for (const key of Object.keys(QUICK_FILTERS)) {
      if (values[key].length) list.push(`note.${key}.containsAny(${values[key].map(value => JSON.stringify(value)).join(', ')})`);
    }
    if (list.length) view.filters = { and: list }; else delete view.filters;
  }
  async readQuickFilters() {
    const file = this.baseFile();
    if (!file) return { Fach: [], Klausur: [] };
    try { return this.splitFilters(parseYaml(await this.app.vault.cachedRead(file)), this.viewName()).values; }
    catch (_) { return { Fach: [], Klausur: [] }; }
  }
  async refreshQuickFilterLabel(values) {
    values = values || await this.readQuickFilters();
    const count = values.Fach.length + values.Klausur.length;
    for (const button of document.querySelectorAll('.fln-filter')) {
      const label = button.querySelector('.fln-tool-label');
      if (label) label.textContent = count ? `Schnellfilter (${count})` : 'Schnellfilter';
      button.dataset.count = count ? String(count) : '';
      button.classList.toggle('is-active', count > 0);
    }
  }
  async setQuickFilter(key, value, on, undoable = true) {
    const file = this.baseFile();
    if (!file) return new Notice('Fehlerliste.base wurde nicht gefunden.');
    const name = this.viewName();
    let before = null, result = null;
    try {
      await this.app.vault.process(file, text => {
        const data = parseYaml(text);
        const { view, own, values } = this.splitFilters(data, name);
        if (!view) throw new Error('Keine Ansicht gefunden.');
        before = { view: view.name, values };
        const set = key === null ? new Set() : new Set(values[key]);
        if (key !== null) { if (on) set.add(value); else set.delete(value); }
        const next = key === null ? { Fach: [], Klausur: [] } : { ...values, [key]: [...set] };
        this.writeQuickFilters(view, own, next);
        result = next;
        return stringifyYaml(data);
      });
      if (undoable) this.recordUndo({ type: 'filter', path: file.path, ...before });
      this.refreshQuickFilterLabel(result);
      return true;
    } catch (e) { new Notice(`Filter konnte nicht gesetzt werden: ${e.message}`); }
  }
  async openQuestions() {
    if (this.openingQuestions) return;
    this.openingQuestions = true;
    try {
      const path = `${ROOT}/Fragen.md`;
      const { workspace, vault } = this.app;
      const file = vault.getAbstractFileByPath(path) || await vault.create(path, '');
      const leaf = workspace.getLeavesOfType('markdown').find(leaf =>
        leaf.view.file?.path === path && leaf.view.containerEl.ownerDocument !== document);
      if (leaf) {
        await workspace.revealLeaf(leaf);
        leaf.view.containerEl.ownerDocument.defaultView.focus();
      } else {
        await workspace.getLeaf('window').openFile(file, { active: true, state: { mode: 'source' } });
      }
    } catch (error) { new Notice(`Fragennotiz konnte nicht geöffnet werden: ${error.message}`); }
    finally { this.openingQuestions = false; }
  }
  async openQuickFilter(event, button) {
    if (this.closeQuickFilter) { this.closeQuickFilter(); return; }
    const doc = button.ownerDocument;
    const panel = doc.body.createDiv({ cls: 'fln-filter-panel' });
    const rect = button.getBoundingClientRect();
    panel.style.top = `${rect.bottom + 4}px`;
    panel.style.left = `${Math.max(4, Math.min(rect.left, doc.documentElement.clientWidth - panel.offsetWidth - 4))}px`;
    const outside = e => {
      if (!panel.contains(e.target) && !e.target.closest?.('.fln-filter')) this.closeQuickFilter();
    };
    doc.addEventListener('pointerdown', outside, true);
    this.closeQuickFilter = () => {
      doc.removeEventListener('pointerdown', outside, true);
      panel.remove();
      this.closeQuickFilter = null;
    };
    const values = await this.readQuickFilters();
    if (!panel.isConnected) return;
    const section = (title, key, options) => {
      panel.createEl('strong', { text: title });
      for (const option of options) {
        const label = panel.createEl('label');
        const input = label.createEl('input', { type: 'checkbox' });
        input.checked = values[key].includes(option);
        label.appendText(option);
        input.onchange = () => this.setQuickFilter(key, option, input.checked);
      }
    };
    // Only subjects belonging to existing error entries belong in the filter.
    const used = new Set();
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!this.isErrorEntry(file)) continue;
      const raw = this.app.metadataCache.getFileCache(file)?.frontmatter?.Fach;
      for (const value of (Array.isArray(raw) ? raw : [raw])) if (typeof value === 'string' && value.trim()) used.add(value.trim());
    }
    const subjects = [...used].filter(name => !this.hiddenSubjects.has(name) &&
      // A deleted subject stays only while it is ticked, so that it can be unticked.
      (!this.isSubjectDeleted(name) || values.Fach.includes(name))).sort((a, b) => a.localeCompare(b, 'de'));
    section('Fächer', 'Fach', subjects);
    section('Klausur', 'Klausur', ['JA', 'NEIN']);
    panel.createEl('button', { text: 'Alle Schnellfilter entfernen' }).onclick = () => {
      for (const input of panel.querySelectorAll('input')) input.checked = false;
      this.setQuickFilter(null, null, false);
    };
  }
  async exportPdf() {
    const table = this.openTables().find(t => Array.isArray(t.data?.properties) && t.data.properties.length);
    if (!table) return new Notice('Öffne zuerst die Fehlerliste.');
    const ipc = window.electron?.ipcRenderer;
    if (!ipc) return new Notice('Der PDF-Export ist nur in der Desktop-App verfügbar.');
    if (this.exporting) return;
    this.exporting = true;
    // Bases has already applied the view's sort, filters and grouping to this data.
    const properties = table.data.properties;
    const groups = table.data.groupedData || [];
    const count = groups.reduce((sum, group) => sum + (group.entries?.length || 0), 0);
    const root = document.createElement('div');
    root.className = 'print fln-print';
    document.body.appendChild(root);
    new Notice('PDF wird erstellt …');
    try {
      root.createEl('h1', { text: 'Fehlerliste' });
      const now = new Date();
      root.createDiv({ cls: 'fln-print-meta', text: `${count} ${count === 1 ? 'Eintrag' : 'Einträge'} · Stand ${now.toLocaleDateString('de-DE')}` });
      const tableEl = root.createEl('table');
      // Print widths are independent of the user's screen and column drags.
      const colgroup = tableEl.createEl('colgroup');
      const printWidths = { fehlerbeschreibung: 46, fach: 15, klausur: 7, 'wo fehler': 10, status: 11, datum: 11 };
      const widths = properties.map(property => printWidths[property.replace(/^note\./, '').toLowerCase()] || 10);
      const total = widths.reduce((a, b) => a + b, 0);
      for (const width of widths) colgroup.createEl('col').style.width = `${(width / total * 100).toFixed(2)}%`;
      const headRow = tableEl.createEl('thead').createEl('tr');
      for (const property of properties) {
        const name = table.config?.getDisplayName?.(property) || property.replace(/^note\./, '');
        headRow.createEl('th', { text: name });
      }
      const body = tableEl.createEl('tbody');
      let math = false;
      for (const group of groups) {
        if (group.key != null && groups.length > 1) {
          const cell = body.createEl('tr', { cls: 'fln-print-group' }).createEl('td', { attr: { colspan: String(properties.length) } });
          cell.setText(String(group.key) || '–');
        }
        for (const entry of group.entries || []) {
          const row = body.createEl('tr');
          for (const property of properties) math = this.renderPrintCell(row.createEl('td'), entry, property) || math;
        }
      }
      if (math) await finishRenderMath().catch(() => {});
      await Promise.all([...body.querySelectorAll('img')].map(img => img.decode().catch(() => {})));
      await new Promise(resolve => setTimeout(resolve, 200));
      const filepath = this.pdfPath(now);
      await new Promise(resolve => {
        ipc.once('print-to-pdf', resolve);
        ipc.send('print-to-pdf', {
          filepath, open: true, pageSize: 'A4', landscape: false, printBackground: true,
          margins: { top: 0.4, bottom: 0.4, left: 0.4, right: 0.4 }
        });
      });
      new Notice(`PDF gespeichert: ${filepath}`);
    } catch (e) {
      new Notice(`PDF-Export fehlgeschlagen: ${e.message}`);
    } finally {
      root.remove();
      this.exporting = false;
    }
  }
  renderPrintCell(td, entry, property) {
    const name = property.replace(/^note\./, '');
    td.dataset.printProperty = name.toLowerCase();
    let value;
    if (property.startsWith('note.')) {
      const frontmatter = this.app.metadataCache.getFileCache(entry.file)?.frontmatter || {};
      const key = Object.keys(frontmatter).find(k => k.toLowerCase() === name.toLowerCase());
      value = key ? frontmatter[key] : undefined;
    } else {
      try { value = entry.getValue(property)?.toString(); } catch (_) {}
    }
    if (value == null || value === '') return false;
    const choice = ['fach', 'klausur', 'status'].includes(name.toLowerCase());
    if (choice || Array.isArray(value)) {
      for (const item of (Array.isArray(value) ? value : [value])) {
        const text = String(item);
        const colors = name.toLowerCase() === 'fach' ? this.subjectColor(text) : COLORS[text];
        const chip = td.createSpan({ cls: 'fln-print-chip', text: '' });
        if (colors) {
          chip.style.background = colors[0]; chip.style.color = colors[1];
          if (name.toLowerCase() !== 'fach') chip.createSpan({ cls: 'fln-print-dot' }).style.background = colors[2];
        }
        chip.appendText(text);
      }
      return false;
    }
    let text = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const [y, m, d] = text.split('-');
      text = `${d}.${m}.${y}`;
    }
    const lines = formattedLines(text);
    appendFormattedLines(td, lines, (parent, line) => this.renderImage(parent, line));
    return lines.some(line => line.parts.some(part => 'math' in part));
  }
  pdfPath(date) {
    const path = require('path'), fs = require('fs');
    let folder;
    try { folder = require('electron').remote.app.getPath('downloads'); }
    catch (_) { folder = path.join(require('os').homedir(), 'Downloads'); }
    const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    let file = path.join(folder, `Fehlerliste ${stamp}.pdf`), n = 2;
    while (fs.existsSync(file)) file = path.join(folder, `Fehlerliste ${stamp} (${n++}).pdf`);
    return file;
  }
  recordUndo(action) {
    if (this.undoing) return;
    this.undoStack.push(action);
    if (this.undoStack.length > 50) this.undoStack.shift();
  }
  isListActive() {
    const view = this.app.workspace.activeLeaf?.view;
    return view?.file?.path?.normalize('NFC') === `${ROOT}/Fehlerliste.base`;
  }
  async undoLast() {
    const action = this.undoStack.pop();
    if (!action) return;
    this.undoing = true;
    try {
      if (action.type === 'bases') {
        // Skip markers whose edit Bases already undid itself.
        if (!action.table.undoStack?.length) { this.undoing = false; return await this.undoLast(); }
        await action.table.undoTransaction();
      } else if (action.type === 'delete') {
        if (this.app.vault.getAbstractFileByPath(action.path)) return new Notice('Der Eintrag existiert bereits.');
        const folder = action.path.slice(0, action.path.lastIndexOf('/'));
        if (folder && !this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
        await this.app.vault.create(action.path, action.content);
        new Notice('Eintrag wiederhergestellt.');
      } else if (action.type === 'create') {
        const file = this.app.vault.getAbstractFileByPath(action.path);
        if (file) { await this.app.fileManager.trashFile(file); new Notice('Neuer Eintrag zurückgenommen.'); }
        // Also untick the subject that was ticked only for this entry.
        if (action.filterSubject) await this.setQuickFilter('Fach', action.filterSubject, false, false);
      } else if (action.type === 'option') {
        await this.setOptionRemoved(action.key, action.value, false);
        new Notice(`„${action.value}“ wieder in der Auswahl.`);
      } else if (action.type === 'image') {
        // Only this property is touched, so later edits elsewhere in the note survive.
        const file = this.app.vault.getAbstractFileByPath(action.path);
        if (!(file instanceof TFile)) throw new Error('Der Eintrag wurde nicht gefunden.');
        await this.app.fileManager.processFrontMatter(file, data => {
          if (data[action.prop] !== action.after) throw new Error('Der Text wurde inzwischen geändert.');
          data[action.prop] = action.before;
        });
        new Notice('Bildänderung zurückgenommen.');
      } else if (action.type === 'filter') {
        // Only the quick filters are touched, so later sorting or column changes survive.
        const file = this.app.vault.getAbstractFileByPath(action.path);
        if (!(file instanceof TFile)) throw new Error('Fehlerliste.base wurde nicht gefunden.');
        const values = { ...action.values, Fach: action.values.Fach.filter(name => !this.hiddenSubjects.has(name)) };
        await this.app.vault.process(file, text => {
          const data = parseYaml(text);
          const { view, own } = this.splitFilters(data, action.view);
          if (!view || view.name !== action.view) throw new Error('Die Ansicht wurde nicht gefunden.');
          this.writeQuickFilters(view, own, values);
          return stringifyYaml(data);
        });
        this.refreshQuickFilterLabel(this.viewName() === action.view ? values : undefined);
        new Notice('Filter zurückgesetzt.');
      } else if (action.type === 'widths') {
        const state = this.limitedTables.get(action.table);
        if (!state) return;
        this.setCustomWidths(action.table, action.widths);
        action.table.updateVirtualDisplay();
        action.table.saveColumnSizes();
        new Notice('Spaltenbreiten zurückgesetzt.');
      }
    } catch (e) {
      new Notice(`Rückgängig fehlgeschlagen: ${e.message}`);
    } finally { this.undoing = false; }
  }
  limitTableWidth(table) {
    if (this.limitedTables.has(table) || typeof table.updateVirtualDisplay !== 'function') return;
    // `intended` holds the widths you set; `applied` what is shown after fitting to the screen.
    const state = { original: table.updateVirtualDisplay, originalSave: table.saveColumnSizes, originalMinHeight: table.containerEl.style.minHeight, intended: new Map(), applied: new Map() };
    // Run before every Bases redraw, including each step of a column drag.
    table.updateVirtualDisplay = (...args) => {
      // Every row is already mounted for variable heights. Scrolling must not
      // recycle those rows through the native fixed-height virtualizer again.
      const layoutKey = () => JSON.stringify([
        table.containerEl.parentElement?.clientWidth,
        table.data?.properties?.map(property => [property, table.columnInfo[property]?.customWidth]),
        table.data?.groupedData?.map(group => [table.isGroupCollapsed(group), group.entries.map(entry => entry.file.path)]),
        table.activeCell, table.selection
      ]);
      const key = layoutKey();
      if (!state.layoutDirty && state.layoutKey === key && state.layoutData === table.data) {
        // Bases reads this when it redraws; without it the list would jump back to an old position.
        if (state.nativeHeight && table.scrollEl) table.lastScroll = { ...table.lastScroll, top: table.scrollEl.scrollTop / state.nativeHeight };
        return;
      }
      state.layoutDirty = false;
      try { this.clampColumns(table, state); } catch (_) {}
      const before = state.layoutData && table.containerEl.isShown() ? this.visibleRows(table, state) : null;
      const { scrollEl, pendingScroll } = table;
      const scrollTop = scrollEl?.scrollTop;
      // Offer every kept row, otherwise Bases builds the visible ones again.
      if (state.pool) {
        const kept = [];
        for (const group of table.data?.groupedData || []) for (const entry of group.entries) {
          const row = this.keptRow(state, entry.file);
          if (row) kept.push(row);
        }
        table.rows = kept;
      }
      // A restored position needs the real heights of everything above it.
      if (pendingScroll?.top > 0) state.filled = true;
      const result = this.withRowsInPlace(table, () => state.original.apply(table, args));
      const nativeHeight = parseFloat(table.containerEl.style.height) || 0;
      this.fitEntryRows(table);
      if (before) this.settleRows(table, state, before, scrollTop, state.layoutData !== table.data);
      // Bases calculates with equal row heights, so its restored position is only right in those terms.
      else if (pendingScroll && nativeHeight) scrollEl.scrollTop = nativeHeight * pendingScroll.top;
      state.nativeHeight = nativeHeight;
      state.layoutKey = layoutKey();
      state.layoutData = table.data;
      return result;
    };
    state.originalCellRect = table.getCellRect;
    state.originalClosestCell = table.getClosestCellIndexWithinGroup;
    table.getCellRect = index => {
      const rect = state.originalCellRect.call(table, index);
      const row = state.rowGeometry?.[index.groupIdx]?.[index.row];
      if (row) {
        const fixedHeight = table.getRowBaseHeight() * table.getRowHeightMult();
        rect.top += row.top - index.row * fixedHeight;
        rect.bottom += row.top - index.row * fixedHeight + row.height - fixedHeight;
      }
      return rect;
    };
    table.getClosestCellIndexWithinGroup = (event, groupIdx) => {
      const index = state.originalClosestCell.call(table, event, groupIdx);
      const rows = state.rowGeometry?.[groupIdx];
      if (rows?.length) {
        const container = table.containerEl;
        const scale = container.getBoundingClientRect().width / container.offsetWidth || 1;
        const y = (event.clientY - table.groups[groupIdx].tbodyEl.getBoundingClientRect().top) / scale;
        const row = rows.findIndex(row => y < row.top + row.height);
        index.row = row < 0 ? rows.length - 1 : row;
      }
      return index;
    };
    // Save your own widths, not the ones temporarily shortened for a narrow window.
    if (typeof state.originalSave === 'function') {
      table.saveColumnSizes = (...args) => {
        try { this.clampColumns(table, state); } catch (_) {}
        const before = state.saved;
        state.saved = new Map(state.intended);
        if (before && [...state.intended].some(([property, width]) => before.get(property) !== width)) {
          this.recordUndo({ type: 'widths', table, widths: before });
        }
        const shown = this.setCustomWidths(table, state.intended);
        try { return state.originalSave.apply(table, args); }
        finally { this.setCustomWidths(table, shown); }
      };
    }
    // Mark each Bases edit in the shared history so Cmd+Z keeps the right order.
    if (typeof table.createTransaction === 'function' && Array.isArray(table.undoStack)) {
      state.originalTransaction = table.createTransaction;
      table.createTransaction = async (...args) => {
        const before = table.undoStack.length;
        const result = await state.originalTransaction.apply(table, args);
        if (table.undoStack.length > before) this.recordUndo({ type: 'bases', table });
        return result;
      };
    }
    // Late size changes (pictures, fonts, editing) are corrected before the next paint.
    state.observed = new WeakSet();
    state.resize = new ResizeObserver(entries => {
      let changed = false;
      for (const row of new Set(entries.map(entry => entry.target.parentElement))) {
        const item = table.rows.find(item => item.el === row);
        const height = item?.flnHeight && this.rowHeight(table, item);
        if (!height || height === item.flnHeight) continue;
        item.flnHeight = height; changed = true;
      }
      if (changed) this.refitRows(table, state, () => this.placeRows(table, state));
    });
    this.limitedTables.set(table, state);
    table.updateVirtualDisplay();
    state.saved = new Map(state.intended);
  }
  // Bases takes rows it considers out of view off the page, even while one is being clicked or edited.
  withRowsInPlace(table, redraw) {
    const rows = table.rows.filter(row => row.el.flnKept);
    const bodies = (table.groups || []).map(group => group.tbodyEl);
    for (const row of rows) row.el.detach = () => {};
    for (const body of bodies) body.setChildrenInPlace = children => {
      for (const child of [...body.children]) if (!child.flnKept && !children.includes(child)) child.remove();
      for (const child of children) if (child.parentNode !== body) body.appendChild(child);
    };
    try { return redraw(); }
    finally {
      for (const row of rows) delete row.el.detach;
      for (const body of bodies) delete body.setChildrenInPlace;
    }
  }
  keptRow(state, file) {
    const row = state.pool?.get(file);
    return row?.entry?.file === file ? row : null;
  }
  fitEntryRows(table, complete = false) {
    const state = this.limitedTables.get(table);
    const groups = table.data?.groupedData;
    const Row = table.rows?.[0]?.constructor || state?.Row;
    if (!state || !groups || !Row || !table.containerEl.isShown()) return;
    state.Row = Row;
    table.containerEl.classList.add('fln-auto-rows');
    const properties = table.data.properties;
    const widths = properties.map(prop => table.columnInfo[prop].getWidth(table.minColWidth, table.maxColWidth));
    const width = widths.reduce((sum, value) => sum + value, 0);
    const layout = [widths, properties, this.settings.fontSize, this.mathAvailable].join('|');
    // Bases assumes equal heights and drops rows outside the viewport. Keep every row,
    // so that a change only costs the rows it touches.
    const pool = state.pool ||= new Map();
    const native = new Set(table.rows);
    for (const row of [...table.unusedRows, ...table.rows]) if (row.entry) pool.set(row.entry.file, row);
    const set = (el, key, value) => { if (el.style[key] !== value) el.style[key] = value; };
    // All writes first, then all measurements, then the positions: one layout instead of one per row.
    const rows = [];
    // While a width is being dragged, only follow with the rows around the visible part.
    const near = state.layout && state.layout !== layout ? this.visibleRows(table, state, table.scrollEl.clientHeight) : null;
    const waiting = new Set();
    let budget = complete ? 25 : 0;
    // On opening, build the first screens at once and the rest in small steps right after.
    const limit = state.filled ? Infinity : state.limit ||= 30;
    let index = 0, postponed = 0;
    const visibleGroups = groups.map((group, groupIdx) => {
      if (table.isGroupCollapsed(group)) return [];
      const { tbodyEl } = table.groups[groupIdx];
      return group.entries.map(entry => {
        let row = this.keptRow(state, entry.file);
        if (!row && index++ >= limit) { postponed++; return null; }
        if (!row) { row = new Row(table); pool.set(entry.file, row); }
        // Bases cells compare their value first, so an unchanged row costs nothing here.
        if (row.entry !== entry || row.flnProperties !== properties) { row.render(entry, properties); row.flnProperties = properties; }
        if (near && row.flnHeight && row.flnWidths !== layout && !near.has(entry.file) && budget-- <= 0) waiting.add(row);
        if (native.has(row) || (row.flnWidths !== layout && !waiting.has(row))) { row.virtualize(widths, 0, width); row.flnWidths = layout; }
        row.el.flnKept = true;
        if (row.el.parentNode !== tbodyEl) tbodyEl.appendChild(row.el);
        if (!waiting.has(row)) set(row.el, 'width', `${width}px`);
        rows.push(row);
        return row;
      });
    });
    const shown = new Set(rows);
    for (const [file, row] of pool) {
      if (shown.has(row)) continue;
      row.el.remove();
      if (row.entry?.file !== file || this.app.vault.getAbstractFileByPath(file.path) !== file) {
        pool.delete(file);
        for (const cell of row.cells) this.clearMathPreview(cell.el);
      }
    }
    this.decorateCells(table.containerEl);
    const stale = rows.filter(row => {
      if (waiting.has(row)) return false;
      const content = `${layout}|${row.el.textContent}`;
      if (row.flnContent === content && row.flnHeight && !row.el.flnResized) return false;
      row.el.flnResized = false;
      row.flnContent = content;
      return true;
    });
    for (const row of stale) row.el.classList.add('fln-measuring');
    for (const row of stale) row.flnHeight = this.rowHeight(table, row);
    for (const row of stale) row.el.classList.remove('fln-measuring');
    for (const row of rows) for (const cell of row.cells) if (!state.observed.has(cell)) { state.observed.add(cell); state.resize.observe(cell.el); }
    const estimate = postponed ? Math.round(rows.reduce((sum, row) => sum + row.flnHeight, 0) / (rows.length || 1)) || 60 : 0;
    state.groups = visibleGroups; state.estimate = estimate;
    table.rows = rows;
    table.unusedRows = [];
    clearTimeout(state.settling);
    if (!waiting.size) state.layout = layout;
    else state.settling = setTimeout(() => {
      if (this.limitedTables.get(table) === state) this.refitRows(table, state, () => this.fitEntryRows(table, true));
    }, complete ? 0 : 150);
    if (!postponed) state.filled = true;
    else if (!state.filling) state.filling = requestAnimationFrame(() => setTimeout(() => {
      state.filling = null;
      if (this.limitedTables.get(table) === state) this.refitRows(table, state);
    }));
    this.placeRows(table, state);
  }
  // Moves the measured rows to their places. Changes no row's contents or width.
  placeRows(table, state) {
    const set = (el, key, value) => { if (el.style[key] !== value) el.style[key] = value; };
    const gap = parseFloat(getComputedStyle(table.containerEl).getPropertyValue('--bases-table-group-gap')) || 10;
    state.rowGeometry = [];
    let groupTop = 0;
    state.groups.forEach((rows, groupIdx) => {
      const view = table.groups[groupIdx];
      const geometry = state.rowGeometry[groupIdx] = [];
      let top = 0;
      for (const row of rows) {
        const height = row ? row.flnHeight : state.estimate;
        if (row) { set(row.el, 'height', `${height}px`); set(row.el, 'top', `${top}px`); }
        geometry.push({ top, height, row }); top += height;
      }
      set(view.tbodyEl, 'height', `${top}px`);
      set(view.tableEl, 'top', `${groupTop}px`);
      geometry.offset = groupTop + view.childStart;
      groupTop += view.selfHeight + top + (groupIdx < state.groups.length - 1 ? gap : 0);
    });
    set(table.containerEl, 'height', `${groupTop}px`);
    // Native redraws briefly restore fixed row heights. Keep the measured extent
    // so the browser does not clamp the scroll position during that redraw.
    set(table.containerEl, 'minHeight', `${groupTop}px`);
    for (const [selection, el, range] of [[table.activeCell, table.activeCellEl, false], [table.selection, table.selectionEl, true]]) {
      if (!selection) continue;
      const geometry = state.rowGeometry[selection.groupIdx];
      const first = geometry?.[range ? selection.top : selection.row];
      const last = geometry?.[range ? selection.bottom : selection.row];
      if (!first || !last) continue;
      set(el, 'insetBlockStart', `${first.top}px`);
      set(el, 'height', `${last.top + last.height - first.top - (range ? 0 : 1)}px`);
    }
  }
  // New sizes above the visible part must not move what you are looking at.
  refitRows(table, state, fit = () => this.fitEntryRows(table)) {
    if (!table.containerEl.isShown()) return;
    const before = this.visibleRows(table, state), { scrollTop } = table.scrollEl;
    fit();
    if (before.size) this.settleRows(table, state, before, scrollTop, false);
  }
  rowHeight(table, row) {
    return Math.max(table.getRowBaseHeight(), ...row.cells.map(cell => Math.ceil(cell.el.scrollHeight))) + 1;
  }
  // Rows on screen with their distance from the top of the list, from the last measurement.
  visibleRows(table, state, margin = 0) {
    const result = new Map();
    const from = table.scrollEl.scrollTop - margin, to = from + table.scrollEl.clientHeight + 2 * margin;
    for (const group of state.rowGeometry || []) for (const { top, height, row } of group) {
      const y = group.offset + top;
      if (row && y < to && y + height > from) result.set(row.entry.file, { row, y, height });
    }
    return result;
  }
  // Keep the entries you are looking at in place and let the others glide to their new positions.
  settleRows(table, state, before, scrollTop, reordered = true) {
    const { scrollEl } = table;
    if (reordered) this.hideRowTrash();
    const position = new Map();
    for (const group of state.rowGeometry) for (const { top, row } of group) if (row) position.set(row.entry.file, group.offset + top);
    const moved = [...before].filter(([file]) => position.has(file)).map(([file, { row, y }]) => ({ file, row, by: Math.round(position.get(file) - y) }));
    let shift = 0;
    if (!this.releaseDeletionScroll) {
      // The entry being edited or clicked must not slip away under the pointer.
      const held = this.editedElement()?.closest('.bases-tr') || (performance.now() < this.pressedUntil ? this.pressedRow : null);
      const anchor = held && moved.find(({ row }) => row.el === held);
      if (anchor && Math.abs(anchor.by) <= scrollEl.clientHeight / 2) shift = anchor.by;
      else if (scrollTop > 0 && moved.length) {
        const [first, second = first] = moved;
        if (!reordered) shift = first.file === before.keys().next().value ? first.by : 0;
        else {
          // Follow the first visible row, or the second if the first one itself was moved elsewhere.
          const by = Math.abs(second.by) < Math.abs(first.by) ? second.by : first.by;
          // A new sort order moves every row differently; then the scroll position simply stays.
          if (moved.filter(item => item.by === by).length * 2 >= before.size) shift = by;
        }
      }
    }
    const scroll = Math.max(0, scrollTop + shift);
    if (scrollEl.scrollTop !== scroll) scrollEl.scrollTop = scroll;
    if (!(reordered || performance.now() < this.glideUntil) || reducedMotion()) return;
    const delta = scrollEl.scrollTop - scrollTop;
    const options = { duration: 180, easing: 'cubic-bezier(.2, 0, 0, 1)' };
    for (const [file, { row, y, height }] of this.visibleRows(table, state)) {
      const old = before.get(file);
      const move = old ? old.y - y + delta : 0;
      if (!old && reordered) row.el.animate([{ opacity: 0 }, { opacity: 1 }], options);
      // Added up, so that a second change during the movement continues it instead of jumping.
      else if (Math.abs(move) > 1) row.el.animate([{ transform: `translateY(${move}px)` }, { transform: 'translateY(0)' }], { ...options, composite: 'add' });
      if (old && Math.abs(old.height - height) > 1) row.el.animate([{ height: `${old.height}px` }, { height: `${height}px` }], options);
      if (reordered && file.path === this.newEntryPath) {
        this.newEntryPath = null;
        row.el.classList.add('fln-new-entry');
        row.el.addEventListener('animationend', event => { if (event.animationName === 'fln-new-entry') row.el.classList.remove('fln-new-entry'); });
      }
    }
  }
  setCustomWidths(table, widths) {
    const previous = new Map();
    for (const [property, width] of widths) {
      const info = table.columnInfo?.[property];
      if (!info) continue;
      previous.set(property, info.customWidth); info.customWidth = width;
    }
    return previous;
  }
  clampColumns(table, state) {
    const properties = table.data?.properties;
    if (!Array.isArray(properties) || !properties.length || !table.scrollEl) return;
    const infos = properties.map(property => table.columnInfo?.[property]);
    if (infos.some(info => !info || typeof info.getWidth !== 'function')) return;
    const available = Math.floor(table.scrollEl.clientWidth) - 1;
    if (available <= 0) return;
    // A width that differs from what we last applied was set by you (drag) or by Bases (saved config).
    const changed = [];
    properties.forEach((property, i) => {
      const width = infos[i].customWidth;
      if (state.applied.has(property) && width === state.applied.get(property)) return;
      if (state.intended.has(property) && width !== state.intended.get(property)) changed.push(property);
      state.intended.set(property, width);
    });
    for (const property of [...state.intended.keys()]) if (!properties.includes(property)) state.intended.delete(property);
    const min = table.minColWidth || 40, max = table.maxColWidth || 300;
    properties.forEach((property, i) => { infos[i].customWidth = state.intended.get(property); });
    const widths = infos.map(info => info.getWidth(min, max));
    let excess = widths.reduce((a, b) => a + b, 0) - available;
    if (excess > 0) {
      // Shrink the column you just widened first, then the description, then the widest.
      const rest = properties.filter(property => !changed.includes(property))
        .sort((a, b) => (b === DESCRIPTION) - (a === DESCRIPTION) || widths[properties.indexOf(b)] - widths[properties.indexOf(a)]);
      for (const property of [...changed, ...rest]) {
        if (excess <= 0) break;
        if (property !== DESCRIPTION && !changed.includes(property)) {
          // Narrow window: lower the widest columns together instead of crushing a single one.
          const others = rest.filter(name => name !== DESCRIPTION).map(name => properties.indexOf(name));
          const target = others.reduce((sum, i) => sum + widths[i], 0) - excess;
          let low = min, high = Math.max(...others.map(i => widths[i]));
          while (high - low > .5) {
            const level = (low + high) / 2;
            if (others.reduce((sum, i) => sum + Math.min(widths[i], level), 0) > target) high = level; else low = level;
          }
          for (const i of others) if (widths[i] > low) infos[i].customWidth = widths[i] = Math.floor(low);
          break;
        }
        const i = properties.indexOf(property);
        const floor = property === DESCRIPTION ? DESCRIPTION_MIN : min;
        const cut = Math.min(excess, Math.max(0, widths[i] - floor));
        if (!cut) continue;
        widths[i] -= cut; excess -= cut;
        infos[i].customWidth = widths[i];
        // A column you drag stops at the edge, and that is the width that gets saved.
        if (changed.includes(property)) state.intended.set(property, widths[i]);
      }
    }
    state.applied = new Map(properties.map((property, i) => [property, infos[i].customWidth]));
  }
  releaseTable(table, state) {
    this.limitedTables.delete(table);
    state.resize?.disconnect();
    clearTimeout(state.settling);
    table.updateVirtualDisplay = state.original;
    table.getCellRect = state.originalCellRect;
    table.getClosestCellIndexWithinGroup = state.originalClosestCell;
    if (state.originalSave) table.saveColumnSizes = state.originalSave;
    if (state.originalTransaction) table.createTransaction = state.originalTransaction;
    table.containerEl.classList.remove('fln-auto-rows');
    table.containerEl.style.minHeight = state.originalMinHeight;
    for (const row of table.rows) row.el.style.removeProperty('height');
    for (const row of state.pool?.values() || []) {
      for (const key of ['flnHeight', 'flnWidths', 'flnContent', 'flnProperties']) delete row[key];
      delete row.el.flnKept;
      for (const cell of row.cells) this.clearMathPreview(cell.el);
    }
    this.setCustomWidths(table, state.intended);
  }
  openTables() {
    const tables = [];
    for (const leaf of this.app.workspace.getLeavesOfType?.('bases') || []) {
      const view = leaf.view;
      if (view.file?.path?.normalize('NFC') !== `${ROOT}/Fehlerliste.base`) continue;
      const table = view.controller?.view;
      if (table) tables.push(table);
    }
    return tables;
  }

  isSubjectInput() {
    const active = document.activeElement;
    const cell = active?.closest?.('[data-property]');
    const property = cell?.getAttribute('data-property')?.replace(/^note\./, '').toLowerCase();
    const row = active?.closest?.('.metadata-property[data-property-key]');
    return (cell?.closest('.fln-base') && property === 'fach') ||
      Boolean(active?.closest?.('.metadata-property-value') && row?.getAttribute('data-property-key')?.toLowerCase() === 'fach');
  }
  isSubjectDeleted(name) { return (this.settings.deletedSubjects || []).includes(name); }
  isSubjectRemoved(name) { return this.settings.removedSubjects.includes(name) || this.isSubjectDeleted(name); }
  isOptionRemoved(key, value) {
    return key === 'fach' ? this.hiddenSubjects.has(value) || this.isSubjectRemoved(value) : (this.settings.removedOptions[key] || []).includes(value);
  }
  async setOptionRemoved(key, value, removed) {
    if (key === 'fach') return this.setSubjectRemoved(value, removed);
    const previous = this.settings.removedOptions;
    const values = new Set(previous[key] || []);
    if (removed) values.add(value); else values.delete(value);
    this.settings.removedOptions = { ...previous, [key]: [...values] };
    try { await this.saveData(this.settings); }
    catch (error) { this.settings.removedOptions = previous; throw error; }
  }
  availableOptions(key, values) {
    // Never leave a required choice empty: if everything was removed, offer all values.
    const left = values.filter(value => !this.isOptionRemoved(key, value));
    return left.length ? left : values;
  }
  async updateSettings(changes) {
    const previous = {};
    for (const key of Object.keys(changes)) previous[key] = this.settings[key];
    Object.assign(this.settings, changes);
    try { await this.saveData(this.settings); }
    catch (error) { Object.assign(this.settings, previous); throw error; }
  }
  async setSubjectRemoved(name, removed) {
    const without = key => (this.settings[key] || []).filter(value => value !== name);
    const changes = { removedSubjects: without('removedSubjects') };
    if (removed) { changes.removedSubjects.push(name); changes.addedSubjects = without('addedSubjects'); }
    else changes.deletedSubjects = without('deletedSubjects');
    await this.updateSettings(changes);
  }
  async addSubject(name) {
    await this.setSubjectRemoved(name, false);
    // Offered for new errors right away, even before the first entry uses it.
    await this.updateSettings({ addedSubjects: [...new Set([...(this.settings.addedSubjects || []), name])] });
  }
  subjectEntryCount(name) {
    return this.app.vault.getMarkdownFiles().filter(file => {
      if (!this.isErrorEntry(file)) return false;
      const raw = this.app.metadataCache.getFileCache(file)?.frontmatter?.Fach;
      return (Array.isArray(raw) ? raw : [raw]).some(value => typeof value === 'string' && value.trim() === name);
    }).length;
  }
  async deleteSubject(name) {
    const used = this.subjectEntryCount(name) > 0;
    // Entries that still use the subject keep its color and stay hidden if they were hidden.
    if (!used && this.hiddenSubjects?.has(name)) await this.setSubjectHidden(name, false);
    const without = key => (this.settings[key] || []).filter(value => value !== name);
    const changes = {
      removedSubjects: without('removedSubjects'), addedSubjects: without('addedSubjects'),
      // Remember the name: built-in subjects and old notes would otherwise bring it back.
      deletedSubjects: [...without('deletedSubjects'), name]
    };
    if (!used) changes.subjectColors = Object.fromEntries(Object.entries(this.settings.subjectColors).filter(([key]) => key !== name));
    if (this.settings.lastUsedSubject === name) changes.lastUsedSubject = '';
    await this.updateSettings(changes);
  }
  lastEntryDefaults() {
    const latest = this.app.vault.getMarkdownFiles().filter(file => this.isErrorEntry(file))
      .sort((a, b) => b.stat.ctime - a.stat.ctime)[0];
    if (!latest) return this.settings.lastEntryDefaults || {};
    const data = this.app.metadataCache.getFileCache(latest)?.frontmatter;
    if (!data) return this.settings.lastEntryDefaults || {};
    const values = {};
    for (const name of ['Fach', 'Klausur', 'Wo Fehler', 'Status']) {
      const key = Object.keys(data).find(key => key.toLowerCase() === name.toLowerCase());
      const raw = data[key];
      const value = Array.isArray(raw) ? raw[0] : raw;
      values[name] = typeof value === 'string' ? value : '';
    }
    return values;
  }
  lastUsedSubject(options) {
    const saved = this.settings.lastUsedSubject;
    if (options.includes(saved)) return saved;
    const files = this.app.vault.getMarkdownFiles().filter(file => this.isErrorEntry(file))
      .sort((a, b) => b.stat.ctime - a.stat.ctime);
    for (const file of files) {
      const raw = this.app.metadataCache.getFileCache(file)?.frontmatter?.Fach;
      const subject = (Array.isArray(raw) ? raw : [raw])
        .find(value => typeof value === 'string' && options.includes(value.trim()));
      if (subject) return subject.trim();
    }
    return options[0] || '';
  }
  usedSubjects() {
    const used = new Set();
    // Only actual error entries count; templates, option lists and colors do not.
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!file.path.normalize('NFC').startsWith(`${ROOT}/Einträge/`)) continue;
      const raw = this.app.metadataCache.getFileCache(file)?.frontmatter?.Fach;
      for (const value of (Array.isArray(raw) ? raw : [raw])) {
        if (typeof value === 'string' && value.trim()) used.add(value.trim());
      }
    }
    for (const name of this.settings.addedSubjects || []) used.add(name);
    return [...used].filter(name => !this.hiddenSubjects.has(name) && !this.isSubjectRemoved(name)).sort((a, b) => a.localeCompare(b, 'de'));
  }
  subjects(includeRemoved = false) {
    const all = new Set([...SUBJECTS, ...Object.keys(this.settings.subjectColors)]);
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!file.path.startsWith(`${ROOT}/`)) continue;
      const raw = this.app.metadataCache.getFileCache(file)?.frontmatter?.Fach;
      for (const value of (Array.isArray(raw) ? raw : [raw])) {
        if (typeof value === 'string' && value.trim()) all.add(value.trim());
      }
    }
    return [...all].filter(name => !this.isSubjectDeleted(name) && (includeRemoved || !this.isSubjectRemoved(name))).sort((a,b) => a.localeCompare(b, 'de'));
  }
  async setSubjectColor(name, hex) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
    const rgb = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
    const mix = (target, amount) => `rgb(${rgb.map(value => Math.round(value * (1 - amount) + target * amount)).join(', ')})`;
    const previous = this.settings.subjectColors[name];
    Object.defineProperty(this.settings.subjectColors, name, { value: [mix(255, .84), mix(0, .55), hex], enumerable: true, writable: true, configurable: true });
    clearTimeout(this.colorSaveTimer);
    try { await this.saveData(this.settings); }
    catch (error) {
      if (previous) this.settings.subjectColors[name] = previous;
      else delete this.settings.subjectColors[name];
      throw error;
    }
    document.querySelectorAll('.fln-option-pill').forEach(pill => {
      if (pill.closest('[data-property-key="fach"]') && pill.textContent === name) paint(pill, name, false, this.subjectColor(name));
    });
    this.scheduleRefresh();
  }
  subjectColor(value, persist = true) {
    if (Object.hasOwn(this.settings.subjectColors, value)) return this.settings.subjectColors[value];
    if (Object.hasOwn(COLORS, value)) return COLORS[value];
    // Choose the most distinct available hue; persist it so it does not change later.
    const used = [272, 6, 42, 210, 145];
    for (const colors of Object.values(this.settings.subjectColors)) {
      const match = /^hsl\((\d+)/.exec(colors[0]);
      if (match) used.push(Number(match[1]));
    }
    let best = 0, distance = -1;
    for (let hue = 0; hue < 360; hue++) {
      const d = Math.min(...used.map(h => Math.min(Math.abs(hue-h), 360-Math.abs(hue-h))));
      if (d > distance) { best = hue; distance = d; }
    }
    const colors = [`hsl(${best}, 50%, 89%)`, `hsl(${best}, 50%, 28%)`, `hsl(${best}, 50%, 50%)`];
    if (!persist) return colors;
    Object.defineProperty(this.settings.subjectColors, value, { value: colors, enumerable: true, writable: true, configurable: true });
    clearTimeout(this.colorSaveTimer);
    this.colorSaveTimer = setTimeout(() => this.saveData(this.settings).catch(() => new Notice('Fachfarbe konnte nicht dauerhaft gespeichert werden.')), 200);
    return colors;
  }
  decorateOption(item, key, value) {
    if (item.querySelector(':scope > .fln-option-pill')) return;
    // The row stays neutral; only the value is a colored chip, followed by a trash button.
    const pill = document.createElement('span');
    pill.className = 'fln-option-pill';
    pill.append(...item.childNodes);
    item.classList.add('fln-option');
    item.append(pill);
    if (key === 'fach') paint(pill, value, false, this.subjectColor(value));
    else paint(pill, value, true);
    const trash = document.createElement('button');
    trash.className = 'fln-option-trash clickable-icon';
    trash.setAttribute('aria-label', `„${value}“ aus der Auswahl entfernen`);
    setIcon(trash, 'trash-2');
    // Keep focus in the cell and keep the click from selecting the option.
    trash.addEventListener('mousedown', event => event.preventDefault());
    trash.addEventListener('click', async event => {
      event.preventDefault(); event.stopPropagation();
      trash.disabled = true;
      try {
        await this.setOptionRemoved(key, value, true);
        this.recordUndo({ type: 'option', key, value });
        item.classList.add('fln-hidden-subject');
        new Notice(`„${value}“ entfernt. Wiederherstellen unter „Fächer“.`);
      } catch (_) { trash.disabled = false; new Notice('Die Änderung konnte nicht gespeichert werden.'); }
    });
    item.append(trash);
  }
  onunload() {
    this.closeQuickFilter?.();
    this.releaseDeletionScroll?.();
    this.imageFullscreen?.close();
    for (const [table, state] of this.limitedTables || []) {
      this.releaseTable(table, state);
      try { table.updateVirtualDisplay(); } catch (_) {}
    }
    document.querySelectorAll('.fln-option-header, .fln-option-trash').forEach(x => x.remove());
    document.querySelectorAll('.fln-option-menu').forEach(x => x.classList.remove('fln-option-menu'));
    for (const [cell] of this.mathPreviews || []) this.clearMathPreview(cell);
    document.body.classList.remove('fln-text-edit');
    document.querySelectorAll('.fln-new, .fln-manage, .fln-pdf, .fln-filter, .fln-questions, .fln-print').forEach(x => x.remove());
    document.querySelectorAll('.fln-shell').forEach(x => { x.style.removeProperty('--fln-font-size'); x.classList.remove('fln-shell'); });
    document.querySelectorAll('.fln-hidden-subject').forEach(x => x.classList.remove('fln-hidden-subject'));
    document.querySelectorAll('.fln-base').forEach(x => x.classList.remove('fln-base'));
    document.querySelectorAll('.fln-pill').forEach(x => {
      x.classList.remove('fln-pill','fln-dot');
      for (const p of ['--fln-bg','--fln-text','--fln-dot']) x.style.removeProperty(p);
    });
  }
};
