// T-0008 : bascule Simple / Avancé et formulaire simple dans l'interface (jsdom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { STORAGE_KEY } from '../src/persist.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');

async function ouvrir() {
  const erreurs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  const p = {
    dom,
    d,
    erreurs,
    ep: () => Number(/(\d+) kWh/.exec(d.querySelector('.final').textContent.replace(/\s+/g, ' '))?.[1]),
    mode: () => (d.querySelector('[data-act="mode-simple"]').getAttribute('aria-pressed') === 'true' ? 'simple' : 'avance'),
    stocke: () => JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY)),
    async saisir(id, valeur) {
      const el = d.getElementById(id);
      assert.ok(el, `champ ${id} introuvable`);
      el.value = valeur;
      el.dispatchEvent(new dom.window.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(450);
    },
    async clic(sel) {
      d.querySelector(sel).click();
      await attendre(450);
    }
  };
  return p;
}

test('premier chargement : mode simple avec les questions retenues', async () => {
  const p = await ouvrir();
  assert.equal(p.mode(), 'simple');
  for (const id of [
    'f-cp',
    'f-alt',
    'f-annee',
    'f-sh',
    'f-niveaux',
    'f-simple-isoMurs',
    'f-simple-comble',
    'f-simple-isoToiture',
    'f-simple-vitrage',
    'f-simple-ventilation',
    'f-simple-fenetres-sud',
    'f-simple-fenetres-nord',
    'f-simple-fenetres-est',
    'f-simple-fenetres-ouest',
    'f-ch-0-fam',
    'f-ch-0-modele'
  ]) {
    assert.ok(p.d.getElementById(id), `question absente : ${id}`);
  }
  assert.equal(p.d.getElementById('f-murs-0-nom'), null, 'pas de détail des murs en mode simple');
  assert.equal(p.ep(), 206);
  assert.deepEqual(p.erreurs, []);
  assert.equal(p.stocke().etat.mode, 'simple');
});

test('mode simple : l’isolation des murs fait varier le résultat dans le bon sens', async () => {
  const p = await ouvrir();
  const base = p.ep();
  await p.saisir('f-simple-isoMurs', 'aucune');
  const nonIsole = p.ep();
  await p.saisir('f-simple-isoMurs', 'plus10');
  const isole = p.ep();
  assert.ok(nonIsole > base && base > isole, `${nonIsole} > ${base} > ${isole}`);
});

test('mode simple : nombre de fenêtres par façade et combles aménagés recalculent', async () => {
  const p = await ouvrir();
  const avant = p.ep();
  await p.saisir('f-simple-fenetres-sud', '8');
  assert.notEqual(p.ep(), avant);
  const apresFen = p.ep();
  await p.saisir('f-simple-comble', 'amenage');
  assert.notEqual(p.ep(), apresFen);
  assert.deepEqual(p.erreurs, []);
});

test('mode simple : nombre de fenêtres invalide -> message, pas de plantage', async () => {
  const p = await ouvrir();
  await p.saisir('f-simple-fenetres-nord', '99');
  assert.match(p.d.getElementById('res').textContent, /nord/);
  assert.deepEqual(p.erreurs, []);
});

test('bascule vers Avancé : détail visible, résultat inchangé, mode enregistré', async () => {
  const p = await ouvrir();
  const ep = p.ep();
  await p.clic('[data-act="mode-avance"]');
  assert.equal(p.mode(), 'avance');
  assert.equal(p.d.getElementById('f-murs-0-nom').value, 'Façade sud');
  assert.equal(p.ep(), ep, 'le détail dérivé donne exactement le même résultat');
  assert.equal(p.stocke().etat.mode, 'avance');
});

test('mode avancé : les modifications détaillées sont conservées et recalculées', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  const ep = p.ep();
  await p.saisir('f-murs-0-nom', 'Mur personnalisé');
  await p.saisir('f-murs-0-longueur', '20');
  assert.notEqual(p.ep(), ep);
  assert.equal(p.stocke().etat.murs[0].nom, 'Mur personnalisé');
});

