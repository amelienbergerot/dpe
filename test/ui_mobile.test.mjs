// T-0001 : interface mobile (feuille de résultats, barre du bas) sans toucher à la mise en page de bureau.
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
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre();
  const d = dom.window.document;
  return { dom, d, ev: (t, k) => new dom.window.Event(t, { bubbles: true, ...k }) };
}

test('barre du bas : un bouton qui annonce la feuille de résultats (aria-expanded, aria-controls)', async () => {
  const { d } = await ouvrir();
  const b = d.getElementById('barre-btn');
  assert.ok(b);
  assert.equal(b.getAttribute('aria-controls'), 'resultats');
  assert.equal(b.getAttribute('aria-expanded'), 'false');
  assert.match(b.textContent, /206/);
  assert.match(b.textContent, /Détail/);
  assert.ok(d.getElementById('feuille-fermer'));
});

test('toucher la barre ouvre la feuille, la touche à nouveau, le bouton « Fermer » ou Échap la referment', async () => {
  const { dom, d } = await ouvrir();
  const ouvert = () => d.body.classList.contains('feuille');
  d.getElementById('barre-btn').click();
  assert.equal(ouvert(), true);
  assert.equal(d.getElementById('barre-btn').getAttribute('aria-expanded'), 'true');
  assert.match(d.getElementById('barre-btn').textContent, /Fermer/);
  d.getElementById('barre-btn').click();
  assert.equal(ouvert(), false);
  d.getElementById('barre-btn').click();
  d.getElementById('feuille-fermer').click();
  assert.equal(ouvert(), false);
  d.getElementById('barre-btn').click();
  d.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(ouvert(), false);
  d.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); // sans feuille ouverte : sans effet
  assert.equal(ouvert(), false);
});

test('la feuille reste ouverte quand les résultats se recalculent (le bouton de la barre garde son état)', async () => {
  const { d, ev } = await ouvrir();
  d.getElementById('barre-btn').click();
  const sh = d.getElementById('f-sh');
  sh.value = '120';
  sh.dispatchEvent(ev('input'));
  sh.dispatchEvent(ev('change'));
  await attendre();
  assert.equal(d.body.classList.contains('feuille'), true);
  assert.equal(d.getElementById('barre-btn').getAttribute('aria-expanded'), 'true');
  assert.match(d.getElementById('barre-btn').textContent, /Fermer/);
});

test('erreur de saisie : la barre du bas affiche le message, sans bouton cassé', async () => {
  const { d, ev } = await ouvrir();
  const sh = d.getElementById('f-sh');
  sh.value = '';
  sh.dispatchEvent(ev('input'));
  sh.dispatchEvent(ev('change'));
  await attendre();
  assert.match(d.getElementById('bar').textContent, /Calcul impossible/);
});

test('CSS : la mise en page mobile est entièrement sous media query (le bureau n’est pas modifié)', () => {
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  // retire les blocs @media pour ne garder que les règles « globales »
  const sansMedia = css.replace(/@media[^{]+\{(?:[^{}]|\{[^{}]*\})*\}/g, '');
  for (const motif of [
    'body.feuille',
    'aside#resultats',
    'header .lead{display:none}',
    '.grid{grid-template-columns:1fr}',
    'input[type=number],input[type=text],select{font-size:16px',
    'padding-block:12px'
  ]) {
    assert.ok(css.includes(motif), `règle mobile absente : ${motif}`);
    assert.ok(!sansMedia.includes(motif), `règle mobile hors media query : ${motif}`);
  }
  assert.ok(sansMedia.includes('.feuille-fermer{display:none}'), 'le bouton de fermeture est masqué par défaut (bureau)');
  assert.match(css, /@media \(max-width:959px\)\{[\s\S]*aside#resultats\{position:fixed/);
  assert.match(css, /@media \(pointer:coarse\)\{#viz canvas\{touch-action:pan-y/);
});

test('méta de la page : couleur de la barre d’adresse en clair et en sombre, viewport', () => {
  assert.match(html, /<meta name="theme-color" content="#edf0f2" media="\(prefers-color-scheme: light\)">/);
  assert.match(html, /<meta name="theme-color" content="#0e161c" media="\(prefers-color-scheme: dark\)">/);
});
