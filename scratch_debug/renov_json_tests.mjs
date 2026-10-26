// Sensibilité de la saisie d'une sauvegarde .json de l'appli à quelques choix de description (combles, doublage, plancher…).
//   node scratch_debug/renov_json_tests.mjs sauvegarde.json
import { readFileSync } from 'node:fs';
import { parseState } from '../src/persist.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const base = parseState(readFileSync(process.argv[2], 'utf8'));
const cas = (nom, f) => {
  const S = structuredClone(base);
  f(S);
  const r = compute(toEngine(S), { date: '2026-10-26' }).result;
  console.log(nom.padEnd(64), `EP ${r.energie.kwhEpM2} ${r.energie.classe} (2027 : ${r.energie.kwhEpM2_2027})`);
};
cas('Saisie telle quelle', () => {});
cas('Combles : plafond entre solives bois (combles perdus), R 5', (S) => (S.phs[0].type = 4));
cas('Combles : toiture sur l’extérieur, rampants aménagés R 5', (S) => Object.assign(S.phs[0], { adj: 1, type: 12 }));
cas('Combles : rampants aménagés mais isolation R 3', (S) => Object.assign(S.phs[0], { adj: 1, type: 12, iso: { ...S.phs[0].iso, resistance: 3 } }));
cas('Doublage : doublage connu (plâtre) au lieu de « absence »', (S) => S.murs.forEach((m) => (m.doublage = 5)));
cas('Doublage : indéterminé', (S) => S.murs.forEach((m) => (m.doublage = 3)));
cas('Poêle seul sur toute la surface', (S) => ((S.ch = [{ ...S.ch[0], surface: S.sh }])));
cas('Poêle 50 m² + convecteurs 50 m² (saisie)', () => {});
