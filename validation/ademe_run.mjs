// Le mode simple retrouve-t-il les DPE réels de l'open data ADEME ?
//   node validation/ademe_run.mjs [fichier.jsonl] [--json=sortie.json]
// Chaque ligne (maison, DPE 3CL 2021 de 2026) est convertie en réponses simples (ademe.mjs), calculée, puis comparée à
// l'EP (conso_5_usages_par_m2_ep) et à l'étiquette (etiquette_dpe) de l'ADEME. Fourchette : isolation des murs et de la toiture
// prises entre les candidats compatibles avec la qualité ADEME.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { evaluer, resumer, formater } from './ademe_lib.mjs';

const dossier = 'dpe_reels/ademe_opendata';
const fichier =
  process.argv.find((a) => a.endsWith('.jsonl')) ??
  join(
    dossier,
    readdirSync(dossier)
      .filter((f) => f.endsWith('.jsonl'))
      .sort()
      .at(-1)
  );
const sortie = process.argv.find((a) => a.startsWith('--json='))?.slice(7);
const lignes = readFileSync(fichier, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
const res = await evaluer(lignes);
const r = resumer(lignes.length, res);
console.log(formater(r, fichier));
if (sortie) writeFileSync(sortie, JSON.stringify({ resume: r, detail: res.items }, null, 1) + '\n');
