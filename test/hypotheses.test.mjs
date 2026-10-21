// T-0063 : mode simple, « je ne sais pas » -> fourchette automatique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultState } from '../src/form.mjs';
import { applySimple, ISO_MURS, ISO_TOITURE, ISO_PLANCHER } from '../src/simple.mjs';
import { valeursPossibles, incertitudesAuto, incertitudesEffectives, SEUIL } from '../src/hypotheses.mjs';
import { calculerFourchette, specsActives } from '../src/uncertainty.mjs';
import { compute } from '../src/compute.mjs';
import { toEngine } from '../src/form.mjs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const maison = (annee, simple = {}) => applySimple({ ...defaultState(), annee, mode: 'simple', simple: { ...defaultState().simple, ...simple } });
const valide = (liste) => new Set(liste.map(([k]) => k));

test('valeurs possibles : maison ancienne = plage large, maison récente = une seule valeur (pas d’incertitude)', () => {
  assert.equal(SEUIL, 0.2);
  assert.deepEqual(valeursPossibles('murs', 1950), ['aucune', 'moins10', 'inconnue']);
  assert.deepEqual(valeursPossibles('murs', 1995), ['moins10', 'plus10']);
  assert.deepEqual(valeursPossibles('murs', 2008), ['moins10', 'plus10']);
  assert.equal(valeursPossibles('murs', 2018), null);
  assert.equal(valeursPossibles('murs', 2023), null);
  assert.deepEqual(valeursPossibles('plancher', 1950), null, 'plancher d’une maison ancienne : très probablement non isolé');
  assert.deepEqual(valeursPossibles('plancher', 2008), null);
  assert.deepEqual(valeursPossibles('plancher', 1988).sort(), ['aucune', 'isole']);
});

test('toutes les valeurs proposées sont des réponses valides du formulaire', () => {
  for (let annee = 1900; annee <= 2025; annee += 3) {
    for (const [champ, liste] of [
      ['murs', ISO_MURS],
      ['toiture', ISO_TOITURE],
      ['plancher', ISO_PLANCHER]
    ]) {
      for (const v of valeursPossibles(champ, annee) ?? []) assert.ok(valide(liste).has(v), `${champ} ${annee} : ${v}`);
    }
  }
});

test('incertitudes automatiques : seulement en mode simple, seulement pour les champs à « je ne sais pas », désactivables', () => {
  const S = maison(1975);
  const auto = incertitudesAuto(S);
  assert.deepEqual(
    Object.keys(auto).sort(),
    ['simple.isoMurs', 'simple.isoPlancher', 'simple.isoToiture'].filter((c) => auto[c])
  );
  assert.ok(auto['simple.isoMurs'] && auto['simple.isoToiture']);
  assert.deepEqual(incertitudesAuto({ ...S, mode: 'avance' }), {});
  assert.deepEqual(incertitudesAuto({ ...S, simple: { ...S.simple, fourchetteAuto: false } }), {});
  const repondu = maison(1975, { isoMurs: 'moins10', isoToiture: '20cm' });
  assert.equal(incertitudesAuto(repondu)['simple.isoMurs'], undefined);
  assert.equal(incertitudesAuto(repondu)['simple.isoToiture'], undefined);
  assert.equal(incertitudesAuto(maison(2020)).length, undefined);
  assert.deepEqual(incertitudesAuto(maison(2020)), {}, 'maison récente : rien d’incertain');
});

test('l’incertitude saisie par l’utilisateur (≈) l’emporte sur l’automatique', () => {
  const S = maison(1960);
  S.incertitudes = { 'simple.isoMurs': { valeurs: ['aucune', 'plus10'] } };
  const eff = incertitudesEffectives(S);
  assert.deepEqual(eff['simple.isoMurs'].valeurs, ['aucune', 'plus10']);
  assert.ok(eff['simple.isoToiture'], 'les autres restent automatiques');
});

