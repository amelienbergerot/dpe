import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDpe, periodeFromAnnee, isolationFields, adjFields, round } from '../src/builder.mjs';
import { maisonSynth } from './fixture.mjs';
import { dateLocale } from '../src/horloge.mjs';

const clone = (o) => structuredClone(o);
const env = (dpe) => dpe.logement.enveloppe;
const murs = (dpe) => env(dpe).mur_collection.mur.map((m) => m.donnee_entree);
const ponts = (dpe) => env(dpe).pont_thermique_collection.pont_thermique.map((p) => p.donnee_entree);
const instCh = (dpe) => dpe.logement.installation_chauffage_collection.installation_chauffage;
const genEcs = (dpe) => dpe.logement.installation_ecs_collection.installation_ecs[0].generateur_ecs_collection.generateur_ecs[0];

// ---------- periodeFromAnnee
test('periodeFromAnnee : bornes de chaque période', () => {
  const cas = [
    [1900, '1'],
    [1947, '1'],
    [1948, '2'],
    [1974, '2'],
    [1975, '3'],
    [1977, '3'],
    [1978, '4'],
    [1982, '4'],
    [1983, '5'],
    [1988, '5'],
    [1989, '6'],
    [2000, '6'],
    [2001, '7'],
    [2005, '7'],
    [2006, '8'],
    [2012, '8'],
    [2013, '9'],
    [2021, '9'],
    [2022, '10'],
    [2030, '10']
  ];
  for (const [annee, periode] of cas) assert.equal(periodeFromAnnee(annee), periode, `année ${annee}`);
});

// ---------- round
test('round : 3 décimales', () => {
  assert.equal(round(1.23456), 1.235);
  assert.equal(round(2), 2);
  assert.equal(round(0.0004), 0);
});

// ---------- isolationFields
test('isolationFields : aucune force type 2 et méthode 1', () => {
  assert.deepEqual(isolationFields({ type: '3', methode: 'aucune' }), { enum_type_isolation_id: '2', enum_methode_saisie_u_id: '1' });
});
test('isolationFields : sans iso défini -> type 2, méthode « aucune »', () => {
  assert.deepEqual(isolationFields(undefined), { enum_type_isolation_id: '2', enum_methode_saisie_u_id: '1' });
});
test('isolationFields : inconnue', () => {
  assert.deepEqual(isolationFields({ type: '9', methode: 'inconnue' }), { enum_type_isolation_id: '9', enum_methode_saisie_u_id: '2' });
});
test('isolationFields : épaisseur', () => {
  assert.deepEqual(isolationFields({ type: '3', methode: 'epaisseur', epaisseur: '12' }), {
    enum_type_isolation_id: '3',
    enum_methode_saisie_u_id: '3',
    epaisseur_isolation: 12
  });
});
test('isolationFields : résistance', () => {
  assert.deepEqual(isolationFields({ type: '4', methode: 'resistance', resistance: 3.5 }), {
    enum_type_isolation_id: '4',
    enum_methode_saisie_u_id: '5',
    resistance_isolation: 3.5
  });
});
test('isolationFields : période', () => {
  assert.deepEqual(isolationFields({ type: '3', methode: 'periode', periode: 6 }), {
    enum_type_isolation_id: '3',
    enum_methode_saisie_u_id: '7',
    enum_periode_isolation_id: '6'
  });
});
test('isolationFields : construction (avec ou sans période)', () => {
  assert.deepEqual(isolationFields({ type: '1', methode: 'construction' }), { enum_type_isolation_id: '1', enum_methode_saisie_u_id: '8' });
  assert.equal(isolationFields({ type: '1', methode: 'construction', periode: 4 }).enum_periode_isolation_id, '4');
});
test('isolationFields : méthode absente -> construction si isolé, aucune si type 2', () => {
  assert.equal(isolationFields({ type: '3' }).enum_methode_saisie_u_id, '8');
  assert.equal(isolationFields({ type: '2' }).enum_methode_saisie_u_id, '1');
});

