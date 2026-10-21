// Mode simple : valeurs possibles d'une réponse « je ne sais pas », selon la période de construction (T-0063).
// Source : répartition des qualités d'isolation des DPE de l'open data ADEME par période (corpus de calibration versionné, 200 maisons ;
// `scratch_debug/candidats_periode.mjs`). Contrôle de stabilité : le même calcul sur 1000 autres maisons donne des répartitions voisines.
// Une qualité de l'ADEME est traduite en réponses simples compatibles (comme `validation/ademe.mjs`) ; une qualité est retenue quand elle
// représente au moins SEUIL des maisons de la période.
import { periodeFromAnnee } from './builder.mjs';
import { FACTEURS, COUVERTURE_VISEE, COUVERTURE_CONTROLE, MAISONS_CALIBRAGE } from './calibrage.mjs';

export const SEUIL = 0.2;

// part des maisons (%) par qualité d'isolation : insuffisante / moyenne / bonne / très bonne, pour chaque période (1 à 10, voir `periodeFromAnnee`)
const REPARTITION = {
  murs: {
    1: [70, 16, 10, 4],
    2: [80, 7, 9, 5],
    3: [60, 30, 10, 0],
    4: [75, 6, 13, 6],
    5: [70, 20, 10, 0],
    6: [17, 50, 33, 0],
    7: [11, 11, 67, 11],
    8: [0, 11, 89, 0],
    9: [0, 0, 8, 92],
    10: [0, 0, 0, 100]
  },
  toiture: {
    1: [51, 9, 25, 16],
    2: [63, 2, 12, 23],
    3: [20, 0, 30, 50],
    4: [38, 0, 19, 44],
    5: [50, 10, 10, 30],
    6: [6, 39, 22, 33],
    7: [11, 0, 44, 44],
    8: [11, 33, 56, 0],
    9: [0, 0, 8, 92],
    10: [0, 0, 50, 50]
  },
  plancher: {
    1: [77, 13, 7, 3],
    2: [79, 12, 7, 2],
    3: [70, 10, 20, 0],
    4: [63, 13, 25, 0],
    5: [40, 60, 0, 0],
    6: [11, 72, 11, 6],
    7: [11, 0, 78, 11],
    8: [0, 11, 78, 11],
    9: [0, 8, 38, 54],
    10: [0, 0, 50, 50]
  }
};

// réponses simples compatibles avec chaque qualité (insuffisante, moyenne, bonne, très bonne)
const REPONSES = {
  murs: [['aucune', 'moins10', 'inconnue'], ['moins10', 'plus10'], ['moins10', 'plus10'], ['plus10']],
  toiture: [['aucune', '10cm', 'inconnue'], ['10cm', '20cm'], ['10cm', '20cm'], ['20cm']],
  plancher: [['aucune'], ['isole'], ['isole'], ['isole']]
};
const CHAMPS = { murs: 'simple.isoMurs', toiture: 'simple.isoToiture', plancher: 'simple.isoPlancher' };

/** Valeurs possibles pour un champ « je ne sais pas » d'une maison de cette année de construction (au moins deux, sinon null : pas d'incertitude). */
export function valeursPossibles(champ, annee) {
  const parts = REPARTITION[champ][Number(periodeFromAnnee(Number(annee)))] ?? REPARTITION[champ][6];
  const valeurs = new Set();
  parts.forEach((p, q) => {
    if (p >= SEUIL * 100) REPONSES[champ][q].forEach((v) => valeurs.add(v));
  });
  return valeurs.size >= 2 ? [...valeurs] : null;
}

/**
 * Incertitudes déduites des réponses « je ne sais pas » du mode simple, au format de `S.incertitudes` ({ chemin: { valeurs } }).
 * Seuls les champs encore à « je ne sais pas » sont concernés (`inconnue`) ; le plancher n'est incertain que s'il est à « je ne sais pas ».
 */
export function incertitudesAuto(S) {
  if (S.mode !== 'simple' || S.simple?.fourchetteAuto === false) return {};
  const sm = S.simple ?? {};
  const out = {};
  for (const [champ, chemin] of Object.entries(CHAMPS)) {
    const cle = chemin.split('.')[1];
    if (sm[cle] !== 'inconnue') continue;
    const valeurs = valeursPossibles(champ, S.annee);
    if (valeurs) out[chemin] = { valeurs, auto: true };
  }
  return out;
}

/** Nombre de réponses d'isolation « je ne sais pas » (mode simple, fourchette automatique active), 0 à 3. */
export function nbInconnues(S) {
  if (S.mode !== 'simple' || S.simple?.fourchetteAuto === false) return 0;
  return ['isoMurs', 'isoToiture', 'isoPlancher'].filter((c) => S.simple?.[c] === 'inconnue').length;
}

/**
 * Fourchette statistique du mode simple (T-0067) : le résultat central multiplié par les quantiles 10 % et 90 % du rapport
 * « EP du DPE réel / EP de l'outil » mesurés sur des dizaines de milliers de maisons de l'open data ADEME (src/calibrage.mjs, généré),
 * selon le nombre de réponses « je ne sais pas ». Non applicable si l'utilisateur a marqué des champs incertains lui-même (≈).
 * @param {object} S état du formulaire  @param {number} centre EP central (kWh ep/m²/an)  @param {number[]} [seuils] seuils des étiquettes A..G (6 valeurs)
 */
export function fourchetteCalibree(S, centre, seuils) {
  const nb = nbInconnues(S);
  if (!nb || !(centre > 0) || Object.keys(S.incertitudes ?? {}).length) return null;
  const f = FACTEURS[nb];
  const min = centre * f.bas;
  const max = centre * f.haut;
  const classe = (ep) => (seuils ? seuils.filter((t) => ep >= t).length : null); // 0 = A … 6 = G
  return {
    nb,
    min,
    max,
    classeMin: classe(min),
    classeMax: classe(max),
    couverture: COUVERTURE_VISEE,
    controle: COUVERTURE_CONTROLE[nb],
    maisons: MAISONS_CALIBRAGE
  };
}

/** Incertitudes à appliquer : celles de l'utilisateur (≈) l'emportent sur les incertitudes automatiques. */
export function incertitudesEffectives(S) {
  return { ...incertitudesAuto(S), ...(S.incertitudes ?? {}) };
}
