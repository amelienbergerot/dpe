// T-0036 : surfaces chauffées de plusieurs installations (audit R-01).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { buildDpe } from '../src/builder.mjs';

const deux = (s0, s1) => {
  const S = SAMPLE();
  S.ch.push({ ...structuredClone(S.ch[0]), fam: 'joule', modele: 0, ecsMixte: false, surface: s1 });
  S.ch[0].surface = s0;
  return S;
};

test('validate : deux installations sans surface -> refus explicite (151 -> 301 kWh/m² auparavant)', () => {
  assert.match(validate(deux('', '')), /Chauffage 1 : indiquez la surface chauffée/);
});
test('validate : première à 150 m² pour 100 m² -> refus ; seconde vide impossible', () => {
  assert.match(validate(deux(150, '')), /dépassent la surface habitable/);
  assert.match(validate(deux(100, '')), /dépassent la surface habitable/);
});
test('validate : surfaces négatives ou nulles refusées', () => {
  assert.match(validate(deux(-5, '')), /positive/);
  assert.match(validate(deux(60, -3)), /positive/);
  assert.match(validate(deux(60, 0)), /positive/);
});
test('validate : configurations correctes acceptées (reste du logement, ou toutes renseignées, somme ≤ surface habitable)', () => {
  assert.equal(validate(deux(60, '')), null);
  assert.equal(validate(deux(60, 40)), null);
  assert.equal(validate(deux(60, 30)), null);
  assert.match(validate(deux(60, 50)), /dépassent/);
});
test('builder : la surface du reste du logement ne devient jamais négative', () => {
  const st = toEngine(deux(150, ''));
  const dpe = buildDpe(st);
  const inst = Object.values(dpe.logement.installation_chauffage_collection)[0];
  const surfaces = (Array.isArray(inst) ? inst : [inst]).map((i) => i.donnee_entree.surface_chauffee);
  assert.ok(
    surfaces.every((v) => v >= 0),
    surfaces.join()
  );
});
test('calcul : une configuration valide ne double pas les surfaces (EP proche de la maison à une installation)', () => {
  const une = compute(toEngine(SAMPLE())).result.energie.kwhEpM2;
  const S = deux(60, '');
  S.ch[1] = { ...S.ch[0], surface: '' };
  const deuxInst = compute(toEngine(S)).result.energie.kwhEpM2;
  assert.ok(deuxInst < une * 1.3, `${deuxInst} vs ${une}`);
});

import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
test('interface : « Ajouter une installation » partage la surface (première = moitié, seconde = reste) et le calcul reste valide', async () => {
  const dom = new JSDOM(readFileSync('dist/estimateur-dpe.html', 'utf8'), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre(500);
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  d.querySelector('[data-act="add-ch"]').click();
  await attendre(600);
  assert.equal(d.getElementById('f-ch-0-surface').value, '50');
  assert.equal(d.getElementById('f-ch-1-surface').value, '');
  assert.doesNotMatch(d.getElementById('res').textContent, /Chauffage 1 : indiquez/);
  assert.match(d.querySelector('.final').textContent, /kWh/);
});
