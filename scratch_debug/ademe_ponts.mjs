import { readFileSync } from 'node:fs';
import { ligneVersSimple } from '../validation/ademe.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const rows = readFileSync('refs/ademe_holdout.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const g = {};
for (const row of rows) {
  const { etat } = ligneVersSimple(row); if (!etat) continue;
  let r; try { r = compute(toEngine(etat)).result; } catch { continue; }
  const k = `${row.qualite_isolation_murs}|${row.periode_construction}`;
  (g[k] ??= []).push({ ours: r.deperditions.deperdition_pont_thermique, ref: row.deperditions_ponts_thermiques, murs: r.deperditions.deperdition_mur, refMurs: row.deperditions_murs, sh: row.surface_habitable_logement, niv: row.nombre_niveau_logement });
}
const med = (a) => { const t = a.filter(Number.isFinite).sort((x, y) => x - y); return t[Math.floor(t.length / 2)]; };
for (const [k, v] of Object.entries(g).filter(([, v]) => v.length >= 8).sort()) console.log(k.padEnd(28), String(v.length).padStart(3), 'ponts nous', med(v.map((x) => x.ours)).toFixed(0).padStart(4), 'ADEME', med(v.map((x) => x.ref)).toFixed(0).padStart(4), '| murs nous', med(v.map((x) => x.murs)).toFixed(0).padStart(4), 'ADEME', med(v.map((x) => x.refMurs)).toFixed(0).padStart(4), '| sh', med(v.map((x) => x.sh)));
