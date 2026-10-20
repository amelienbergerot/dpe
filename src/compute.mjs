// Pipeline complet : état du formulaire -> DPE moteur -> résultats lisibles.
import { calcul_3cl } from '@open3cl/engine';
import { set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { Inertie } from '@open3cl/engine/7_inertie.js';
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

export function summarize(dpe) {
  const so = dpe.logement.sortie;
  const sh = dpe.logement.caracteristique_generale.surface_habitable_logement;
  const ep = so.ep_conso;
  const ges = so.emission_ges;
  const ef = so.ef_conso;
  const cout = so.cout;
  return {
    surface: sh,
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
