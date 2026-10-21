// T-0066 : ponts thermiques du formulaire (générés depuis la géométrie) contre ceux des DPE réels, par type de liaison.
//   node scratch_debug/ponts_analyse.mjs [dossier=dpe_reels/xml_ademe] [--csv=sortie.json]
// Pour chaque maison rejouable : longueur et déperdition (k x l) par liaison dans le DPE d'origine et dans l'outil (variante C).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, resoudreEnduit, projeterSurFormulaire, arr } from '../roundtrip_lib.mjs';

set_bug_for_bug_compat();
const dir = process.argv.find((a, i) => i > 1 && !a.startsWith('--')) ?? 'dpe_reels/xml_ademe';
const sortie = process.argv.find((a) => a.startsWith('--csv='))?.slice(6);
const LIAISONS = { 1: 'plancher bas / mur', 2: 'plancher intermédiaire / mur', 3: 'plancher haut / mur', 4: 'refend / mur', 5: 'menuiserie / mur' };
const maisons = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d);
  if (reasons.length) continue;
  resoudreEnduit(st, d.logement.sortie);
  const dpe = buildDpe(projeterSurFormulaire(st));
  let calcule;
  const muet = console.log;
  console.log = console.error = console.warn = () => {};
  try {
    dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
    calcule = calcul_3cl(dpe);
  } catch {
    calcule = null;
  }
  console.log = muet;
  if (!calcule?.logement?.sortie) continue;
  const lire = (pts) => {
    const out = {};
    for (const p of pts) {
      const t = String(p.donnee_entree.enum_type_liaison_id);
      const l = Number(p.donnee_entree.l ?? 0);
      const k = Number(p.donnee_intermediaire?.k ?? p.donnee_entree.k ?? 0);
      const o = (out[t] ??= { n: 0, l: 0, w: 0 });
      o.n++;
      o.l += l;
      o.w += l * k;
    }
    return out;
  };
  maisons.push({
    id: f.replace('.xml', ''),
    annee: Number(d.logement.caracteristique_generale.annee_construction),
    niveaux: Number(st.niveaux),
    pbTypes: st.planchersBas.map((p) => `${p.type}/${p.adjacence}`),
    phTypes: st.planchersHauts.map((p) => `${p.type}/${p.adjacence}`),
    murIso: st.murs.map((m) => m.isolation?.methode ?? m.isolation?.type ?? '?'),
    nMurs: st.murs.length,
    perim: st.murs.reduce((t, m) => t + Number(m.longueur), 0),
    ref: lire(arr(d.logement.enveloppe.pont_thermique_collection, 'pont_thermique')),
    new: lire(arr(calcule.logement.enveloppe.pont_thermique_collection, 'pont_thermique')),
    refTotal: Number(d.logement.sortie.deperdition?.deperdition_pont_thermique),
    newTotal: Number(calcule.logement.sortie.deperdition?.deperdition_pont_thermique)
  });
}
if (sortie) writeFileSync(sortie, JSON.stringify(maisons));
console.log(`${maisons.length} maisons`);
const med = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
console.log('liaison'.padEnd(32), 'DPE: maisons / long. méd / W/K méd / k moyen pondéré  ||  outil: maisons / long. méd / W/K méd / k moyen pondéré');
for (const t of Object.keys(LIAISONS)) {
  const cell = (cle) => {
    const a = maisons.filter((m) => m[cle][t]);
    const L = a.reduce((s, m) => s + m[cle][t].l, 0);
    const W = a.reduce((s, m) => s + m[cle][t].w, 0);
    return `${String(a.length).padStart(3)} / ${med(a.map((m) => m[cle][t].l)).toFixed(1).padStart(5)} / ${med(a.map((m) => m[cle][t].w)).toFixed(1).padStart(5)} / ${(W / (L || 1)).toFixed(2)}`;
  };
  console.log(`${t} ${LIAISONS[t]}`.padEnd(32), cell('ref'), ' || ', cell('new'));
}
const rapports = maisons.filter((m) => m.refTotal > 0).map((m) => m.newTotal / m.refTotal);
console.log(`déperdition totale des ponts : rapport outil / DPE médian ${med(rapports).toFixed(2)} ; maisons à rapport > 1,5 : ${rapports.filter((r) => r > 1.5).length}, < 0,67 : ${rapports.filter((r) => r < 0.67).length} sur ${rapports.length}`);
