// Lecture synthétique d'un DPE XML (export de l'outil) : parois, baies, chauffage, ECS, résultat.
//   node scratch_debug/renov_lire.mjs fichier.xml
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';

const d = xmlParser.parse(readFileSync(process.argv[2], 'utf8')).dpe;
const env = d.logement.enveloppe;
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
for (const [nom, col, el] of [['mur', 'mur_collection', 'mur'], ['plancher_bas', 'plancher_bas_collection', 'plancher_bas'], ['plancher_haut', 'plancher_haut_collection', 'plancher_haut'], ['baie', 'baie_vitree_collection', 'baie_vitree'], ['porte', 'porte_collection', 'porte']]) {
  for (const p of arr(env[col], el)) console.log(nom, JSON.stringify(pick(p.donnee_entree, ['description', 'enum_type_adjacence_id', 'surface_paroi_totale', 'surface_totale_baie', 'surface_porte', 'nb_baie', 'enum_type_isolation_id', 'resistance_isolation', 'epaisseur_isolation', 'enum_type_vitrage_id', 'enum_type_materiaux_menuiserie_id', 'enum_type_fermeture_id', 'enum_type_gaz_lame_id', 'enum_methode_saisie_u_id'])), JSON.stringify(pick(p.donnee_intermediaire, ['umur', 'uph', 'upb', 'uw', 'u', 'deperdition'])));
}
console.log('ventilation', JSON.stringify(arr(d.logement.ventilation_collection, 'ventilation').map((v) => v.donnee_entree)));
for (const i of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) {
  console.log('chauffage', JSON.stringify(pick(i.donnee_entree, ['surface_chauffee', 'enum_cfg_installation_ch_id'])));
  for (const g of arr(i.generateur_chauffage_collection, 'generateur_chauffage')) console.log('  gen', JSON.stringify(pick(g.donnee_entree, ['enum_type_generateur_ch_id', 'enum_type_energie_id', 'tv_generateur_combustion_id', 'pn'])));
  for (const e of arr(i.emetteur_chauffage_collection, 'emetteur_chauffage')) console.log('  em', JSON.stringify(e.donnee_entree));
}
for (const i of arr(d.logement.installation_ecs_collection, 'installation_ecs')) {
  console.log('ecs', JSON.stringify(pick(i.donnee_entree, ['enum_cfg_installation_ecs_id', 'enum_type_installation_id'])));
  for (const g of arr(i.generateur_ecs_collection, 'generateur_ecs')) console.log('  gen', JSON.stringify(pick(g.donnee_entree, ['enum_type_generateur_ecs_id', 'enum_type_energie_id', 'volume_stockage'])));
}
console.log('sortie', JSON.stringify(d.logement.sortie?.ep_conso ?? d.logement.sortie).slice(0, 1500));
