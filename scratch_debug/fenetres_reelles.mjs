// T-0068 : les hypothèses de fenêtres du mode simple (1,2 x 1,2 m, part vitrée / surface habitable) correspondent-elles aux DPE réels ?
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';
import { RATIO_VITRE, SURFACE_FENETRE } from '../src/simple.mjs';

const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * a.length)];
const M = [];
for (const dir of ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
    const cg = d.logement?.caracteristique_generale;
    if (String(cg?.enum_methode_application_dpe_log_id) !== '1') continue;
    const env = d.logement.enveloppe;
    const baies = arr(env.baie_vitree_collection, 'baie_vitree').map((b) => b.donnee_entree);
    const sh = Number(cg.surface_habitable_logement);
    const surf = baies.reduce((s, b) => s + Number(b.surface_totale_baie ?? 0), 0);
    const nb = baies.reduce((s, b) => s + Number(b.nb_baie || 1), 0);
    const per = arr(env.pont_thermique_collection, 'pont_thermique')
      .map((p) => p.donnee_entree)
      .filter((p) => String(p.enum_type_liaison_id) === '5')
      .reduce((s, p) => s + Number(p.l ?? 0), 0);
    if (sh > 0 && surf > 0) M.push({ ratio: surf / sh, surfMoy: surf / nb, nb, perParM2: per / surf, sh });
  }
}
console.log(`${M.length} maisons`);
console.log(`part vitrée / surface habitable : médiane ${med(M.map((m) => m.ratio)).toFixed(3)} (quartiles ${q(M.map((m) => m.ratio), 0.25).toFixed(3)} - ${q(M.map((m) => m.ratio), 0.75).toFixed(3)}) ; hypothèse RATIO_VITRE = ${RATIO_VITRE}`);
console.log(`surface moyenne d'une baie : médiane ${med(M.map((m) => m.surfMoy)).toFixed(2)} m² ; hypothèse ${(SURFACE_FENETRE.largeur * SURFACE_FENETRE.hauteur).toFixed(2)} m²`);
console.log(`périmètre de pont par m² de baie : médiane ${med(M.filter((m) => m.perParM2 > 0).map((m) => m.perParM2)).toFixed(2)} m/m² ; hypothèse ${(2 * (SURFACE_FENETRE.largeur + SURFACE_FENETRE.hauteur) / (SURFACE_FENETRE.largeur * SURFACE_FENETRE.hauteur)).toFixed(2)} m/m²`);
const parSh = [[0, 80], [80, 130], [130, 1e9]].map(([a, b]) => ({ a, b, r: M.filter((m) => m.sh >= a && m.sh < b).map((m) => m.ratio) }));
for (const p of parSh) console.log(`  surface ${p.a}-${p.b} m² : ${p.r.length} maisons, part vitrée médiane ${med(p.r).toFixed(3)}`);
