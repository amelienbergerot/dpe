// T-0019 : sauvegarde locale, export/import JSON et réinitialisation, dans l'interface (jsdom).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { serialize, STORAGE_KEY } from '../src/persist.mjs';
import { SAMPLE } from '../src/form.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8'); // reconstruit par ui.test.mjs ou `node build_app.mjs`

async function ouvrir(stockage) {
  const erreurs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
      if (stockage) w.localStorage.setItem(STORAGE_KEY, stockage);
    }
  });
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  const api = {
    dom,
    d,
    erreurs,
    sh: () => d.getElementById('f-sh').value,
    msg: () => d.getElementById('tb-msg').textContent,
    final: () => d.querySelector('.final')?.textContent.replace(/\s+/g, ' ').trim(),
    click: (id) => d.getElementById(id).click(),
    async saisir(id, valeur) {
      const el = d.getElementById(id);
      el.value = valeur;
      el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(450);
    },
    async importer(nom, contenu) {
      const input = d.getElementById('tb-file');
      const fichier = new dom.window.File([contenu], nom, { type: 'application/json' });
      Object.defineProperty(input, 'files', { value: [fichier], configurable: true });
      input.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(150);
    }
  };
  return api;
}

test('persistance : la saisie est enregistrée dans le localStorage et rechargée', async () => {
  const p = await ouvrir();
  await p.saisir('f-sh', '137');
  const stocke = JSON.parse(p.dom.window.localStorage.getItem(STORAGE_KEY));
  assert.equal(stocke.etat.sh, 137);
  const p2 = await ouvrir(p.dom.window.localStorage.getItem(STORAGE_KEY));
  assert.equal(p2.sh(), '137');
  assert.deepEqual(p.erreurs.concat(p2.erreurs), []);
});

test('persistance : stockage corrompu ou ancien format -> pas de plantage', async () => {
  const corrompu = await ouvrir('{oups');
  assert.equal(corrompu.sh(), '100');
  const ancien = await ouvrir(JSON.stringify({ v: 1, s: { ...SAMPLE(), sh: 88 } }));
  assert.equal(ancien.sh(), '88');
});

test('réinitialisation : confirmation requise, annulable, puis retour à l’exemple', async () => {
  const p = await ouvrir();
  await p.saisir('f-sh', '250');
  p.click('tb-reset');
  assert.ok(p.d.getElementById('tb-ask').classList.contains('on'), 'demande de confirmation affichée');
  assert.equal(p.sh(), '250', 'rien n’est effacé avant confirmation');
  p.click('tb-no');
  assert.equal(p.sh(), '250');
  p.click('tb-reset');
  p.click('tb-yes');
  await attendre(450);
  assert.equal(p.sh(), '100');
  assert.match(p.msg(), /réinitialisé/);
  assert.equal(JSON.parse(p.dom.window.localStorage.getItem(STORAGE_KEY)).etat.sh, 100);
  assert.match(p.final(), /206 kWh/);
});

test('export : fichier JSON contenant la saisie courante', async () => {
  const p = await ouvrir();
  await p.saisir('f-sh', '120');
  let blob;
  p.dom.window.URL.createObjectURL = (b) => {
    blob = b;
    return 'blob:test';
  };
  p.dom.window.URL.revokeObjectURL = () => {};
  let nomTelecharge;
  p.dom.window.HTMLAnchorElement.prototype.click = function () {
    nomTelecharge = this.download;
  };
  p.click('tb-export');
  assert.match(nomTelecharge, /^dpe-maison-\d{4}-\d{2}-\d{2}\.json$/);
  const o = JSON.parse(await blob.text());
  assert.equal(o.app, 'estimateur-dpe-maison');
  assert.equal(o.etat.sh, 120);
  assert.match(p.msg(), /exportée/);
});

test('import : fichier valide -> confirmation puis saisie remplacée et recalculée', async () => {
  const p = await ouvrir();
  const autre = SAMPLE();
  autre.sh = 180;
  autre.annee = 1950;
  await p.importer('maison.json', serialize(autre));
  assert.ok(p.d.getElementById('tb-ask').classList.contains('on'));
  assert.match(p.d.getElementById('tb-ask-t').textContent, /maison\.json/);
  assert.equal(p.sh(), '100', 'pas de remplacement avant confirmation');
  const avant = p.final();
  p.click('tb-yes');
  await attendre(450);
  assert.equal(p.sh(), '180');
  assert.notEqual(p.final(), avant);
  assert.match(p.msg(), /importée/);
  assert.deepEqual(p.erreurs, []);
});

test('import : annulation -> saisie intacte', async () => {
  const p = await ouvrir();
  await p.importer('x.json', serialize({ ...SAMPLE(), sh: 200 }));
  p.click('tb-no');
  assert.equal(p.sh(), '100');
});

test('import : fichier invalide -> message d’erreur, saisie intacte, pas de confirmation', async () => {
  const p = await ouvrir();
  for (const contenu of ['{pas json', '{"a":1}', JSON.stringify({ app: 'estimateur-dpe-maison', version: 42, etat: {} })]) {
    await p.importer('mauvais.json', contenu);
    assert.match(p.msg(), /Import refusé/);
    assert.ok(!p.d.getElementById('tb-ask').classList.contains('on'));
    assert.equal(p.sh(), '100');
  }
  assert.deepEqual(p.erreurs, []);
});

test('import : un fichier hostile (balises HTML, clés inconnues) ne s’exécute pas', async () => {
  const p = await ouvrir();
  const hostile = SAMPLE();
  hostile.murs[0].nom = '<img src=x onerror="window.pwned=1">';
  hostile.pirate = '<script>window.pwned=1</script>';
  await p.importer('h.json', serialize(hostile));
  p.click('tb-yes');
  await attendre(450);
  assert.equal(p.dom.window.pwned, undefined);
  assert.equal(p.d.querySelectorAll('#form img').length, 0);
  assert.equal(p.d.getElementById('f-murs-0-nom').value, '<img src=x onerror="window.pwned=1">');
});

test('stockage indisponible : l’application fonctionne et prévient l’utilisateur', async () => {
  const erreurs = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
      Object.defineProperty(w, 'localStorage', {
        get() {
          throw new Error('SecurityError');
        }
      });
    }
  });
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  assert.deepEqual(erreurs, []);
  assert.match(dom.window.document.querySelector('.final').textContent, /206 kWh/);
  assert.match(dom.window.document.getElementById('tb-msg').textContent, /Enregistrement local indisponible/);
});
