// Collecte pour le calibrage de la fourchette du mode simple (T-0067) : pour chaque maison de l'échantillon ADEME, le centre et la fourchette
// structurelle (src/hypotheses.mjs) dans plusieurs scénarios de réponses « je ne sais pas », face à l'EP de l'ADEME.
//   node validation/calibrage_collecte.mjs <fichier.jsonl> <sortie.jsonl> [shard=0] [nShards=1]
// Un enregistrement par maison : variables explicatives (période, énergie, surface, zone…), EP de référence, et par scénario { centre, min, max, classe }.
import fs from 'node:fs';
import { ligneVersSimple } from './ademe.mjs';
import { toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { calculerFourchette } from '../src/uncertainty.mjs';
import { applySimple } from '../src/simple.mjs';
import { incertitudesAuto } from '../src/hypotheses.mjs';

const [entree, sortie, shard = '0', nShards = '1'] = process.argv.slice(2);
export const SCENARIOS = {
  informe: [],
  murs: ['isoMurs'],
  toiture: ['isoToiture'],
  murs_toiture: ['isoMurs', 'isoToiture'],
  aveugle: ['isoMurs', 'isoToiture', 'isoPlancher']
};

const lignes = fs
  .readFileSync(entree, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l))
  .filter((_, i) => i % Number(nShards) === Number(shard));
const out = fs.createWriteStream(sortie);
let n = 0;
for (const row of lignes) {
  const { etat } = ligneVersSimple(row);
  if (!etat) continue;
  const rec = {
    id: row.numero_dpe,
    periode: row.periode_construction,
    energie: row.type_energie_principale_chauffage,
    generateur: row.type_generateur_n1_installation_n1,
    surface: Number(row.surface_habitable_logement),
    zone: row.zone_climatique,
    niveaux: Number(row.nombre_niveau_logement),
    ref: Number(row.conso_5_usages_par_m2_ep),
    refCl: row.etiquette_dpe,
    sc: {}
  };
  let ok = true;
  for (const [nom, champs] of Object.entries(SCENARIOS)) {
    const b = structuredClone(etat);
    for (const c of champs) b.simple[c] = 'inconnue';
    b.incertitudes = {};
    const S = champs.length ? applySimple(b) : etat;
    if (validate(S)) {
      ok = false;
      break;
    }
    const r = compute(toEngine(S)).result;
    const centre = r.energie.kwhEpM2;
    let min = centre,
      max = centre;
    const auto = incertitudesAuto(S);
    if (champs.length && Object.keys(auto).length) {
      const f = await calculerFourchette(structuredClone(S), auto, { max: 60 });
      if (f) {
        min = f.resume.ep.min;
        max = f.resume.ep.max;
      }
    }
    rec.sc[nom] = { centre, min, max, classe: r.energie.classe };
  }
  if (!ok || !(rec.ref > 0)) continue;
  out.write(JSON.stringify(rec) + '\n');
  n++;
}
out.end();
console.error(`shard ${shard}/${nShards} : ${n} maisons`);
