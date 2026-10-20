// T-0010 / T-0011 : panneau « Évolutions réglementaires » dans l'interface (jsdom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');

async function ouvrir(date = '2026-10-20') {
  const erreurs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = date;
    }
  });
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  return {
    dom,
    d,
    erreurs,
    reg: () => d.getElementById('reg'),
    async saisir(id, valeur) {
      const el = d.getElementById(id);
      el.value = valeur;
      el.dispatchEvent(new dom.window.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(450);
    }
  };
}

test('panneau réglementaire : 3 périodes, coefficients 2,3 / 1,9 / 1,7, ligne en vigueur et à venir', async () => {
  const p = await ouvrir();
  assert.equal(p.reg().hidden, false);
  const lignes = [...p.reg().querySelectorAll('tbody tr')].map((tr) => tr.textContent.replace(/\s+/g, ' ').trim());
  assert.equal(lignes.length, 3);
  assert.match(lignes[0], /Jusqu’au 31 décembre 2025.*2,3/);
  assert.match(lignes[1], /Depuis le 1er janvier 2026.*\(en vigueur\).*1,9/);
  assert.match(lignes[2], /À partir du 1er janvier 2027.*\(à venir\).*1,7/);
  assert.deepEqual(p.erreurs, []);
});

test('panneau réglementaire : échéances de location G 2025, F 2028, E 2034 avec verdict', async () => {
  const p = await ouvrir();
  const txt = p.reg().textContent.replace(/\s+/g, ' ');
  assert.match(txt, /Depuis le 1er janvier 2025 : classe G interdite/);
  assert.match(txt, /À partir du 1er janvier 2028 : classe F ou pire interdite/);
  assert.match(txt, /À partir du 1er janvier 2034 : classe E ou pire interdite/);
  assert.match(txt, /louable/);
  assert.match(txt, /arrêté du 19 août 2026/);
  assert.match(txt, /sans valeur légale/);
});

test('logement tout électrique : EP décroissant d’une période à l’autre, et mention du coefficient', async () => {
  const p = await ouvrir();
  await p.saisir('f-ch-0-fam', 'joule');
  const eps = [...p.reg().querySelectorAll('tbody tr')].map((tr) => Number(tr.children[2].textContent.replace(/\s/g, '').replace(/\u202f/g, '')));
  assert.ok(eps[0] > eps[1] && eps[1] > eps[2], eps.join(' > '));
  assert.match(p.reg().textContent, /baisse/);
});

test('calcul impossible : le panneau est masqué', async () => {
  const p = await ouvrir();
  await p.saisir('f-sh', '');
  assert.equal(p.reg().hidden, true);
});
