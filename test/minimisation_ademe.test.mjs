// T-0045 : le corpus ADEME versionné ne contient aucune donnée permettant de situer précisément un logement (audit R-09).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { minimiser, CHAMP_PRIVE } from '../tools/minimiser_ademe.mjs';

test('minimiser : retire coordonnées, champs techniques, commune, adresse ; garde code postal, INSEE, numero_dpe et les données de calcul', () => {
  const ligne = {
    _geopoint: '47.2,-1.5',
    _id: 'x',
    _i: 1,
    _rand: 0,
    _score: null,
    nom_commune_ban: 'Nantes',
    nom_commune_brut: 'Nantes, France',
    adresse_ban: '1 rue',
    score_ban: 0.8,
    statut_geocodage: 'ok',
    provenance_id_rnb: 'Logiciel',
    identifiant_ban: 'b',
    coordonnee_cartographique_x_ban: 1,
    code_postal_ban: '44100',
    code_insee_ban: '44109',
    code_departement_ban: '44',
    numero_dpe: '2644E1821985G',
    surface_habitable_logement: 52,
    conso_5_usages_par_m2_ep: 228
  };
  assert.deepEqual(Object.keys(minimiser(ligne)).sort(), [
    'code_departement_ban',
    'code_insee_ban',
    'code_postal_ban',
    'conso_5_usages_par_m2_ep',
    'numero_dpe',
    'surface_habitable_logement'
  ]);
  assert.ok(CHAMP_PRIVE.test('_geopoint') && CHAMP_PRIVE.test('nom_commune_ban'));
});

test('corpus versionné : aucune clé privée, aucune valeur qui ressemble à une coordonnée GPS', () => {
  const dossier = 'dpe_reels/ademe_opendata';
  const fichiers = readdirSync(dossier).filter((f) => f.endsWith('.jsonl'));
  assert.ok(fichiers.length >= 1);
  for (const f of fichiers) {
    const lignes = readFileSync(`${dossier}/${f}`, 'utf8')
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l));
    assert.ok(lignes.length >= 100);
    for (const l of lignes) {
      for (const k of Object.keys(l)) assert.equal(CHAMP_PRIVE.test(k), false, `${f} : clé ${k}`);
      for (const v of Object.values(l))
        assert.equal(typeof v === 'string' && /^-?\d{1,3}\.\d{4,},\s*-?\d{1,3}\.\d{4,}$/.test(v), false, `${f} : valeur de type coordonnées`);
    }
  }
});
