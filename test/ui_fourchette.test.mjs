// T-0009 : champs incertains (≈), fourchette de résultats et persistance dans l'interface (jsdom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre, dormir } from './ui_helpers.mjs';
import { STORAGE_KEY, serialize } from '../src/persist.mjs';
import { defaultState } from '../src/form.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');

// La fourchette automatique (réponses « je ne sais pas », T-0063) est désactivée ici : ces tests portent sur les champs incertains choisis par l'utilisateur (≈).
const sansAuto = (brut) => {
  const j = JSON.parse(brut);
  const etat = j.etat ?? j.s;
  if (etat?.simple) etat.simple.fourchetteAuto = false;
  return JSON.stringify(j);
};
async function ouvrir(stockage = serialize(defaultState())) {
  stockage = sansAuto(stockage);
  const erreurs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
      if (stockage) w.localStorage.setItem(STORAGE_KEY, stockage);
    }
  });
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  const p = {
    dom,
    d,
    erreurs,
    rng: () => d.getElementById('rng'),
    final: () => d.querySelector('.final').textContent.replace(/\s+/g, ' '),
    stocke: () => JSON.parse(dom.window.localStorage.getItem(STORAGE_KEY)).etat,
    bouton: (chemin) => d.querySelector(`[data-unc="${chemin}"]`),
    panneau: (chemin) => d.querySelector(`[data-unc-panel="${chemin}"]`),
    async clic(el) {
      el.click();
      await attendre(700);
    },
    async cocher(chemin, valeur, etat = true) {
      const c = [...d.querySelectorAll(`input[data-unc-val="${chemin}"]`)].find((x) => x.value === String(valeur));
      assert.ok(c, `case ${valeur} introuvable pour ${chemin}`);
      c.checked = etat;
      c.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(900);
    },
    async nombre(chemin, k, valeur) {
      const el = d.querySelector(`input[data-unc-num="${chemin}"][data-k="${k}"]`);
      assert.ok(el, `${chemin}/${k} introuvable`);
      el.value = String(valeur);
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(900);
    }
  };
  return p;
}

test('chaque liste et chaque nombre du formulaire propose le bouton ≈, pas les champs texte ni la famille de chauffage', async () => {
  const p = await ouvrir();
  for (const chemin of [
    'alt',
    'annee',
    'sh',
    'niveaux',
    'simple.isoMurs',
    'simple.comble',
    'simple.isoToiture',
    'simple.vitrage',
    'simple.ventilation',
    'simple.fenetres.sud',
    'ch.0.modele'
  ]) {
    assert.ok(p.bouton(chemin), `bouton ≈ absent : ${chemin}`);
  }
  assert.equal(p.bouton('cp'), null);
  assert.equal(p.bouton('ch.0.fam'), null);
  assert.equal(p.rng().hidden, true, 'pas de fourchette sans champ incertain');
});

test('liste de valeurs candidates : fourchette, probabilités d’étiquette et champ influent', async () => {
  const p = await ouvrir();
  const nominal = p.final();
  await p.clic(p.bouton('simple.isoMurs'));
  assert.ok(p.panneau('simple.isoMurs'), 'panneau de valeurs candidates affiché');
  assert.equal(p.rng().hidden, true, 'une seule valeur candidate : pas encore de fourchette');
  await p.cocher('simple.isoMurs', 'aucune');
  await p.cocher('simple.isoMurs', 'plus10');
  const r = p.rng();
  assert.equal(r.hidden, false);
  const m = /(\d+) – (\d+) kWh/.exec(r.textContent.replace(/\s+/g, ' '));
  assert.ok(m, r.textContent);
  assert.ok(Number(m[1]) < 206 && Number(m[2]) > 206, `fourchette ${m[1]}–${m[2]} doit encadrer 206`);
  assert.match(r.textContent, /Étiquette finale/);
  assert.match(r.textContent, /Murs[^.]*dispersion/);
  assert.match(r.textContent, /3 combinaisons/);
  assert.equal(p.final(), nominal, 'le résultat nominal reste affiché');
  assert.deepEqual(p.erreurs, []);
});

test('intervalle numérique : année de construction', async () => {
  const p = await ouvrir();
  await p.clic(p.bouton('annee'));
  await p.nombre('annee', 'min', 1950);
  await p.nombre('annee', 'max', 2010);
  assert.equal(p.rng().hidden, false);
  assert.match(p.rng().textContent, /5 combinaisons/);
  assert.deepEqual(p.stocke().incertitudes.annee, { min: 1950, max: 2010, n: 5 });
});

test('deux champs : 6 combinaisons (3 isolations x 2 vitrages)', async () => {
  const p = await ouvrir();
  await p.clic(p.bouton('simple.isoMurs'));
  await p.cocher('simple.isoMurs', 'aucune');
  await p.cocher('simple.isoMurs', 'plus10');
  await p.clic(p.bouton('simple.vitrage'));
  await p.cocher('simple.vitrage', '1');
  assert.match(p.rng().textContent, /6 combinaisons/);
  assert.match(p.rng().textContent, /champs incertains ≈ : 2/);
});

test('décocher / désactiver ≈ supprime la fourchette', async () => {
  const p = await ouvrir();
  await p.clic(p.bouton('simple.vitrage'));
  await p.cocher('simple.vitrage', '1');
  assert.equal(p.rng().hidden, false);
  await p.clic(p.bouton('simple.vitrage'));
  assert.equal(p.panneau('simple.vitrage'), null);
  assert.equal(p.rng().hidden, true);
  assert.deepEqual(p.stocke().incertitudes, {});
});

