import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { periodeFromAnnee } from '../src/builder.mjs';
import enums from '@open3cl/engine/enums.js';
const dir = 'refs/open3cl-engine/test/fixtures';
const ecarts = {}; let n = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe; const cg = d.logement?.caracteristique_generale; if (!cg) continue;
  const an = Number(cg.annee_construction), p = String(cg.enum_periode_construction_id), mine = periodeFromAnnee(an);
  n++; if (p !== String(mine)) { const k = `${an} : DPE ${p} (${enums.periode_construction[p]}) / nous ${mine}`; ecarts[k] = (ecarts[k] || 0) + 1; }
}
console.log(n, 'DPE ;', Object.keys(ecarts).length ? ecarts : 'aucun écart'); console.log(JSON.stringify(enums.periode_construction));
