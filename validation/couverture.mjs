// Couverture des fourchettes sur DPE réels : pour chaque maison reproductible, l'isolation des murs est déclarée « incertaine »
// (4 valeurs candidates : non isolé, 6 cm, 12 cm, selon l'année). La valeur réelle du DPE est-elle dans la fourchette obtenue ?
//   node validation/couverture.mjs [dossier des XML]
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState, run } from '../roundtrip_lib.mjs';
import { buildDpe } from '../src/builder.mjs';
import { set_bug_for_bug_compat } from '@open3cl/engine/utils.js';

set_bug_for_bug_compat();
const dir = process.argv[2] ?? 'refs/open3cl-engine/test/fixtures';
const iso = { type: '3' };
const candidats = [
  { methode: 'aucune' },
  { ...iso, methode: 'epaisseur', epaisseur: 6 },
  { ...iso, methode: 'epaisseur', epaisseur: 12 },
  { ...iso, methode: 'construction' }
];

// marge = incertitude propre du modèle (validation/README.md : ±5 % pour 40/50 maisons, ±10 % pour 49/50)
const MARGES = [0, 0.05, 0.1];
let n = 0,
  largeurs = [];
const dedans = MARGES.map(() => 0);
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d);
  if (reasons.length) continue;
  const reel = d.logement.sortie.ep_conso.ep_conso_5_usages_m2;
  const eps = [];
  for (const c of candidats) {
    const s = structuredClone(st);
    for (const m of s.murs) if ((m.adjacence ?? '1') === '1') m.isolation = { ...c };
    const so = run(buildDpe(s));
    if (so) eps.push(so.ep_conso.coeff_2_3_ep_conso_5_usages_m2);
  }
  if (eps.length < 2) continue;
  n++;
  const [min, max] = [Math.min(...eps), Math.max(...eps)];
  largeurs.push(max - min);
  MARGES.forEach((m, i) => {
    if (reel >= min * (1 - m) && reel <= max * (1 + m)) dedans[i]++;
  });
}
console.log(`maisons : ${n} | largeur médiane de la fourchette ${Math.round(largeurs.sort((a, b) => a - b)[Math.floor(n / 2)])} kWh/m²/an`);
MARGES.forEach((m, i) =>
  console.log(`valeur réelle dans la fourchette (marge modèle ±${m * 100} %) : ${dedans[i]}/${n} (${Math.round((dedans[i] / n) * 100)} %)`)
);
