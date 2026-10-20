// T-0020 : comparaison poste par poste du DPE d'origine et de notre calcul.
import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState } from '../roundtrip_lib.mjs';
set_bug_for_bug_compat();
const f = process.argv[2] ?? 'refs/open3cl-engine/test/fixtures/2187E0982013C.xml';
const d = xmlParser.parse(readFileSync(f, 'utf8')).dpe;
const { st, reasons } = dpeToState(d);
const l = console.log; console.log = console.error = console.warn = () => {};
const dpe = buildDpe(st); dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
const mine = calcul_3cl(dpe);
console.log = l;
const flat = (o, p = '') => Object.entries(o ?? {}).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, p + k + '.') : [[p + k, v]]));
const ref = Object.fromEntries(flat(d.logement.sortie)), me = Object.fromEntries(flat(mine.logement.sortie));
console.log('reasons', reasons);
const rows = Object.keys(ref).filter((k) => typeof ref[k] === 'number' && typeof me[k] === 'number' && Math.abs(ref[k]) > 1e-6)
  .map((k) => ({ k, r: ref[k], m: me[k], d: (me[k] - ref[k]) / ref[k] })).filter((x) => Math.abs(x.d) > 0.03).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
for (const x of rows.slice(0, 40)) console.log(x.k.padEnd(60), String(x.r.toFixed ? x.r.toFixed(2) : x.r).padStart(12), String(x.m.toFixed(2)).padStart(12), (x.d * 100).toFixed(1) + ' %');
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const show = (name, dd) => dd.forEach((m) => console.log(name, JSON.stringify({ d: m.donnee_entree?.description, adj: m.donnee_entree?.enum_type_adjacence_id, s: m.donnee_entree?.surface_paroi_opaque, tot: m.donnee_entree?.surface_paroi_totale, mat: m.donnee_entree?.enum_materiaux_structure_mur_id, ep: m.donnee_entree?.epaisseur_structure, iso: m.donnee_entree?.enum_type_isolation_id, meth: m.donnee_entree?.enum_methode_saisie_u_id, u0meth: m.donnee_entree?.enum_methode_saisie_u0_id, u0: m.donnee_intermediaire?.u0, u: m.donnee_intermediaire?.u, b: m.donnee_intermediaire?.b, doubl: m.donnee_entree?.enum_type_doublage_id, ancienne: m.donnee_entree?.paroi_ancienne })));
console.log('--- murs DPE'); show('ref ', arr(d.logement.enveloppe.mur_collection, 'mur'));
console.log('--- murs nôtres'); show('mine', arr(mine.logement.enveloppe.mur_collection, 'mur'));
console.log('meteo ref', JSON.stringify(d.logement.meteo), 'mine', JSON.stringify(mine.logement.meteo));
console.log('cg', JSON.stringify(d.logement.caracteristique_generale));
