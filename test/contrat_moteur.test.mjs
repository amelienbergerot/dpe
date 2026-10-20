// T-0055 : contrat entre l'application et le moteur Open3CL (audit Dep-3).
// `compute.mjs`, `deperditions.mjs` et `maison3d.mjs` lisent des modules et des champs internes du moteur. Une mise à jour qui les déplace doit échouer ici,
// avec un message qui dit quoi adapter, plutôt que de produire des « undefined » ou des NaN à l'écran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SAMPLE, defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const moteur = JSON.parse(readFileSync('node_modules/@open3cl/engine/package.json', 'utf8'));

test('le moteur est épinglé à une version exacte, et c’est celle qui est installée', () => {
  const v = pkg.dependencies['@open3cl/engine'];
  assert.match(v, /^\d+\.\d+\.\d+$/, `version non épinglée : ${v}`);
  assert.equal(moteur.version, v);
});

test('modules internes du moteur utilisés par l’application : tous importables', async () => {
  for (const m of ['utils.js', 'enums.js', 'tv.js', '3.1_b.js', '7_inertie.js', '16.2_production_enr.js']) {
    await assert.doesNotReject(import(`@open3cl/engine/${m}`), `module du moteur introuvable : ${m} (adapter les imports de src/)`);
  }
  assert.equal(typeof (await import('@open3cl/engine')).calcul_3cl, 'function');
});

// champs lus par `summarize` dans chaque section de `logement.sortie` : relevés dans le source de compute.mjs pour rester synchronisés
const SECTIONS = { ep: 'ep_conso', ef: 'ef_conso', ges: 'emission_ges', cout: 'cout' };
const OPTIONNELS = new Set([
  'conso_auxiliaire_distribution_ch',
  'conso_auxiliaire_ventilation',
  'conso_auxiliaire_generation_ecs',
  'conso_auxiliaire_distribution_ecs'
]); // lus avec « || 0 »

function champsLus() {
  const src = readFileSync('src/compute.mjs', 'utf8');
  const lus = {};
  for (const [alias, section] of Object.entries(SECTIONS)) {
    lus[section] = [...new Set([...src.matchAll(new RegExp(`(?<![A-Za-z0-9_])${alias}[.]([a-z][a-z0-9_]+)`, 'g'))].map((m) => m[1]))].filter(
      (c) => !OPTIONNELS.has(c)
    );
  }
  return lus;
}

test('summarize : tous les champs lus dans ep_conso, ef_conso, emission_ges et cout existent dans la sortie du moteur', () => {
  const lus = champsLus();
  assert.ok(
    lus.ep_conso.length >= 10 && lus.ef_conso.length >= 5 && lus.emission_ges.length >= 5,
    `extraction des champs lus : ${JSON.stringify(Object.fromEntries(Object.entries(lus).map(([k, v]) => [k, v.length])))}`
  );
  for (const S of [SAMPLE(), defaultState()]) {
    const sortie = compute(toEngine(S)).dpe.logement.sortie;
    for (const [section, champs] of Object.entries(lus)) {
      for (const c of champs)
        assert.ok(sortie[section] && c in sortie[section], `le moteur ${moteur.version} ne fournit plus sortie.${section}.${c} : adapter src/compute.mjs`);
    }
  }
});

test('sorties structurelles lues par l’application : déperditions, confort, qualité d’isolation, météo, enveloppe', () => {
  const l = compute(toEngine(SAMPLE())).dpe.logement;
  for (const c of [
    'deperdition_mur',
    'deperdition_plancher_bas',
    'deperdition_plancher_haut',
    'deperdition_baie_vitree',
    'deperdition_porte',
    'deperdition_pont_thermique',
    'deperdition_renouvellement_air',
    'deperdition_enveloppe'
  ]) {
    assert.ok(Number.isFinite(l.sortie.deperdition[c]), `sortie.deperdition.${c}`);
  }
  assert.ok(l.sortie.confort_ete, 'sortie.confort_ete');
  assert.ok(Number.isFinite(l.sortie.qualite_isolation.ubat), 'sortie.qualite_isolation.ubat');
  for (const c of ['enum_classe_altitude_id', 'enum_zone_climatique_id']) assert.ok(c in l.meteo, `meteo.${c}`);
  for (const c of [
    'mur_collection',
    'plancher_bas_collection',
    'plancher_haut_collection',
    'baie_vitree_collection',
    'porte_collection',
    'pont_thermique_collection',
    'inertie'
  ])
    assert.ok(c in l.enveloppe, `enveloppe.${c}`);
  const mur = Object.values(l.enveloppe.mur_collection)[0][0];
  for (const c of ['surface_paroi_opaque', 'reference', 'description']) assert.ok(c in mur.donnee_entree, `mur.donnee_entree.${c}`);
  for (const c of ['b', 'umur']) assert.ok(c in mur.donnee_intermediaire, `mur.donnee_intermediaire.${c}`);
  const baie = Object.values(l.enveloppe.baie_vitree_collection)[0][0];
  for (const c of ['surface_totale_baie']) assert.ok(c in baie.donnee_entree, `baie.donnee_entree.${c}`);
  for (const c of ['b', 'ujn']) assert.ok(c in baie.donnee_intermediaire, `baie.donnee_intermediaire.${c}`);
  const pt = Object.values(l.enveloppe.pont_thermique_collection)[0][0];
  assert.ok('reference_1' in pt.donnee_entree && 'reference_2' in pt.donnee_entree && 'k' in pt.donnee_intermediaire, 'pont thermique : références et k');
  for (const c of ['upb_final']) assert.ok(c in Object.values(l.enveloppe.plancher_bas_collection)[0][0].donnee_intermediaire, `plancher_bas.${c}`);
  for (const c of ['uph']) assert.ok(c in Object.values(l.enveloppe.plancher_haut_collection)[0][0].donnee_intermediaire, `plancher_haut.${c}`);
  assert.ok('uporte' in Object.values(l.enveloppe.porte_collection)[0][0].donnee_intermediaire, 'porte.uporte');
});

test('tables du moteur lues pour les seuils de classes', async () => {
  const tv = (await import('@open3cl/engine/tv.js')).default;
  const enums = (await import('@open3cl/engine/enums.js')).default;
  assert.ok(tv.dpe_class_limit && tv.ges_class_limit, 'tv.dpe_class_limit / tv.ges_class_limit');
  assert.ok(enums.classe_altitude && enums.zone_climatique, 'enums.classe_altitude / zone_climatique');
});
