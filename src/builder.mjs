// Convertit l'état du formulaire (vocabulaire simple) en objet DPE attendu par le moteur Open3CL.
// Chaque champ est un id d'énumération du moteur (voir enums.js) : le moteur retrouve lui-même
// les valeurs des tables forfaitaires (U, Sw, k, rendements…) à partir de ces ids.
import { dateLocale } from './horloge.mjs';
import tvs from '@open3cl/engine/tv.js';
import coefB from '@open3cl/engine/3.1_b.js';
import enums from '@open3cl/engine/enums.js';
import { zoneFromCode } from './zones.mjs';

const s = (v) => String(v);
const ORIENT = { sud: '1', nord: '2', est: '3', ouest: '4', horizontal: '5' };

// adjacences qui nécessitent un coefficient de réduction b (locaux non chauffés)
const ADJ_LNC = ['6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '21'];

/** Période de construction (id 1..10) à partir de l'année. */
export function periodeFromAnnee(a) {
  if (a < 1948) return '1';
  if (a <= 1974) return '2';
  if (a <= 1977) return '3';
  if (a <= 1982) return '4';
  if (a <= 1988) return '5';
  if (a <= 2000) return '6';
  if (a <= 2005) return '7';
  if (a <= 2012) return '8';
  if (a <= 2021) return '9';
  return '10';
}

/** Isolation d'une paroi opaque : champs communs murs / planchers. */
export function isolationFields(iso, kind) {
  // iso = { type: id enum_type_isolation, methode: 'aucune'|'inconnue'|'epaisseur'|'resistance'|'periode'|'construction', epaisseur, resistance, periode }
  const out = {};
  const type = iso?.type ?? '2';
  out.enum_type_isolation_id = s(type);
  const m = iso?.methode ?? (type === '2' ? 'aucune' : 'construction');
  switch (m) {
    case 'aucune':
      out.enum_type_isolation_id = '2';
      out.enum_methode_saisie_u_id = '1';
      break;
    case 'inconnue':
      out.enum_methode_saisie_u_id = '2';
      break;
    case 'epaisseur':
      out.enum_methode_saisie_u_id = '3';
      out.epaisseur_isolation = Number(iso.epaisseur);
      break;
    case 'resistance':
      out.enum_methode_saisie_u_id = '5';
      out.resistance_isolation = Number(iso.resistance);
      break;
    case 'u': // U saisi directement (document justificatif, étude thermique)
      out.enum_methode_saisie_u_id = '9';
      out[{ mur: 'umur_saisi', pb: 'upb_saisi', ph: 'uph_saisi' }[kind] ?? 'umur_saisi'] = Number(iso.u);
      break;
    case 'periode':
      out.enum_methode_saisie_u_id = '7';
      out.enum_periode_isolation_id = s(iso.periode);
      break;
    case 'construction':
    default:
      out.enum_methode_saisie_u_id = '8';
      if (iso?.periode) out.enum_periode_isolation_id = s(iso.periode);
  }
  return out;
}

export function adjFields(e) {
  const adj = s(e.adjacence ?? '1');
  const out = { enum_type_adjacence_id: adj };
  if (ADJ_LNC.includes(adj)) {
    out.enum_cfg_isolation_lnc_id = s(e.cfgLnc ?? '2');
    out.surface_aiu = Number(e.surfaceAiu ?? e.surface);
    out.surface_aue = Number(e.surfaceAue ?? e.surface);
  }
  return out;
}

// planchers « lourds » (dalle béton, entrevous terre-cuite, voûtains, entrevous isolant) : ids enum_type_plancher_bas_id / enum_type_plancher_haut_id
const LIAISON_NOMS = { 1: 'plancher bas', 2: 'plancher intermédiaire', 3: 'plancher haut', 4: 'refend', 5: 'menuiserie' };
const PB_LOURDS = ['8', '9', '11', '12'];
const PH_LOURDS = ['8', '11'];
const MATERIAUX_ANCIENS = ['2', '3', '4', '8', '9', '21']; // pierre, pisé, briques pleines, ancien

export function buildDpe(st) {
  const annee = Number(st.anneeConstruction);
  const pc = st.periodeConstruction ? s(st.periodeConstruction) : periodeFromAnnee(annee);
  const zone = st.zone ?? zoneFromCode(st.codePostal);
  if (!zone) throw new Error('Zone climatique introuvable : vérifiez le code postal.');
  const sh = Number(st.surfaceHabitable);

  // ---- baies / portes rattachées à un mur : on en déduit la surface opaque des murs
  const baies = (st.baies || []).map((b, i) => ({ ...b, _i: i }));
  const portes = (st.portes || []).map((p, i) => ({ ...p, _i: i }));
  const murs = (st.murs || []).map((m, i) => ({ ...m, _i: i }));
  const ouvertureParMur = {};
  for (const b of baies) ouvertureParMur[b.mur] = (ouvertureParMur[b.mur] || 0) + Number(b.largeur) * Number(b.hauteur) * Number(b.nombre ?? 1);
  for (const p of portes) ouvertureParMur[p.mur] = (ouvertureParMur[p.mur] || 0) + Number(p.surface) * Number(p.nombre ?? 1);

  const murItems = murs.map((m) => {
    const brute = Number(m.longueur) * Number(m.hauteur ?? st.hsp * (st.niveaux ?? 1));
    const opaque = m.surfaceOpaque != null ? Number(m.surfaceOpaque) : Math.max(0, brute - (ouvertureParMur[m._i] || 0));
    const mat = s(m.materiau ?? '1');
    const de = {
      description: m.nom || `Mur ${m._i + 1}`,
      reference: `mur_${m._i}`,
      ...adjFields({ ...m, surface: brute }),
      enum_orientation_id: ORIENT[m.orientation] ?? '1',
      surface_paroi_totale: round(brute),
      surface_paroi_opaque: round(opaque),
      enum_materiaux_structure_mur_id: mat,
      // U0 : saisi (m.u0), non demandé quand U est saisi, sinon table selon le matériau
      enum_methode_saisie_u0_id: Number(m.u0) > 0 ? '3' : m.isolation?.methode === 'u' ? '5' : mat === '1' ? '1' : '2',
      ...(Number(m.u0) > 0 ? { umur0_saisi: Number(m.u0) } : {}),
      paroi_ancienne: m.enduit ? 1 : 0,
      enum_type_doublage_id: s(m.doublage ?? '2'),
      ...isolationFields(m.isolation, 'mur')
    };
    if (m.epaisseur) de.epaisseur_structure = Number(m.epaisseur);
    return { donnee_entree: de, donnee_intermediaire: {} };
  });

  const pbItems = (st.planchersBas || []).map((p, i) => {
    const adj = s(p.adjacence ?? '5');
    const de = {
      description: p.nom || `Plancher bas ${i + 1}`,
      reference: `plancher_bas_${i}`,
      ...adjFields({ ...p, adjacence: adj }),
      surface_paroi_opaque: Number(p.surface),
      enum_type_plancher_bas_id: s(p.type ?? '1'),
      enum_methode_saisie_u0_id: s(p.type ?? '1') === '1' ? '1' : '2',
      ...isolationFields(p.isolation, 'pb')
    };
    if (['3', '5', '6'].includes(adj)) {
      de.calcul_ue = 1;
      de.perimetre_ue = Number(p.perimetre);
    } else de.calcul_ue = 0;
    return { donnee_entree: de, donnee_intermediaire: {} };
  });

  const phItems = (st.planchersHauts || []).map((p, i) => {
    const adj = s(p.adjacence ?? '1');
    const de = {
      description: p.nom || `Plancher haut ${i + 1}`,
      reference: `plancher_haut_${i}`,
      ...adjFields({ ...p, adjacence: adj }),
      surface_paroi_opaque: Number(p.surface),
      enum_type_plancher_haut_id: s(p.type ?? '1'),
      enum_methode_saisie_u0_id: s(p.type ?? '1') === '1' ? '1' : '2',
      ...isolationFields(p.isolation, 'ph')
    };
    return { donnee_entree: de, donnee_intermediaire: {} };
  });

  const bvItems = baies.map((b) => {
    const surf = Number(b.largeur) * Number(b.hauteur) * Number(b.nombre ?? 1);
    const vitrage = s(b.vitrage ?? '2');
    const brique = ['5', '6'].includes(vitrage);
    const de = {
      description: b.nom || `Fenêtre ${b._i + 1}`,
      reference: `baie_vitree_${b._i}`,
      enum_type_adjacence_id: s(b.adjacence ?? '1'),
      ...(s(b.adjacence ?? '1') === '10' ? { enum_cfg_isolation_lnc_id: s(b.cfgLnc ?? 7) } : {}),
      surface_totale_baie: round(surf),
      nb_baie: Number(b.nombre ?? 1),
      enum_type_vitrage_id: vitrage,
      enum_inclinaison_vitrage_id: s(b.inclinaison ?? '3'),
      enum_type_materiaux_menuiserie_id: s(b.menuiserie ?? '5'),
      enum_type_baie_id: s(b.type ?? '4'),
      double_fenetre: b.doubleFenetre ? 1 : 0,
      enum_type_fermeture_id: s(b.fermeture ?? '1'),
      presence_retour_isolation: b.retourIsolation ? 1 : 0,
      largeur_dormant: Number(b.dormant ?? 5),
      enum_type_pose_id: brique ? '4' : s(b.pose ?? '2'),
      enum_orientation_id: ORIENT[b.orientation] ?? '1',
      reference_paroi: s(b.mur),
      masque_lointain_non_homogene_collection: ''
    };
    if (b.joints === true || b.joints === false) de.presence_joint = b.joints ? 1 : 0;
    if (vitrage !== '1' && !brique) {
      de.enum_type_gaz_lame_id = s(b.gaz ?? '1');
      de.vitrage_vir = b.vir ? 1 : 0;
      de.epaisseur_lame = Number(b.lame ?? 16);
    }
    if (b.masqueProche) de.tv_coef_masque_proche_id = Number(b.masqueProche);
    return { donnee_entree: de, donnee_intermediaire: {} };
  });

  const porteItems = portes.map((p) => ({
    donnee_entree: {
      description: p.nom || `Porte ${p._i + 1}`,
      reference: `porte_${p._i}`,
      enum_type_adjacence_id: s(p.adjacence ?? '1'),
      surface_porte: Number(p.surface) * Number(p.nombre ?? 1),
      // U de la porte : valeur forfaitaire selon le type, ou U justifié saisi
      enum_methode_saisie_uporte_id: Number(p.u) > 0 ? '2' : '1',
      ...(Number(p.u) > 0 ? { uporte_saisi: Number(p.u) } : {}),
      enum_type_porte_id: s(p.type ?? '1'),
      nb_porte: Number(p.nombre ?? 1),
      enum_type_pose_id: s(p.pose ?? '2'),
      presence_retour_isolation: p.retourIsolation ? 1 : 0,
      largeur_dormant: Number(p.dormant ?? 5),
      ...(p.joints === true || p.joints === false ? { presence_joint: p.joints ? 1 : 0 } : {})
    },
    donnee_intermediaire: {}
  }));

  // ---- ponts thermiques générés depuis la géométrie
  const pts = [];
  const addPt = (desc, liaison, l, r1, r2, extra = {}) => {
    if (!(l > 0)) return;
    pts.push({
      donnee_entree: {
        description: desc,
        reference_1: r1,
        ...(r2 ? { reference_2: r2 } : {}),
        l: round(l),
        enum_methode_saisie_pont_thermique_id: '1',
        enum_type_liaison_id: liaison,
        ...extra
      },
      donnee_intermediaire: {}
    });
  };
  // Ponts thermiques : tout mur sauf celui qui donne sur un logement chauffé voisin (adjacence 22 : aucune déperdition). Les DPE réels en déclarent aussi sur les murs donnant sur
  // un local non chauffé (garage, cellier, bâtiment non résidentiel, sous-sol…) : liaison plancher bas / mur et menuiseries, à pleine valeur (voir scratch_debug/ponts_par_adjacence.mjs).
  const murExt = (m) => String(m.adjacence ?? '1') !== '22';
  const niveaux = Number(st.niveaux ?? 1);
  for (const m of murs.filter(murExt)) {
    const L = Number(m.longueur);
    const pb = pbItems[m.plancherBas ?? 0];
    const ph = phItems[m.plancherHaut ?? 0];
    // 1 plancher bas / mur ; 3 plancher haut lourd / mur ; 2 plancher intermédiaire / mur
    // Sur les DPE réels (fixtures Open3CL, 50 maisons) : liaison plancher haut / mur déclarée seulement pour un plafond lourd (≈ 60 % contre ≈ 2 %) ;
    // liaison plancher bas / mur déclarée surtout pour un plancher lourd ou sur terre-plein / vide sanitaire (≈ 45-55 % contre 14 %).
    const pbDe = pb?.donnee_entree;
    const ptBas = pbDe && (PB_LOURDS.includes(pbDe.enum_type_plancher_bas_id) || ['3', '5'].includes(pbDe.enum_type_adjacence_id));
    const ptHaut = ph && PH_LOURDS.includes(ph.donnee_entree.enum_type_plancher_haut_id);
    if (ptBas && !m.sansPtBas) addPt(`${m.nom || 'Mur ' + (m._i + 1)} / Plancher bas`, '1', L, `mur_${m._i}`, pb.donnee_entree.reference);
    if (ptHaut && !m.sansPtHaut) addPt(`${m.nom || 'Mur ' + (m._i + 1)} / Plancher haut`, '3', L, `mur_${m._i}`, ph.donnee_entree.reference);
    if (niveaux > 1 && st.plancherIntermediaireLourd) {
      addPt(`${m.nom || 'Mur ' + (m._i + 1)} / Plancher intermédiaire`, '2', L * (niveaux - 1), `mur_${m._i}`, undefined);
    }
  }
  if (st.refendsLongueur > 0) {
    const totalL = murs.filter(murExt).reduce((a, m) => a + Number(m.longueur), 0);
    for (const m of murs.filter(murExt)) {
      addPt(`${m.nom || 'Mur ' + (m._i + 1)} / Refend`, '4', (Number(st.refendsLongueur) * Number(m.longueur)) / totalL, `mur_${m._i}`, undefined);
    }
  }
  for (const b of baies) {
    const m = murs[b.mur];
    if (!m || !murExt(m)) continue;
    const per = 2 * (Number(b.largeur) + Number(b.hauteur)) * Number(b.nombre ?? 1);
    addPt(`${m.nom || 'Mur ' + (m._i + 1)} / ${b.nom || 'Fenêtre ' + (b._i + 1)}`, '5', per, `mur_${m._i}`, `baie_vitree_${b._i}`);
  }
  for (const p of portes) {
    const m = murs[p.mur];
    if (!m || !murExt(m)) continue;
    const per =
      (Number(p.largeur) > 0 && Number(p.hauteur) > 0 ? 2 * (Number(p.largeur) + Number(p.hauteur)) : 2 * (Number(p.surface) / 2.1 + 2.1)) *
      Number(p.nombre ?? 1);
    addPt(`${m.nom || 'Mur ' + (m._i + 1)} / ${p.nom || 'Porte ' + (p._i + 1)}`, '5', per, `mur_${m._i}`, `porte_${p._i}`);
  }
  // Liste saisie par l'utilisateur (T-0060) : elle remplace entièrement les ponts déduits de la géométrie.
  // k vide : valeur forfaitaire de la méthode (retrouvée par le moteur) ; k renseigné : valeur justifiée (méthode de saisie 2).
  if (Array.isArray(st.ponts)) {
    pts.length = 0;
    const refAutre = (a) => {
      const m = /^(pb|ph|baie|porte):(\d+)$/.exec(String(a ?? ''));
      if (!m) return undefined;
      const i = Number(m[2]);
      if (m[1] === 'pb') return pbItems[i]?.donnee_entree.reference;
      if (m[1] === 'ph') return phItems[i]?.donnee_entree.reference;
      if (m[1] === 'baie') return baies[i] ? `baie_vitree_${baies[i]._i}` : undefined;
      return portes[i] ? `porte_${portes[i]._i}` : undefined;
    };
    st.ponts.forEach((p, k) => {
      const m = murs[Number(p.mur)];
      if (!m) return;
      const r2 = refAutre(p.autre);
      const nomMur = m.nom || `Mur ${m._i + 1}`;
      const extra = Number(p.k) > 0 ? { enum_methode_saisie_pont_thermique_id: '2', k_saisi: Number(p.k) } : {};
      addPt(`${nomMur} / ${LIAISON_NOMS[String(p.liaison)] ?? 'Liaison'} ${k + 1}`, String(p.liaison), Number(p.longueur), `mur_${m._i}`, r2, extra);
    });
  }

  // ---- ventilation
  // Dans les DPE réels le drapeau suit le type d'installation (« après 2012 », « à partir de 2013 »), pas l'année de construction de la maison :
  // une VMC récente dans une maison ancienne consomme comme une VMC récente (mesuré sur 400 XML, T-0065).
  const ventilationPost2012 = (type) => (/apr[èe]s 2012|à partir de 2013/i.test(enums.type_ventilation?.[type] ?? '') ? 1 : 0);
  const v = st.ventilation || {};
  const ventilation = [
    {
      donnee_entree: {
        description: 'Ventilation',
        reference: 'vent_0',
        enum_type_ventilation_id: s(v.type ?? '1'),
        plusieurs_facade_exposee: v.plusieursFacades === false ? 0 : 1,
        surface_ventile: sh,
        ventilation_post_2012: ventilationPost2012(v.type),
        ref_produit_ventilation: ''
      },
      donnee_intermediaire: {}
    }
  ];

  // ---- chauffage : une ou plusieurs installations (ex. rez-de-chaussée / étage), chacune avec appoint bois possible
  const chauffages = st.chauffages || (st.chauffage ? [st.chauffage] : []);
  const ch = chauffages[0] || {}; // l'installation principale porte l'éventuelle production d'eau chaude mixte
  const EMISSION_APPOINT = { 4: '21', 5: '21', 6: '21', 7: '21', 11: '20', 3: '22', 9: '23', 10: '23', 13: '23' };
  const rdId = (emission, isole) =>
    tvs.rendement_distribution_ch.find(
      (r) =>
        r.enum_type_emission_distribution_id.split('|').includes(s(emission)) &&
        (r.reseau_distribution_isole === undefined || r.reseau_distribution_isole === '' || Number(r.reseau_distribution_isole) === (isole ? 1 : 0))
    )?.tv_rendement_distribution_ch_id;
  const surfaceChauffeeTotale = chauffages.reduce((a, c) => a + (Number(c.surface) || 0), 0);
  const installationChauffage = chauffages.map((c, idx) => {
    const surf = Number(c.surface) || (chauffages.length === 1 ? sh : Math.max(0, sh - surfaceChauffeeTotale));
    const mixteCh = idx === 0 && !!c.ecsMixte;
    const gen = {
      description: c.description || 'Générateur de chauffage',
      ref_produit_generateur_ch: 'Sans Objet',
      enum_type_generateur_ch_id: s(c.generateur),
      enum_usage_generateur_id: mixteCh ? '3' : '1',
      enum_type_energie_id: s(c.energie),
      position_volume_chauffe: c.horsVolumeChauffe ? 0 : 1,
      presence_ventouse: c.ventouse ? 1 : 0,
      enum_methode_saisie_carac_sys_id: s(Number(c.scop) > 0 ? 6 : (c.carac ?? 1)), // 1 forfaitaire, 2 puissance saisie (plaque), 6 SCOP / COP saisi
      enum_lien_generateur_emetteur_id: '1',
      n_radiateurs_gaz: '',
      priorite_generateur_cascade: ''
    };
    if (mixteCh) gen.reference_generateur_mixte = 'mixte_0';
    const rd = rdId(c.emission ?? '1', c.reseauIsole);
    const emetteur = {
      ...(rd ? { tv_rendement_distribution_ch_id: Number(rd) } : {}),
      description: c.emetteurDescription || '',
      surface_chauffee: surf,
      enum_type_emission_distribution_id: s(c.emission ?? '1'),
      enum_equipement_intermittence_id: s(c.intermittence ?? '1'),
      enum_type_regulation_id: s(c.regulation ?? '2'),
      enum_type_chauffage_id: s(c.typeChauffage ?? '1'),
      enum_temp_distribution_ch_id: s(c.temperature ?? '1'),
      enum_lien_generateur_emetteur_id: '1',
      reseau_distribution_isole: c.reseauIsole ? 1 : 0,
      enum_periode_installation_emetteur_id: s(c.periodeEmetteur ?? '3')
    };
    const gens = [
      {
        donnee_entree: gen,
        donnee_intermediaire: { ...(c.puissance ? { pn: Number(c.puissance) * 1000 } : {}), ...(Number(c.scop) > 0 ? { scop: Number(c.scop) } : {}) }
      }
    ];
    const ems = [{ donnee_entree: emetteur, donnee_intermediaire: {} }];
    // Générateurs secondaires : appoint bois (configuration 3), chauffage électrique de salle de bain (4, 5), relève d'une chaudière ou d'une PAC (6, 8)…
    // lien « same » : le générateur alimente l'émetteur principal (cascade / relève) ; lien « new » : il a son propre émetteur.
    const secondaires = [...(c.appoint ? [{ ...c.appoint, lien: 'new', _appoint: true }] : []), ...(c.secondaires || [])];
    let prochainLien = 2;
    for (const a of secondaires) {
      const nouveau = a.lien !== 'same';
      const lien = nouveau ? String(prochainLien++) : '1';
      gens.push({
        donnee_entree: {
          description: a.description || (a._appoint ? 'Appoint' : 'Générateur secondaire'),
          ref_produit_generateur_ch: 'Sans Objet',
          enum_type_generateur_ch_id: s(a.generateur),
          enum_usage_generateur_id: '1',
          enum_type_energie_id: s(a.energie),
          position_volume_chauffe: a.horsVolumeChauffe ? 0 : 1,
          presence_ventouse: a.ventouse ? 1 : 0,
          enum_methode_saisie_carac_sys_id: s(Number(a.scop) > 0 ? 6 : (a.carac ?? 1)),
          enum_lien_generateur_emetteur_id: lien,
          n_radiateurs_gaz: '',
          priorite_generateur_cascade: ''
        },
        donnee_intermediaire: { ...(a.puissance ? { pn: Number(a.puissance) * 1000 } : {}), ...(Number(a.scop) > 0 ? { scop: Number(a.scop) } : {}) }
      });
      if (!nouveau) continue;
      const emAp = s(a.emission ?? (a._appoint ? EMISSION_APPOINT[Number(a.energie)] : undefined) ?? '21');
      const rdA = rdId(emAp, a.reseauIsole);
      ems.push({
        donnee_entree: {
          ...(rdA ? { tv_rendement_distribution_ch_id: Number(rdA) } : {}),
          description: a.emetteurDescription || (a._appoint ? 'Emetteur appoint' : ''),
          surface_chauffee: Number(a.surface) || surf,
          enum_type_emission_distribution_id: emAp,
          enum_equipement_intermittence_id: s(a.intermittence ?? '1'),
          enum_type_regulation_id: s(a.regulation ?? '2'),
          enum_type_chauffage_id: s(a.typeChauffage ?? '1'),
          enum_temp_distribution_ch_id: s(a.temperature ?? '1'),
          enum_lien_generateur_emetteur_id: lien,
          reseau_distribution_isole: a.reseauIsole ? 1 : 0,
          enum_periode_installation_emetteur_id: s(a.periodeEmetteur ?? '3')
        },
        donnee_intermediaire: {}
      });
    }
    const cfg = s(c.cfg ?? (c.appoint ? 3 : 1));
    return {
      donnee_entree: {
        description: c.description || 'Installation de chauffage',
        surface_chauffee: surf,
        nombre_niveau_installation_ch: niveaux,
        enum_cfg_installation_ch_id: cfg,
        enum_type_installation_id: '1',
        enum_methode_calcul_conso_id: '1'
      },
      donnee_intermediaire: {},
      emetteur_chauffage_collection: { emetteur_chauffage: ems },
      generateur_chauffage_collection: { generateur_chauffage: gens }
    };
  });

  // ---- eau chaude : une ou plusieurs installations (ex. un ballon par partie de la maison) ; seule la première peut être mixte avec le chauffage
  const ecsListe = Array.isArray(st.ecs) && st.ecs.length ? st.ecs : [Array.isArray(st.ecs) ? {} : st.ecs || {}];
  const surfaceEcsTotale = ecsListe.reduce((a, x) => a + (Number(x.surface) || 0), 0);
  const installationEcs = ecsListe.map((e, idx) => {
    const mixte = idx === 0 && !!ch.ecsMixte;
    const surf = Number(e.surface) || (ecsListe.length === 1 ? sh : Math.max(0, sh - surfaceEcsTotale));
    const genEcs = {
      description: e.description || 'Production eau chaude',
      ref_produit_generateur_ecs: '',
      enum_type_generateur_ecs_id: s(mixte ? (ch.generateurEcs ?? e.generateur) : e.generateur),
      enum_usage_generateur_id: mixte ? '3' : '2',
      enum_type_energie_id: s(mixte ? ch.energie : e.energie),
      enum_methode_saisie_carac_sys_id: s(Number(e.cop) > 0 ? 6 : (e.carac ?? 1)),
      enum_type_stockage_ecs_id: s(e.stockage ?? '1'),
      position_volume_chauffe: e.horsVolumeChauffe ? 0 : 1,
      volume_stockage: Number(e.volume ?? 0),
      presence_ventouse: e.ventouse ? 1 : 0
    };
    if (mixte) genEcs.reference_generateur_mixte = 'mixte_0';
    const pn = mixte ? ch.puissance : e.puissance;
    return {
      donnee_entree: {
        description: ecsListe.length > 1 ? `Installation ECS ${idx + 1}` : 'Installation ECS',
        enum_cfg_installation_ecs_id: '1',
        enum_type_installation_id: '1',
        enum_methode_calcul_conso_id: '1',
        surface_habitable: surf,
        nombre_logement: 1,
        nombre_niveau_installation_ecs: niveaux,
        enum_bouclage_reseau_ecs_id: '1',
        ...(e.piecesNonContigues && !e.horsVolumeChauffe ? { tv_rendement_distribution_ecs_id: 2 } : {})
      },
      donnee_intermediaire: {},
      generateur_ecs_collection: {
        generateur_ecs: [
          { donnee_entree: genEcs, donnee_intermediaire: { ...(pn ? { pn: Number(pn) * 1000 } : {}), ...(Number(e.cop) > 0 ? { cop: Number(e.cop) } : {}) } }
        ]
      }
    };
  });

  // ---- espace tampon solarisé (véranda, loggia fermée) : { cfgLnc (6 à 11), baies: [{ orientation, inclinaison, surface, nombre }], menuiserie, vitrage, vir | coefTransparence, bver }
  // Le moteur attend le coefficient de transparence T et le coefficient de réduction des déperditions bver en données intermédiaires : on les lit dans les tables.
  const etsItems = (st.ets || []).map((e, i) => {
    const di = {};
    coefB(di, { enum_type_adjacence_id: '10', enum_cfg_isolation_lnc_id: s(e.cfgLnc ?? 7) }, {}, s(zone));
    const ligneT = tvs.coef_transparence_ets.find(
      (r) =>
        r.enum_type_materiaux_menuiserie_id.split('|').includes(s(e.menuiserie ?? 5)) &&
        (r.enum_type_vitrage_id ?? '').split('|').includes(s(e.vitrage ?? 2)) &&
        Number(r.vitrage_vir) === (e.vir ? 1 : 0)
    );
    return {
      donnee_entree: { description: e.description || `Véranda ${i + 1}`, enum_cfg_isolation_lnc_id: s(e.cfgLnc ?? 7) },
      donnee_intermediaire: { coef_transparence_ets: Number(e.coefTransparence ?? ligneT?.coef_transparence_ets ?? 0.5), bver: Number(e.bver ?? di.b) },
      baie_ets_collection: {
        baie_ets: (e.baies || []).map((v, k) => ({
          donnee_entree: {
            description: v.description || `Baie ${k + 1}`,
            enum_orientation_id: ORIENT[v.orientation] ?? s(v.orientation ?? 1),
            enum_inclinaison_vitrage_id: s(v.inclinaison ?? 3),
            surface_totale_baie: Number(v.surface),
            nb_baie: Number(v.nombre ?? 1)
          }
        }))
      }
    };
  });

  // ---- production d'électricité photovoltaïque : pans { modules | surface, orientation (1 est … 5 ouest), inclinaison (1 ≤ 15° … 4 > 75°) }
  const pans = (st.pv || []).filter((p) => Number(p.modules) > 0 || Number(p.surface) > 0);
  const productionEnr = pans.length
    ? {
        donnee_entree: { description: 'ENR Photovoltaique', reference: 'ENR', presence_production_pv: 1, enum_type_enr_id: 1 },
        donnee_intermediaire: {},
        panneaux_pv_collection: {
          panneaux_pv: pans.map((p) => ({
            ...(Number(p.modules) > 0 ? { nombre_module: Number(p.modules) } : {}),
            surface_totale_capteurs: Number(p.modules) > 0 ? round(1.6 * Number(p.modules)) : Number(p.surface),
            enum_orientation_pv_id: Number(p.orientation ?? 3),
            enum_inclinaison_pv_id: Number(p.inclinaison ?? 2)
          }))
        }
      }
    : undefined;

  // ---- climatisation : systèmes { generateur (enum_type_generateur_fr_id), periode (1 avant 2008, 2 de 2008 à 2014, 3 depuis 2015), surface (m² refroidis), energie }
  const climatisations = (st.clim || [])
    .filter((c) => Number(c.surface) > 0)
    .map((c, i) => ({
      donnee_entree: {
        description: c.description || `Climatisation ${i + 1}`,
        reference: `clim_${i}`,
        enum_type_generateur_fr_id: s(c.generateur),
        enum_periode_installation_fr_id: s(c.periode ?? 3),
        enum_type_energie_id: s(c.energie ?? 1),
        enum_methode_saisie_carac_sys_id: '1',
        surface_clim: Number(c.surface)
      },
      donnee_intermediaire: {}
    }));

  // ---- inertie (le moteur la recalcule ; ces drapeaux servent de valeur initiale)
  const dpe = {
    administratif: {
      enum_modele_dpe_id: '1',
      date_etablissement_dpe: st.date || dateLocale(),
      enum_version_id: '2.5'
    },
    logement: {
      meteo: {
        enum_zone_climatique_id: s(zone),
        enum_classe_altitude_id: s(st.altitude ?? '1'),
        batiment_materiaux_anciens: pc === '1' && murs.some((m) => MATERIAUX_ANCIENS.includes(s(m.materiau))) ? 1 : 0
      },
      caracteristique_generale: {
        annee_construction: Number.isFinite(annee) ? annee : '',
        enum_periode_construction_id: pc,
        enum_methode_application_dpe_log_id: '1',
        surface_habitable_logement: sh,
        nombre_niveau_logement: niveaux,
        hsp: Number(st.hsp ?? 2.5),
        nombre_appartement: '',
        nombre_niveau_immeuble: ''
      },
      enveloppe: {
        inertie: { inertie_plancher_bas_lourd: 0, inertie_plancher_haut_lourd: 0, inertie_paroi_verticale_lourd: 0, enum_classe_inertie_id: '3' },
        mur_collection: { mur: murItems },
        plancher_bas_collection: { plancher_bas: pbItems },
        plancher_haut_collection: { plancher_haut: phItems },
        baie_vitree_collection: { baie_vitree: bvItems },
        porte_collection: { porte: porteItems },
        pont_thermique_collection: { pont_thermique: pts },
        ets_collection: { ets: etsItems }
      },
      ventilation_collection: { ventilation },
      climatisation_collection: climatisations.length ? { climatisation: climatisations } : '',
      installation_chauffage_collection: { installation_chauffage: installationChauffage },
      installation_ecs_collection: { installation_ecs: installationEcs },
      ...(productionEnr ? { production_elec_enr: productionEnr } : {})
    }
  };
  return dpe;
}

export function round(x) {
  return Math.round(x * 1000) / 1000;
}
