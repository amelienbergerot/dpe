// Télécharge un échantillon aléatoire de DPE de maisons depuis l'open data ADEME (dpe03existant, Licence Ouverte 2.0).
// Usage : node fetch_ademe_opendata.mjs [n=200] [depuis=2026-01-01]
// Sortie : dpe_reels/ademe_opendata/maisons_<depuis>_<n>.jsonl (une ligne = un DPE, champs tabulaires ADEME)
import fs from 'node:fs';
import path from 'node:path';
import { minimiser } from './tools/minimiser_ademe.mjs';

const n = Number(process.argv[2] ?? 200);
const depuis = process.argv[3] ?? '2026-01-01';
const base = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
const outDir = path.join(import.meta.dirname, 'dpe_reels', 'ademe_opendata');
fs.mkdirSync(outDir, { recursive: true });

const qs = `type_batiment:"maison" AND modele_dpe:"DPE 3CL 2021 méthode logement" AND date_etablissement_dpe:[${depuis} TO *]`;
const rows = [];
let url = `${base}?size=${Math.min(n, 1000)}&sort=_rand&qs=${encodeURIComponent(qs)}&select=*`;
while (url && rows.length < n) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
  const page = await res.json();
  rows.push(...page.results);
  url = page.next;
}
// Minimisation (voir tools/minimiser_ademe.mjs) : champs techniques `_*` dont `_geopoint` (coordonnées GPS), adresse, commune en clair, identifiants de bâtiment ;
// code postal, INSEE et numero_dpe restent (zone climatique, reproductibilité).
const propre = minimiser;
const kept = rows.slice(0, n);
const out = path.join(outDir, `maisons_${depuis}_${kept.length}.jsonl`);
fs.writeFileSync(out, kept.map((r) => JSON.stringify(propre(r))).join('\n') + '\n');
console.log(`${kept.length} DPE -> ${out}`);
