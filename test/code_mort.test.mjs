// T-0049 : suppression du code mort, constantes alignées, périmètre des portes avec valeurs en chaînes (audit R-14).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildDpe } from '../src/builder.mjs';
import { SAMPLE, toEngine, validate, MAX_INSTALLATIONS_CHAUFFAGE } from '../src/form.mjs';
import { appliquerAction } from '../src/actions.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { maisonSynth } from './fixture.mjs';

const liaisonsPorte = (porte) => {
  const st = structuredClone(maisonSynth);
  st.portes = [{ nom: 'Porte', mur: 0, nombre: 1, type: '1', pose: '2', joints: true, ...porte }];
  const dpe = buildDpe(st);
  const col = dpe.logement.enveloppe.pont_thermique_collection.pont_thermique;
  return col.filter((p) => /Porte/.test(p.donnee_entree.description)).map((p) => p.donnee_entree.l);
};

test('porte avec largeur et hauteur saisies : périmètre calculé numériquement, y compris avec des chaînes', () => {
  assert.deepEqual(liaisonsPorte({ largeur: 0.9, hauteur: 2.1, surface: 1.89 }), [6]);
  assert.deepEqual(liaisonsPorte({ largeur: '0.9', hauteur: '2.1', surface: '1.89' }), [6], 'avant : concaténation de chaînes, pont omis sans erreur');
  const sans = liaisonsPorte({ surface: 2 });
  assert.ok(Math.abs(sans[0] - 2 * (2 / 2.1 + 2.1)) < 0.01, `repli sur la surface : ${sans[0]}`);
});

test('installations de chauffage : même limite partout (formulaire, actions, import, validation)', () => {
  assert.equal(MAX_INSTALLATIONS_CHAUFFAGE, 3);
  const S = SAMPLE();
  for (let k = 0; k < 6; k++) appliquerAction(S, 'add-ch');
  assert.equal(S.ch.length, MAX_INSTALLATIONS_CHAUFFAGE);
  const trop = SAMPLE();
  for (let k = 0; k < 4; k++) trop.ch.push(structuredClone(trop.ch[0]));
  assert.match(validate(trop), /Au plus 3 installations/);
  assert.throws(() => parseState(serialize(trop)), /entre 1 et 3 éléments/);
});

test('le commentaire des pignons mitoyens dit « ouest, puis est » comme le code et l’aide', () => {
  const src = readFileSync('src/simple.mjs', 'utf8');
  assert.match(src, /pignons mitoyens \(ouest, puis est\)/);
  assert.match(src, /un: \['ouest'\], deux: \['ouest', 'est'\]/);
});

test('plus de code mort repéré par l’audit', () => {
  assert.doesNotMatch(readFileSync('src/builder.mjs', 'utf8'), /refends répartis au prorata/);
  assert.doesNotMatch(readFileSync('src/form.mjs', 'utf8'), /const c0=S\.ch\[0\],f0=/);
  const app = readFileSync('app/app.html', 'utf8');
  assert.doesNotMatch(app, /eauOk|surlignePont|const MAX_ECS_EXTRA=/);
});