// ---------- adjFields
test('adjFields : adjacence extérieure -> pas de coefficient b', () => {
  assert.deepEqual(adjFields({ adjacence: 1 }), { enum_type_adjacence_id: '1' });
  assert.deepEqual(adjFields({}), { enum_type_adjacence_id: '1' });
  assert.deepEqual(adjFields({ adjacence: '5' }), { enum_type_adjacence_id: '5' });
});
test('adjFields : local non chauffé -> surfaces Aiu/Aue et config isolation', () => {
  assert.deepEqual(adjFields({ adjacence: '8', surface: 20 }), {
    enum_type_adjacence_id: '8',
    enum_cfg_isolation_lnc_id: '2',
    surface_aiu: 20,
    surface_aue: 20
  });
  assert.deepEqual(adjFields({ adjacence: '11', cfgLnc: '4', surfaceAiu: 50, surfaceAue: 60, surface: 50 }), {
    enum_type_adjacence_id: '11',
    enum_cfg_isolation_lnc_id: '4',
    surface_aiu: 50,
    surface_aue: 60
  });
});

// ---------- buildDpe : général
test('buildDpe : structure globale', () => {
  const d = buildDpe(maisonSynth);
  assert.equal(d.logement.meteo.enum_zone_climatique_id, '4');
  assert.equal(d.logement.meteo.enum_classe_altitude_id, '1');
  assert.equal(d.logement.caracteristique_generale.enum_periode_construction_id, '3');
  assert.equal(d.logement.caracteristique_generale.surface_habitable_logement, 100);
  assert.equal(d.logement.caracteristique_generale.nombre_niveau_logement, 2);
  assert.equal(d.logement.caracteristique_generale.hsp, 2.5);
  assert.equal(env(d).mur_collection.mur.length, 4);
  assert.equal(env(d).baie_vitree_collection.baie_vitree.length, 2);
  assert.equal(env(d).porte_collection.porte.length, 1);
  assert.equal(d.administratif.date_etablissement_dpe, dateLocale());
});
test('buildDpe : date imposée', () => {
  assert.equal(buildDpe({ ...clone(maisonSynth), date: '2026-03-01' }).administratif.date_etablissement_dpe, '2026-03-01');
});
test('buildDpe : n’altère pas l’état d’entrée', () => {
  const st = clone(maisonSynth);
  buildDpe(st);
  assert.deepEqual(st, maisonSynth);
});
test('buildDpe : code postal inconnu -> erreur claire', () => {
  assert.throws(() => buildDpe({ ...clone(maisonSynth), codePostal: '99999' }), /Zone climatique introuvable/);
});
test('buildDpe : zone forcée prioritaire sur le code postal', () => {
  assert.equal(buildDpe({ ...clone(maisonSynth), zone: 8 }).logement.meteo.enum_zone_climatique_id, '8');
});
test('buildDpe : période de construction forcée', () => {
  assert.equal(buildDpe({ ...clone(maisonSynth), periodeConstruction: 9 }).logement.caracteristique_generale.enum_periode_construction_id, '9');
});
test('buildDpe : sans parois ni baies -> collections vides', () => {
  const d = buildDpe({ codePostal: '35000', anneeConstruction: 1990, surfaceHabitable: 80, chauffage: { generateur: 90, energie: 2, emission: 39 } });
  assert.equal(env(d).mur_collection.mur.length, 0);
  assert.equal(env(d).pont_thermique_collection.pont_thermique.length, 0);
});

