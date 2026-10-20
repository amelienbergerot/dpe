// T-0017 : quelles liaisons plancher/mur le DPE réel déclare-t-il, selon le type de plancher et d'isolation du mur ?
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';

const dir = process.argv[2];
const stat = {}; // clé -> {avec, sans}
const add = (k, has) => { stat[k] ??= { avec: 0, sans: 0 }; stat[k][has ? 'avec' : 'sans']++; };
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const env = d.logement.enveloppe;
  const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree).filter((m) => String(m.enum_type_adjacence_id) === '1');
  const pbs = arr(env.plancher_bas_collection, 'plancher_bas').map((p) => p.donnee_entree);
  const phs = arr(env.plancher_haut_collection, 'plancher_haut').map((p) => p.donnee_entree);
  const pts = arr(env.pont_thermique_collection, 'pont_thermique').map((p) => p.donnee_entree);
  const refs = (t) => new Set(pts.filter((p) => String(p.enum_type_liaison_id) === t).map((p) => p.reference_1).concat(pts.filter((p) => String(p.enum_type_liaison_id) === t).map((p) => p.reference_2)));
  const r1 = refs('1'), r3 = refs('3');
  for (const m of murs) {
    const iso = `iso${m.enum_type_isolation_id}`;
    // plancher bas dominant : celui de plus grande surface
    const pb = pbs.sort((a, b) => b.surface_paroi_opaque - a.surface_paroi_opaque)[0];
    const ph = phs.sort((a, b) => b.surface_paroi_opaque - a.surface_paroi_opaque)[0];
    if (pb) add(`bas  | mur ${iso} | pb type${pb.enum_type_plancher_bas_id} adj${pb.enum_type_adjacence_id} iso${pb.enum_type_isolation_id}`, r1.has(m.reference));
    if (ph) add(`haut | mur ${iso} | ph type${ph.enum_type_plancher_haut_id} adj${ph.enum_type_adjacence_id}`, r3.has(m.reference));
  }
}
for (const k of Object.keys(stat).sort()) console.log(k.padEnd(52), `liaison déclarée ${stat[k].avec} / absente ${stat[k].sans}`);
