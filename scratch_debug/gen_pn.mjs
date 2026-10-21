// T-0071 : pn, qp0, rpn, rpint calculés pour une chaudière (outil) contre le DPE d'origine.
import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, resoudreEnduit, projeterSurFormulaire, arr } from '../roundtrip_lib.mjs';
set_bug_for_bug_compat();
for (const id of process.argv.slice(2)) {
  const d = xmlParser.parse(readFileSync(`dpe_reels/xml_ademe/${id}.xml`, 'utf8')).dpe;
  const { st } = dpeToState(d);
  resoudreEnduit(st, d.logement.sortie);
  const dpe = buildDpe(projeterSurFormulaire(st));
  const log = console.log;
  console.log = console.error = console.warn = () => {};
  dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
  const out = calcul_3cl(dpe);
  console.log = log;
  const g = (x) => arr(arr(x.logement.installation_chauffage_collection, 'installation_chauffage')[0].generateur_chauffage_collection, 'generateur_chauffage')[0];
  const pick = (o) => JSON.stringify(Object.fromEntries(['pn', 'qp0', 'rpn', 'rpint', 'rendement_generation', 'pveilleuse', 'presence_regulation_combustion'].map((k) => [k, o.donnee_entree[k] ?? o.donnee_intermediaire?.[k]])));
  console.log(id, '\n  ref  ', pick(g(d)), '\n  outil', pick(g(out)), ' GV ref', d.logement.sortie.deperdition.deperdition_enveloppe, 'outil', out.logement.sortie.deperdition.deperdition_enveloppe);
}
