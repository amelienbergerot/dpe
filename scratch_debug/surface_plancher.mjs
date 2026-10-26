// T-0073 : surface du plancher bas et de la toiture déclarées dans les DPE réels, rapportées à la surface habitable, selon le nombre de niveaux.
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * a.length)];
const par = {};
for (const dir of ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
    const cg = d.logement?.caracteristique_generale;
    if (String(cg?.enum_methode_application_dpe_log_id) !== '1') continue;
    const n = Math.min(3, Number(cg.nombre_niveau_logement) || 1);
    const sh = Number(cg.surface_habitable_logement);
    const env = d.logement.enveloppe;
    const pb = arr(env.plancher_bas_collection, 'plancher_bas').map((p) => p.donnee_entree).filter((p) => ['5', '3', '6', '8', '9', '7', '21', '1'].includes(String(p.enum_type_adjacence_id))).reduce((s, p) => s + Number(p.surface_paroi_opaque ?? 0), 0);
    const ph = arr(env.plancher_haut_collection, 'plancher_haut').map((p) => p.donnee_entree).filter((p) => String(p.enum_type_adjacence_id) !== '22').reduce((s, p) => s + Number(p.surface_paroi_opaque ?? 0), 0);
    if (!(sh > 20)) continue;
    const e = (par[n] ??= { pb: [], ph: [] });
    if (pb > 0) e.pb.push(pb / sh);
    if (ph > 0) e.ph.push(ph / sh);
  }
}
for (const [n, e] of Object.entries(par)) console.log(`${n}${n === '3' ? '+' : ''} niveau(x) : plancher bas / surface habitable médiane ${q(e.pb, 0.5).toFixed(2)} (quartiles ${q(e.pb, 0.25).toFixed(2)} à ${q(e.pb, 0.75).toFixed(2)}, ${e.pb.length} maisons) ; toiture et plafonds / surface habitable médiane ${q(e.ph, 0.5).toFixed(2)} (${q(e.ph, 0.25).toFixed(2)} à ${q(e.ph, 0.75).toFixed(2)}, ${e.ph.length})`);
