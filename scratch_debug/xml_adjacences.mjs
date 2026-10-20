import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const mur = {}, pb = {}, ph = {}; let n = 0, nPlusieurs = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  n++;
  const env = d.logement.enveloppe;
  const c = (o, k) => (o[k] = (o[k] || 0) + 1);
  const ms = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree);
  for (const m of ms) c(mur, `adj ${m.enum_type_adjacence_id}`);
  const tot = ms.reduce((a, m) => a + m.surface_paroi_totale, 0);
  const ext = ms.filter((m) => String(m.enum_type_adjacence_id) === '1').reduce((a, m) => a + m.surface_paroi_totale, 0);
  const pcs = arr(env.plancher_bas_collection, 'plancher_bas').length, phs = arr(env.plancher_haut_collection, 'plancher_haut').length;
  c(nPlusieurs, `${pcs} plancher(s) bas / ${phs} plafond(s)`);
  for (const p of arr(env.plancher_bas_collection, 'plancher_bas')) c(pb, `adj ${p.donnee_entree.enum_type_adjacence_id}`);
  for (const p of arr(env.plancher_haut_collection, 'plancher_haut')) c(ph, `adj ${p.donnee_entree.enum_type_adjacence_id}`);
}
console.log('maisons reproductibles', n, '\nmurs', mur, '\nplanchers bas', pb, '\nplanchers hauts', ph, '\ncombinaisons', nPlusieurs);
