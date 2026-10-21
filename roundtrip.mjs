// Test de bout en bout : vrai DPE ADEME -> état du formulaire -> builder -> moteur, comparé au DPE d'origine.
// Variante A : ponts thermiques générés depuis la géométrie (expérience utilisateur réelle).
// Variante B : ponts thermiques repris du DPE (isole les erreurs de conversion hors géométrie).
// Variante D : comme C, avec la liste des ponts thermiques du DPE (liaisons, éléments, longueurs et valeurs k) saisie dans le formulaire (T-0060).
// Variante C : comme A, mais limitée aux entrées que le formulaire peut produire (masques, dormant, retour d'isolation, U0…, retirés).
//   node roundtrip.mjs <dossier des XML> [--json=rapport.json]   (voir validation/README.md)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { buildDpe } from './src/builder.mjs';
import { dpeToState, run, arr, resoudreEnduit, projeterSurFormulaire } from './roundtrip_lib.mjs';
import { pontsDepuisDpe } from './src/ponts.mjs';

const dir = process.argv[2];

const rel = (a, b) => (a ? Math.abs(b - a) / Math.abs(a) : NaN);
const stats = { A: [], B: [], C: [], D: [] };
let total = 0,
  supported = 0;
const excluded = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  total++;
  const ref = d.logement.sortie;
  const { st, reasons } = dpeToState(d);
  resoudreEnduit(st, ref); // le drapeau « paroi ancienne » du DPE n'est pas toujours appliqué par le logiciel d'origine
  if (reasons.length) {
    for (const r of new Set(reasons)) excluded[r] = (excluded[r] || 0) + 1;
    continue;
  }
  supported++;
  // le DPE d'origine est exprimé au coefficient d'électricité de sa date (2,3 avant 2026, 1,9 ensuite) : on compare au même coefficient
  const coef19 = String(d.administratif?.date_etablissement_dpe ?? '') >= '2026-01-01';
  const refEp = ref.ep_conso.ep_conso_5_usages_m2;
  const refCl = ref.ep_conso.classe_bilan_dpe;
  // moteur sur le DPE complet d'origine (plafond de précision atteignable)
  for (const variant of ['A', 'B', 'C', 'D']) {
    let dpe;
    try {
      dpe = buildDpe(
        variant === 'C' ? projeterSurFormulaire(st) : variant === 'D' ? { ...projeterSurFormulaire(st), ponts: pontsDepuisDpe(d, { avecK: true }) } : st
      );
    } catch (e) {
      stats[variant].push({ f, err: e.message });
      continue;
    }
    if (variant === 'B') {
      const env = dpe.logement.enveloppe,
        oe = d.logement.enveloppe;
      const pairs = [
        ['mur_collection', 'mur'],
        ['plancher_bas_collection', 'plancher_bas'],
        ['plancher_haut_collection', 'plancher_haut'],
        ['baie_vitree_collection', 'baie_vitree'],
        ['porte_collection', 'porte']
      ];
      for (const [c, k] of pairs) {
        const mine = env[c][k];
        const real = arr(oe[c], k);
        mine.forEach((e, i) => {
          if (real[i]?.donnee_entree.reference) e.donnee_entree.reference = real[i].donnee_entree.reference;
          if (real[i]?.donnee_entree.description) e.donnee_entree.description = real[i].donnee_entree.description;
        });
      }
      env.pont_thermique_collection = {
        pont_thermique: arr(oe.pont_thermique_collection, 'pont_thermique').map((p) => ({
          donnee_entree: { ...p.donnee_entree },
          donnee_intermediaire: { k: p.donnee_intermediaire?.k }
        }))
      };
    }
    const so = run(dpe);
    if (!so) {
      stats[variant].push({ f, err: 'moteur' });
      continue;
    }
    stats[variant].push({
      f,
      ref: refEp,
      new: coef19 ? so.ep_conso.ep_conso_5_usages_m2 : so.ep_conso.coeff_2_3_ep_conso_5_usages_m2,
      refCl,
      newCl: coef19 ? so.ep_conso.classe_bilan_dpe : so.ep_conso.coeff_2_3_classe_bilan_dpe
    });
  }
}
console.log(`maisons : ${total}, reproductibles par le formulaire : ${supported}`);
console.log('exclues (une même maison peut cumuler plusieurs raisons) :', JSON.stringify(excluded));
const resume = {};
for (const v of ['A', 'B', 'C', 'D']) {
  const ok = stats[v].filter((r) => !r.err);
  const e = stats[v].length - ok.length;
  const w = (t) => ok.filter((r) => rel(r.ref, r.new) <= t).length;
  const errs = ok.map((r) => (r.new - r.ref) / r.ref).sort((a, b) => a - b);
  const med = errs[Math.floor(errs.length / 2)];
  const sameCl = ok.filter((r) => r.refCl === r.newCl).length;
  const ordre = 'ABCDEFG';
  const withinOne = ok.filter((r) => Math.abs(ordre.indexOf(r.refCl) - ordre.indexOf(r.newCl)) <= 1).length;
  console.log(
    `variante ${v} : n=${ok.length} (erreurs ${e}) | EP ±5 % ${w(0.05)} | ±10 % ${w(0.1)} | ±20 % ${w(0.2)} | même classe ${sameCl} | à une classe près ${withinOne} | biais médian ${(med * 100).toFixed(1)} %`
  );
  resume[v] = {
    n: ok.length,
    erreurs: e,
    ep5: w(0.05),
    ep10: w(0.1),
    ep20: w(0.2),
    memeClasse: sameCl,
    uneClasse: withinOne,
    biaisMedianPct: Number((med * 100).toFixed(2))
  };
}
// --json=<fichier> : rapport machine (résumé + détail par maison) pour comparaison à la baseline (voir check_baseline.mjs)
const jsonArg = process.argv.find((a) => a.startsWith('--json='));
if (jsonArg) {
  const detail = Object.fromEntries(
    ['A', 'B', 'C', 'D'].map((v) => [v, stats[v].map((r) => ({ f: r.f, ref: r.ref, new: r.new, refCl: r.refCl, newCl: r.newCl, err: r.err }))])
  );
  writeFileSync(jsonArg.slice(7), JSON.stringify({ total, reproductibles: supported, exclues: excluded, resume, detail }, null, 1) + '\n');
  console.log('rapport :', jsonArg.slice(7));
}
