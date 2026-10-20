import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
import enums from '@open3cl/engine/enums.js';
const dir = 'refs/open3cl-engine/test/fixtures';
let n = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { reasons } = dpeToState(d);
  if (!reasons.includes('generateur_generique')) continue;
  const autres = reasons.filter((r) => r !== 'generateur_generique').join(',') || 'aucune';
  for (const ic of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) for (const g of arr(ic.generateur_chauffage_collection, 'generateur_chauffage')) {
    const id = String(g.donnee_entree.enum_type_generateur_ch_id);
    if (['113','114','115','116','117','118','119','142'].includes(id)) { n++; console.log(f, 'CH', id, enums.type_generateur_ch[id].slice(0, 40), 'méthode', g.donnee_entree.enum_methode_saisie_carac_sys_id, 'install', ic.donnee_entree.enum_type_installation_id, 'di:', Object.keys(g.donnee_intermediaire || {}).slice(0, 8).join(','), '| autres:', autres); }
  }
  for (const ie of arr(d.logement.installation_ecs_collection, 'installation_ecs')) for (const g of arr(ie.generateur_ecs_collection, 'generateur_ecs')) {
    const id = String(g.donnee_entree.enum_type_generateur_ecs_id);
    if (['78','79','80','81','82','83','84','119'].includes(id)) { console.log(f, 'ECS', id, enums.type_generateur_ecs[id].slice(0, 40), 'méthode', g.donnee_entree.enum_methode_saisie_carac_sys_id, '| autres:', autres); }
  }
}
