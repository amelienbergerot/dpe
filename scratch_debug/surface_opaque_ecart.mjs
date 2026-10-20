// Écart entre la surface opaque d'un mur recalculée par l'outil (surface totale - ouvertures saisies) et celle du DPE d'origine.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState, resoudreEnduit, projeterSurFormulaire } from '../roundtrip_lib.mjs';
import { buildDpe } from '../src/builder.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
let n = 0, murs = 0, ecartTot = 0, opaqueTot = 0; const pires = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue; resoudreEnduit(st, d.logement.sortie);
  const dpe = buildDpe(projeterSurFormulaire(st));
  const nos = arr(dpe.logement.enveloppe.mur_collection, 'mur').map((m) => m.donnee_entree);
  const reels = arr(d.logement.enveloppe.mur_collection, 'mur').map((m) => m.donnee_entree);
  let e = 0, o = 0;
  nos.forEach((m, i) => { const r = reels[i]; if (!r) return; e += Math.abs(m.surface_paroi_opaque - r.surface_paroi_opaque); o += r.surface_paroi_opaque; murs++; });
  n++; ecartTot += e; opaqueTot += o;
  pires.push([f, e, o]);
}
console.log(`${n} maisons, ${murs} murs : écart absolu cumulé ${ecartTot.toFixed(0)} m² sur ${opaqueTot.toFixed(0)} m² opaques (${((100 * ecartTot) / opaqueTot).toFixed(1)} %)`);
console.log('plus gros écarts :', pires.sort((a, b) => b[1] / b[2] - a[1] / a[2]).slice(0, 8).map(([f, e, o]) => `${f} ${e.toFixed(1)}/${o.toFixed(0)} m²`).join(' | '));
