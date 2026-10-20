// Quelle entrée « hors formulaire » coûte combien de précision ? (variante A moins une seule clé à la fois)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, run, resoudreEnduit, HORS_FORMULAIRE } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const cas = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue; resoudreEnduit(st, d.logement.sortie);
  cas.push({ st, ref: d.logement.sortie.ep_conso.ep_conso_5_usages_m2 });
}
const mesure = (transf) => {
  let ok10 = 0; const errs = [];
  for (const { st, ref } of cas) {
    const s = structuredClone(st); transf(s);
    try { const so = run(buildDpe(s)); const ep = so.ep_conso.coeff_2_3_ep_conso_5_usages_m2; if (Math.abs(ep - ref) / ref <= 0.1) ok10++; errs.push((ep - ref) / ref); } catch { errs.push(NaN); }
  }
  const e = errs.filter(Number.isFinite).sort((a, b) => a - b);
  return `±10 % ${String(ok10).padStart(3)}  biais ${(e[Math.floor(e.length / 2)] * 100).toFixed(1).padStart(5)} %`;
};
console.log('aucune suppression'.padEnd(34), mesure(() => {}));
for (const [liste, cles] of Object.entries(HORS_FORMULAIRE)) for (const k of cles) console.log(`${liste}.${k}`.padEnd(34), mesure((s) => { for (const x of s[liste] ?? []) delete x[k]; }));
console.log('secondaires.*'.padEnd(34), mesure((s) => { for (const c of s.chauffages ?? []) for (const x of c.secondaires ?? []) for (const k of ['ventouse', 'horsVolumeChauffe', 'carac', 'intermittence', 'reseauIsole', 'periodeEmetteur', 'puissance']) delete x[k]; }));
console.log('ecs.*'.padEnd(34), mesure((s) => { for (const e of Array.isArray(s.ecs) ? s.ecs : s.ecs ? [s.ecs] : []) for (const k of ['carac', 'mixte', 'ventouse', 'puissance']) delete e[k]; }));
console.log('periodeConstruction'.padEnd(34), mesure((s) => { delete s.periodeConstruction; }));
