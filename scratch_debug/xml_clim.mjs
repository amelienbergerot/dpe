import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const cl = arr(d.logement.climatisation_collection, 'climatisation');
  const { reasons } = dpeToState(d);
  const sol = JSON.stringify(d.logement.installation_ecs_collection || '').includes('solaire');
  if (!cl.length) continue;
  console.log(f, 'sh', d.logement.caracteristique_generale.surface_habitable_logement, '| autres:', reasons.filter((r) => r !== 'clim').join(',') || 'SEULE RAISON', '|', cl.map((c) => { const e = c.donnee_entree; return `fr${e.enum_type_generateur_fr_id}/m${e.enum_methode_saisie_carac_sys_id}/surf${e.surface_clim}/per${e.enum_periode_installation_fr_id}/${e.enum_type_energie_id}/eer ${c.donnee_intermediaire?.eer}`; }).join(' ; '), '| conso_fr', d.logement.sortie.ef_conso.conso_fr, 'ep fr', d.logement.sortie.ep_conso.ep_conso_fr);
}
