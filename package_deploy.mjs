// Génère l'archive à déployer en production : releases/estimateur-dpe-<version>-<date>.zip
//   node package_deploy.mjs               # tests + build + archive
//   node package_deploy.mjs --skip-tests  # sans lancer npm test (déconseillé)
// Contenu : estimateur-dpe/index.html (application autonome, moteur inclus), LISEZMOI.txt, SHA256SUMS.txt
// Déploiement : dézipper et copier le dossier estimateur-dpe/ dans le répertoire web (ex. https://site/estimateur-dpe/).
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createZip } from './tools/zip.mjs';

const run = (cmd) => execSync(cmd, { stdio: 'inherit' });
const out = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

if (!process.argv.includes('--skip-tests')) run('npm test');
run('node build_app.mjs');

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const moteur = JSON.parse(readFileSync('node_modules/@open3cl/engine/package.json', 'utf8')).version;
const date = new Date().toISOString().slice(0, 10);
let commit = 'inconnu';
let sale = '';
try {
  commit = out('git rev-parse --short HEAD');
  if (out('git status --porcelain -- src app validation build_app.mjs package.json package-lock.json')) sale = ' (modifications non commitées)';
} catch {
  /* hors dépôt git */
}

const html = readFileSync('dist/estimateur-dpe.html');
const lisezmoi = `Estimateur DPE Maison — version ${pkg.version}
Construit le ${date} — commit ${commit}${sale}
Moteur : @open3cl/engine ${moteur} (méthode 3CL-DPE 2021)

Application web autonome : un seul fichier HTML (aucun serveur applicatif, aucune base de données).
Le calcul et les données saisies restent dans le navigateur de l'utilisateur. La page ne charge
aucune ressource externe (polices intégrées, licence SIL OFL 1.1 : voir LICENCES-POLICES.txt) et
déclare une politique de sécurité de contenu (balise meta) qui interdit tout chargement externe.

Déploiement :
  1. Dézipper l'archive.
  2. Copier le dossier estimateur-dpe/ dans le répertoire web du site.
  3. Ouvrir https://<votre-site>/estimateur-dpe/ (le serveur doit servir index.html pour un dossier).
Vérification : sha256sum -c SHA256SUMS.txt (index.html seul ; LISEZMOI.txt change à chaque build).

En-têtes HTTP recommandés pour l'hébergement (facultatifs, la page fonctionne sans) :
  Content-Type: text/html; charset=utf-8      (le charset est aussi déclaré dans la page)
  Content-Encoding: gzip ou br                 (le fichier fait ≈ 2,7 Mo ; ≈ 0,7 Mo compressé)
  Cache-Control: no-cache                      (revalidation par ETag : une nouvelle version est vue tout de suite)
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Content-Security-Policy: frame-ancestors 'none'   (seul ce volet doit venir d'un en-tête ; le reste est dans la page)

Estimation indicative, sans valeur légale.
`;
const licencesPolices = readFileSync('app/fonts/LICENCES.txt');
const sums = `${sha256(html)}  index.html\n${sha256(Buffer.from(lisezmoi))}  LISEZMOI.txt\n${sha256(licencesPolices)}  LICENCES-POLICES.txt\n`;

const racine = 'estimateur-dpe';
const zip = createZip([
  { name: `${racine}/index.html`, data: html },
  { name: `${racine}/LISEZMOI.txt`, data: lisezmoi },
  { name: `${racine}/LICENCES-POLICES.txt`, data: licencesPolices },
  { name: `${racine}/SHA256SUMS.txt`, data: sums }
]);
mkdirSync('releases', { recursive: true });
const fichier = `releases/estimateur-dpe-${pkg.version}-${date}.zip`;
writeFileSync(fichier, zip);
console.log(`\nArchive : ${fichier} (${(zip.length / 1e6).toFixed(2)} Mo)\nindex.html sha256 ${sha256(html)}`);
