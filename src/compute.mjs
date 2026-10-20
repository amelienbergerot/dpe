// Pipeline complet : état du formulaire -> DPE moteur -> résultats lisibles.
import { calcul_3cl } from '@open3cl/engine';
import { set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import enums from '@open3cl/engine/enums.js';
import tvs from '@open3cl/engine/tv.js';
import { buildDpe } from './builder.mjs';

let compatSet = false;

export function compute(state, { silent = true } = {}) {
  if (!compatSet) {
    set_bug_for_bug_compat(); // mode "comme les logiciels certifiés" (écarts mesurés plus faibles sur DPE réels)
    compatSet = true;
  }
  const dpe = buildDpe(state);
  dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
  const log = { log: console.log, error: console.error, warn: console.warn };
  const messages = [];
  if (silent) {
    console.log = console.error = console.warn = (...a) => messages.push(a.join(' '));
  }
  let out;
  try {
    out = calcul_3cl(dpe);
  } catch (e) {
    throw new Error(`Le moteur n’a pas pu calculer ce logement (données incomplètes) : ${e.message}`, { cause: e });
  } finally {
    Object.assign(console, log);
  }
  if (!out?.logement?.sortie) throw new Error('Le moteur n’a pas pu calculer ce logement (données incomplètes).');
  const result = summarize(out);
  if (!Number.isFinite(result.energie.kwhEpM2)) {
    throw new Error('Résultat non calculable : vérifiez la surface habitable, l’altitude et les générateurs de chauffage.');
  }
  return { dpe: out, result, messages };
}

/**
 * Seuils (valeurs hautes exclues) des classes A à F appliqués par le moteur à ce logement : tables par surface (petits logements) et par altitude,
 * valeurs par défaut sinon, E et F relevés au-dessus de 800 m en H1b, H1c et H2d. Même logique que `classe_bilan_dpe` et `classe_emission_ges` d'Open3CL.
 */
export function seuilsClasses(altId, zoneId, sh) {
  const ca = enums.classe_altitude[altId];
  const zc = enums.zone_climatique[zoneId];
  const haut = ['h1b', 'h1c', 'h2d'].includes(zc) && ca === 'supérieur à 800m';
  const lire = (table, defauts, defautsHauts) => {
    const cut = table[ca]?.[Math.round(sh)] ?? {};
    const d = haut ? defautsHauts : defauts;
    return ['A', 'B', 'C', 'D', 'E', 'F'].map((k, i) => cut[k] ?? d[i]);
  };
  return {
    energie: lire(tvs.dpe_class_limit, [70, 110, 180, 250, 330, 420], [70, 110, 180, 250, 390, 500]),
    ges: lire(tvs.ges_class_limit, [6, 11, 30, 50, 70, 100], [6, 11, 30, 50, 80, 110])
  };
}

export function summarize(dpe) {
  const so = dpe.logement.sortie;
  const sh = dpe.logement.caracteristique_generale.surface_habitable_logement;
  const ep = so.ep_conso;
  const ges = so.emission_ges;
  const ef = so.ef_conso;
  const cout = so.cout;
  const meteo = dpe.logement.meteo;
  const seuils = meteo ? seuilsClasses(meteo.enum_classe_altitude_id, meteo.enum_zone_climatique_id, sh) : null;
  const classeFinale = 'ABCDEFG'[Math.max('ABCDEFG'.indexOf(ep.classe_bilan_dpe), 'ABCDEFG'.indexOf(ges.classe_emission_ges))];
  return {
    surface: sh,
    classeFinale,
    seuils,
    energie: {
      kwhEpM2: ep.ep_conso_5_usages_m2,
      classe: ep.classe_bilan_dpe,
      kwhEp: ep.ep_conso_5_usages,
      kwhEf: ef.conso_5_usages,
      kwhEfM2: ef.conso_5_usages_m2,
      classe2027: ep.classe_bilan_dpe_2027,
      kwhEpM2_2027: ep.ep_conso_5_usages_2027_m2,
      classeAvec2_3: ep.coeff_2_3_classe_bilan_dpe,
      kwhEpM2_2_3: ep.coeff_2_3_ep_conso_5_usages_m2
    },
    climat: { kgCo2M2: ges.emission_ges_5_usages_m2, classe: ges.classe_emission_ges, kgCo2: ges.emission_ges_5_usages },
    usages: {
      chauffage: { ef: ef.conso_ch, ep: ep.ep_conso_ch, ges: ges.emission_ges_ch },
      ecs: { ef: ef.conso_ecs, ep: ep.ep_conso_ecs, ges: ges.emission_ges_ecs },
      refroidissement: { ef: ef.conso_fr, ep: ep.ep_conso_fr, ges: ges.emission_ges_fr },
      eclairage: { ef: ef.conso_eclairage, ep: ep.ep_conso_eclairage, ges: ges.emission_ges_eclairage },
      auxiliaires: { ef: ef.conso_auxiliaire_generation_ch + (ef.conso_auxiliaire_distribution_ch || 0) + (ef.conso_auxiliaire_ventilation || 0) + (ef.conso_auxiliaire_generation_ecs || 0) + (ef.conso_auxiliaire_distribution_ecs || 0), ep: ep.ep_conso_totale_auxiliaire }
    },
    pv: so.production_electricite?.production_pv > 0 ? { productionKwh: so.production_electricite.production_pv, autoconsommeKwh: so.production_electricite.conso_elec_ac } : null,
    deperditions: so.deperdition,
    confortEte: so.confort_ete,
    qualiteIsolation: so.qualite_isolation,
    cout
  };
}
