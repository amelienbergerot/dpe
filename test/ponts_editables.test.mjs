// T-0060 : ponts thermiques éditables.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { deperditionsParElement } from '../src/deperditions.mjs';
import { LIAISONS, mkPont, pontsDepuisDpe, validerPonts, nettoyerPonts, choixAutre, typeAutre } from '../src/ponts.mjs';
import { appliquerAction, appliquerChangement } from '../src/actions.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const detail = (S) => {
  const c = compute(toEngine(S));
  return { c, ponts: deperditionsParElement(c.dpe).elements.find((e) => e.id === 'ponts') };
};
const perso = () => {
  const S = SAMPLE();
  S.ponts = pontsDepuisDpe(compute(toEngine(SAMPLE())).dpe);
  return S;
};

test('par défaut (ponts : null) : ponts déduits de la géométrie, comme avant', () => {
  const S = SAMPLE();
  assert.equal(S.ponts, null);
  assert.equal(toEngine(S).ponts, undefined);
  assert.ok(detail(S).ponts.detail.length >= 8);
});

test('pontsDepuisDpe : la liste copiée redonne exactement les mêmes ponts (liaisons, longueurs, k forfaitaires)', () => {
  const auto = detail(SAMPLE());
  const S = perso();
  assert.equal(S.ponts.length, auto.ponts.detail.length);
  assert.equal(validate(S), null, validate(S));
  const copie = detail(S);
  assert.ok(Math.abs(copie.ponts.wk - auto.ponts.wk) < 1e-6, `${copie.ponts.wk} vs ${auto.ponts.wk}`);
  assert.deepEqual(
    copie.ponts.detail.map((p) => [p.ref1, p.ref2, p.longueur, p.k]),
    auto.ponts.detail.map((p) => [p.ref1, p.ref2, p.longueur, p.k])
  );
  assert.equal(compute(toEngine(S)).result.energie.kwhEpM2, compute(toEngine(SAMPLE())).result.energie.kwhEpM2);
});

test('liste saisie : elle remplace les ponts déduits ; supprimer un pont ou en ajouter change la déperdition', () => {
  const S = perso();
  const avant = detail(S).ponts.wk;
  S.ponts.shift();
  assert.ok(detail(S).ponts.wk < avant);
  S.ponts = [];
  assert.equal(detail(S).ponts.wk, 0);
  S.ponts.push({ liaison: '1', mur: 0, autre: 'pb:0', longueur: 10, k: '' });
  assert.equal(detail(S).ponts.detail.length, 1);
  assert.equal(detail(S).ponts.detail[0].longueur, 10);
});

test('k saisi : valeur justifiée utilisée à la place de la valeur forfaitaire', () => {
  const S = SAMPLE();
  S.ponts = [{ liaison: '1', mur: 0, autre: 'pb:0', longueur: 10, k: '' }];
  const forfait = detail(S).ponts.detail[0].k;
  S.ponts[0].k = 0.9;
  const saisi = detail(S).ponts.detail[0];
  assert.equal(saisi.k, 0.9);
  assert.notEqual(saisi.k, forfait);
  assert.ok(Math.abs(saisi.wk - 9) < 1e-9);
});

test('liaisons sans élément associé (refend, plancher intermédiaire) et menuiseries (fenêtre ou porte)', () => {
  const S = SAMPLE();
  S.ponts = [
    { liaison: '4', mur: 1, autre: '', longueur: 6, k: '' },
    { liaison: '2', mur: 0, autre: '', longueur: 10, k: 0.4 },
    { liaison: '5', mur: 0, autre: 'baie:0', longueur: 19, k: '' },
    { liaison: '5', mur: 1, autre: 'porte:0', longueur: 6, k: '' },
    { liaison: '3', mur: 0, autre: 'ph:0', longueur: 10, k: '' }
  ];
  assert.equal(validate(S), null, validate(S));
  const { ponts } = detail(S);
  assert.equal(ponts.detail.length, 5);
  assert.deepEqual(ponts.detail.map((p) => p.ref2).slice(2, 4), ['baie_vitree_0', 'porte_0']);
});

test('validation de la liste', () => {
  const S = perso();
  const essai = (f) => {
    const T = structuredClone(S);
    f(T);
    return validate(T);
  };
  assert.match(
    essai((T) => {
      T.ponts[0].longueur = '';
    }),
    /longueur doit être comprise/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].longueur = 501;
    }),
    /longueur doit être comprise/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].k = 3;
    }),
    /k doit être compris entre 0 et 2/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].k = -1;
    }),
    /k doit être compris/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].mur = 9;
    }),
    /choisissez le mur/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].liaison = '9';
    }),
    /type de liaison inconnu/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].autre = 'pb:7';
    }),
    /autre côté/
  );
  assert.match(
    essai((T) => {
      T.ponts[0].autre = 'baie:0';
    }),
    /autre côté/
  );
  assert.match(
    essai((T) => {
      T.ponts = Array.from({ length: 81 }, mkPont);
    }),
    /Au plus 80/
  );
  assert.equal(validerPonts({ ponts: null }), null);
  assert.equal(
    essai((T) => {
      T.ponts[0].k = 0.5;
    }),
    null
  );
});

