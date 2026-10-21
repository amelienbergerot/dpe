// Rejoue le mode simple sur l'échantillon hors calibration (1000 maisons ADEME désignées par `ademe_hors_echantillon_ids.json`)
// et compare au résultat publié (`ademe_hors_echantillon.json`, affiché dans le pied de page de l'interface). Nécessite le réseau (open data ADEME).
//   npm run validate:hors-echantillon         # récupère les DPE (si refs/ademe_hors_echantillon.jsonl est absent), calcule, compare
//   npm run validate:hors-echantillon -- --update   # met à jour le résultat publié (à commiter avec le ticket qui l'explique)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { evaluer, evaluerAveugle, resumer, formater } from './ademe_lib.mjs';
import { compareAdeme } from './compare.mjs';

const FICHIER_DPE = 'refs/ademe_hors_echantillon.jsonl';
const PUBLIE = 'validation/ademe_hors_echantillon.json';
if (!existsSync(FICHIER_DPE))
  execFileSync(process.execPath, ['tools/fetch_ademe_ids.mjs', 'validation/ademe_hors_echantillon_ids.json', FICHIER_DPE], { stdio: 'inherit' });

const lignes = readFileSync(FICHIER_DPE, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
const r = resumer(lignes.length, await evaluer(lignes));
console.log(formater(r, 'Hors échantillon (rejeu par identifiants)'));
const aveugle = await evaluerAveugle(lignes);
console.log(
  `Réponses « je ne sais pas » partout (${aveugle.convertibles} maisons) : ±20 % ${aveugle.ep20} | même étiquette ${aveugle.memeClasse} | à une étiquette près ${aveugle.uneClasse} ; fourchette automatique : valeur ADEME dedans ${aveugle.couverture[0]} (marge ±10 % : ${aveugle.couverture[1]}, ±20 % : ${aveugle.couverture[2]}), largeur médiane ${aveugle.largeurMedianePct} %`
);
const publie = JSON.parse(readFileSync(PUBLIE, 'utf8'));
if (process.argv.includes('--update')) {
  publie.resume = {
    lignes: r.lignes,
    convertibles: r.convertibles,
    ep10: r.ep10,
    ep20: r.ep20,
    memeClasse: r.memeClasse,
    uneClasse: r.uneClasse,
    memeGes: r.memeGes,
    biaisMedianPct: r.biaisMedianPct,
    couverture: r.couverture
  };
  publie.aveugle = aveugle;
  writeFileSync(PUBLIE, JSON.stringify(publie, null, 1) + '\n');
  console.log('Résultat publié mis à jour :', PUBLIE);
} else {
  const res = compareAdeme(publie.resume, r);
  const pa = publie.aveugle;
  if (pa) {
    if (aveugle.convertibles < pa.convertibles - 2) res.echecs.push(`réponses « je ne sais pas » : convertibles ${aveugle.convertibles} < ${pa.convertibles}`);
    if (aveugle.uneClasse < pa.uneClasse - 3) res.echecs.push(`réponses « je ne sais pas » : à une étiquette près ${aveugle.uneClasse} < ${pa.uneClasse}`);
    if (aveugle.couverture[0] < pa.couverture[0] - 4) res.echecs.push(`fourchette automatique : couverture ${aveugle.couverture[0]} < ${pa.couverture[0]}`);
    res.ok = res.echecs.length === 0;
  }
  for (const i of res.infos) console.log('  ·', i);
  if (!res.ok) {
    console.error('\nÉCART avec le résultat publié :');
    for (const e of res.echecs) console.error('  ✖', e);
    process.exit(1);
  }
  console.log('\nHors échantillon : conforme au résultat publié.');
}
