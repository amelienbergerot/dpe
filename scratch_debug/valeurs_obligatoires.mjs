// T-0068 : valeurs prises dans les DPE réels par les éléments obligatoires du modèle que l'export ne renseigne pas encore.
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';

const dir = 'dpe_reels/xml_ademe';
const compte = {};
const note = (cle, v) => {
  const c = (compte[cle] ??= {});
  const k = String(v);
  c[k] = (c[k] ?? 0) + 1;
};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
  const L = d.logement;
  if (String(L?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  for (const m of arr(L.enveloppe.mur_collection, 'mur')) {
    note('mur.paroi_lourde', m.donnee_entree.paroi_lourde);
    note('mur.enduit_isolant_paroi_ancienne', m.donnee_entree.enduit_isolant_paroi_ancienne);
  }
  for (const p of arr(L.enveloppe.plancher_bas_collection, 'plancher_bas')) note('pb.paroi_lourde', p.donnee_entree.paroi_lourde);
  for (const p of arr(L.enveloppe.plancher_haut_collection, 'plancher_haut')) note('ph.paroi_lourde', p.donnee_entree.paroi_lourde);
  for (const b of arr(L.enveloppe.baie_vitree_collection, 'baie_vitree')) {
    note('baie.enum_methode_saisie_perf_vitrage_id', b.donnee_entree.enum_methode_saisie_perf_vitrage_id);
    note('baie.presence_protection_solaire_hors_fermeture', b.donnee_entree.presence_protection_solaire_hors_fermeture);
    note('baie.tv_coef_masque_proche_id', b.donnee_entree.tv_coef_masque_proche_id);
  }
  for (const v of arr(L.ventilation_collection, 'ventilation')) note('vent.enum_methode_saisie_q4pa_conv_id', v.donnee_entree.enum_methode_saisie_q4pa_conv_id);
  for (const i of arr(L.installation_chauffage_collection, 'installation_chauffage')) note('inst_ch.rdim', i.donnee_entree.rdim);
  for (const i of arr(L.installation_ecs_collection, 'installation_ecs')) {
    note('inst_ecs.rdim', i.donnee_entree.rdim);
    for (const g of arr(i.generateur_ecs_collection, 'generateur_ecs')) note('gen_ecs.ratio_besoin_ecs', g.donnee_intermediaire?.ratio_besoin_ecs);
  }
}
for (const [k, c] of Object.entries(compte)) console.log(k.padEnd(48), JSON.stringify(Object.fromEntries(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6))));
