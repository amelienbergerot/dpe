// Génère le script à coller dans la console du navigateur pour télécharger, en douceur, les XML de dpe_reels/xml_ademe/A_TELECHARGER.txt (T-0064).
//   node tools/generer_script_navigateur.mjs   ->   dpe_reels/xml_ademe/telecharger_console.js
// Le script tourne dans l'onglet de l'observatoire (même origine, mêmes cookies : l'utilisateur franchit lui-même les défis) :
//  - un numéro à la fois, délai aléatoire de 20 à 40 s entre deux téléchargements, limite de 40 par session ;
//  - dès qu'une réponse ressemble à un défi anti-bot (403, 429, page HTML) : pause, aucune insistance rapide (nouvel essai toutes les 30 s)
//    pendant que l'utilisateur résout le défi dans un autre onglet du même site ;
//  - arrêt immédiat : window.__dpe.stop = true. Aucune requête hors de /pub/dpe/<numéro>/xml.
import fs from 'node:fs';

const dossier = 'dpe_reels/xml_ademe';
const deja = new Set(
  fs
    .readdirSync(dossier)
    .filter((f) => f.endsWith('.xml'))
    .map((f) => f.replace(/\.xml$/, ''))
);
const numeros = fs
  .readFileSync(`${dossier}/A_TELECHARGER.txt`, 'utf8')
  .split('\n')
  .filter((l) => l && !l.startsWith('#'))
  .map((l) => l.split('|')[0].trim())
  .filter((n) => !deja.has(n));

const script = `// À coller dans la console (F12) d'un onglet ouvert sur https://observatoire-dpe-audit.ademe.fr (défi Cloudflare déjà passé).
// Arrêt : window.__dpe.stop = true
(async () => {
  const NUMEROS = ${JSON.stringify(numeros)};
  const LIMITE = 40;
  const attente = (ms) => new Promise((r) => setTimeout(r, ms));
  const etat = (window.__dpe = { stop: false, faits: [], echecs: [] });
  if (location.origin !== 'https://observatoire-dpe-audit.ademe.fr') return console.error('Ouvrez d’abord l’observatoire (même origine).');
  const enregistrer = (nom, texte) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texte], { type: 'application/xml' }));
    a.download = nom;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  for (const n of NUMEROS.slice(0, LIMITE)) {
    if (etat.stop) break;
    for (;;) {
      if (etat.stop) break;
      let res, texte;
      try {
        res = await fetch('/pub/dpe/' + n + '/xml', { credentials: 'include' });
        texte = await res.text();
      } catch (e) {
        console.warn(n, 'erreur réseau', e.message);
        await attente(30000);
        continue;
      }
      const defi = res.status === 403 || res.status === 429 || res.status === 503 || /just a moment|cf-challenge|captcha/i.test(texte.slice(0, 3000));
      if (defi) {
        console.warn(n, 'défi anti-bot ou limitation (HTTP ' + res.status + ') : résolvez-le dans un autre onglet du site ; nouvel essai dans 30 s (arrêt : window.__dpe.stop = true).');
        await attente(30000);
        continue;
      }
      if (res.status === 404 || !texte.includes('<numero_dpe>')) {
        console.warn(n, 'pas de XML (HTTP ' + res.status + ') : ignoré');
        etat.echecs.push(n);
      } else {
        enregistrer(n + '.xml', texte);
        etat.faits.push(n);
        console.log(n, 'téléchargé (' + etat.faits.length + '/' + Math.min(LIMITE, NUMEROS.length) + ')');
      }
      break;
    }
    if (!etat.stop) await attente(20000 + Math.random() * 20000);
  }
  console.log('Terminé : ' + etat.faits.length + ' téléchargés, ' + etat.echecs.length + ' ignorés. Rangez-les : node tools/ranger_telechargements.mjs');
})();
`;
fs.writeFileSync(`${dossier}/telecharger_console.js`, script);
console.log(`${numeros.length} numéros restants -> ${dossier}/telecharger_console.js`);
