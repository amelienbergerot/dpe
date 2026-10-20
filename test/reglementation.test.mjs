import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  JALONS,
  INTERDICTIONS_LOCATION,
  statutJalon,
  jalonA,
  pire,
  pireClasseInterdite,
  locationInterdite,
  frise,
  echeancesLocation
} from '../src/reglementation.mjs';
import { COEFF_EP_2_3, COEFF_EP_1_9, COEFF_EP_1_7 } from '@open3cl/engine/conso.js';
import { defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const resultat = (over = {}) => compute(toEngine({ ...defaultState(), ...over })).result;
const electrique = () => {
  const S = defaultState();
  S.ch[0] = { ...S.ch[0], fam: 'joule', modele: 0, ecsMixte: false };
  return compute(toEngine(S)).result;
};

test('jalons : coefficients identiques à ceux du moteur Open3CL, ordre chronologique, sources renseignées', () => {
  assert.deepEqual(
    JALONS.map((j) => j.coefficient),
    [COEFF_EP_2_3, COEFF_EP_1_9, COEFF_EP_1_7]
  );
  assert.deepEqual(
    JALONS.map((j) => j.id),
    ['avant2026', '2026', '2027']
  );
  assert.ok(JALONS.every((j) => j.source && j.libelle));
  assert.equal(JALONS[0].fin, '2025-12-31');
  assert.equal(JALONS[1].debut, '2026-01-01');
  assert.equal(JALONS[2].debut, '2027-01-01');
  assert.equal(JALONS[2].fin, null);
});

test('jalons contigus : pas de trou ni de chevauchement autour des changements', () => {
  for (const [date, id] of [
    ['2020-06-01', 'avant2026'],
    ['2025-12-31', 'avant2026'],
    ['2026-01-01', '2026'],
    ['2026-12-31', '2026'],
    ['2027-01-01', '2027'],
    ['2040-01-01', '2027']
  ]) {
    assert.equal(jalonA(date).id, id, date);
  }
});

test('statutJalon : passé, en vigueur, à venir (aujourd’hui = 2026-10-20)', () => {
  assert.deepEqual(
    JALONS.map((j) => statutJalon(j, '2026-10-20')),
    ['passé', 'en vigueur', 'à venir']
  );
  assert.deepEqual(
    JALONS.map((j) => statutJalon(j, '2025-06-01')),
    ['en vigueur', 'à venir', 'à venir']
  );
  assert.deepEqual(
    JALONS.map((j) => statutJalon(j, '2028-01-01')),
    ['passé', 'passé', 'en vigueur']
  );
});

test('dates invalides refusées', () => {
  for (const d of ['', 'demain', '2026-13-45', undefined, 20261020]) {
    assert.throws(() => statutJalon(JALONS[0], d), /Date invalide/, String(d));
    assert.throws(() => jalonA(d), /Date invalide/);
    assert.throws(() => pireClasseInterdite(d), /Date invalide/);
  }
});

test('pire : plus mauvaise des deux étiquettes', () => {
  assert.equal(pire('A', 'C'), 'C');
  assert.equal(pire('F', 'B'), 'F');
  assert.equal(pire('D', 'D'), 'D');
});

test('interdictions de location : calendrier G 2025, F 2028, E 2034 (cumulatif)', () => {
  assert.deepEqual(
    INTERDICTIONS_LOCATION.map((i) => [i.debut, i.classe]),
    [
      ['2025-01-01', 'G'],
      ['2028-01-01', 'F'],
      ['2034-01-01', 'E']
    ]
  );
  assert.equal(pireClasseInterdite('2024-12-31'), null);
  assert.equal(pireClasseInterdite('2025-01-01'), 'G');
  assert.equal(pireClasseInterdite('2027-12-31'), 'G');
  assert.equal(pireClasseInterdite('2028-01-01'), 'F');
  assert.equal(pireClasseInterdite('2033-12-31'), 'F');
  assert.equal(pireClasseInterdite('2034-01-01'), 'E');
});

test('locationInterdite : par étiquette et par date', () => {
  assert.equal(locationInterdite('G', '2024-12-31'), false);
  assert.equal(locationInterdite('G', '2025-01-01'), true);
  assert.equal(locationInterdite('F', '2027-12-31'), false);
  assert.equal(locationInterdite('F', '2028-01-01'), true);
  assert.equal(locationInterdite('G', '2028-01-01'), true);
  assert.equal(locationInterdite('E', '2033-12-31'), false);
  assert.equal(locationInterdite('E', '2034-01-01'), true);
  assert.equal(locationInterdite('D', '2040-01-01'), false);
  assert.equal(locationInterdite('A', '2040-01-01'), false);
});

test('frise : logement chauffé au gaz -> peu d’écart entre les trois jalons (seuls éclairage et auxiliaires sont électriques)', () => {
  const f = frise(resultat(), '2026-10-20');
  assert.equal(f.lignes.length, 3);
  const eps = f.lignes.map((l) => l.ep);
  assert.ok(Math.max(...eps) - Math.min(...eps) < 25, `écart faible attendu pour du gaz : ${eps}`);
});

test('frise : logement tout électrique -> EP décroissant 2,3 > 1,9 > 1,7, statuts datés', () => {
  const f = frise(electrique(), '2026-10-20');
  const [a, b, c] = f.lignes;
  assert.ok(a.ep > b.ep && b.ep > c.ep, `${a.ep} > ${b.ep} > ${c.ep}`);
  assert.equal(f.inchange, false);
  assert.deepEqual(
    f.lignes.map((l) => l.statut),
    ['passé', 'en vigueur', 'à venir']
  );
  assert.deepEqual(
    f.lignes.map((l) => l.coefficient),
    [2.3, 1.9, 1.7]
  );
});

test('frise : étiquette finale = pire de l’énergie et du climat à chaque jalon', () => {
  for (const l of frise(electrique(), '2026-10-20').lignes) {
    assert.equal(l.finale, pire(l.classeEnergie, l.classeGes));
    assert.match(l.finale, /^[A-G]$/);
  }
});

test('frise : la ligne en vigueur (1,9) reprend exactement le résultat principal', () => {
  const r = resultat();
  const l = frise(r, '2026-10-20').lignes.find((x) => x.statut === 'en vigueur');
  assert.equal(l.ep, r.energie.kwhEpM2);
  assert.equal(l.classeEnergie, r.energie.classe);
});

test('frise : logement sans électricité -> inchangé détecté sur un résultat synthétique', () => {
  const r = {
    climat: { classe: 'C' },
    energie: { kwhEpM2: 120, classe: 'C', kwhEpM2_2026: 120, classe2026: 'C', kwhEpM2_2_3: 120, classeAvec2_3: 'C', kwhEpM2_2027: 120, classe2027: 'C' }
  };
  assert.equal(frise(r, '2026-10-20').inchange, true);
});

test('échéances de location : étiquette applicable à chaque date et interdiction', () => {
  const r = {
    climat: { classe: 'B' },
    energie: { kwhEpM2: 300, classe: 'E', kwhEpM2_2026: 300, classe2026: 'E', kwhEpM2_2_3: 340, classeAvec2_3: 'F', kwhEpM2_2027: 270, classe2027: 'D' }
  };
  const e = echeancesLocation(r, '2026-10-20');
  assert.deepEqual(
    e.map((x) => [x.debut, x.classeInterdite, x.coefficient, x.finale, x.interdite, x.passee]),
    [
      ['2025-01-01', 'G', 2.3, 'F', false, true], // F en 2025 : louable (seul G interdit)
      ['2028-01-01', 'F', 1.7, 'D', false, false], // D avec le coefficient 1,7
      ['2034-01-01', 'E', 1.7, 'D', false, false]
    ]
  );
  const mauvais = {
    climat: { classe: 'G' },
    energie: { kwhEpM2: 600, classe: 'G', kwhEpM2_2026: 600, classe2026: 'G', kwhEpM2_2_3: 600, classeAvec2_3: 'G', kwhEpM2_2027: 600, classe2027: 'G' }
  };
  assert.ok(echeancesLocation(mauvais, '2026-10-20').every((x) => x.interdite));
  const limite = {
    climat: { classe: 'A' },
    energie: { kwhEpM2: 300, classe: 'E', kwhEpM2_2026: 300, classe2026: 'E', kwhEpM2_2_3: 300, classeAvec2_3: 'E', kwhEpM2_2027: 300, classe2027: 'E' }
  };
  assert.deepEqual(
    echeancesLocation(limite, '2026-10-20').map((x) => x.interdite),
    [false, false, true]
  );
});
