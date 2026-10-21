// Échantillon étendu de maisons de l'open data ADEME, pour analyser le mode simple sur beaucoup plus de DPE (T-0064).
//   node tools/ademe_extension.mjs [n=5000] [ignorer=2000] [fichier=refs/ademe_extension.jsonl]
// Prend les lignes `ignorer` à `ignorer + n` de l'ordre aléatoire stable de l'API (`sort=_rand`) : les 2000 premières servent à la calibration (200) et au
// jeu hors calibration (1000-1999) : aucun recouvrement. Écrit le JSONL minimisé (voir tools/minimiser_ademe.mjs) et la liste des numéros
// dans validation/ademe_extension_ids.json (l'ordre `_rand` change quand de nouveaux DPE arrivent : le rejeu se fait par numéros, `tools/fetch_ademe_ids.mjs`).
import fs from 'node:fs';
import path from 'node:path';
import { minimiser } from './minimiser_ademe.mjs';

const n = Number(process.argv[2] ?? 5000);
const ignorer = Number(process.argv[3] ?? 2000);
const sortie = process.argv[4] ?? 'refs/ademe_extension.jsonl';
const BASE = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
const qs = 'type_batiment:"maison" AND modele_dpe:"DPE 3CL 2021 méthode logement" AND date_etablissement_dpe:[2026-01-01 TO *]';

const lignes = [];
let url = `${BASE}?size=1000&sort=_rand&qs=${encodeURIComponent(qs)}&select=*`;
while (url && lignes.length < ignorer + n) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const page = await res.json();
  lignes.push(...page.results);
  url = page.next;
  process.stderr.write(`\r${lignes.length} lignes`);
}
process.stderr.write('\n');
const retenues = lignes.slice(ignorer, ignorer + n).map(minimiser);
fs.mkdirSync(path.dirname(sortie), { recursive: true });
fs.writeFileSync(sortie, retenues.map((l) => JSON.stringify(l)).join('\n') + '\n');
const ids = retenues.map((l) => l.numero_dpe);
fs.writeFileSync(
  'validation/ademe_extension_ids.json',
  JSON.stringify({
    description: `Échantillon étendu (T-0064) : ${ids.length} maisons de l'open data ADEME, lignes ${ignorer} à ${ignorer + n - 1} de l'ordre sort=_rand au ${new Date().toISOString().slice(0, 10)}, sans recouvrement avec la calibration (0-199) ni le jeu hors calibration (1000-1999).`,
    date: new Date().toISOString().slice(0, 10),
    ids
  }) + '\n'
);
console.log(`${retenues.length} maisons -> ${sortie} ; numéros -> validation/ademe_extension_ids.json`);
