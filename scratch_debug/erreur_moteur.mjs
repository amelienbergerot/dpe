// T-0064 : message d'erreur du moteur pour un XML de l'observatoire (run() de roundtrip_lib l'avale).
import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, resoudreEnduit, projeterSurFormulaire } from '../roundtrip_lib.mjs';
set_bug_for_bug_compat();
const id = process.argv[2];
const d = xmlParser.parse(readFileSync(`dpe_reels/xml_ademe/${id}.xml`, 'utf8')).dpe;
const { st } = dpeToState(d);
resoudreEnduit(st, d.logement.sortie);
const dpe = buildDpe(projeterSurFormulaire(st));
try {
  dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
  calcul_3cl(dpe);
  console.log('ok');
} catch (e) {
  console.log(e.stack.split('\n').slice(0, 6).join('\n'));
}
