import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zoneFromCode, ZONE_LABEL, DEPT_ZONE } from '../src/zones.mjs';

test('ZONE_LABEL : 8 zones H1a..H3', () => {
  assert.deepEqual(Object.values(ZONE_LABEL), ['H1a', 'H1b', 'H1c', 'H2a', 'H2b', 'H2c', 'H2d', 'H3']);
});

test('DEPT_ZONE couvre les 96 départements métropolitains, chacun dans une zone 1..8', () => {
  const attendus = [];
  for (let d = 1; d <= 95; d++) if (d !== 20) attendus.push(String(d).padStart(2, '0'));
  attendus.push('2A', '2B');
  assert.equal(attendus.length, 96);
  for (const d of attendus) {
    assert.ok(DEPT_ZONE[d] >= 1 && DEPT_ZONE[d] <= 8, `département ${d} sans zone`);
  }
  assert.equal(Object.keys(DEPT_ZONE).length, 96);
});

test('zoneFromCode : codes postaux courants', () => {
  assert.equal(zoneFromCode('35000'), 4); // Rennes, H2a
  assert.equal(zoneFromCode('75001'), 1); // Paris, H1a
  assert.equal(zoneFromCode('13001'), 8); // Marseille, H3
  assert.equal(zoneFromCode('38000'), 3); // Grenoble, H1c
  assert.equal(zoneFromCode('67000'), 2); // Strasbourg, H1b
});

test('zoneFromCode : numéro de département seul, avec ou sans zéro initial', () => {
  assert.equal(zoneFromCode('35'), 4);
  assert.equal(zoneFromCode('6'), 8);
  assert.equal(zoneFromCode('06'), 8);
  assert.equal(zoneFromCode(35), 4);
});

test('zoneFromCode : Corse (2A/2B, codes postaux 200xx et 202xx)', () => {
  assert.equal(zoneFromCode('2A'), 8);
  assert.equal(zoneFromCode('2b'), 8);
  assert.equal(zoneFromCode('20000'), 8); // Ajaccio
  assert.equal(zoneFromCode('20200'), 8); // Bastia
});

test('zoneFromCode : espaces ignorés', () => {
  assert.equal(zoneFromCode('  35000 '), 4);
});

test('zoneFromCode : codes invalides -> null', () => {
  assert.equal(zoneFromCode('99999'), null);
  assert.equal(zoneFromCode(''), null);
  assert.equal(zoneFromCode('abc'), null);
  assert.equal(zoneFromCode('00000'), null);
});
