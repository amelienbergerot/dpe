// Scénarios de rénovation chiffrés avec le moteur sur un DPE XML (export de l'outil), pour chercher le gain d'une étiquette au moindre coût.
//   node scratch_debug/renov_scenarios.mjs fichier.xml
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';
import { compute } from '../src/compute.mjs';

const d = xmlParser.parse(readFileSync(process.argv[2], 'utf8')).dpe;
const base = dpeToState(d).st;
const sh = base.surfaceHabitable;

const note = (st) => {
  const r = compute(st, { date: '2026-10-26' }).result;
  return { ep: r.energie.kwhEpM2, cl: r.energie.classe, ges: r.climat.kgCo2M2, clg: r.climat.classe, final: r.classeFinale, ch: Math.round(r.usages.chauffage.ep), ecs: Math.round(r.usages.ecs.ep) };
};
const cp = (f) => (st) => {
  const s = structuredClone(st);
  f(s);
  return s;
};
const seq = (...fs) => (st) => fs.reduce((s, f) => f(s), st);

// ---- travaux élémentaires
const cet = cp((s) => Object.assign(s.ecs, { generateur: 6, energie: 1, stockage: 3, volume: 200, horsVolumeChauffe: false }));
const pacEau = cp((s) => {
  // PAC air/eau (après 2017) sur les radiateurs à eau existants (haute température), tout le logement
  s.chauffages = [{ ...s.chauffages[0], surface: sh, generateur: 7, energie: 1, emission: 38, typeChauffage: 2, temperature: 4, regulation: 2, periodeEmetteur: 1, secondaires: [], cfg: 1 }];
});
const pacAir = cp((s) => {
  s.chauffages = [{ ...s.chauffages[0], surface: sh, generateur: 3, energie: 1, emission: 42, typeChauffage: 1, temperature: 1, regulation: 2, periodeEmetteur: 3, secondaires: [], cfg: 1 }];
});
const joulePartout = cp((s) => {
  s.chauffages = [{ ...s.chauffages[1], surface: sh }];
});
const poelePartout = cp((s) => {
  s.chauffages = [{ ...s.chauffages[0], surface: sh }];
});
const fenetres = cp((s) => {
  for (const b of s.baies) Object.assign(b, { vitrage: '2', menuiserie: '5', gaz: '2', vir: true, lame: 16 });
});
const plancherLnc = cp((s) => {
  s.planchersBas[1].isolation = { type: '4', methode: 'resistance', resistance: 3 };
});
const vmc = cp((s) => {
  s.ventilation = { ...s.ventilation, type: '15' };
});
const itiMurs = (R) => cp((s) => {
  for (const m of s.murs) m.isolation = { type: '3', methode: 'resistance', resistance: R };
});
const ite = cp((s) => {
  for (const m of s.murs) m.isolation = { type: '6', methode: 'resistance', resistance: 2.5 + 3.7 };
});

const lignes = [
  ['Situation actuelle (XML)', (s) => s],
  ['ECS : chauffe-eau thermodynamique 200 L', cet],
  ['Chauffage : convecteurs sur toute la maison', joulePartout],
  ['Chauffage : poêle bûches sur toute la maison', poelePartout],
  ['Chauffage : PAC air/air (splits) sur toute la maison', pacAir],
  ['Chauffage : PAC air/eau sur les radiateurs existants', pacEau],
  ['Fenêtres : double vitrage VIR argon PVC', fenetres],
  ['Plancher bas sur cave (10 m²) isolé', plancherLnc],
  ['VMC hygro B (après 2012)', vmc],
  ['Murs : doublage R 4 au lieu de 2,5', itiMurs(4)],
  ['Murs : doublage R 6', itiMurs(6)],
  ['Murs : ITE + doublage (R 6,2)', ite],
  ['— combinaisons —', null],
  ['CET + PAC air/air', seq(cet, pacAir)],
  ['CET + PAC air/eau', seq(cet, pacEau)],
  ['CET + convecteurs partout', seq(cet, joulePartout)],
  ['PAC air/eau + fenêtres', seq(pacEau, fenetres)],
  ['PAC air/eau + CET + VMC', seq(pacEau, cet, vmc)],
  ['PAC air/eau + CET + fenêtres', seq(pacEau, cet, fenetres)],
  ['PAC air/air + CET + fenêtres', seq(pacAir, cet, fenetres)],
  ['PAC air/eau + CET + fenêtres + doublage R 6', seq(pacEau, cet, fenetres, itiMurs(6))],
  ['CET + convecteurs partout + fenêtres + doublage R 6', seq(cet, joulePartout, fenetres, itiMurs(6))]
];
for (const [nom, f] of lignes) {
  if (!f) {
    console.log(nom);
    continue;
  }
  try {
    const n = note(f(base));
    console.log(`${nom.padEnd(56)} EP ${String(n.ep).padStart(3)} ${n.cl} | GES ${String(n.ges).padStart(3)} ${n.clg} | finale ${n.final} | ch ${n.ch} ecs ${n.ecs} kWhEP`);
  } catch (e) {
    console.log(`${nom.padEnd(56)} ERREUR ${e.message.slice(0, 120)}`);
  }
}

// chaudière gaz à condensation (après 2015) sur le réseau existant, radiateurs haute température
const chaudiereGaz = cp((s) => {
  s.chauffages = [{ ...s.chauffages[0], surface: sh, generateur: 97, energie: 2, emission: 38, typeChauffage: 2, temperature: 4, regulation: 2, periodeEmetteur: 1, ecsMixte: false, ventouse: false, secondaires: [], cfg: 1 }];
});
console.log('— chaudière gaz —');
for (const [nom, f] of [['Chaudière gaz condensation sur le réseau existant', chaudiereGaz], ['Chaudière gaz + CET', seq(chaudiereGaz, cet)], ['Chaudière gaz + fenêtres', seq(chaudiereGaz, fenetres)]]) {
  const n = note(f(base));
  console.log(`${nom.padEnd(56)} EP ${String(n.ep).padStart(3)} ${n.cl} | GES ${String(n.ges).padStart(3)} ${n.clg} | finale ${n.final}`);
}
