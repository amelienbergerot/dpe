// T-0034 : « non isolé » peut battre « inconnu » (inertie), jamais « isolé », en mode simple.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applySimple } from '../src/simple.mjs';
import { defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const calc = (prep, iso) => {
  const S = defaultState();
  prep(S);
  S.simple.isoPlancher = iso;
  const c = compute(toEngine(applySimple(S)));
  return { ep: c.result.energie.kwhEpM2, lourd: c.dpe.logement.enveloppe.inertie.inertie_plancher_bas_lourd };
};

test('plancher bas : « isolé » est meilleur que « non isolé » quelles que soient l’année, la surface et l’isolation des murs', () => {
  let n = 0;
  for (const mur of ['inconnue', 'aucune', 'plus10'])
    for (const annee of [1850, 1948, 1975, 1990, 2015])
      for (const sh of [40, 100, 250]) {
        const prep = (S) => {
          S.annee = annee;
          S.sh = sh;
          S.simple.isoMurs = mur;
        };
        assert.ok(calc(prep, 'isole').ep <= calc(prep, 'aucune').ep, `${mur} ${annee} ${sh} m²`);
        n++;
      }
  assert.equal(n, 45);
});

test('plancher bas : « non isolé » compte comme plancher lourd, « inconnu » non (règle d’inertie du moteur)', () => {
  const prep = (S) => {
    S.annee = 1920;
    S.sh = 40;
    S.niveaux = 1;
  };
  const a = calc(prep, 'aucune'),
    i = calc(prep, 'inconnue');
  assert.equal(a.lourd, 1);
  assert.equal(i.lourd, 0);
  assert.ok(a.ep < i.ep, `${a.ep} < ${i.ep}`);
});
