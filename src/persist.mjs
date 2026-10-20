// Sauvegarde de la saisie : sérialisation JSON (export/import), lecture défensive d'un fichier non fiable, localStorage.
// Sans DOM : le stockage est passé en paramètre pour pouvoir être testé.
import {
  SAMPLE,
  FAM,
  ECS_FAM,
  mkEcsExtra,
  MAX_ECS_EXTRA,
  MAX_INSTALLATIONS_CHAUFFAGE,
  JOULE,
  EAU_EM,
  APPOINT_IDS,
  FAM_RELEVE,
  CLIM_TYPES,
  VERANDA_ORIENTATIONS
} from './form.mjs';
import { dateLocale } from './horloge.mjs';
import { LIAISONS, MAX_PONTS, mkPont } from './ponts.mjs';
import { cheminValide, lire } from './uncertainty.mjs';
import { applySimple, ISO_MURS, ISO_TOITURE, ISO_PLANCHER, COMBLES, VITRAGES, VENTILATIONS, MITOYENNETES } from './simple.mjs';

export const STORAGE_KEY = 'dpe-maison-v1';
export const APP_ID = 'estimateur-dpe-maison';
export const FORMAT_VERSION = 1;
export const MAX_TEXTE = 1_000_000;
const MAX_CHAINE = 200;
const LIMITES = { murs: [1, 50], pbs: [1, 20], phs: [1, 20], baies: [0, 100], portes: [0, 50], ch: [1, MAX_INSTALLATIONS_CHAUFFAGE] };
const ORIENTATIONS = ['sud', 'nord', 'est', 'ouest'];
const MODES_ISO = ['aucune', 'epaisseur', 'resistance', 'periode', 'inconnue', 'construction', 'u'];

