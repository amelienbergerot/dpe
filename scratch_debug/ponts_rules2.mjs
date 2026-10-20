// T-0017 : probabilité qu'une liaison plancher/mur soit déclarée, selon la lourdeur du plancher et l'adjacence.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';

const dir = process.argv[2];
const stat = {};
const add = (k, has, l) => { stat[k] ??= { avec: 0, sans: 0, lAvec: 0, lSans: 0 }; stat[k][has ? 'avec' : 'sans']++; stat[k][has ? 'lAvec' : 'lSans'] += l; };
const LOURD_BAS = new Set(['8', '9', '11', '12']);
const LOURD_HAUT = new Set(['8', '11']);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const env = d.logement.enveloppe;
  const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree).filter((m) => String(m.enum_type_adjacence_id) === '1');
  const pbs = arr(env.plancher_bas_collection, 'plancher_bas').map((p) => p.donnee_entree);
  const phs = arr(env.plancher_haut_collection, 'plancher_haut').map((p) => p.donnee_entree);
  const pts = arr(env.pont_thermique_collection, 'pont_thermique').map((p) => p.donnee_entree);
  const bas = (ref) => pts.find((p) => String(p.enum_type_liaison_id) === '1' && (p.reference_1 === ref || p.reference_2 === ref));
  const haut = (ref) => pts.find((p) => String(p.enum_type_liaison_id) === '3' && (p.reference_1 === ref || p.reference_2 === ref));
  const pb = [...pbs].sort((a, b) => b.surface_paroi_opaque - a.surface_paroi_opaque)[0];
  const ph = [...phs].sort((a, b) => b.surface_paroi_opaque - a.surface_paroi_opaque)[0];
  for (const m of murs) {
    const L = m.surface_paroi_totale / (d.logement.caracteristique_generale.hsp || 2.5);
    if (pb) add(`bas | plancher ${LOURD_BAS.has(String(pb.enum_type_plancher_bas_id)) ? 'lourd' : 'léger'} | adj ${['5', '3'].includes(String(pb.enum_type_adjacence_id)) ? 'TP/VS' : 'autre'}`, !!bas(m.reference), L);
    if (ph) add(`haut | plafond ${LOURD_HAUT.has(String(ph.enum_type_plancher_haut_id)) ? 'lourd' : 'léger'} | adj ${['11', '12', '13'].includes(String(ph.enum_type_adjacence_id)) ? 'combles perdus' : 'autre'}`, !!haut(m.reference), L);
  }
}
for (const k of Object.keys(stat).sort()) {
  const s = stat[k]; const n = s.avec + s.sans;
  console.log(k.padEnd(48), `déclarée ${String(s.avec).padStart(3)} / ${String(n).padStart(3)} = ${((s.avec / n) * 100).toFixed(0).padStart(3)} %`);
}
