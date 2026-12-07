// Conversion d'une ligne de l'open data ADEME (dpe03existant, maisons) en état « mode simple » du formulaire.
// Les qualités d'isolation de l'ADEME (insuffisante / moyenne / bonne / très bonne) sont des indicateurs calculés, pas des réponses
// d'un occupant : elles sont traduites en réponses simples plausibles (`ISO_*`) et, pour les fourchettes, en plusieurs candidats.
import { mkInstallation } from '../src/installations.mjs';
import { FAM, ECS_FAM, JOULE, ecsIdFor, defaultState } from '../src/form.mjs';
import { applySimple, fenetresSuggerees } from '../src/simple.mjs';
import { enums as E } from '../src/engine-entry.mjs';

const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
const idParLibelle = (table, anciens) => new Map([...Object.entries(table).map(([id, lib]) => [norm(lib), Number(id)]), ...anciens]);
// Libellés renommés par le moteur 1.11.10 (méthode DPE 2.7) mais encore utilisés par l'open data ADEME ; mêmes ids.
// shortcut: liste figée des renommages 1.11.6 -> 1.11.10, à compléter si une montée du moteur renomme d'autres générateurs.
const CH = idParLibelle(E.type_generateur_ch, [
  ['pac air/air installée à partir de 2015', 3],
  ['pac air/eau installée après 2017', 7],
  ['pac eau/eau installée après 2017', 11],
  ['pac eau glycolée/eau installée après 2017', 15],
  ['pac géothermique installée après 2017', 19],
  ['chaudière bois granulés après 2019', 74],
  ['pompe à chaleur hybride : partie pompe à chaleur pac air/eau installée après 2017', 147],
  ['pompe à chaleur hybride : partie chaudière chaudière bois granulés après 2019', 153],
  ['pompe à chaleur hybride : partie pompe à chaleur pac eau/eau installée après 2017', 164],
  ['pompe à chaleur hybride : partie pompe à chaleur pac eau glycolée/eau installée après 2017', 167],
  ['pompe à chaleur hybride : partie pompe à chaleur pac géothermique installée après 2017', 170]
]);
const ECS = idParLibelle(E.type_generateur_ecs, [
  ['cet sur air ambiant (sur local non chauffé) après 2014', 3],
  ['cet sur air extérieur après 2014', 6],
  ['cet sur air extrait après 2014', 9],
  ['pac double service après 2014', 12],
  ['chaudière bois granulés après 2019', 34],
  ['ballon électrique à accumulation horizontal', 68],
  ['ballon électrique à accumulation vertical autres ou inconnue', 69],
  ['ballon électrique à accumulation vertical catégorie b ou 2 étoiles', 70],
  ['ballon électrique à accumulation vertical catégorie c ou 3 étoiles', 71],
  ['pompe à chaleur hybride : partie chaudière chaudière bois granulés après 2019', 125]
]);

/** Année représentative de la période de construction ADEME. */
export const ANNEE_PERIODE = {
  'avant 1948': 1930,
  '1948-1974': 1960,
  '1975-1977': 1976,
  '1978-1982': 1980,
  '1983-1988': 1986,
  '1989-2000': 1995,
  '2001-2005': 2003,
  '2006-2012': 2009,
  '2013-2021': 2017,
  'après 2021': 2023
};
const ALTITUDE = { 'inférieur à 400m': 1, '400-800m': 2, 'supérieur à 800m': 3 };

// qualité ADEME -> réponse simple (valeur centrale) et candidats (fourchette)
// « insuffisante » n'est pas « non isolé » : des maisons des années 1980 avec 4 cm d'isolant sont classées ainsi (déperdition des murs 3 fois trop forte avec « aucune »).
// La réponse simple naturelle est « je ne sais pas (selon l'année) », avec comme candidats toute la plage possible.
const MURS = {
  insuffisante: ['inconnue', ['aucune', 'moins10', 'inconnue']],
  moyenne: ['moins10', ['moins10', 'plus10']],
  bonne: ['plus10', ['moins10', 'plus10']],
  'très bonne': ['plus10', ['plus10']]
};
const TOIT = {
  insuffisante: ['inconnue', ['aucune', '10cm', 'inconnue']],
  moyenne: ['10cm', ['10cm', '20cm']],
  bonne: ['20cm', ['10cm', '20cm']],
  'très bonne': ['20cm', ['20cm']]
};
const VITRAGE = { insuffisante: 1, moyenne: 2, bonne: 2, 'très bonne': 3 };

function ventilation(texte) {
  const t = norm(texte);
  if (t.startsWith('vmc df')) return 'vmc2';
  if (t.startsWith('vmc')) return 'vmc1';
  if (t.includes('ouverture des fenêtres')) return 'fenetres';
  return 'naturelle';
}

const BOIS_APPOINT = /^(cuisinière|foyer fermé|poêle|insert)/;

/**
 * @returns {{ etat?: object, candidats?: object, exclusion?: string }}
 * `candidats` : champs incertains au sens de T-0009 déduits des qualités (isolation des murs et de la toiture).
 */
