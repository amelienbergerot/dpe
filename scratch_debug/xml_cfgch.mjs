import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
import enums from '@open3cl/engine/enums.js';
const dir = 'refs/open3cl-engine/test/fixtures';
const stats = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { reasons } = dpeToState(d);
  if (!reasons.includes('cfg_chauffage_complexe')) continue;
  const autres = reasons.filter((r) => r !== 'cfg_chauffage_complexe');
  const ics = arr(d.logement.installation_chauffage_collection, 'installation_chauffage');
  const desc = ics.map((ic) => {
    const gens = arr(ic.generateur_chauffage_collection, 'generateur_chauffage');
    const ems = arr(ic.emetteur_chauffage_collection, 'emetteur_chauffage');
    return `cfg${ic.donnee_entree.enum_cfg_installation_ch_id}:${gens.length}g/${ems.length}e[${gens.map((g) => g.donnee_entree.enum_type_generateur_ch_id + (g.donnee_entree.enum_lien_generateur_emetteur_id ? '→' + g.donnee_entree.enum_lien_generateur_emetteur_id : '')).join('+')}]`;
  }).join(' | ');
  console.log(f.padEnd(24), desc.padEnd(70), autres.length ? 'autres: ' + autres.join(',') : 'SEULE RAISON');
}
