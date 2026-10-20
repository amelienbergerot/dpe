// T-0032 : chaque case à cocher a un effet sur le calcul, ou l'interface dit pourquoi elle n'en a pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { SAMPLE, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const ep = (S) => {
  assert.equal(validate(S), null);
  return compute(toEngine(S)).result.energie.kwhEpM2;
};
const avec = (prep, p, v) => {
  const S = SAMPLE();
  prep?.(S);
  const k = p.split('.');
  let o = S;
  for (const x of k.slice(0, -1)) o = o[x];
  o[k.at(-1)] = v;
  return ep(S);
};
const change = (nom, prep, p) => test(`case ${nom} : modifie le calcul`, () => assert.notEqual(avec(prep, p, true), avec(prep, p, false)));

change('enduit isolant', null, 'murs.0.enduit');
change('vitrage à isolation renforcée', null, 'baies.0.vir');
change('logement exposé sur plusieurs façades', null, 'vent.traversant');
change('départ haute température', null, 'ch.0.haute');
change('appoint bois', null, 'ch.0.appoint.on');
change(
  'chauffage électrique salle de bain',
  (S) => {
    S.ch[0].appoint.on = true;
  },
  'ch.0.sdb.on'
);
change(
  'chaudière en relève de la PAC',
  (S) => {
    S.ch[0].fam = 'pacae';
    S.ch[0].modele = 7;
  },
  'ch.0.releve.on'
);
change('photovoltaïque', null, 'pv.on');
change('eau chaude même appareil', null, 'ch.0.ecsMixte');
change(
  'réseau long',
  (S) => {
    S.ch[0].ecsMixte = false;
  },
  'ecs.pieces'
);
change(
  'ballon hors volume',
  (S) => {
    S.ch[0].ecsMixte = false;
  },
  'ecs.hors'
);
change(
  'climatisation (zone chaude)',
  (S) => {
    S.cp = '13001';
  },
  'clim.on'
);
test('case véranda : avec un mur rattaché le calcul change ; un mur « véranda » sans véranda est refusé', () => {
  const S = SAMPLE();
  const sans = ep(S);
  S.veranda.on = true;
  S.murs[0].adjacence = 10;
  assert.notEqual(ep(S), sans);
  S.veranda.on = false;
  assert.match(validate(S), /véranda/);
});
change(
  'chaudière ventouse (modèle ancien)',
  (S) => {
    S.ch[0].modele = 90;
  },
  'ch.0.ventouse'
);

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface : véranda sans mur rattaché -> avertissement ; émetteurs joule -> plus de case sans effet', async () => {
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
  const v = d.getElementById('f-veranda-on');
  v.checked = true;
  v.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre(500);
  assert.match(d.getElementById('form').textContent, /Aucun mur ne donne sur la véranda/);
  assert.equal(d.getElementById('f-ch-0-reg'), null);
});
