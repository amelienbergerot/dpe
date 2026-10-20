// Test de fumée de l'interface dans jsdom : charge dist/estimateur-dpe.html (reconstruit par `pretest`), vérifie le calcul de l'exemple et la réactivité.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole, attendre } from './ui_helpers.mjs';

const erreurs = [];
let dom;
const texteFinal = () => dom.window.document.querySelector('.final')?.textContent.replace(/\s+/g, ' ').trim();

before(async () => {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => erreurs.push(e.message));
  vc.on('error', (e) => erreurs.push(String(e)));
  dom = new JSDOM(readFileSync('dist/estimateur-dpe.html', 'utf8'), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    virtualConsole: vc,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  }); // jsdom n'expose pas structuredClone (utilisé par le moteur)
  await attendre(600);
});

test('ui : chargement sans erreur et résultat affiché pour l’exemple', () => {
  assert.deepEqual(erreurs, []);
  const t = texteFinal();
  assert.ok(t && /[A-G]/.test(t), `résultat final absent : ${t}`);
  assert.ok(dom.window.document.querySelectorAll('#form input, #form select').length > 15, 'formulaire rendu');
});

test('ui : le passage au tout électrique recalcule le résultat', async () => {
  const avant = texteFinal();
  const sel = dom.window.document.querySelector('#f-ch-0-fam');
  assert.ok(sel, 'sélecteur de famille de chauffage');
  sel.value = 'joule';
  sel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.notEqual(texteFinal(), avant);
  assert.deepEqual(erreurs, []);
});

test('ui : surface habitable vide -> message d’erreur, pas de plantage', async () => {
  const el = dom.window.document.querySelector('#f-sh');
  assert.ok(el, 'champ surface');
  el.value = '';
  el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.match(dom.window.document.getElementById('res').textContent, /surface habitable/i);
});

test('ui : résultat de l’exemple identique à la référence (mode simple par défaut : 206 kWh EP/m², 45 kg CO₂/m², étiquette D)', async () => {
  const d = new JSDOM(readFileSync('dist/estimateur-dpe.html', 'utf8'), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre(600);
  const t = d.window.document.querySelector('.final').textContent.replace(/\s+/g, ' ');
  assert.match(t, /^D /);
  assert.match(t, /206 kWh/);
  assert.match(t, /45 kg/);
});
