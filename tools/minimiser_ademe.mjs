// Minimisation des données ADEME avant versionnement : retire tout ce qui permet de situer précisément un logement.
//   - tout champ technique de l'API (clés commençant par « _ » : `_geopoint` = coordonnées GPS, `_id`, `_i`, `_rand`, `_score`) ;
//   - adresse, voie, résidence, coordonnées, identifiants de bâtiment (BAN, RNB, RPLS, immatriculation), commune en clair, qualité du géocodage.
// Sont conservés : code postal, code INSEE, département et région (zone climatique) ; `numero_dpe` (identifiant public du registre ADEME, nécessaire pour
// rejouer l'échantillon et retrouver le XML de l'observatoire).
//   node tools/minimiser_ademe.mjs <fichier.jsonl>     # réécrit le fichier sans les champs retirés
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export const CHAMP_PRIVE =
  /^_|adresse|nom_rue|numero_voie|coordonnee|geopoint|nom_residence|nom_commune|identifiant_ban|id_rnb|numero_(rpls|immatriculation)|score_ban|statut_geocodage/;

export const minimiser = (ligne) => Object.fromEntries(Object.entries(ligne).filter(([k]) => !CHAMP_PRIVE.test(k)));

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url && process.argv[2]) {
  const f = process.argv[2];
  const lignes = fs
    .readFileSync(f, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
  const avant = new Set(lignes.flatMap((l) => Object.keys(l)));
  const propres = lignes.map(minimiser);
  fs.writeFileSync(f, propres.map((l) => JSON.stringify(l)).join('\n') + '\n');
  const apres = new Set(propres.flatMap((l) => Object.keys(l)));
  console.log(`${lignes.length} lignes ; ${avant.size - apres.size} clés retirées : ${[...avant].filter((k) => !apres.has(k)).join(', ')}`);
}
