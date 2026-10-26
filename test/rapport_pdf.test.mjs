// T-0074 : rapport imprimable (« Exporter en PDF ») : résultats + saisie complète, sans maquette 3D ni commandes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');

async function ouvrir() {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-26';
    }
  });
  await attendre();
  return dom;
}
const imprimer = (dom) => dom.window.dispatchEvent(new dom.window.Event('beforeprint'));
const fin = (dom) => dom.window.dispatchEvent(new dom.window.Event('afterprint'));

test('PDF : le bouton ouvre l’impression et le rapport n’existe que pendant l’impression', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  let appels = 0;
  dom.window.print = () => {
    appels++;
    imprimer(dom); // le navigateur déclenche beforeprint à l’appel de print()
  };
  assert.equal(d.getElementById('rapport'), null);
  d.getElementById('tb-pdf').click();
  assert.equal(appels, 1);
  assert.match(d.getElementById('tb-msg').textContent, /Enregistrer au format PDF/);
  assert.ok(d.getElementById('rapport'));
  assert.ok(d.body.classList.contains('impression'));
  assert.equal(d.title, 'estimation-dpe-2026-10-26', 'nom de fichier proposé par le navigateur');
  fin(dom);
  assert.equal(d.getElementById('rapport'), null);
  assert.ok(!d.body.classList.contains('impression'));
  assert.match(d.title, /Estimateur DPE Maison/, 'titre de la page rétabli');
});

test('PDF : mode simple, résultats et réponses reportés, aucune commande ni aide', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  imprimer(dom);
  const r = d.getElementById('rapport');
  const txt = r.textContent;
  assert.match(txt, /Estimation indicative, sans valeur légale/);
  assert.match(txt, /saisie en mode simple/);
  assert.match(txt, /Résultats/);
  assert.match(txt, /ÉTIQUETTE DPE ESTIMÉE/);
  assert.match(txt, /kWh ep\/m²\/an/);
  assert.match(txt, /Où part la chaleur/);
  assert.match(txt, /Évolutions réglementaires/);
  assert.match(txt, /Code postal\s*35000/);
  assert.match(txt, /Surface habitable \(m²\)/);
  assert.equal(r.querySelectorAll('input, select, button, textarea, canvas').length, 0, 'pas de contrôle de formulaire dans le rapport');
  assert.doesNotMatch(txt, /Aide à la saisie/);
  fin(dom);
});

test('PDF : mode avancé, toutes les sections et tous les éléments saisis, sans la maquette 3D', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre();
  imprimer(dom);
  const r = d.getElementById('rapport');
  const txt = r.textContent;
  assert.match(txt, /saisie en mode avancé/);
  for (const titre of ['Le logement', 'Murs', 'Plancher bas', 'Toiture', 'Fenêtres', 'Portes', 'Ponts thermiques', 'Ventilation', 'Chauffage', 'Eau chaude']) {
    assert.ok(txt.includes(titre), `section « ${titre} » dans le rapport`);
  }
  // un bloc par mur / fenêtre du formulaire
  const nbMurs = d.querySelectorAll('#form input[data-p^="murs."][data-p$=".nom"]').length;
  const nbBaies = d.querySelectorAll('#form input[data-p^="baies."][data-p$=".nom"]').length;
  assert.ok(nbMurs > 0 && nbBaies > 0);
  for (const nom of [...d.querySelectorAll('#form input[data-p$=".nom"]')].map((i) => i.value).filter(Boolean)) {
    assert.ok(txt.includes(nom), `élément « ${nom} » dans le rapport`);
  }
  assert.ok(r.querySelectorAll('.rp-card').length >= nbMurs + nbBaies);
  // les valeurs sont celles affichées (libellés des listes, pas les codes)
  assert.match(txt, /Orientation\s*(Sud|Nord|Est|Ouest)/i);
  assert.doesNotMatch(txt, /Maquette 3D|Éclaté|Réinitialiser la vue/);
  assert.equal(r.querySelectorAll('canvas, input, select, button').length, 0);
  fin(dom);
});

test('PDF : une valeur marquée incertaine (≈) est signalée dans le rapport', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre();
  d.querySelector('button.unc[data-unc="annee"]').click();
  await attendre();
  imprimer(dom);
  assert.match(d.getElementById('rapport').textContent, /Année de construction\s*\d{4} \(valeur incertaine/);
  fin(dom);
});

test('PDF : sans résultat calculable, le bouton refuse d’imprimer', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre();
  const sh = d.getElementById('f-sh') || d.querySelector('input[data-p="sh"]');
  sh.value = '0';
  sh.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  sh.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  await attendre();
  let appels = 0;
  dom.window.print = () => appels++;
  d.getElementById('tb-pdf').click();
  assert.equal(appels, 0);
  assert.match(d.getElementById('tb-msg').textContent, /Aucun résultat à exporter/);
});
