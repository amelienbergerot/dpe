import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  const e = d.logement.production_elec_enr;
  const de = e?.donnee_entree ?? arr(e, 'production_elec_enr')[0]?.donnee_entree;
  if (!de || Number(de.presence_production_pv) !== 1) continue;
  const p = arr(e.panneaux_pv_collection, 'panneaux_pv');
  console.log(f, 'maison?', d.logement.caracteristique_generale.enum_methode_application_dpe_log_id, 'sh', d.logement.caracteristique_generale.surface_habitable_logement, JSON.stringify(p.map((x) => ({ s: x.surface_totale_capteurs, n: x.nombre_module, o: x.enum_orientation_pv_id, i: x.enum_inclinaison_pv_id }))), 'prod', d.logement.sortie?.production_electricite?.production_pv, 'ac', d.logement.sortie?.production_electricite?.conso_elec_ac);
}
