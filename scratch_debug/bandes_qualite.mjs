// T-0069 : à quelle « qualité d'isolation » ADEME correspond chaque réponse du mode simple ? (seuils officiels de documentation_open_data_ademe.md)
import { defaultState, toEngine } from '../src/form.mjs';
import { applySimple } from '../src/simple.mjs';
import { compute } from '../src/compute.mjs';
import { ANNEE_PERIODE } from '../validation/ademe.mjs';

const arr = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const bande = (u, seuils) => (u >= seuils[0] ? 'insuffisante' : u >= seuils[1] ? 'moyenne' : u >= seuils[2] ? 'bonne' : 'très bonne');
const BANDES_MURS = [0.65, 0.45, 0.3];
const BANDES_COMBLES_PERDUS = [0.3, 0.2, 0.15];
const BANDES_PB = [0.65, 0.45, 0.25];
const essai = (annee, simple) => {
  const S = applySimple({ ...defaultState(), annee, mode: 'simple', simple: { ...defaultState().simple, ...simple } });
  const { dpe } = compute(toEngine(S));
  const env = dpe.logement.enveloppe;
  const moy = (xs, cle) => {
    const t = xs.reduce((s, x) => s + Number(x.donnee_entree.surface_paroi_opaque ?? x.donnee_entree.surface_paroi_totale ?? 1), 0);
    return xs.reduce((s, x) => s + Number(x.donnee_intermediaire[cle]) * Number(x.donnee_entree.surface_paroi_opaque ?? x.donnee_entree.surface_paroi_totale ?? 1), 0) / t;
  };
  return {
    umur: moy(arr(env.mur_collection?.mur), 'umur'),
    uph: moy(arr(env.plancher_haut_collection?.plancher_haut), 'uph'),
    upb: moy(arr(env.plancher_bas_collection?.plancher_bas), 'upb')
  };
};
console.log('période (année) | réponse murs -> U (qualité) | toiture -> U (qualité) | plancher -> U (qualité)');
for (const [periode, annee] of Object.entries(ANNEE_PERIODE)) {
  const l = [];
  for (const m of ['aucune', 'moins10', 'plus10', 'inconnue']) {
    const r = essai(annee, { isoMurs: m });
    l.push(`${m} ${r.umur.toFixed(2)} (${bande(r.umur, BANDES_MURS)})`);
  }
  const t = [];
  for (const m of ['aucune', '10cm', '20cm', 'inconnue']) {
    const r = essai(annee, { isoToiture: m });
    t.push(`${m} ${r.uph.toFixed(2)} (${bande(r.uph, BANDES_COMBLES_PERDUS)})`);
  }
  const p = [];
  for (const m of ['aucune', 'isole', 'inconnue']) {
    const r = essai(annee, { isoPlancher: m });
    p.push(`${m} ${r.upb.toFixed(2)} (${bande(r.upb, BANDES_PB)})`);
  }
  console.log(`${periode} (${annee})\n   murs : ${l.join(' | ')}\n   toit : ${t.join(' | ')}\n   plancher : ${p.join(' | ')}`);
}
