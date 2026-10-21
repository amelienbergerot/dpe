// T-0071 : rejeu des DPE de la liste de consolidation, par groupe (A contrôle aléatoire, B générateurs rares, C configurations exclues).
//   node scratch_debug/bilan_consolidation.mjs
import fs from 'node:fs';
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, resoudreEnduit, projeterSurFormulaire, arr } from '../roundtrip_lib.mjs';

set_bug_for_bug_compat();
const groupes = [];
for (const l of fs.readFileSync('dpe_reels/xml_ademe/A_TELECHARGER_consolidation.txt', 'utf8').split('\n')) {
  if (l.startsWith('#')) groupes.push({ nom: l.slice(2), ids: [] });
  else if (l.trim()) groupes.at(-1).ids.push(l.split('|')[0].trim());
}
const rejouer = (id, variante) => {
  const d = xmlParser.parse(readFileSync(`dpe_reels/xml_ademe/${id}.xml`, 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') return { statut: 'hors maison' };
  const { st, reasons } = dpeToState(d);
  if (reasons.length) return { statut: 'exclu', raisons: [...new Set(reasons)] };
  resoudreEnduit(st, d.logement.sortie);
  const dpe = buildDpe(variante === 'C' ? projeterSurFormulaire(st) : st);
  const log = console.log;
  console.log = console.error = console.warn = () => {};
  try {
    dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
    const s = calcul_3cl(dpe).logement.sortie.ep_conso;
    const coef19 = String(d.administratif?.date_etablissement_dpe ?? '') >= '2026-01-01';
    const ref = d.logement.sortie.ep_conso;
    return { statut: 'ok', ref: ref.ep_conso_5_usages_m2, nouveau: coef19 ? s.ep_conso_5_usages_m2 : s.coeff_2_3_ep_conso_5_usages_m2, refCl: ref.classe_bilan_dpe, cl: coef19 ? s.classe_bilan_dpe : s.coeff_2_3_classe_bilan_dpe };
  } catch (e) {
    return { statut: 'erreur moteur', raisons: [e.message] };
  } finally {
    console.log = log;
  }
};
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const g of groupes) {
  const presents = g.ids.filter((id) => fs.existsSync(`dpe_reels/xml_ademe/${id}.xml`));
  const res = presents.map((id) => ({ id, ...rejouer(id, process.env.VARIANTE ?? 'C') }));
  const ok = res.filter((r) => r.statut === 'ok');
  const e = ok.map((r) => (r.nouveau - r.ref) / r.ref);
  const w = (t) => e.filter((x) => Math.abs(x) <= t).length;
  const raisons = {};
  for (const r of res.filter((x) => x.statut !== 'ok')) for (const m of r.raisons ?? [r.statut]) raisons[m] = (raisons[m] ?? 0) + 1;
  console.log(`\n${g.nom} : ${presents.length}/${g.ids.length} téléchargés, ${ok.length} rejouables`);
  if (ok.length)
    console.log(`  variante ${process.env.VARIANTE ?? 'C'} : ±5 % ${w(0.05)} | ±10 % ${w(0.1)} | ±20 % ${w(0.2)} | même étiquette ${ok.filter((r) => r.cl === r.refCl).length} | à une étiquette près ${ok.filter((r) => Math.abs(r.cl.charCodeAt(0) - r.refCl.charCodeAt(0)) <= 1).length} | biais médian ${(100 * med(e)).toFixed(1)} %`);
  if (Object.keys(raisons).length) console.log('  exclus :', JSON.stringify(raisons));
  const ecarts = ok.filter((r) => Math.abs((r.nouveau - r.ref) / r.ref) > 0.2).map((r) => `${r.id} ${(100 * (r.nouveau - r.ref) / r.ref).toFixed(0)}%`);
  if (ecarts.length) console.log('  écarts > 20 % :', ecarts.join(' '));
}
