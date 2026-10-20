// Détail d'un DPE : surface totale / opaque de chaque mur et ouvertures qui lui sont rattachées (T-0059).
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
const f = process.argv[2] ?? '2387E0715833M.xml';
const d = xmlParser.parse(readFileSync(`refs/open3cl-engine/test/fixtures/${f}`, 'utf8')).dpe;
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const env = d.logement.enveloppe;
const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree);
const baies = arr(env.baie_vitree_collection, 'baie_vitree').map((m) => m.donnee_entree);
const portes = arr(env.porte_collection, 'porte').map((m) => m.donnee_entree);
murs.forEach((m, i) => {
  const b = baies.filter((x) => String(x.reference_paroi) === String(m.reference));
  const p = portes.filter((x) => String(x.reference_paroi) === String(m.reference));
  const sb = b.reduce((a, x) => a + x.surface_totale_baie, 0), sp = p.reduce((a, x) => a + x.surface_porte * (x.nb_porte ?? 1), 0);
  console.log(`${i} ${m.reference} adj${m.enum_type_adjacence_id} total ${m.surface_paroi_totale} opaque ${m.surface_paroi_opaque} | total-opaque ${(m.surface_paroi_totale - m.surface_paroi_opaque).toFixed(2)} | baies ${sb.toFixed(2)} (${b.length}) portes ${sp.toFixed(2)} (${p.length})`);
});
console.log('références des baies :', baies.map((x) => x.reference_paroi).join(','), '| murs :', murs.map((m) => m.reference).join(','));
