// Écart par poste de déperdition entre notre mode simple et l'ADEME (médiane des rapports), global et par groupe.
import { readFileSync } from 'node:fs';
import { ligneVersSimple } from '../validation/ademe.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const fichier = process.argv[2] ?? 'refs/ademe_holdout.jsonl';
const rows = readFileSync(fichier, 'utf8').trim().split('\n').map(JSON.parse);
const POSTES = [['murs', 'deperdition_mur', 'deperditions_murs'], ['plancher bas', 'deperdition_plancher_bas', 'deperditions_planchers_bas'], ['plancher haut', 'deperdition_plancher_haut', 'deperditions_planchers_hauts'],
  ['baies', 'deperdition_baie_vitree', 'deperditions_baies_vitrees'], ['portes', 'deperdition_porte', 'deperditions_portes'], ['ponts', 'deperdition_pont_thermique', 'deperditions_ponts_thermiques'],
  ['air', 'deperdition_renouvellement_air', 'deperditions_renouvellement_air'], ['enveloppe', 'deperdition_enveloppe', 'deperditions_enveloppe']];
const out = [];
for (const row of rows) {
  const { etat } = ligneVersSimple(row); if (!etat) continue;
  let r; try { r = compute(toEngine(etat)).result; } catch { continue; }
  out.push({ row, d: r.deperditions, besoin: r.energie, ep: r.energie.kwhEpM2 });
}
const med = (a) => { const t = a.filter(Number.isFinite).sort((x, y) => x - y); return t[Math.floor(t.length / 2)]; };
const tab = (nom, filtre) => {
  const sel = out.filter(filtre);
  console.log(`\n${nom} (${sel.length})`);
  for (const [lib, cle, cleRef] of POSTES) {
    const ratios = sel.map((o) => o.d[cle] / o.row[cleRef]);
    console.log('  ', lib.padEnd(14), 'ours/ADEME médian', med(ratios).toFixed(2), '| somme', (sel.reduce((a, o) => a + o.d[cle], 0) / sel.reduce((a, o) => a + (o.row[cleRef] || 0), 0)).toFixed(2));
  }
  console.log('   EP ours/ADEME médian', med(sel.map((o) => o.ep / o.row.conso_5_usages_par_m2_ep)).toFixed(2));
};
tab('toutes', () => true);
tab('murs insuffisante', (o) => o.row.qualite_isolation_murs === 'insuffisante');
tab('murs très bonne', (o) => o.row.qualite_isolation_murs === 'très bonne');
tab('combles aménagés/terrasse', (o) => !o.row.qualite_isolation_plancher_haut_comble_perdu);
tab('combles perdus', (o) => !!o.row.qualite_isolation_plancher_haut_comble_perdu);
const q = (a, p) => { const t = a.filter(Number.isFinite).sort((x, y) => x - y); return t[Math.floor((t.length - 1) * p)]; };
for (const [nom, f] of [['insuffisante', (o) => o.row.qualite_isolation_murs === 'insuffisante'], ['moyenne', (o) => o.row.qualite_isolation_murs === 'moyenne'], ['bonne', (o) => o.row.qualite_isolation_murs === 'bonne']]) {
  const r = out.filter(f).map((o) => o.d.deperdition_mur / o.row.deperditions_murs);
  console.log('\nratio murs ours/ADEME', nom, 'quantiles 10/25/50/75/90 :', [0.1, 0.25, 0.5, 0.75, 0.9].map((p) => q(r, p).toFixed(2)).join(' / '));
  const periodes = {};
  out.filter(f).forEach((o) => (periodes[o.row.periode_construction] ??= []).push(o.d.deperdition_mur / o.row.deperditions_murs));
  console.log('  par période :', Object.entries(periodes).map(([p, v]) => `${p} ${v.length}:${q(v, 0.5).toFixed(2)}`).join(' | '));
}
// ADEME : U moyen des murs implicite = deperditions_murs / (surface murs estimée par notre géométrie)
const rows2 = out.filter((o) => o.row.qualite_isolation_murs === 'insuffisante' && o.row.periode_construction === 'avant 1948');
console.log('\navant 1948 insuffisante : n', rows2.length, 'nos W/K murs médian', q(rows2.map((o) => o.d.deperdition_mur), 0.5).toFixed(0), 'ADEME médian', q(rows2.map((o) => o.row.deperditions_murs), 0.5).toFixed(0), 'surface hab médiane', q(rows2.map((o) => o.row.surface_habitable_logement), 0.5));
