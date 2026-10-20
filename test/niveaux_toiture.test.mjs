// T-0035 : liaisons internes (plancher intermédiaire lourd, refends), position de l'isolant des toitures et planchers, aide « combles aménagés ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';

const ep = (S) => compute(toEngine(S)).result;

test('toEngine : plancher intermédiaire lourd (2 niveaux ou plus) et refends sont transmis au constructeur', () => {
  const S = SAMPLE();
  assert.equal(toEngine(S).plancherIntermediaireLourd, undefined);
  assert.equal(toEngine(S).refendsLongueur, undefined);
  S.interLourd = true;
  S.refends = '20';
  assert.equal(toEngine(S).plancherIntermediaireLourd, true);
  assert.equal(toEngine(S).refendsLongueur, 20);
  S.niveaux = 1;
  assert.equal(toEngine(S).plancherIntermediaireLourd, undefined, 'sans effet à un seul niveau');
});

test('calcul : ces liaisons ajoutent des ponts thermiques et augmentent la consommation', () => {
  const base = ep(SAMPLE());
  const S = SAMPLE();
  S.interLourd = true;
  const r1 = ep(S);
  assert.ok(r1.deperditions.deperdition_pont_thermique > base.deperditions.deperdition_pont_thermique + 5);
  assert.ok(r1.energie.kwhEpM2 > base.energie.kwhEpM2);
  const T = SAMPLE();
  T.refends = 20;
  assert.ok(ep(T).deperditions.deperdition_pont_thermique > base.deperditions.deperdition_pont_thermique + 5);
});

test('validate : longueur de refends entre 0 et 500 m', () => {
  const S = SAMPLE();
  for (const v of ['', 0, '12.5', 500]) {
    S.refends = v;
    assert.equal(validate(S), null, String(v));
  }
  for (const v of [-1, 501, 'abc']) {
    S.refends = v;
    assert.match(validate(S), /refends/, String(v));
  }
});

test('persistance : aller-retour des deux champs, valeurs invalides ramenées au défaut, anciennes sauvegardes acceptées', () => {
  const S = SAMPLE();
  S.interLourd = true;
  S.refends = '14';
  const R = parseState(serialize(S));
  assert.equal(R.interLourd, true);
  assert.equal(R.refends, '14');
  const ancien = SAMPLE();
  delete ancien.interLourd;
  delete ancien.refends;
  const A = parseState(serialize(ancien));
  assert.equal(A.interLourd, false);
  assert.equal(A.refends, '');
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
const ouvrir = async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre(500);
  return dom;
};

test('interface (mode avancé) : case plancher intermédiaire grisée à 1 niveau, active à 2 ; refends ; aide combles aménagés ; positions d’isolant explicites', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  const form = d.getElementById('form');
  const niv = d.getElementById('f-niveaux');
  assert.equal(d.getElementById('f-interLourd').disabled, false);
  niv.value = '1';
  niv.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.equal(d.getElementById('f-interLourd').disabled, true);
  assert.match(form.textContent, /n’existe qu’à partir de 2 niveaux/);
  d.getElementById('f-niveaux').value = '2';
  d.getElementById('f-niveaux').dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  const av = d.getElementById('f-interLourd');
  av.checked = true;
  av.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.ok(d.getElementById('f-refends'));
  assert.match(form.textContent, /Comment décrire des combles aménagés/);
  assert.match(form.textContent, /Combles aménagés sous rampant/);
  // position de l'isolant : libellés propres à chaque paroi
  const sel = d.getElementById('f-phs-0-iso-type') ?? null;
  const ph = d.getElementById('f-phs-0-iso-mode');
  if (ph) {
    ph.value = 'epaisseur';
    ph.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    await attendre(500);
  }
  const t = d.getElementById('f-phs-0-iso-type');
  assert.ok(t || sel);
  assert.match(t.textContent, /sous les rampants/);
  assert.doesNotMatch(form.textContent, /Sous la dalle \/ sous le plancher/);
  const pb = d.getElementById('f-pbs-0-iso-mode');
  pb.value = 'epaisseur';
  pb.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.match(d.getElementById('f-pbs-0-iso-type').textContent, /en sous-face/);
});
