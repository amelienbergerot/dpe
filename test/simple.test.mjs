import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applySimple,
  geometrie,
  ventilationId,
  validateSimple,
  DEFAULT_SIMPLE,
  RAMPANTS,
  MAX_FENETRES,
  ISO_MURS,
  ISO_TOITURE,
  ISO_PLANCHER,
  COMBLES,
  VITRAGES,
  VENTILATIONS
} from '../src/simple.mjs';
import { SAMPLE, defaultState, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { buildDpe as buildDpeLocal } from '../src/builder.mjs';

const base = () => ({ ...SAMPLE(), mode: 'simple' });
const ep = (S) => compute(toEngine(S)).result.energie.kwhEpM2;
const avec = (over) => applySimple({ ...base(), ...over, simple: { ...DEFAULT_SIMPLE(), ...over.simple } });

// ---------- geometrie
test('geometrie : emprise = surface / niveaux, rapport 1,5, hauteur = hsp × niveaux', () => {
  const g = geometrie(100, 2, 2.5);
  assert.equal(g.niveaux, 2);
  assert.equal(g.emprise, 50);
  assert.ok(Math.abs(g.long * g.court - 50) < 1e-9);
  assert.ok(Math.abs(g.long / g.court - 1.5) < 1e-9);
  assert.equal(g.hauteur, 5);
});
test('geometrie : valeurs vides ou absurdes -> repli sans NaN', () => {
  for (const [sh, n, h] of [
    ['', '', ''],
    [0, 0, 0],
    [null, undefined, undefined],
    ['abc', 'x', 'y'],
    [-5, -1, 1]
  ]) {
    const g = geometrie(sh, n, h);
    for (const v of Object.values(g)) assert.ok(Number.isFinite(v) && v > 0, `${sh}/${n}/${h} -> ${JSON.stringify(g)}`);
  }
  assert.equal(geometrie(120, 1.4, 2.5).niveaux, 1);
});

// ---------- ventilationId
test('ventilationId : choix simple -> identifiant moteur selon l’année', () => {
  assert.equal(ventilationId('fenetres', 1990), 1);
  assert.equal(ventilationId('naturelle', 1990), 2);
  assert.deepEqual(
    [1970, 1990, 2005, 2020].map((a) => ventilationId('vmc1', a)),
    [3, 4, 5, 6]
  );
  assert.equal(ventilationId('vmc2', 2000), 19);
  assert.equal(ventilationId('vmc2', 2013), 20);
  assert.equal(ventilationId('inconnu', 2000), 1);
});

// ---------- applySimple
test('applySimple : 4 façades, orientations et côtés', () => {
  const S = applySimple(base());
  assert.deepEqual(
    S.murs.map((m) => m.orientation),
    ['sud', 'nord', 'est', 'ouest']
  );
  assert.equal(S.murs[0].longueur, S.murs[1].longueur);
  assert.equal(S.murs[2].longueur, S.murs[3].longueur);
  assert.ok(S.murs[0].longueur > S.murs[2].longueur);
  assert.equal(S.murs[0].hauteur, 5);
  assert.ok(S.murs.every((m) => m.adjacence === 1 && m.pb === 0 && m.ph === 0));
});
test('applySimple : plancher bas sur terre-plein, périmètre cohérent', () => {
  const S = applySimple(base());
  assert.equal(S.pbs.length, 1);
  assert.equal(S.pbs[0].surface, 50);
  assert.equal(S.pbs[0].adj, 5);
  const per = 2 * (S.murs[0].longueur + S.murs[2].longueur);
  assert.ok(Math.abs(S.pbs[0].perimetre - per) < 0.05);
});
test('applySimple : combles perdus ou aménagés', () => {
  const perdu = applySimple(base()).phs[0];
  assert.deepEqual([perdu.adj, perdu.surface], [11, 50]);
  const am = avec({ simple: { comble: 'amenage' } }).phs[0];
  assert.deepEqual([am.adj, am.type], [1, 12]);
  assert.ok(Math.abs(am.surface - 50 * RAMPANTS) < 0.01);
});
test('applySimple : codes d’isolation des murs, de la toiture et du plancher', () => {
  const mur = (c) => avec({ simple: { isoMurs: c } }).murs[0].iso;
  assert.equal(mur('aucune').mode, 'aucune');
  assert.deepEqual([mur('moins10').mode, mur('moins10').epaisseur], ['epaisseur', 6]);
  assert.deepEqual([mur('plus10').mode, mur('plus10').epaisseur], ['epaisseur', 12]);
  assert.equal(mur('inconnue').mode, 'construction');
  assert.equal(mur('n’importe quoi').mode, 'construction');
  const toit = (c) => avec({ simple: { isoToiture: c } }).phs[0].iso;
  assert.deepEqual([toit('10cm').mode, toit('10cm').epaisseur, toit('20cm').epaisseur], ['epaisseur', 10, 25]);
  assert.equal(toit('aucune').mode, 'aucune');
  const pl = (c) => avec({ simple: { isoPlancher: c } }).pbs[0].iso;
  assert.deepEqual([pl('isole').mode, pl('aucune').mode, pl('inconnue').mode], ['epaisseur', 'aucune', 'construction']);
});
test('applySimple : fenêtres par façade (les façades à 0 sont omises), rattachées au bon mur', () => {
  const S = avec({ simple: { fenetres: { sud: 3, nord: 0, est: '', ouest: 2 } } });
  assert.deepEqual(
    S.baies.map((b) => [b.nom, b.mur, b.nombre]),
    [
      ['Fenêtres sud', 0, 3],
      ['Fenêtres ouest', 3, 2]
    ]
  );
  assert.equal(avec({ simple: { fenetres: { sud: 0, nord: 0, est: 0, ouest: 0 } } }).baies.length, 0);
  assert.equal(avec({ simple: { fenetres: { sud: 500, nord: 0, est: 0, ouest: 0 } } }).baies[0].nombre, MAX_FENETRES);
});
test('applySimple : vitrage choisi, menuiserie selon l’année, une porte d’entrée', () => {
  const S = avec({ annee: 1960, simple: { vitrage: 3 } });
  assert.ok(S.baies.every((b) => b.vitrage === 3 && b.menuiserie === 3));
  assert.ok(avec({ annee: 2005 }).baies.every((b) => b.menuiserie === 5));
  assert.equal(S.portes.length, 1);
});
test('applySimple : une seule installation de chauffage, âge des émetteurs selon l’année', () => {
  const st = base();
  st.ch.push({ ...structuredClone(st.ch[0]), fam: 'joule', modele: 0 });
  const S = applySimple({ ...st, annee: 1970 });
  assert.equal(S.ch.length, 1);
  assert.equal(S.ch[0].per, 1);
  assert.equal(applySimple({ ...st, annee: 1990 }).ch[0].per, 2);
  assert.equal(applySimple({ ...st, annee: 2010 }).ch[0].per, 3);
});
test('applySimple : ventilation, n’altère pas l’entrée, idempotent', () => {
  const st = base();
  const copie = structuredClone(st);
  const S = applySimple(st);
  assert.deepEqual(st, copie);
  assert.deepEqual(applySimple(S), S);
  assert.deepEqual(avec({ annee: 2020, simple: { ventilation: 'vmc2' } }).vent, { type: 20, traversant: true });
});
test('applySimple : simple absent ou partiel -> valeurs par défaut', () => {
  const st = base();
  delete st.simple;
  assert.deepEqual(applySimple(st).simple, DEFAULT_SIMPLE());
  st.simple = { isoMurs: 'aucune', fenetres: { sud: 1 } };
  const S = applySimple(st);
  assert.equal(S.simple.comble, 'perdu');
  assert.deepEqual(S.simple.fenetres, { sud: 1, nord: 2, est: 1, ouest: 1 });
});

// ---------- validateSimple / validate
test('validateSimple : nombres de fenêtres', () => {
  assert.equal(validateSimple(base()), null);
  assert.match(validateSimple({ simple: { fenetres: { sud: -1 } } }), /sud/);
  assert.match(validateSimple({ simple: { fenetres: { nord: 1.5 } } }), /nord/);
  assert.match(validateSimple({ simple: { fenetres: { est: MAX_FENETRES + 1 } } }), /est/);
  assert.match(validateSimple({ simple: { fenetres: { ouest: 'abc' } } }), /ouest/);
  assert.equal(validateSimple({}), null);
});
test('validate : en mode simple, les réponses simples sont contrôlées', () => {
  const S = applySimple(base());
  S.simple.fenetres.sud = 99;
  assert.match(validate(S), /sud/);
});

// ---------- calcul
test('defaultState : mode simple, calcul valide (206 kWh/m², D)', () => {
  const S = defaultState();
  assert.equal(S.mode, 'simple');
  assert.equal(validate(S), null);
  const r = compute(toEngine(S)).result;
  assert.equal(r.energie.kwhEpM2, 206);
  assert.equal(r.energie.classe, 'D');
});
test('chaque option du mode simple donne un calcul valide (une option à la fois)', () => {
  const variantes = [
    ...ISO_MURS.map(([k]) => ({ isoMurs: k })),
    ...ISO_TOITURE.map(([k]) => ({ isoToiture: k })),
    ...ISO_PLANCHER.map(([k]) => ({ isoPlancher: k })),
    ...COMBLES.map(([k]) => ({ comble: k })),
    ...VITRAGES.map(([k]) => ({ vitrage: k })),
    ...VENTILATIONS.map(([k]) => ({ ventilation: k }))
  ];
  for (const v of variantes) {
    const S = avec({ simple: v });
    assert.equal(validate(S), null, JSON.stringify(v));
    assert.ok(Number.isFinite(ep(S)) && ep(S) > 0, JSON.stringify(v));
  }
});
test('cohérence physique : plus d’isolation ou de meilleures fenêtres -> moins d’énergie', () => {
  const e = (simple) => ep(avec({ simple }));
  assert.ok(e({ isoMurs: 'aucune' }) > e({ isoMurs: 'moins10' }));
  assert.ok(e({ isoMurs: 'moins10' }) > e({ isoMurs: 'plus10' }));
  assert.ok(e({ isoToiture: 'aucune' }) > e({ isoToiture: '20cm' }));
  assert.ok(e({ vitrage: 1 }) > e({ vitrage: 2 }));
  assert.ok(e({ vitrage: 2 }) >= e({ vitrage: 3 }));
});
test('cohérence : sur des murs bien isolés, plus de fenêtres au nord -> plus d’énergie (U fenêtre > U mur)', () => {
  const e = (n) => ep(avec({ simple: { isoMurs: 'plus10', fenetres: { sud: 0, nord: n, est: 0, ouest: 0 } } }));
  assert.ok(e(10) > e(1));
});
test('mode simple et mode avancé donnent le même résultat à données égales', () => {
  const S = applySimple(base());
  assert.equal(ep({ ...S, mode: 'avance' }), ep(S));
});

// ---------- maison mitoyenne (T-0007)
test('applySimple : mitoyenneté -> pignons ouest puis est contre un logement chauffé (adjacence 22), sans fenêtre', () => {
  const adj = (m) => avec({ simple: { mitoyen: m } }).murs.map((x) => x.adjacence);
  assert.deepEqual(adj('non'), [1, 1, 1, 1]);
  assert.deepEqual(adj('un'), [1, 1, 1, 22]);
  assert.deepEqual(adj('deux'), [1, 1, 22, 22]);
  const noms = (m) => avec({ simple: { mitoyen: m } }).baies.map((b) => b.nom);
  assert.deepEqual(noms('non'), ['Fenêtres sud', 'Fenêtres nord', 'Fenêtres est', 'Fenêtres ouest']);
  assert.deepEqual(noms('un'), ['Fenêtres sud', 'Fenêtres nord', 'Fenêtres est']);
  assert.deepEqual(noms('deux'), ['Fenêtres sud', 'Fenêtres nord']);
  assert.deepEqual(
    avec({ simple: { mitoyen: 'inconnu' } }).murs.map((x) => x.adjacence),
    [1, 1, 1, 1]
  ); // valeur inconnue = non
});
test('mitoyenneté : plus de pignons mitoyens -> moins d’énergie, calcul valide, pas de pont thermique sur un mur mitoyen', () => {
  const e = (m) => ep(avec({ simple: { mitoyen: m } }));
  assert.ok(e('non') > e('un') && e('un') > e('deux'), `${e('non')} > ${e('un')} > ${e('deux')}`);
  for (const m of ['un', 'deux']) assert.equal(validate(avec({ simple: { mitoyen: m } })), null);
  const S = avec({ simple: { mitoyen: 'un' } });
  const ponts = buildDpeLocal(toEngine(S)).logement.enveloppe.pont_thermique_collection.pont_thermique;
  assert.equal(
    ponts.some((p) => p.donnee_entree.reference_1 === 'mur_3'),
    false
  );
});
test('DEFAULT_SIMPLE : mitoyenneté « non » par défaut (résultat de l’exemple inchangé)', () => {
  assert.equal(DEFAULT_SIMPLE().mitoyen, 'non');
  assert.equal(ep(applySimple(base())), 206);
});
