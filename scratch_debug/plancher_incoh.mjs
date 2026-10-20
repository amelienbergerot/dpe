import { ISO_PLANCHER, applySimple } from '../src/simple.mjs';
import { defaultState, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const res = (S, o) => { const T = structuredClone(S); T.simple.isoPlancher = o; const A = applySimple(T); if (validate(A)) return null; const r = compute(toEngine(A)).result; return { ep: r.energie.kwhEpM2, cl: r.energie.classe, pb: r.deperditions.deperdition_plancher_bas, iso: A.pbs[0].iso, adj: A.pbs[0].adj }; };
let n = 0, bad = 0; const ex = [];
for (const annee of [1850, 1920, 1948, 1960, 1975, 1990, 2005, 2015]) for (const sh of [40, 100, 200]) for (const niv of [1, 2]) for (const sol of [undefined]) {
  const S = defaultState(); S.annee = annee; S.sh = sh; S.niveaux = niv;
  const a = res(S, 'inconnue'), b = res(S, 'aucune'), c = res(S, 'isole'); if (!a || !b || !c) continue; n++;
  if (b.ep < c.ep - 0.5 || b.pb < c.pb - 1e-6 || b.ep < a.ep - 3 && annee < 1975 || c.ep > a.ep + 0.5 && annee >= 1975) { bad++; if (ex.length < 12) ex.push(`${annee} sh${sh} niv${niv}: inconnue ${a.ep}${a.cl}/${a.pb.toFixed(1)} | aucune ${b.ep}${b.cl}/${b.pb.toFixed(1)} | isole ${c.ep}${c.cl}/${c.pb.toFixed(1)}`); }
}
console.log(n, 'cas', bad, 'suspects'); console.log(ex.join('\n'));
