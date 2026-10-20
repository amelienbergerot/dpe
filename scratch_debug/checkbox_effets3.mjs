import { SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const run = (S) => { const e = validate(S); if (e) return 'invalide: ' + e; const r = compute(toEngine(S)).result; return r.energie.kwhEpM2 + '/' + r.climat.kgCo2M2; };
for (const cp of ['13001', '75001']) { const a = SAMPLE(); a.cp = cp; a.alt = a.alt; const b = structuredClone(a); b.clim.on = true; console.log('clim', cp, run(a), run(b)); }
const a = SAMPLE(); const b = structuredClone(a); b.veranda.on = true; console.log('veranda sans mur rattaché', run(a), run(b));
const c = structuredClone(b); c.murs[0].adjacence = 10; console.log('veranda avec mur 0 adjacence 10', run(c));
console.log(JSON.stringify(SAMPLE().murs.map(m=>m.adjacence)));
