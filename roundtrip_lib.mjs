// Bibliothèque du roundtrip : DPE ADEME (XML Open3CL, objet `dpe` analysé) -> état attendu par `buildDpe`, et calcul d'un DPE.
// Utilisée par roundtrip.mjs (rapport de validation) et par les scripts de diagnostic (scratch_debug/, validation/couverture.mjs).
import { set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { Inertie } from '@open3cl/engine/7_inertie.js';
import { buildDpe } from './src/builder.mjs';

set_bug_for_bug_compat();
const arr = (c, k) => {
  const v = c?.[k];
  return Array.isArray(v) ? v : v ? [v] : [];
};
const INV = { 1: 'sud', 2: 'nord', 3: 'est', 4: 'ouest', 5: 'horizontal' };

// `periodeConstruction` : période de construction du logement. Un DPE qui renseigne une période d'isolation avec la méthode « isolation inconnue » (2) ou « année de construction » (8)
// la fait jouer dans la lecture de la table forfaitaire : dans le formulaire c'est la réponse « isolé, année d'isolation connue » (méthode 7).
function isoOf(de, periodeConstruction) {
  const m = String(de.enum_methode_saisie_u_id);
  const type = String(de.enum_type_isolation_id);
  const periode = de.enum_periode_isolation_id;
  if (m === '1') return { methode: 'aucune' };
  if (m === '2' && periode) return { type, methode: 'periode', periode };
  if (m === '8' && periode && String(periode) !== String(periodeConstruction)) return { type, methode: 'periode', periode };
  if (m === '2') return { type, methode: 'inconnue' };
  if (m === '3' || m === '4') return { type, methode: 'epaisseur', epaisseur: de.epaisseur_isolation };
  if (m === '5' || m === '6') return { type, methode: 'resistance', resistance: de.resistance_isolation };
  if (m === '7') return { type, methode: 'periode', periode: de.enum_periode_isolation_id };
  if (m === '8') return { type, methode: 'construction', periode: de.enum_periode_isolation_id };
  if (m === '9' || m === '10') return { type, methode: 'u', u: Number(de.umur_saisi ?? de.upb_saisi ?? de.uph_saisi) }; // U saisi directement
  return null;
}

function dpeToState(d) {
  const L = d.logement,
    cg = L.caracteristique_generale,
    env = L.enveloppe;
  const reasons = [];
  const hsp = cg.hsp || 2.5;
  const murs = arr(env.mur_collection, 'mur').map((m) => m.donnee_entree);
  const st = {
    zone: Number(L.meteo.enum_zone_climatique_id),
    altitude: L.meteo.enum_classe_altitude_id,
    anneeConstruction: cg.annee_construction,
    periodeConstruction: cg.enum_periode_construction_id,
    surfaceHabitable: cg.surface_habitable_logement,
    niveaux: cg.nombre_niveau_logement || 1,
    hsp,
    murs: [],
    planchersBas: [],
    planchersHauts: [],
    baies: [],
    portes: []
  };
  murs.forEach((de) => {
    const iso = isoOf(de, cg.enum_periode_construction_id);
    if (!iso) reasons.push('u_mur_saisi');
    st.murs.push({
      nom: de.description,
      orientation: INV[de.enum_orientation_id],
      // comme un occupant : longueur au sol et hauteur totale (niveaux x hauteur sous plafond), pas une « longueur développée » sur tous les niveaux
      longueur: de.surface_paroi_totale / (hsp * (st.niveaux || 1)),
      hauteur: hsp * (st.niveaux || 1),
      surfaceOpaque: de.surface_paroi_opaque,
      adjacence: de.enum_type_adjacence_id,
      cfgLnc: de.enum_cfg_isolation_lnc_id,
      surfaceAiu: de.surface_aiu,
      surfaceAue: de.surface_aue,
      materiau: de.enum_materiaux_structure_mur_id,
      epaisseur: de.epaisseur_structure,
      doublage: de.enum_type_doublage_id,
      enduit: !!(de.paroi_ancienne || de.enduit_isolant_paroi_ancienne),
      u0: String(de.enum_methode_saisie_u0_id) === '3' ? de.umur0_saisi : undefined,
      isolation: iso || { methode: 'inconnue' },
      plancherBas: 0,
      plancherHaut: 0
    });
    if (String(de.enum_methode_saisie_u0_id) === '4') reasons.push('u0_mur_surisole_ite'); // U0 avec isolation antérieure : non géré
  });
  arr(env.plancher_bas_collection, 'plancher_bas').forEach((p) => {
    const de = p.donnee_entree;
    const iso = isoOf(de, cg.enum_periode_construction_id);
    if (!iso) reasons.push('u_pb_saisi');
    st.planchersBas.push({
      nom: de.description,
      adjacence: de.enum_type_adjacence_id,
      cfgLnc: de.enum_cfg_isolation_lnc_id,
      surfaceAiu: de.surface_aiu,
      surfaceAue: de.surface_aue,
      surface: de.surface_paroi_opaque,
      perimetre: de.perimetre_ue,
      type: de.enum_type_plancher_bas_id,
      isolation: iso || { methode: 'inconnue' }
    });
  });
  arr(env.plancher_haut_collection, 'plancher_haut').forEach((p) => {
    const de = p.donnee_entree;
    const iso = isoOf(de, cg.enum_periode_construction_id);
    if (!iso) reasons.push('u_ph_saisi');
    st.planchersHauts.push({
      nom: de.description,
      adjacence: de.enum_type_adjacence_id,
      cfgLnc: de.enum_cfg_isolation_lnc_id,
      surfaceAiu: de.surface_aiu,
      surfaceAue: de.surface_aue,
      surface: de.surface_paroi_opaque,
      type: de.enum_type_plancher_haut_id,
      isolation: iso || { methode: 'inconnue' }
    });
  });
  const refToIdx = {};
  murs.forEach((de, i) => {
    if (de.reference) refToIdx[de.reference] = i;
  });
  arr(env.baie_vitree_collection, 'baie_vitree').forEach((b) => {
    const de = b.donnee_entree;
    let mi = refToIdx[de.reference_paroi];
    if (mi == null) mi = murs.findIndex((m) => m.enum_orientation_id === de.enum_orientation_id && m.enum_type_adjacence_id === '1');
    if (mi < 0) mi = 0;
    const nb = de.nb_baie || 1;
    st.baies.push({
      nom: de.description,
      mur: mi,
      orientation: INV[de.enum_orientation_id],
      hauteur: 1.2,
      largeur: de.surface_totale_baie / nb / 1.2,
      nombre: nb,
      vitrage: de.enum_type_vitrage_id,
      menuiserie: de.enum_type_materiaux_menuiserie_id,
      type: de.enum_type_baie_id,
      fermeture: de.enum_type_fermeture_id,
      pose: de.enum_type_pose_id,
      adjacence: de.enum_type_adjacence_id,
      cfgLnc: de.enum_cfg_isolation_lnc_id,
      inclinaison: de.enum_inclinaison_vitrage_id,
      gaz: de.enum_type_gaz_lame_id,
      vir: !!de.vitrage_vir,
      lame: de.epaisseur_lame,
      retourIsolation: !!de.presence_retour_isolation,
      dormant: de.largeur_dormant,
      joints: de.presence_joint === undefined ? undefined : !!de.presence_joint,
      doubleFenetre: !!de.double_fenetre,
      masqueProche: de.tv_coef_masque_proche_id
    });
  });
  arr(env.porte_collection, 'porte').forEach((p) => {
    const de = p.donnee_entree;
    let mi = refToIdx[de.reference_paroi];
    if (mi == null)
      mi = Math.max(
        0,
        murs.findIndex((m) => m.enum_type_adjacence_id === '1')
      );
    st.portes.push({
      nom: de.description,
      mur: mi,
      surface: de.surface_porte,
      nombre: 1,
      u: String(de.enum_methode_saisie_uporte_id) !== '1' ? de.uporte_saisi : undefined,
      adjacence: de.enum_type_adjacence_id,
      type: de.enum_type_porte_id,
      pose: de.enum_type_pose_id,
      retourIsolation: !!de.presence_retour_isolation,
      dormant: de.largeur_dormant,
      joints: de.presence_joint === undefined ? undefined : !!de.presence_joint
    });
  });
  if (!st.planchersBas.length) reasons.push('sans_plancher_bas'); // le formulaire exige un plancher bas (validate) ; le moteur ne calcule pas sans
  // réponses du formulaire « plancher intermédiaire lourd » et « longueur de refends » : déduites des liaisons 2 et 4 du DPE (un occupant sait si ses dalles sont en béton)
  const pontsDpe = arr(env.pont_thermique_collection, 'pont_thermique').map((p) => p.donnee_entree);
  if (pontsDpe.some((p) => String(p.enum_type_liaison_id) === '2')) st.plancherIntermediaireLourd = true;
  const refends = pontsDpe.filter((p) => String(p.enum_type_liaison_id) === '4').reduce((t, p) => t + Number(p.l ?? 0), 0);
  if (refends > 0) st.refendsLongueur = Math.round(refends * 10) / 10;
  const v = arr(L.ventilation_collection, 'ventilation');
  if (v.length !== 1) reasons.push('ventilation_multiple');
  else st.ventilation = { type: v[0].donnee_entree.enum_type_ventilation_id, plusieursFacades: !!v[0].donnee_entree.plusieurs_facade_exposee };
  // chauffage : installations individuelles simples ou avec appoint (cfg 3), plusieurs installations possibles
  const ics = arr(L.installation_chauffage_collection, 'installation_chauffage');
  const chauffages = [];
  if (!ics.length) reasons.push('chauffage_absent');
  for (const ic of ics) {
    const gens = arr(ic.generateur_chauffage_collection, 'generateur_chauffage');
    const ems = arr(ic.emetteur_chauffage_collection, 'emetteur_chauffage');
    const cfg = String(ic.donnee_entree.enum_cfg_installation_ch_id);
    if (String(ic.donnee_entree.enum_type_installation_id) !== '1') {
      reasons.push('chauffage_collectif');
      continue;
    }
    // installations à plusieurs générateurs : chaque générateur est relié à un émetteur par son identifiant de lien ; les émetteurs doivent tous être rattachés
    const lienDe = (x) => String(x.donnee_entree.enum_lien_generateur_emetteur_id);
    const liensEm = ems.map(lienDe);
    const liensValides =
      new Set(liensEm).size === liensEm.length && gens.every((x) => liensEm.includes(lienDe(x))) && liensEm.every((l) => gens.some((x) => lienDe(x) === l));
    if (!(
      gens.length >= 1 &&
      ems.length >= 1 &&
      gens.length <= 3 &&
      liensValides &&
      gens.length >= ems.length &&
      gens.length + ems.length <= 6 &&
      ['1', '3', '4', '5', '6', '8'].includes(cfg)
    )) {
      reasons.push('cfg_chauffage_complexe');
      continue;
    }
    const g = gens[0].donnee_entree,
      e = ems.find((x) => lienDe(x) === lienDe(gens[0])).donnee_entree;
    if (!['1', '2', '6'].includes(String(g.enum_methode_saisie_carac_sys_id))) reasons.push('carac_generateur_saisies');
    if (['113', '114', '115', '116', '117', '118', '119', '142'].includes(String(g.enum_type_generateur_ch_id))) reasons.push('generateur_generique');
    const c = {
      carac: Number(g.enum_methode_saisie_carac_sys_id),
      scop: String(g.enum_methode_saisie_carac_sys_id) === '6' ? (gens[0].donnee_intermediaire?.scop ?? gens[0].donnee_intermediaire?.cop) : undefined,
      surface: ic.donnee_entree.surface_chauffee,
      puissance: gens[0].donnee_intermediaire?.pn ? gens[0].donnee_intermediaire.pn / 1000 : undefined,
      generateur: g.enum_type_generateur_ch_id,
      energie: g.enum_type_energie_id,
      ecsMixte: String(g.enum_usage_generateur_id) === '3',
      ventouse: !!g.presence_ventouse,
      horsVolumeChauffe: !g.position_volume_chauffe,
      emission: e.enum_type_emission_distribution_id,
      intermittence: e.enum_equipement_intermittence_id,
      regulation: e.enum_type_regulation_id,
      typeChauffage: e.enum_type_chauffage_id,
      temperature: e.enum_temp_distribution_ch_id,
      reseauIsole: !!e.reseau_distribution_isole,
      periodeEmetteur: e.enum_periode_installation_emetteur_id
    };
    c.cfg = Number(cfg);
    // générateurs suivants : sur l'émetteur principal (relève, cascade) ou sur leur propre émetteur (appoint bois, chauffage électrique de salle de bain)
    c.secondaires = gens.slice(1).map((x) => {
      const g2 = x.donnee_entree,
        di2 = x.donnee_intermediaire || {};
      const same = lienDe(x) === lienDe(gens[0]);
      if (!['1', '2', '6'].includes(String(g2.enum_methode_saisie_carac_sys_id))) reasons.push('carac_generateur_saisies');
      if (['113', '114', '115', '116', '117', '118', '119', '142'].includes(String(g2.enum_type_generateur_ch_id))) reasons.push('generateur_generique');
      const e2 = same ? null : ems.find((y) => lienDe(y) === lienDe(x)).donnee_entree;
      return {
        lien: same ? 'same' : 'new',
        generateur: g2.enum_type_generateur_ch_id,
        energie: g2.enum_type_energie_id,
        ventouse: !!g2.presence_ventouse,
        horsVolumeChauffe: !g2.position_volume_chauffe,
        carac: Number(g2.enum_methode_saisie_carac_sys_id),
        puissance: di2.pn ? di2.pn / 1000 : undefined,
        scop: String(g2.enum_methode_saisie_carac_sys_id) === '6' ? (di2.scop ?? di2.cop) : undefined,
        ...(e2
          ? {
              emission: e2.enum_type_emission_distribution_id,
              regulation: e2.enum_type_regulation_id,
              intermittence: e2.enum_equipement_intermittence_id,
              typeChauffage: e2.enum_type_chauffage_id,
              temperature: e2.enum_temp_distribution_ch_id,
              reseauIsole: !!e2.reseau_distribution_isole,
              periodeEmetteur: e2.enum_periode_installation_emetteur_id,
              surface: e2.surface_chauffee
            }
          : {})
      };
    });
    chauffages.push(c);
  }
  st.chauffages = chauffages;
  if (chauffages.length > 1 && chauffages.some((c, i) => i > 0 && c.ecsMixte)) reasons.push('ecs_mixte_secondaire');
  const ies = arr(L.installation_ecs_collection, 'installation_ecs');
  // une ou plusieurs installations d'eau chaude simples (1 générateur, cfg 1) ; l'installation mixte avec le chauffage passe en premier
  const ecsListe = [];
  if (!ies.length) reasons.push('ecs_absente');
  for (const ie of ies) {
    const gs = arr(ie.generateur_ecs_collection, 'generateur_ecs');
    if (gs.length !== 1) {
      reasons.push('ecs_gen_multiple');
      continue;
    }
    if (String(ie.donnee_entree.enum_type_installation_id) !== '1') {
      reasons.push('ecs_collective');
      continue;
    }
    if (!['1', '3'].includes(String(ie.donnee_entree.enum_cfg_installation_ecs_id))) {
      reasons.push('cfg_ecs_complexe');
      continue;
    }
    const g = gs[0].donnee_entree;
    if (!['1', '2', '6'].includes(String(g.enum_methode_saisie_carac_sys_id))) reasons.push('carac_ecs_saisies');
    if (['78', '79', '80', '81', '82', '83', '84', '119'].includes(String(g.enum_type_generateur_ecs_id))) reasons.push('generateur_generique');
    ecsListe.push({
      carac: Number(g.enum_methode_saisie_carac_sys_id),
      cop: String(g.enum_methode_saisie_carac_sys_id) === '6' ? (gs[0].donnee_intermediaire?.cop ?? gs[0].donnee_intermediaire?.scop) : undefined,
      mixte: String(g.enum_usage_generateur_id) === '3',
      surface: ie.donnee_entree.surface_habitable,
      puissance: gs[0].donnee_intermediaire?.pn ? gs[0].donnee_intermediaire.pn / 1000 : undefined,
      generateur: g.enum_type_generateur_ecs_id,
      energie: g.enum_type_energie_id,
      stockage: g.enum_type_stockage_ecs_id,
      volume: g.volume_stockage,
      piecesNonContigues: Number(ie.donnee_entree.tv_rendement_distribution_ecs_id) === 2,
      horsVolumeChauffe: !g.position_volume_chauffe,
      ventouse: !!g.presence_ventouse
    });
  }
  if (ecsListe.filter((x) => x.mixte).length > 1) reasons.push('ecs_mixte_multiple');
  ecsListe.sort((x, y) => Number(y.mixte) - Number(x.mixte));
  if (ecsListe.length) {
    if (chauffages[0]?.ecsMixte) {
      if (ecsListe[0].mixte) chauffages[0].generateurEcs = ecsListe[0].generateur;
      else reasons.push('ecs_mixte_absente');
    }
    st.ecs = ecsListe.length === 1 ? ecsListe[0] : ecsListe.map((x) => ({ ...x }));
  }
  // climatisation : systèmes thermodynamiques à valeurs forfaitaires (PAC air/air ou air/eau)
  {
    const cl = arr(L.climatisation_collection, 'climatisation').map((x) => x.donnee_entree);
    if (
      cl.some(
        (x) => String(x.enum_methode_saisie_carac_sys_id) !== '1' || !(Number(x.enum_type_generateur_fr_id) >= 1 && Number(x.enum_type_generateur_fr_id) <= 7)
      )
    )
      reasons.push('clim_complexe');
    else if (cl.length)
      st.clim = cl.map((x) => ({
        generateur: x.enum_type_generateur_fr_id,
        periode: x.enum_periode_installation_fr_id,
        surface: x.surface_clim,
        energie: x.enum_type_energie_id || 1
      }));
  }
  {
    const e = L.production_elec_enr;
    const de = e?.donnee_entree ?? arr(e, 'production_elec_enr')[0]?.donnee_entree;
    if (de && Number(de.presence_production_pv) === 1) {
      if (arr(e, 'production_elec_enr').length > 1) reasons.push('enr_multiple');
      else
        st.pv = arr(e.panneaux_pv_collection, 'panneaux_pv')
          .filter((p) => p.nombre_module || p.surface_totale_capteurs)
          .map((p) => ({
            modules: p.surface_totale_capteurs ? undefined : p.nombre_module,
            surface: p.surface_totale_capteurs,
            orientation: p.enum_orientation_pv_id,
            inclinaison: p.enum_inclinaison_pv_id
          }));
    }
  }
  // espaces tampons solarisés : le moteur n'utilise que le premier ; les valeurs de transparence et de réduction du DPE sont reprises telles quelles
  {
    const liste = arr(env.ets_collection, 'ets');
    if (liste.length)
      st.ets = liste.map((e) => ({
        description: e.donnee_entree?.description,
        cfgLnc: e.donnee_entree?.enum_cfg_isolation_lnc_id,
        coefTransparence: e.donnee_intermediaire?.coef_transparence_ets,
        bver: e.donnee_intermediaire?.bver,
        baies: arr(e.baie_ets_collection, 'baie_ets').map((v) => ({
          orientation: v.donnee_entree.enum_orientation_id,
          inclinaison: v.donnee_entree.enum_inclinaison_vitrage_id,
          surface: v.donnee_entree.surface_totale_baie,
          nombre: v.donnee_entree.nb_baie
        }))
      }));
  }
  return { st, reasons };
}

function run(dpe) {
  const log = { l: console.log, e: console.error, w: console.warn };
  console.log = console.error = console.warn = () => {};
  try {
    dpe.logement.enveloppe.inertie = new Inertie().calculateInertie(dpe.logement.enveloppe);
    const o = calcul_3cl(dpe);
    return o?.logement?.sortie;
  } catch (e) {
    return null;
  } finally {
    console.log = log.l;
    console.error = log.e;
    console.warn = log.w;
  }
}
// Enduit isolant sur paroi ancienne : les XML portent le drapeau paroi_ancienne sans dire si le logiciel l'a appliqué. On retient, pour la maison,
// le choix (tous les murs marqués avec ou sans enduit) dont la déperdition des murs est la plus proche de celle du DPE d'origine.
function resoudreEnduit(st, ref) {
  const marques = st.murs.filter((m) => m.enduit);
  if (!marques.length) return;
  const mursDe = (avec) => {
    st.murs.forEach((m) => {
      if (m.enduitDpe === undefined) m.enduitDpe = m.enduit;
      m.enduit = m.enduitDpe && avec;
    });
    return run(buildDpe(st))?.deperdition?.deperdition_mur;
  };
  const cible = ref.deperdition.deperdition_mur;
  const [avec, sans] = [mursDe(true), mursDe(false)];
  const avecProche = Math.abs(avec - cible) < Math.abs(sans - cible);
  st.murs.forEach((m) => {
    m.enduit = m.enduitDpe && avecProche;
  });
}

// Entrées que `dpeToState` fournit au builder mais que le formulaire (`toEngine`) ne sait pas produire : mesurées par le script
// scratch_debug/cles_roundtrip.mjs (clés vues dans les 102 DPE rejoués, absentes de toutes les saisies possibles du formulaire).
// La variante C de la validation les retire pour mesurer la précision que l'interface peut réellement atteindre.
const HORS_FORMULAIRE = {
  baies: ['retourIsolation', 'dormant', 'doubleFenetre', 'masqueProche'],
  portes: ['adjacence', 'retourIsolation', 'dormant'],
  murs: ['enduitDpe', 'surfaceAiu', 'surfaceAue', 'u0'], // `surfaceOpaque` est saisissable depuis T-0059
  planchersBas: ['surfaceAiu', 'surfaceAue'],
  chauffages: ['carac', 'reseauIsole']
};

const ANNEE_REPRESENTATIVE = { 1: 1930, 2: 1960, 3: 1976, 4: 1980, 5: 1985, 6: 1995, 7: 2003, 8: 2009, 9: 2017, 10: 2023 };

/** Copie de l'état de validation limitée aux entrées que le formulaire peut produire. */
function projeterSurFormulaire(st) {
  const p = structuredClone(st);
  for (const [liste, cles] of Object.entries(HORS_FORMULAIRE)) for (const x of p[liste] ?? []) for (const k of cles) delete x[k];
  for (const c of p.chauffages ?? [])
    for (const x of c.secondaires ?? [])
      for (const k of ['ventouse', 'horsVolumeChauffe', 'carac', 'intermittence', 'reseauIsole', 'periodeEmetteur', 'puissance']) delete x[k];
  for (const e of Array.isArray(p.ecs) ? p.ecs : p.ecs ? [p.ecs] : []) for (const k of ['carac', 'mixte', 'ventouse', 'puissance']) delete e[k];
  // le formulaire demande une année et en déduit la période ; beaucoup de DPE ne donnent que la période : on prend une année représentative
  if (!(Number(p.anneeConstruction) > 1000)) p.anneeConstruction = ANNEE_REPRESENTATIVE[p.periodeConstruction] ?? 1975;
  delete p.periodeConstruction; // la zone climatique reste : le formulaire la déduit du code postal, que le DPE d'origine ne donne pas
  return p;
}

export { dpeToState, run, arr, resoudreEnduit, projeterSurFormulaire, HORS_FORMULAIRE };
