// T-0051 : les scripts de scratch_debug/ doivent pouvoir importer leurs modules (audit M-3) ; sinon ils sont réparés ou supprimés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

test('scratch_debug : tous les imports relatifs résolvent, et le README indexe chaque script', () => {
  const dir = 'scratch_debug';
  const scripts = readdirSync(dir).filter((f) => f.endsWith('.mjs'));
  assert.ok(scripts.length > 20);
  const readme = readFileSync(`${dir}/README.md`, 'utf8');
  for (const f of scripts) {
    const src = readFileSync(`${dir}/${f}`, 'utf8');
    for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      assert.ok(existsSync(resolve(dir, m[1])), `${f} : import introuvable ${m[1]}`);
    }
    assert.ok(readme.includes(`\`${f}\``), `${f} absent de scratch_debug/README.md`);
  }
});
