import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const ies = arr(d.logement.installation_ecs_collection, 'installation_ecs');
  const { reasons } = dpeToState(d);
  const multi = ies.length > 1 || reasons.includes('cfg_ecs_complexe') || reasons.includes('ecs_gen_multiple');
  if (!multi) continue;
  console.log(f, 'sh', d.logement.caracteristique_generale.surface_habitable_logement, 'autres raisons:', reasons.filter((r) => !/ecs/.test(r)).join(','));
  ies.forEach((ie) => {
    const de = ie.donnee_entree;
    const gens = arr(ie.generateur_ecs_collection, 'generateur_ecs').map((g) => `${g.donnee_entree.enum_type_generateur_ecs_id}/usage${g.donnee_entree.enum_usage_generateur_id}/e${g.donnee_entree.enum_type_energie_id}/stock${g.donnee_entree.enum_type_stockage_ecs_id}/vol${g.donnee_entree.volume_stockage}`);
    console.log('   inst cfg', de.enum_cfg_installation_ecs_id, 'type', de.enum_type_installation_id, 'surf', de.surface_habitable, 'nb log', de.nombre_logement, 'niv', de.nombre_niveau_installation_ecs, 'bouclage', de.enum_bouclage_reseau_ecs_id, 'gens', gens.join(' + '));
  });
}
