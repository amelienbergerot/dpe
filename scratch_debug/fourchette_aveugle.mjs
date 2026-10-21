// Un utilisateur qui répond « je ne sais pas » aux trois questions d'isolation : résultat central et fourchette automatique face à l'EP de l'ADEME (T-0063).
//   node scratch_debug/fourchette_aveugle.mjs [fichier.jsonl]   (défaut : échantillon hors calibration refs/ademe_hors_echantillon.jsonl)
import { readFileSync } from 'node:fs';
import { ligneVersSimple } from '../validation/ademe.mjs';
import { toEngine, validate } from '../src/form.mjs';
import { applySimple } from '../src/simple.mjs';
import { compute } from '../src/compute.mjs';
import { calculerFourchette } from '../src/uncertainty.mjs';
import { incertitudesAuto } from '../src/hypotheses.mjs';
const lignes = readFileSync(process.argv[2] ?? 'refs/ademe_hors_echantillon.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const R = { n: 0, centre20: 0, memeCl: 0, couv: [0, 0, 0], largeurs: [], centre10: 0, uneCl: 0, sansIncertitude: 0, oracleCentre20: 0, oracleCl: 0 };
const ordre = 'ABCDEFG';
for (const row of lignes) {
  const { etat } = ligneVersSimple(row);
  if (!etat) continue;
  const brouillon = structuredClone(etat);
  Object.assign(brouillon.simple, { isoMurs: 'inconnue', isoToiture: 'inconnue', isoPlancher: 'inconnue' });
  brouillon.incertitudes = {};
  const aveugle = applySimple(brouillon); // les réponses simples sont réappliquées : murs et planchers regénérés
  if (validate(aveugle)) continue;
  const r = compute(toEngine(aveugle)).result;
  const ro = compute(toEngine(etat)).result;
  const auto = incertitudesAuto({ ...aveugle, mode: 'simple' });
  const f = await calculerFourchette(structuredClone(aveugle), auto, { max: 60 });
  const min = f?.resume.ep.min ?? r.energie.kwhEpM2, max = f?.resume.ep.max ?? r.energie.kwhEpM2;
  if (!f) R.sansIncertitude++;
  const ref = row.conso_5_usages_par_m2_ep;
  R.n++;
  if (Math.abs(r.energie.kwhEpM2 - ref) / ref <= 0.2) R.centre20++;
  if (Math.abs(r.energie.kwhEpM2 - ref) / ref <= 0.1) R.centre10++;
  if (Math.abs(ro.energie.kwhEpM2 - ref) / ref <= 0.2) R.oracleCentre20++;
  if (ro.energie.classe === row.etiquette_dpe) R.oracleCl++;
  if (r.energie.classe === row.etiquette_dpe) R.memeCl++;
  if (Math.abs(ordre.indexOf(r.energie.classe) - ordre.indexOf(row.etiquette_dpe)) <= 1) R.uneCl++;
  [0, 0.1, 0.2].forEach((m, i) => { if (ref >= min * (1 - m) && ref <= max * (1 + m)) R.couv[i]++; });
  R.largeurs.push((max - min) / r.energie.kwhEpM2);
}
const pct = (x) => `${x}/${R.n} (${Math.round((100 * x) / R.n)} %)`;
R.largeurs.sort((a, b) => a - b);
console.log(`${R.n} maisons, réponses « je ne sais pas » partout`);
console.log(`résultat central : ±10 % ${pct(R.centre10)} | ±20 % ${pct(R.centre20)} | même étiquette ${pct(R.memeCl)} | à une étiquette près ${pct(R.uneCl)}   (réponses exactes déduites de l'ADEME : ±20 % ${pct(R.oracleCentre20)}, même étiquette ${pct(R.oracleCl)})`);
console.log(`fourchette automatique : valeur ADEME dedans ${pct(R.couv[0])} | marge ±10 % ${pct(R.couv[1])} | marge ±20 % ${pct(R.couv[2])} ; largeur médiane ${Math.round(100 * R.largeurs[Math.floor(R.largeurs.length / 2)])} % de la valeur centrale ; sans incertitude : ${R.sansIncertitude}`);
