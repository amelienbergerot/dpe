import { applySimple, DEFAULT_SIMPLE } from '../src/simple.mjs';
import { SAMPLE, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
for (const n of [0, 1, 5, 10, 20]) {
  const S = applySimple({ ...SAMPLE(), mode: 'simple', simple: { ...DEFAULT_SIMPLE(), fenetres: { sud: 0, nord: n, est: 0, ouest: 0 } } });
  const r = compute(toEngine(S)).result;
  console.log(n, r.energie.kwhEpM2, JSON.stringify(r.deperditions).slice(0, 260));
}
