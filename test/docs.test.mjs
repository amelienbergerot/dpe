// T-0047 : la documentation ne dérive pas (audit R-12) : pas de chiffres recopiés à la main, index et architecture complets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
// Les tickets sont des issues GitHub depuis T-0077 : plus de BACKLOG ni de statuts à vérifier ici.

const lire = (f) => readFileSync(f, 'utf8');

test('README et CLAUDE.md : aucun nombre de tests, de maisons ou de versions recopié (ils se lisent dans les sorties des commandes)', () => {
  for (const f of ['README.md', 'CLAUDE.md']) {
    const t = lire(f);
    assert.doesNotMatch(t, /\b\d{3} tests\b/, `${f} : nombre de tests`);
    assert.doesNotMatch(t, /\b\d+\/\d+ maisons|\b\d{2,3}\/102\b/, `${f} : résultat de validation chiffré`);
    assert.doesNotMatch(t, /Node(\.js)? ≥ \d/, `${f} : version de Node recopiée (voir engines de package.json)`);
    assert.doesNotMatch(t, /Google Fonts/, `${f} : plus de requête vers Google Fonts`);
  }
});

test('package.json : engines Node déclaré, version du projet semver', () => {
  const p = JSON.parse(lire('package.json'));
  assert.match(p.engines.node, /^>=\d+\.\d+\.\d+$/);
  assert.match(p.version, /^\d+\.\d+\.\d+$/);
});

test('CLAUDE.md : chaque module de src/ et chaque dossier de premier niveau utile est décrit', () => {
  const t = lire('CLAUDE.md');
  for (const f of readdirSync('src').filter((x) => x.endsWith('.mjs'))) assert.ok(t.includes(`src/${f}`), `src/${f} absent de l'architecture`);
  for (const d of ['app/app.html', 'validation/', 'tools/', 'dpe_reels/', 'scratch_debug/', 'docs/agents/', 'audit/', 'roundtrip_lib.mjs'])
    assert.ok(t.includes(d), `${d} absent de l'architecture`);
});

test('README : tableau de l’organisation du dépôt cite chaque module de src/ ou les regroupe explicitement', () => {
  const t = lire('README.md');
  for (const d of ['src/', 'app/app.html', 'test/', 'validation/', 'dpe_reels/', 'docs/agents/', 'tools/', 'audit/'])
    assert.ok(t.includes(`\`${d}\``), `${d} absent du README`);
});
