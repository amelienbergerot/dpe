// T-0069 : écarts entre les énumérations du moteur Open3CL 1.9.0 (DPE 2.6) et celles du dépôt officiel de l'observatoire (DPE 2.7, 2026-10-16).
//   node scratch_debug/enums_2_7.mjs   (nécessite refs/observatoire-dpe)
import { readFileSync } from 'node:fs';
import enums from '@open3cl/engine/enums.js';
import { FAM, ECS_FAM } from '../src/form.mjs';

const officiel = JSON.parse(readFileSync('refs/observatoire-dpe/modele_donnee/enums.json', 'utf8'));
const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const diffs = {};
let total = 0;
for (const [nom, table] of Object.entries(officiel)) {
  const local = enums[nom];
  if (!local || typeof table !== 'object' || Array.isArray(table)) continue;
  const d = { ajoutes: [], retires: [], changes: [] };
  for (const [id, lib] of Object.entries(table)) {
    if (!(id in local)) d.ajoutes.push(id);
    else if (norm(local[id]) !== norm(lib)) d.changes.push(`${id}: « ${local[id]} » -> « ${lib} »`);
  }
  for (const id of Object.keys(local)) if (!(id in table)) d.retires.push(id);
  if (d.ajoutes.length || d.retires.length || d.changes.length) {
    diffs[nom] = d;
    total += d.ajoutes.length + d.retires.length + d.changes.length;
  }
}
console.log(`${Object.keys(diffs).length} énumérations modifiées, ${total} entrées (moteur 1.9.0 -> modèle officiel DPE ${officiel.version ?? '?'})`);
for (const [nom, d] of Object.entries(diffs)) console.log(`  ${nom} : +${d.ajoutes.length} -${d.retires.length} ~${d.changes.length}`);
// identifiants utilisés par les catalogues de l'interface dont le libellé change
const utilises = new Map();
for (const f of Object.values(FAM)) for (const id of f.ids ?? []) utilises.set(`type_generateur_ch ${id}`, 1);
for (const f of Object.values(ECS_FAM)) for (const id of f.ids ?? []) utilises.set(`type_generateur_ecs ${id}`, 1);
const touches = [];
for (const [nom, d] of Object.entries(diffs))
  for (const c of d.changes) {
    const id = c.split(':')[0];
    if (utilises.has(`${nom} ${id}`)) touches.push(`${nom} ${c}`);
  }
console.log(`\nidentifiants des catalogues de l'interface dont le libellé change (${touches.length}) :`);
for (const t of touches.slice(0, 30)) console.log('  ' + t);
