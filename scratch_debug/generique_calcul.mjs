// Calcule un DPE réel à générateur « générique » avec nos entrées et affiche les messages du moteur (T-0062). GENERIQUE=1 pour ne pas l'exclure.
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';
import { compute } from '../src/compute.mjs';
const f = process.argv[2] ?? '2242E0243971E.xml';
const d = xmlParser.parse(readFileSync(`refs/open3cl-engine/test/fixtures/${f}`, 'utf8')).dpe;
const { st, reasons } = dpeToState(d);
console.log('raisons', reasons, JSON.stringify(st.chauffages).slice(0, 600));
const c = compute(st, { silent: false });
console.log('EP', c.result.energie.kwhEpM2, 'réel', d.logement.sortie.ep_conso.ep_conso_5_usages_m2);
console.log(c.messages.slice(0, 8).join('\n'));
