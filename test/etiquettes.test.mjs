// T-0029 : étiquettes affichées = étiquettes du moteur (seuils par surface et altitude), pied de page et libellés.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { defaultState, toEngine, validate } from '../src/form.mjs';
import { compute, seuilsClasses } from '../src/compute.mjs';
import { applySimple } from '../src/simple.mjs';
import { altitudesPossibles, zoneFromCode } from '../src/zones.mjs';

const LET = 'ABCDEFG';
const classeDepuis = (v, T) => { const i = T.findIndex((t) => v < t); return LET[i < 0 ? 6 : i]; };

test('seuilsClasses : valeurs par défaut, six seuils croissants', () => {
  const s = seuilsClasses(1, 2, 100);
  assert.equal(s.energie.length, 6);
  assert.equal(s.ges.length, 6);
  for (const T of [s.energie, s.ges]) for (let i = 1; i < 6; i++) assert.ok(T[i] > T[i - 1], T.join());
});

test('classes affichées = classes du moteur sur 120 logements (surfaces, altitudes, énergies variées)', () => {
  const cps = ['75001', '67000', '38000', '35000', '44000', '13001'];
  let n = 0;
  for (let i = 0; i < 120; i++) {
    const S = defaultState();
    S.cp = cps[i % cps.length];
    const alts = altitudesPossibles(zoneFromCode(S.cp));
    S.alt = alts[i % alts.length];
    S.sh = [20, 30, 39, 40, 60, 100, 250][i % 7];
    S.annee = 1930 + ((i * 7) % 95);
    const fam = ['gaz', 'joule', 'fioul'][i % 3];
    S.ch[0] = { ...S.ch[0], fam, modele: fam === 'joule' ? 0 : fam === 'gaz' ? 88 : 79, ecsMixte: false };
    const A = applySimple(S);
    if (validate(A)) continue;
    const r = compute(toEngine(A)).result;
    assert.equal(classeDepuis(r.energie.kwhEpM2, r.seuils.energie), r.energie.classe, `énergie ${i}`);
    assert.equal(classeDepuis(r.climat.kgCo2M2, r.seuils.ges), r.climat.classe, `climat ${i}`);
    assert.equal(r.classeFinale, LET[Math.max(LET.indexOf(r.energie.classe), LET.indexOf(r.climat.classe))]);
    n++;
  }
  assert.ok(n >= 100, `${n} cas évalués`);
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function ouvrir() {
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/', beforeParse: (w) => { w.structuredClone = structuredClone; w.__DPE_DATE__ = '2026-10-20'; } });
  await attendre(500);
  return dom;
}

test('pied de page : aucun jeton non résolu, chiffres issus des fichiers de validation', () => {
  assert.doesNotMatch(html, /\{\{[A-Z0-9_]+\}\}/);
  const b = JSON.parse(readFileSync('validation/baseline.json', 'utf8')).resume.C;
  assert.match(html, new RegExp(`énergie primaire à ±10 % de la valeur officielle : ${b.ep10} maisons sur ${b.n}`));
  assert.doesNotMatch(html, /46 maisons sur 50/);
});

test('interface : échelles à plages « < » / « ≥ », classe finale cohérente, libellés et dates normalisés', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  const res = d.getElementById('res').textContent.replace(/\s+/g, ' ');
  assert.match(res, /< \d+/);
  assert.match(res, /≥ \d+/);
  const reg = d.getElementById('reg').textContent;
  assert.match(reg, /1er janvier 2027/);
  assert.doesNotMatch(reg, /\b1 janvier/);
  assert.match(reg, /métropole/);
  const texte = d.body.textContent;
  assert.doesNotMatch(texte, /Vmc sf|\bPac\b|\bCet\b/);
});
