import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const stats = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { reasons } = dpeToState(d);
  const autres = reasons.filter((r) => !/carac_|generique/.test(r));
  for (const ic of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) {
    for (const g of arr(ic.generateur_chauffage_collection, 'generateur_chauffage')) {
      const de = g.donnee_entree, m = String(de.enum_methode_saisie_carac_sys_id);
      if (m === '1') continue;
      const cles = Object.keys(de).filter((k) => !/^(description|reference|ref_|enum_(type_generateur|usage|type_energie|lien)|position|presence|n_radiateurs|priorite|tv_|enum_methode)/.test(k)).join(',');
      const k = `CH méthode ${m} gen ${de.enum_type_generateur_ch_id} champs: ${cles} | autres raisons: ${autres.join(',') || 'aucune'}`;
      stats[k] = (stats[k] || 0) + 1;
    }
  }
  for (const ie of arr(d.logement.installation_ecs_collection, 'installation_ecs')) {
    for (const g of arr(ie.generateur_ecs_collection, 'generateur_ecs')) {
      const de = g.donnee_entree, m = String(de.enum_methode_saisie_carac_sys_id);
      if (m === '1') continue;
      const cles = Object.keys(de).filter((k) => !/^(description|reference|ref_|enum_(type_generateur|usage|type_energie|lien)|position|presence|tv_|enum_methode)/.test(k)).join(',');
      const k = `ECS méthode ${m} gen ${de.enum_type_generateur_ecs_id} champs: ${cles} | autres raisons: ${autres.join(',') || 'aucune'}`;
      stats[k] = (stats[k] || 0) + 1;
    }
  }
}
for (const [k, v] of Object.entries(stats).sort()) console.log(v, '×', k);
