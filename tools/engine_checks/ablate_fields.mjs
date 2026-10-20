// Ablation : quels champs donnee_entree influencent le résultat du moteur ?
// Base = DPE sans sorties, donnee_intermediaire vide sauf umur0/pn/k/scop.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { calcul_3cl } from '@open3cl/engine';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
set_bug_for_bug_compat();
const dir = process.argv[2];
const outFile = process.argv[3];
const log = console.log;
const mute = () => (console.log = console.error = console.warn = () => {});
const unmute = () => (console.log = log);
const KEEP = new Set(['umur0', 'pn', 'k', 'scop']);

function base(node) {
  if (Array.isArray(node)) return node.map(base);
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sortie') continue;
      if (k === 'donnee_intermediaire') {
        const di = {};
        if (v && typeof v === 'object') for (const [dk, dv] of Object.entries(v)) if (KEEP.has(dk)) di[dk] = dv;
        out[k] = di;
        continue;
      }
      out[k] = base(v);
    }
    return out;
  }
  return node;
}
// retire la clé path (ex: "mur.donnee_entree.enum_type_isolation_id") dans tous les noeuds
function ablate(node, target, trail = []) {
  if (Array.isArray(node)) return node.map((n) => ablate(n, target, trail));
  if (node && typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      const p = [...trail, k];
      if (p.join('.') === target) continue;
      out[k] = ablate(v, target, p);
    }
    return out;
  }
  return node;
}
function paths(node, trail, set) {
  if (Array.isArray(node)) return node.forEach((n) => paths(n, trail, set));
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const p = [...trail, k];
      if (v && typeof v === 'object') paths(v, p, set);
      else if (trail.includes('donnee_entree')) set.add(p.slice(p.indexOf('donnee_entree') - 1).join('.'));
    }
  }
}
function trailFix(p) { return p; }

const dpes = [];
mute();
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) === '1') dpes.push(base(d));
}
unmute();

// chemins complets "logement.enveloppe.mur_collection.mur.donnee_entree.x"
const full = new Set();
(function walk(n, trail) {
  if (Array.isArray(n)) return n.forEach((x) => walk(x, trail));
  if (n && typeof n === 'object') {
    for (const [k, v] of Object.entries(n)) {
      const p = [...trail, k];
      if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p);
      else if (Array.isArray(v)) walk(v, p);
      else if (p.includes('donnee_entree') || p[0] === 'logement' && p.length <= 3 && (p[1] === 'caracteristique_generale' || p[1] === 'meteo')) full.add(p.join('.'));
    }
  }
})(dpes, []);

function run(d) {
  mute();
  try {
    const o = calcul_3cl(JSON.parse(JSON.stringify(d)));
    unmute();
    return o?.logement?.sortie?.ep_conso?.ep_conso_5_usages_m2 ?? null;
  } catch (e) { unmute(); return null; }
}
const ref = dpes.map(run);
const res = [];
for (const p of full) {
  const parts = p.split('.');
  // dpes est un tableau racine : les chemins sont relatifs à chaque dpe -> on retire le préfixe d'index
  let changed = 0, broke = 0;
  dpes.forEach((d, i) => {
    const v = run(ablate(d, parts.join('.'), []));
    if (v === null && ref[i] !== null) broke++;
    else if (ref[i] && v !== null && Math.abs(v - ref[i]) / ref[i] > 0.005) changed++;
  });
  if (changed + broke > 0) res.push([p, changed, broke]);
}
res.sort((a, b) => b[1] + b[2] - (a[1] + a[2]));
writeFileSync(outFile, JSON.stringify({ n: dpes.length, base_ok: ref.filter((x) => x !== null).length, res }, null, 1));
console.log('ablation terminée', dpes.length, res.length);