export function ligneVersSimple(row) {
  if (row.type_generateur_n1_installation_n3) return { exclusion: 'trois installations de chauffage' };
  const annee = ANNEE_PERIODE[row.periode_construction];
  if (!annee) return { exclusion: 'période de construction inconnue' };
  const idCh = CH.get(norm(row.type_generateur_n1_installation_n1));
  const fam = FAM.find((f) => f.ids?.includes(idCh));
  const joule = JOULE.findIndex((j) => j.g === idCh);
  if (idCh === undefined || (!fam && joule < 0)) return { exclusion: 'générateur de chauffage non proposé' };
  const famille = fam ?? FAM.find((f) => f.k === 'joule');

  const S = defaultState();
  S.cp = String(row.code_postal_ban ?? row.code_postal_brut ?? '');
  S.alt = ALTITUDE[row.classe_altitude] ?? 1;
  S.annee = annee;
  S.sh = Number(row.surface_habitable_logement);
  S.niveaux = Number(row.nombre_niveau_logement) || 1;
  S.hsp = Number(row.hauteur_sous_plafond) || 2.5;

  const murs = MURS[row.qualite_isolation_murs];
  if (!murs) return { exclusion: 'qualité d’isolation des murs absente' };
  const perdu = row.qualite_isolation_plancher_haut_comble_perdu;
  const amenage = row.qualite_isolation_plancher_haut_comble_amenage ?? row.qualite_isolation_plancher_haut_toit_terrasse;
  const qToit = perdu ?? amenage;
  const toit = TOIT[qToit];
  if (!toit) return { exclusion: 'qualité d’isolation de la toiture absente' };
  const toitureIsolee = row.isolation_toiture === 0 ? ['aucune', ['aucune']] : toit;
  S.simple = {
    isoMurs: murs[0],
    comble: perdu ? 'perdu' : 'amenage',
    isoToiture: toitureIsolee[0],
    isoPlancher: row.qualite_isolation_plancher_bas === 'insuffisante' || !row.qualite_isolation_plancher_bas ? 'aucune' : 'isole',
    vitrage: VITRAGE[row.qualite_isolation_menuiseries] ?? 2,
    fenetres: fenetresSuggerees(S.sh), // l'occupant connaît le nombre de ses fenêtres ; l'ADEME ne le publie pas
    ventilation: ventilation(row.type_ventilation)
  };

  // chauffage principal
  const c = S.ch[0];
  c.fam = famille.k;
  c.modele = famille.em === 'joule' ? joule : idCh;
  c.emIdx = 0;
  c.interm = famille.em === 'eau' ? 3 : 1;
  const appoint = row.type_generateur_n2_installation_n1;
  if (appoint) {
    const idAp = CH.get(norm(appoint));
    if (!BOIS_APPOINT.test(norm(appoint)) || idAp === undefined) return { exclusion: 'second générateur non bois' };
    c.appoint = { on: true, gen: idAp };
  } else c.appoint = { on: false, gen: 34 };

  // eau chaude : même appareil que le chauffage (mixte) ou installation séparée
  const idEcs = ECS.get(norm(row.type_generateur_n1_ecs_n1));
  if (idEcs === undefined) return { exclusion: 'générateur d’eau chaude non proposé' };
  const mixte = famille.em !== 'joule' && ecsIdFor(famille, c.modele) === idEcs;
  c.ecsMixte = mixte;
  if (!mixte) {
    const ef = ECS_FAM.find((f) => f.ids.includes(idEcs));
    if (!ef) return { exclusion: 'générateur d’eau chaude non proposé' };
    S.ecs = { fam: ef.k, modele: idEcs, volume: ef.vol, pieces: false, hors: false };
  }
  // deuxième installation de chauffage (autre partie de la maison) : générateur et surface chauffée ; le chauffage principal chauffe le reste
  if (row.type_generateur_n1_installation_n2) {
    if (row.type_generateur_n2_installation_n2) return { exclusion: 'second générateur de la deuxième installation' };
    const id2 = CH.get(norm(row.type_generateur_n1_installation_n2));
    const fam2 = FAM.find((f) => f.ids?.includes(id2));
    const joule2 = JOULE.findIndex((j) => j.g === id2);
    if (id2 === undefined || (!fam2 && joule2 < 0)) return { exclusion: 'générateur de la deuxième installation non proposé' };
    const surface2 = Number(row.surface_chauffee_installation_chauffage_n2);
    if (!(surface2 > 0 && surface2 < S.sh)) return { exclusion: 'surface de la deuxième installation inexploitable' };
    const f2 = fam2 ?? FAM.find((f) => f.k === 'joule');
    S.simple.deuxiemeInstallation = true;
    S.ch[1] = { ...mkInstallation(), fam: f2.k, modele: f2.em === 'joule' ? joule2 : id2, emIdx: 0, interm: f2.em === 'eau' ? 3 : 1, surface: surface2 };
  }
  const etat = applySimple(S);
  return { etat, candidats: { 'simple.isoMurs': { valeurs: murs[1] }, 'simple.isoToiture': { valeurs: toitureIsolee[1] } } };
}