// ---------- murs
test('murs : surface opaque = surface brute - baies - portes du mur', () => {
  const m = murs(buildDpe(maisonSynth));
  assert.equal(m[0].surface_paroi_totale, 50);
  assert.equal(m[0].surface_paroi_opaque, 42.24); // 50 - 4×1,2×1,2 - porte 2 m²
  assert.equal(m[1].surface_paroi_opaque, 47.12); // 50 - 2×1,44
  assert.equal(m[2].surface_paroi_opaque, 50);
});
test('murs : ouvertures supérieures au mur -> opaque = 0 (jamais négatif)', () => {
  const st = clone(maisonSynth);
  st.murs[0].longueur = 1;
  st.murs[0].hauteur = 1;
  assert.equal(murs(buildDpe(st))[0].surface_paroi_opaque, 0);
});
test('murs : surfaceOpaque saisie directement prioritaire', () => {
  const st = clone(maisonSynth);
  st.murs[2].surfaceOpaque = 33;
  assert.equal(murs(buildDpe(st))[2].surface_paroi_opaque, 33);
});
test('murs : hauteur par défaut = hsp × niveaux', () => {
  const st = clone(maisonSynth);
  delete st.murs[2].hauteur;
  assert.equal(murs(buildDpe(st))[2].surface_paroi_totale, 10 * 2.5 * 2);
});
test('murs : orientation et épaisseur', () => {
  const m = murs(buildDpe(maisonSynth));
  assert.deepEqual(
    m.map((x) => x.enum_orientation_id),
    ['1', '2', '3', '4']
  );
  assert.equal(m[0].epaisseur_structure, 20);
  const st = clone(maisonSynth);
  delete st.murs[0].epaisseur;
  assert.equal('epaisseur_structure' in murs(buildDpe(st))[0], false);
});
test('murs : matériau « inconnu » (1) -> U0 en saisie inconnue (méthode 1), sinon 2', () => {
  const st = clone(maisonSynth);
  st.murs[0].materiau = '1';
  const m = murs(buildDpe(st));
  assert.equal(m[0].enum_methode_saisie_u0_id, '1');
  assert.equal(m[1].enum_methode_saisie_u0_id, '2');
});
test('murs : mur sur local non chauffé -> surfaces Aiu/Aue', () => {
  const st = clone(maisonSynth);
  st.murs[3].adjacence = '8';
  const m = murs(buildDpe(st))[3];
  assert.equal(m.enum_type_adjacence_id, '8');
  assert.equal(m.surface_aiu, 50);
});
test('bâtiment à matériaux anciens (pierre avant 1948)', () => {
  const st = clone(maisonSynth);
  st.anneeConstruction = 1900;
  st.murs[0].materiau = '2';
  assert.equal(buildDpe(st).logement.meteo.batiment_materiaux_anciens, 1);
  assert.equal(buildDpe(maisonSynth).logement.meteo.batiment_materiaux_anciens, 0);
});

// ---------- planchers
test('plancher bas sur terre-plein ou vide sanitaire -> calcul Ue avec périmètre', () => {
  const pb = env(buildDpe(maisonSynth)).plancher_bas_collection.plancher_bas[0].donnee_entree;
  assert.equal(pb.calcul_ue, 1);
  assert.equal(pb.perimetre_ue, 40);
  const st = clone(maisonSynth);
  st.planchersBas[0].adjacence = '8';
  const pb2 = env(buildDpe(st)).plancher_bas_collection.plancher_bas[0].donnee_entree;
  assert.equal(pb2.calcul_ue, 0);
  assert.equal('perimetre_ue' in pb2, false);
});
test('plancher haut : combles perdus avec Aiu/Aue', () => {
  const ph = env(buildDpe(maisonSynth)).plancher_haut_collection.plancher_haut[0].donnee_entree;
  assert.equal(ph.enum_type_adjacence_id, '11');
  assert.equal(ph.surface_aiu, 50);
  assert.equal(ph.surface_aue, 60);
  assert.equal(ph.enum_methode_saisie_u_id, '3');
  assert.equal(ph.epaisseur_isolation, 20);
});

// ---------- baies et portes
test('baies : surface totale, joints, gaz de lame', () => {
  const b = env(buildDpe(maisonSynth)).baie_vitree_collection.baie_vitree.map((x) => x.donnee_entree);
  assert.equal(b[0].surface_totale_baie, 5.76);
  assert.equal(b[0].nb_baie, 4);
  assert.equal(b[0].enum_type_gaz_lame_id, '1');
  assert.equal('presence_joint' in b[0], false); // non défini = sans joints côté moteur
  const st = clone(maisonSynth);
  st.baies[0].joints = true;
  st.baies[1].joints = false;
  const b2 = env(buildDpe(st)).baie_vitree_collection.baie_vitree.map((x) => x.donnee_entree);
  assert.equal(b2[0].presence_joint, 1);
  assert.equal(b2[1].presence_joint, 0);
});
test('baies : simple vitrage -> pas de lame ; survitrage/brique -> pose forcée', () => {
  const st = clone(maisonSynth);
  st.baies[0].vitrage = '1';
  st.baies[1].vitrage = '5';
  const b = env(buildDpe(st)).baie_vitree_collection.baie_vitree.map((x) => x.donnee_entree);
  assert.equal('epaisseur_lame' in b[0], false);
  assert.equal('enum_type_gaz_lame_id' in b[1], false);
  assert.equal(b[1].enum_type_pose_id, '4');
});
test('baies : masque proche', () => {
  const st = clone(maisonSynth);
  st.baies[0].masqueProche = 2;
  assert.equal(env(buildDpe(st)).baie_vitree_collection.baie_vitree[0].donnee_entree.tv_coef_masque_proche_id, 2);
});
test('portes : surface × nombre, joints', () => {
  const st = clone(maisonSynth);
  st.portes[0].nombre = 2;
  st.portes[0].joints = true;
  const p = env(buildDpe(st)).porte_collection.porte[0].donnee_entree;
  assert.equal(p.surface_porte, 4);
  assert.equal(p.nb_porte, 2);
  assert.equal(p.presence_joint, 1);
});

