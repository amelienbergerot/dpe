// npm run validate         : rejoue les DPE réels (fixtures Open3CL) et compare à validation/baseline.json
// npm run validate:update  : met à jour la baseline avec le résultat courant (à commiter avec le ticket qui l'améliore)
// Fixtures : variable OPEN3CL_FIXTURES, sinon refs/open3cl-engine/test/fixtures (git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { compare } from './compare.mjs';

const fixtures = process.env.OPEN3CL_FIXTURES ?? 'refs/open3cl-engine/test/fixtures';
if (!existsSync(fixtures)) {
  console.error(`Fixtures introuvables : ${fixtures}\nInstallation : git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine`);
  process.exit(2);
}
mkdirSync('refs', { recursive: true });
const courant = 'refs/validation_courant.json';
execFileSync(process.execPath, ['roundtrip.mjs', fixtures, `--json=${courant}`], { stdio: 'inherit' });

if (process.argv.includes('--update')) {
  copyFileSync(courant, 'validation/baseline.json');
  console.log('Baseline mise à jour : validation/baseline.json');
  process.exit(0);
}
const res = compare(JSON.parse(readFileSync('validation/baseline.json', 'utf8')), JSON.parse(readFileSync(courant, 'utf8')));
for (const i of res.infos) console.log('  ·', i);
if (!res.ok) {
  console.error('\nRÉGRESSION détectée :');
  for (const e of res.echecs) console.error('  ✖', e);
  process.exit(1);
}
console.log('\nValidation DPE réels : conforme à la baseline.');
