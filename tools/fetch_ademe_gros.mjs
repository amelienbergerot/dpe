// Gros échantillon de maisons de l'open data ADEME (API publique data-fair, T-0067) pour calibrer la fourchette du mode simple.
//   node tools/fetch_ademe_gros.mjs [n=50000] [ignorer=7000] [fichier=refs/ademe_gros.jsonl]
// Ordre aléatoire stable de l'API (`sort=_rand`) : les lignes 0-6999 sont déjà utilisées (calibration 0-199, hors calibration 1000-1999,
// échantillon étendu 2000-6999) ; on prend les suivantes. Pagination par `next`, une page de 1000 lignes toutes les 700 ms (pas de rafale).
// Données minimisées (tools/minimiser_ademe.mjs) et limitées aux champs utiles au mode simple et à l'analyse ; reprise possible si le fichier existe.
import fs from 'node:fs';
import path from 'node:path';
import { minimiser } from './minimiser_ademe.mjs';

const n = Number(process.argv[2] ?? 50000);
const ignorer = Number(process.argv[3] ?? 7000);
const sortie = process.argv[4] ?? 'refs/ademe_gros.jsonl';
const BASE = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
const qs = 'type_batiment:"maison" AND modele_dpe:"DPE 3CL 2021 méthode logement" AND date_etablissement_dpe:[2026-01-01 TO *]';
const GARDER =
  /^(numero_dpe|periode_construction|classe_altitude|code_postal|code_departement|zone_climatique|type_batiment|type_energie|etiquette|conso_|ep_|emission_|surface|hauteur|nombre_niveau|qualite_isolation|isolation|type_generateur|type_ventilation|type_installation|production|deperdition|ubat|date_etablissement|usage_generateur|type_energie_generateur|besoin|apport)/;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const deja = fs.existsSync(sortie) ? fs.readFileSync(sortie, 'utf8').trim().split('\n').filter(Boolean).length : 0;
if (deja) console.log(`reprise : ${deja} lignes déjà présentes`);
fs.mkdirSync(path.dirname(sortie), { recursive: true });
const flux = fs.createWriteStream(sortie, { flags: 'a' });

let vu = 0;
let ecrit = deja;
let url = `${BASE}?size=1000&sort=_rand&qs=${encodeURIComponent(qs)}&select=*`;
while (url && ecrit < n) {
  let res;
  for (let essai = 1; essai <= 5; essai++) {
    res = await fetch(url);
    if (res.ok) break;
    console.warn(`\nHTTP ${res.status}, nouvel essai dans ${10 * essai} s`);
    await attendre(10000 * essai);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const page = await res.json();
  for (const ligne of page.results) {
    vu++;
    if (vu <= ignorer + deja) continue;
    if (ecrit >= n) break;
    const m = minimiser(ligne);
    flux.write(JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k]) => GARDER.test(k)))) + '\n');
    ecrit++;
  }
  process.stderr.write(`\r${ecrit}/${n} lignes écrites (${vu} parcourues)`);
  url = page.next;
  await attendre(700);
}
flux.end();
console.log(`\n${ecrit} maisons -> ${sortie}`);
