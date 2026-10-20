// T-0061 : mode simple avec une deuxième installation de chauffage (autre partie de la maison).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultState, toEngine, validate, FAM } from '../src/form.mjs';
import { applySimple, validateSimple, DEFAULT_SIMPLE } from '../src/simple.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { ligneVersSimple } from '../validation/ademe.mjs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const avecDeux = (surface = 30) => {
  const S = defaultState();
  S.simple.deuxiemeInstallation = true;
  const A = applySimple(S);
  A.ch[1].surface = surface;
  return applySimple(A);
};

test('par défaut : une seule installation, comme avant', () => {
  assert.equal(DEFAULT_SIMPLE().deuxiemeInstallation, false);
  assert.equal(defaultState().ch.length, 1);
  assert.equal(applySimple(defaultState()).ch.length, 1);
});

test('deuxième installation : créée avec des valeurs par défaut, la première chauffe le reste du logement', () => {
  const S = defaultState();
  S.simple.deuxiemeInstallation = true;
  const A = applySimple(S);
  assert.equal(A.ch.length, 2);
  assert.equal(A.ch[1].fam, 'joule');
  assert.equal(A.ch[1].surface, '');
  const B = avecDeux(30);
  assert.deepEqual([B.ch[0].surface, B.ch[1].surface], [70, 30]);
  assert.equal(validate(B), null, validate(B));
  const C = structuredClone(B);
  C.ch[1].surface = 45.5;
  assert.equal(applySimple(C).ch[0].surface, 54.5);
});

test('validation : la surface de la deuxième installation est obligatoire et inférieure à la surface habitable', () => {
  for (const v of ['', 0, -5, 100, 150]) {
    const S = avecDeux(30);
    S.ch[1].surface = v;
    assert.match(validate(applySimple(S)) ?? '', /Deuxième installation de chauffage/, String(v));
  }
  assert.equal(validateSimple({ ...defaultState(), simple: { ...DEFAULT_SIMPLE(), deuxiemeInstallation: false } }), null);
});

test('décocher : retour à une seule installation, surface de la première effacée', () => {
  const S = avecDeux(30);
  S.simple.deuxiemeInstallation = false;
  const A = applySimple(S);
  assert.equal(A.ch.length, 1);
  assert.equal(A.ch[0].surface, '');
  assert.equal(validate(A), null);
});

test('calcul : le chauffage électrique sur une partie de la maison change le résultat dans le bon sens et reste cohérent avec la consommation totale', () => {
  const une = compute(toEngine(defaultState())).result;
  const deux = compute(toEngine(avecDeux(30))).result;
  assert.notEqual(deux.energie.kwhEpM2, une.energie.kwhEpM2);
  assert.ok(deux.energie.kwhEpM2 > 0.5 * une.energie.kwhEpM2 && deux.energie.kwhEpM2 < 2 * une.energie.kwhEpM2);
  const dpe = compute(toEngine(avecDeux(30))).dpe;
  const inst = Object.values(dpe.logement.installation_chauffage_collection)[0];
  const surfaces = (Array.isArray(inst) ? inst : [inst]).map((i) => i.donnee_entree.surface_chauffee);
  assert.deepEqual(surfaces, [70, 30]);
});

test('sauvegarde : aller-retour en mode simple', () => {
  const S = { ...avecDeux(25), mode: 'simple' };
  const R = parseState(serialize(S));
  assert.equal(R.simple.deuxiemeInstallation, true);
  assert.equal(R.ch.length, 2);
  assert.equal(R.ch[1].surface, 25);
  assert.equal(R.ch[0].surface, 75);
});

test('conversion ADEME : une deuxième installation (générateur et surface) est reprise ; les cas inexploitables sont exclus avec une raison', () => {
  const fixtures = readFileSync('dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
  const avec = fixtures.filter((r) => r.type_generateur_n1_installation_n2);
  assert.ok(avec.length >= 30, `${avec.length} maisons à deux installations dans le corpus`);
  const converties = avec.map(ligneVersSimple).filter((x) => x.etat);
  assert.ok(converties.length >= 15, `${converties.length} converties`);
  for (const { etat } of converties) {
    assert.equal(etat.ch.length, 2);
    assert.equal(etat.simple.deuxiemeInstallation, true);
    assert.equal(validate(etat), null, validate(etat));
    assert.ok(FAM.some((f) => f.k === etat.ch[1].fam));
    assert.ok(Math.abs(etat.ch[0].surface + etat.ch[1].surface - etat.sh) < 0.02);
  }
  const raisons = new Set(
    avec
      .map(ligneVersSimple)
      .filter((x) => x.exclusion)
      .map((x) => x.exclusion)
  );
  for (const r of raisons) assert.doesNotMatch(r, /^deux installations de chauffage$/, 'cette exclusion n’existe plus');
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface (mode simple) : case « autre installation », champs de la seconde, surface obligatoire, calcul qui suit', async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre();
  const d = dom.window.document;
  const ev = (t) => new dom.window.Event(t, { bubbles: true });
  const saisir = async (id, v) => {
    const el = d.getElementById(id);
    el.value = v;
    el.dispatchEvent(ev('input'));
    el.dispatchEvent(ev('change'));
    await attendre();
  };
  const ep = () => Number(/(\d+) kWh/.exec(d.querySelector('.final').textContent.replace(/\s+/g, ' '))?.[1]);
  const avant = ep();
  assert.equal(d.getElementById('f-ch-1-fam'), null);
  const c = d.getElementById('f-simple-deuxiemeInstallation');
  assert.ok(c, 'case présente dans « Préciser »');
  c.checked = true;
  c.dispatchEvent(ev('change'));
  await attendre();
  assert.ok(d.getElementById('f-ch-1-fam'));
  assert.ok(d.getElementById('f-ch-1-modele'));
  assert.match(d.getElementById('res').textContent, /Deuxième installation de chauffage : indiquez la surface/);
  await saisir('f-ch-1-surface', '30');
  assert.match(d.getElementById('form').textContent, /Le chauffage principal chauffe le reste : 70,0 m²/);
  assert.equal(d.getElementById('res').querySelector('.err'), null);
  assert.notEqual(ep(), avant);
  const c2 = d.getElementById('f-simple-deuxiemeInstallation'); // l'interface a été redessinée : nouvel élément
  c2.checked = false;
  c2.dispatchEvent(ev('change'));
  await attendre();
  assert.equal(d.getElementById('f-ch-1-fam'), null);
  assert.equal(ep(), avant);
});
