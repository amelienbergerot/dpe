// Générateurs « génériques » (ids 113-119, 142) dans les DPE réels : données saisies et valeurs retenues (T-0062).
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
const f = process.argv[2] ?? '2242E0243971E.xml';
const d = xmlParser.parse(readFileSync(`refs/open3cl-engine/test/fixtures/${f}`, 'utf8')).dpe;
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
for (const ic of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) {
  console.log('installation', JSON.stringify(ic.donnee_entree).slice(0, 300));
  for (const g of arr(ic.generateur_chauffage_collection, 'generateur_chauffage')) { console.log(' gen entree', JSON.stringify(g.donnee_entree)); console.log(' gen interm', JSON.stringify(g.donnee_intermediaire)); }
}
console.log('sortie ep', d.logement.sortie.ep_conso.ep_conso_5_usages_m2, d.logement.sortie.ep_conso.ep_conso_ch);
for (const ic of arr(d.logement.installation_ecs_collection, 'installation_ecs')) for (const g of arr(ic.generateur_ecs_collection, 'generateur_ecs')) console.log(' ecs gen', JSON.stringify(g.donnee_entree).slice(0, 400));
