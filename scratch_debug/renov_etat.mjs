// Affiche l'état builder d'un DPE XML et son résultat (EP, étiquette) : base des scénarios de rénovation.
//   node scratch_debug/renov_etat.mjs fichier.xml
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';
import { compute } from '../src/compute.mjs';

const d = xmlParser.parse(readFileSync(process.argv[2], 'utf8')).dpe;
const { st } = dpeToState(d);
console.log(JSON.stringify(st, null, 1).replace(/\n\s+/g, ' '));
const r = compute(st, { date: '2026-10-26' }).result;
console.log(JSON.stringify(r).slice(0, 800));
