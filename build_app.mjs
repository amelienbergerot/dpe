// Assemble app/app.html + bundle du moteur -> dist/estimateur-dpe.html (fichier unique)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
execSync(`npx esbuild src/engine-entry.mjs --bundle --platform=browser --format=iife --global-name=Open3CL --minify --define:import.meta.url='"file:///open3cl/engine.js"' --outfile=dist/engine.bundle.js`, { stdio: 'inherit' });
const bundle = readFileSync('dist/engine.bundle.js', 'utf8').replace(/<\/script/gi, '<\\/script');
// chiffres de validation du pied de page : lus dans les fichiers de validation versionnés (jamais écrits à la main)
const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const xml = lire('validation/baseline.json'), ademe = lire('validation/ademe_hors_echantillon.json');
const fr = (x) => String(x).replace('.', ',');
const pct = (n, d) => Math.round((100 * n) / d);
const jetons = {
  // variante C : entrées limitées à ce que le formulaire peut produire (précision de l'interface) ; variante A : toutes les entrées du DPE d'origine
  XML_N: xml.resume.C.n, XML_TOTAL: xml.total, XML_EP10: xml.resume.C.ep10, XML_CL: xml.resume.C.memeClasse, XML_UNE: xml.resume.C.uneClasse,
  XML_BIAIS: (xml.resume.C.biaisMedianPct > 0 ? '+' : '') + fr(xml.resume.C.biaisMedianPct.toFixed(1)).replace('-', '−'),
  XML_A_EP10: xml.resume.A.ep10,
  ADEME_N: ademe.resume.convertibles, ADEME_CL: pct(ademe.resume.memeClasse, ademe.resume.convertibles), ADEME_UNE: pct(ademe.resume.uneClasse, ademe.resume.convertibles),
  ADEME_EP20: pct(ademe.resume.ep20, ademe.resume.convertibles), ADEME_BIAIS: fr(ademe.resume.biaisMedianPct.toFixed(1)).replace('-', '−'), MOTEUR: ademe.moteur
};
let page = readFileSync('app/app.html', 'utf8').replace('/*__BUNDLE__*/', () => bundle);
page = page.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, k) => { if (!(k in jetons)) throw new Error('jeton inconnu : ' + m); return String(jetons[k]); });
const html = page;
writeFileSync('dist/estimateur-dpe.html', html);
console.log('dist/estimateur-dpe.html', (html.length / 1e6).toFixed(2), 'Mo');
