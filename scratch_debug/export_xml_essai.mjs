// T-0068 : essai de l'export XML : structure connue, ordre, et relecture par le moteur (le fichier exporté redonne-t-il le même résultat ?).
import { writeFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { SAMPLE, defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { exporterXml } from '../src/export_xml.mjs';

set_bug_for_bug_compat();
for (const [nom, S] of [['avance', SAMPLE()], ['simple', defaultState()]]) {
  const { dpe, result } = compute(toEngine(S), { date: '2026-10-21' });
  const { xml, absents } = exporterXml(dpe, { date: '2026-10-21' });
  writeFileSync(`scratch_debug/export_${nom}.xml`, xml);
  const relu = xmlParser.parse(xml).dpe;
  const log = console.log;
  console.log = console.error = console.warn = () => {};
  let ep2;
  try {
    ep2 = calcul_3cl(relu).logement.sortie.ep_conso.ep_conso_5_usages_m2;
  } catch (e) {
    ep2 = `erreur : ${e.message}`;
  }
  console.log = log;
  console.log(nom, `${(xml.length / 1024).toFixed(0)} Ko`, 'EP outil', result.energie.kwhEpM2_2026, '-> EP après relecture du XML par le moteur', ep2);
  console.log('  éléments fréquents des DPE réels non générés :', JSON.stringify(absents));
}
