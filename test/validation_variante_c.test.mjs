// T-0044 : variante C de la validation (entrées limitées au formulaire) et sa comparaison à la baseline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { projeterSurFormulaire, HORS_FORMULAIRE } from '../roundtrip_lib.mjs';
import { compare } from '../validation/compare.mjs';

test('projeterSurFormulaire : retire les entrées que le formulaire ne produit pas, sans modifier l’original', () => {
  const st = {
    anneeConstruction: undefined,
    periodeConstruction: '2',
    zone: 'h2a',
    murs: [{ nom: 'm', surfaceOpaque: 30, enduitDpe: true, surfaceAiu: 1, surfaceAue: 2, u0: 2, longueur: 10 }],
    baies: [{ nom: 'b', dormant: 5, retourIsolation: 1, doubleFenetre: 1, masqueProche: 2, largeur: 1 }],
    portes: [{ adjacence: '1', dormant: 1, retourIsolation: 0, surface: 2 }],
    planchersBas: [{ surfaceAiu: 1, surfaceAue: 2, surface: 50 }],
    chauffages: [{ carac: 2, reseauIsole: true, secondaires: [{ ventouse: true, horsVolumeChauffe: true, puissance: 3, carac: 1, generateur: 5 }] }],
    ecs: { carac: 2, mixte: true, ventouse: true, puissance: 3, generateur: 1 }
  };
  const copie = structuredClone(st);
  const p = projeterSurFormulaire(st);
  assert.deepEqual(st, copie, 'l’original n’est pas modifié');
  for (const [liste, cles] of Object.entries(HORS_FORMULAIRE)) for (const x of p[liste]) for (const k of cles) assert.equal(k in x, false, `${liste}.${k}`);
  assert.deepEqual(p.chauffages[0].secondaires[0], { generateur: 5 });
  assert.deepEqual(p.ecs, { generateur: 1 });
  assert.equal(p.murs[0].longueur, 10);
  assert.equal(p.zone, 'h2a');
  assert.equal('periodeConstruction' in p, false);
  assert.equal(p.anneeConstruction, 1960, 'année représentative de la période 1948-1974');
  const avecAnnee = projeterSurFormulaire({ ...st, anneeConstruction: 1985 });
  assert.equal(avecAnnee.anneeConstruction, 1985, 'une année connue est conservée');
});

test('compare : une régression de la variante C est signalée, une amélioration seulement notée', () => {
  const base = JSON.parse(readFileSync('validation/baseline.json', 'utf8'));
  assert.equal(compare(base, base).ok, true);
  const moins = structuredClone(base);
  moins.resume.C.ep10 -= 3;
  const r = compare(base, moins);
  assert.equal(r.ok, false);
  assert.match(r.echecs.join(' '), /variante C, EP à ±10 %/);
  const plus = structuredClone(base);
  plus.resume.C.ep10 += 3;
  const m = compare(base, plus);
  assert.equal(m.ok, true);
  assert.match(m.infos.join(' '), /variante C/);
  const sans = structuredClone(base);
  delete sans.resume.C;
  assert.equal(compare(sans, base).ok, true, 'ancienne baseline sans variante C acceptée');
});
