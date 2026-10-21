// T-0068 : structure des XML ADEME réels (fréquence de chaque chemin) comparée à celle d'un DPE calculé par l'outil.
//   node scratch_debug/xml_structure.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { SAMPLE, toEngine } from '../src/form.mjs';
import { buildDpe } from '../src/builder.mjs';

set_bug_for_bug_compat();
const chemins = (o, p = '', out = new Set()) => {
  if (Array.isArray(o)) {
    for (const x of o) chemins(x, p, out);
    return out;
  }
  if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) {
      if (k.startsWith('@_') || k === '#text') continue;
      chemins(v, p ? `${p}.${k}` : k, out);
    }
    return out;
  }
  out.add(p);
  return out;
};
const dir = 'dpe_reels/xml_ademe';
const freq = new Map();
let n = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  n++;
  for (const c of chemins(d)) freq.set(c, (freq.get(c) ?? 0) + 1);
}
const dpe = buildDpe(toEngine(SAMPLE()));
const out = (() => {
  const log = console.log;
  console.log = console.error = console.warn = () => {};
  try {
    dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
    return calcul_3cl(dpe);
  } finally {
    console.log = log;
  }
})();
const nous = chemins(out);
const manquants = [...freq].filter(([c, k]) => k / n >= 0.9 && !nous.has(c)).sort();
const enPlus = [...nous].filter((c) => !freq.has(c)).sort();
console.log(`${n} maisons XML, ${freq.size} chemins distincts ; DPE calculé par l'outil : ${nous.size} chemins`);
console.log(`\nchemins présents dans >= 90 % des XML réels et absents du DPE de l'outil : ${manquants.length}`);
const racines = {};
for (const [c] of manquants) racines[c.split('.').slice(0, 2).join('.')] = (racines[c.split('.').slice(0, 2).join('.')] ?? 0) + 1;
console.log(JSON.stringify(racines, null, 1));
console.log(manquants.slice(0, 60).map(([c, k]) => `${c} (${Math.round((100 * k) / n)} %)`).join('\n'));
console.log(`\nchemins de l'outil absents de tous les XML réels : ${enPlus.length}`);
console.log(enPlus.slice(0, 40).join('\n'));