// un nombre importé plus grand que cela n'a aucun sens pour une saisie (surface, longueur, nombre…) : il est ramené à la valeur du modèle
const MAX_NOMBRE = 1e6;
const estObjet = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** État du formulaire -> texte JSON (format d'export, versionné). */
export function serialize(etat, date = new Date()) {
  return JSON.stringify({ app: APP_ID, version: FORMAT_VERSION, date: date.toISOString(), etat }, null, 2);
}

/**
 * Ajuste une valeur importée à la forme du modèle : seules les clés du modèle sont conservées,
 * les types incompatibles retombent sur la valeur du modèle (un champ de formulaire peut être nombre ou chaîne).
 */
function ajuster(modele, valeur) {
  if (estObjet(modele)) {
    const src = estObjet(valeur) ? valeur : {};
    return Object.fromEntries(Object.keys(modele).map((k) => [k, ajuster(modele[k], Object.hasOwn(src, k) ? src[k] : undefined)]));
  }
  if (typeof modele === 'boolean') return typeof valeur === 'boolean' ? valeur : modele;
  if (typeof valeur === 'number' && Number.isFinite(valeur) && Math.abs(valeur) <= MAX_NOMBRE) return valeur;
  if (typeof valeur === 'string') return valeur.slice(0, MAX_CHAINE);
  return modele;
}

/**
 * Texte JSON (export ou ancien format localStorage `{v:1,s}`) -> état du formulaire normalisé.
 * @throws {Error} message en français destiné à l'utilisateur ; l'état courant n'est jamais modifié.
 */
export function parseState(texte) {
  if (typeof texte !== 'string' || !texte.trim()) throw new Error('Le fichier est vide.');
  if (texte.length > MAX_TEXTE) throw new Error('Le fichier est trop volumineux pour être une sauvegarde de l’estimateur.');
  let obj;
  try {
    obj = JSON.parse(texte);
  } catch {
    throw new Error('Le fichier n’est pas un JSON valide.');
  }
  let etat;
  if (estObjet(obj) && obj.app === APP_ID) {
    if (!Number.isInteger(obj.version) || obj.version < 1) throw new Error('Version de sauvegarde illisible.');
    if (obj.version > FORMAT_VERSION) throw new Error(`Sauvegarde créée par une version plus récente de l’estimateur (format ${obj.version}).`);
    etat = obj.etat;
  } else if (estObjet(obj) && obj.v === 1 && estObjet(obj.s)) {
    etat = obj.s; // ancien format du localStorage
  } else {
    throw new Error('Ce fichier n’est pas une sauvegarde de l’estimateur DPE.');
  }
  if (!estObjet(etat)) throw new Error('La sauvegarde ne contient pas de saisie.');
  for (const [cle, [min, max]] of Object.entries(LIMITES)) {
    if (!Array.isArray(etat[cle])) throw new Error(`Sauvegarde incomplète : « ${cle} » manquant.`);
    if (etat[cle].length < min || etat[cle].length > max) throw new Error(`Sauvegarde invalide : « ${cle} » doit contenir entre ${min} et ${max} éléments.`);
  }
  return normaliser(etat);
}

function normaliser(etat) {
  const def = SAMPLE();
  const out = ajuster(
    {
      cp: def.cp,
      alt: def.alt,
      annee: def.annee,
      sh: def.sh,
      niveaux: def.niveaux,
      hsp: def.hsp,
      interLourd: def.interLourd,
      refends: def.refends,
      mode: def.mode
    },
    etat
  );
  if (![1, 2, 3].includes(Number(out.alt))) out.alt = def.alt;
  if (!['simple', 'avance'].includes(out.mode)) out.mode = 'avance'; // sauvegardes antérieures au mode simple : mode avancé
  const liste = (cle) => etat[cle].map((it) => ajuster(def[cle][0], it));
  out.murs = liste('murs');
  out.pbs = liste('pbs');
  out.phs = liste('phs');
  out.baies = liste('baies');
  out.portes = liste('portes');
  out.ch = liste('ch');
  out.ponts = Array.isArray(etat.ponts)
    ? etat.ponts
        .slice(0, MAX_PONTS)
        .map((p) => ajuster(mkPont(), p))
        .filter((p) => LIAISONS.some(([k]) => k === String(p.liaison)) && Number.isInteger(Number(p.mur)) && p.mur >= 0 && p.mur < out.murs.length)
    : null;
  out.vent = ajuster(def.vent, etat.vent);
  out.ecs = ajuster(def.ecs, etat.ecs);
  out.pv = ajuster(def.pv, etat.pv);
  out.clim = ajuster(def.clim, etat.clim);
  out.veranda = ajuster(def.veranda, etat.veranda);
  if (!VERANDA_ORIENTATIONS.some(([k]) => k === out.veranda.orientation)) out.veranda.orientation = def.veranda.orientation;
  if (![3, 4, 5, 6, 7].includes(Number(out.veranda.menuiserie))) out.veranda.menuiserie = def.veranda.menuiserie;
  if (![1, 2, 3].includes(Number(out.veranda.vitrage))) out.veranda.vitrage = def.veranda.vitrage;
  if (!CLIM_TYPES.some(([k]) => k === out.clim.type)) out.clim.type = def.clim.type;
  if (![1, 2, 3, 4].includes(Number(out.clim.periode))) out.clim.periode = def.clim.periode;
  out.ecsExtra = (Array.isArray(etat.ecsExtra) ? etat.ecsExtra : []).slice(0, MAX_ECS_EXTRA).map((x) => {
    const e = ajuster(mkEcsExtra(), x);
    return ECS_FAM.some((f) => f.k === e.fam) ? e : { ...e, fam: mkEcsExtra().fam, modele: mkEcsExtra().modele };
  });
  if (out.pv.modules === '' || !Number.isFinite(Number(out.pv.modules))) out.pv.modules = def.pv.modules;
  if (![1, 2, 3, 4, 5].includes(Number(out.pv.orientation))) out.pv.orientation = def.pv.orientation;
  if (![1, 2, 3, 4].includes(Number(out.pv.inclinaison))) out.pv.inclinaison = def.pv.inclinaison;
  out.simple = ajuster(def.simple, etat.simple);
  const dans = (liste, v, repli) => (liste.some(([k]) => String(k) === String(v)) ? v : repli);
  const ds = def.simple;
  Object.assign(out.simple, {
    isoMurs: dans(ISO_MURS, out.simple.isoMurs, ds.isoMurs),
    isoToiture: dans(ISO_TOITURE, out.simple.isoToiture, ds.isoToiture),
    isoPlancher: dans(ISO_PLANCHER, out.simple.isoPlancher, ds.isoPlancher),
    comble: dans(COMBLES, out.simple.comble, ds.comble),
    vitrage: dans(VITRAGES, out.simple.vitrage, ds.vitrage),
    ventilation: dans(VENTILATIONS, out.simple.ventilation, ds.ventilation),
    mitoyen: dans(MITOYENNETES, out.simple.mitoyen, ds.mitoyen)
  });
  // valeurs énumérées et références entre éléments
  for (const m of out.murs) {
    if (!ORIENTATIONS.includes(m.orientation)) m.orientation = def.murs[0].orientation;
    if (!MODES_ISO.includes(m.iso.mode)) m.iso.mode = def.murs[0].iso.mode;
    if (!(+m.pb >= 0 && +m.pb < out.pbs.length)) m.pb = 0;
    if (!(+m.ph >= 0 && +m.ph < out.phs.length)) m.ph = 0;
  }
  for (const p of [...out.pbs, ...out.phs]) if (!MODES_ISO.includes(p.iso.mode)) p.iso.mode = 'construction';
  for (const x of [...out.baies, ...out.portes]) if (!(+x.mur >= 0 && +x.mur < out.murs.length)) x.mur = 0;
  for (const c of out.ch) if (!FAM.some((f) => f.k === c.fam)) Object.assign(c, { fam: def.ch[0].fam, modele: def.ch[0].modele });
  for (const c of out.ch) {
    const r = FAM.find((f) => f.k === c.releve.fam);
    if (!FAM_RELEVE.includes(c.releve.fam) || !r?.ids.includes(Number(c.releve.modele)))
      Object.assign(c.releve, { fam: def.ch[0].releve.fam, modele: def.ch[0].releve.modele });
    if (!Number.isInteger(Number(c.sdb.modele)) || Number(c.sdb.modele) < 0 || Number(c.sdb.modele) >= JOULE.length) c.sdb.modele = def.ch[0].sdb.modele;
  }
  const milieu = (f) => f.ids[Math.min(f.ids.length - 1, Math.floor(f.ids.length / 2))];
  for (const c of out.ch) {
    const f = FAM.find((x) => x.k === c.fam);
    if (f.em === 'joule' ? !(Number.isInteger(Number(c.modele)) && c.modele >= 0 && c.modele < JOULE.length) : !f.ids.includes(Number(c.modele)))
      c.modele = f.em === 'joule' ? 0 : milieu(f);
    if (f.em === 'eau' && !(Number.isInteger(Number(c.emIdx)) && c.emIdx >= 0 && c.emIdx < EAU_EM.length)) c.emIdx = 0;
    if (!APPOINT_IDS.includes(Number(c.appoint.gen))) c.appoint.gen = def.ch[0].appoint.gen;
  }
  if (!ECS_FAM.some((f) => f.k === out.ecs.fam)) Object.assign(out.ecs, { fam: def.ecs.fam, modele: def.ecs.modele });
  for (const e of [out.ecs, ...out.ecsExtra]) {
    const f = ECS_FAM.find((x) => x.k === e.fam);
    if (!f.ids.includes(Number(e.modele))) e.modele = f.ids[0];
  }
  const final = out.mode === 'simple' ? applySimple(out) : out;
  final.incertitudes = nettoyerIncertitudes(etat.incertitudes, final);
  return final; // en mode simple le détail est toujours regénéré : cohérence garantie
}

/** Enregistre dans un stockage de type localStorage. @returns {boolean} false si le stockage est indisponible. */
export function saveToStorage(storage, etat) {
  try {
    storage.setItem(STORAGE_KEY, serialize(etat));
    return true;
  } catch {
    return false;
  }
}

// Copie de sauvegarde d'un enregistrement illisible : conservée telle quelle, jamais écrasée par la saisie suivante.
export const STORAGE_KEY_COPIE = 'dpe-maison-v1-illisible';

/**
 * Relit la saisie enregistrée en distinguant les cas :
 *  - « absent » : rien d'enregistré (première visite) ;
 *  - « ok » : `etat` est l'état relu ;
 *  - « illisible » : un enregistrement existe mais n'a pas pu être relu (`cause`, texte brut dans `brut`) ;
 *  - « indisponible » : stockage inaccessible (navigation privée, données de site bloquées).
 */
export function lireStockage(storage) {
  let brut;
  try {
    brut = storage.getItem(STORAGE_KEY);
  } catch (e) {
    return { statut: 'indisponible', cause: e?.message ?? String(e) };
  }
  if (brut === null || brut === undefined || brut === '') return { statut: 'absent' };
  try {
    return { statut: 'ok', etat: parseState(brut) };
  } catch (e) {
    return { statut: 'illisible', cause: e?.message ?? String(e), brut };
  }
}

/** Relit la saisie enregistrée ; null si absente, illisible ou stockage indisponible (voir `lireStockage` pour la raison). */
export function loadFromStorage(storage) {
  const l = lireStockage(storage);
  return l.statut === 'ok' ? l.etat : null;
}

/** Garde le texte d'un enregistrement illisible sous une clé de secours. @returns {boolean} false si le stockage refuse l'écriture. */
export function conserverCopie(storage, brut) {
  try {
    storage.setItem(STORAGE_KEY_COPIE, brut);
    return true;
  } catch {
    return false;
  }
}

/** Copie de secours conservée (texte brut) ou null. */
export function lireCopie(storage) {
  try {
    return storage.getItem(STORAGE_KEY_COPIE) ?? null;
  } catch {
    return null;
  }
}

export function supprimerCopie(storage) {
  try {
    storage.removeItem(STORAGE_KEY_COPIE);
    return true;
  } catch {
    return false;
  }
}

/** Nom de fichier d'export : dpe-maison-AAAA-MM-JJ.json */
export function exportFileName(date = new Date()) {
  return `dpe-maison-${dateLocale(date)}.json`;
}

const MAX_INCERTITUDES = 30;
const DETAIL_SIMPLE = /^(murs|pbs|phs|baies|portes)\./;

/**
 * Champs incertains d'un fichier non fiable : chemin sûr désignant une valeur simple de l'état, valeurs candidates
 * bornées (12 maximum). Les entrées invalides sont ignorées ; en mode simple, les champs du détail (regénéré) aussi.
 */
export function nettoyerIncertitudes(brut, etat) {
  const out = {};
  if (!estObjet(brut)) return out;
  for (const [chemin, spec] of Object.entries(brut).slice(0, MAX_INCERTITUDES)) {
    if (!cheminValide(chemin) || !estObjet(spec)) continue;
    if (etat.mode === 'simple' && DETAIL_SIMPLE.test(chemin)) continue;
    const actuel = lire(etat, chemin);
    if (actuel === undefined || actuel === null || typeof actuel === 'object') continue;
    if (Array.isArray(spec.valeurs)) {
      const valeurs = [];
      for (const v of spec.valeurs) {
        const ok = (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 50);
        if (ok && !valeurs.some((x) => String(x) === String(v)) && valeurs.length < 12) valeurs.push(v);
      }
      out[chemin] = { valeurs };
    } else if (Number.isFinite(spec.min) && Number.isFinite(spec.max)) {
      out[chemin] = { min: spec.min, max: spec.max, n: Number.isInteger(spec.n) && spec.n >= 2 && spec.n <= 12 ? spec.n : 5 };
    }
  }
  return out;
}
