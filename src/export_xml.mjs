// Export d'un DPE calculé au format XML des DPE de l'ADEME (T-0068).
//
// CE QUE C'EST : le logement (caractéristiques, enveloppe, ventilation, installations, sorties de calcul) dans la structure du modèle de données
// de l'observatoire DPE (XSD « DPE 2.6 », dépôt public https://gitlab.com/observatoire-dpe/observatoire-dpe, licence ouverte 2.0), pour être relu par un
// autre outil (Open3CL, tableur, script) ou comparé à un DPE réel. `src/schema_dpe_xsd.json` en est extrait par `tools/extraire_xsd.py` : éléments connus,
// obligatoires, nillables. Le fichier est complété selon ce schéma (éléments obligatoires nillables émis `xsi:nil`, éléments inconnus retirés).
// CE QUE CE N'EST PAS : un DPE officiel, ni un fichier déposable. Les champs d'identité (diagnostiqueur, identifiant de logiciel agréé, numéro de
// certification, propriétaire, consentement, commanditaire) sont obligatoires au schéma mais ne sont PAS inventés : ils manquent, la liste est rendue
// (`obligatoiresAbsents`). Le dépôt à l'observatoire est réservé aux diagnostiqueurs certifiés avec un logiciel agréé.
import SCHEMA from './schema_dpe_xsd.json' with { type: 'json' };
import PAQUET from '../package.json' with { type: 'json' };
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { dateLocale } from './horloge.mjs';

export const MENTION = 'ESTIMATION';
const NIL = Symbol('xsi:nil');
const VIDE = Symbol('élément vide');
const INTERNES = new Set(['donnee_utilisateur']); // blocs de saisie propres au moteur Open3CL, absents du modèle de l'ADEME

const echappe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function scalaire(valeur, fiche) {
  if (valeur === undefined || valeur === null || valeur === '') return undefined;
  if (typeof valeur === 'number') return Number.isFinite(valeur) ? valeur : undefined;
  if (typeof valeur === 'boolean') return valeur ? 1 : 0;
  if (fiche?.t === 'int' || fiche?.t === 'double') {
    const n = Number(valeur);
    return Number.isFinite(n) ? n : undefined;
  }
  return valeur;
}

/**
 * Met un objet DPE à la forme du modèle : éléments connus seulement, dans l'ordre du schéma, valeurs vides retirées, éléments obligatoires nillables
 * émis nil, éléments obligatoires non nillables absents consignés dans `absents`. `noeud` = description XSD de l'élément (null pour une feuille).
 */
export function normaliser(valeur, noeud, chemin = 'dpe', absents = []) {
  if (Array.isArray(valeur)) return valeur.map((v) => normaliser(v, noeud, chemin, absents)).filter((v) => v !== undefined);
  if (!noeud) return scalaire(valeur);
  const source = valeur && typeof valeur === 'object' ? valeur : {};
  const sortie = {};
  for (const [nom, fiche] of Object.entries(noeud.e)) {
    if (INTERNES.has(nom)) continue;
    const brut = source[nom];
    if ((brut === undefined || brut === '') && !fiche.r) continue; // facultatif et absent (ou vide) dans la source : rien à compléter
    const avant = absents.length;
    let v = normaliser(brut, fiche.c ?? null, `${chemin}.${nom}`, fiche.r || brut !== undefined ? absents : []);
    if (Array.isArray(v) && !v.length) v = undefined;
    if (v === undefined && fiche.r) {
      if (fiche.n) v = NIL;
      else if (fiche.c) {
        // élément obligatoire sans contenu : vide s'il n'a que des enfants facultatifs (ex. ets_collection), sinon ses enfants manquants sont déjà consignés
        if (absents.length === avant) v = VIDE;
      } else absents.push(`${chemin}.${nom}`);
    }
    // un élément facultatif décrit mais vide (collection sans contenu obligatoire) n'est pas émis
    if (v !== undefined) sortie[nom] = v;
  }
  return Object.keys(sortie).length ? sortie : undefined;
}

function serialiser(nom, valeur, niveau) {
  const pad = '  '.repeat(niveau);
  if (Array.isArray(valeur)) return valeur.map((v) => serialiser(nom, v, niveau)).join('');
  if (valeur === NIL) return `${pad}<${nom} xsi:nil="true"></${nom}>\n`;
  if (valeur === VIDE) return `${pad}<${nom}></${nom}>\n`;
  if (valeur && typeof valeur === 'object') {
    const interieur = Object.entries(valeur)
      .map(([k, v]) => serialiser(k, v, niveau + 1))
      .join('');
    return `${pad}<${nom}>\n${interieur}${pad}</${nom}>\n`;
  }
  return `${pad}<${nom}>${echappe(valeur)}</${nom}>\n`;
}

/**
 * Identifiants `reference` que le modèle prévoit pour les parois, ponts, installations, émetteurs et générateurs (les ponts et les générateurs s'y
 * réfèrent). Ceux que le moteur ou le constructeur n'ont pas posés sont créés (PT_1, installation_chauffage_1…) ; un pont saisi par table vaut 100 % de sa valeur.
 */
