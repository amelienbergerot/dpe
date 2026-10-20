// Télécharge un échantillon aléatoire de DPE de maisons depuis l'open data ADEME (dpe03existant, Licence Ouverte 2.0).
// Usage : node fetch_ademe_opendata.mjs [n=200] [depuis=2026-01-01]
// Sortie : dpe_reels/ademe_opendata/maisons_<depuis>_<n>.jsonl (une ligne = un DPE, champs tabulaires ADEME)
import fs from 'node:fs';
import path from 'node:path';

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
// Minimisation : on retire les champs qui identifient précisément le logement (adresse, coordonnées) ;
// code postal et INSEE restent pour la zone climatique.
const PRIVE = /adresse|nom_rue|numero_voie|coordonnee|nom_residence|identifiant_ban|^id_rnb|numero_(rpls|immatriculation)/;
const propre = r => Object.fromEntries(Object.entries(r).filter(([k]) => !PRIVE.test(k)));
const kept = rows.slice(0, n);
const out = path.join(outDir, `maisons_${depuis}_${kept.length}.jsonl`);
fs.writeFileSync(out, kept.map(r => JSON.stringify(propre(r))).join('\n') + '\n');
console.log(`${kept.length} DPE -> ${out}`);
