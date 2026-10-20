// T-0047 : la documentation ne dérive pas (audit R-12) : pas de chiffres recopiés à la main, index et architecture complets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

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
  for (const d of ['app/app.html', 'validation/', 'tools/', 'dpe_reels/', 'scratch_debug/', 'tickets/', 'audit/', 'roundtrip_lib.mjs'])
    assert.ok(t.includes(d), `${d} absent de l'architecture`);
});

test('README : tableau de l’organisation du dépôt cite chaque module de src/ ou les regroupe explicitement', () => {
  const t = lire('README.md');
  for (const d of ['src/', 'app/app.html', 'test/', 'validation/', 'dpe_reels/', 'tickets/', 'tools/', 'audit/'])
    assert.ok(t.includes(`\`${d}\``), `${d} absent du README`);
});

test('BACKLOG : tous les tickets y figurent (index ou terminé) et le prochain identifiant est libre', () => {
  const b = lire('tickets/BACKLOG.md');
  const ids = readdirSync('tickets')
    .filter((f) => /^T-\d{4}-/.test(f))
    .map((f) => f.slice(0, 6));
  assert.ok(ids.length > 50);
  for (const id of ids) assert.ok(b.includes(id), `${id} absent de tickets/BACKLOG.md`);
  const prochain = /Prochain identifiant libre : \*\*(T-\d{4})\*\*/.exec(b)[1];
  assert.ok(!ids.includes(prochain), `${prochain} existe déjà`);
  assert.ok(prochain > ids.sort().at(-1));
});

test('chaque ticket a un statut reconnu ; ceux de l’audit (T-0036 à T-0056) sont tous traités', () => {
  const ok = ['IDEA', 'TODO', 'IN_PROGRESS', 'TESTING', 'DONE', 'BLOCKED', 'CANCELLED'];
  for (const f of readdirSync('tickets').filter((x) => /^T-\d{4}-/.test(x))) {
    const s = /\*\*Statut :\*\* (\w+)/.exec(lire(`tickets/${f}`))?.[1];
    assert.ok(ok.includes(s), `${f} : statut ${s}`);
    const n = Number(f.slice(2, 6));
    if (n >= 36 && n <= 56) assert.equal(s, 'DONE', `${f} devrait être terminé`);
  }
});
