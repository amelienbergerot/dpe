// T-0059 : surface opaque saisissable par mur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { buildDpe } from '../src/builder.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { readFileSync } from 'node:fs';

const opaqueMur = (S, i = 0) => {
  const dpe = buildDpe(toEngine(S));
  return Object.values(dpe.logement.enveloppe.mur_collection)[0][i].donnee_entree.surface_paroi_opaque;
};

test('par défaut : surface brute moins fenêtres et portes ; saisie : la valeur saisie', () => {
  const S = SAMPLE();
  const auto = opaqueMur(S, 0);
  assert.ok(Math.abs(auto - (10 * 5 - 4 * 1.44)) < 0.01, `${auto}`);
  S.murs[0].opaque = 38.5;
  assert.equal(opaqueMur(S, 0), 38.5);
  assert.equal(
    opaqueMur(S, 1),
    Object.values(buildDpe(toEngine(SAMPLE())).logement.enveloppe.mur_collection)[0][1].donnee_entree.surface_paroi_opaque,
    'les autres murs ne bougent pas'
  );
  S.murs[0].opaque = '';
  assert.equal(opaqueMur(S, 0), auto);
});

test('la surface opaque saisie change le calcul dans le bon sens (plus de mur déperditif = plus de consommation)', () => {
  const S = SAMPLE();
  const base = compute(toEngine(S)).result.deperditions.deperdition_mur;
  S.murs[0].opaque = 30;
  const moins = compute(toEngine(S)).result.deperditions.deperdition_mur;
  S.murs[0].opaque = 48;
  const plus = compute(toEngine(S)).result.deperditions.deperdition_mur;
  assert.ok(moins < base && base < plus, `${moins} < ${base} < ${plus}`);
});

test('validation : positive et au plus égale à la surface brute', () => {
  const S = SAMPLE();
  for (const v of ['', 10, 50]) {
    S.murs[0].opaque = v;
    assert.equal(validate(S), null, String(v));
  }
  for (const v of [0, -3, 'abc']) {
    S.murs[0].opaque = v;
    assert.match(validate(S), /surface opaque doit être positive/, String(v));
  }
  S.murs[0].opaque = 51;
  assert.match(validate(S), /ne peut pas dépasser la surface brute \(50\.0 m²\)/);
});

test('sauvegarde : aller-retour, anciennes sauvegardes sans le champ acceptées', () => {
  const S = SAMPLE();
  S.murs[1].opaque = 41.2;
  assert.equal(parseState(serialize(S)).murs[1].opaque, 41.2);
  const ancien = SAMPLE();
  for (const m of ancien.murs) delete m.opaque;
  assert.deepEqual(
    parseState(serialize(ancien)).murs.map((m) => m.opaque),
    ['', '', '', '']
  );
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface (mode avancé) : champ « Surface opaque », information du mur mise à jour, calcul qui suit', async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre();
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre();
  assert.match(d.getElementById('wi-0').textContent, /^Surface brute [\d.]+ m², ouvertures [\d.]+ m², opaque [\d.]+ m²$/);
  const champ = d.getElementById('f-murs-0-opaque');
  assert.ok(champ);
  const avant = d.querySelector('.final').textContent;
  champ.value = '30';
  champ.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await attendre();
  assert.match(d.getElementById('wi-0').textContent, /opaque 30\.0 m² \(saisie\)/);
  assert.notEqual(d.querySelector('.final').textContent, avant);
  champ.value = '99';
  champ.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await attendre();
  assert.match(d.getElementById('res').textContent, /ne peut pas dépasser la surface brute/);
});