// ---------- ponts thermiques
test('ponts : dalle béton + plafond lourd -> 2 par mur extérieur (bas, haut) + 1 par baie + 1 par porte', () => {
  const st = clone(maisonSynth);
  st.planchersHauts[0].type = '8'; // dalle béton
  const p = ponts(buildDpe(st));
  assert.equal(p.length, 4 * 2 + 2 + 1);
  assert.equal(p.filter((x) => x.enum_type_liaison_id === '1').length, 4);
  assert.equal(p.filter((x) => x.enum_type_liaison_id === '3').length, 4);
  assert.equal(p.filter((x) => x.enum_type_liaison_id === '5').length, 3);
});
test('ponts : plafond léger (combles perdus) -> pas de liaison plancher haut / mur', () => {
  const p = ponts(buildDpe(maisonSynth)); // plafond type 2, léger
  assert.equal(p.filter((x) => x.enum_type_liaison_id === '3').length, 0);
  assert.equal(p.filter((x) => x.enum_type_liaison_id === '1').length, 4); // dalle béton sur terre-plein
});
test('ponts : plafond lourd entrevous terre-cuite (11) -> liaison plancher haut / mur', () => {
  const st = clone(maisonSynth);
  st.planchersHauts[0].type = '11';
  assert.equal(ponts(buildDpe(st)).filter((x) => x.enum_type_liaison_id === '3').length, 4);
});
test('ponts : plancher bas léger sur local non chauffé -> pas de liaison ; léger sur vide sanitaire -> liaison', () => {
  const st = clone(maisonSynth);
  st.planchersBas[0].type = '10'; // plancher bois
  st.planchersBas[0].adjacence = '8'; // garage
  assert.equal(ponts(buildDpe(st)).filter((x) => x.enum_type_liaison_id === '1').length, 0);
  st.planchersBas[0].adjacence = '3'; // vide sanitaire
  assert.equal(ponts(buildDpe(st)).filter((x) => x.enum_type_liaison_id === '1').length, 4);
});
test('ponts : plancher bas lourd (béton) sur local non chauffé -> liaison', () => {
  const st = clone(maisonSynth);
  st.planchersBas[0].adjacence = '8';
  assert.equal(ponts(buildDpe(st)).filter((x) => x.enum_type_liaison_id === '1').length, 4);
});
test('ponts : longueur plancher = longueur du mur ; baie = périmètre × nombre', () => {
  const p = ponts(buildDpe(maisonSynth));
  assert.equal(p[0].l, 10);
  const baie = p.find((x) => x.reference_2 === 'baie_vitree_0');
  assert.equal(baie.l, round(2 * (1.2 + 1.2) * 4));
});
test('ponts : un mur donnant sur un logement chauffé voisin (adjacence 22) n’en génère pas', () => {
  const st = clone(maisonSynth);
  st.murs[3].adjacence = '22';
  const p = ponts(buildDpe(st));
  assert.equal(
    p.some((x) => x.reference_1 === 'mur_3'),
    false
  );
});
test('ponts : un mur donnant sur un local non chauffé (garage, cellier, local non accessible…) en génère, comme dans les DPE réels', () => {
  for (const adj of ['2', '4', '6', '7', '8', '9', '21']) {
    const st = clone(maisonSynth);
    st.murs[3].adjacence = adj;
    const p = ponts(buildDpe(st)).filter((x) => x.reference_1 === 'mur_3');
    assert.ok(
      p.some((x) => x.enum_type_liaison_id === '1' || x.enum_type_liaison_id === 1),
      `liaison plancher bas / mur absente pour l’adjacence ${adj}`
    );
  }
});
test('ponts : mêmes liaisons sur un mur donnant sur un local non chauffé que sur un mur extérieur de même géométrie', () => {
  const ext = clone(maisonSynth);
  const lnc = clone(maisonSynth);
  lnc.murs[3].adjacence = '8';
  const types = (st) =>
    ponts(buildDpe(st))
      .filter((x) => x.reference_1 === 'mur_3')
      .map((x) => x.enum_type_liaison_id);
  assert.deepEqual(types(lnc), types(ext));
});
test('ponts : sansPtBas / sansPtHaut', () => {
  const st = clone(maisonSynth);
  st.planchersHauts[0].type = '8';
  st.murs[0].sansPtBas = true;
  st.murs[0].sansPtHaut = true;
  assert.equal(ponts(buildDpe(st)).length > 0, true);
  assert.equal(ponts(buildDpe(st)).filter((x) => x.reference_1 === 'mur_0' && x.reference_2?.startsWith('plancher')).length, 0);
});
test('ponts : plancher intermédiaire lourd (niveaux > 1) et refends', () => {
  const st = clone(maisonSynth);
  st.plancherIntermediaireLourd = true;
  st.refendsLongueur = 20;
  const p = ponts(buildDpe(st));
  const inter = p.filter((x) => x.enum_type_liaison_id === '2');
  assert.equal(inter.length, 4);
  assert.equal(inter[0].l, 10);
  const refends = p.filter((x) => x.enum_type_liaison_id === '4');
  assert.equal(refends.length, 4);
  assert.equal(round(refends.reduce((a, x) => a + x.l, 0)), 20);
});
test('ponts : rattachement au plancher choisi, longueur nulle ignorée', () => {
  const st = clone(maisonSynth);
  st.planchersBas.push({ nom: 'Dalle 2', adjacence: '5', surface: 10, perimetre: 10, type: '9', isolation: { methode: 'construction' } });
  st.murs[1].plancherBas = 1;
  const p = ponts(buildDpe(st));
  assert.equal(p.find((x) => x.reference_1 === 'mur_1' && x.enum_type_liaison_id === '1').reference_2, 'plancher_bas_1');
  st.murs[2].longueur = 0;
  assert.equal(
    ponts(buildDpe(st)).some((x) => x.reference_1 === 'mur_2' && x.enum_type_liaison_id === '1'),
    false
  );
});

