// Diagnostic T-0017 : ponts thermiques du DPE d'origine vs ceux générés par le builder, par type de liaison.
// node scratch_debug/ponts_diag.mjs refs/open3cl-engine/test/fixtures
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, arr } from '../roundtrip_lib.mjs';

set_bug_for_bug_compat();
const dir = process.argv[2];
const only = process.argv[3];
const quiet = (fn) => { const l = console.log, e = console.error, w = console.warn; console.log = console.error = console.warn = () => {}; try { return fn(); } finally { console.log = l; console.error = e; console.warn = w; } };
const calc = (dpe) => quiet(() => { dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe); return calcul_3cl(dpe); });
const resume = (pts) => {
  const o = {};
  for (const p of pts) {
    const t = String(p.donnee_entree.enum_type_liaison_id);
    const l = Number(p.donnee_entree.l), k = Number(p.donnee_intermediaire?.k ?? 0);
    o[t] ??= { n: 0, l: 0, kl: 0 };
    o[t].n++; o[t].l += l; o[t].kl += l * k;
  }
  return o;
};
const agg = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  if (only && !f.includes(only)) continue;
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d);
  if (reasons.length) continue;
  const ref = d.logement.sortie;
  const mine = calc(buildDpe(st));
  if (!mine?.logement?.sortie) continue;
  const refPts = resume(arr(d.logement.enveloppe.pont_thermique_collection, 'pont_thermique'));
  const myPts = resume(arr(mine.logement.enveloppe.pont_thermique_collection, 'pont_thermique'));
  const dRef = ref.deperdition.deperdition_pont_thermique, dMine = mine.logement.sortie.deperdition.deperdition_pont_thermique;
  const types = [...new Set([...Object.keys(refPts), ...Object.keys(myPts)])].sort();
  if (only) {
    console.log(f, 'ref pont', dRef, 'mine', dMine, '| EP ref', ref.ep_conso.ep_conso_5_usages_m2, 'mine', mine.logement.sortie.ep_conso.coeff_2_3_ep_conso_5_usages_m2);
    for (const t of types) console.log(' liaison', t, 'ref', JSON.stringify(refPts[t]), 'mine', JSON.stringify(myPts[t]));
  }
  for (const t of types) {
    agg[t] ??= { maisons: 0, refL: 0, myL: 0, refKL: 0, myKL: 0 };
    agg[t].maisons++;
    agg[t].refL += refPts[t]?.l ?? 0; agg[t].myL += myPts[t]?.l ?? 0;
    agg[t].refKL += refPts[t]?.kl ?? 0; agg[t].myKL += myPts[t]?.kl ?? 0;
  }
  agg.total ??= { maisons: 0, ref: 0, mine: 0 };
  agg.total.maisons++; agg.total.ref += dRef; agg.total.mine += dMine;
}
if (!only) {
  console.log('type liaison : somme longueurs ref / générée | somme k·l ref / générée (W/K)');
  for (const [t, a] of Object.entries(agg)) {
    if (t === 'total') continue;
    console.log(`  ${t} (${a.maisons} maisons) : l ${a.refL.toFixed(0)} / ${a.myL.toFixed(0)} | kl ${a.refKL.toFixed(0)} / ${a.myKL.toFixed(0)}  (${(((a.myKL - a.refKL) / a.refKL) * 100).toFixed(0)} %)`);
  }
  console.log(`déperdition ponts totale : ref ${agg.total.ref.toFixed(0)} / générée ${agg.total.mine.toFixed(0)} W/K`);
}
