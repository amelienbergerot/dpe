import { defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const S = defaultState(); compute(toEngine(S));
const t = performance.now(); for (let i = 0; i < 50; i++) compute(toEngine(S));
console.log(((performance.now() - t) / 50).toFixed(1), 'ms par calcul');
