import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from './src/builder.mjs';
import { dpeToState, run } from './roundtrip_lib.mjs';
const dir = '/home/claude/refs/open3cl-engine/test/fixtures';
let shown = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue;
  const orig = run(JSON.parse(JSON.stringify(d)).constructor === Object ? stripOut(d) : d);
  const mine = run(buildDpe(st));
  const dep = (s) => Object.fromEntries(Object.entries(s.deperdition).map(([k, v]) => [k, +(+v).toFixed(2)]));
  console.log('=====', f, 'ADEME', d.logement.sortie.ep_conso.ep_conso_5_usages_m2, 'moteur(original)', orig?.ep_conso.coeff_2_3_ep_conso_5_usages_m2, 'formulaire', mine?.ep_conso.coeff_2_3_ep_conso_5_usages_m2);
  console.log('orig dep', JSON.stringify(dep(orig)));
  console.log('mine dep', JSON.stringify(dep(mine)));
  console.log('besoin ch  orig/mine', orig.apport_et_besoin.besoin_ch?.toFixed?.(0), mine.apport_et_besoin.besoin_ch?.toFixed?.(0), '| ecs', orig.apport_et_besoin.besoin_ecs?.toFixed?.(0), mine.apport_et_besoin.besoin_ecs?.toFixed?.(0));
  console.log('ef conso orig', JSON.stringify(orig.ef_conso).slice(0, 300));
  console.log('ef conso mine', JSON.stringify(mine.ef_conso).slice(0, 300));
  if (++shown >= 3) break;
}
function stripOut(d) { const c = JSON.parse(JSON.stringify(d)); (function w(n) { if (Array.isArray(n)) return n.forEach(w); if (n && typeof n === 'object') { delete n.sortie; if (n.donnee_intermediaire) { const k = {}; for (const x of ['umur0','pn','k','scop']) if (n.donnee_intermediaire[x] !== undefined) k[x] = n.donnee_intermediaire[x]; n.donnee_intermediaire = k; } Object.values(n).forEach(w); } })(c); return c; }
