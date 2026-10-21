// T-0064 : que fait l'outil pour une maison sans plancher bas (cas rencontré dans un XML de l'observatoire) ?
import { defaultState, SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const S = SAMPLE();
S.pbs = [];
console.log('validate :', JSON.stringify(validate(S)).slice(0, 300));
try {
  const r = compute(toEngine(S));
  console.log('compute :', r.error ?? Object.keys(r).join(','));
} catch (e) {
  console.log('exception :', e.message);
}
