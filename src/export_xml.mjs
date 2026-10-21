// Export d'un DPE calculé au format XML des DPE de l'ADEME (T-0068).
//
// CE QUE C'EST : le logement (caractéristiques, enveloppe, ventilation, installations, sorties de calcul) dans la structure des fichiers que l'observatoire
// DPE-audit de l'ADEME publie (version 2.6), pour être relu par un autre outil (Open3CL, tableur, script) ou comparé à un DPE réel.
// CE QUE CE N'EST PAS : un DPE officiel. Le XSD de l'ADEME n'est pas publié en accès libre ; la structure et l'ordre des éléments viennent d'un relevé
// de 402 vrais DPE (`src/schema_xml_ademe.json`, généré par `tools/generer_schema_xml.mjs`). Les sections propres au diagnostiqueur (identité,
// certification, géolocalisation, fiches techniques et justificatifs, gestes d'entretien, travaux) ne sont pas générées : le fichier n'est pas déposable
// à l'observatoire (dépôt réservé aux diagnostiqueurs certifiés avec un logiciel agréé) et porte la mention ESTIMATION dans `numero_dpe` et `statut`.
import SCHEMA from './schema_xml_ademe.json' with { type: 'json' };
import PAQUET from '../package.json' with { type: 'json' };
import { dateLocale } from './horloge.mjs';

export const MENTION = 'ESTIMATION';
const INTERNES = new Set(['donnee_utilisateur']); // blocs de saisie propres au moteur Open3CL, absents des fichiers de l'ADEME

const echappe = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Garde les seuls éléments connus des DPE réels, convertit booléens (1 / 0) et retire les valeurs absentes ; ordonne les enfants comme dans les DPE réels. */
export function normaliser(valeur, chemin = 'dpe') {
  if (Array.isArray(valeur)) return valeur.map((v) => normaliser(v, chemin)).filter((v) => v !== undefined);
  if (valeur && typeof valeur === 'object') {
    const ordre = SCHEMA.ordre[chemin] ?? [];
    const rang = (k) => {
      const i = ordre.indexOf(k);
      return i < 0 ? ordre.length : i;
    };
    const sortie = {};
    for (const k of Object.keys(valeur).sort((a, b) => rang(a) - rang(b))) {
      if (INTERNES.has(k) || k.startsWith('@_') || !(`${chemin}.${k}` in SCHEMA.frequence)) continue;
      const v = normaliser(valeur[k], `${chemin}.${k}`);
      if (v !== undefined && !(Array.isArray(v) && !v.length)) sortie[k] = v;
    }
    return Object.keys(sortie).length ? sortie : undefined;
  }
  if (valeur === undefined || valeur === null) return undefined;
  if (typeof valeur === 'number') return Number.isFinite(valeur) ? valeur : undefined;
  if (typeof valeur === 'boolean') return valeur ? 1 : 0;
  return valeur;
}

function serialiser(nom, valeur, niveau) {
  const pad = '  '.repeat(niveau);
  if (Array.isArray(valeur)) return valeur.map((v) => serialiser(nom, v, niveau)).join('');
  if (valeur && typeof valeur === 'object') {
    const interieur = Object.entries(valeur)
      .map(([k, v]) => serialiser(k, v, niveau + 1))
      .join('');
    return `${pad}<${nom}>\n${interieur}${pad}</${nom}>\n`;
  }
  return `${pad}<${nom}>${echappe(valeur)}</${nom}>\n`;
}

/**
 * Les DPE réels portent toujours certaines collections, vides quand il n'y a rien à décrire (espaces tampons solarisés, climatisation, justificatifs…) ;
 * le moteur relit l'élément et échoue s'il manque. On ajoute donc, sous un parent présent, les collections qu'au moins `seuil` des DPE réels contiennent.
 */
