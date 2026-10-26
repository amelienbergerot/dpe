// T-0033 : déperditions par élément et maquette 3D.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE, defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { deperditionsParElement } from '../src/deperditions.mjs';
import { construireMaison, emprise } from '../src/maison3d.mjs';

const cas = [
  ['détaillé', SAMPLE()],
  ['simple', defaultState()]
];
for (const [nom, S] of cas) {
  const st = toEngine(S);
  const c = compute(st);
  const dep = deperditionsParElement(c.dpe);
  const d = c.result.deperditions;
  const somme = (t) => dep.elements.filter((e) => e.type === t).reduce((a, e) => a + e.wk, 0);

  test(`déperditions par élément (${nom}) : la somme par famille égale celle du moteur`, () => {
    assert.ok(Math.abs(somme('mur') - d.deperdition_mur) < 1e-6);
    assert.ok(Math.abs(somme('plancher_bas') - d.deperdition_plancher_bas) < 1e-6);
    assert.ok(Math.abs(somme('plancher_haut') - d.deperdition_plancher_haut) < 1e-6);
    assert.ok(Math.abs(somme('baie') - d.deperdition_baie_vitree) < 1e-6);
    assert.ok(Math.abs(somme('porte') - d.deperdition_porte) < 1e-6);
    assert.ok(Math.abs(somme('ponts') - d.deperdition_pont_thermique) < 1e-6);
    assert.ok(Math.abs(somme('air') - d.deperdition_renouvellement_air) < 1e-6);
    assert.ok(Math.abs(dep.elements.reduce((a, e) => a + e.part, 0) - 1) < 1e-9);
  });

  test(`maquette 3D (${nom}) : chaque face est reliée à un élément du calcul, géométrie cohérente`, () => {
    const m = construireMaison(st, dep);
    const ids = new Set(dep.elements.map((e) => e.id));
    for (const f of m.faces) {
      assert.ok(f.id === null || ids.has(f.id), `référence inconnue ${f.id}`);
      assert.ok(f.pts.length >= 3 && f.pts.every((p) => p.length === 3 && p.every(Number.isFinite)));
    }
    for (const e of dep.elements.filter((x) => ['mur', 'baie', 'porte', 'plancher_bas', 'plancher_haut'].includes(x.type))) {
      assert.ok(
        m.faces.some((f) => f.id === e.id),
        `${e.id} non dessiné`
      );
    }
    assert.ok(m.faces.filter((f) => f.id === null).every((f) => f.kind === 'toit'));
  });
}

test('emprise : dimensions depuis les murs, repli sur la surface', () => {
  const st = toEngine(SAMPLE());
  assert.deepEqual(emprise(st), { X: 10, Y: 5 });
  const e = emprise({ murs: [], planchersBas: [{ surface: 60 }], niveaux: 1 });
  assert.ok(Math.abs(e.X * e.Y - 60) < 1e-6);
});

import { projeter } from '../src/maison3d.mjs';
test('projection : l’observateur est au sud, au-dessus ; l’est est à droite', () => {
  const vue = { yaw: 0, pitch: 0.5, centre: [5, 2.5, 2.5] };
  assert.ok(projeter([5, 0, 0], vue).profondeur < projeter([5, 5, 0], vue).profondeur, 'le sud est plus proche que le nord');
  assert.ok(projeter([5, 2.5, 5], vue).y > projeter([5, 2.5, 0], vue).y, 'le haut est en haut');
  assert.ok(projeter([10, 2.5, 2.5], vue).x > projeter([0, 2.5, 2.5], vue).x, 'l’est est à droite');
  const t = { ...vue, pitch: 0 };
  assert.ok(Math.abs(projeter([5, 0, 2.5], t).y) < 1e-9);
});