test('choix de l’élément de l’autre côté selon la liaison', () => {
  const S = SAMPLE();
  assert.equal(typeAutre('1'), 'pb');
  assert.equal(typeAutre(4), null);
  assert.deepEqual(choixAutre(S, '1'), [['pb:0', 'Dalle sur terre-plein']]);
  assert.deepEqual(
    choixAutre(S, '3').map((x) => x[0]),
    ['ph:0']
  );
  assert.equal(choixAutre(S, '5').length, S.baies.length + S.portes.length);
  assert.deepEqual(choixAutre(S, '2'), []);
  assert.equal(LIAISONS.length, 5);
});

test('suppression d’un mur, d’un plancher, d’une fenêtre : les ponts attachés disparaissent, les indices suivants reculent', () => {
  const S = perso();
  const n = S.ponts.length;
  appliquerAction(S, 'del-mur', 1);
  assert.ok(S.ponts.length < n);
  assert.ok(S.ponts.every((p) => p.mur < S.murs.length));
  assert.equal(validate(S), null, validate(S));
  const T = perso();
  appliquerAction(T, 'del-baie', 0);
  assert.ok(T.ponts.every((p) => p.autre !== 'baie:3' || T.baies.length > 3));
  assert.equal(validate(T), null, validate(T));
  const U = SAMPLE();
  U.ponts = [
    { liaison: '5', mur: 3, autre: 'baie:3', longueur: 4, k: '' },
    { liaison: '5', mur: 0, autre: 'baie:0', longueur: 4, k: '' }
  ];
  nettoyerPonts(U, 'baie', 0);
  assert.deepEqual(U.ponts, [{ liaison: '5', mur: 3, autre: 'baie:2', longueur: 4, k: '' }]);
  const V = SAMPLE();
  V.ponts = null;
  nettoyerPonts(V, 'mur', 0);
  assert.equal(V.ponts, null);
});

test('actions : ajouter / supprimer un pont ; changer de liaison réinitialise l’élément associé', () => {
  const S = perso();
  const n = S.ponts.length;
  assert.equal(appliquerAction(S, 'add-pont'), 'ponts.');
  assert.equal(S.ponts.length, n + 1);
  appliquerAction(S, 'del-pont', n);
  assert.equal(S.ponts.length, n);
  const A = SAMPLE();
  appliquerAction(A, 'add-pont');
  assert.equal(A.ponts, null, 'pas de liste personnalisée : aucun ajout');
  S.ponts[0] = { liaison: '3', mur: 0, autre: 'pb:0', longueur: 5, k: '' };
  assert.equal(appliquerChangement(S, 'ponts.0.liaison'), true);
  assert.equal(S.ponts[0].autre, 'ph:0');
  S.ponts[0].liaison = '2';
  appliquerChangement(S, 'ponts.0.liaison');
  assert.equal(S.ponts[0].autre, '');
});

test('sauvegarde : aller-retour, entrées invalides écartées, anciennes sauvegardes sans le champ, mode simple = ponts déduits', () => {
  const S = perso();
  S.ponts[0].k = 0.33;
  const R = parseState(serialize(S));
  assert.equal(R.ponts.length, S.ponts.length);
  assert.equal(R.ponts[0].k, 0.33);
  const abime = structuredClone(S);
  abime.ponts.push({ liaison: '9', mur: 0, autre: '', longueur: 3, k: '' }, { liaison: '1', mur: 77, autre: 'pb:0', longueur: 3, k: '' });
  assert.equal(parseState(serialize(abime)).ponts.length, S.ponts.length);
  const ancien = SAMPLE();
  delete ancien.ponts;
  assert.equal(parseState(serialize(ancien)).ponts, null);
  const simple = { ...SAMPLE(), mode: 'simple', ponts: S.ponts };
  assert.equal(applySimple(simple).ponts, null);
  assert.equal(parseState(serialize(simple)).ponts, null);
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface : copier les ponts, modifier une longueur, ajouter / supprimer, revenir aux ponts déduits', async () => {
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
  const ev = (t) => new dom.window.Event(t, { bubbles: true });
  assert.equal(d.querySelector('[data-act="ponts-perso"]'), null, 'section absente en mode simple');
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre();
  assert.match(d.getElementById('form').textContent, /Ponts thermiques.*déduits/s);
  d.querySelector('[data-act="ponts-perso"]').click();
  await attendre();
  const nb = () => d.querySelectorAll('[data-act="del-pont"]').length;
  assert.ok(nb() >= 6, `${nb()} ponts copiés`);
  const total = () => Number(/Total des ponts thermiques : ([\d,]+) W\/K/.exec(d.getElementById('ponts-total').textContent)[1].replace(',', '.'));
  const t0 = total();
  const l = d.getElementById('f-ponts-0-longueur');
  l.value = String(Number(l.value) + 10);
  l.dispatchEvent(ev('input'));
  await attendre();
  assert.ok(total() > t0, `${total()} > ${t0}`);
  const n0 = nb();
  d.querySelector('[data-act="add-pont"]').click();
  await attendre();
  assert.equal(nb(), n0 + 1);
  assert.match(d.getElementById('res').textContent, /longueur doit être comprise|Calcul impossible/, 'un pont sans longueur est refusé');
  d.querySelectorAll('[data-act="del-pont"]')[nb() - 1].click();
  await attendre();
  assert.equal(nb(), n0);
  assert.equal(d.querySelector('.err'), null);
  d.querySelector('[data-act="ponts-auto"]').click();
  d.getElementById('tb-yes').click();
  await attendre();
  assert.ok(d.querySelector('[data-act="ponts-perso"]'));
  assert.equal(nb(), 0);
});
