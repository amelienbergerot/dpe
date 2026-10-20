// Références des ponts thermiques d'un DPE XML comparées à celles des murs et planchers (T-0060).
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
const f = process.argv[2] ?? '2395E2052218F.xml';
const d = xmlParser.parse(readFileSync(`refs/open3cl-engine/test/fixtures/${f}`, 'utf8')).dpe;
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const env = d.logement.enveloppe;
console.log('murs', arr(env.mur_collection, 'mur').map((m) => JSON.stringify(m.donnee_entree.reference)).join(' '));
console.log('pb', arr(env.plancher_bas_collection, 'plancher_bas').map((m) => JSON.stringify(m.donnee_entree.reference)).join(' '));
console.log('baies', arr(env.baie_vitree_collection, 'baie_vitree').map((m) => JSON.stringify(m.donnee_entree.reference)).join(' '));
for (const p of arr(env.pont_thermique_collection, 'pont_thermique')) console.log('pont', JSON.stringify(p.donnee_entree.reference_1), JSON.stringify(p.donnee_entree.reference_2), p.donnee_entree.enum_type_liaison_id, p.donnee_entree.l, p.donnee_intermediaire?.k);
