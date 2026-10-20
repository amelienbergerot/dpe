// Vérifie que le moteur reproduit un DPE à partir des seules données d'entrée
// (on retire donnee_intermediaire et sortie de chaque DPE maison).
// Usage : node strip_check.mjs <dossier_fixtures> [fichier_squelette_json_sortie]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { calcul_3cl } from '@open3cl/engine';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';

if (process.env.COMPAT === '1') set_bug_for_bug_compat();

const dir = process.argv[2];
const skeletonOut = process.argv[3];
const log = console.log;
const mute = () => (console.log = console.error = console.warn = () => {});
const unmute = () => (console.log = log);

function strip(node) {
  if (Array.isArray(node)) return node.map(strip);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sortie') continue;
      if (k === 'donnee_intermediaire') {
        out[k] = {};
        continue;
      }
      out[k] = strip(v);
    }
    return out;
  }
  return node;
}

const rel = (a, b) => (a ? Math.abs(b - a) / Math.abs(a) : NaN);
let n = 0;
let okEp = 0;
let sameClass = 0;
let errors = 0;

for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  mute();
  try {
    const dpe = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
    if (String(dpe.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') {
      unmute();
      continue;
    }
    const ref = dpe.logement.sortie;
    const input = strip(dpe);
    if (skeletonOut && f === '2222E0038813S.xml') {
      writeFileSync(skeletonOut, JSON.stringify(input, null, 1));
    }
    const out = calcul_3cl(input);
    n++;
    const c = out?.logement?.sortie;
    if (!c) {
      errors++;
    } else {
      if (rel(ref.ep_conso.ep_conso_5_usages_m2, c.ep_conso.coeff_2_3_ep_conso_5_usages_m2) <= 0.05) okEp++;
      if (ref.ep_conso.classe_bilan_dpe === c.ep_conso.coeff_2_3_classe_bilan_dpe) sameClass++;
    }
  } catch (e) {
    errors++;
  }
  unmute();
}
console.log(`entrées seules : ${n} maisons, erreurs ${errors}, EP ±5 % : ${okEp}/${n}, même classe : ${sameClass}/${n}`);
