// Calcule un export JSON de l'application (argument) et liste les ponts thermiques par mur : vérifie qu'un mur donnant sur un local non chauffé en a.
import { readFileSync } from 'node:fs';
import { parseState } from '../src/persist.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { deperditionsParElement } from '../src/deperditions.mjs';
const S = parseState(readFileSync(process.argv[2], 'utf8'));
const c = compute(toEngine(S), { date: '2026-10-20' });
const dep = deperditionsParElement(c.dpe);
const pt = dep.elements.find((e) => e.id === 'ponts');
console.log(`EP ${c.result.energie.kwhEpM2} kWh/m²/an (${c.result.energie.classe}) ; ponts thermiques ${pt.wk.toFixed(1)} W/K`);
for (const p of pt.detail) console.log(`  ${p.nom.padEnd(40)} ${p.longueur.toFixed(2).padStart(6)} m  k ${p.k.toFixed(2)}  ${p.wk.toFixed(1)} W/K`);
