// T-0003 : plusieurs productions d'eau chaude (constructeur, formulaire, sauvegarde, interface).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { buildDpe } from '../src/builder.mjs';
import { defaultState, toEngine, validate, SAMPLE, mkEcsExtra, MAX_ECS_EXTRA } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { maisonSynth } from './fixture.mjs';

const clone = (o) => structuredClone(o);
const installs = (dpe) => dpe.logement.installation_ecs_collection.installation_ecs;
const ballon = { generateur: 69, energie: 1, stockage: 3, volume: 150 };

// ---------- constructeur
test('buildDpe : un objet ecs = une installation (comportement inchangé)', () => {
  const i = installs(buildDpe(maisonSynth));
  assert.equal(i.length, 1);
  assert.equal(i[0].donnee_entree.surface_habitable, 100);
  assert.equal(i[0].donnee_entree.description, 'Installation ECS');
});
test('buildDpe : liste vide ou liste à un élément équivalent à un objet', () => {
  const st = clone(maisonSynth);
  st.chauffage.ecsMixte = false;
  st.ecs = { generateur: 69, energie: 1, stockage: 3, volume: 150 };
  const ref = installs(buildDpe(st));
  st.ecs = [{ ...st.ecs }];
  assert.deepEqual(installs(buildDpe(st)), ref);
  st.ecs = [];
  assert.equal(installs(buildDpe(st)).length, 1);
});
test('buildDpe : deux installations, surfaces explicites et reste pour la première', () => {
  const st = clone(maisonSynth);
  st.chauffage.ecsMixte = false;
  st.ecs = [{ ...ballon }, { ...ballon, surface: 30 }];
  const i = installs(buildDpe(st));
  assert.equal(i.length, 2);
  assert.deepEqual(
    i.map((x) => x.donnee_entree.surface_habitable),
    [70, 30]
  );
  assert.deepEqual(
    i.map((x) => x.donnee_entree.description),
    ['Installation ECS 1', 'Installation ECS 2']
  );
  assert.ok(i.every((x) => x.generateur_ecs_collection.generateur_ecs.length === 1));
});
test('buildDpe : seule la première installation peut être mixte avec le chauffage', () => {
  const st = clone(maisonSynth); // chauffage mixte (générateur ECS 50)
  st.ecs = [{}, { ...ballon, surface: 40 }];
  const g = installs(buildDpe(st)).map((x) => x.generateur_ecs_collection.generateur_ecs[0].donnee_entree);
  assert.equal(g[0].enum_usage_generateur_id, '3');
  assert.equal(g[0].reference_generateur_mixte, 'mixte_0');
  assert.equal(g[1].enum_usage_generateur_id, '2');
  assert.equal('reference_generateur_mixte' in g[1], false);
  assert.equal(g[1].enum_type_generateur_ecs_id, '69');
});
test('buildDpe : puissance et pièces éloignées propres à chaque installation', () => {
  const st = clone(maisonSynth);
  st.chauffage.ecsMixte = false;
  st.ecs = [
    { ...ballon, puissance: 2 },
    { ...ballon, surface: 30, piecesNonContigues: true }
  ];
  const i = installs(buildDpe(st));
  assert.equal(i[0].generateur_ecs_collection.generateur_ecs[0].donnee_intermediaire.pn, 2000);
  assert.equal('tv_rendement_distribution_ecs_id' in i[0].donnee_entree, false);
  assert.equal(i[1].donnee_entree.tv_rendement_distribution_ecs_id, 2);
});

// ---------- calcul
test('compute : deux ballons de 200 L desservant chacun la moitié consomment plus qu’un seul (pertes de stockage doublées), sans excès', () => {
  const unique = defaultState();
  unique.ch[0] = { ...unique.ch[0], ecsMixte: false };
  const double = clone(unique);
  double.ecsExtra = [{ ...mkEcsExtra(), surface: 50 }];
  const a = compute(toEngine(unique)).result.usages.ecs.ep;
  const b = compute(toEngine(double)).result.usages.ecs.ep;
  assert.ok(b > a && b < 1.6 * a, `${a} vs ${b}`);
});
test('compute : remplacer le deuxième ballon électrique par un chauffe-eau thermodynamique réduit l’énergie primaire', () => {
  const s = defaultState();
  s.ch[0] = { ...s.ch[0], ecsMixte: false };
  s.ecsExtra = [{ ...mkEcsExtra(), surface: 50 }];
  const avant = compute(toEngine(s)).result.energie.kwhEpM2;
  s.ecsExtra = [{ ...mkEcsExtra(), fam: 'cet', modele: 6, volume: 200, surface: 50 }];
  assert.ok(compute(toEngine(s)).result.energie.kwhEpM2 < avant);
});

