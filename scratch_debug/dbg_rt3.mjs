import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from './src/builder.mjs';
import { dpeToState, arr } from './roundtrip_lib.mjs';
set_bug_for_bug_compat();
const [f, what] = process.argv.slice(2);
const d = xmlParser.parse(readFileSync('/home/claude/refs/open3cl-engine/test/fixtures/' + f + '.xml', 'utf8')).dpe;
const { st } = dpeToState(d);
function quiet(fn) { const l = [console.log, console.error, console.warn]; console.log = console.error = console.warn = () => {}; try { return fn(); } finally { [console.log, console.error, console.warn] = l; } }
const strip = (x) => { const c = JSON.parse(JSON.stringify(x)); (function w(n) { if (Array.isArray(n)) return n.forEach(w); if (n && typeof n === 'object') { delete n.sortie; if (n.donnee_intermediaire) { const k = {}; for (const y of ['umur0','pn','k','scop']) if (n.donnee_intermediaire[y] !== undefined) k[y] = n.donnee_intermediaire[y]; n.donnee_intermediaire = k; } Object.values(n).forEach(w); } })(c); return c; };
const orig = quiet(() => calcul_3cl(strip(d)));
const mineIn = buildDpe(st); mineIn.logement.enveloppe.inertie = new Inertie().calculateInertie(mineIn.logement.enveloppe);
const mine = quiet(() => calcul_3cl(mineIn));
const o = orig.logement, m = mine.logement;
const show = (title, a, b) => { console.log('--', title); console.log(' orig', JSON.stringify(a)); console.log(' mine', JSON.stringify(b)); };
if (what === 'mur') arr(o.enveloppe.mur_collection, 'mur').forEach((x, i) => { const y = arr(m.enveloppe.mur_collection, 'mur')[i]; show('mur ' + i + ' ' + x.donnee_entree.description.slice(0, 90), { de: x.donnee_entree, di: x.donnee_intermediaire }, { de: y.donnee_entree, di: y.donnee_intermediaire }); });
if (what === 'pb') arr(o.enveloppe.plancher_bas_collection, 'plancher_bas').forEach((x, i) => { const y = arr(m.enveloppe.plancher_bas_collection, 'plancher_bas')[i]; show('pb ' + i, { de: x.donnee_entree, di: x.donnee_intermediaire }, { de: y.donnee_entree, di: y.donnee_intermediaire }); });
if (what === 'vent') { const x = arr(o.ventilation_collection, 'ventilation')[0], y = arr(m.ventilation_collection, 'ventilation')[0]; show('ventilation', { de: x.donnee_entree, di: x.donnee_intermediaire }, { de: y.donnee_entree, di: y.donnee_intermediaire });
  show('baie joints', arr(o.enveloppe.baie_vitree_collection, 'baie_vitree').map((b) => b.donnee_entree.presence_joint), arr(m.enveloppe.baie_vitree_collection, 'baie_vitree').map((b) => b.donnee_entree.presence_joint)); }
if (what === 'ecs') { const x = arr(o.installation_ecs_collection, 'installation_ecs')[0], y = arr(m.installation_ecs_collection, 'installation_ecs')[0];
  show('ecs install', { de: x.donnee_entree, di: x.donnee_intermediaire }, { de: y.donnee_entree, di: y.donnee_intermediaire });
  const gx = arr(x.generateur_ecs_collection, 'generateur_ecs')[0], gy = arr(y.generateur_ecs_collection, 'generateur_ecs')[0];
  show('ecs gen', { de: gx.donnee_entree, di: gx.donnee_intermediaire }, { de: gy.donnee_entree, di: gy.donnee_intermediaire });
  show('besoin', o.sortie.apport_et_besoin.besoin_ecs, m.sortie.apport_et_besoin.besoin_ecs); }
