// T-0023 : liaisons plancher intermédiaire / mur (type 2) et refend / mur (type 4) selon le nombre de niveaux.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
const par = {}; const lignes = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  const cg = d.logement.caracteristique_generale, env = d.logement.enveloppe;
  const niv = Math.min(3, cg.nombre_niveau_logement || 1);
  const hsp = cg.hsp || 2.5;
  const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree).filter((m) => String(m.enum_type_adjacence_id) === '1');
  const perim = murs.reduce((a, m) => a + m.surface_paroi_totale / hsp, 0); // somme des longueurs de façade
  const pts = arr(env.pont_thermique_collection, 'pont_thermique').map((p) => p.donnee_entree);
  const l2 = pts.filter((p) => String(p.enum_type_liaison_id) === '2').reduce((a, p) => a + p.l, 0);
  const l4 = pts.filter((p) => String(p.enum_type_liaison_id) === '4').reduce((a, p) => a + p.l, 0);
  par[niv] ??= { n: 0, avec2: 0, avec4: 0, ratio2: [] };
  par[niv].n++; if (l2 > 0) { par[niv].avec2++; par[niv].ratio2.push(l2 / (perim * (niv - 1 || 1))); } if (l4 > 0) par[niv].avec4++;
}
for (const [niv, g] of Object.entries(par)) console.log(`${niv} niveau(x) : ${g.n} maisons, plancher intermédiaire déclaré : ${g.avec2} (${Math.round(g.avec2 / g.n * 100)} %), refends : ${g.avec4}, rapport l/(périmètre×(niveaux−1)) médian ${g.ratio2.length ? g.ratio2.sort((a, b) => a - b)[Math.floor(g.ratio2.length / 2)].toFixed(2) : '-'}`);
// moyenne (zéros inclus) de la longueur de refends rapportée au périmètre de façade, par nombre de niveaux
const acc = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  const cg = d.logement.caracteristique_generale, env = d.logement.enveloppe;
  const niv = Math.min(3, cg.nombre_niveau_logement || 1), hsp = cg.hsp || 2.5;
  const perim = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree).filter((m) => String(m.enum_type_adjacence_id) === '1').reduce((a, m) => a + m.surface_paroi_totale / hsp, 0);
  const pts = arr(env.pont_thermique_collection, 'pont_thermique').map((p) => p.donnee_entree);
  const l4 = pts.filter((p) => String(p.enum_type_liaison_id) === '4').reduce((a, p) => a + p.l, 0);
  const l2 = pts.filter((p) => String(p.enum_type_liaison_id) === '2').reduce((a, p) => a + p.l, 0);
  (acc[niv] ??= []).push({ r4: l4 / perim, r2: l2 / perim, l4, perim, sh: cg.surface_habitable_logement });
}
for (const [niv, v] of Object.entries(acc)) console.log(`niveaux ${niv} : n=${v.length}, refends/périmètre moyen ${(v.reduce((a, x) => a + x.r4, 0) / v.length).toFixed(2)}, plancher interm./périmètre moyen ${(v.reduce((a, x) => a + x.r2, 0) / v.length).toFixed(2)}`);