// ---------- formulaire
test('toEngine : sans ecsExtra, ecs reste un objet ; avec ecsExtra, une liste', () => {
  const s = SAMPLE();
  assert.equal(Array.isArray(toEngine(s).ecs), false);
  s.ecsExtra = [{ ...mkEcsExtra(), fam: 'gaza', modele: 60, volume: '', surface: '40' }];
  const e = toEngine(s).ecs;
  assert.equal(e.length, 2);
  assert.deepEqual(e[1], {
    surface: 40,
    generateur: 60,
    energie: 2,
    stockage: 3,
    volume: 150,
    cop: undefined,
    piecesNonContigues: false,
    horsVolumeChauffe: false
  });
});
test('validate : surface desservie obligatoire et inférieure à la surface habitable', () => {
  const s = defaultState();
  s.ecsExtra = [{ ...mkEcsExtra(), surface: '' }];
  assert.match(validate(s), /surface desservie/);
  s.ecsExtra[0].surface = 100;
  assert.match(validate(s), /laisser une partie/);
  s.ecsExtra[0].surface = 40;
  assert.equal(validate(s), null);
  s.ecsExtra = [
    { ...mkEcsExtra(), surface: 40 },
    { ...mkEcsExtra(), surface: 60 }
  ];
  assert.match(validate(s), /laisser une partie/);
});
test('mode simple : applySimple supprime les productions d’eau chaude supplémentaires', () => {
  const s = { ...defaultState(), ecsExtra: [{ ...mkEcsExtra(), surface: 30 }] };
  assert.deepEqual(applySimple(s).ecsExtra, []);
});

// ---------- sauvegarde
test('persistance : aller-retour, plafond de 2, familles invalides corrigées, ancien fichier sans ecsExtra', () => {
  const s = defaultState();
  s.mode = 'avance';
  s.ecsExtra = [
    { ...mkEcsExtra(), surface: 30 },
    { ...mkEcsExtra(), fam: 'cet', modele: 6, surface: 20 }
  ];
  assert.deepEqual(parseState(serialize(s)).ecsExtra, s.ecsExtra);
  s.ecsExtra = Array.from({ length: 5 }, () => ({ ...mkEcsExtra(), surface: 10 }));
  assert.equal(parseState(serialize(s)).ecsExtra.length, MAX_ECS_EXTRA);
  s.ecsExtra = [{ ...mkEcsExtra(), fam: 'reacteur', modele: 1, surface: 10, evil: '<x>' }];
  const r = parseState(serialize(s)).ecsExtra[0];
  assert.equal(r.fam, 'ballon');
  assert.equal('evil' in r, false);
  const ancien = SAMPLE();
  delete ancien.ecsExtra;
  assert.deepEqual(parseState(serialize(ancien)).ecsExtra, []);
  s.ecsExtra = 'pas une liste';
  assert.deepEqual(parseState(serialize(s)).ecsExtra, []);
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
  const erreurs = [];
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  return {
    dom,
    d,
    erreurs,
    ep: () => Number(/(\d+) kWh/.exec(d.querySelector('.final').textContent.replace(/\s+/g, ' '))[1]),
    stocke: () => JSON.parse(dom.window.localStorage.getItem('dpe-maison-v1')).etat,
    async clic(sel) {
      d.querySelector(sel).click();
      await attendre(500);
    },
    async saisir(id, v) {
      const el = d.getElementById(id);
      el.value = v;
      el.dispatchEvent(new dom.window.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(500);
    }
  };
}

test('interface : pas de seconde production en mode simple ; ajout, saisie et suppression en mode avancé', async () => {
  const p = await ouvrir();
  assert.equal(p.d.querySelector('[data-act="add-ecs"]'), null);
  await p.clic('[data-act="mode-avance"]');
  assert.ok(p.d.querySelector('[data-act="add-ecs"]'));
  const ep0 = p.ep();
  await p.clic('[data-act="add-ecs"]');
  assert.ok(p.d.getElementById('f-ecsExtra-0-fam'));
  assert.match(p.d.getElementById('res').textContent, /surface desservie/);
  await p.saisir('f-ecsExtra-0-surface', '40');
  assert.notEqual(p.ep(), ep0);
  assert.equal(p.stocke().ecsExtra[0].surface, 40);
  await p.saisir('f-ecsExtra-0-fam', 'cet');
  assert.equal(p.stocke().ecsExtra[0].modele, 6);
  await p.clic('[data-act="add-ecs"]');
  assert.equal(p.d.querySelector('[data-act="add-ecs"]'), null, 'plafond de 2 productions supplémentaires');
  await p.clic('[data-act="del-ecs"]');
  assert.equal(p.stocke().ecsExtra.length, 1);
  assert.deepEqual(p.erreurs, []);
});
test('interface : revenir au mode simple supprime les productions supplémentaires', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  await p.clic('[data-act="add-ecs"]');
  await p.saisir('f-ecsExtra-0-surface', '40');
  await p.clic('[data-act="mode-simple"]');
  p.d.getElementById('tb-yes').click();
  await attendre(500);
  assert.deepEqual(p.stocke().ecsExtra, []);
});
