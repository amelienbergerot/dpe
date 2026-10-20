// npm run validate         : rejoue les DPE réels et compare aux baselines
//   1. XML Open3CL (fixtures) : reconstruction détaillée des maisons reproductibles (variantes A, B, C : voir validation/README.md) -> validation/baseline.json
//   2. open data ADEME (200 maisons versionnées, dpe_reels/ademe_opendata) : mode simple -> validation/baseline_ademe.json
// npm run validate:update  : met à jour les baselines avec le résultat courant (à commiter avec le ticket qui l'améliore)
// Fixtures : variable OPEN3CL_FIXTURES, sinon refs/open3cl-engine/test/fixtures (git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { compare, compareAdeme } from './compare.mjs';
import { evaluer, resumer, formater } from './ademe_lib.mjs';

const maj = process.argv.includes('--update');
const fixtures = process.env.OPEN3CL_FIXTURES ?? 'refs/open3cl-engine/test/fixtures';
const ECHANTILLON_ADEME = 'dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl';
let echec = false;
mkdirSync('refs', { recursive: true });

// ---- 1. XML Open3CL
if (!existsSync(fixtures)) {
  console.error(`Fixtures introuvables : ${fixtures}\nInstallation : git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine`);
  process.exit(2);
}
const courant = 'refs/validation_courant.json';
execFileSync(process.execPath, ['roundtrip.mjs', fixtures, `--json=${courant}`], { stdio: 'inherit' });
if (maj) {
  copyFileSync(courant, 'validation/baseline.json');
  console.log('Baseline mise à jour : validation/baseline.json');
} else {
  const res = compare(JSON.parse(readFileSync('validation/baseline.json', 'utf8')), JSON.parse(readFileSync(courant, 'utf8')));
  for (const i of res.infos) console.log('  ·', i);
  if (!res.ok) {
    console.error('\nRÉGRESSION (XML Open3CL) :');
    for (const e of res.echecs) console.error('  ✖', e);
    echec = true;
  } else console.log('\nValidation XML Open3CL : conforme à la baseline.');
}

// ---- 2. mode simple sur l'open data ADEME
const lignes = readFileSync(ECHANTILLON_ADEME, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
const resume = resumer(lignes.length, await evaluer(lignes));
console.log('\n' + formater(resume, 'Mode simple / open data ADEME'));
if (maj) {
  writeFileSync('validation/baseline_ademe.json', JSON.stringify(resume, null, 1) + '\n');
  console.log('Baseline mise à jour : validation/baseline_ademe.json');
} else {
  const res = compareAdeme(JSON.parse(readFileSync('validation/baseline_ademe.json', 'utf8')), resume);
  for (const i of res.infos) console.log('  ·', i);
  if (!res.ok) {
    console.error('\nRÉGRESSION (mode simple / ADEME) :');
    for (const e of res.echecs) console.error('  ✖', e);
    echec = true;
  } else console.log('Validation mode simple / ADEME : conforme à la baseline.');
}
process.exit(echec ? 1 : 0);
