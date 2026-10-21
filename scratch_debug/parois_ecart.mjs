// T-0071 : paroi par paroi, U et surface du DPE d'origine contre l'outil (variante A), pour comprendre un écart de déperditions.
import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, resoudreEnduit, arr } from '../roundtrip_lib.mjs';
set_bug_for_bug_compat();
for (const id of process.argv.slice(2)) {
  const d = xmlParser.parse(readFileSync(`dpe_reels/xml_ademe/${id}.xml`, 'utf8')).dpe;
  const { st } = dpeToState(d);
  resoudreEnduit(st, d.logement.sortie);
  const dpe = buildDpe(st);
  const log = console.log;
  console.log = console.error = console.warn = () => {};
  dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
  const out = calcul_3cl(dpe);
  console.log = log;
  console.log(`\n== ${id}`);
  for (const [coll, nom, uk] of [['mur_collection', 'mur', 'umur'], ['plancher_bas_collection', 'plancher_bas', 'upb'], ['plancher_haut_collection', 'plancher_haut', 'uph']]) {
    const r = arr(d.logement.enveloppe[coll], nom);
    const n = arr(out.logement.enveloppe[coll], nom);
    r.forEach((x, i) => {
      const y = n[i];
      const de = x.donnee_entree;
      const f = (p) => `U ${Number(p.donnee_intermediaire?.[uk]).toFixed(2)} S ${Number(p.donnee_entree.surface_paroi_opaque ?? p.donnee_entree.surface_paroi_totale ?? p.donnee_entree.surface_aiu ?? 0).toFixed(1)} b ${p.donnee_intermediaire?.b ?? ''}`;
      console.log(`  ${nom} ${i} ref ${f(x)} | outil ${y ? f(y) : '-'} | adj ${de.enum_type_adjacence_id} iso ${de.enum_type_isolation_id} méthode_u ${de.enum_methode_saisie_u_id} mat ${de.enum_materiaux_structure_mur_id ?? ''} ép ${de.epaisseur_structure ?? ''} épiso ${de.epaisseur_isolation ?? ''} période ${de.enum_periode_isolation_id ?? ''} | u0 ${de.enum_methode_saisie_u0_id ?? ''} ${de.umur0_saisi ?? ''}`);
    });
  }
}
