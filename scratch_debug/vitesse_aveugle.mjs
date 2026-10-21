// T-0067 : temps de calcul de l'évaluation « je ne sais pas » (centre + fourchette automatique) par maison.
import fs from 'node:fs';
import { evaluerAveugle } from '../validation/ademe_lib.mjs';
const lignes = fs.readFileSync('refs/ademe_gros.jsonl', 'utf8').trim().split('\n').slice(0, 200).map((l) => JSON.parse(l));
const t = Date.now();
const r = await evaluerAveugle(lignes);
console.log(`${lignes.length} maisons en ${((Date.now() - t) / 1000).toFixed(1)} s`, JSON.stringify(r));
