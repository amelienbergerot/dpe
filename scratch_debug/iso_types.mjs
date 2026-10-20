import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
const dir = 'refs/open3cl-engine/test/fixtures';
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const cnt = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe; const env = d.logement?.enveloppe; if (!env) continue;
  for (const [col, k, nom] of [['plancher_haut_collection', 'plancher_haut', 'PH'], ['plancher_bas_collection', 'plancher_bas', 'PB']]) for (const p of arr(env[col], k)) {
    const de = p.donnee_entree; const iso = String(de.enum_type_isolation_id); if (!['3', '4', '6', '5'].includes(iso)) continue;
    const key = `${nom} adj${de.enum_type_adjacence_id} type${de.enum_type_plancher_haut_id ?? de.enum_type_plancher_bas_id} iso${iso}`; cnt[key] = (cnt[key] || 0) + 1;
  }
}
console.log(Object.entries(cnt).sort().map(([k, v]) => `${k}: ${v}`).join('\n'));
