// Range les XML téléchargés à la main (T-0064) : évite les erreurs de nom ou de dossier.
//   node tools/ranger_telechargements.mjs [dossier=~/Downloads]
// Lit chaque .xml du dossier, relève le numéro de DPE dans le fichier (balise numero_dpe, pas le nom du fichier),
// copie dans dpe_reels/xml_ademe/<numéro>.xml ceux qui sont des DPE de maison de la liste A_TELECHARGER.txt, puis dit ce qu'il reste à télécharger.
// Aucun accès réseau : le script ne touche que des fichiers locaux.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const source = process.argv[2] ?? path.join(os.homedir(), 'Downloads');
const cible = 'dpe_reels/xml_ademe';
const liste = fs
  .readFileSync(path.join(cible, 'A_TELECHARGER.txt'), 'utf8')
  .split('\n')
  .filter((l) => l && !l.startsWith('#'))
  .map((l) => l.split('|')[0].trim());

const rangés = [];
const ignorés = [];
for (const f of fs.readdirSync(source).filter((x) => x.toLowerCase().endsWith('.xml'))) {
  const texte = fs.readFileSync(path.join(source, f), 'utf8');
  const numero = texte.match(/<numero_dpe>\s*([^<\s]+)\s*<\/numero_dpe>/)?.[1];
  if (!numero) continue; // pas un DPE
  if (!liste.includes(numero)) {
    ignorés.push(`${f} (${numero} : pas dans la liste)`);
    continue;
  }
  if (!texte.includes('<logement>')) {
    ignorés.push(`${f} (${numero} : pas un DPE de logement)`);
    continue;
  }
  fs.copyFileSync(path.join(source, f), path.join(cible, `${numero}.xml`));
  rangés.push(numero);
}
const présents = new Set(
  fs
    .readdirSync(cible)
    .filter((f) => f.endsWith('.xml'))
    .map((f) => f.replace(/\.xml$/, ''))
);
const manquants = liste.filter((n) => !présents.has(n));
console.log(`${rangés.length} XML rangés dans ${cible}/ ; ${présents.size}/${liste.length} de la liste présents.`);
if (ignorés.length) console.log(`Ignorés :\n  ${ignorés.join('\n  ')}`);
if (manquants.length) console.log(`Encore à télécharger (${manquants.length}) :\n  ${manquants.join('\n  ')}`);
