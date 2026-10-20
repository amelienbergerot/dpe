// T-0033 : visionneuse 3D des déperditions par élément (canvas simulé).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');

async function ouvrir() {
  const appels = { fill: 0, stroke: 0, polygones: 0 };
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
      Object.defineProperty(w.HTMLCanvasElement.prototype, 'clientWidth', { get: () => 600 });
      Object.defineProperty(w.HTMLCanvasElement.prototype, 'clientHeight', { get: () => 400 });
      w.HTMLCanvasElement.prototype.getContext = () =>
        new Proxy(
          {},
          {
            get: (_, k) =>
              k === 'closePath'
                ? () => {
                    appels.polygones++;
                  }
                : k === 'fill'
                  ? () => {
                      appels.fill++;
                    }
                  : k === 'stroke'
                    ? () => {
                        appels.stroke++;
                      }
                    : () => {},
            set: () => true
          }
        );
    }
  });
  await attendre(600);
  return { dom, d: dom.window.document, appels };
}

test('visionneuse 3D : panneau affiché, liste triée des éléments, faces dessinées', async () => {
  const { d, appels } = await ouvrir();
  const box = d.getElementById('viz');
  assert.equal(box.hidden, false);
  assert.ok(d.getElementById('vz-cv'));
  const lignes = [...d.querySelectorAll('#vz-list li')];
  assert.ok(lignes.length >= 7, `${lignes.length} éléments`);
  const wk = lignes.map((li) =>
    Number(
      li
        .querySelector('.v')
        .textContent.replace(/[^\d,]/g, '')
        .replace(',', '.')
    )
  );
  assert.deepEqual(
    wk,
    [...wk].sort((a, b) => b - a)
  );
  const parts = [...d.querySelectorAll('#vz-list li')].map((li) => Number(li.children[3].textContent.replace(/[^\d,]/g, '').replace(',', '.')));
  assert.ok(Math.abs(parts.reduce((a, b) => a + b, 0) - 100) < 1.5);
  assert.ok(appels.polygones >= 10, `${appels.polygones} polygones dessinés`);
  assert.match(box.textContent, /Renouvellement d’air/);
  assert.match(box.textContent, /Ponts thermiques/);
});

test('visionneuse 3D : cliquer un élément le sélectionne et détaille U, surface et b', async () => {
  const { dom, d } = await ouvrir();
  const li = [...d.querySelectorAll('#vz-list li')].find((x) => /Fenêtres sud/.test(x.textContent));
  assert.ok(li);
  li.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  await attendre(100);
  assert.ok(d.querySelector('#vz-list li.on'));
  assert.match(d.getElementById('vz-info').textContent, /m² × U .* W\/m²·K/);
  const air = [...d.querySelectorAll('#vz-list li')].find((x) => /Renouvellement/.test(x.textContent));
  air.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  await attendre(100);
  assert.match(d.getElementById('vz-info').textContent, /Pas de surface/);
});

test('visionneuse 3D : curseur d’éclaté et mode par m² redessinent sans erreur ; masquée si la saisie est invalide', async () => {
  const { dom, d, appels } = await ouvrir();
  const avant = appels.polygones;
  const ecl = d.getElementById('vz-ecl');
  ecl.value = '1';
  ecl.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  const mode = d.getElementById('vz-mode');
  mode.value = 'm2';
  mode.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.ok(appels.polygones > avant);
  const sh = d.getElementById('f-sh');
  if (sh) {
    sh.value = '0';
    sh.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    sh.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    await attendre(500);
    assert.equal(d.getElementById('viz').hidden, true);
  }
});

test('visionneuse 3D : détail des ponts thermiques (liaisons, longueur, k, W/K), somme = ligne « Ponts thermiques »', async () => {
  const { dom, d } = await ouvrir();
  const det = d.getElementById('vz-ponts');
  assert.ok(det);
  const lignes = [...det.querySelectorAll('tbody tr')];
  assert.ok(lignes.length >= 3, `${lignes.length} liaisons`);
  const num = (t) => Number(t.replace(/[^\d,]/g, '').replace(',', '.'));
  const somme = lignes.reduce((a, tr) => a + num(tr.children[3].textContent), 0);
  const ligne = [...d.querySelectorAll('#vz-list li')].find((x) => /Ponts thermiques/.test(x.textContent));
  assert.ok(Math.abs(somme - num(ligne.querySelector('.v').textContent)) < 0.6, `${somme}`);
  ligne.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  await attendre(100);
  assert.equal(det.open, true);
  assert.match(d.getElementById('vz-info').textContent, /liaisons/);
});

test('visionneuse 3D : survol d’une liaison -> ses arêtes sont tracées sur la maquette', async () => {
  const { dom, d, appels } = await ouvrir();
  const tab = d.getElementById('vz-ponts-tab');
  const tr = tab.querySelector('tbody tr');
  const eclat = (el, type) => el.dispatchEvent(new dom.window.Event(type, { bubbles: true }));
  eclat(tr, 'mouseover');
  const sans = appels.stroke;
  eclat(d.getElementById('vz-ecl'), 'input'); // redessin avec la liaison survolée
  const avecLiaison = appels.stroke - sans;
  eclat(tab, 'mouseleave');
  const sans2 = appels.stroke;
  eclat(d.getElementById('vz-ecl'), 'input');
  const sansLiaison = appels.stroke - sans2;
  assert.ok(avecLiaison > sansLiaison, `${avecLiaison} traits avec liaison, ${sansLiaison} sans`);
  assert.ok(tr.classList.contains('on') === false, 'surbrillance retirée à la sortie');
});

test('visionneuse 3D : vues prédéfinies, clavier et export PNG', async () => {
  const { dom, d, appels } = await ouvrir();
  const avant = appels.polygones;
  for (const b of d.querySelectorAll('[data-vue]')) b.dispatchEvent(new dom.window.Event('click', { bubbles: true }));
  assert.equal(d.querySelectorAll('[data-vue]').length, 6);
  assert.ok(appels.polygones >= avant + 6 * 10, 'chaque vue redessine la maquette');
  const cv = d.getElementById('vz-cv');
  assert.equal(cv.getAttribute('tabindex'), '0');
  const n = appels.polygones;
  cv.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  assert.ok(appels.polygones > n, 'les flèches font tourner la vue');
  assert.ok(d.getElementById('vz-png'));
});
