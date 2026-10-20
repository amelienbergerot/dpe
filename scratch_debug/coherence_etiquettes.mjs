// T-0029 : l'étiquette affichée par l'interface (seuils fixes, comparaison <=) est-elle celle du moteur (seuils par surface et altitude, comparaison <) ?
import { defaultState, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { applySimple } from '../src/simple.mjs';
import { altitudesPossibles, zoneFromCode } from '../src/zones.mjs';

const T_EP = [70, 110, 180, 250, 330, 420], T_GES = [6, 11, 30, 50, 70, 100];
const idxOf = (v, T) => { for (let i = 0; i < T.length; i++) if (v <= T[i]) return i; return 6; }; // copie de app.html
const LET = 'ABCDEFG';
const prng = (a) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const r = prng(11);
const cps = ['75001', '67000', '38000', '35000', '44000', '33000', '84000', '13001'];
let n = 0, ecartsEp = 0, ecartsGes = 0, ecartsFin = 0; const exemples = [];
for (let i = 0; i < 400; i++) {
  const S = defaultState();
  S.cp = cps[Math.floor(r() * cps.length)];
  const alts = altitudesPossibles(zoneFromCode(S.cp));
  S.alt = alts[Math.floor(r() * alts.length)];
  S.sh = [20, 30, 35, 39, 40, 45, 60, 80, 100, 150, 250][Math.floor(r() * 11)];
  S.annee = 1930 + Math.floor(r() * 95);
  S.niveaux = 1 + Math.floor(r() * 2);
  S.simple.isoMurs = ['inconnue', 'aucune', 'moins10', 'plus10'][Math.floor(r() * 4)];
  S.ch[0] = { ...S.ch[0], fam: ['gaz', 'joule', 'fioul', 'pacae'][Math.floor(r() * 4)], modele: 0, ecsMixte: false };
  const f = S.ch[0].fam; S.ch[0].modele = f === 'joule' ? 0 : f === 'gaz' ? 88 : f === 'fioul' ? 79 : 7;
  const A = applySimple(S);
  if (validate(A)) continue;
  let res; try { res = compute(toEngine(A)).result; } catch { continue; }
  n++;
  const e = res.energie, c = res.climat;
  const uiE = LET[idxOf(e.kwhEpM2, T_EP)], uiG = LET[idxOf(c.kgCo2M2, T_GES)];
  const uiF = LET[Math.max(idxOf(e.kwhEpM2, T_EP), idxOf(c.kgCo2M2, T_GES))];
  const moteurF = LET[Math.max(LET.indexOf(e.classe), LET.indexOf(c.classe))];
  if (uiE !== e.classe) { ecartsEp++; if (exemples.length < 8) exemples.push(`sh ${S.sh} alt ${S.alt} ${S.cp} : EP ${e.kwhEpM2} UI ${uiE} / moteur ${e.classe}`); }
  if (uiG !== c.classe) { ecartsGes++; if (exemples.length < 8) exemples.push(`sh ${S.sh} alt ${S.alt} ${S.cp} : GES ${c.kgCo2M2} UI ${uiG} / moteur ${c.classe}`); }
  if (uiF !== moteurF) ecartsFin++;
}
console.log(`${n} cas : étiquette énergie différente ${ecartsEp}, climat ${ecartsGes}, finale ${ecartsFin}`);
console.log(exemples.join('\n'));