test('combinaisons non calculables ignorées et signalées (surface 0 dans l’intervalle)', async () => {
  const p = await ouvrir();
  await p.clic(p.bouton('sh'));
  await p.nombre('sh', 'min', 0);
  await p.nombre('sh', 'max', 100);
  await p.nombre('sh', 'n', 3);
  assert.match(p.rng().textContent, /1 ignorée/);
  assert.match(p.rng().textContent, /2 combinaisons calculées/);
});

test('persistance : les champs incertains survivent au rechargement et à l’import / export', async () => {
  const p = await ouvrir();
  await p.clic(p.bouton('simple.isoToiture'));
  await p.cocher('simple.isoToiture', 'aucune');
  const sauve = p.dom.window.localStorage.getItem(STORAGE_KEY);
  const p2 = await ouvrir(sauve);
  assert.ok(p2.panneau('simple.isoToiture'), 'panneau restauré');
  assert.equal(p2.rng().hidden, false);
  assert.deepEqual(p2.stocke().incertitudes['simple.isoToiture'].valeurs.sort(), ['aucune', 'inconnue'].sort());
  assert.deepEqual(p.erreurs.concat(p2.erreurs), []);
});

test('mode avancé : ≈ sur un champ du détail, élagué quand la liste change', async () => {
  const p = await ouvrir();
  await p.clic(p.d.querySelector('[data-act="mode-avance"]'));
  assert.ok(p.bouton('murs.0.longueur'), 'bouton ≈ sur la longueur du mur');
  await p.clic(p.bouton('murs.0.longueur'));
  await p.nombre('murs.0.longueur', 'min', 8);
  await p.nombre('murs.0.longueur', 'max', 12);
  assert.equal(p.rng().hidden, false);
  p.d.querySelector('[data-act="add-mur"]').click();
  await attendre(900);
  assert.deepEqual(p.stocke().incertitudes, {}, 'incertitudes sur les murs élaguées à l’ajout d’un mur');
  assert.equal(p.rng().hidden, true);
});

test('retour au mode simple : incertitudes sur le détail supprimées, celles du mode simple conservées', async () => {
  const p = await ouvrir();
  await p.clic(p.bouton('simple.vitrage'));
  await p.cocher('simple.vitrage', '1');
  await p.clic(p.d.querySelector('[data-act="mode-avance"]'));
  await p.clic(p.bouton('murs.0.longueur'));
  await p.nombre('murs.0.longueur', 'min', 8);
  await p.nombre('murs.0.longueur', 'max', 12);
  await p.clic(p.d.querySelector('[data-act="mode-simple"]'));
  p.d.getElementById('tb-yes').click();
  await attendre(900);
  assert.deepEqual(Object.keys(p.stocke().incertitudes), ['simple.vitrage']);
});

test('import d’un fichier avec champs incertains valides et hostiles', async () => {
  const s = defaultState();
  s.incertitudes = {
    'simple.isoMurs': { valeurs: ['aucune', 'plus10'] },
    '__proto__.x': { valeurs: [1, 2] },
    'champ.inexistant': { valeurs: [1, 2] },
    'murs.0.longueur': { min: 5, max: 9 },
    sh: { min: 'x', max: 3 },
    annee: { valeurs: [1950, '<img src=x onerror=1>'.repeat(10), 1990] }
  };
  const p = await ouvrir(serialize(s));
  const inc = p.stocke().incertitudes;
  assert.deepEqual(Object.keys(inc).sort(), ['annee', 'simple.isoMurs']);
  assert.deepEqual(inc.annee.valeurs, [1950, 1990]);
  assert.deepEqual(p.erreurs, []);
});

// Fourchette sur la surface habitable (90 à 110 m²) : une saisie invalide de cette surface est « réparée » par chaque valeur candidate,
// ce qui permettait d'afficher une fourchette à côté de « Calcul impossible » quand le calcul programmé n'était pas annulé.
const stockageSh = () => serialize({ ...defaultState(), incertitudes: { sh: { min: 90, max: 110, n: 40 } } });
async function saisirSh(p, v) {
  const el = p.d.getElementById('f-sh');
  el.value = v;
  el.dispatchEvent(new p.dom.window.Event('input', { bubbles: true }));
  el.dispatchEvent(new p.dom.window.Event('change', { bubbles: true }));
}
const saisirInvalide = (p) => saisirSh(p, '');

test('saisie invalide pendant que la fourchette est programmée : annulée, pas de fourchette périmée à côté de « Calcul impossible » (audit R-10)', async () => {
  const p = await ouvrir(stockageSh());
  await saisirSh(p, '120'); // recalcul après 120 ms, qui programme la fourchette (démarre 250 ms plus tard)
  await dormir(200);
  await saisirInvalide(p);
  await attendre(1500);
  assert.match(p.d.getElementById('res').textContent, /Calcul impossible/);
  assert.equal(p.rng().hidden, true);
  assert.equal(p.rng().innerHTML, '');
  assert.deepEqual(p.erreurs, []);
});

test('saisie invalide pendant le calcul de la fourchette : annulée aussi', async () => {
  const p = await ouvrir(stockageSh());
  await saisirSh(p, '120');
  await dormir(400); // le calcul par lots a commencé
  await saisirInvalide(p);
  await attendre(1500);
  assert.match(p.d.getElementById('res').textContent, /Calcul impossible/);
  assert.equal(p.rng().hidden, true);
});

test('retour à une saisie valide : la fourchette est recalculée', async () => {
  const p = await ouvrir(stockageSh());
  await saisirInvalide(p);
  await attendre(800);
  assert.equal(p.rng().hidden, true);
  await saisirSh(p, '100');
  await attendre(1500);
  assert.equal(p.rng().hidden, false);
  assert.match(p.rng().textContent, /Fourchette/);
});
