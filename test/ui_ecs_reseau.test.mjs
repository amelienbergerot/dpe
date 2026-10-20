// T-0029 : réseau d'eau chaude long / ballon hors volume chauffé : la seconde case est sans effet dans le moteur, l'interface le dit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const ep = (pieces, hors) => {
  const S = defaultState();
  S.ch[0] = { ...S.ch[0], ecsMixte: false };
  S.ecs = { ...S.ecs, pieces, hors };
  return compute(toEngine(S)).result.energie.kwhEpM2;
};

test('moteur : hors volume chauffé prime sur réseau long ; réseau long seul dégrade', () => {
  assert.equal(ep(false, true), ep(true, true));
  assert.ok(ep(true, false) > ep(false, false));
  assert.ok(ep(false, true) > ep(true, false));
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');

test('interface : définition du réseau long ; case grisée avec explication quand le ballon est hors volume', async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre(500);
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  const mixte = d.getElementById('f-ch-0-ecsMixte');
  if (mixte?.checked) {
    mixte.checked = false;
    mixte.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    await attendre(500);
  }
  const pieces = () => d.getElementById('f-ecs-pieces');
  assert.ok(pieces());
  assert.match(d.getElementById('form').textContent, /Réseau long : les points d’eau chaude/);
  const hors = d.getElementById('f-ecs-hors');
  hors.checked = true;
  hors.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.equal(pieces().disabled, true);
  assert.match(d.getElementById('form').textContent, /Sans effet : avec un ballon hors volume chauffé/);
});
