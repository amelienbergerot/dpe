// Assemble app/app.html + bundle du moteur + polices -> dist/estimateur-dpe.html (fichier unique, aucune requête externe à l'ouverture)
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
execSync(
  `npx esbuild src/engine-entry.mjs --bundle --platform=browser --format=iife --global-name=Open3CL --minify --define:import.meta.url='"file:///open3cl/engine.js"' --outfile=dist/engine.bundle.js`,
  { stdio: 'inherit' }
);
const bundle = readFileSync('dist/engine.bundle.js', 'utf8').replace(/<\/script/gi, '<\\/script');

// chiffres de validation du pied de page : lus dans les fichiers de validation versionnés (jamais écrits à la main)
const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const xml = lire('validation/baseline.json'),
  ademe = lire('validation/ademe_hors_echantillon.json');
const fr = (x) => String(x).replace('.', ',');
const pct = (n, d) => Math.round((100 * n) / d);
const jetons = {
  // variante C : entrées limitées à ce que le formulaire peut produire (précision de l'interface) ; variante A : toutes les entrées du DPE d'origine
  XML_N: xml.resume.C.n,
  XML_TOTAL: xml.total,
  XML_EP10: xml.resume.C.ep10,
  XML_CL: xml.resume.C.memeClasse,
  XML_UNE: xml.resume.C.uneClasse,
  XML_BIAIS: (xml.resume.C.biaisMedianPct > 0 ? '+' : '') + fr(xml.resume.C.biaisMedianPct.toFixed(1)).replace('-', '−'),
  XML_A_EP10: xml.resume.A.ep10,
  XML_C_EP5: xml.resume.C.ep5,
  XML_D_EP10: xml.resume.D.ep10,
  XML_D_EP5: xml.resume.D.ep5,
  ADEME_N: ademe.resume.convertibles,
  ADEME_CL: pct(ademe.resume.memeClasse, ademe.resume.convertibles),
  ADEME_UNE: pct(ademe.resume.uneClasse, ademe.resume.convertibles),
  ADEME_EP20: pct(ademe.resume.ep20, ademe.resume.convertibles),
  ADEME_BIAIS: fr(ademe.resume.biaisMedianPct.toFixed(1)).replace('-', '−'),
  AVEUGLE_CL: pct(ademe.aveugle.memeClasse, ademe.aveugle.convertibles),
  AVEUGLE_UNE: pct(ademe.aveugle.uneClasse, ademe.aveugle.convertibles),
  AVEUGLE_COUV: pct(ademe.aveugle.couverture[0], ademe.aveugle.convertibles),
  AVEUGLE_COUV10: pct(ademe.aveugle.couverture[1], ademe.aveugle.convertibles),
  MOTEUR: ademe.moteur
};

// polices : app/fonts/*.woff2 (tools/fetch_fonts.mjs, licence SIL OFL 1.1) intégrées en data: URI
const polices = lire('app/fonts/polices.json');
const cssPolices = polices
  .map((p) => {
    const donnees = readFileSync(`app/fonts/${p.fichier}`).toString('base64');
    return `@font-face{font-family:'${p.famille}';font-style:normal;font-weight:${p.poids};${p.stretch ? `font-stretch:${p.stretch};` : ''}font-display:swap;src:url(data:font/woff2;base64,${donnees}) format('woff2');unicode-range:${p.plage}}`;
  })
  .join('\n');

let page = readFileSync('app/app.html', 'utf8')
  .replace('/*__POLICES__*/', () => cssPolices)
  .replace('/*__BUNDLE__*/', () => bundle);
page = page.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, k) => {
  if (!(k in jetons)) throw new Error('jeton inconnu : ' + m);
  return String(jetons[k]);
});

// politique de sécurité de contenu : aucun chargement externe, scripts limités aux deux scripts de la page (empreintes SHA-256 de leur texte, fins de ligne normalisées comme le fait l'analyseur HTML)
const empreintes = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
  (m) => `'sha256-${createHash('sha256').update(m[1].replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`
);
if (!empreintes.length) throw new Error('aucun script en ligne trouvé pour la politique de sécurité');
if (/<script\s[^>]*src=/i.test(page)) throw new Error('script externe interdit par la politique de sécurité');
// Le moteur Open3CL évalue par `eval` des critères de ses tables (« ≥ 150 », « Pn ≤ 70 ») : sans 'unsafe-eval' les calculs qui touchent ces lignes échouent.
// Le risque reste limité : les scripts en ligne sont verrouillés par empreinte, et les textes évalués viennent des tables du moteur, jamais de la saisie.
const utiliseEval = /[^\w.$]eval\(|new Function\(/.test(bundle);
const csp = `default-src 'none'; script-src ${empreintes.join(' ')}${utiliseEval ? " 'unsafe-eval'" : ''}; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'`;
page = page.replace('__CSP__', () => csp);

writeFileSync('dist/estimateur-dpe.html', page);
console.log('dist/estimateur-dpe.html', (page.length / 1e6).toFixed(2), 'Mo');
