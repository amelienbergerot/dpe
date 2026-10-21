// Liste de numéros de DPE variés à télécharger à la main sur l'observatoire ADEME (T-0064).
//   node tools/choisir_dpe_a_telecharger.mjs [n=40] [fichier.jsonl=refs/ademe_extension.jsonl]
// Tire des maisons de l'échantillon ADEME en couvrant énergie x étiquette (fioul, bois, PAC, gaz, électricité ; A à G) ; seules les
// maisons que le mode avancé sait rejouer (une installation, un générateur, eau chaude simple) sont proposées.
// Écrit dpe_reels/xml_ademe/A_TELECHARGER.txt (numéro, énergie, étiquette, période) ; les XML sont à déposer dans le même dossier.
import fs from 'node:fs';

const n = Number(process.argv[2] ?? 40);
const fichier = process.argv[3] ?? 'refs/ademe_extension.jsonl';
const lignes = fs
  .readFileSync(fichier, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l))
  .filter((l) => !l.type_generateur_n1_installation_n2 && !l.type_generateur_n2_installation_n1 && !l.type_generateur_n2_ecs_n1)
  .filter((l) => !fs.existsSync(`dpe_reels/xml_ademe/${l.numero_dpe}.xml`)); // déjà téléchargés

const groupe = (l) => {
  const e = String(l.type_energie_principale_chauffage ?? '');
  const g = String(l.type_generateur_chauffage_principal ?? '');
  const famille = /Fioul/i.test(e)
    ? 'fioul'
    : /Bois/i.test(e)
      ? 'bois'
      : /PAC/i.test(g)
        ? 'PAC'
        : /Gaz/i.test(e)
          ? 'gaz'
          : /Électricité/i.test(e)
            ? 'élec'
            : 'autre';
  return `${famille} ${l.etiquette_dpe}`;
};
const parGroupe = new Map();
for (const l of lignes) (parGroupe.get(groupe(l)) ?? parGroupe.set(groupe(l), []).get(groupe(l))).push(l);

// tirage en tourniquet sur les groupes : on prend une maison par groupe à chaque tour jusqu'à n
const cles = [...parGroupe.keys()].filter((k) => !k.startsWith('autre')).sort();
const choisies = [];
for (let tour = 0; choisies.length < n && tour < 50; tour++) {
  for (const k of cles) {
    const l = parGroupe.get(k)[tour];
    if (l && choisies.length < n) choisies.push({ k, l });
  }
}
fs.mkdirSync('dpe_reels/xml_ademe', { recursive: true });
const texte = [
  '# DPE à télécharger sur https://observatoire-dpe-audit.ademe.fr (recherche par numéro, bouton de téléchargement du XML).',
  '# Enregistrer chaque XML dans ce dossier, nommé <numéro>.xml. Colonnes : numéro | groupe | période | surface habitable',
  ...choisies.map(({ k, l }) => `${l.numero_dpe} | ${k} | ${l.periode_construction} | ${l.surface_habitable_logement} m²`)
].join('\n');
fs.writeFileSync('dpe_reels/xml_ademe/A_TELECHARGER.txt', texte + '\n');
console.log(`${choisies.length} numéros -> dpe_reels/xml_ademe/A_TELECHARGER.txt (${cles.length} groupes)`);
