// Configurations de chauffage et d'eau chaude écartées de la validation : que contiennent-elles ? (T-0062)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { reasons } = dpeToState(d);
  if (!reasons.some((r) => /cfg_/.test(r))) continue;
  console.log(f.slice(0, 13), reasons.filter((r) => /cfg_|generique/.test(r)).join(','));
  for (const ic of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) {
    const gens = arr(ic.generateur_chauffage_collection, 'generateur_chauffage'), ems = arr(ic.emetteur_chauffage_collection, 'emetteur_chauffage');
    console.log(`  CH cfg ${ic.donnee_entree.enum_cfg_installation_ch_id} type ${ic.donnee_entree.enum_type_installation_id} surf ${ic.donnee_entree.surface_chauffee} : ${gens.length} gén. [${gens.map((g) => g.donnee_entree.enum_type_generateur_ch_id + '/lien' + g.donnee_entree.enum_lien_generateur_emetteur_id).join(' ')}] ${ems.length} ém. [${ems.map((e) => 'lien' + e.donnee_entree.enum_lien_generateur_emetteur_id).join(' ')}]`);
  }
  for (const ic of arr(d.logement.installation_ecs_collection, 'installation_ecs')) {
    const gens = arr(ic.generateur_ecs_collection, 'generateur_ecs');
    console.log(`  ECS cfg ${ic.donnee_entree.enum_cfg_installation_ecs_id} type ${ic.donnee_entree.enum_type_installation_id} surf ${ic.donnee_entree.surface_habitable} : ${gens.length} gén. [${gens.map((g) => g.donnee_entree.enum_type_generateur_ecs_id + '/usage' + g.donnee_entree.enum_usage_generateur_id).join(' ')}]`);
  }
}
