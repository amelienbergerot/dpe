// Évaluation du mode simple sur les DPE de l'open data ADEME (voir ademe.mjs pour la conversion).
import { ligneVersSimple } from './ademe.mjs';
import { toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { calculerFourchette } from '../src/uncertainty.mjs';

const ORDRE = 'ABCDEFG';
export const MARGES = [0, 0.1, 0.2];

/** Calcule chaque ligne convertible ; `exclusions` compte les motifs d'exclusion. */
export async function evaluer(lignes) {
  const exclusions = {};
  const items = [];
  const exclure = (motif) => {
    exclusions[motif] = (exclusions[motif] ?? 0) + 1;
  };
  for (const row of lignes) {
    const { etat, candidats, exclusion } = ligneVersSimple(row);
    if (exclusion) {
      exclure(exclusion);
      continue;
    }
    let r;
    try {
      const erreur = validate(etat);
      if (erreur) throw new Error(erreur);
      r = compute(toEngine(etat)).result;
    } catch (e) {
      exclure(`calcul impossible : ${e.message.slice(0, 40)}`);
      continue;
    }
    const f = await calculerFourchette(etat, candidats, { max: 50 });
    items.push({
      id: row.numero_dpe,
      ref: row.conso_5_usages_par_m2_ep,
      ep: r.energie.kwhEpM2,
      refCl: row.etiquette_dpe,
      cl: r.energie.classe,
      refGes: row.etiquette_ges,
      ges: r.climat.classe,
      min: f?.resume.ep.min ?? r.energie.kwhEpM2,
      max: f?.resume.ep.max ?? r.energie.kwhEpM2
    });
  }
  return { exclusions, items };
}

/** Indicateurs de synthèse. `couverture[i]` : valeur ADEME dans la fourchette élargie de MARGES[i]. */
export function resumer(nbLignes, { exclusions, items }) {
  const n = items.length;
  const ecart = (i) => (i.ep - i.ref) / i.ref;
  const w = (t) => items.filter((i) => Math.abs(ecart(i)) <= t).length;
  const tries = items.map(ecart).sort((a, b) => a - b);
  const dist = (a, b) => Math.abs(ORDRE.indexOf(a) - ORDRE.indexOf(b));
  return {
    lignes: nbLignes,
    convertibles: n,
    exclusions,
    ep10: w(0.1),
    ep20: w(0.2),
    memeClasse: items.filter((i) => i.cl === i.refCl).length,
    uneClasse: items.filter((i) => dist(i.cl, i.refCl) <= 1).length,
    memeGes: items.filter((i) => i.ges === i.refGes).length,
    biaisMedianPct: n ? Number((tries[Math.floor(n / 2)] * 100).toFixed(2)) : 0,
    couverture: MARGES.map((m) => items.filter((i) => i.ref >= i.min * (1 - m) && i.ref <= i.max * (1 + m)).length),
    largeurMedianeFourchette: n ? Math.round(items.map((i) => i.max - i.min).sort((a, b) => a - b)[Math.floor(n / 2)]) : 0
  };
}

/** Texte lisible d'un résumé. */
export function formater(r, nom = '') {
  const pct = (x) => `${x}/${r.convertibles} (${r.convertibles ? Math.round((x / r.convertibles) * 100) : 0} %)`;
  return [
    `${nom} : ${r.lignes} maisons, ${r.convertibles} convertibles en réponses simples`,
    `exclues : ${JSON.stringify(r.exclusions)}`,
    `EP à ±10 % : ${pct(r.ep10)} | ±20 % : ${pct(r.ep20)} | même étiquette énergie : ${pct(r.memeClasse)} | à une étiquette près : ${pct(r.uneClasse)} | même étiquette GES : ${pct(r.memeGes)} | biais médian ${r.biaisMedianPct} %`,
    `Fourchette (isolation murs + toiture incertaines) : valeur ADEME dedans ${MARGES.map((m, i) => `${pct(r.couverture[i])} avec marge ±${m * 100} %`).join(' | ')} ; largeur médiane ${r.largeurMedianeFourchette} kWh/m²/an`
  ].join('\n');
}
