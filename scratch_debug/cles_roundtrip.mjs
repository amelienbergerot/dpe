import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState, resoudreEnduit } from '../roundtrip_lib.mjs';
import { SAMPLE, defaultState, toEngine, FAM, ECS_FAM, mkEcsExtra } from '../src/form.mjs';
const cles = (acc, cat, o) => { acc[cat] ??= new Set(); if (o && typeof o === 'object') for (const k of Object.keys(o)) if (o[k] !== undefined) acc[cat].add(k); };
const parCat = (st, acc) => {
  for (const k of Object.keys(st)) {
    const v = st[k];
    if (Array.isArray(v)) v.forEach((x) => { cles(acc, k, x); if (x && typeof x === 'object') for (const kk of Object.keys(x)) if (x[kk] && typeof x[kk] === 'object' && !Array.isArray(x[kk])) cles(acc, k + '.' + kk, x[kk]); else if (Array.isArray(x[kk])) x[kk].forEach((y) => cles(acc, k + '.' + kk, y)); });
    else if (v && typeof v === 'object') cles(acc, k, v);
    else acc.racine ??= new Set(), acc.racine.add(k);
  }
};
const ui = {};
// états du formulaire variés
const etats = [SAMPLE(), defaultState()];
for (const f of FAM) { const S = SAMPLE(); S.ch[0].fam = f.k; S.ch[0].modele = f.em === 'joule' ? 0 : f.ids[0]; S.ch[0].puissance = 12; S.ch[0].scop = 3; S.ch[0].ventouse = true; S.ch[0].hors = true; etats.push(S); }
for (const f of ECS_FAM) { const S = SAMPLE(); S.ch[0].ecsMixte = false; S.ecs = { ...S.ecs, fam: f.k, modele: f.ids[0], cop: 3, pieces: true, hors: true }; S.ecsExtra = [{ ...mkEcsExtra(), surface: 20 }]; etats.push(S); }
{ const S = SAMPLE(); S.pv = { on: true, modules: 10, orientation: 3, inclinaison: 2 }; S.clim = { on: true, type: 'airair', periode: 3, surface: 50 }; S.veranda = { ...S.veranda, on: true }; S.murs[0].adjacence = 10; S.murs[0].faitage = 7; S.interLourd = true; S.refends = 10; S.ch[0].appoint = { on: true, gen: 34 }; S.ch[0].sdb = { on: true, modele: 1, surface: 5 }; S.pbs[0].iso = { mode: 'u', type: 3, u: 0.4 }; S.phs[0].iso = { mode: 'resistance', type: 3, resistance: 5 }; S.murs[0].iso = { mode: 'periode', type: 3, periode: 3 }; S.baies[0].vitrage = 1; S.portes[0].u = 1.5; S.murs[1].enduit = true; etats.push(S); }
for (const S of etats) { try { parCat(toEngine(S), ui); } catch (e) { console.log('toEngine', e.message); } }
const rt = {};
const dir = 'refs/open3cl-engine/test/fixtures';
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue; resoudreEnduit(st, d.logement.sortie); parCat(st, rt);
}
for (const cat of Object.keys(rt).sort()) {
  const extra = [...rt[cat]].filter((k) => !(ui[cat] ?? new Set()).has(k));
  if (extra.length) console.log(cat.padEnd(28), 'hors formulaire :', extra.join(', '));
}
