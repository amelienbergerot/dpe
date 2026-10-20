import { applySimple } from '../src/simple.mjs';
import { defaultState, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const run = (S, o) => { const T = structuredClone(S); T.simple.isoPlancher = o; const A = applySimple(T); const r = compute(toEngine(A)); const i = r.dpe.logement.enveloppe.inertie; return { ep: r.result.energie.kwhEpM2, cl: r.result.energie.classe, ine: i.enum_classe_inertie_id, lourd: i.inertie_plancher_bas_lourd }; };
let n = 0, pire = 0, dif = 0; const ex = [];
for (const mur of ['inconnue','aucune','moins10','plus10']) for (const annee of [1850, 1948, 1975, 1990, 2005, 2015]) for (const sh of [40, 70, 100, 150, 250]) for (const niv of [1, 2]) {
  const S = defaultState(); S.annee = annee; S.sh = sh; S.niveaux = niv; S.simple.isoMurs = mur;
  const a = run(S, 'inconnue'), b = run(S, 'aucune'), c = run(S, 'isole'); n++;
  if (b.ep < c.ep) { pire++; if (ex.length < 8) ex.push(`${mur} ${annee} sh${sh} niv${niv}: inconnue ${a.ep}${a.cl} ine${a.ine} | aucune ${b.ep}${b.cl} ine${b.ine} | isole ${c.ep}${c.cl} ine${c.ine}`); }
}
console.log(n, 'cas ;', pire, 'cas où « non isolé » est meilleur que « isolé »'); console.log(ex.join('\n'));
