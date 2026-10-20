import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compute, summarize } from '../src/compute.mjs';
import * as entry from '../src/engine-entry.mjs';
import { maisonSynth } from './fixture.mjs';

test('compute : maison synthétique -> classe D, ≈182 kWh EP/m², GES classe D', () => {
  const { result, dpe, messages } = compute(maisonSynth);
  assert.equal(result.surface, 100);
  assert.equal(result.energie.classe, 'D');
  assert.equal(result.energie.kwhEpM2, 182);
  assert.equal(result.climat.classe, 'D');
  assert.ok(dpe.logement.sortie);
  assert.ok(Array.isArray(messages));
});

test('compute : déterministe (deux appels identiques)', () => {
  assert.deepEqual(compute(maisonSynth).result, compute(maisonSynth).result);
});

test('compute : n’altère pas l’état d’entrée', () => {
  const st = structuredClone(maisonSynth);
  compute(st);
  assert.deepEqual(st, maisonSynth);
});

test('compute : silent=true capture les logs du moteur et restaure console', () => {
  const avant = [console.log, console.error, console.warn];
  compute(maisonSynth, { silent: true });
  assert.deepEqual([console.log, console.error, console.warn], avant);
});

const sansParois = () => ({ ...structuredClone(maisonSynth), murs: [], baies: [], portes: [], planchersBas: [], planchersHauts: [] });

test('compute : logement sans parois -> erreur explicite, console restaurée', () => {
  const avant = [console.log, console.error, console.warn];
  assert.throws(() => compute(sansParois()), /pas pu calculer/);
  assert.deepEqual([console.log, console.error, console.warn], avant);
});

test('compute : surface nulle ou non numérique -> erreur explicite (pas de NaN/Infinity)', () => {
  assert.throws(() => compute({ ...structuredClone(maisonSynth), surfaceHabitable: 0 }), /non calculable/);
  assert.throws(() => compute({ ...structuredClone(maisonSynth), surfaceHabitable: 'abc' }), /non calculable/);
});

test('compute : générateur de chauffage inconnu -> erreur explicite', () => {
  const st = structuredClone(maisonSynth);
  st.chauffage.generateur = 99999;
  assert.throws(() => compute(st), /non calculable/);
});

test('compute : code postal invalide -> erreur explicite', () => {
  assert.throws(() => compute({ ...structuredClone(maisonSynth), codePostal: '00000' }), /Zone climatique/);
});

test('compute : un meilleur isolant améliore le résultat (monotonie)', () => {
  const mieux = structuredClone(maisonSynth);
  for (const m of mieux.murs) m.isolation.epaisseur = 20;
  assert.ok(compute(mieux).result.energie.kwhEpM2 < compute(maisonSynth).result.energie.kwhEpM2);
});

test('compute : une maison plus grande à parois égales consomme plus en kWh total', () => {
  const grande = structuredClone(maisonSynth);
  grande.surfaceHabitable = 150;
  assert.ok(compute(grande).result.energie.kwhEp > compute(maisonSynth).result.energie.kwhEp);
});

test('compute : zone plus froide -> consommation plus forte', () => {
  const nord = { ...structuredClone(maisonSynth), codePostal: '67000' };
  const sud = { ...structuredClone(maisonSynth), codePostal: '13001' };
  assert.ok(compute(nord).result.energie.kwhEpM2 > compute(sud).result.energie.kwhEpM2);
});

test('summarize : agrégation des usages depuis une sortie moteur', () => {
  const dpe = {
    logement: {
      caracteristique_generale: { surface_habitable_logement: 50 },
      sortie: {
        ep_conso: {
          ep_conso_5_usages_m2: 120,
          classe_bilan_dpe: 'C',
          ep_conso_5_usages: 6000,
          ep_conso_5_usages_2027_m2: 110,
          classe_bilan_dpe_2027: 'C',
          coeff_2_3_classe_bilan_dpe: 'D',
          coeff_2_3_ep_conso_5_usages_m2: 130,
          ep_conso_ch: 4000,
          ep_conso_ecs: 1000,
          ep_conso_fr: 0,
          ep_conso_eclairage: 500,
          ep_conso_totale_auxiliaire: 500
        },
        ef_conso: {
          conso_5_usages: 3000,
          conso_5_usages_m2: 60,
          conso_ch: 2000,
          conso_ecs: 500,
          conso_fr: 0,
          conso_eclairage: 250,
          conso_auxiliaire_generation_ch: 100,
          conso_auxiliaire_distribution_ch: 20,
          conso_auxiliaire_ventilation: 30
        },
        emission_ges: {
          emission_ges_5_usages_m2: 8,
          classe_emission_ges: 'B',
          emission_ges_5_usages: 400,
          emission_ges_ch: 300,
          emission_ges_ecs: 80,
          emission_ges_fr: 0,
          emission_ges_eclairage: 20
        },
        cout: { total: 1 },
        deperdition: { x: 1 },
        confort_ete: 'a',
        qualite_isolation: 'q'
      }
    }
  };
  const r = summarize(dpe);
  assert.equal(r.surface, 50);
  assert.equal(r.energie.kwhEpM2, 120);
  assert.equal(r.energie.classe2027, 'C');
  assert.equal(r.energie.classeAvec2_3, 'D');
  assert.equal(r.climat.classe, 'B');
  assert.equal(r.usages.chauffage.ef, 2000);
  assert.equal(r.usages.auxiliaires.ef, 150); // 100 + 20 + 30 + (ecs absents -> 0)
  assert.equal(r.usages.auxiliaires.ep, 500);
  assert.deepEqual(r.cout, { total: 1 });
});

test('engine-entry : exports attendus par l’interface', () => {
  for (const nom of ['compute', 'summarize', 'buildDpe', 'periodeFromAnnee', 'zoneFromCode', 'ZONE_LABEL', 'DEPT_ZONE', 'getVersion', 'enums']) {
    assert.ok(nom in entry, `export manquant : ${nom}`);
  }
  assert.equal(typeof entry.getVersion(), 'string');
  assert.ok(entry.enums && typeof entry.enums === 'object');
});