test('fourchette automatique : encadre le résultat central, plus large pour une maison ancienne que pour une maison de 2008', async () => {
  const largeur = async (annee) => {
    const S = maison(annee);
    const f = await calculerFourchette(structuredClone(S), incertitudesEffectives(S), { max: 60 });
    const centre = compute(toEngine(S)).result.energie.kwhEpM2;
    return { f, centre };
  };
  const vieille = await largeur(1950);
  assert.ok(vieille.f.resume.ep.min <= vieille.centre && vieille.centre <= vieille.f.resume.ep.max);
  assert.ok(vieille.f.champs.includes('simple.isoMurs'));
  const recente = await largeur(2008);
  assert.ok(recente.f.resume.ep.max - recente.f.resume.ep.min < vieille.f.resume.ep.max - vieille.f.resume.ep.min);
  const neuve = await largeur(2020);
  assert.equal(neuve.f, null, 'maison récente : pas de fourchette');
  assert.equal(specsActives(incertitudesEffectives(maison(2020))).length, 0);
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface : la fourchette s’affiche sans geste, dit pourquoi, disparaît quand on répond ou qu’on la désactive', async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre();
  const d = dom.window.document;
  const ev = (t) => new dom.window.Event(t, { bubbles: true });
  const rng = () => d.getElementById('rng');
  assert.equal(rng().hidden, false, 'exemple de 1975 : fourchette présente d’emblée');
  assert.match(rng().textContent, /3 réponses « je ne sais pas »|2 réponses « je ne sais pas »/);
  assert.match(rng().textContent, /murs, toiture/);
  assert.match(rng().textContent, /Intervalle statistique : sur \d[\d\s]+ maisons de l’open data ADEME/);
  assert.match(rng().textContent, /dedans dans 80 % des cas/);
  assert.match(rng().textContent, /Étiquette énergie/);
  assert.match(rng().textContent, /kWh ep\/m²\/an/);
  const mur = d.getElementById('f-simple-isoMurs');
  mur.value = 'moins10';
  mur.dispatchEvent(ev('change'));
  await attendre();
  assert.doesNotMatch(rng().textContent, /murs/, 'le champ répondu n’est plus incertain');
  assert.match(rng().textContent, /toiture/);
  const auto = d.getElementById('f-simple-fourchetteAuto');
  assert.ok(auto && auto.checked);
  auto.checked = false;
  auto.dispatchEvent(ev('change'));
  await attendre();
  assert.equal(rng().hidden, true);
  const auto2 = d.getElementById('f-simple-fourchetteAuto');
  auto2.checked = true;
  auto2.dispatchEvent(ev('change'));
  await attendre();
  assert.equal(rng().hidden, false);
});

test('fourchette calibrée (T-0067) : selon le nombre de « je ne sais pas », jamais avec des champs ≈ saisis, bornes autour du centre', async () => {
  const { nbInconnues, fourchetteCalibree } = await import('../src/hypotheses.mjs');
  const { FACTEURS, COUVERTURE_VISEE, COUVERTURE_CONTROLE } = await import('../src/calibrage.mjs');
  const seuils = [70, 110, 180, 250, 330, 420];
  const aucune = maison(1975, { isoMurs: 'moins10', isoToiture: '20cm', isoPlancher: 'isole' });
  assert.equal(nbInconnues(aucune), 0);
  assert.equal(fourchetteCalibree(aucune, 200, seuils), null, 'aucune réponse inconnue : pas de fourchette');
  const une = maison(1975, { isoMurs: 'inconnue', isoToiture: '20cm', isoPlancher: 'isole' });
  const trois = maison(1975, { isoMurs: 'inconnue', isoToiture: 'inconnue', isoPlancher: 'inconnue' });
  assert.equal(nbInconnues(une), 1);
  assert.equal(nbInconnues(trois), 3);
  const f1 = fourchetteCalibree(une, 200, seuils);
  const f3 = fourchetteCalibree(trois, 200, seuils);
  assert.ok(f1.min < 200 && 200 < f1.max);
  assert.ok(f3.max / f3.min >= f1.max / f1.min, 'plus de réponses inconnues, plus large');
  assert.equal(f1.min, 200 * FACTEURS[1].bas);
  assert.equal(f3.couverture, COUVERTURE_VISEE);
  assert.equal(f3.controle, COUVERTURE_CONTROLE[3]);
  assert.ok(f3.classeMin <= f3.classeMax && f3.classeMin >= 0 && f3.classeMax <= 6);
  assert.equal(
    fourchetteCalibree({ ...trois, incertitudes: { 'simple.isoMurs': { valeurs: ['aucune', 'plus10'] } } }, 200, seuils),
    null,
    'champ ≈ saisi : la calibration ne s’applique plus'
  );
  assert.equal(fourchetteCalibree({ ...trois, simple: { ...trois.simple, fourchetteAuto: false } }, 200, seuils), null);
  assert.equal(fourchetteCalibree({ ...trois, mode: 'avance' }, 200, seuils), null);
  for (const nb of [1, 2, 3])
    assert.ok(Math.abs(COUVERTURE_CONTROLE[nb] - COUVERTURE_VISEE) < 0.03, `couverture mesurée sur le jeu de contrôle, ${nb} inconnue(s)`);
});
