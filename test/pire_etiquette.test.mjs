// T-0053 : une seule définition de « la pire des deux étiquettes » (audit R-18).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pire, LETTRES } from '../src/reglementation.mjs';

test('pire : toutes les paires, symétrique, idempotente', () => {
  for (const a of LETTRES)
    for (const b of LETTRES) {
      assert.equal(pire(a, b), LETTRES[Math.max(LETTRES.indexOf(a), LETTRES.indexOf(b))]);
      assert.equal(pire(a, b), pire(b, a));
    }
  assert.equal(pire('C', 'C'), 'C');
  assert.equal(pire('A', 'G'), 'G');
});

test('aucun module de src/ ne recalcule la pire étiquette à la main', () => {
  for (const f of ['compute', 'uncertainty']) assert.doesNotMatch(readFileSync(`src/${f}.mjs`, 'utf8'), /Math\.max\([^)]*indexOf\([^)]*\),[^)]*indexOf/, f);
});
