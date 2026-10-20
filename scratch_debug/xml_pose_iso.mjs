// T-0023 : pose des fenêtres et valeur de k des liaisons menuiserie / mur selon l'isolation des murs, sur les DPE reproductibles.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const groupes = {}; // isolation dominante -> { pose: surface }, k moyens
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  const env = d.logement.enveloppe;
  const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree).filter((m) => String(m.enum_type_adjacence_id) === '1');
  const surf = murs.reduce((a, m) => a + m.surface_paroi_totale, 0);
  const isoSurf = murs.filter((m) => String(m.enum_type_isolation_id) !== '2' && String(m.enum_methode_saisie_u_id) !== '1').reduce((a, m) => a + m.surface_paroi_totale, 0);
  const g = isoSurf / surf > 0.5 ? 'murs isolés' : 'murs non isolés';
  groupes[g] ??= { maisons: 0, poses: {}, k: [], pb: [], kmur: {} };
  const G = groupes[g]; G.maisons++;
  for (const b of arr(env.baie_vitree_collection, 'baie_vitree').map((x) => x.donnee_entree)) G.poses[b.enum_type_pose_id] = (G.poses[b.enum_type_pose_id] || 0) + 1;
  for (const p of arr(env.pont_thermique_collection, 'pont_thermique')) { const t = String(p.donnee_entree.enum_type_liaison_id); (G.kmur[t] ??= []).push(p.donnee_intermediaire.k); }
}
for (const [g, G] of Object.entries(groupes)) {
  console.log(`\n${g} : ${G.maisons} maisons ; poses des fenêtres`, G.poses);
  for (const [t, ks] of Object.entries(G.kmur)) console.log(`  liaison ${t} : ${ks.length} ponts, k moyen ${(ks.reduce((a, b) => a + b, 0) / ks.length).toFixed(2)}, k=0 : ${ks.filter((k) => k === 0).length}`);
}
