// Mode simple : quelques réponses -> description détaillée de la maison (murs, planchers, toiture, fenêtres, ventilation).
// L'état du formulaire reste unique : `applySimple` regénère les parties détaillées à partir de `S.simple`
// et des champs communs (code postal, année, surface, niveaux, chauffage, eau chaude).
import { mkInstallation } from './installations.mjs';

export const FACADES = ['sud', 'nord', 'est', 'ouest'];
export const RATIO_FACADES = 1.5; // maison rectangulaire : côté long (sud/nord) = 1,5 × côté court
export const SURFACE_FENETRE = { largeur: 1.2, hauteur: 1.2 };
export const MAX_FENETRES = 30;
export const RAMPANTS = 1.15; // surface de rampant / emprise au sol (combles aménagés)

export const ISO_MURS = [
  ['inconnue', 'Je ne sais pas (selon l’année de construction)'],
  ['aucune', 'Non isolés'],
  ['moins10', 'Isolés, moins de 10 cm d’isolant'],
  ['plus10', 'Isolés, 10 cm d’isolant ou plus']
];
export const ISO_TOITURE = [
  ['inconnue', 'Je ne sais pas (selon l’année de construction)'],
  ['aucune', 'Non isolée'],
  ['10cm', 'Isolée, environ 10 cm'],
  ['20cm', 'Isolée, 20 cm ou plus']
];
export const ISO_PLANCHER = [
  ['inconnue', 'Je ne sais pas (selon l’année de construction)'],
  ['aucune', 'Non isolé'],
  ['isole', 'Isolé']
];
export const COMBLES = [
  ['perdu', 'Combles perdus (non aménagés)'],
  ['amenage', 'Combles aménagés (isolation sous les rampants)']
];
export const VITRAGES = [
  [2, 'Double vitrage'],
  [1, 'Simple vitrage'],
  [3, 'Triple vitrage']
];
export const MITOYENNETES = [
  ['non', 'Non : toutes les façades sont exposées'],
  ['un', 'Mitoyenne d’un côté (un pignon contre un logement chauffé)'],
  ['deux', 'Mitoyenne des deux côtés (deux pignons contre des logements chauffés)']
];
export const VENTILATIONS = [
  ['fenetres', 'Ouverture des fenêtres, sans bouches d’extraction'],
  ['naturelle', 'Entrées d’air et extraction naturelle'],
  ['vmc1', 'VMC simple flux'],
  ['vmc2', 'VMC double flux']
];

// Surface vitrée moyenne des maisons des 50 DPE réels reproductibles (fixtures Open3CL) : médiane 12,8 % de la surface habitable
// (quartiles 10,5 % - 16,1 %), répartie 33 % sud, 23 % nord, 23 % est, 20 % ouest (scratch_debug/ratio_baies.mjs).
export const RATIO_VITRE = 0.128;
export const REPARTITION_VITRE = { sud: 0.33, nord: 0.23, est: 0.23, ouest: 0.2 };

/** Nombre de fenêtres par façade usuel pour une maison de cette surface (aide à la saisie, valeur de repli des validations). */
export function fenetresSuggerees(sh) {
  const surface = nombre(sh, 100);
  const total = (RATIO_VITRE * Math.max(surface, 0)) / (SURFACE_FENETRE.largeur * SURFACE_FENETRE.hauteur);
  const f = Object.fromEntries(FACADES.map((o) => [o, Math.round(total * REPARTITION_VITRE[o])]));
  if (surface > 0 && FACADES.every((o) => f[o] === 0)) f.sud = 1;
  return f;
}

export const DEFAULT_SIMPLE = () => ({
  isoMurs: 'inconnue',
  comble: 'perdu',
  isoToiture: 'inconnue',
  isoPlancher: 'inconnue',
  vitrage: 2,
  fenetres: { sud: 4, nord: 2, est: 1, ouest: 1 },
  ventilation: 'fenetres',
  mitoyen: 'non',
  fourchetteAuto: true, // fourchette automatique pour les réponses « je ne sais pas » (src/hypotheses.mjs)
  deuxiemeInstallation: false // une partie de la maison est chauffée par une autre installation (S.ch[1], surface saisie)
});

const nombre = (v, def) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : def);
const entier = (v) => Math.max(0, Math.min(MAX_FENETRES, Math.round(nombre(v, 0))));
const isoBase = { type: 3, epaisseur: 6, resistance: 2, periode: 3, u: 0.5 };

const isoMur = (code) =>
  ({
    aucune: { ...isoBase, mode: 'aucune' },
    moins10: { ...isoBase, mode: 'epaisseur', epaisseur: 6 },
    plus10: { ...isoBase, mode: 'epaisseur', epaisseur: 12 }
  })[code] ?? { ...isoBase, mode: 'construction' };
const isoToiture = (code) =>
  ({
    aucune: { ...isoBase, mode: 'aucune' },
    '10cm': { ...isoBase, mode: 'epaisseur', epaisseur: 10 },
    '20cm': { ...isoBase, mode: 'epaisseur', epaisseur: 25 }
  })[code] ?? { ...isoBase, mode: 'construction' };
const isoPlancher = (code) =>
  ({ aucune: { ...isoBase, mode: 'aucune' }, isole: { ...isoBase, mode: 'epaisseur', epaisseur: 8 } })[code] ?? { ...isoBase, mode: 'construction' };

