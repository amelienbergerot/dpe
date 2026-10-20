import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, SEUILS } from '../validation/compare.mjs';

const rapport = (over = {}, detail = []) => ({
  total: 130,
  reproductibles: 50,
  exclues: {},
  resume: { A: { n: 50, erreurs: 0, ep5: 34, ep10: 46, ep20: 49, memeClasse: 39, uneClasse: 48, biaisMedianPct: 1.8, ...over } },
  detail: { A: detail }
});
const maison = (f, ref, nouveau) => ({ f, ref, new: nouveau, refCl: 'D', newCl: 'D' });

test('compare : identique à la baseline -> ok', () => {
  const r = compare(rapport(), rapport());
  assert.equal(r.ok, true);
  assert.deepEqual(r.echecs, []);
});
test('compare : légère baisse dans la tolérance -> ok', () => {
  assert.equal(compare(rapport(), rapport({ ep10: 45, memeClasse: 38, biaisMedianPct: 2.5 })).ok, true);
});
test('compare : chaque dégradation hors tolérance est signalée', () => {
  const cas = [
    [{ ep10: 44 }, /±10 %/],
    [{ memeClasse: 37 }, /même classe/],
    [{ uneClasse: 46 }, /une classe près/],
    [{ biaisMedianPct: 4 }, /biais médian/],
    [{ biaisMedianPct: -4 }, /biais médian/],
    [{ erreurs: 1 }, /erreurs de calcul/]
  ];
  for (const [over, motif] of cas) {
    const r = compare(rapport(), rapport(over));
    assert.equal(r.ok, false, JSON.stringify(over));
    assert.match(r.echecs.join(' '), motif);
  }
});
test('compare : moins de maisons reproductibles -> échec', () => {
  const c = rapport();
  c.reproductibles = 48;
  assert.match(compare(rapport(), c).echecs[0], /reproductibles/);
});
test('compare : dérive d’une maison au-delà du seuil -> échec ; petite dérive -> info', () => {
  const base = rapport({}, [maison('a.xml', 100, 105), maison('b.xml', 100, 105)]);
  const cour = rapport({}, [maison('a.xml', 100, 120), maison('b.xml', 100, 106)]);
  const r = compare(base, cour);
  assert.equal(r.ok, false);
  assert.match(r.echecs[0], /a\.xml/);
  assert.ok(r.infos.some((i) => i.startsWith('b.xml')));
});
test('compare : maison absente de la baseline ou en erreur -> ignorée', () => {
  const base = rapport({}, [maison('a.xml', 100, 105), { f: 'c.xml', err: 'moteur' }]);
  const cour = rapport({}, [maison('nouvelle.xml', 100, 300), { f: 'c.xml', err: 'moteur' }]);
  assert.equal(compare(base, cour).ok, true);
});
test('compare : amélioration -> info invitant à mettre à jour la baseline', () => {
  const r = compare(rapport(), rapport({ ep10: 49 }));
  assert.equal(r.ok, true);
  assert.ok(r.infos.some((i) => /baseline/.test(i)));
});
test('compare : seuils personnalisables', () => {
  assert.equal(compare(rapport(), rapport({ ep10: 44 }), { ...SEUILS, tolEp10: 5 }).ok, true);
});

test('compare : une amélioration (biais et écart d’une maison réduits) n’est jamais une régression', () => {
  const base = rapport({}, [maison('a.xml', 100, 130)]);
  const cour = rapport({ biaisMedianPct: -0.2 }, [maison('a.xml', 100, 101)]);
  const r = compare(base, cour);
  assert.equal(r.ok, true);
  assert.ok(r.infos.some((i) => i.startsWith('a.xml')));
});
