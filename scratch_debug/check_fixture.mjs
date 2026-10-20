// Compare le moteur Open3CL avec la sortie d'un DPE ADEME réel (XML).
// Usage : node check_fixture.mjs <fichier.xml> [...]
import { readFileSync } from 'node:fs';
import { calcul_3cl_xml, getVersion } from '@open3cl/engine';
import { xmlParser } from '@open3cl/engine/utils.js';

console.log('moteur', getVersion());

for (const file of process.argv.slice(2)) {
  const xml = readFileSync(file, 'utf8');
  const original = xmlParser.parse(xml).dpe;
  const out = calcul_3cl_xml(xml);
  if (!out) {
    console.log(file, '-> moteur: null');
    continue;
  }
  const o = original.logement.sortie;
  const c = out.logement.sortie;
  const pick = (s) => ({
    ep_m2: s.ep_conso?.ep_conso_5_usages_m2,
    classe_dpe: s.ep_conso?.classe_bilan_dpe,
    ges_m2: s.emission_ges?.emission_ges_5_usages_m2,
    classe_ges: s.emission_ges?.classe_emission_ges,
    ef_ch: s.ef_conso?.conso_ch,
    ef_ecs: s.ef_conso?.conso_ecs
  });
  console.log(file);
  console.log('  ADEME :', JSON.stringify(pick(o)));
  console.log('  moteur:', JSON.stringify(pick(c)));
}
