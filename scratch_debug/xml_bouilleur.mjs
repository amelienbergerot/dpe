import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  for (const ic of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) for (const g of arr(ic.generateur_chauffage_collection, 'generateur_chauffage')) {
    const de = g.donnee_entree, id = Number(de.enum_type_generateur_ch_id);
    if ([47, 48, 49, 140, 141].includes(id)) { const ems = arr(ic.emetteur_chauffage_collection, 'emetteur_chauffage').map((e) => e.donnee_entree.enum_type_emission_distribution_id + '/t' + e.donnee_entree.enum_type_chauffage_id + '/temp' + e.donnee_entree.enum_temp_distribution_ch_id); console.log(f, 'gen', id, 'énergie', de.enum_type_energie_id, 'usage', de.enum_usage_generateur_id, 'émetteurs', ems.join(','), 'maison?', d.logement.caracteristique_generale.enum_methode_application_dpe_log_id); }
  }
}
