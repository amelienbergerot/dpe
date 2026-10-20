// T-0054 / T-0041 : actions de l'interface (ajout, suppression, listes dépendantes) testées sans DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE, FAM, ECS_FAM, MAX_ECS_EXTRA, toEngine, validate } from '../src/form.mjs';
import { appliquerAction, appliquerChangement, apresSuppression } from '../src/actions.mjs';
import { compute } from '../src/compute.mjs';

const refsValides = (S) =>
  S.baies.every((x) => +x.mur >= 0 && +x.mur < S.murs.length) &&
  S.portes.every((x) => +x.mur >= 0 && +x.mur < S.murs.length) &&
  S.murs.every((m) => +(m.pb ?? 0) >= 0 && +(m.pb ?? 0) < S.pbs.length && +(m.ph ?? 0) >= 0 && +(m.ph ?? 0) < S.phs.length);

test('apresSuppression : l’élément supprimé retombe sur le premier, les suivants reculent', () => {
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((r) => apresSuppression(r, 2)),
    [0, 1, 0, 2, 3]
  );
  assert.equal(apresSuppression('3', 1), 2, 'les références saisies comme chaînes sont acceptées');
});

test('actions inconnues ou hors liste : sans effet', () => {
  const S = SAMPLE(),
    avant = structuredClone(S);
  for (const [a, i] of [['mode-avance'], ['add-inconnu'], ['del-mur', 99], ['del-mur', -1], ['del-mur', NaN], ['del-ecs', 0], [undefined]])
    assert.equal(appliquerAction(S, a, i), null, String(a));
  assert.deepEqual(S, avant);
});

test('ajouts : un élément de plus, préfixe d’élagage renvoyé, valeurs par défaut calculables', () => {
  const S = SAMPLE();
  const n = (S2) => [S2.murs.length, S2.pbs.length, S2.phs.length, S2.baies.length, S2.portes.length, S2.ch.length, S2.ecsExtra.length];
  const avant = n(S);
  const pre = ['mur', 'pb', 'ph', 'baie', 'porte', 'ch', 'ecs'].map((t) => appliquerAction(S, 'add-' + t));
  assert.deepEqual(pre, ['murs.', 'pbs.', 'phs.', 'baies.', 'portes.', 'ch.', 'ecsExtra.']);
  assert.deepEqual(
    n(S),
    avant.map((x) => x + 1)
  );
  assert.ok(refsValides(S));
});

test('ajout d’une production d’eau chaude : plafonné à MAX_ECS_EXTRA', () => {
  const S = SAMPLE();
  for (let k = 0; k < MAX_ECS_EXTRA + 3; k++) appliquerAction(S, 'add-ecs');
  assert.equal(S.ecsExtra.length, MAX_ECS_EXTRA);
});

test('ajout d’une installation de chauffage : la première prend la moitié de la surface (état valide)', () => {
  const S = SAMPLE();
  appliquerAction(S, 'add-ch');
  assert.equal(S.ch[0].surface, 50);
  assert.equal(S.ch[1].surface, '');
  assert.equal(validate(S), null);
  appliquerAction(S, 'add-ch');
  assert.equal(S.ch[0].surface, 50, 'inchangée au deuxième ajout');
});

test('suppression d’un mur : fenêtres et portes rattachées reculent d’un rang, celles du mur supprimé passent au premier', () => {
  const S = SAMPLE(); // 4 murs, fenêtres sur les murs 0..3, porte sur le mur 1
  appliquerAction(S, 'del-mur', 1);
  assert.deepEqual(
    S.baies.map((b) => b.mur),
    [0, 0, 1, 2]
  );
  assert.equal(S.portes[0].mur, 0);
  assert.ok(refsValides(S));
});

test('suppression d’un plancher (audit R-c) : les murs rattachés à un plancher suivant reculent, pas de rattachement hors liste', () => {
  const S = SAMPLE();
  appliquerAction(S, 'add-pb');
  appliquerAction(S, 'add-pb'); // 3 planchers bas
  S.murs[0].pb = 0;
  S.murs[1].pb = 1;
  S.murs[2].pb = 2;
  S.murs[3].pb = 2;
  appliquerAction(S, 'del-pb', 0);
  assert.deepEqual(
    S.murs.map((m) => m.pb),
    [0, 0, 1, 1],
    'murs 2 et 3 : plancher 2 -> 1 ; mur 1 : 1 -> 0 ; mur 0 (supprimé) -> 0'
  );
  appliquerAction(S, 'del-pb', 1);
  assert.deepEqual(
    S.murs.map((m) => m.pb),
    [0, 0, 0, 0]
  );
  assert.ok(refsValides(S));
});

