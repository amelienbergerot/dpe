// T-0018 : conversion des lignes ADEME en réponses simples, évaluation et comparaison à la baseline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ligneVersSimple, ANNEE_PERIODE } from '../validation/ademe.mjs';
import { evaluer, resumer, formater, MARGES } from '../validation/ademe_lib.mjs';
import { compareAdeme, SEUILS_ADEME } from '../validation/compare.mjs';
import { fenetresSuggerees, RATIO_VITRE, SURFACE_FENETRE } from '../src/simple.mjs';
import { validate, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const ECHANTILLON = 'dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl';
const lignes = () =>
  readFileSync(ECHANTILLON, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
const ligne = (over = {}) => ({
  numero_dpe: 'T1',
  code_postal_ban: '35000',
  classe_altitude: 'inférieur à 400m',
  periode_construction: '1948-1974',
  surface_habitable_logement: 100,
  nombre_niveau_logement: 2,
  hauteur_sous_plafond: 2.5,
  qualite_isolation_murs: 'moyenne',
  qualite_isolation_menuiseries: 'moyenne',
  qualite_isolation_plancher_bas: 'insuffisante',
  qualite_isolation_plancher_haut_comble_perdu: 'bonne',
  isolation_toiture: 1,
  type_ventilation: 'Ventilation par ouverture des fenêtres',
  type_generateur_n1_installation_n1: 'Chaudière gaz standard 1991-2000',
  type_generateur_n1_ecs_n1: 'Chaudière gaz standard 1991-2000',
  conso_5_usages_par_m2_ep: 200,
  etiquette_dpe: 'D',
  etiquette_ges: 'D',
  ...over
});

test('fenetresSuggerees : surface vitrée ≈ 12,8 % de la surface habitable, réparti 33/23/23/20', () => {
  const f = fenetresSuggerees(100);
  const surface = Object.values(f).reduce((a, b) => a + b, 0) * SURFACE_FENETRE.largeur * SURFACE_FENETRE.hauteur;
  assert.ok(Math.abs(surface / 100 - RATIO_VITRE) < 0.03, `${surface} m²`);
  assert.ok(f.sud >= f.nord && f.sud >= f.ouest);
  assert.deepEqual(Object.keys(f), ['sud', 'nord', 'est', 'ouest']);
});
test('fenetresSuggerees : toujours au moins une fenêtre, jamais de NaN', () => {
  assert.ok(Object.values(fenetresSuggerees(10)).reduce((a, b) => a + b, 0) >= 1);
  assert.ok(Object.values(fenetresSuggerees(300)).every((n) => Number.isInteger(n) && n > 0));
  assert.ok(Object.values(fenetresSuggerees('abc')).every(Number.isFinite));
  assert.deepEqual(fenetresSuggerees(0), { sud: 0, nord: 0, est: 0, ouest: 0 });
});

test('conversion : chaudière gaz avec eau chaude mixte', () => {
  const { etat, candidats, exclusion } = ligneVersSimple(ligne());
  assert.equal(exclusion, undefined);
  assert.equal(etat.mode, 'simple');
  assert.equal(etat.annee, ANNEE_PERIODE['1948-1974']);
  assert.equal(etat.ch[0].fam, 'gaz');
  assert.equal(etat.ch[0].modele, 88);
  assert.equal(etat.ch[0].ecsMixte, true);
  assert.equal(etat.simple.isoMurs, 'moins10');
  assert.equal(etat.simple.comble, 'perdu');
  assert.equal(etat.simple.isoToiture, '20cm');
  assert.equal(etat.simple.isoPlancher, 'aucune');
  assert.equal(etat.simple.vitrage, 2);
  assert.equal(etat.simple.ventilation, 'fenetres');
  assert.deepEqual(candidats['simple.isoMurs'].valeurs, ['moins10', 'plus10']);
  assert.equal(validate(etat), null);
});
test('conversion : qualité « insuffisante » = je ne sais pas, avec toute la plage en candidats', () => {
  const { etat, candidats } = ligneVersSimple(ligne({ qualite_isolation_murs: 'insuffisante', qualite_isolation_plancher_haut_comble_perdu: 'insuffisante' }));
  assert.equal(etat.simple.isoMurs, 'inconnue');
  assert.deepEqual(candidats['simple.isoMurs'].valeurs, ['aucune', 'moins10', 'inconnue']);
  assert.equal(etat.simple.isoToiture, 'inconnue');
});
test('conversion : toiture non isolée (isolation_toiture = 0), combles aménagés et toit-terrasse', () => {
  assert.equal(ligneVersSimple(ligne({ isolation_toiture: 0 })).etat.simple.isoToiture, 'aucune');
  const am = ligneVersSimple(
    ligne({ qualite_isolation_plancher_haut_comble_perdu: undefined, qualite_isolation_plancher_haut_comble_amenage: 'moyenne' })
  ).etat;
  assert.equal(am.simple.comble, 'amenage');
  const tt = ligneVersSimple(ligne({ qualite_isolation_plancher_haut_comble_perdu: undefined, qualite_isolation_plancher_haut_toit_terrasse: 'bonne' })).etat;
  assert.equal(tt.simple.comble, 'amenage');
});
test('conversion : vitrage selon la qualité des menuiseries, ventilation selon le texte', () => {
  const v = (q) => ligneVersSimple(ligne({ qualite_isolation_menuiseries: q })).etat.simple.vitrage;
  assert.deepEqual(['insuffisante', 'moyenne', 'bonne', 'très bonne'].map(v), [1, 2, 2, 3]);
  const vent = (t) => ligneVersSimple(ligne({ type_ventilation: t })).etat.simple.ventilation;
  assert.equal(vent('VMC DF individuelle avec échangeur à partir de 2013'), 'vmc2');
  assert.equal(vent('VMC SF Hygro B après 2012'), 'vmc1');
  assert.equal(vent('Ventilation naturelle par conduit'), 'naturelle');
  assert.equal(vent(undefined), 'naturelle');
});
test('conversion : électricité, ECS séparée, appoint bois', () => {
  const e = ligneVersSimple(
    ligne({
      type_generateur_n1_installation_n1: 'Convecteur électrique NFC, NF** et NF***',
      type_generateur_n1_ecs_n1: 'Ballon électrique à accumulation vertical Catégorie B ou 2 étoiles'
    })
  ).etat;
  assert.equal(e.ch[0].fam, 'joule');
  assert.equal(e.ch[0].ecsMixte, false);
  assert.equal(e.ecs.fam, 'ballon');
  assert.equal(e.ecs.modele, 70);
  const b = ligneVersSimple(ligne({ type_generateur_n2_installation_n1: 'insert installé entre 1990 et 2004' })).etat;
  assert.deepEqual(b.ch[0].appoint, { on: true, gen: 27 });
});
test('conversion : exclusions motivées', () => {
  const motif = (over) => ligneVersSimple(ligne(over)).exclusion;
  assert.match(motif({ type_generateur_n1_installation_n2: 'PAC air/air installée à partir de 2015' }), /surface de la deuxième installation/);
  assert.match(
    motif({
      type_generateur_n1_installation_n2: 'PAC air/air installée à partir de 2015',
      surface_chauffee_installation_chauffage_n2: 20,
      type_generateur_n2_installation_n2: 'Poêle bûche'
    }),
    /second générateur de la deuxième installation/
  );
  assert.match(
    motif({ type_generateur_n1_installation_n2: 'générateur inconnu', surface_chauffee_installation_chauffage_n2: 20 }),
    /deuxième installation non proposé/
  );
  assert.match(motif({ type_generateur_n1_installation_n3: 'PAC air/air installée à partir de 2015' }), /trois installations/);
  assert.match(motif({ periode_construction: 'inconnue' }), /période/);
  assert.match(
    motif({ type_generateur_n1_installation_n1: 'pompe à chaleur hybride : partie pompe à chaleur PAC air/eau installée entre 2015 et 2016' }),
    /chauffage non proposé/
  );
  assert.match(motif({ type_generateur_n1_ecs_n1: undefined }), /eau chaude non proposé/);
  assert.match(motif({ type_generateur_n2_installation_n1: 'PAC air/eau installée après 2017' }), /second générateur non bois/);
  assert.match(motif({ qualite_isolation_murs: undefined }), /murs absente/);
  assert.match(motif({ qualite_isolation_plancher_haut_comble_perdu: undefined }), /toiture absente/);
});

test('échantillon ADEME versionné : ≥ 120 maisons convertibles, toutes valides et calculables', () => {
  let convertibles = 0;
  for (const row of lignes()) {
    const { etat, exclusion } = ligneVersSimple(row);
    if (exclusion) continue;
    convertibles++;
    assert.equal(validate(etat), null, row.numero_dpe);
    assert.ok(Number.isFinite(compute(toEngine(etat)).result.energie.kwhEpM2), row.numero_dpe);
  }
  assert.ok(convertibles >= 120, `${convertibles} convertibles`);
});

test('évaluation et synthèse sur un petit lot', async () => {
  const lot = lignes().slice(0, 25);
  const res = await evaluer(lot);
  const r = resumer(lot.length, res);
  assert.equal(r.lignes, 25);
  assert.equal(r.convertibles, res.items.length);
  assert.equal(Object.values(r.exclusions).reduce((a, b) => a + b, 0) + r.convertibles, 25);
  assert.ok(r.ep10 <= r.ep20 && r.ep20 <= r.convertibles);
  assert.ok(r.memeClasse <= r.uneClasse && r.uneClasse <= r.convertibles);
  assert.equal(r.couverture.length, MARGES.length);
  assert.ok(r.couverture[0] <= r.couverture[1] && r.couverture[1] <= r.couverture[2]);
  for (const i of res.items) assert.ok(i.min <= i.max);
  assert.match(formater(r, 'lot'), /EP à ±10 %/);
});
test('résumé vide : pas de NaN', () => {
  const r = resumer(3, { exclusions: { x: 3 }, items: [] });
  assert.equal(r.convertibles, 0);
  assert.equal(r.biaisMedianPct, 0);
  assert.match(formater(r), /0 %/);
});

const base = { convertibles: 129, ep20: 67, uneClasse: 109, biaisMedianPct: -7.17, couverture: [75, 98, 115] };
test('compareAdeme : identique ou meilleur -> ok ; amélioration signalée', () => {
  assert.equal(compareAdeme(base, base).ok, true);
  const r = compareAdeme(base, { ...base, ep20: 80 });
  assert.equal(r.ok, true);
  assert.ok(r.infos.some((i) => /baseline/.test(i)));
});
test('compareAdeme : chaque dégradation hors tolérance échoue', () => {
  const cas = [
    [{ convertibles: 120 }, /convertibles/],
    [{ ep20: 60 }, /±20 %/],
    [{ uneClasse: 100 }, /étiquette près/],
    [{ biaisMedianPct: -12 }, /biais/],
    [{ couverture: [75, 98, 100] }, /élargie/]
  ];
  for (const [over, motif] of cas) {
    const r = compareAdeme(base, { ...base, ...over });
    assert.equal(r.ok, false, JSON.stringify(over));
    assert.match(r.echecs.join(' '), motif);
  }
  assert.equal(compareAdeme(base, { ...base, ep20: 65, biaisMedianPct: -9 }).ok, true);
  assert.equal(compareAdeme(base, { ...base, ep20: 60 }, { ...SEUILS_ADEME, tolEp20: 10 }).ok, true);
});
