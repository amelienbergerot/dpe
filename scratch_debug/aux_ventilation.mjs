// T-0065 : auxiliaires (ventilation, génération, distribution) du DPE d'origine contre ceux de l'outil (variante C), sur les XML de l'observatoire.
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { buildDpe } from '../src/builder.mjs';
import { dpeToState, run, resoudreEnduit, projeterSurFormulaire, arr } from '../roundtrip_lib.mjs';

set_bug_for_bug_compat();
const dir = 'dpe_reels/xml_ademe';
const lignes = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d);
  if (reasons.length) continue;
  resoudreEnduit(st, d.logement.sortie);
  const so = run(buildDpe(projeterSurFormulaire(st)));
  if (!so) continue;
  const ref = d.logement.sortie.ep_conso;
  const v = arr(d.logement.ventilation_collection, 'ventilation')[0]?.donnee_entree ?? {};
  const aux = (o, k) => Number(o[`ep_conso_auxiliaire_${k}`] ?? 0);
  lignes.push({
    id: f.replace('.xml', ''),
    vent: v.enum_type_ventilation_id,
    surf: Number(d.logement.caracteristique_generale.surface_habitable_logement),
    refVent: aux(ref, 'ventilation'),
    newVent: aux(so.ep_conso, 'ventilation'),
    refGen: aux(ref, 'generation_ch') + aux(ref, 'generation_ecs'),
    newGen: aux(so.ep_conso, 'generation_ch') + aux(so.ep_conso, 'generation_ecs'),
    refDis: aux(ref, 'distribution_ch') + aux(ref, 'distribution_ecs'),
    newDis: aux(so.ep_conso, 'distribution_ch') + aux(so.ep_conso, 'distribution_ecs'),
    refTot: Number(ref.ep_conso_5_usages),
    newTot: Number(so.ep_conso.ep_conso_5_usages)
  });
}
const somme = (a, k) => a.reduce((s, x) => s + x[k], 0);
console.log(`${lignes.length} maisons`);
for (const k of ['Vent', 'Gen', 'Dis'])
  console.log(`auxiliaire ${k} : DPE ${Math.round(somme(lignes, 'ref' + k))} | outil ${Math.round(somme(lignes, 'new' + k))} kWh ep (somme) ; maisons à écart > 100 kWh : ${lignes.filter((x) => Math.abs(x['new' + k] - x['ref' + k]) > 100).length}`);
console.log('part des auxiliaires dans l’EP du DPE :', ((100 * (somme(lignes, 'refVent') + somme(lignes, 'refGen') + somme(lignes, 'refDis'))) / somme(lignes, 'refTot')).toFixed(1), '%');
const par = {};
for (const x of lignes) {
  const e = x.newVent - x.refVent;
  const k = `ventilation type ${x.vent}`;
  (par[k] ??= []).push({ e, rapport: x.refVent ? x.newVent / x.refVent : NaN });
}
for (const [k, a] of Object.entries(par)) {
  const r = a.map((x) => x.rapport).filter(Number.isFinite).sort((p, q) => p - q);
  console.log(k.padEnd(22), String(a.length).padStart(4), 'rapport outil/DPE médian', r.length ? r[Math.floor(r.length / 2)].toFixed(2) : '-', '| écart absolu médian', Math.round(a.map((x) => Math.abs(x.e)).sort((p, q) => p - q)[Math.floor(a.length / 2)]), 'kWh');
}