test('suppression d’une toiture : même règle de rattachement', () => {
  const S = SAMPLE();
  appliquerAction(S, 'add-ph');
  appliquerAction(S, 'add-ph');
  S.murs[0].ph = 2;
  S.murs[1].ph = 1;
  S.murs[2].ph = 0;
  S.murs[3].ph = 2;
  appliquerAction(S, 'del-ph', 1);
  assert.deepEqual(
    S.murs.map((m) => m.ph),
    [1, 0, 0, 1]
  );
  assert.ok(refsValides(S));
});

test('suite aléatoire d’ajouts et de suppressions : les références restent toujours dans les listes et l’état reste calculable', () => {
  let a = 12345;
  const alea = (n) => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a % n;
  };
  const S = SAMPLE();
  for (let k = 0; k < 300; k++) {
    const type = ['mur', 'pb', 'ph', 'baie', 'porte'][alea(5)];
    const liste = { mur: S.murs, pb: S.pbs, ph: S.phs, baie: S.baies, porte: S.portes }[type];
    if (alea(2) === 0 || liste.length <= 1) {
      if (liste.length < 15) appliquerAction(S, 'add-' + type);
    } else appliquerAction(S, 'del-' + type, alea(liste.length));
    assert.ok(refsValides(S), `référence invalide à l’étape ${k}`);
  }
  assert.ok(S.murs.length >= 1 && S.pbs.length >= 1 && S.phs.length >= 1);
  // chaque mur ajouté a des dimensions : l'état est calculable quand les surfaces sont cohérentes
  S.pbs.forEach((p) => {
    p.surface = 20;
  });
  S.phs.forEach((p) => {
    p.surface = 20;
  });
  S.murs.forEach((m) => {
    m.adjacence = 1;
  });
  assert.equal(validate(S), null, validate(S));
  assert.ok(Number.isFinite(compute(toEngine(S)).result.energie.kwhEpM2));
});

test('suppression d’une installation de chauffage ou d’une production d’eau chaude', () => {
  const S = SAMPLE();
  appliquerAction(S, 'add-ch');
  appliquerAction(S, 'add-ecs');
  appliquerAction(S, 'del-ch', 1);
  appliquerAction(S, 'del-ecs', 0);
  assert.equal(S.ch.length, 1);
  assert.equal(S.ecsExtra.length, 0);
});

test('changement de famille de chauffage : modèle, émetteurs, intermittence et ECS mixte réinitialisés ; redessin demandé', () => {
  const S = SAMPLE();
  S.ch[0].fam = 'joule';
  assert.equal(appliquerChangement(S, 'ch.0.fam'), true);
  assert.equal(S.ch[0].modele, 0);
  assert.equal(S.ch[0].interm, 1);
  S.ch[0].fam = 'gaz';
  appliquerChangement(S, 'ch.0.fam');
  const gaz = FAM.find((f) => f.k === 'gaz');
  assert.ok(gaz.ids.includes(S.ch[0].modele));
  assert.equal(S.ch[0].interm, 3);
  assert.equal(S.ch[0].ecsMixte, true, 'chaudière à combustion : eau chaude mixte par défaut');
  assert.equal(validate(S), null);
});

test('changement de production d’eau chaude : modèle et volume du type choisi', () => {
  const S = SAMPLE();
  S.ecs.fam = 'cet';
  assert.equal(appliquerChangement(S, 'ecs.fam'), true);
  const f = ECS_FAM.find((x) => x.k === 'cet');
  assert.equal(S.ecs.modele, f.ids[0]);
  assert.equal(S.ecs.volume, f.vol);
  appliquerAction(S, 'add-ecs');
  S.ecsExtra[0].fam = 'instant';
  assert.equal(appliquerChangement(S, 'ecsExtra.0.fam'), false);
  assert.equal(S.ecsExtra[0].modele, 117);
});

test('changements divers : chaudière en relève, type de climatisation, champ sans effet de bord', () => {
  const S = SAMPLE();
  S.ch[0].releve.fam = 'fioul';
  assert.equal(appliquerChangement(S, 'ch.0.releve.fam'), false);
  assert.ok(FAM.find((f) => f.k === 'fioul').ids.includes(S.ch[0].releve.modele));
  S.clim.type = 'airair';
  S.clim.periode = 4;
  appliquerChangement(S, 'clim.type');
  assert.equal(S.clim.periode, 3);
  const avant = structuredClone(S);
  assert.equal(appliquerChangement(S, 'sh'), false);
  assert.deepEqual(S, avant);
});
