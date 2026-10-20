// T-0028 : pignons — hauteur au faîtage (surface = rectangle + triangle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { hauteurMur, mkMur, toEngine, validate, SAMPLE, defaultState } from '../src/form.mjs';
import { buildDpe } from '../src/builder.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';

const brute = (S, i) => {
  const m = buildDpe(toEngine(S)).logement.enveloppe.mur_collection.mur[i].donnee_entree;
  return m.surface_paroi_totale;
};
const avec = (faitage) => {
  const S = SAMPLE();
  S.murs[2] = { ...S.murs[2], longueur: 7, hauteur: 5, faitage };
  return S;
};

test('hauteurMur : hauteur + moitié du triangle ; sans faîtage ou faîtage inférieur, hauteur du mur', () => {
  assert.equal(hauteurMur({ hauteur: 5, faitage: 8.5 }), 6.75); // exemple : pignon 7 m, 5 m sous égout, 8,5 m au faîtage
  assert.equal(hauteurMur({ hauteur: 5, faitage: '' }), 5);
  assert.equal(hauteurMur({ hauteur: 5 }), 5);
  assert.equal(hauteurMur({ hauteur: '5', faitage: '6' }), 5.5);
  assert.equal(hauteurMur({ hauteur: 5, faitage: 4 }), 5);
  assert.equal(hauteurMur({ hauteur: 5, faitage: 5 }), 5);
  assert.equal(hauteurMur({ hauteur: 0, faitage: 3 }), 0);
  assert.equal(hauteurMur({ hauteur: 'x', faitage: 'y' }), 0);
});
test('mkMur : faîtage vide par défaut', () => {
  assert.equal(mkMur('Mur', 'sud', 10, 5).faitage, '');
});
test('surface brute du pignon = rectangle + triangle (7 × 5 + ½ × 7 × 3,5 = 47,25 m²)', () => {
  assert.equal(brute(avec(''), 2), 35);
  assert.equal(brute(avec(8.5), 2), 47.25);
});
test('la longueur du mur (pont thermique avec le plancher) reste la largeur du pignon', () => {
  const ponts = buildDpe(toEngine(avec(8.5))).logement.enveloppe.pont_thermique_collection.pont_thermique.map((p) => p.donnee_entree);
  const bas = ponts.find((p) => p.reference_1 === 'mur_2' && p.enum_type_liaison_id === '1');
  assert.equal(bas.l, 7);
});
test('compute : un pignon plus haut augmente les déperditions des murs', () => {
  const d = (f) => compute(toEngine(avec(f))).result.deperditions.deperdition_mur;
  assert.ok(d(8.5) > d(''));
});
test('validate : faîtage supérieur à la hauteur du mur, au plus 3 fois, ou vide', () => {
  const S = avec('');
  assert.equal(validate(S), null);
  for (const f of [3, 5, -1, 16, 'abc']) {
    S.murs[2].faitage = f;
    assert.match(validate(S), /faîtage/, String(f));
  }
  S.murs[2].faitage = 8.5;
  assert.equal(validate(S), null);
});
test('persistance : aller-retour et anciens fichiers sans faîtage', () => {
  const S = avec(8.5);
  assert.equal(parseState(serialize(S)).murs[2].faitage, 8.5);
  const ancien = SAMPLE();
  for (const m of ancien.murs) delete m.faitage;
  assert.equal(parseState(serialize(ancien)).murs[0].faitage, '');
});
test('mode simple : murs générés sans faîtage', () => {
  assert.ok(applySimple(defaultState()).murs.every((m) => m.faitage === ''));
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface (mode avancé) : champ de hauteur au faîtage et surface brute affichée', async () => {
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
  const d = dom.window.document;
  assert.equal(d.getElementById('f-murs-0-faitage'), null, 'pas de pignon en mode simple');
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  const info = () => d.getElementById('wi-2').textContent;
  const avant = /Surface brute ([\d.]+) m²/.exec(info())[1];
  const el = d.getElementById('f-murs-2-faitage');
  assert.ok(el);
  el.value = '8';
  el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  const apres = /Surface brute ([\d.]+) m²/.exec(info())[1];
  assert.ok(Number(apres) > Number(avant), `${apres} > ${avant}`);
  assert.equal(JSON.parse(dom.window.localStorage.getItem('dpe-maison-v1')).etat.murs[2].faitage, 8);
});
