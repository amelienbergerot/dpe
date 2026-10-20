import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const r = [], parOr = { 1: 0, 2: 0, 3: 0, 4: 0 }; let tot = 0; const niv = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const sh = d.logement.caracteristique_generale.surface_habitable_logement;
  const bs = arr(d.logement.enveloppe.baie_vitree_collection, 'baie_vitree').map((b) => b.donnee_entree);
  const s = bs.reduce((a, b) => a + (b.surface_totale_baie || 0), 0);
  r.push(s / sh);
  const n = d.logement.caracteristique_generale.nombre_niveau_logement || 1; (niv[n] ??= []).push(s / sh);
  for (const b of bs) if (parOr[b.enum_orientation_id] !== undefined) { parOr[b.enum_orientation_id] += b.surface_totale_baie; tot += b.surface_totale_baie; }
}
r.sort((a, b) => a - b);
console.log('maisons', r.length, 'ratio surface vitrée / SH : médian', r[Math.floor(r.length / 2)].toFixed(3), 'p25', r[Math.floor(r.length / 4)].toFixed(3), 'p75', r[Math.floor((3 * r.length) / 4)].toFixed(3));
console.log('répartition par orientation (sud, nord, est, ouest)', Object.values(parOr).map((v) => (v / tot * 100).toFixed(0) + ' %').join(' / '));
for (const [n, v] of Object.entries(niv)) { v.sort((a, b) => a - b); console.log('niveaux', n, v.length, 'médian', v[Math.floor(v.length / 2)].toFixed(3)); }
