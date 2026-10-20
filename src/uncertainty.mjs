// Champs incertains : valeurs candidates ou intervalle -> fourchette de résultats (EP, GES, étiquettes) et champs les plus influents.
// Une incertitude est un objet { [chemin]: { valeurs: [...] } | { min, max, n } } où `chemin` désigne un champ de l'état du formulaire
// (ex. 'simple.isoMurs', 'annee', 'ch.0.modele').
import { toEngine, validate } from './form.mjs';
import { applySimple } from './simple.mjs';
import { compute } from './compute.mjs';
import { pire, LETTRES as LETTRES_DPE } from './reglementation.mjs';

export const MAX_COMBINAISONS = 300;
export const MAX_VALEURS = 12;
const LETTRES = LETTRES_DPE;

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function prng(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const cheminValide = (chemin) =>
  typeof chemin === 'string' && /^[A-Za-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)*$/.test(chemin) && !/(^|\.)(__proto__|constructor|prototype)(\.|$)/.test(chemin);
export function lire(obj, chemin) {
  return chemin.split('.').reduce((a, k) => (a == null ? a : a[k]), obj);
}
function ecrire(obj, chemin, valeur) {
  const ks = chemin.split('.');
  const dernier = ks.pop();
  const cible = ks.reduce((a, k) => (a == null ? a : a[k]), obj);
  if (cible == null || typeof cible !== 'object' || !(dernier in cible)) throw new Error(`Champ inconnu : ${chemin}`);
  cible[dernier] = valeur;
}

/** Valeurs candidates d'un champ incertain (liste dédoublonnée, ou intervalle discrétisé en n valeurs). */
export function valeursCandidates(spec) {
  if (Array.isArray(spec?.valeurs)) {
    const vues = [];
    for (const v of spec.valeurs) if (!vues.some((x) => String(x) === String(v))) vues.push(v);
    return vues.slice(0, MAX_VALEURS);
  }
  const min = Number(spec?.min);
  const max = Number(spec?.max);
  if (!Number.isFinite(min) || !Number.isFinite(max) || spec.min === '' || spec.max === '') return [];
  const n = Math.max(2, Math.min(MAX_VALEURS, Math.round(Number(spec.n) || 5)));
  const [a, b] = min <= max ? [min, max] : [max, min];
  if (a === b) return [a];
  return Array.from({ length: n }, (_, i) => Math.round((a + ((b - a) * i) / (n - 1)) * 1000) / 1000);
}

/** Incertitudes exploitables : chemin valide, au moins 2 valeurs candidates. */
export function specsActives(incertitudes) {
  return Object.entries(incertitudes ?? {})
    .filter(([chemin]) => cheminValide(chemin))
    .map(([chemin, spec]) => ({ chemin, valeurs: valeursCandidates(spec) }))
    .filter((s) => s.valeurs.length >= 2);
}

/** Nombre de combinaisons du produit cartésien. */
export const nbCombinaisons = (specs) => specs.reduce((p, s) => p * s.valeurs.length, 1);

/**
 * Plan d'expérience : produit cartésien si ≤ max, sinon échantillon stratifié (hypercube latin) reproductible.
 * @returns {Array<Object<string, any>>} affectations { chemin: valeur }
 */
export function plan(specs, { max = MAX_COMBINAISONS, graine = 1 } = {}) {
  if (!specs.length) return [];
  const total = nbCombinaisons(specs);
  if (total <= max) {
    let combos = [{}];
    for (const s of specs) combos = combos.flatMap((c) => s.valeurs.map((v) => ({ ...c, [s.chemin]: v })));
    return combos;
  }
  const rnd = prng(graine);
  const melange = (n) => {
    const idx = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  };
  const colonnes = specs.map((s) => {
    const seq = [];
    while (seq.length < max) seq.push(...melange(s.valeurs.length));
    return seq.slice(0, max);
  });
  return Array.from({ length: max }, (_, k) => Object.fromEntries(specs.map((s, i) => [s.chemin, s.valeurs[colonnes[i][k]]])));
}

/** Calcule un état avec une affectation de valeurs ; null si l'état obtenu est invalide ou non calculable. */
export function evaluer(etat, affectation, date) {
  return evaluerAvecCause(etat, affectation, date).res;
}

/** Comme `evaluer`, avec le message d'erreur quand le calcul échoue (`cause`) ; une saisie simplement invalide n'a pas de cause. */
export function evaluerAvecCause(etat, affectation, date) {
  try {
    let S = structuredClone(etat);
    for (const [chemin, valeur] of Object.entries(affectation)) ecrire(S, chemin, valeur);
    if (S.mode === 'simple') S = applySimple(S);
    if (validate(S)) return { res: null };
    const { result } = compute(toEngine(S), { date });
    const e = result.energie;
    const c = result.climat;
    if (!Number.isFinite(e.kwhEpM2) || !Number.isFinite(c.kgCo2M2)) return { res: null, cause: 'résultat non fini' };
    const finale = pire(e.classe, c.classe);
    return { res: { ep: e.kwhEpM2, ges: c.kgCo2M2, classe: e.classe, classeGes: c.classe, finale } };
  } catch (e) {
    return { res: null, cause: e?.message ?? String(e) };
  }
}

const quantile = (tries, q) => {
  const pos = (tries.length - 1) * q;
  const i = Math.floor(pos);
  return tries[i] + (tries[Math.min(i + 1, tries.length - 1)] - tries[i]) * (pos - i);
};
const stats = (valeurs) => {
  const t = [...valeurs].sort((a, b) => a - b);
  return { min: t[0], p10: quantile(t, 0.1), mediane: quantile(t, 0.5), p90: quantile(t, 0.9), max: t[t.length - 1] };
};
const repartition = (items) => {
  const r = Object.fromEntries([...LETTRES].map((l) => [l, 0]));
  for (const x of items) r[x] += 1 / items.length;
  return r;
};

/**
 * Agrège les résultats. `influents` : part de la variance de l'EP expliquée par chaque champ incertain
 * (rapport de corrélation : variance des moyennes par valeur / variance totale), triée décroissante.
 */
export function agreger(lignes, specs) {
  const ok = lignes.filter((l) => l.res);
  if (!ok.length) return null;
  const eps = ok.map((l) => l.res.ep);
  const moyenne = eps.reduce((a, b) => a + b, 0) / eps.length;
  const varTot = eps.reduce((a, b) => a + (b - moyenne) ** 2, 0) / eps.length;
  const influents = specs
    .map((s) => {
      const groupes = new Map();
      for (const l of ok) {
        const k = String(l.affectation[s.chemin]);
        (groupes.get(k) ?? groupes.set(k, []).get(k)).push(l.res.ep);
      }
      let inter = 0;
      for (const g of groupes.values()) {
        const m = g.reduce((a, b) => a + b, 0) / g.length;
        inter += (g.length / ok.length) * (m - moyenne) ** 2;
      }
      return { chemin: s.chemin, part: varTot > 1e-9 ? Math.min(1, inter / varTot) : 0 };
    })
    .sort((a, b) => b.part - a.part);
  return {
    n: ok.length,
    ignores: lignes.length - ok.length,
    cause: lignes.find((l) => !l.res && l.cause)?.cause ?? null,
    ep: stats(eps),
    ges: stats(ok.map((l) => l.res.ges)),
    classes: repartition(ok.map((l) => l.res.classe)),
    classesGes: repartition(ok.map((l) => l.res.classeGes)),
    finales: repartition(ok.map((l) => l.res.finale)),
    influents
  };
}

const rendreLaMain = () => new Promise((r) => setTimeout(r, 0));

/**
 * Calcule la fourchette de résultats pour un état et ses incertitudes, par lots pour ne pas bloquer l'interface.
 * @param {{ date?: string, max?: number, graine?: number, lot?: number, onProgress?: (fait:number,total:number)=>void, annule?: ()=>boolean }} opts
 * @returns {Promise<null | { resume: object, combinaisons: number, echantillonne: boolean }>} null si pas d'incertitude active ou si annulé
 */
export async function calculerFourchette(etat, incertitudes, { max = MAX_COMBINAISONS, graine = 1, lot = 10, onProgress, annule, date } = {}) {
  const specs = specsActives(incertitudes).filter((s) => {
    try {
      return lire(etat, s.chemin) !== undefined;
    } catch {
      return false;
    }
  });
  if (!specs.length) return null;
  const affectations = plan(specs, { max, graine });
  const lignes = [];
  for (let i = 0; i < affectations.length; i += lot) {
    if (annule?.()) return null;
    for (const affectation of affectations.slice(i, i + lot)) lignes.push({ affectation, ...evaluerAvecCause(etat, affectation, date) });
    onProgress?.(Math.min(i + lot, affectations.length), affectations.length);
    await rendreLaMain();
  }
  if (annule?.()) return null;
  const resume = agreger(lignes, specs);
  return { resume, combinaisons: nbCombinaisons(specs), echantillonne: nbCombinaisons(specs) > max, champs: specs.map((s) => s.chemin) };
}
