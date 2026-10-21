// Déduit la structure des XML de DPE de l'ADEME à partir de vrais fichiers (T-0068) : chemins connus, fréquence, ordre des éléments enfants.
//   node tools/generer_schema_xml.mjs [dossier ...]      (défaut : dpe_reels/xml_ademe et refs/open3cl-engine/test/fixtures)
//   -> src/schema_xml_ademe.json
// Seuls les fichiers de la version VERSION_XML (défaut 2.6, la plus récente) servent de référence.
// Le schéma officiel (XSD) de l'ADEME n'est pas publié en accès libre : ce fichier n'en est PAS une copie, c'est un relevé de ce que contiennent
// les DPE réels (maisons, méthode 3CL). Il ne contient que des noms d'éléments (aucune donnée de logement).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';

const dossiers = process.argv.slice(2).length ? process.argv.slice(2) : ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures'];
const VERSION = process.env.VERSION_XML ?? '2.6';
const frequence = {}; // chemin -> nombre de fichiers où il apparaît
const rangs = {}; // chemin parent -> { enfant: [rangs observés] }
let n = 0;

const visiter = (o, chemin, vus) => {
  if (Array.isArray(o)) {
    for (const x of o) visiter(x, chemin, vus);
    return;
  }
  vus.add(chemin);
  if (!o || typeof o !== 'object') return;
  const cles = Object.keys(o).filter((k) => !k.startsWith('@_') && k !== '#text');
  cles.forEach((k, i) => {
    const r = (rangs[chemin] ??= {});
    (r[k] ??= []).push(i / Math.max(1, cles.length - 1));
  });
  for (const k of cles) visiter(o[k], `${chemin}.${k}`, vus);
};

for (const dossier of dossiers) {
  for (const f of readdirSync(dossier).filter((x) => x.endsWith('.xml'))) {
    const d = xmlParser.parse(readFileSync(`${dossier}/${f}`, 'utf8')).dpe;
    if (String(d?.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
    if (String(d.administratif?.enum_version_id) !== VERSION) continue;
    n++;
    const vus = new Set();
    visiter(d, 'dpe', vus);
    for (const c of vus) frequence[c] = (frequence[c] ?? 0) + 1;
  }
}
const mediane = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const ordre = {};
for (const [parent, enfants] of Object.entries(rangs)) ordre[parent] = Object.keys(enfants).sort((a, b) => mediane(enfants[a]) - mediane(enfants[b]));
const part = Object.fromEntries(Object.entries(frequence).map(([c, k]) => [c, Number((k / n).toFixed(3))]));
writeFileSync('src/schema_xml_ademe.json', JSON.stringify({ version: VERSION, fichiers: n, frequence: part, ordre }) + '\n');
console.log(`${n} DPE de maisons en version ${VERSION} ; ${Object.keys(part).length} chemins -> src/schema_xml_ademe.json`);