import { aretesPont } from '../src/maison3d.mjs';
test('arêtes des ponts thermiques : longueur retrouvée sur la maquette, pour chaque liaison', () => {
  for (const [, S] of cas) {
    const st = toEngine(S);
    const c = compute(st);
    const dep = deperditionsParElement(c.dpe);
    const m = construireMaison(st, dep);
    const ponts = dep.elements.find((e) => e.id === 'ponts').detail;
    assert.ok(ponts.length >= 5);
    for (const p of ponts) {
      assert.ok(p.ref1 && p.ref2, p.nom);
      const a = aretesPont(m, p.ref1, p.ref2);
      assert.ok(a.length > 0, `aucune arête pour ${p.nom}`);
      const l = a.filter((x) => x.ref === p.ref2).reduce((s, x) => s + x.longueur, 0);
      assert.ok(Math.abs(l - p.longueur) / p.longueur < 0.05, `${p.nom} : ${l.toFixed(2)} m sur la maquette pour ${p.longueur} m`);
    }
  }
});

import { VUES } from '../src/maison3d.mjs';
test('vues prédéfinies : la façade annoncée est la plus proche de l’observateur', () => {
  const centre = [5, 2.5, 2.5];
  const facades = { sud: [5, 0, 2.5], nord: [5, 5, 2.5], est: [10, 2.5, 2.5], ouest: [0, 2.5, 2.5] };
  for (const [nom, pt] of Object.entries(facades)) {
    const d = projeter(pt, { ...VUES[nom], centre }).profondeur;
    for (const [autre, q] of Object.entries(facades))
      if (autre !== nom) assert.ok(d < projeter(q, { ...VUES[nom], centre }).profondeur, `${nom} devant ${autre}`);
  }
  const haut = { ...VUES.dessus, centre };
  assert.ok(projeter([5, 2.5, 5], haut).profondeur < projeter([5, 2.5, 0], haut).profondeur, 'vue de dessus : le toit est devant le sol');
});

// T-0076 : les ouvertures d'un même mur ne se superposent pas (chaque entrée était auparavant posée à partir du milieu du mur, sans tenir compte des autres)
const chevauchent = (p, q) => p.x0 < q.x1 - 1e-9 && q.x0 < p.x1 - 1e-9 && p.z0 < q.z1 - 1e-9 && q.z0 < p.z1 - 1e-9;
const rectangles = (faces, axe) =>
  faces
    .filter((f) => f.kind === 'baie' || f.kind === 'porte')
    .map((f) => {
      const u = f.pts.map((p) => p[axe]),
        z = f.pts.map((p) => p[2]);
      return { id: f.id, x0: Math.min(...u), x1: Math.max(...u), z0: Math.min(...z), z1: Math.max(...z) };
    });
function maisonChargee(nbEntrees, nombre, largeur) {
  const S = SAMPLE();
  S.baies = Array.from({ length: nbEntrees }, (_, i) => ({ ...S.baies[0], nom: `Fenêtres ${i}`, mur: 0, largeur, hauteur: 1.2, nombre }));
  S.portes = [{ ...S.portes[0], mur: 0, nombre: 2 }];
  const st = toEngine(S);
  const dep = deperditionsParElement(compute(st).dpe);
  return construireMaison(st, dep);
}
test('maquette 3D : plusieurs entrées de fenêtres et de portes sur un même mur ne se superposent pas', () => {
  const m = maisonChargee(5, 2, 1.1);
  const r = rectangles(m.faces, 0); // mur sud : X
  assert.ok(r.length >= 12);
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) assert.ok(!chevauchent(r[i], r[j]), `${r[i].id} chevauche ${r[j].id}`);
  assert.ok(
    r.every((x) => x.x0 >= -1e-9 && x.x1 <= m.X + 1e-9),
    'dans la largeur du mur'
  );
});
test('maquette 3D : un mur trop chargé resserre ses ouvertures au lieu de les superposer ou de déborder', () => {
  const m = maisonChargee(8, 5, 1);
  const r = rectangles(m.faces, 0);
  assert.ok(r.length > 20);
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) assert.ok(!chevauchent(r[i], r[j]), `${r[i].id} chevauche ${r[j].id}`);
  assert.ok(r.every((x) => x.x0 >= -1e-9 && x.x1 <= m.X + 1e-9));
});
test('maquette 3D : les portes restent au rez-de-chaussée même quand les fenêtres remplissent le mur', () => {
  const m = maisonChargee(8, 5, 1);
  for (const f of m.faces.filter((x) => x.kind === 'porte')) assert.ok(Math.min(...f.pts.map((p) => p[2])) < 1e-9);
});
