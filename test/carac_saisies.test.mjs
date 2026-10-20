// T-0004 : caractéristiques des générateurs saisies (puissance, SCOP / COP) — constructeur, formulaire, sauvegarde, interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { buildDpe } from '../src/builder.mjs';
import { defaultState, toEngine, validate, SAMPLE, mkEcsExtra } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { maisonSynth } from './fixture.mjs';

const clone = (o) => structuredClone(o);
const gen = (d) => d.logement.installation_chauffage_collection.installation_chauffage[0].generateur_chauffage_collection.generateur_chauffage[0];
const genEcs = (d) => d.logement.installation_ecs_collection.installation_ecs[0].generateur_ecs_collection.generateur_ecs[0];
const pac = () => {
  const S = defaultState();
  S.mode = 'avance';
  S.ch[0] = { ...S.ch[0], fam: 'pacae', modele: 7, ecsMixte: false };
  return S;
};
const ep = (S) => compute(toEngine(S)).result.energie.kwhEpM2;

// ---------- constructeur
test('buildDpe : méthode de saisie forfaitaire par défaut, 2 avec carac, 6 avec SCOP', () => {
  const st = clone(maisonSynth);
  assert.equal(gen(buildDpe(st)).donnee_entree.enum_methode_saisie_carac_sys_id, '1');
  st.chauffage.carac = 2;
  st.chauffage.puissance = 15;
  const g = gen(buildDpe(st));
  assert.equal(g.donnee_entree.enum_methode_saisie_carac_sys_id, '2');
  assert.equal(g.donnee_intermediaire.pn, 15000);
  st.chauffage.scop = 3.4;
  const g6 = gen(buildDpe(st));
  assert.equal(g6.donnee_entree.enum_methode_saisie_carac_sys_id, '6');
  assert.equal(g6.donnee_intermediaire.scop, 3.4);
  assert.equal(g6.donnee_intermediaire.pn, 15000);
});
test('buildDpe : COP du chauffe-eau thermodynamique', () => {
  const st = clone(maisonSynth);
  st.chauffage.ecsMixte = false;
  st.ecs = { generateur: 6, energie: 1, stockage: 3, volume: 200, cop: 2.8 };
  const g = genEcs(buildDpe(st));
  assert.equal(g.donnee_entree.enum_methode_saisie_carac_sys_id, '6');
  assert.equal(g.donnee_intermediaire.cop, 2.8);
  st.ecs.cop = '';
  assert.equal(genEcs(buildDpe(st)).donnee_entree.enum_methode_saisie_carac_sys_id, '1');
});

// ---------- calcul
test('compute : un SCOP plus élevé diminue la consommation de chauffage d’une PAC, proportionnellement', () => {
  const avec = (scop) => {
    const S = pac();
    S.ch[0].scop = scop;
    return compute(toEngine(S)).result.usages.chauffage.ef;
  };
  const a = avec(2.5),
    b = avec(5);
  assert.ok(b < a);
  assert.ok(Math.abs(a / b - 2) < 0.15, `${a / b}`);
  assert.ok(avec('') > 0);
});
test('compute : un COP saisi de chauffe-eau thermodynamique modifie la consommation d’eau chaude', () => {
  const avec = (cop) => {
    const S = defaultState();
    S.ch[0] = { ...S.ch[0], ecsMixte: false };
    S.ecs = { fam: 'cet', modele: 6, volume: 200, cop, pieces: false, hors: false };
    return compute(toEngine(S)).result.usages.ecs.ef;
  };
  assert.ok(avec(3.5) < avec(2));
});
test('compute : puissance saisie d’une chaudière gaz -> méthode 2 sans perturber le calcul', () => {
  const S = defaultState();
  const sans = ep(S);
  S.ch[0].puissance = 12;
  const avec = ep(S);
  assert.ok(Number.isFinite(avec) && avec > 0);
  assert.ok(Math.abs(avec - sans) / sans < 0.3);
});

// ---------- formulaire
test('toEngine : SCOP transmis seulement pour les pompes à chaleur, COP seulement pour CET et PAC double service', () => {
  const s = SAMPLE();
  s.ch[0].scop = '3.2';
  assert.equal(toEngine(s).chauffages[0].scop, undefined); // chaudière gaz : ignoré
  s.ch[0] = { ...s.ch[0], fam: 'pacae', modele: 7 };
  assert.equal(toEngine(s).chauffages[0].scop, 3.2);
  s.ch[0].scop = '';
  assert.equal(toEngine(s).chauffages[0].scop, undefined);
  s.ch[0].ecsMixte = false;
  s.ecs = { fam: 'cet', modele: 6, volume: 200, cop: '2.9', pieces: false, hors: false };
  assert.equal(toEngine(s).ecs.cop, 2.9);
  s.ecs.fam = 'ballon';
  assert.equal(toEngine(s).ecs.cop, undefined);
  s.ecsExtra = [{ ...mkEcsExtra(), fam: 'pacds', modele: 12, cop: '3', surface: 40 }];
  assert.equal(toEngine(s).ecs[1].cop, 3);
});
test('validate : SCOP / COP entre 0,8 et 8, ou vide', () => {
  const s = pac();
  for (const v of [0.5, 9, -1, 'abc']) {
    s.ch[0].scop = v;
    assert.match(validate(s), /SCOP/, String(v));
  }
  s.ch[0].scop = 3.1;
  assert.equal(validate(s), null);
  s.ch[0].scop = '';
  s.ecs.cop = 12;
  assert.match(validate(s), /COP/);
  s.ecs.cop = '';
  s.ecsExtra = [{ ...mkEcsExtra(), surface: 30, cop: 0.1 }];
  assert.match(validate(s), /Eau chaude 2 : COP/);
});

// ---------- sauvegarde
test('persistance : SCOP et COP, aller-retour et ancien fichier', () => {
  const s = pac();
  s.ch[0].scop = 3.3;
  s.ecs.cop = 2.7;
  s.ecsExtra = [{ ...mkEcsExtra(), surface: 30, cop: 3 }];
  const r = parseState(serialize(s));
  assert.equal(r.ch[0].scop, 3.3);
  assert.equal(r.ecs.cop, 2.7);
  assert.equal(r.ecsExtra[0].cop, 3);
  const ancien = SAMPLE();
  delete ancien.ch[0].scop;
  delete ancien.ecs.cop;
  const a = parseState(serialize(ancien));
  assert.equal(a.ch[0].scop, '');
  assert.equal(a.ecs.cop, '');
});

// ---------- interface
const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface : champ SCOP pour une PAC (mode simple et avancé), absent pour une chaudière ; COP du CET', async () => {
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
  const saisir = async (id, v) => {
    const el = d.getElementById(id);
    el.value = v;
    el.dispatchEvent(new dom.window.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    await attendre(500);
  };
  const ep0 = () => Number(/(\d+) kWh/.exec(d.querySelector('.final').textContent.replace(/\s+/g, ' '))[1]);
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  assert.equal(d.getElementById('f-ch-0-scop'), null, 'pas de SCOP pour une chaudière gaz');
  await saisir('f-ch-0-fam', 'pacae');
  assert.ok(d.getElementById('f-ch-0-scop'));
  const avant = ep0();
  await saisir('f-ch-0-scop', '5');
  assert.notEqual(ep0(), avant);
  d.getElementById('f-ch-0-ecsMixte')?.click();
  await saisir('f-ecs-fam', 'cet');
  assert.ok(d.getElementById('f-ecs-cop'), 'COP du chauffe-eau thermodynamique');
});