// ---------- ventilation
test('ventilation : le drapeau post-2012 suit le type de ventilation, pas l’année de construction (T-0065)', () => {
  const vent = (st) => buildDpe(st).logement.ventilation_collection.ventilation[0].donnee_entree;
  assert.equal(vent(maisonSynth).ventilation_post_2012, 0);
  assert.equal(vent({ ...clone(maisonSynth), anneeConstruction: 2018 }).ventilation_post_2012, 0, 'fenêtres : pas de ventilateur');
  assert.equal(
    vent({ ...clone(maisonSynth), anneeConstruction: 1960, ventilation: { type: '6' } }).ventilation_post_2012,
    1,
    'VMC « après 2012 » dans une maison ancienne'
  );
  assert.equal(vent({ ...clone(maisonSynth), anneeConstruction: 2018, ventilation: { type: '4' } }).ventilation_post_2012, 0, 'VMC « de 1982 à 2000 »');
  assert.equal(vent({ ...clone(maisonSynth), ventilation: { type: '33' } }).ventilation_post_2012, 1);
  assert.equal(vent({ ...clone(maisonSynth), anneeConstruction: 2018, ventilation: { type: '0' } }).ventilation_post_2012, 0);
  assert.equal(vent({ ...clone(maisonSynth), ventilation: { type: '1', plusieursFacades: false } }).plusieurs_facade_exposee, 0);
  assert.equal(vent(maisonSynth).surface_ventile, 100);
});

