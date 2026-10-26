// Contrôles de cohérence d'un DPE XML (export de l'outil) : géométrie, déperditions, ratios, comparaison à l'échantillon de DPE réels.
//   node scratch_debug/renov_coherence.mjs fichier.xml
import { readFileSync, readdirSync } from 'node:fs';
import enums from '@open3cl/engine/enums.js';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';

const lire = (f) => xmlParser.parse(readFileSync(f, 'utf8')).dpe;
const d = lire(process.argv[2]);
const cg = d.logement.caracteristique_generale;
const m = d.logement.meteo;
const env = d.logement.enveloppe;
const so = d.logement.sortie;
console.log('zone', enums.zone_climatique[m.enum_zone_climatique_id], '| altitude', enums.classe_altitude[m.enum_classe_altitude_id], '| matériaux anciens', m.batiment_materiaux_anciens);
console.log('mur matériau', enums.materiaux_structure_mur?.[3], '| doublage', enums.type_doublage?.[2]);
console.log('plancher bas type adjacence', enums.type_adjacence[5], '/', enums.type_adjacence[6], '| plafond', enums.type_adjacence[11]);
console.log('baie type 4/8', enums.type_baie?.[4], '/', enums.type_baie?.[8], '| fermeture 7', enums.type_fermeture[7]);
console.log('déperditions', JSON.stringify(so.deperdition));
const sh = Number(cg.surface_habitable_logement);
const dep = so.deperdition;
console.log('GV', dep.deperdition_enveloppe, 'W/K ; par m² habitable', (dep.deperdition_enveloppe / sh).toFixed(2), '; besoin chauffage kWh/m²', (Number(so.besoin_ch ?? 0) / sh).toFixed(0));
console.log('sortie', JSON.stringify(Object.fromEntries(Object.entries(so).filter(([k]) => /besoin|conso_ch$|ef_conso|emission|classe|apport|inertie/.test(k)))));
const pts = arr(env.pont_thermique_collection, 'pont_thermique');
console.log('ponts thermiques', pts.length, 'dont longueur totale', pts.reduce((s, p) => s + Number(p.donnee_entree?.l ?? 0), 0).toFixed(1), 'm ; déperdition', dep.deperdition_pont_thermique);

// ratios de déperdition par m² habitable dans l'échantillon réel (maisons, méthode 1)
const rat = [];
for (const dir of ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    try {
      const x = lire(`${dir}/${f}`);
      const c = x.logement?.caracteristique_generale;
      const s = x.logement?.sortie;
      if (String(c?.enum_methode_application_dpe_log_id) !== '1' || !s?.deperdition) continue;
      if (Number(c.annee_construction) > 1948) continue;
      rat.push(Number(s.deperdition.deperdition_enveloppe) / Number(c.surface_habitable_logement));
    } catch {
      /* fichier illisible : ignoré */
    }
  }
}
rat.sort((a, b) => a - b);
const q = (p) => rat[Math.floor(p * rat.length)].toFixed(2);
console.log(`maisons d’avant 1948 de l’échantillon (${rat.length}) : GV/m² quartiles ${q(0.25)} / ${q(0.5)} / ${q(0.75)}`);
