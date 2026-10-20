import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const c = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const env = d.logement.enveloppe;
  for (const p of arr(env.porte_collection, 'porte').map((x) => x.donnee_entree)) if (String(p.enum_methode_saisie_uporte_id) !== '1') { const k = `porte méthode ${p.enum_methode_saisie_uporte_id} uporte_saisi=${p.uporte_saisi}`; c[k] = (c[k] || 0) + 1; }
  for (const m of arr(env.mur_collection, 'mur').map((x) => x.donnee_entree)) { const mu = String(m.enum_methode_saisie_u_id), m0 = String(m.enum_methode_saisie_u0_id); if (['9', '10'].includes(mu) || ['3', '4', '5'].includes(m0)) { const k = `mur u=${mu} u0=${m0} umur_saisi=${m.umur_saisi} umur0_saisi=${m.umur0_saisi} type_iso=${m.enum_type_isolation_id}`; c[k] = (c[k] || 0) + 1; } }
  for (const p of arr(env.plancher_bas_collection, 'plancher_bas').map((x) => x.donnee_entree)) if (['9', '10'].includes(String(p.enum_methode_saisie_u_id))) { const k = `pb u=${p.enum_methode_saisie_u_id} upb_saisi=${p.upb_saisi}`; c[k] = (c[k] || 0) + 1; }
  for (const p of arr(env.plancher_haut_collection, 'plancher_haut').map((x) => x.donnee_entree)) if (['9', '10'].includes(String(p.enum_methode_saisie_u_id))) { const k = `ph u=${p.enum_methode_saisie_u_id} uph_saisi=${p.uph_saisi}`; c[k] = (c[k] || 0) + 1; }
}
console.log(Object.entries(c).map(([k, v]) => v + ' × ' + k).join('\n'));