// ---------- chauffage
test('chauffage : une installation, surface = surface habitable, rendement distribution trouvé', () => {
  const ic = instCh(buildDpe(maisonSynth));
  assert.equal(ic.length, 1);
  assert.equal(ic[0].donnee_entree.surface_chauffee, 100);
  const em = ic[0].emetteur_chauffage_collection.emetteur_chauffage[0].donnee_entree;
  assert.equal(em.tv_rendement_distribution_ch_id, 6);
  assert.equal(ic[0].generateur_chauffage_collection.generateur_chauffage[0].donnee_entree.enum_type_generateur_ch_id, '90');
});
test('chauffage : puissance en kW -> pn en W', () => {
  const st = clone(maisonSynth);
  st.chauffage.puissance = 12;
  const g = instCh(buildDpe(st))[0].generateur_chauffage_collection.generateur_chauffage[0];
  assert.equal(g.donnee_intermediaire.pn, 12000);
});
test('chauffage : plusieurs installations, la dernière prend le reste de la surface', () => {
  const st = clone(maisonSynth);
  const base = st.chauffage;
  delete st.chauffage;
  st.chauffages = [
    { ...base, surface: 60 },
    { ...base, ecsMixte: false }
  ];
  const ic = instCh(buildDpe(st));
  assert.equal(ic.length, 2);
  assert.equal(ic[0].donnee_entree.surface_chauffee, 60);
  assert.equal(ic[1].donnee_entree.surface_chauffee, 40);
});
test('chauffage : appoint bois -> configuration 3, deux générateurs, deux émetteurs', () => {
  const st = clone(maisonSynth);
  st.chauffage.appoint = { generateur: 44, energie: 5 };
  const ic = instCh(buildDpe(st))[0];
  assert.equal(ic.donnee_entree.enum_cfg_installation_ch_id, '3');
  assert.equal(ic.generateur_chauffage_collection.generateur_chauffage.length, 2);
  assert.equal(ic.emetteur_chauffage_collection.emetteur_chauffage.length, 2);
  assert.equal(ic.emetteur_chauffage_collection.emetteur_chauffage[1].donnee_entree.enum_type_emission_distribution_id, '21');
});
test('chauffage : aucun chauffage -> pas d’installation, pas d’exception', () => {
  const st = clone(maisonSynth);
  delete st.chauffage;
  assert.deepEqual(instCh(buildDpe(st)), []);
});

// ---------- ECS
test('ECS mixte : générateur ECS lié au générateur de chauffage', () => {
  const d = buildDpe(maisonSynth);
  const g = genEcs(d).donnee_entree;
  assert.equal(g.enum_usage_generateur_id, '3');
  assert.equal(g.enum_type_generateur_ecs_id, '50');
  assert.equal(g.reference_generateur_mixte, 'mixte_0');
  assert.equal(instCh(d)[0].generateur_chauffage_collection.generateur_chauffage[0].donnee_entree.enum_usage_generateur_id, '3');
});
test('ECS séparée : générateur propre, volume de stockage', () => {
  const st = clone(maisonSynth);
  st.chauffage.ecsMixte = false;
  st.ecs = { generateur: 30, energie: 1, stockage: 3, volume: 200, puissance: 2 };
  const d = buildDpe(st);
  const g = genEcs(d);
  assert.equal(g.donnee_entree.enum_usage_generateur_id, '2');
  assert.equal(g.donnee_entree.enum_type_generateur_ecs_id, '30');
  assert.equal(g.donnee_entree.volume_stockage, 200);
  assert.equal(g.donnee_intermediaire.pn, 2000);
  assert.equal('reference_generateur_mixte' in g.donnee_entree, false);
});
test('ECS : pièces non contiguës -> rendement de distribution dégradé', () => {
  const st = clone(maisonSynth);
  st.chauffage.ecsMixte = false;
  st.ecs = { generateur: 30, energie: 1, piecesNonContigues: true };
  assert.equal(buildDpe(st).logement.installation_ecs_collection.installation_ecs[0].donnee_entree.tv_rendement_distribution_ecs_id, 2);
});

// ---------- enduit isolant sur mur ancien (T-0020)
test('murs : enduit isolant -> paroi_ancienne = 1, sinon 0', () => {
  const st = clone(maisonSynth);
  assert.ok(murs(buildDpe(st)).every((m) => m.paroi_ancienne === 0));
  st.murs[0].enduit = true;
  const m = murs(buildDpe(st));
  assert.equal(m[0].paroi_ancienne, 1);
  assert.equal(m[1].paroi_ancienne, 0);
});
