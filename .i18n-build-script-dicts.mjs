// Erzeugt aus Spiel/i18n/<code>.json die Script-Fallbacks Spiel/i18n/<code>.json.js.
// Grund: Wird das Spiel per file:// geöffnet, blockiert Chrome fetch() auf lokale
// Dateien ("URL scheme file is not supported"). <script src> funktioniert dort.
// Aufruf: node .i18n-build-script-dicts.mjs          (schreibt die Dateien)
//         node .i18n-build-script-dicts.mjs --check  (prüft nur, Exit 1 bei Abweichung)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(ROOT, 'Spiel', 'i18n');
const CODES = ['en', 'de', 'es'];
const checkOnly = process.argv.includes('--check');
let ok = true;

for (const code of CODES) {
  const jsonPath = path.join(DIR, code + '.json');
  const jsPath = path.join(DIR, code + '.json.js');
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const keys = Object.keys(data);
  const body =
    `/* VOIDGL.ITCH.io – i18n-Sprachdatei "${code}" als Script-Fallback für file://.\n` +
    `   AUTOMATISCH ERZEUGT aus ${code}.json (${keys.length} Schlüssel) – nicht von Hand bearbeiten.\n` +
    `   Neu erzeugen: node .i18n-build-script-dicts.mjs */\n` +
    `(window.__I18N_SCRIPT_DICTS__ = window.__I18N_SCRIPT_DICTS__ || {})[${JSON.stringify(code)}] = ${JSON.stringify(data)};\n`;
  if (checkOnly) {
    const cur = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : '';
    const same = cur === body;
    if (!same) ok = false;
    console.log(`${same ? 'OK  ' : 'DIFF'} ${code}.json.js (${keys.length} Schlüssel)`);
  } else {
    fs.writeFileSync(jsPath, body, 'utf8');
    console.log(`geschrieben: ${code}.json.js (${keys.length} Schlüssel, ${body.length} Bytes)`);
  }
}
process.exit(ok ? 0 : 1);
