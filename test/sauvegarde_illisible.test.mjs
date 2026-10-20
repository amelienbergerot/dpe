// T-0042 : une sauvegarde locale illisible n'est jamais écrasée en silence (audit R-07).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { SAMPLE } from '../src/form.mjs';
import { serialize, lireStockage, conserverCopie, lireCopie, supprimerCopie, saveToStorage, STORAGE_KEY, STORAGE_KEY_COPIE } from '../src/persist.mjs';
import { evaluerAvecCause, evaluer } from '../src/uncertainty.mjs';

const memoire = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), _m: m };
};

test('lireStockage : absent, ok, illisible (avec cause et texte brut), indisponible', () => {
  const st = memoire();
  assert.deepEqual(lireStockage(st), { statut: 'absent' });
  saveToStorage(st, SAMPLE());
  assert.equal(lireStockage(st).statut, 'ok');
  assert.equal(lireStockage(st).etat.sh, 100);
  st.setItem(STORAGE_KEY, '{oups');
  const l = lireStockage(st);
  assert.equal(l.statut, 'illisible');
  assert.equal(l.brut, '{oups');
  assert.ok(l.cause.length > 0);
  const futur = serialize(SAMPLE()).replace(/"version": \d+/, '"version": 99');
  st.setItem(STORAGE_KEY, futur);
  assert.equal(lireStockage(st).statut, 'illisible', 'format d’une version future');
  assert.match(lireStockage(st).cause, /version/i);
  const interdit = {
    getItem() {
      throw new Error('SecurityError');
    }
  };
  assert.equal(lireStockage(interdit).statut, 'indisponible');
  assert.equal(lireStockage(interdit).cause, 'SecurityError');
});

test('copie de secours : conservée, relue, supprimée ; échec d’écriture signalé', () => {
  const st = memoire();
  assert.equal(lireCopie(st), null);
  assert.equal(conserverCopie(st, '{oups'), true);
  assert.equal(lireCopie(st), '{oups');
  assert.ok(st._m.has(STORAGE_KEY_COPIE));
  assert.equal(supprimerCopie(st), true);
  assert.equal(lireCopie(st), null);
  const plein = {
    setItem() {
      throw new Error('QuotaExceededError');
    },
    getItem() {
      return null;
    }
  };
  assert.equal(conserverCopie(plein, 'x'), false);
});

test('fourchette : la cause d’un calcul impossible est conservée au lieu d’être avalée', () => {
  const S = SAMPLE();
  const bon = evaluerAvecCause(S, {});
  assert.ok(bon.res && !bon.cause);
  const invalide = evaluerAvecCause(S, { sh: 0 });
  assert.equal(invalide.res, null);
  assert.equal(invalide.cause, undefined, 'saisie invalide : pas une erreur de calcul');
  assert.equal(evaluer(S, {}).ep, bon.res.ep, 'evaluer garde son contrat');
  const casse = structuredClone(S);
  casse.pbs = null;
  const e = evaluerAvecCause(casse, {});
  assert.equal(e.res, null);
  assert.ok(e.cause, 'cause renseignée');
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
async function ouvrir(stockage) {
  const telechargements = [];
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
      for (const [k, v] of Object.entries(stockage ?? {})) w.localStorage.setItem(k, v);
      w.URL.createObjectURL = (b) => {
        telechargements.push(b);
        return 'blob:test';
      };
      w.URL.revokeObjectURL = () => {};
      w.HTMLAnchorElement.prototype.click = function () {
        telechargements.push(this.download);
      };
    }
  });
  await attendre(600);
  return { dom, d: dom.window.document, ls: dom.window.localStorage, telechargements };
}

test('interface : sauvegarde illisible -> copie conservée, message avec la cause, bouton de téléchargement ; la saisie suivante ne l’écrase pas', async () => {
  const p = await ouvrir({ [STORAGE_KEY]: '{oups' });
  assert.equal(p.ls.getItem(STORAGE_KEY_COPIE), '{oups');
  assert.match(p.d.getElementById('tb-msg').textContent, /n’a pas pu être relue/);
  assert.equal(p.d.getElementById('tb-copie').hidden, false);
  assert.equal(lireStockage(p.ls).statut, 'ok', 'la saisie courante est maintenant enregistrée normalement');
  assert.equal(p.ls.getItem(STORAGE_KEY_COPIE), '{oups', 'la copie reste intacte après le premier recalcul');
  p.d.getElementById('tb-copie').click();
  await attendre(100);
  assert.ok(p.telechargements.some((x) => typeof x === 'string' && /^dpe-sauvegarde-illisible-2026-10-20\.json$/.test(x)));
  assert.equal(p.ls.getItem(STORAGE_KEY_COPIE), null, 'copie retirée après téléchargement');
  assert.equal(p.d.getElementById('tb-copie').hidden, true);
});

test('interface : première visite ou sauvegarde valide -> pas de bouton ; copie conservée d’une visite précédente -> bouton présent', async () => {
  const neuf = await ouvrir();
  assert.equal(neuf.d.getElementById('tb-copie').hidden, true);
  const valide = await ouvrir({ [STORAGE_KEY]: serialize(SAMPLE()) });
  assert.equal(valide.d.getElementById('tb-copie').hidden, true);
  const avecCopie = await ouvrir({ [STORAGE_KEY]: serialize(SAMPLE()), [STORAGE_KEY_COPIE]: '{ancienne' });
  assert.equal(avecCopie.d.getElementById('tb-copie').hidden, false);
});
