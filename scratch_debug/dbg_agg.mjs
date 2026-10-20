import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from './src/builder.mjs';
import { dpeToState, arr } from './roundtrip_lib.mjs';
set_bug_for_bug_compat();
const dir = '/home/claude/refs/open3cl-engine/test/fixtures';
function quiet(fn) { const l = [console.log, console.error, console.warn]; console.log = console.error = console.warn = () => {}; try { return fn(); } finally { [console.log, console.error, console.warn] = l; } }
const strip = (x) => { const c = JSON.parse(JSON.stringify(x)); (function w(n) { if (Array.isArray(n)) return n.forEach(w); if (n && typeof n === 'object') { delete n.sortie; if (n.donnee_intermediaire) { const k = {}; for (const y of ['umur0','pn','k','scop']) if (n.donnee_intermediaire[y] !== undefined) k[y] = n.donnee_intermediaire[y]; n.donnee_intermediaire = k; } Object.values(n).forEach(w); } })(c); return c; };
const rows = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue;
  const orig = quiet(() => calcul_3cl(strip(d)));
  const mineIn = buildDpe(st);
  // variante B : ponts thermiques + références du DPE
  const env = mineIn.logement.enveloppe, oe = d.logement.enveloppe;
  for (const [c, k] of [['mur_collection','mur'],['plancher_bas_collection','plancher_bas'],['plancher_haut_collection','plancher_haut'],['baie_vitree_collection','baie_vitree'],['porte_collection','porte']]) { const real = arr(oe[c], k); env[c][k].forEach((e, i) => { if (real[i]?.donnee_entree.reference) e.donnee_entree.reference = real[i].donnee_entree.reference; }); }
  env.pont_thermique_collection = { pont_thermique: arr(oe.pont_thermique_collection, 'pont_thermique').map((p) => ({ donnee_entree: { ...p.donnee_entree }, donnee_intermediaire: { k: p.donnee_intermediaire?.k } })) };
  mineIn.logement.enveloppe.inertie = new Inertie().calculateInertie(mineIn.logement.enveloppe);
  const mine = quiet(() => calcul_3cl(mineIn));
  const o = orig.logement.sortie, m = mine.logement.sortie;
  const r = { f };
  for (const k of Object.keys(o.deperdition)) r['dep.' + k] = (m.deperdition[k] - o.deperdition[k]) / o.deperdition[k];
  r.besoin_ch = (m.apport_et_besoin.besoin_ch - o.apport_et_besoin.besoin_ch) / o.apport_et_besoin.besoin_ch;
  r.conso_ch = (m.ef_conso.conso_ch - o.ef_conso.conso_ch) / o.ef_conso.conso_ch;
  r.conso_ecs = (m.ef_conso.conso_ecs - o.ef_conso.conso_ecs) / o.ef_conso.conso_ecs;
  r.ep = (m.ep_conso.coeff_2_3_ep_conso_5_usages_m2 - o.ep_conso.coeff_2_3_ep_conso_5_usages_m2) / o.ep_conso.coeff_2_3_ep_conso_5_usages_m2;
  r.ademe = (o.ep_conso.coeff_2_3_ep_conso_5_usages_m2 - d.logement.sortie.ep_conso.ep_conso_5_usages_m2) / d.logement.sortie.ep_conso.ep_conso_5_usages_m2;
  rows.push(r);
}
const keys = Object.keys(rows[0]).filter((k) => k !== 'f');
console.log('écart relatif formulaire vs moteur sur DPE d\'origine (variante B), par grandeur : moyenne | min | max');
for (const k of keys) { const v = rows.map((r) => r[k]).filter(Number.isFinite); if (!v.length) continue; console.log(k.padEnd(34), (100 * v.reduce((a, b) => a + b, 0) / v.length).toFixed(1).padStart(7), (100 * Math.min(...v)).toFixed(1).padStart(7), (100 * Math.max(...v)).toFixed(1).padStart(7)); }
console.log('\nmaisons avec |écart EP| > 5 % :');
for (const r of rows.filter((r) => Math.abs(r.ep) > 0.05)) console.log(r.f, 'ep', (100 * r.ep).toFixed(1), '| mur', (100 * r['dep.deperdition_mur']).toFixed(1), 'pb', (100 * r['dep.deperdition_plancher_bas']).toFixed(1), 'ph', (100 * r['dep.deperdition_plancher_haut']).toFixed(1), 'bv', (100 * r['dep.deperdition_baie_vitree']).toFixed(1), 'pt', (100 * r['dep.deperdition_pont_thermique']).toFixed(1), 'air', (100 * r['dep.deperdition_renouvellement_air']).toFixed(1), '| ch', (100 * r.conso_ch).toFixed(1), 'ecs', (100 * r.conso_ecs).toFixed(1));
