// Quels champs de donnee_intermediaire le moteur lit-il comme des entrées ?
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { calcul_3cl } from '@open3cl/engine';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
set_bug_for_bug_compat();
const dir = process.argv[2];
const log = console.log;
const mute = () => (console.log = console.error = console.warn = () => {});
const unmute = () => (console.log = log);

const dpes = [];
mute();
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const dpe = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(dpe.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) === '1') dpes.push(dpe);
}
unmute();

// variantes : on ne garde de donnee_intermediaire que les clés autorisées
function variant(node, allowed) {
  if (Array.isArray(node)) return node.map((n) => variant(n, allowed));
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sortie') continue;
      if (k === 'donnee_intermediaire') {
        const di = {};
        if (v && typeof v === 'object') for (const [dk, dv] of Object.entries(v)) if (allowed.has(dk)) di[dk] = dv;
        out[k] = di;
        continue;
      }
      out[k] = variant(v, allowed);
    }
    return out;
  }
  return node;
}

const allKeys = new Set();
(function collect(n) {
  if (Array.isArray(n)) return n.forEach(collect);
  if (n && typeof n === 'object') {
    for (const [k, v] of Object.entries(n)) {
      if (k === 'donnee_intermediaire' && v && typeof v === 'object') Object.keys(v).forEach((x) => allKeys.add(x));
      else collect(v);
    }
  }
})(dpes);

const rel = (a, b) => (a ? Math.abs(b - a) / Math.abs(a) : NaN);
function score(allowed) {
  let ok = 0;
  mute();
  for (const dpe of dpes) {
    try {
      const ref = dpe.logement.sortie.ep_conso.ep_conso_5_usages_m2;
      const out = calcul_3cl(variant(dpe, allowed));
      const v = out?.logement?.sortie?.ep_conso?.coeff_2_3_ep_conso_5_usages_m2;
      if (rel(ref, v) <= 0.05) ok++;
    } catch (e) {}
  }
  unmute();
  return ok;
}

const base = score(new Set());
const full = score(allKeys);
console.log(`n=${dpes.length} clés distinctes=${allKeys.size} base(aucune)=${base} toutes=${full}`);
const gains = [];
for (const k of allKeys) {
  const s = score(new Set([k]));
  if (s !== base) gains.push([k, s - base]);
}
gains.sort((a, b) => b[1] - a[1]);
console.log(JSON.stringify(gains));
