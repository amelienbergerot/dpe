import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const prox = {}, loin = {}, nonh = {}; let n = 0, baies = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  n++;
  for (const b of arr(d.logement.enveloppe.baie_vitree_collection, 'baie_vitree').map((x) => x.donnee_entree)) {
    baies++;
    const c = (o, k) => (o[k] = (o[k] || 0) + 1);
    c(prox, `proche ${b.tv_coef_masque_proche_id ?? 'absent'}`);
    c(loin, `lointain homogène ${b.tv_coef_masque_lointain_homogene_id ?? 'absent'}`);
    c(nonh, `non homogène ${b.masque_lointain_non_homogene_collection ? 'présent' : 'vide'}`);
  }
}
console.log(n, 'maisons', baies, 'baies\n', prox, '\n', loin, '\n', nonh);