test('retour au mode simple : confirmation, annulable, puis détail remplacé par les réponses simples', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  await p.saisir('f-murs-0-nom', 'Mur personnalisé');
  await p.clic('[data-act="mode-simple"]');
  assert.ok(p.d.getElementById('tb-ask').classList.contains('on'), 'demande de confirmation');
  assert.equal(p.mode(), 'avance');
  p.d.getElementById('tb-no').click();
  assert.equal(p.mode(), 'avance');
  await p.clic('[data-act="mode-simple"]');
  p.d.getElementById('tb-yes').click();
  await attendre(450);
  assert.equal(p.mode(), 'simple');
  assert.equal(p.stocke().etat.murs[0].nom, 'Façade sud');
  assert.equal(p.ep(), 206);
});

test('réinitialisation : retour au mode simple par défaut', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  p.d.getElementById('tb-reset').click();
  p.d.getElementById('tb-yes').click();
  await attendre(450);
  assert.equal(p.mode(), 'simple');
  assert.equal(p.ep(), 206);
});

test('mode simple : le changement de chauffage met à jour les modèles proposés', async () => {
  const p = await ouvrir();
  const ep = p.ep();
  await p.saisir('f-ch-0-fam', 'joule');
  assert.notEqual(p.ep(), ep);
  assert.ok(p.d.querySelector('#f-ch-0-modele option[value="0"]'), 'liste des émetteurs électriques');
  assert.equal(p.d.getElementById('f-ch-0-modele').options.length, 10);
  assert.deepEqual(p.erreurs, []);
});

test('bloc « Préciser » : poêle d’appoint et isolation du plancher bas', async () => {
  const p = await ouvrir();
  assert.ok(p.d.getElementById('f-simple-isoPlancher'));
  const ep = p.ep();
  await p.saisir('f-simple-isoPlancher', 'aucune');
  assert.notEqual(p.ep(), ep);
  const c = p.d.getElementById('f-ch-0-appoint-on');
  c.checked = true;
  c.dispatchEvent(new p.dom.window.Event('change', { bubbles: true }));
  await attendre(450);
  assert.ok(p.d.getElementById('f-ch-0-appoint-gen'), 'appareil d’appoint proposé');
  assert.deepEqual(p.erreurs, []);
});

test('mode avancé : case « enduit isolant sur mur ancien » par mur, qui recalcule', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  const c = p.d.getElementById('f-murs-0-enduit');
  assert.ok(c, 'case enduit absente');
  const ep = p.ep();
  c.checked = true;
  c.dispatchEvent(new p.dom.window.Event('change', { bubbles: true }));
  await attendre(450);
  assert.notEqual(p.ep(), ep);
  assert.equal(p.stocke().etat.murs[0].enduit, true);
});

test('mode simple : aide à la saisie du nombre de fenêtres selon la surface', async () => {
  const p = await ouvrir();
  assert.match(p.d.getElementById('form').textContent, /Pour 100 m², on compte en général environ \d+ fenêtres \(sud \d+, nord \d+, est \d+, ouest \d+\)/);
  await p.saisir('f-sh', '60');
  assert.match(p.d.getElementById('form').textContent, /Pour 60 m²/);
});

test('mode simple : « Maison mitoyenne » dans « Préciser » -> recalcul, et choix de mitoyenneté en mode avancé', async () => {
  const p = await ouvrir();
  const ep0 = p.ep();
  await p.saisir('f-simple-mitoyen', 'un');
  assert.ok(p.ep() < ep0, `${p.ep()} < ${ep0}`);
  assert.equal(p.stocke().etat.murs[3].adjacence, 22);
  await p.clic('[data-act="mode-avance"]');
  const opts = [...p.d.getElementById('f-murs-3-adjacence').options].map((o) => o.value);
  assert.ok(opts.includes('22') && opts.includes('4') && opts.includes('2'), opts.join(','));
  assert.equal(p.d.getElementById('f-murs-3-adjacence').value, '22');
  const pb = [...p.d.getElementById('f-pbs-0-adj').options].map((o) => o.value);
  assert.ok(pb.includes('22'));
  const ph = [...p.d.getElementById('f-phs-0-adj').options].map((o) => o.value);
  assert.ok(ph.includes('22'));
});
