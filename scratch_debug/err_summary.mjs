import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calcul_3cl } from '@open3cl/engine';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
set_bug_for_bug_compat();
const dir = process.argv[2];
const log = console.log;
function strip(node) {
  if (Array.isArray(node)) return node.map(strip);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sortie') continue;
      if (k === 'donnee_intermediaire') { out[k] = {}; continue; }
      out[k] = strip(v);
    }
    return out;
  }
  return node;
}
const counts = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  console.log = console.error = console.warn = () => {};
  let msg = null;
  try {
    const dpe = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
    if (String(dpe.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') { console.log = log; continue; }
    const out = calcul_3cl(strip(dpe));
    if (!out) msg = 'null';
  } catch (e) {
    msg = (e.message || String(e)).split('\n')[0].slice(0, 110) + ' @ ' + ((e.stack || '').split('\n')[1] || '').trim().replace(/.*node_modules\/@open3cl\/engine\//, '');
  }
  console.log = log;
  if (msg) counts[msg] = (counts[msg] || 0) + 1;
}
console.log(JSON.stringify(counts, null, 1));
