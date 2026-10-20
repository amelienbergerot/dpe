import { readFileSync } from 'node:fs';
import { ligneVersSimple } from '../validation/ademe.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const rows = readFileSync('dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const out = [];
for (const row of rows) {
  const { etat } = ligneVersSimple(row); if (!etat) continue;
  let ep; try { ep = compute(toEngine(etat)).result.energie.kwhEpM2; } catch { continue; }
  out.push({ row, e: (ep - row.conso_5_usages_par_m2_ep) / row.conso_5_usages_par_m2_ep, ep });
}
const med = (a) => { const t = [...a].sort((x, y) => x - y); return t[Math.floor(t.length / 2)]; };
const by = (nom, f) => { const g = {}; out.forEach((o) => (g[f(o.row)] ??= []).push(o.e)); console.log('\n' + nom); for (const [k, v] of Object.entries(g).sort()) console.log('  ', String(k).padEnd(34), String(v.length).padStart(3), 'biais médian', (med(v) * 100).toFixed(0).padStart(4), '%'); };
by('qualité murs', (r) => r.qualite_isolation_murs);
by('qualité menuiseries', (r) => r.qualite_isolation_menuiseries);
by('période', (r) => r.periode_construction);
by('niveaux', (r) => r.nombre_niveau_logement);
by('énergie principale', (r) => r.type_energie_n1);
by('surface', (r) => (r.surface_habitable_logement < 80 ? '<80' : r.surface_habitable_logement < 120 ? '80-120' : '>120'));
by('étiquette ADEME', (r) => r.etiquette_dpe);
by('comble', (r) => (r.qualite_isolation_plancher_haut_comble_perdu ? 'perdu' : 'amenagé/terrasse'));
console.log('\nglobal', (med(out.map((o) => o.e)) * 100).toFixed(1));
