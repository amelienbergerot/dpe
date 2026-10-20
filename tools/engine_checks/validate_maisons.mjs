// Valide le moteur sur les DPE "maison individuelle" (méthode 1) d'un dossier de fixtures XML.
// Les DPE ADEME de référence sont antérieurs à 2026 : on compare avec le coefficient 2,3 du moteur.
// Usage : node validate_maisons.mjs <dossier_fixtures>
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calcul_3cl_xml } from '@open3cl/engine';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';

if (process.env.COMPAT === '1') set_bug_for_bug_compat();
console.log('mode compatibilité logiciels :', process.env.COMPAT === '1' ? 'oui' : 'non');

const dir = process.argv[2];
const origLog = console.log;
const origErr = console.error;
const origWarn = console.warn;
const quiet = () => {
  console.log = console.error = console.warn = () => {};
};
const loud = () => {
  console.log = origLog;
  console.error = origErr;
  console.warn = origWarn;
};

const rel = (a, b) => (a ? Math.abs(b - a) / Math.abs(a) : NaN);
const rows = [];

for (const f of readdirSync(dir).filter((n) => n.endsWith('.xml'))) {
  const xml = readFileSync(join(dir, f), 'utf8');
  quiet();
  let o, c;
  try {
    const parsed = xmlParser.parse(xml).dpe;
    if (String(parsed.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') {
      loud();
      continue;
    }
    o = parsed.logement.sortie;
    c = calcul_3cl_xml(xml)?.logement?.sortie;
  } catch (e) {
    c = null;
  }
  loud();
  if (!c) {
    rows.push({ f, err: true });
    continue;
  }
  rows.push({
    f,
    ep_ref: o.ep_conso.ep_conso_5_usages_m2,
    ep_new: c.ep_conso.coeff_2_3_ep_conso_5_usages_m2,
    ges_ref: o.emission_ges.emission_ges_5_usages_m2,
    ges_new: c.emission_ges.emission_ges_5_usages_m2,
    cl_ref: o.ep_conso.classe_bilan_dpe,
    cl_new: c.ep_conso.coeff_2_3_classe_bilan_dpe,
    clges_ref: o.emission_ges.classe_emission_ges,
    clges_new: c.emission_ges.classe_emission_ges
  });
}

const ok = rows.filter((r) => !r.err);
const within = (k1, k2, tol) => ok.filter((r) => rel(r[k1], r[k2]) <= tol).length;
console.log(`maisons individuelles testées : ${rows.length} (erreurs moteur : ${rows.length - ok.length})`);
console.log(`énergie primaire (coef 2,3) à ±5 % : ${within('ep_ref', 'ep_new', 0.05)}/${ok.length}`);
console.log(`énergie primaire (coef 2,3) à ±10 % : ${within('ep_ref', 'ep_new', 0.1)}/${ok.length}`);
console.log(`GES à ±5 % : ${within('ges_ref', 'ges_new', 0.05)}/${ok.length}`);
console.log(`même classe énergie : ${ok.filter((r) => r.cl_ref === r.cl_new).length}/${ok.length}`);
console.log(`même classe GES : ${ok.filter((r) => r.clges_ref === r.clges_new).length}/${ok.length}`);
const worst = [...ok].sort((a, b) => rel(b.ep_ref, b.ep_new) - rel(a.ep_ref, a.ep_new)).slice(0, 5);
console.log('plus grands écarts :', JSON.stringify(worst.map((r) => [r.f, r.ep_ref, Math.round(r.ep_new)])));
