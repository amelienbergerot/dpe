// T-0064 : où se situe l'écart (chauffage, ECS, éclairage, auxiliaires, refroidissement) pour les XML de l'observatoire mal reproduits (variante C).
//   node scratch_debug/xml_ademe_ecarts.mjs id1 id2 ...
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, run, resoudreEnduit, projeterSurFormulaire } from '../roundtrip_lib.mjs';

const U = ['ch', 'ecs', 'eclairage', 'fr', 'totale_auxiliaire'];
for (const id of process.argv.slice(2)) {
  const d = xmlParser.parse(readFileSync(`dpe_reels/xml_ademe/${id}.xml`, 'utf8')).dpe;
  const ref = d.logement.sortie;
  const { st } = dpeToState(d);
  resoudreEnduit(st, ref);
  const so = run(buildDpe(projeterSurFormulaire(st)));
  const coef = String(d.administratif?.date_etablissement_dpe) >= '2026-01-01';
  const ligne = (u) => {
    const r = ref.ep_conso[`ep_conso_${u}`];
    const n = so.ep_conso[`ep_conso_${u}`];
    return `${u} ${Math.round(r)} -> ${Math.round(n)}`;
  };
  const cg = d.logement.caracteristique_generale;
  console.log(
    id,
    `coef19=${coef}`,
    `hab=${cg.surface_habitable_logement} nivx=${cg.nombre_niveau_logement} annee=${cg.annee_construction}`,
    U.map(ligne).join(' | ')
  );
  const dep = ['mur', 'plancher_bas', 'plancher_haut', 'baie_vitree', 'porte', 'pont_thermique', 'renouvellement_air'];
  console.log('   déperditions ref -> new :', dep.map((k) => `${k} ${Math.round(ref.deperdition?.[`deperdition_${k}`] ?? NaN)} -> ${Math.round(so.deperdition?.[`deperdition_${k}`] ?? NaN)}`).join(' | '));
}
