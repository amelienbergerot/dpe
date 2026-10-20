import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const ets = arr(d.logement.enveloppe.ets_collection, 'ets');
  if (!ets.length) continue;
  const { reasons } = dpeToState(d);
  const env = d.logement.enveloppe;
  const mursV = arr(env.mur_collection, 'mur').filter((m) => String(m.donnee_entree.enum_type_adjacence_id) === '10').map((m) => `${m.donnee_entree.surface_paroi_totale}m²/cfg${m.donnee_entree.enum_cfg_isolation_lnc_id}/aiu${m.donnee_entree.surface_aiu}/aue${m.donnee_entree.surface_aue}`);
  const baiesV = arr(env.baie_vitree_collection, 'baie_vitree').filter((b) => String(b.donnee_entree.enum_type_adjacence_id) === '10').map((b) => `${b.donnee_entree.surface_totale_baie}m²/o${b.donnee_entree.enum_orientation_id}`);
  console.log(f, 'ets:', ets.length, '| autres raisons:', reasons.filter((r) => r !== 'veranda').join(',') || 'SEULE RAISON');
  for (const e of ets) {
    const de = e.donnee_entree, di = e.donnee_intermediaire;
    console.log('   ets', JSON.stringify({ desc: de.description, reduc: de.tv_coef_reduction_deperdition_id, cfg: de.enum_cfg_isolation_lnc_id, transp: de.tv_coef_transparence_ets_id, T: di?.coef_transparence_ets, bver: di?.bver }), 'baies_ets', arr(e.baie_ets_collection, 'baie_ets').map((b) => `${b.donnee_entree.surface_totale_baie}m²x${b.donnee_entree.nb_baie}/o${b.donnee_entree.enum_orientation_id}/i${b.donnee_entree.enum_inclinaison_vitrage_id}`).join(';'));
  }
  console.log('   murs sur véranda:', mursV.join(' | ') || '-', '| baies sur véranda:', baiesV.join(' | ') || '-');
}
