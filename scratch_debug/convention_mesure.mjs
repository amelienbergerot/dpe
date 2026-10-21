// T-0072 : les dimensions des DPE réels sont-elles prises à l'intérieur ou à l'extérieur des murs ?
// Indice : pour une maison de plain-pied, rapport entre la surface du plancher bas déclarée et la surface habitable (intérieur : proche de 1 ; extérieur : nettement plus grand),
// et rapport entre le périmètre de murs (surface totale des murs / hauteur sous plafond) et le périmètre du plancher bas (perimetre_ue).
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr } from '../roundtrip_lib.mjs';

const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * a.length)];
const rS = [];
const rP = [];
const rCarre = [];
for (const dir of ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
    const cg = d.logement?.caracteristique_generale;
    if (String(cg?.enum_methode_application_dpe_log_id) !== '1' || Number(cg.nombre_niveau_logement) !== 1) continue;
    const env = d.logement.enveloppe;
    const pbs = arr(env.plancher_bas_collection, 'plancher_bas').map((p) => p.donnee_entree);
    const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree);
    const sh = Number(cg.surface_habitable_logement);
    const hsp = Number(cg.hsp) || 2.5;
    const sPb = pbs.filter((p) => ['5', '3', '6'].includes(String(p.enum_type_adjacence_id))).reduce((s, p) => s + Number(p.surface_paroi_opaque ?? 0), 0);
    const pUe = pbs.reduce((s, p) => s + Number(p.perimetre_ue ?? 0), 0);
    const sMurs = murs.filter((m) => String(m.enum_type_adjacence_id) === '1').reduce((s, m) => s + Number(m.surface_paroi_totale ?? 0), 0);
    if (sh > 20 && sPb > 0 && pbs.length === 1) {
      rS.push(sPb / sh);
      if (pUe > 0 && sMurs > 0) rP.push(sMurs / hsp / pUe);
      rCarre.push((sMurs / hsp) / (4 * Math.sqrt(sPb)));
    }
  }
}
console.log(`${rS.length} maisons de plain-pied avec un seul plancher bas`);
console.log(`surface du plancher bas / surface habitable : médiane ${med(rS).toFixed(2)} (quartiles ${q(rS, 0.25).toFixed(2)} à ${q(rS, 0.75).toFixed(2)})`);
console.log(`périmètre des murs extérieurs (surface totale / hsp) / périmètre du plancher bas : médiane ${med(rP).toFixed(2)} (quartiles ${q(rP, 0.25).toFixed(2)} à ${q(rP, 0.75).toFixed(2)}) sur ${rP.length} maisons`);
console.log(`périmètre des murs / périmètre d'un carré de même surface : médiane ${med(rCarre).toFixed(2)}`);

// murs : maisons de plain-pied dont tous les murs donnent sur l'extérieur (aucune mitoyenneté) : périmètre / périmètre d'un carré de même surface habitable
const rTous = [];
const rRect = [];
for (const dir of ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
    const cg = d.logement?.caracteristique_generale;
    if (String(cg?.enum_methode_application_dpe_log_id) !== '1' || Number(cg.nombre_niveau_logement) !== 1) continue;
    const murs = arr(d.logement.enveloppe.mur_collection, 'mur').map((m) => m.donnee_entree);
    if (!murs.length || !murs.every((m) => String(m.enum_type_adjacence_id) === '1')) continue;
    const sh = Number(cg.surface_habitable_logement);
    const hsp = Number(cg.hsp) || 2.5;
    const P = murs.reduce((s, m) => s + Number(m.surface_paroi_totale), 0) / hsp;
    rTous.push(P / (4 * Math.sqrt(sh)));
    // hauteur moyenne apparente si on suppose un rectangle 1 : 1,4 : périmètre = 2(a+b), surface = ab, b = 1,4a
    const a = Math.sqrt(sh / 1.4);
    rRect.push(P / (2 * (a + 1.4 * a)));
  }
}
console.log(`\n${rTous.length} maisons de plain-pied sans mur mitoyen : périmètre des murs / (4 racine de la surface habitable) : médiane ${med(rTous).toFixed(3)} (quartiles ${q(rTous, 0.25).toFixed(3)} à ${q(rTous, 0.75).toFixed(3)})`);
console.log(`  par rapport à un rectangle 1 : 1,4 : ${med(rRect).toFixed(3)}`);
console.log('  repères : mesure à l’intérieur, un rectangle 1 : 1,4 donne 1,03 ; mesure à l’extérieur (murs de 30 cm), le périmètre est plus grand de 8 x 0,3 = 2,4 m soit environ + 6 % pour 100 m².');