function completerCollections(objet, seuil = 0.9) {
  const chemins = Object.entries(SCHEMA.frequence)
    .filter(([c, f]) => f >= seuil && c.endsWith('_collection'))
    .map(([c]) => c)
    .sort((a, b) => a.split('.').length - b.split('.').length);
  for (const chemin of chemins) {
    const morceaux = chemin.split('.').slice(1);
    const nom = morceaux.pop();
    let parent = objet;
    for (const m of morceaux) parent = parent && typeof parent === 'object' && !Array.isArray(parent) ? parent[m] : undefined;
    if (parent && typeof parent === 'object' && !Array.isArray(parent) && !(nom in parent)) parent[nom] = '';
  }
  return objet;
}

/**
 * Identifiants `reference` que les DPE réels donnent à chaque paroi, ponts, installation, émetteur et générateur (les ponts et les générateurs s'y réfèrent).
 * Ceux que le moteur ou le constructeur n'ont pas posés sont créés (PT_1, installation_chauffage_1…), et un pont thermique saisi par table vaut 100 % de sa valeur.
 */
function ajouterReferences(o, chemin, compteurs) {
  if (Array.isArray(o)) {
    o.forEach((x) => ajouterReferences(x, chemin, compteurs));
    return;
  }
  if (!o || typeof o !== 'object') return;
  const nom = chemin.split('.').at(-1);
  const de = o.donnee_entree;
  if (de && typeof de === 'object' && !Array.isArray(de)) {
    if (SCHEMA.frequence[`${chemin}.donnee_entree.reference`] >= 0.9 && de.reference === undefined) {
      compteurs[nom] = (compteurs[nom] ?? 0) + 1;
      de.reference = nom === 'pont_thermique' ? `PT_${compteurs[nom]}` : `${nom}_${compteurs[nom]}`;
    }
    if (nom === 'pont_thermique' && de.pourcentage_valeur_pont_thermique === undefined) de.pourcentage_valeur_pont_thermique = 1;
  }
  for (const [k, v] of Object.entries(o)) ajouterReferences(v, `${chemin}.${k}`, compteurs);
}

/** Éléments présents dans au moins `seuil` des DPE réels et absents de l'objet (regroupés par section de premier ou deuxième niveau). */
export function elementsManquants(objet, seuil = 0.9) {
  const present = new Set();
  const parcours = (o, c) => {
    if (Array.isArray(o)) return o.forEach((x) => parcours(x, c));
    present.add(c);
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) parcours(v, `${c}.${k}`);
  };
  parcours(objet, 'dpe');
  const manquants = Object.entries(SCHEMA.frequence).filter(([c, f]) => f >= seuil && !present.has(c) && c !== 'dpe');
  const sections = {};
  for (const [c] of manquants) {
    const s = c.split('.').slice(1, 3).join('.');
    sections[s] = (sections[s] ?? 0) + 1;
  }
  return sections;
}

/**
 * @param {object} calcule  DPE calculé (`compute(...).dpe`, sortie de `calcul_3cl`)
 * @param {{ date?: string, codePostal?: string, horodatage?: string }} [opts]
 * @returns {{ xml: string, objet: object, absents: Record<string, number> }}
 */
export function exporterXml(calcule, { date = dateLocale(), codePostal, horodatage } = {}) {
  const logement = structuredClone(calcule.logement);
  ajouterReferences(logement, 'dpe.logement', {});
  const objet = {
    numero_dpe: MENTION,
    statut: MENTION,
    administratif: {
      reference_interne_projet: `${MENTION}-${date}`,
      enum_version_id: SCHEMA.version,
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
  const complet = normaliser(completerCollections(normaliser(objet, 'dpe')), 'dpe');
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    `<!-- ${MENTION} NON OFFICIELLE générée par Estimateur DPE Maison : format des DPE de l'ADEME, sans valeur légale, non déposable à l'observatoire. -->\n` +
    `<dpe xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="2">\n` +
    Object.entries(complet)
      .map(([k, v]) => serialiser(k, v, 1))
      .join('') +
    '</dpe>\n';
  return { xml, objet: complet, absents: elementsManquants(complet) };
}
