// Sensibilité du résultat d'un DPE XML (export de l'outil) aux hypothèses les plus incertaines.
//   node scratch_debug/renov_sensibilite.mjs fichier.xml
import { readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';
import { compute } from '../src/compute.mjs';

const base = dpeToState(xmlParser.parse(readFileSync(process.argv[2], 'utf8')).dpe).st;
const ep = (st) => {
  const r = compute(st, { date: '2026-10-26' }).result.energie;
  return `${r.kwhEpM2} ${r.classe} (2027 : ${r.kwhEpM2_2027} ${r.classe2027})`;
};
const cas = (nom, f) => {
  const s = structuredClone(base);
  f(s);
  console.log(nom.padEnd(52), ep(s));
};
cas('Référence', () => {});
cas('Altitude < 400 m', (s) => (s.altitude = '1'));
cas('Doublage des murs R 1,5', (s) => s.murs.forEach((m) => (m.isolation = { type: '3', methode: 'resistance', resistance: 1.5 })));
cas('Doublage des murs R 3,5', (s) => s.murs.forEach((m) => (m.isolation = { type: '3', methode: 'resistance', resistance: 3.5 })));
cas('Murs non isolés', (s) => s.murs.forEach((m) => (m.isolation = { methode: 'aucune' })));
cas('Combles R 3', (s) => (s.planchersHauts[0].isolation = { type: '3', methode: 'resistance', resistance: 3 }));
cas('Chauffage : tout poêle bûches', (s) => (s.chauffages = [{ ...s.chauffages[0], surface: s.surfaceHabitable }]));
cas('Chauffage : tout convecteurs', (s) => (s.chauffages = [{ ...s.chauffages[1], surface: s.surfaceHabitable }]));
cas('Chauffage : poêle 25 m² / convecteurs 75 m²', (s) => ((s.chauffages[0].surface = 25), (s.chauffages[1].surface = 75.34)));
cas('Chauffage : poêle 75 m² / convecteurs 25 m²', (s) => ((s.chauffages[0].surface = 75.34), (s.chauffages[1].surface = 25)));
cas('Ballon électrique 200 L dans le volume chauffé', (s) => Object.assign(s.ecs, { volume: 200, horsVolumeChauffe: false }));
cas('Velux : 0,76 m² (0,78 × 0,98)', (s) => {
  const v = s.baies.find((b) => /velux/i.test(b.nom));
  v.largeur = 0.78;
  v.hauteur = 0.98;
});
cas('Fenêtres : aucune fermeture', (s) => s.baies.forEach((b) => (b.fermeture = '1')));

console.log('--- laine de verre 100 mm (R 2,5 à 3,3 selon lambda 0,04 à 0,03), niveau 0 chauffé par poêle ---');
for (const R of [2.5, 3.15, 3.3]) {
  cas(`Murs R ${R} ; poêle 50 m² + convecteurs 50 m²`, (s) => s.murs.forEach((m) => (m.isolation = { type: '3', methode: 'resistance', resistance: R })));
  cas(`Murs R ${R} ; poêle sur toute la surface`, (s) => {
    s.murs.forEach((m) => (m.isolation = { type: '3', methode: 'resistance', resistance: R }));
    s.chauffages = [{ ...s.chauffages[0], surface: s.surfaceHabitable }];
  });
}
