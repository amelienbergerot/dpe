// Variante D : la liste des ponts du DPE saisie dans le formulaire redonne-t-elle les déperditions de ponts du DPE ? (T-0060)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState, resoudreEnduit, projeterSurFormulaire } from '../roundtrip_lib.mjs';
import { pontsDepuisDpe } from '../src/ponts.mjs';
import { compute } from '../src/compute.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const rows = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue; resoudreEnduit(st, d.logement.sortie);
  const liste = pontsDepuisDpe(d, { avecK: true });
  const reel = d.logement.sortie.deperdition.deperdition_pont_thermique;
  const declares = arr(d.logement.enveloppe.pont_thermique_collection, 'pont_thermique').length;
  const dpe = compute({ ...projeterSurFormulaire(st), ponts: liste }).dpe;
  const mien = dpe.logement.sortie.deperdition.deperdition_pont_thermique;
  rows.push({ f, reel, mien, declares, repris: liste.length });
}
const bons = rows.filter((r) => Math.abs(r.mien - r.reel) <= 0.05 * Math.max(r.reel, 1)).length;
console.log(`${rows.length} maisons : déperdition des ponts identique à 5 % près pour ${bons}`);
console.log('plus gros écarts :');
for (const r of rows.sort((a, b) => Math.abs(b.mien - b.reel) - Math.abs(a.mien - a.reel)).slice(0, 10)) console.log(`  ${r.f} DPE ${r.reel.toFixed(1)} W/K (${r.declares} ponts) / formulaire ${r.mien.toFixed(1)} W/K (${r.repris} repris)`);
