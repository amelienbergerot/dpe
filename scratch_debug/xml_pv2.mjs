import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { ProductionENR } from '@open3cl/engine/16.2_production_enr.js';
import { buildDpe } from '../src/builder.mjs';
import { arr } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
let ok = 0, n = 0; const cas = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  const e = d.logement.production_elec_enr;
  const de = e?.donnee_entree ?? arr(e, 'production_elec_enr')[0]?.donnee_entree;
  if (!de || Number(de.presence_production_pv) !== 1 || arr(e, 'production_elec_enr').length > 1) continue;
  const pans = arr(e.panneaux_pv_collection, 'panneaux_pv').filter((p) => p.nombre_module || p.surface_totale_capteurs).map((p) => ({ modules: p.nombre_module, surface: p.surface_totale_capteurs, orientation: p.enum_orientation_pv_id, inclinaison: p.enum_inclinaison_pv_id }));
  const zone = String(d.logement.meteo.enum_zone_climatique_id);
  const st = { codePostal: '35000', zone: Number(zone), anneeConstruction: 1990, surfaceHabitable: 100, pv: pans, murs: [], baies: [], portes: [], planchersBas: [], planchersHauts: [] };
  const mine = buildDpe(st).logement.production_elec_enr;
  const pp = new ProductionENR();
  const mien = pp.getPpv(mine, zone), ref = d.logement.sortie.production_electricite?.production_pv;
  n++; if (Math.abs(mien - ref) / ref < 0.001) ok++; else console.log('ÉCART', f, mien, ref, JSON.stringify(pans));
  if (cas.length < 4 && pans.length === 1 && pans[0].modules) cas.push({ f, zone, pans, ref });
}
console.log(`production PV identique au DPE : ${ok}/${n}`); console.log(JSON.stringify(cas));
// même calcul directement sur la structure d'origine du XML (sans notre builder)
let ok2 = 0, n2 = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  const e = d.logement.production_elec_enr;
  const de = e?.donnee_entree ?? arr(e, 'production_elec_enr')[0]?.donnee_entree;
  if (!de || Number(de.presence_production_pv) !== 1 || arr(e, 'production_elec_enr').length > 1) continue;
  const ref = d.logement.sortie.production_electricite?.production_pv;
  const orig = new ProductionENR().getPpv(e, String(d.logement.meteo.enum_zone_climatique_id));
  n2++; if (Math.abs(orig - ref) / ref < 0.001) ok2++;
}
console.log(`moteur sur le XML d'origine (sans builder) : identique ${ok2}/${n2}`);
let eq = 0, tot = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  const e = d.logement.production_elec_enr;
  const de = e?.donnee_entree ?? arr(e, 'production_elec_enr')[0]?.donnee_entree;
  if (!de || Number(de.presence_production_pv) !== 1 || arr(e, 'production_elec_enr').length > 1) continue;
  const zone = String(d.logement.meteo.enum_zone_climatique_id);
  const pans = arr(e.panneaux_pv_collection, 'panneaux_pv').filter((p) => p.nombre_module || p.surface_totale_capteurs).map((p) => ({ modules: p.nombre_module, surface: p.surface_totale_capteurs, orientation: p.enum_orientation_pv_id, inclinaison: p.enum_inclinaison_pv_id }));
  const mine = buildDpe({ codePostal: '35000', zone: Number(zone), anneeConstruction: 1990, surfaceHabitable: 100, pv: pans }).logement.production_elec_enr;
  const a = new ProductionENR().getPpv(mine, zone), b = new ProductionENR().getPpv(e, zone);
  tot++; if (Math.abs(a - b) / b < 1e-9) eq++; else console.log('builder ≠ XML', f, a, b);
}
console.log(`builder identique au moteur sur le XML d'origine : ${eq}/${tot}`);