/** Identifiant moteur de ventilation selon le choix simple et l'année de construction. */
export function ventilationId(choix, annee) {
  const a = Number(annee);
  switch (choix) {
    case 'naturelle':
      return 2;
    case 'vmc1':
      return a < 1982 ? 3 : a <= 2000 ? 4 : a <= 2012 ? 5 : 6; // VMC simple flux autoréglable de l'époque
    case 'vmc2':
      return a >= 2013 ? 20 : 19;
    default:
      return 1;
  }
}

/** Dimensions de la maison rectangulaire déduites de la surface et du nombre de niveaux. */
export function geometrie(sh, niveaux, hsp) {
  const n = Math.max(1, Math.round(nombre(niveaux, 1)));
  const surface = Math.max(1, nombre(sh, 100)) / n; // emprise au sol
  const long = Math.sqrt(surface * RATIO_FACADES);
  const court = surface / long;
  return { niveaux: n, emprise: surface, long, court, hauteur: Math.max(1.8, nombre(hsp, 2.5)) * n };
}

const r2 = (x) => Math.round(x * 100) / 100;

/**
 * Renvoie une copie de l'état avec les parties détaillées regénérées depuis les réponses simples.
 * Ne touche ni au chauffage (sauf l'âge des émetteurs), ni à l'eau chaude, ni aux champs communs.
 */
export function applySimple(S) {
  const sm = { ...DEFAULT_SIMPLE(), ...S.simple, fenetres: { ...DEFAULT_SIMPLE().fenetres, ...S.simple?.fenetres } };
  const g = geometrie(S.sh, S.niveaux, S.hsp);
  const annee = nombre(S.annee, 1975);
  const cotes = { sud: g.long, nord: g.long, est: g.court, ouest: g.court };
  // pignons mitoyens (ouest, puis est) : contre un logement chauffé, sans déperdition (adjacence 22) ni fenêtre
  const mitoyens = { non: [], un: ['ouest'], deux: ['ouest', 'est'] }[sm.mitoyen] ?? [];
  const murs = FACADES.map((o) => ({
    nom: `Façade ${o}`,
    orientation: o,
    longueur: r2(cotes[o]),
    hauteur: r2(g.hauteur),
    faitage: '',
    adjacence: mitoyens.includes(o) ? 22 : 1,
    materiau: 1,
    epaisseur: 20,
    doublage: 1,
    enduit: false,
    iso: isoMur(sm.isoMurs),
    pb: 0,
    ph: 0
  }));
  const pbs = [{ nom: 'Plancher bas', adj: 5, surface: r2(g.emprise), perimetre: r2(2 * (g.long + g.court)), type: 9, iso: isoPlancher(sm.isoPlancher) }];
  const amenage = sm.comble === 'amenage';
  const phs = [
    amenage
      ? { nom: 'Combles aménagés', adj: 1, surface: r2(g.emprise * RAMPANTS), type: 12, iso: isoToiture(sm.isoToiture) }
      : { nom: 'Combles perdus', adj: 11, surface: r2(g.emprise), type: 4, iso: isoToiture(sm.isoToiture) }
  ];
  const baies = FACADES.map((o, i) => ({ o, i, n: mitoyens.includes(o) ? 0 : entier(sm.fenetres[o]) }))
    .filter(({ n }) => n > 0)
    .map(({ o, i, n }) => ({
      nom: `Fenêtres ${o}`,
      mur: i,
      ...SURFACE_FENETRE,
      nombre: n,
      vitrage: nombre(sm.vitrage, 2),
      menuiserie: annee < 1990 ? 3 : 5,
      type: 4,
      fermeture: 4,
      pose: 2,
      gaz: 1,
      lame: 16,
      vir: false,
      joints: 'oui'
    }));
  const portes = [{ nom: 'Porte d’entrée', mur: 1, surface: 2, nombre: 1, type: 1, pose: 2, joints: 'oui', u: '' }];
  const per = annee < 1981 ? 1 : annee <= 2000 ? 2 : 3;
  // une ou deux installations : la seconde garde ses réponses (famille, modèle, surface) ; la première chauffe le reste du logement
  const deux = sm.deuxiemeInstallation === true;
  const ch = S.ch
    .slice(0, deux ? 2 : 1)
    .map((c, i) => ({ ...c, per, surface: i === 0 ? '' : c.surface, sdb: { ...c.sdb, on: false }, releve: { ...c.releve, on: false } }));
  if (deux) {
    if (ch.length < 2) ch.push({ ...mkInstallation(), per });
    const s2 = Number(ch[1].surface);
    const sh = nombre(S.sh, 100);
    ch[0].surface = s2 > 0 && s2 < sh ? Math.round((sh - s2) * 100) / 100 : '';
  }
  const ecsExtra = [];
  const veranda = { ...S.veranda, on: false };
  return {
    ...S,
    simple: sm,
    murs,
    pbs,
    phs,
    baies,
    portes,
    ponts: null,
    ch,
    ecsExtra,
    veranda,
    vent: { type: ventilationId(sm.ventilation, annee), traversant: true }
  };
}

/** Message d'erreur sur les réponses simples, ou null. */
export function validateSimple(S) {
  if (S.simple?.deuxiemeInstallation === true) {
    const s2 = Number(S.ch?.[1]?.surface);
    if (!(s2 > 0 && s2 < Number(S.sh))) return 'Deuxième installation de chauffage : indiquez la surface qu’elle chauffe (inférieure à la surface habitable).';
  }
  const f = S.simple?.fenetres ?? {};
  for (const o of FACADES) {
    const v = f[o];
    if (v === '' || v === undefined || v === null) continue;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > MAX_FENETRES) return `Nombre de fenêtres côté ${o} : entre 0 et ${MAX_FENETRES}.`;
  }
  return null;
}
