import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prng, valeursCandidates, specsActives, nbCombinaisons, plan, evaluer, agreger, calculerFourchette, lire, MAX_VALEURS } from '../src/uncertainty.mjs';
import { defaultState } from '../src/form.mjs';

const etat = () => defaultState();

// ---------- prng
test('prng : reproductible, dans [0,1[, graines différentes -> suites différentes', () => {
  const a = prng(42),
    b = prng(42),
    c = prng(43);
  const sa = Array.from({ length: 20 }, a),
    sb = Array.from({ length: 20 }, b),
    sc = Array.from({ length: 20 }, c);
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  assert.ok(sa.every((x) => x >= 0 && x < 1));
});

// ---------- valeursCandidates
test('valeursCandidates : liste dédoublonnée et plafonnée', () => {
  assert.deepEqual(valeursCandidates({ valeurs: ['a', 'b', 'a', 1, '1'] }), ['a', 'b', 1]);
  assert.equal(valeursCandidates({ valeurs: Array.from({ length: 50 }, (_, i) => i) }).length, MAX_VALEURS);
});
test('valeursCandidates : intervalle discrétisé, bornes incluses', () => {
  assert.deepEqual(valeursCandidates({ min: 1950, max: 2000, n: 3 }), [1950, 1975, 2000]);
  assert.deepEqual(valeursCandidates({ min: 0, max: 1, n: 5 }), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(valeursCandidates({ min: 10, max: 2, n: 3 }), [2, 6, 10]); // bornes inversées
  assert.deepEqual(valeursCandidates({ min: 5, max: 5, n: 4 }), [5]);
  assert.equal(valeursCandidates({ min: 0, max: 100, n: 999 }).length, MAX_VALEURS);
  assert.equal(valeursCandidates({ min: 0, max: 100 }).length, 5); // n par défaut
});
test('valeursCandidates : entrées invalides -> vide', () => {
  for (const spec of [undefined, null, {}, { min: 'a', max: 3 }, { min: '', max: 3 }, { min: 1, max: NaN }, { valeurs: 'x' }]) {
    assert.deepEqual(valeursCandidates(spec), [], JSON.stringify(spec));
  }
});

// ---------- specsActives
test('specsActives : au moins 2 valeurs et chemin sûr', () => {
  const s = specsActives({
    annee: { min: 1950, max: 2000, n: 3 },
    'simple.isoMurs': { valeurs: ['aucune', 'plus10'] },
    'simple.vitrage': { valeurs: [2] },
    '__proto__.x': { valeurs: [1, 2] },
    'a.constructor.b': { valeurs: [1, 2] },
    'chemin invalide!': { valeurs: [1, 2] }
  });
  assert.deepEqual(
    s.map((x) => x.chemin),
    ['annee', 'simple.isoMurs']
  );
  assert.deepEqual(specsActives(undefined), []);
});
test('nbCombinaisons : produit des tailles', () => {
  assert.equal(nbCombinaisons([{ valeurs: [1, 2, 3] }, { valeurs: [1, 2] }]), 6);
  assert.equal(nbCombinaisons([]), 1);
});

// ---------- plan
test('plan : produit cartésien complet quand il tient dans le plafond', () => {
  const specs = [
    { chemin: 'a', valeurs: [1, 2, 3] },
    { chemin: 'b', valeurs: ['x', 'y'] }
  ];
  const p = plan(specs, { max: 10 });
  assert.equal(p.length, 6);
  assert.equal(new Set(p.map((x) => JSON.stringify(x))).size, 6);
});
test('plan : échantillon équilibré, reproductible, borné par le plafond', () => {
  const specs = [
    { chemin: 'a', valeurs: [1, 2, 3, 4] },
    { chemin: 'b', valeurs: [1, 2, 3, 4, 5] },
    { chemin: 'c', valeurs: [1, 2, 3] }
  ];
  const p = plan(specs, { max: 30, graine: 7 });
  assert.equal(p.length, 30);
  assert.deepEqual(p, plan(specs, { max: 30, graine: 7 }));
  assert.notDeepEqual(p, plan(specs, { max: 30, graine: 8 }));
  for (const s of specs) {
    const n = s.valeurs.map((v) => p.filter((x) => x[s.chemin] === v).length);
    assert.ok(Math.max(...n) - Math.min(...n) <= 1, `${s.chemin} déséquilibré : ${n}`);
  }
});
test('plan : sans incertitude -> vide', () => {
  assert.deepEqual(plan([]), []);
});

// ---------- evaluer
test('evaluer : résultat complet pour une affectation valide, état d’entrée inchangé', () => {
  const S = etat();
  const copie = structuredClone(S);
  const r = evaluer(S, { 'simple.isoMurs': 'aucune' });
  assert.ok(r.ep > 206);
  assert.match(r.classe, /^[A-G]$/);
  assert.match(r.finale, /^[A-G]$/);
  assert.deepEqual(S, copie);
});
test('evaluer : sans affectation, retrouve le calcul nominal (206 kWh/m²)', () => {
  assert.equal(evaluer(etat(), {}).ep, 206);
});
test('evaluer : chemin inconnu, valeur invalide ou état incalculable -> null', () => {
  assert.equal(evaluer(etat(), { 'simple.inexistant': 1 }), null);
  assert.equal(evaluer(etat(), { 'a.b.c': 1 }), null);
  assert.equal(evaluer(etat(), { annee: 0 }), null);
  assert.equal(evaluer(etat(), { sh: -3 }), null);
  assert.equal(evaluer(etat(), { alt: 3 }), null); // H2a, > 800 m : non calculable (T-0021)
});
test('evaluer : classe finale = la moins bonne de l’énergie et du climat', () => {
  const r = evaluer(etat(), { 'ch.0.fam': 'fioul', 'ch.0.modele': 79 });
  assert.ok('ABCDEFG'.indexOf(r.finale) >= Math.max('ABCDEFG'.indexOf(r.classe), 'ABCDEFG'.indexOf(r.classeGes)));
  assert.equal(r.finale, 'ABCDEFG'[Math.max('ABCDEFG'.indexOf(r.classe), 'ABCDEFG'.indexOf(r.classeGes))]);
});
test('lire : chemin pointé', () => {
  assert.equal(lire(etat(), 'ch.0.fam'), 'gaz');
  assert.equal(lire(etat(), 'simple.fenetres.sud'), 4);
  assert.equal(lire(etat(), 'absent.x.y'), undefined);
});

// ---------- agreger
test('agreger : statistiques, répartitions et influents sur des résultats connus', () => {
  const res = (ep, classe) => ({ ep, ges: ep / 5, classe, classeGes: 'C', finale: classe });
  const lignes = [
    { affectation: { a: 1, b: 'x' }, res: res(100, 'C') },
    { affectation: { a: 1, b: 'y' }, res: res(102, 'C') },
    { affectation: { a: 2, b: 'x' }, res: res(200, 'D') },
    { affectation: { a: 2, b: 'y' }, res: res(202, 'D') },
    { affectation: { a: 2, b: 'z' }, res: null }
  ];
  const r = agreger(lignes, [{ chemin: 'a' }, { chemin: 'b' }]);
  assert.equal(r.n, 4);
  assert.equal(r.ignores, 1);
  assert.deepEqual([r.ep.min, r.ep.max, r.ep.mediane], [100, 202, 151]);
  assert.equal(r.classes.C, 0.5);
  assert.equal(r.classes.D, 0.5);
  assert.equal(r.influents[0].chemin, 'a');
  assert.ok(r.influents[0].part > 0.99);
  assert.ok(r.influents[1].part < 0.01);
});
test('agreger : aucun résultat valide -> null ; EP constant -> influence nulle', () => {
  assert.equal(agreger([{ affectation: {}, res: null }], []), null);
  const l = [1, 2].map((v) => ({ affectation: { a: v }, res: { ep: 50, ges: 5, classe: 'B', classeGes: 'B', finale: 'B' } }));
  assert.equal(agreger(l, [{ chemin: 'a' }]).influents[0].part, 0);
});

// ---------- calculerFourchette
test('calculerFourchette : aucune incertitude (ou une seule valeur) -> null', async () => {
  assert.equal(await calculerFourchette(etat(), {}), null);
  assert.equal(await calculerFourchette(etat(), { 'simple.isoMurs': { valeurs: ['aucune'] } }), null);
  assert.equal(await calculerFourchette(etat(), { 'champ.inexistant': { valeurs: [1, 2] } }), null);
});
test('calculerFourchette : isolation des murs inconnue -> fourchette qui encadre le cas nominal', async () => {
  const S = etat();
  const f = await calculerFourchette(S, { 'simple.isoMurs': { valeurs: ['aucune', 'moins10', 'plus10', 'inconnue'] } });
  assert.equal(f.resume.n, 4);
  assert.equal(f.combinaisons, 4);
  assert.equal(f.echantillonne, false);
  assert.ok(f.resume.ep.min < 206 && 206 < f.resume.ep.max, JSON.stringify(f.resume.ep));
  assert.ok(f.resume.ep.min < f.resume.ep.mediane && f.resume.ep.mediane < f.resume.ep.max);
  assert.ok(Math.abs(Object.values(f.resume.finales).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.equal(f.resume.influents[0].chemin, 'simple.isoMurs');
  assert.ok(f.resume.influents[0].part > 0.99);
});
test('calculerFourchette : plusieurs champs, champ le plus influent en tête', async () => {
  const f = await calculerFourchette(etat(), {
    'simple.isoMurs': { valeurs: ['aucune', 'plus10'] },
    'simple.vitrage': { valeurs: [2, 3] },
    annee: { min: 1960, max: 1990, n: 3 }
  });
  assert.equal(f.resume.n, 12);
  assert.deepEqual(f.champs, ['simple.isoMurs', 'simple.vitrage', 'annee']);
  assert.equal(f.resume.influents[0].chemin, 'simple.isoMurs');
  assert.ok(f.resume.influents.every((i) => i.part >= 0 && i.part <= 1));
});
test('calculerFourchette : trop de combinaisons -> échantillonnage reproductible', async () => {
  const inc = {
    annee: { min: 1950, max: 2010, n: 6 },
    sh: { min: 80, max: 140, n: 5 },
    'simple.isoMurs': { valeurs: ['aucune', 'moins10', 'plus10', 'inconnue'] }
  };
  const a = await calculerFourchette(etat(), inc, { max: 20, graine: 3 });
  const b = await calculerFourchette(etat(), inc, { max: 20, graine: 3 });
  assert.equal(a.combinaisons, 120);
  assert.equal(a.echantillonne, true);
  assert.equal(a.resume.n, 20);
  assert.deepEqual(a.resume, b.resume);
});
test('calculerFourchette : combinaisons non calculables ignorées et comptées', async () => {
  const f = await calculerFourchette(etat(), { alt: { valeurs: [1, 2, 3] } }); // 3 = impossible en H2a
  assert.equal(f.resume.n, 2);
  assert.equal(f.resume.ignores, 1);
});
test('calculerFourchette : progression et annulation', async () => {
  const progres = [];
  const inc = { annee: { min: 1950, max: 2010, n: 6 }, 'simple.isoMurs': { valeurs: ['aucune', 'plus10'] } };
  const f = await calculerFourchette(etat(), inc, { lot: 4, onProgress: (fait, total) => progres.push([fait, total]) });
  assert.equal(f.resume.n, 12);
  assert.deepEqual(progres.at(-1), [12, 12]);
  assert.ok(progres.length >= 3);
  let appels = 0;
  assert.equal(await calculerFourchette(etat(), inc, { lot: 2, annule: () => ++appels > 2 }), null);
});
test('calculerFourchette : mode avancé, épaisseur d’isolant incertaine sur un mur', async () => {
  const S = { ...etat(), mode: 'avance' };
  S.murs[0].iso = { mode: 'epaisseur', type: 3, epaisseur: 6, resistance: 2, periode: 3 };
  const f = await calculerFourchette(S, { 'murs.0.iso.epaisseur': { valeurs: [0, 6, 20] } });
  assert.equal(f.resume.n, 3);
  assert.ok(f.resume.ep.max > f.resume.ep.min);
});
