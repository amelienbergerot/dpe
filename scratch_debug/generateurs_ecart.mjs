// T-0071 : pour des DPE dont les déperditions sont reproduites mais pas la consommation de chauffage, compare le générateur et les rendements (DPE d'origine / outil).
//   node scratch_debug/generateurs_ecart.mjs id1 id2 ...
import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import enums from '@open3cl/engine/enums.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, resoudreEnduit, projeterSurFormulaire, arr } from '../roundtrip_lib.mjs';

set_bug_for_bug_compat();
const garde = (o, cles) => Object.fromEntries(cles.filter((k) => o?.[k] !== undefined).map((k) => [k, o[k]]));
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
  const instRef = arr(d.logement.installation_chauffage_collection, 'installation_chauffage');
  const instNew = arr(out.logement.installation_chauffage_collection, 'installation_chauffage');
  console.log(`\n== ${id}`);
  instRef.forEach((ir, i) => {
    const inn = instNew[i];
    console.log(' installation', i, 'ref :', JSON.stringify(garde(ir.donnee_entree, ['enum_cfg_installation_ch_id', 'surface_chauffee', 'rdim', 'nombre_logement_echantillon'])), JSON.stringify(garde(ir.donnee_intermediaire, ['conso_ch', 'rendement_generation', 'rendement_distribution', 'rendement_emission', 'rendement_regulation', 'besoin_ch', 'fch'])));
    console.log('               outil :', JSON.stringify(garde(inn?.donnee_entree, ['enum_cfg_installation_ch_id', 'surface_chauffee', 'rdim'])), JSON.stringify(garde(inn?.donnee_intermediaire, ['conso_ch', 'rendement_generation', 'rendement_distribution', 'rendement_emission', 'rendement_regulation', 'besoin_ch', 'fch'])));
    arr(ir.generateur_chauffage_collection, 'generateur_chauffage').forEach((g, k) => {
      const gn = arr(inn?.generateur_chauffage_collection, 'generateur_chauffage')[k];
      const lib = (x) => enums.type_generateur_ch[x?.donnee_entree?.enum_type_generateur_ch_id];
      console.log(`   générateur ${k} ref : ${lib(g)} | ${JSON.stringify(garde(g.donnee_entree, ['enum_usage_generateur_id', 'position_volume_chauffe', 'presence_ventouse', 'pn', 'rpn', 'rpint', 'qp0', 'pveilleuse', 'scop', 'cop', 'tv_generateur_combustion_id', 'tv_scop_id', 'enum_methode_saisie_carac_sys_id']))} ${JSON.stringify(garde(g.donnee_intermediaire, ['rendement_generation', 'conso_ch', 'rendement_generation_stockage', 'cop']))}`);
      console.log(`              outil : ${lib(gn)} | ${JSON.stringify(garde(gn?.donnee_entree, ['enum_usage_generateur_id', 'position_volume_chauffe', 'presence_ventouse', 'pn', 'rpn', 'rpint', 'qp0', 'pveilleuse', 'scop', 'cop', 'tv_generateur_combustion_id', 'tv_scop_id', 'enum_methode_saisie_carac_sys_id']))} ${JSON.stringify(garde(gn?.donnee_intermediaire, ['rendement_generation', 'conso_ch', 'rendement_generation_stockage', 'cop']))}`);
    });
    arr(ir.emetteur_chauffage_collection, 'emetteur_chauffage').forEach((e, k) => {
      const en = arr(inn?.emetteur_chauffage_collection, 'emetteur_chauffage')[k];
      console.log(`   émetteur ${k} ref : ${JSON.stringify(garde(e.donnee_entree, ['enum_type_emission_distribution_id', 'enum_temp_distribution_ch_id', 'enum_periode_installation_emetteur_id', 'enum_equipement_intermittence_id']))} ${JSON.stringify(garde(e.donnee_intermediaire, ['rendement_emission', 'rendement_distribution', 'rendement_regulation', 'i0']))}`);
      console.log(`            outil : ${JSON.stringify(garde(en?.donnee_entree, ['enum_type_emission_distribution_id', 'enum_temp_distribution_ch_id', 'enum_periode_installation_emetteur_id', 'enum_equipement_intermittence_id']))} ${JSON.stringify(garde(en?.donnee_intermediaire, ['rendement_emission', 'rendement_distribution', 'rendement_regulation', 'i0']))}`);
    });
  });
}
