// T-0052 : page sans requête externe, polices intégrées, politique de sécurité de contenu cohérente avec les scripts (audit R-17).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1];

test('politique de sécurité de contenu : déclarée, restrictive, sans « unsafe-inline » pour les scripts', () => {
  assert.ok(csp, 'meta Content-Security-Policy absente');
  assert.doesNotMatch(csp, /__CSP__/);
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /connect-src 'none'/);
  assert.match(csp, /form-action 'none'/);
  assert.match(csp, /base-uri 'none'/);
  const script = /script-src ([^;]+)/.exec(csp)[1];
  assert.doesNotMatch(script, /unsafe-inline|https?:|\*/);
  assert.doesNotMatch(csp, /https?:\/\//);
});

// Le moteur évalue par eval des critères de ses tables (« ≥ 150 », « Pn ≤ 70 ») : la politique doit autoriser eval si et seulement si le moteur l'utilise.
// (Un oubli donnait « call to eval() blocked by CSP » : « Calcul impossible » pour certains logements, invisible dans jsdom qui n'applique pas les CSP.)
test('unsafe-eval autorisé si et seulement si le bundle du moteur utilise eval', () => {
  const bundle = readFileSync('dist/engine.bundle.js', 'utf8');
  const utiliseEval = /[^\w.$]eval\(|new Function\(/.test(bundle);
  assert.equal(
    utiliseEval,
    /script-src [^;]*'unsafe-eval'/.test(csp),
    utiliseEval ? 'le moteur utilise eval : script-src doit contenir unsafe-eval' : 'le moteur n’utilise plus eval : retirer unsafe-eval'
  );
});

test('chaque script en ligne a son empreinte SHA-256 dans la politique (fins de ligne normalisées comme le fait le navigateur)', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 2, 'le moteur et l’application');
  const declarees = [.../script-src ([^;]+)/.exec(csp)[1].matchAll(/'sha256-([^']+)'/g)].map((m) => m[1]);
  assert.equal(declarees.length, scripts.length);
  for (const s of scripts) {
    const h = createHash('sha256').update(s.replace(/\r\n?/g, '\n'), 'utf8').digest('base64');
    assert.ok(declarees.includes(h), `empreinte absente : ${h}`);
  }
});

test('aucune ressource externe ni gestionnaire d’événement en ligne (interdits par la politique)', () => {
  assert.doesNotMatch(html, /<link[^>]+(href|src)=/i, 'pas de <link> externe');
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /@import|url\(\s*['"]?https?:/i);
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/);
  assert.doesNotMatch(html.replace(/<script>[\s\S]*?<\/script>/g, ''), /\son[a-z]+=["']/i, 'pas de onclick= / onsubmit= …');
  assert.doesNotMatch(html.replace(/<script>[\s\S]*?<\/script>/g, ''), /<(img|iframe|frame|object|embed|audio|video|source)\b/i);
});

test('polices intégrées en data: URI pour chaque déclaration du manifeste, et licence présente', () => {
  const manifeste = JSON.parse(readFileSync('app/fonts/polices.json', 'utf8'));
  assert.ok(manifeste.length >= 6);
  assert.equal([...html.matchAll(/@font-face\{/g)].length, manifeste.length);
  assert.equal([...html.matchAll(/url\(data:font\/woff2;base64,/g)].length, manifeste.length);
  for (const p of manifeste) assert.ok(readdirSync('app/fonts').includes(p.fichier), p.fichier);
  assert.match(readFileSync('app/fonts/LICENCES.txt', 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/);
  for (const f of ['Bricolage Grotesque', 'IBM Plex Sans', 'IBM Plex Mono'])
    assert.ok(
      manifeste.some((p) => p.famille === f),
      f
    );
  // les polices déclarées dans les variables CSS sont bien celles qui sont embarquées
  for (const f of ['Bricolage Grotesque', 'IBM Plex Sans', 'IBM Plex Mono']) assert.match(html, new RegExp(`--f-[a-z]+:[^;]*${f}`));
});
