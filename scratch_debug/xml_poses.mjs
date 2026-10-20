import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const c = (o, k) => (o[k] = (o[k] || 0) + 1);
const pose = {}, retour = {}, dorm = {}, ptype = {}, pk = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  for (const b of arr(d.logement.enveloppe.baie_vitree_collection, 'baie_vitree').map((x) => x.donnee_entree)) { c(pose, b.enum_type_pose_id); c(retour, b.presence_retour_isolation); c(dorm, b.largeur_dormant); }
  for (const p of arr(d.logement.enveloppe.pont_thermique_collection, 'pont_thermique')) { const t = p.donnee_entree.enum_type_liaison_id; (pk[t] ??= []).push(p.donnee_intermediaire.k); }
}
console.log('pose', pose, '\nretour isolation', retour, '\ndormant', dorm);
for (const [t, v] of Object.entries(pk)) { const m = v.reduce((a, b) => a + b, 0) / v.length; console.log('liaison', t, 'n', v.length, 'k moyen', m.toFixed(2), 'k=0 :', v.filter((x) => x === 0).length); }
