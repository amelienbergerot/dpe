// Combinaisons zone climatique x classe d'altitude que le moteur sait calculer.
import { SAMPLE, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { ZONE_LABEL } from '../src/zones.mjs';
const cps = { 1: '75001', 2: '67000', 3: '38000', 4: '35000', 5: '44000', 6: '33000', 7: '84000', 8: '13001' };
for (const [z, cp] of Object.entries(cps)) {
  const r = [1, 2, 3].map((alt) => { const S = SAMPLE(); S.cp = cp; S.alt = alt; try { return compute(toEngine(S)).result.energie.kwhEpM2; } catch (e) { return 'ERREUR'; } });
  console.log(ZONE_LABEL[z].padEnd(4), cp, 'alt <400 / 400-800 / >800 :', r.join(' / '));
}
