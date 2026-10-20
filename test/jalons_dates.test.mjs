// T-0037 / T-0038 : dates figées (horloge injectable), étiquette principale selon le coefficient en vigueur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { dateLocale } from '../src/horloge.mjs';
import { SAMPLE, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { frise } from '../src/reglementation.mjs';

const electrique = () => {
  const S = SAMPLE();
  S.ch[0] = { ...S.ch[0], fam: 'joule', modele: 0, ecsMixte: false };
  return S;
};

test('horloge : date locale, remplaçable, explicite prioritaire', () => {
  assert.equal(dateLocale(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(dateLocale(new Date(2027, 0, 1, 0, 30)), '2027-01-01', '00 h 30 le 1er janvier : jamais la veille');
  assert.match(dateLocale(), /^\d{4}-\d{2}-\d{2}$/);
  globalThis.__DPE_DATE__ = '2027-01-01';
  try {
    assert.equal(dateLocale(), '2027-01-01');
    assert.equal(dateLocale(new Date(2026, 5, 6)), '2026-06-06');
    globalThis.__DPE_DATE__ = 'n’importe quoi';
    assert.match(dateLocale(), /^\d{4}-\d{2}-\d{2}$/);
  } finally {
    delete globalThis.__DPE_DATE__;
  }
});

test('compute sans date : résultat principal au coefficient du moteur (1,9), indépendant de l’horloge', () => {
  const r = compute(toEngine(electrique())).result;
  assert.equal(r.energie.coefficient, 1.9);
  assert.equal(r.energie.kwhEpM2, r.energie.kwhEpM2_2026);
  assert.equal(r.energie.classe, r.energie.classe2026);
});

const jalons = [
  ['2025-12-31', 2.3],
  ['2026-01-01', 1.9],
  ['2026-12-31', 1.9],
  ['2027-01-01', 1.7],
  ['2030-06-15', 1.7]
];
for (const [date, coef] of jalons) {
  test(`compute à la date ${date} : coefficient ${coef}, EP et étiquettes cohérents avec la frise`, () => {
    const S = electrique();
    const r = compute(toEngine(S), { date }).result;
    assert.equal(r.energie.coefficient, coef);
    const ligne = frise(r, date).lignes.find((l) => l.statut === 'en vigueur');
    assert.equal(ligne.coefficient, coef);
    assert.equal(r.energie.kwhEpM2, ligne.ep);
    assert.equal(r.energie.classe, ligne.classeEnergie);
    assert.equal(r.classeFinale, ligne.finale);
    // la répartition par usage suit le même coefficient : la somme reste celle du total (aux arrondis près)
    const u = r.usages;
    const somme = u.chauffage.ep + u.ecs.ep + u.eclairage.ep + u.refroidissement.ep + u.auxiliaires.ep;
    assert.ok(Math.abs(somme - r.energie.kwhEp) / r.energie.kwhEp < 0.02, `${somme} vs ${r.energie.kwhEp}`);
  });
}

test('maison tout électrique : l’énergie primaire baisse à chaque jalon et l’étiquette finale suit', () => {
  const eps = jalons.slice(0, 4).map(([d]) => compute(toEngine(electrique()), { date: d }).result.energie.kwhEpM2);
  assert.ok(eps[0] > eps[1] && eps[1] === eps[2] && eps[2] > eps[3], eps.join(' '));
});

test('logement au gaz : les jalons ne changent presque rien', () => {
  const eps = jalons.slice(0, 4).map(([d]) => compute(toEngine(SAMPLE()), { date: d }).result.energie.kwhEpM2);
  assert.ok(Math.max(...eps) - Math.min(...eps) < 0.06 * eps[0], eps.join(' '));
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
async function ouvrir(date) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = date;
    }
  });
  await attendre(500);
  const d = dom.window.document;
  const saisir = async (id, v) => {
    const el = d.getElementById(id);
    el.value = v;
    el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    await attendre(500);
  };
  await saisir('f-ch-0-fam', 'joule');
  return d;
}
const lettre = (d) => d.querySelector('.final .big').textContent.trim();
const texte = (d) => d.querySelector('.final').textContent.replace(/\s+/g, ' ');
const ligneVigueur = (d) => [...d.querySelectorAll('#reg tbody tr')].find((tr) => /en vigueur/.test(tr.textContent));

for (const [date, coef] of [
  ['2026-12-31', '1,9'],
  ['2027-01-01', '1,7']
]) {
  test(`interface au ${date} : étiquette principale au coefficient ${coef}, identique à la ligne « en vigueur » du panneau`, async () => {
    const d = await ouvrir(date);
    assert.match(texte(d), new RegExp(`coef[.] électricité ${coef}`));
    const lv = ligneVigueur(d);
    assert.ok(lv, 'une période est « en vigueur »');
    assert.match(lv.children[1].textContent, new RegExp(coef));
    assert.equal(lettre(d), lv.children[3].textContent.trim());
    const epPrincipal = Number(/(\d+) kWh/.exec(texte(d))[1]);
    assert.equal(epPrincipal, Number(lv.children[2].textContent.replace(/\D/g, '')));
  });
}
