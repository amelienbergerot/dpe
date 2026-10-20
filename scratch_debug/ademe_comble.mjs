// Biais du mode simple selon le type de combles (perdus / aménagés).
import { readFileSync } from 'node:fs';
import { ligneVersSimple } from '../validation/ademe.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse);
const g = {};
for (const row of rows) {
  const { etat } = ligneVersSimple(row); if (!etat) continue;
  let r; try { r = compute(toEngine(etat)).result; } catch { continue; }
  const k = etat.simple.comble;
  (g[k] ??= []).push({ e: (r.energie.kwhEpM2 - row.conso_5_usages_par_m2_ep) / row.conso_5_usages_par_m2_ep, cl: r.energie.classe === row.etiquette_dpe, dph: r.deperditions.deperdition_plancher_haut / row.deperditions_planchers_hauts });
}
const med = (a) => { const t = a.filter(Number.isFinite).sort((x, y) => x - y); return t[Math.floor(t.length / 2)]; };
for (const [k, v] of Object.entries(g)) console.log(k.padEnd(8), v.length, 'biais médian', (med(v.map((x) => x.e)) * 100).toFixed(1) + ' %', '| même étiquette', Math.round(v.filter((x) => x.cl).length / v.length * 100) + ' %', '| déperdition toiture ours/ADEME', med(v.map((x) => x.dph)).toFixed(2));
