// Récupère une fois pour toutes les polices de l'interface (sous-ensemble « latin », suffisant pour le français) depuis Google Fonts
// et les enregistre dans app/fonts/ : elles sont ensuite intégrées au fichier HTML par build_app.mjs (aucune requête externe à l'ouverture de la page).
//   node tools/fetch_fonts.mjs
// Polices : Bricolage Grotesque (titres), IBM Plex Sans (texte), IBM Plex Mono (chiffres), toutes sous licence SIL Open Font License 1.1.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// `curl` plutôt que fetch / https de Node : les connexions Node vers fonts.googleapis.com sont réinitialisées sur certaines machines (constaté sous Windows)
const obtenir = (url, headers = {}) =>
  execFileSync('curl', ['--silent', '--show-error', '--fail', '--location', ...Object.entries(headers).flatMap(([k, v]) => ['-H', `${k}: ${v}`]), url], {
    maxBuffer: 20e6
  });

const CSS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'; // pour obtenir du woff2
const dossier = path.join(import.meta.dirname, '..', 'app', 'fonts');
fs.mkdirSync(dossier, { recursive: true });

const css = (await obtenir(CSS, { 'User-Agent': UA })).toString('utf8');
const blocs = [...css.matchAll(/\/\* ([\w-]+) \*\/\s*@font-face \{([^}]+)\}/g)].filter((m) => m[1] === 'latin');
const manifeste = [];
const telecharges = new Map();
for (const [, , corps] of blocs) {
  const prop = (n) => new RegExp(`${n}:\\s*([^;]+);`).exec(corps)?.[1].trim();
  const famille = prop('font-family').replace(/'/g, '');
  const poids = prop('font-weight');
  const url = /url\(([^)]+)\)/.exec(corps)[1];
  const stretch = prop('font-stretch');
  let fichier = telecharges.get(url);
  if (!fichier) {
    const octets = await obtenir(url);
    fichier = `${famille.toLowerCase().replace(/\s+/g, '-')}-${poids}.woff2`;
    if ([...telecharges.values()].includes(fichier)) fichier = fichier.replace('.woff2', '-bis.woff2');
    fs.writeFileSync(path.join(dossier, fichier), octets);
    telecharges.set(url, fichier);
  }
  manifeste.push({ famille, poids, fichier, plage: prop('unicode-range'), ...(stretch ? { stretch } : {}) });
}
fs.writeFileSync(path.join(dossier, 'polices.json'), JSON.stringify(manifeste, null, 1) + '\n');
console.log(`${manifeste.length} déclarations, ${telecharges.size} fichiers -> ${dossier}`);
