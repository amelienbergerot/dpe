// T-0057 : la page se calcule dans un vrai Chrome AVEC sa politique de sécurité (jsdom ne l'applique pas).
// Un logement dont le calcul passe par `eval` dans le moteur (ballon de 220 L, chauffage électrique) échouait avec « call to eval() blocked by CSP ».
// Test ignoré si Chrome n'est pas installé (variable CHROME pour indiquer son chemin).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { SAMPLE, defaultState } from '../src/form.mjs';
import { serialize } from '../src/persist.mjs';

const chrome =
  process.env.CHROME ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].find((p) => existsSync(p));

mkdirSync('refs', { recursive: true }); // refs/ n'est pas versionné : absent d'un clone neuf (CI)

const lire = (stockage) => {
  const sortie = execFileSync(
    process.execPath,
    ['tools/capture_ecran.mjs', '--largeur=1280', '--hauteur=700', `--stockage=${stockage}`, '--texte=#res', '--sortie=refs/chrome_csp.png'],
    { encoding: 'utf8', timeout: 60000 }
  );
  return sortie;
};

test(
  'Chrome, CSP active : un logement dont le calcul passe par eval se calcule (pas de « Calcul impossible »)',
  { skip: !chrome && 'Chrome introuvable' },
  () => {
    const S = SAMPLE();
    S.ch[0] = { ...S.ch[0], fam: 'joule', modele: 2, ecsMixte: false };
    S.ecs = { ...S.ecs, fam: 'ballon', modele: 70, volume: 220, pieces: true, hors: true };
    writeFileSync('refs/chrome_csp_eval.json', serialize(S));
    const texte = lire('refs/chrome_csp_eval.json');
    assert.doesNotMatch(texte, /Calcul impo|Content Security|eval\(\)/, texte);
    assert.match(texte, /kWh/);
  }
);

test('Chrome, CSP active : l’exemple par défaut se calcule aussi', { skip: !chrome && 'Chrome introuvable' }, () => {
  writeFileSync('refs/chrome_csp_defaut.json', serialize(defaultState()));
  const texte = lire('refs/chrome_csp_defaut.json');
  assert.doesNotMatch(texte, /Calcul impo/);
  assert.match(texte, /206 kWh/);
});
