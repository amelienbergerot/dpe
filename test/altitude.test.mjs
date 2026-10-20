// T-0021 : combinaisons zone climatique x classe d'altitude que le moteur sait (ou non) calculer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { altitudesPossibles, ZONES_SANS_ALTITUDE_ELEVEE, ZONE_LABEL, zoneFromCode } from '../src/zones.mjs';
import { defaultState, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';

const CP = { 1: '75001', 2: '67000', 3: '38000', 4: '35000', 5: '44000', 6: '33000', 7: '84000', 8: '13001' };

test('altitudesPossibles : H1a, H2a, H2b sans « plus de 800 m »', () => {
  assert.deepEqual(
    ZONES_SANS_ALTITUDE_ELEVEE.map((z) => ZONE_LABEL[z]),
    ['H1a', 'H2a', 'H2b']
  );
  assert.deepEqual(altitudesPossibles(1), [1, 2]);
  assert.deepEqual(altitudesPossibles('4'), [1, 2]);
  assert.deepEqual(altitudesPossibles(5), [1, 2]);
  for (const z of [2, 3, 6, 7, 8]) assert.deepEqual(altitudesPossibles(z), [1, 2, 3], ZONE_LABEL[z]);
});

test('exhaustif : altitudesPossibles = ce que le moteur sait calculer (8 zones x 3 altitudes, compute sans validation)', () => {
  for (const [zone, cp] of Object.entries(CP)) {
    assert.equal(zoneFromCode(cp), Number(zone), cp);
    for (const alt of [1, 2, 3]) {
      const S = { ...defaultState(), cp, alt };
      let calculable = true;
      try {
        compute(toEngine(S));
      } catch {
        calculable = false;
      }
      assert.equal(calculable, altitudesPossibles(zone).includes(alt), `${ZONE_LABEL[zone]} (${cp}), altitude ${alt}`);
    }
  }
});

test('validate : message explicite pour une combinaison impossible, rien pour les autres', () => {
  const S = { ...defaultState(), alt: 3 };
  assert.match(validate(S), /Au-dessus de 800 m.*H2a.*35000/);
  assert.equal(validate({ ...S, alt: 2 }), null);
  assert.equal(validate({ ...S, cp: '67000' }), null); // H1b : possible
  assert.match(validate({ ...S, cp: '75001' }), /H1a/);
});

test('compute : le message générique mentionne aussi l’altitude', () => {
  assert.throws(() => compute(toEngine({ ...defaultState(), alt: 3 })), /altitude/);
});

test('import : altitude hors 1..3 ramenée à la valeur par défaut ; combinaison impossible conservée (signalée à l’affichage)', () => {
  const s = defaultState();
  s.alt = 7;
  assert.equal(parseState(serialize(s)).alt, 1);
  s.alt = 3;
  assert.equal(parseState(serialize(s)).alt, 3);
});

// ---------- interface
const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
async function ouvrir() {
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
  return {
    dom,
    d: dom.window.document,
    async saisir(id, v) {
      const el = dom.window.document.getElementById(id);
      el.value = v;
      el.dispatchEvent(new dom.window.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(450);
    }
  };
}
const options = (p) => [...p.d.getElementById('f-alt').options].map((o) => o.value);

test('interface : en H2a (35000) pas de choix « plus de 800 m », mention de la zone', async () => {
  const p = await ouvrir();
  assert.deepEqual(options(p), ['1', '2']);
  assert.match(p.d.getElementById('f-alt').closest('label').textContent, /H2a.*pas de classe/);
});

test('interface : en H1b (67000) les trois altitudes sont proposées', async () => {
  const p = await ouvrir();
  await p.saisir('f-cp', '67000');
  assert.deepEqual(options(p), ['1', '2', '3']);
});

test('interface : altitude > 800 m choisie en H1b puis code postal H2a -> option conservée, signalée, erreur claire', async () => {
  const p = await ouvrir();
  await p.saisir('f-cp', '67000');
  await p.saisir('f-alt', '3');
  assert.match(p.d.querySelector('.final').textContent, /kWh/);
  await p.saisir('f-cp', '35000');
  assert.deepEqual(options(p), ['1', '2', '3']);
  assert.match(p.d.getElementById('f-alt').options[2].textContent, /indisponible dans cette zone/);
  assert.match(p.d.getElementById('res').textContent, /Au-dessus de 800 m.*H2a/);
  assert.equal(p.d.getElementById('reg').hidden, true);
});