function ajouterReferences(o, noeud, compteurs, nom = '') {
  if (Array.isArray(o)) {
    o.forEach((x) => ajouterReferences(x, noeud, compteurs, nom));
    return;
  }
  if (!o || typeof o !== 'object' || !noeud) return;
  const de = o.donnee_entree;
  const entree = noeud.e.donnee_entree?.c?.e;
  if (de && typeof de === 'object' && entree) {
    if (entree.reference && de.reference === undefined) {
      compteurs[nom] = (compteurs[nom] ?? 0) + 1;
      de.reference = nom === 'pont_thermique' ? `PT_${compteurs[nom]}` : `${nom}_${compteurs[nom]}`;
    }
    if (nom === 'pont_thermique' && entree.pourcentage_valeur_pont_thermique && de.pourcentage_valeur_pont_thermique === undefined)
      de.pourcentage_valeur_pont_thermique = 1;
  }
  for (const [k, v] of Object.entries(o)) ajouterReferences(v, noeud.e[k]?.c, compteurs, k);
}

const liste = (collection, nom) => {
  const x = collection && typeof collection === 'object' ? collection[nom] : undefined;
  return Array.isArray(x) ? x : x ? [x] : [];
};

/**
 * Entrées que le modèle exige et que le calcul de cet outil a toujours supposées, sans les consigner : les inscrire ne change aucun résultat.
 * - paroi lourde : même règle que le calcul d'inertie du moteur (matériaux, épaisseur, isolation) ;
 * - méthode de saisie des performances des vitrages et du Q4Pa : 1 = valeurs forfaitaires des tables (l'outil ne propose pas d'autre méthode) ;
 * - masque proche 19 = absence de masque proche, pas de protection solaire hors fermeture, dimensionnement des installations rdim = 1,
 *   besoin d'eau chaude réparti à parts égales entre les générateurs d'une installation.
 */
function completerEntreesDerivees(logement) {
  const inertie = new Inertie();
  const env = logement.enveloppe ?? {};
  const poser = (o, cle, valeur) => {
    if (o && o[cle] === undefined) o[cle] = valeur;
  };
  for (const m of liste(env.mur_collection, 'mur')) {
    poser(m.donnee_entree, 'paroi_lourde', inertie.calculateInertieMurLourd(m.donnee_entree));
    poser(m.donnee_entree, 'enduit_isolant_paroi_ancienne', m.donnee_entree.paroi_ancienne ? 1 : 0);
  }
  for (const p of liste(env.plancher_bas_collection, 'plancher_bas')) poser(p.donnee_entree, 'paroi_lourde', inertie.calculateInertiePbLourd(p.donnee_entree));
  for (const p of liste(env.plancher_haut_collection, 'plancher_haut'))
    poser(p.donnee_entree, 'paroi_lourde', inertie.calculateInertiePhLourd(p.donnee_entree));
  for (const b of liste(env.baie_vitree_collection, 'baie_vitree')) {
    poser(b.donnee_entree, 'enum_methode_saisie_perf_vitrage_id', 1);
    poser(b.donnee_entree, 'presence_protection_solaire_hors_fermeture', 0);
    poser(b.donnee_entree, 'tv_coef_masque_proche_id', 19);
  }
  for (const v of liste(logement.ventilation_collection, 'ventilation')) poser(v.donnee_entree, 'enum_methode_saisie_q4pa_conv_id', 1);
  for (const i of liste(logement.installation_chauffage_collection, 'installation_chauffage')) poser(i.donnee_entree, 'rdim', 1);
  for (const i of liste(logement.installation_ecs_collection, 'installation_ecs')) {
    poser(i.donnee_entree, 'rdim', 1);
    const generateurs = liste(i.generateur_ecs_collection, 'generateur_ecs');
    for (const g of generateurs) {
      g.donnee_intermediaire ??= {};
      poser(g.donnee_intermediaire, 'ratio_besoin_ecs', Number((1 / generateurs.length).toFixed(4)));
    }
  }
}

/**
 * @param {object} calcule  DPE calculé (`compute(...).dpe`, sortie de `calcul_3cl`)
 * @param {{ date?: string, codePostal?: string, horodatage?: string }} [opts]
 * @returns {{ xml: string, objet: object, obligatoiresAbsents: string[] }}
 *   `obligatoiresAbsents` : éléments obligatoires du modèle que ce fichier ne renseigne pas (identité du diagnostiqueur, etc.)
 */
export function exporterXml(calcule, { date = dateLocale(), codePostal, horodatage } = {}) {
  const logement = structuredClone(calcule.logement);
  completerEntreesDerivees(logement);
  ajouterReferences(logement, SCHEMA.racine.e.logement.c, {}, 'logement');
  const brut = {
    administratif: {
      reference_interne_projet: `${MENTION}-${date}`,
      enum_version_id: '2.6',
      date_etablissement_dpe: date,
      enum_modele_dpe_id: 1,
      diagnostiqueur: {
        version_logiciel: `Estimateur DPE Maison ${PAQUET.version} (estimation non officielle, sans valeur légale)`,
        version_moteur_calcul: `Open3CL engine ${PAQUET.dependencies['@open3cl/engine']}`
      },
      ...(codePostal ? { geolocalisation: { adresses: { adresse_bien: { code_postal_brut: String(codePostal) } } } } : {}),
      ...(horodatage ? { horodatage_historisation: horodatage } : {})
    },
    logement
  };
  const absents = [];
  const objet = normaliser(brut, SCHEMA.racine, 'dpe', absents);
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<!-- ${MENTION} NON OFFICIELLE générée par Estimateur DPE Maison : modèle de données DPE 2.6 de l'ADEME, sans valeur légale, non déposable à l'observatoire. -->\n` +
    `<dpe xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="${echappe(PAQUET.version)}">\n` +
    Object.entries(objet)
      .map(([k, v]) => serialiser(k, v, 1))
      .join('') +
    '</dpe>\n';
  return { xml, objet, obligatoiresAbsents: absents };
}
