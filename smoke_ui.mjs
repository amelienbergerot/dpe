// Test de fumée : charge la page dans Chromium, vérifie l'absence d'erreur et le résultat de l'exemple.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' }).catch(()=>chromium.launch());
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
await p.goto('file://' + process.cwd() + '/dist/estimateur-dpe.html');
await p.waitForTimeout(800);
console.log('résultat :', (await p.locator('.final').innerText()).replace(/\n+/g,' | '));
await p.selectOption('#f-ch-0-fam', 'joule'); await p.waitForTimeout(500);
console.log('après passage au tout électrique :', (await p.locator('.final').innerText()).replace(/\n+/g,' | '));
await p.screenshot({ path: process.argv[2] || 'dist/shot.png', fullPage: false });
console.log('erreurs :', errs.length ? errs : 'aucune');
await b.close();
