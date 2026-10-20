// T-0040 : en-tête HTML du fichier construit (audit R-04) : mode standard, langue, encodage, viewport mobile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
const debut = html.slice(0, 600);

test('dist : doctype en tout début, langue, encodage et viewport déclarés', () => {
  assert.match(html, /^<!doctype html>/i);
  assert.match(debut, /<html lang="fr">/);
  assert.match(debut, /<meta charset="utf-8">/i);
  assert.match(debut, /<meta name="viewport" content="width=device-width, initial-scale=1/);
  assert.doesNotMatch(debut, /claude:viewport/);
  assert.match(html, /<\/body>\s*<\/html>\s*$/);
});

test('dist : le charset est déclaré dans les 1024 premiers octets (exigence HTML)', () => {
  const i = Buffer.from(html, 'utf8').indexOf('charset');
  assert.ok(i > 0 && i < 1024, `charset à l’octet ${i}`);
});

test('dist : document bien structuré (mode standard, head et body)', () => {
  const dom = new JSDOM(html, { url: 'http://localhost/' });
  const d = dom.window.document;
  assert.equal(d.compatMode, 'CSS1Compat');
  assert.equal(d.documentElement.lang, 'fr');
  assert.ok(d.head.querySelector('title'));
  assert.ok(d.body.querySelector('.wrap'));
  assert.equal(d.head.querySelectorAll('meta[name="viewport"]').length, 1);
});
