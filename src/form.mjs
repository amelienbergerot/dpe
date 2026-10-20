// Logique du formulaire (sans DOM) : catalogues de générateurs, état par défaut, conversion état formulaire -> état moteur, validation.
// Extrait de app/app.html (T-0015) pour être testable ; l'interface n'en garde que le rendu et les événements.
import { validerPonts } from './ponts.mjs';
import { zoneFromCode, altitudesPossibles, ZONE_LABEL } from './zones.mjs';
import { DEFAULT_SIMPLE, applySimple, validateSimple } from './simple.mjs';

/*
 * Familles de générateurs de chauffage (FAM) et de production d'eau chaude (ECS_FAM).
 * Source des identifiants : `enums.type_generateur_ch` et `enums.type_generateur_ecs` du moteur (@open3cl/engine/enums.js) ; `test/catalogues.test.mjs` contrôle
 * que chaque id existe, a le bon libellé pour sa famille et que la correspondance chauffage -> ECS désigne bien le même matériel.
 *   k    : clé interne de la famille            e    : énergie (enums.type_energie : 1 électricité, 2 gaz, 3 fioul, 4 bois bûches, 5 granulés, 6 plaquettes, 8 réseau de chaleur, 9 GPL, 11 charbon, 13 GPL en poêle)
 *   em   : type d'émetteurs proposé (eau, joule, aa = air/air, air, gazrad, poele)         ids : générateurs de chauffage, du plus ancien au plus récent (ex. gaz : 85 « chaudière gaz classique avant 1981 » … 97 « à condensation après 2015 »)
 *   off  : décalage vers l'id ECS du **même appareil** quand il produit aussi l'eau chaude (id ECS = id chauffage + off) : les chaudières à combustion sont numérotées dans le même ordre
 *          dans les deux listes, avec un décalage propre à chaque bloc (gaz 85-97 -> 45-57 ; fioul 75-84 -> 35-44 ; bois bûches 55-61 -> 15-21 ; plaquettes 62-68 -> 22-28 ; granulés 69-74 -> 29-34 : off −40 ;
 *          charbon 120-126 -> 85-91 : off −35 ; GPL 127-139 -> 92-104 : off −35)
 *   ecs  : correspondance explicite quand il n'y a pas de décalage régulier (chaudière électrique 106 -> 118 ; poêles bouilleurs 48-49 -> 13-14 et 140-141 -> 115-116 ; réseau de chaleur 107-108 -> 72-73)
 *   comb : chaudière à combustion (eau chaude mixte proposée, ventouse possible)
 */
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const gen = (a, b) => range(a, b);
const FAM = [
  { k: 'gaz', nom: 'Chaudière gaz naturel', e: 2, em: 'eau', ids: gen(85, 97), off: -40, comb: true },
  { k: 'fioul', nom: 'Chaudière fioul', e: 3, em: 'eau', ids: gen(75, 84), off: -40, comb: true },
  { k: 'gpl', nom: 'Chaudière propane / butane', e: 9, em: 'eau', ids: gen(127, 139), off: -35, comb: true },
  { k: 'buche', nom: 'Chaudière bois bûches', e: 4, em: 'eau', ids: gen(55, 61), off: -40, comb: true },
  { k: 'granule', nom: 'Chaudière bois granulés', e: 5, em: 'eau', ids: gen(69, 74), off: -40, comb: true },
  { k: 'plaq', nom: 'Chaudière bois plaquettes', e: 6, em: 'eau', ids: gen(62, 68), off: -40, comb: true },
  { k: 'charbon', nom: 'Chaudière charbon', e: 11, em: 'eau', ids: gen(120, 126), off: -35, comb: true },
  { k: 'celec', nom: 'Chaudière électrique', e: 1, em: 'eau', ids: [106], ecs: { 106: 118 } },
  { k: 'pacae', nom: 'Pompe à chaleur air/eau', e: 1, em: 'eau', ids: gen(4, 7) },
  { k: 'pacee', nom: 'Pompe à chaleur eau/eau', e: 1, em: 'eau', ids: gen(8, 11) },
  { k: 'pacgeo', nom: 'Pompe à chaleur géothermique', e: 1, em: 'eau', ids: gen(16, 19) },
  { k: 'pacglyc', nom: 'Pompe à chaleur eau glycolée/eau (sondes)', e: 1, em: 'eau', ids: gen(12, 15) },
  { k: 'pacaa', nom: 'Pompe à chaleur air/air (split)', e: 1, em: 'aa', ids: gen(1, 3) },
  { k: 'joule', nom: 'Chauffage électrique direct (effet Joule)', e: 1, em: 'joule' },
  { k: 'airchaud', nom: 'Générateur d’air chaud à gaz (air soufflé)', e: 2, em: 'air', ids: gen(50, 52), emission: 5, comb: true },
  { k: 'radgaz', nom: 'Radiateurs à gaz indépendants', e: 2, em: 'gazrad', ids: [53, 54], emission: 19 },
  { k: 'poele', nom: 'Poêle, insert ou foyer bois (chauffage principal)', e: 4, em: 'poele', ids: [...gen(20, 43)] },
  { k: 'poeleg', nom: 'Poêle à granulés (chauffage principal)', e: 5, em: 'poele', ids: gen(44, 46) },
  { k: 'bouilleurb', nom: 'Poêle bouilleur bûches (alimente des radiateurs)', e: 4, em: 'eau', ids: [48, 49], ecs: { 48: 13, 49: 14 } },
  { k: 'bouilleurg', nom: 'Poêle bouilleur granulés (alimente des radiateurs)', e: 5, em: 'eau', ids: [140, 141], ecs: { 140: 115, 141: 116 } },
  { k: 'poelef', nom: 'Poêle fioul', e: 3, em: 'poele', ids: [47] },
  { k: 'poelegpl', nom: 'Poêle gaz de pétrole liquéfié (GPL)', e: 13, em: 'poele', ids: [47] },
  { k: 'poelec', nom: 'Poêle charbon', e: 11, em: 'poele', ids: [47] },
  { k: 'reseau', nom: 'Réseau de chaleur', e: 8, em: 'eau', ids: [107, 108], ecs: { 107: 72, 108: 73 } }
];
const JOULE = [
  { l: 'Convecteurs électriques', g: 98, em: 1 },
  { l: 'Panneaux rayonnants', g: 99, em: 2 },
  { l: 'Radiateurs électriques (NF, à inertie)', g: 100, em: 3 },
  { l: 'Autres émetteurs à effet Joule (anciens)', g: 101, em: 4 },
  { l: 'Plafond rayonnant électrique', g: 102, em: 6 },
  { l: 'Plancher rayonnant électrique', g: 102, em: 8 },
  { l: 'Radiateurs à accumulation', g: 104, em: 10 },
  { l: 'Plafond rayonnant électrique sans régulation', g: 103, em: 7 },
  { l: 'Plancher rayonnant électrique sans régulation', g: 103, em: 9 },
  { l: 'Convecteurs bi-jonction', g: 105, em: 40 }
];
const EAU_EM = [
  { l: 'Radiateurs bitube avec robinets thermostatiques', b: 39, h: 38, reg: 2 },
  { l: 'Radiateurs bitube sans robinets thermostatiques', b: 35, h: 34, reg: 1 },
  { l: 'Radiateurs monotube avec robinets thermostatiques', b: 31, h: 30, reg: 2 },
  { l: 'Radiateurs monotube sans robinets thermostatiques', b: 27, h: 26, reg: 1 },
  { l: 'Plancher chauffant à eau', b: 14, h: 13, reg: 2 },
  { l: 'Ventilo-convecteurs', b: 49, h: 48, reg: 2 }
];
// Production d'eau chaude seule : ids de `enums.type_generateur_ecs`, dans l'ordre d'affichage ; stock : type de stockage (3 = ballon, 1 = instantané), vol : volume par défaut du ballon (L).
// Électricité : ballon vertical 69 (autres ou inconnu), 70 (catégorie B), 71 (catégorie C), 68 horizontal ; 117 instantané ; CET 6/5/4 (air extérieur après 2014, 2010-2014, avant 2010),
// 9/8/7 (air extrait), 3/2/1 (air ambiant) ; PAC double service 12/11/10 (après 2014, 2010-2014, avant 2010). Gaz : instantané 63-67, accumulation 58-62 ; GPL : instantané 110-114, accumulation 105-109.
const ECS_FAM = [
  { k: 'ballon', nom: 'Ballon électrique', e: 1, ids: [69, 70, 71, 68], stock: 3, vol: 200 },
  { k: 'instant', nom: 'Chauffe-eau électrique instantané', e: 1, ids: [117], stock: 1, vol: 0 },
  { k: 'cet', nom: 'Chauffe-eau thermodynamique', e: 1, ids: [6, 5, 4, 9, 8, 7, 3, 2, 1], stock: 3, vol: 200 },
  { k: 'pacds', nom: 'PAC double service (chauffage + eau chaude)', e: 1, ids: [12, 11, 10], stock: 3, vol: 200 },
  { k: 'gazi', nom: 'Chauffe-eau gaz instantané', e: 2, ids: gen(63, 67), stock: 1, vol: 0 },
  { k: 'gaza', nom: 'Chauffe-eau gaz à accumulation', e: 2, ids: gen(58, 62), stock: 3, vol: 150 },
  { k: 'gpli', nom: 'Chauffe-eau propane / butane instantané', e: 9, ids: gen(110, 114), stock: 1, vol: 0 },
  { k: 'gpla', nom: 'Chauffe-eau propane / butane à accumulation', e: 9, ids: gen(105, 109), stock: 3, vol: 150 }
];
const famCh = (k) => FAM.find((f) => f.k === k);
const famEcs = (k) => ECS_FAM.find((f) => f.k === k);
// identifiant ECS du même appareil que le générateur de chauffage `id` (voir la légende de FAM), ou null s'il ne produit pas d'eau chaude
const ecsIdFor = (f, id) => (f.ecs ? f.ecs[id] : f.off != null ? id + f.off : null);
// appareils d'appoint bois proposés (enums.type_generateur_ch) : cuisinières, foyers, inserts et poêles à bûches (20-43) puis poêles à granulés (44-46) ; énergie bûches (4) sous 44, granulés (5) à partir de 44
export const APPOINT_IDS = [22, 26, 30, 34, 38, 42, 21, 25, 29, 33, 37, 41, 23, 27, 31, 35, 39, 43, 20, 24, 28, 32, 36, 40, 44, 45, 46];
export { FAM, JOULE, EAU_EM, ECS_FAM, famCh, famEcs, ecsIdFor };

/* ---------- état par défaut ---------- */
export const mkMur = (nom, orientation, longueur, hauteur) => ({
  nom,
  orientation,
  longueur,
  hauteur,
  faitage: '',
  opaque: '',
  adjacence: 1,
  materiau: 12,
  epaisseur: 20,
  doublage: 3,
  enduit: false,
  iso: { mode: 'epaisseur', type: 3, epaisseur: 6, resistance: 2, periode: 3, u: 0.5 },
  pb: 0,
  ph: 0
});
export const SAMPLE = () => ({
  cp: '35000',
  alt: 1,
  annee: 1975,
  sh: 100,
  niveaux: 2,
  hsp: 2.5,
  interLourd: false,
  refends: '',
  ponts: null, // null : ponts déduits de la géométrie ; liste : ponts saisis (voir ponts.mjs)
  murs: [mkMur('Façade sud', 'sud', 10, 5), mkMur('Façade nord', 'nord', 10, 5), mkMur('Pignon est', 'est', 5, 5), mkMur('Pignon ouest', 'ouest', 5, 5)],
  pbs: [
    {
      nom: 'Dalle sur terre-plein',
      adj: 5,
      surface: 50,
      perimetre: 30,
      type: 9,
      iso: { mode: 'construction', type: 3, epaisseur: 5, resistance: 1.5, periode: 3, u: 0.5 }
    }
  ],
  phs: [{ nom: 'Combles perdus', adj: 11, surface: 50, type: 4, iso: { mode: 'epaisseur', type: 3, epaisseur: 20, resistance: 5, periode: 3, u: 0.5 } }],
  baies: [
    {
      nom: 'Fenêtres sud',
      mur: 0,
      largeur: 1.2,
      hauteur: 1.2,
      nombre: 4,
      vitrage: 2,
      menuiserie: 5,
      type: 4,
      fermeture: 4,
      pose: 2,
      gaz: 1,
      lame: 16,
      vir: false,
      joints: 'oui'
    },
    {
      nom: 'Fenêtres nord',
      mur: 1,
      largeur: 1,
      hauteur: 1.2,
      nombre: 2,
      vitrage: 2,
      menuiserie: 5,
      type: 4,
      fermeture: 4,
      pose: 2,
      gaz: 1,
      lame: 16,
      vir: false,
      joints: 'oui'
    },
    {
      nom: 'Fenêtre est',
      mur: 2,
      largeur: 0.8,
      hauteur: 1.2,
      nombre: 1,
      vitrage: 2,
      menuiserie: 5,
      type: 4,
      fermeture: 4,
      pose: 2,
      gaz: 1,
      lame: 16,
      vir: false,
      joints: 'oui'
    },
    {
      nom: 'Fenêtre ouest',
      mur: 3,
      largeur: 0.8,
      hauteur: 1.2,
      nombre: 1,
      vitrage: 2,
      menuiserie: 5,
      type: 4,
      fermeture: 4,
      pose: 2,
      gaz: 1,
      lame: 16,
      vir: false,
      joints: 'oui'
    }
  ],
  portes: [{ nom: 'Porte d’entrée', mur: 1, surface: 2, nombre: 1, type: 1, pose: 2, joints: 'oui', u: '' }],
  vent: { type: 1, traversant: true },
  ch: [
    {
      fam: 'gaz',
      modele: 88,
      surface: '',
      emIdx: 0,
      haute: false,
      reg: true,
      interm: 3,
      per: 3,
      puissance: '',
      scop: '',
      ventouse: false,
      hors: false,
      appoint: { on: false, gen: 34 },
      sdb: { on: false, modele: 1, surface: 5 },
      releve: { on: false, fam: 'gaz', modele: 93 },
      ecsMixte: true
    }
  ],
  ecs: { fam: 'ballon', modele: 69, volume: 200, cop: '', pieces: false, hors: false },
  mode: 'avance',
  simple: DEFAULT_SIMPLE(),
  incertitudes: {},
  pv: { on: false, modules: 10, orientation: 3, inclinaison: 2 },
  ecsExtra: [],
  clim: { on: false, type: 'airair', periode: 3, surface: '' },
  veranda: { on: false, isole: true, orientation: 'sud', surface: 12, menuiserie: 5, vitrage: 2, vir: false }
});
/** Production d'eau chaude supplémentaire (autre partie de la maison). */
/** Climatisation : identifiants moteur selon le type (PAC air/air 1-3, air/eau 4-7) et la période d'installation (1 avant 2008, 2 de 2008 à 2014, 3 depuis 2015). */
export const CLIM_TYPES = [
  ['airair', 'Pompe à chaleur air/air réversible (split, gainable)'],
  ['aireau', 'Pompe à chaleur air/eau réversible']
];
export const climGenerateur = (type, periode) =>
  type === 'aireau' ? [4, 5, 6, 7][Math.min(3, Math.max(0, +periode - 1))] : [1, 2, 3][Math.min(2, Math.max(0, +periode - 1))];
// type d'émission d'un poêle selon son combustible (bois 21, charbon 20, fioul 22, GPL 23)
const EMISSION_POELE = { 11: 20, 3: 22, 13: 23, 9: 23, 10: 23 };
/** Configuration d'isolation d'une véranda ou loggia fermée (enum_cfg_isolation_lnc_id 6 à 11) : logement isolé ou non × orientation de la véranda. */
export const VERANDA_ORIENTATIONS = [
  ['sud', 'Sud'],
  ['nord', 'Nord'],
  ['estouest', 'Est ou ouest']
];
export const cfgVeranda = (v) => (v.isole ? 6 : 9) + ({ nord: 0, sud: 1, estouest: 2 }[v.orientation] ?? 1);
export const BOIS_PRINCIPAL = ['poele', 'poeleg'];
export const PAC_EAU = ['pacae', 'pacee', 'pacgeo'];
export const FAM_RELEVE = ['gaz', 'fioul', 'gpl'];
export const mkEcsExtra = () => ({ fam: 'ballon', modele: 69, volume: 200, cop: '', surface: '', pieces: false, hors: false });
const FAM_ECS_PAC = ['cet', 'pacds'];
export const MAX_ECS_EXTRA = 2;
/** Nombre maximal d'installations de chauffage (autres parties de la maison) proposées par l'interface, et acceptées à l'import. */
export const MAX_INSTALLATIONS_CHAUFFAGE = 3;
/** État du premier chargement et de la réinitialisation : maison d'exemple en mode simple. */
export const defaultState = () => applySimple({ ...SAMPLE(), mode: 'simple' });

/* ---------- conversion vers le moteur ---------- */
/** Hauteur effective d'un mur : pour un pignon (hauteur au faîtage supérieure à la hauteur du mur), hauteur + moitié du triangle, ce qui donne la bonne surface. */
export const hauteurMur = (m) => {
  const h = +m.hauteur || 0,
    f = +m.faitage;
  return f > h && h > 0 ? h + (f - h) / 2 : h;
};
export const lncCfg = (iso) => (iso && iso.mode !== 'aucune' ? '4' : '2');
export function isoOut(i) {
  switch (i.mode) {
    case 'aucune':
      return { methode: 'aucune' };
    case 'epaisseur':
      return { type: String(i.type), methode: 'epaisseur', epaisseur: +i.epaisseur || 0 };
    case 'resistance':
      return { type: String(i.type), methode: 'resistance', resistance: +i.resistance || 0 };
    case 'periode':
      return { type: String(i.type), methode: 'periode', periode: String(i.periode) };
    case 'u':
      return { type: String(i.type), methode: 'u', u: +i.u || 0 };
    case 'inconnue':
      return { type: '9', methode: 'inconnue' };
    default:
      return { type: '1', methode: 'construction' };
  }
}
export const jn = (j) => (j === 'oui' ? true : false);
export function toEngine(S) {
  const st = { codePostal: S.cp, altitude: String(S.alt), anneeConstruction: +S.annee, surfaceHabitable: +S.sh, niveaux: +S.niveaux || 1, hsp: +S.hsp || 2.5 };
  // liaisons internes : plancher intermédiaire lourd (dalle béton, entrevous) et refends (murs porteurs intérieurs) -> ponts thermiques
  if (S.interLourd && st.niveaux > 1) st.plancherIntermediaireLourd = true;
  if (+S.refends > 0) st.refendsLongueur = +S.refends;
  if (Array.isArray(S.ponts))
    st.ponts = S.ponts.map((p) => ({ liaison: String(p.liaison), mur: +p.mur, autre: p.autre ?? '', longueur: +p.longueur, k: +p.k > 0 ? +p.k : undefined }));
  st.murs = S.murs.map((m) => ({
    nom: m.nom,
    orientation: m.orientation,
    longueur: +m.longueur,
    hauteur: hauteurMur(m),
    // surface opaque relevée (facultative) : remplace « surface brute − ouvertures » (murs irréguliers, ouvertures non décrites une à une)
    surfaceOpaque: +m.opaque > 0 ? +m.opaque : undefined,
    adjacence: String(m.adjacence),
    cfgLnc: +m.adjacence === 10 ? String(cfgVeranda(S.veranda)) : lncCfg(m.iso),
    materiau: String(m.materiau),
    epaisseur: +m.epaisseur || undefined,
    doublage: String(m.doublage),
    enduit: !!m.enduit,
    isolation: isoOut(m.iso),
    plancherBas: Math.min(+m.pb || 0, S.pbs.length - 1),
    plancherHaut: Math.min(+m.ph || 0, S.phs.length - 1)
  }));
  st.planchersBas = S.pbs.map((p) => ({
    nom: p.nom,
    adjacence: String(p.adj),
    surface: +p.surface,
    perimetre: +p.perimetre || 0,
    type: String(p.type),
    cfgLnc: lncCfg(p.iso),
    isolation: isoOut(p.iso)
  }));
  st.planchersHauts = S.phs.map((p) => {
    const comble = [11, 12, 13].includes(+p.adj);
    return {
      nom: p.nom,
      adjacence: String(p.adj),
      surface: +p.surface,
      surfaceAiu: +p.surface,
      surfaceAue: comble ? +p.surface * 1.15 : +p.surface,
      type: String(p.type),
      cfgLnc: lncCfg(p.iso),
      isolation: isoOut(p.iso)
    };
  });
  st.baies = S.baies.map((b) => ({
    nom: b.nom,
    mur: +b.mur,
    orientation: S.murs[+b.mur]?.orientation || 'sud',
    largeur: +b.largeur,
    hauteur: +b.hauteur,
    nombre: +b.nombre || 1,
    vitrage: String(b.vitrage),
    menuiserie: String(b.menuiserie),
    type: String(b.type),
    fermeture: String(b.fermeture),
    pose: String(b.pose),
    gaz: String(b.gaz),
    lame: +b.lame || 16,
    vir: !!b.vir,
    joints: jn(b.joints),
    ...(+S.murs[+b.mur]?.adjacence === 10 ? { adjacence: '10', cfgLnc: String(cfgVeranda(S.veranda)) } : {})
  }));
  st.portes = S.portes.map((p) => ({
    nom: p.nom,
    mur: +p.mur,
    surface: +p.surface,
    nombre: +p.nombre || 1,
    type: String(p.type),
    pose: String(p.pose),
    joints: jn(p.joints),
    u: +p.u || undefined
  }));
  st.ventilation = { type: String(S.vent.type), plusieursFacades: !!S.vent.traversant };
  st.chauffages = S.ch.map((c, i) => {
    const f = famCh(c.fam);
    const o = {
      surface: +c.surface || undefined,
      energie: f.e,
      intermittence: +c.interm || 1,
      periodeEmetteur: +c.per || 3,
      puissance: +c.puissance || undefined,
      scop: f.k.startsWith('pac') && +c.scop > 0 ? +c.scop : undefined,
      ventouse: !!c.ventouse,
      horsVolumeChauffe: !!c.hors
    };
    if (f.em === 'joule') {
      const j = JOULE[+c.modele] || JOULE[0];
      o.generateur = j.g;
      o.emission = j.em;
      o.typeChauffage = 1;
      o.temperature = 1;
      o.regulation = c.reg === false ? 1 : 2;
    } else if (f.em === 'eau') {
      const e = EAU_EM[+c.emIdx] || EAU_EM[0];
      o.generateur = +c.modele;
      o.emission = c.haute ? e.h : e.b;
      o.typeChauffage = 2;
      o.temperature = c.haute ? 4 : 3;
      o.regulation = e.reg;
    } else if (f.em === 'aa') {
      o.generateur = +c.modele;
      o.emission = 42;
      o.typeChauffage = 1;
      o.temperature = 1;
      o.regulation = 2;
    } else {
      o.generateur = +c.modele;
      o.emission = f.emission ?? EMISSION_POELE[f.e] ?? 21;
      o.typeChauffage = 1;
      o.temperature = 1;
      o.regulation = 2;
    }
    const ecsId = ecsIdFor(f, +c.modele);
    if (i === 0 && f.em !== 'joule' && ecsId != null && c.ecsMixte) {
      o.ecsMixte = true;
      o.generateurEcs = ecsId;
    }
    if (c.appoint.on) {
      const g = +c.appoint.gen;
      o.appoint = { generateur: g, energie: g >= 44 ? 5 : 4, emission: 21, regulation: 2 };
    }
    // générateurs complémentaires : chauffage électrique de salle de bain (configurations 4 et 5), chaudière en relève d'une pompe à chaleur (8 et 9)
    const secondaires = [];
    let cfg = o.appoint ? 3 : 1;
    if (c.sdb && c.sdb.on && (o.appoint || BOIS_PRINCIPAL.includes(f.k))) {
      const j = JOULE[+c.sdb.modele] || JOULE[0];
      secondaires.push({
        lien: 'new',
        generateur: j.g,
        energie: 1,
        emission: j.em,
        typeChauffage: 1,
        temperature: 1,
        regulation: 2,
        surface: +c.sdb.surface || 5
      });
      cfg = o.appoint ? 5 : 4;
    }
    if (c.releve && c.releve.on && PAC_EAU.includes(f.k)) {
      const r = famCh(c.releve.fam) || FAM[0];
      secondaires.push({ lien: 'same', generateur: +c.releve.modele, energie: r.e });
      cfg = o.appoint ? 9 : 8;
    }
    if (secondaires.length) {
      o.secondaires = secondaires;
      o.cfg = cfg;
    }
    return o;
  });
  const mixte = !!st.chauffages[0].ecsMixte;
  const e = S.ecs,
    ef = famEcs(e.fam);
  st.ecs = mixte
    ? {}
    : {
        generateur: +e.modele,
        energie: ef.e,
        stockage: ef.stock,
        volume: ef.stock === 3 ? +e.volume || ef.vol : 0,
        cop: FAM_ECS_PAC.includes(ef.k) && +e.cop > 0 ? +e.cop : undefined,
        piecesNonContigues: !!e.pieces,
        horsVolumeChauffe: !!e.hors
      };
  const extras = (S.ecsExtra || []).map((x) => {
    const f = famEcs(x.fam) || ECS_FAM[0];
    return {
      surface: +x.surface || undefined,
      generateur: +x.modele,
      energie: f.e,
      stockage: f.stock,
      volume: f.stock === 3 ? +x.volume || f.vol : 0,
      cop: FAM_ECS_PAC.includes(f.k) && +x.cop > 0 ? +x.cop : undefined,
      piecesNonContigues: !!x.pieces,
      horsVolumeChauffe: !!x.hors
    };
  });
  if (extras.length) st.ecs = [st.ecs, ...extras];
  if (S.clim && S.clim.on)
    st.clim = [
      {
        generateur: climGenerateur(S.clim.type, S.clim.periode),
        periode: Math.min(3, Math.max(1, +S.clim.periode || 3)),
        surface: +S.clim.surface || +S.sh,
        energie: 1
      }
    ];
  if (S.veranda && S.veranda.on)
    st.ets = [
      {
        cfgLnc: cfgVeranda(S.veranda),
        menuiserie: +S.veranda.menuiserie,
        vitrage: +S.veranda.vitrage,
        vir: !!S.veranda.vir,
        baies: [
          { orientation: { nord: 'nord', sud: 'sud', estouest: 'est' }[S.veranda.orientation] ?? 'sud', inclinaison: 3, surface: +S.veranda.surface, nombre: 1 }
        ]
      }
    ];
  if (S.pv && S.pv.on) st.pv = [{ modules: +S.pv.modules, orientation: +S.pv.orientation, inclinaison: +S.pv.inclinaison }];
  return st;
}

/* ---------- validation ---------- */
/** Bornes de plausibilité des saisies : une valeur hors bornes est refusée avec un message, jamais calculée. */
export const BORNES = {
  surface: [5, 5000],
  annee: [1000, 2100],
  niveaux: [1, 10],
  hsp: [1.5, 6],
  longueurMur: [0, 200],
  hauteurMur: [0, 30],
  ouverture: [0, 10],
  nombreBaies: [1, 100],
  nombrePortes: [1, 20],
  surfacePorte: [0.5, 10],
  surfaceParoi: [0, 5000]
};
function bornes(S) {
  const dans = (v, [min, max], strict) => Number.isFinite(+v) && (strict ? +v > min : +v >= min) && +v <= max;
  const entier = (v, [min, max]) => Number.isInteger(+v) && +v >= min && +v <= max;
  if (!dans(S.sh, BORNES.surface)) return `La surface habitable doit être comprise entre ${BORNES.surface[0]} et 5 000 m².`;
  if (!dans(S.annee, BORNES.annee)) return `L’année de construction doit être comprise entre ${BORNES.annee[0]} et ${BORNES.annee[1]}.`;
  const ponts = validerPonts(S);
  if (ponts) return ponts;
  if (S.ch.length > MAX_INSTALLATIONS_CHAUFFAGE) return `Au plus ${MAX_INSTALLATIONS_CHAUFFAGE} installations de chauffage.`;
  if (!entier(S.niveaux, BORNES.niveaux)) return 'Le nombre de niveaux chauffés doit être un entier entre 1 et 10.';
  if (S.hsp !== '' && S.hsp !== undefined && S.hsp !== null && !dans(S.hsp, BORNES.hsp)) return 'La hauteur sous plafond doit être comprise entre 1,5 et 6 m.';
  for (const m of S.murs) {
    if (!dans(m.longueur, BORNES.longueurMur)) return `Le mur « ${m.nom} » : la longueur doit être comprise entre 0 et 200 m.`;
    if (!dans(m.hauteur, BORNES.hauteurMur)) return `Le mur « ${m.nom} » : la hauteur doit être comprise entre 0 et 30 m.`;
    if (m.opaque !== '' && m.opaque !== undefined && m.opaque !== null) {
      if (!(+m.opaque > 0)) return `Le mur « ${m.nom} » : la surface opaque doit être positive (ou laissée vide).`;
      if (+m.opaque > +m.longueur * hauteurMur(m) + 0.01)
        return `Le mur « ${m.nom} » : la surface opaque ne peut pas dépasser la surface brute (${(+m.longueur * hauteurMur(m)).toFixed(1)} m²).`;
    }
  }
  for (const b of S.baies) {
    if (!entier(b.nombre, BORNES.nombreBaies)) return `Les fenêtres « ${b.nom} » : le nombre doit être un entier entre 1 et 100.`;
    if (!dans(b.largeur, BORNES.ouverture) || !dans(b.hauteur, BORNES.ouverture))
      return `Les fenêtres « ${b.nom} » : largeur et hauteur doivent être comprises entre 0 et 10 m.`;
  }
  for (const p of S.portes) {
    if (!entier(p.nombre, BORNES.nombrePortes)) return `La porte « ${p.nom} » : le nombre doit être un entier entre 1 et 20.`;
    if (!dans(p.surface, BORNES.surfacePorte)) return `La porte « ${p.nom} » : la surface doit être comprise entre 0,5 et 10 m².`;
  }
  for (const [nom, liste] of [
    ['plancher', S.pbs],
    ['toiture', S.phs]
  ])
    for (const x of liste) if (!dans(x.surface, BORNES.surfaceParoi)) return `La ${nom} « ${x.nom} » : la surface doit être comprise entre 0 et 5 000 m².`;
  for (const [i, c] of S.ch.entries()) {
    const f = famCh(c.fam);
    if (!f) return `Chauffage ${i + 1} : type de chauffage inconnu.`;
    if (f.em === 'joule' ? !entier(c.modele, [0, JOULE.length - 1]) : !f.ids.includes(+c.modele))
      return `Chauffage ${i + 1} : le modèle ne correspond pas au type de chauffage choisi.`;
    if (f.em === 'eau' && !entier(c.emIdx, [0, EAU_EM.length - 1])) return `Chauffage ${i + 1} : type d’émetteurs inconnu.`;
    if (c.appoint && c.appoint.on && !APPOINT_IDS.includes(+c.appoint.gen)) return `Chauffage ${i + 1} : appareil d’appoint inconnu.`;
  }
  for (const [lib, e] of [['Eau chaude', S.ecs], ...(S.ecsExtra || []).map((x, i) => [`Eau chaude ${i + 2}`, x])]) {
    const f = e && famEcs(e.fam);
    if (!f || !f.ids.includes(+e.modele)) return `${lib} : le modèle ne correspond pas au type de production choisi.`;
  }
  return null;
}
export function validate(S) {
  if (!zoneFromCode(S.cp)) return 'Code postal inconnu : vérifiez qu’il comporte 5 chiffres.';
  if (!altitudesPossibles(zoneFromCode(S.cp)).includes(+S.alt))
    return `Au-dessus de 800 m, la méthode 3CL ne prévoit pas la zone climatique ${ZONE_LABEL[zoneFromCode(S.cp)]} (code postal ${S.cp}) : vérifiez l’altitude ou le code postal.`;
  if (!(+S.sh > 0)) return 'Indiquez la surface habitable.';
  if (!(+S.annee >= 1000)) return 'Indiquez l’année de construction.';
  const b = bornes(S);
  if (b) return b;
  if (S.mode === 'simple') {
    const e = validateSimple(S);
    if (e) return e;
  }
  if (S.refends !== '' && S.refends !== undefined && S.refends !== null && !(+S.refends >= 0 && +S.refends <= 500))
    return 'La longueur de refends doit être comprise entre 0 et 500 m.';
  if (S.ch.length > 1) {
    // chaque installation chauffe une partie de la maison : seule la dernière peut rester vide (= le reste du logement)
    let total = 0;
    for (const [i, c] of S.ch.entries()) {
      const vide = c.surface === '' || c.surface === undefined || c.surface === null;
      if (vide && i < S.ch.length - 1)
        return `Chauffage ${i + 1} : indiquez la surface chauffée (seule la dernière installation peut rester vide, pour le reste du logement).`;
      if (!vide && !(+c.surface > 0)) return `Chauffage ${i + 1} : la surface chauffée doit être positive.`;
      total += +c.surface || 0;
    }
    const dernierVide = S.ch[S.ch.length - 1].surface === '' || S.ch[S.ch.length - 1].surface === undefined;
    if (dernierVide ? total >= +S.sh : total > +S.sh + 1e-9)
      return (
        'Chauffage : les surfaces chauffées dépassent la surface habitable' +
        (dernierVide ? ' (il doit rester une partie du logement pour la dernière installation).' : '.')
      );
  }
  for (const [i, c] of S.ch.entries()) {
    if (c.sdb && c.sdb.on && !(+c.sdb.surface > 0 && +c.sdb.surface < +S.sh))
      return `Chauffage ${i + 1} : indiquez la surface de la salle de bain (inférieure à la surface habitable).`;
    if (c.releve && c.releve.on) {
      const r = famCh(c.releve.fam);
      if (!r || !FAM_RELEVE.includes(r.k) || !r.ids.includes(+c.releve.modele)) return `Chauffage ${i + 1} : choisissez la chaudière en relève.`;
    }
  }
  for (const [lib, v] of [
    ...S.ch.map((c, i) => [`Chauffage ${i + 1} : SCOP`, c.scop]),
    [`Eau chaude : COP`, S.ecs && S.ecs.cop],
    ...(S.ecsExtra || []).map((x, i) => [`Eau chaude ${i + 2} : COP`, x.cop])
  ])
    if (v !== '' && v !== undefined && v !== null && !(+v >= 0.8 && +v <= 8)) return `${lib} : indiquez une valeur entre 0,8 et 8, ou laissez vide.`;
  if ((S.ecsExtra || []).length) {
    let total = 0;
    for (const x of S.ecsExtra) {
      if (!(+x.surface > 0)) return 'Eau chaude supplémentaire : indiquez la surface desservie.';
      total += +x.surface;
    }
    if (total >= +S.sh)
      return 'Eau chaude supplémentaire : les surfaces desservies doivent laisser une partie du logement à la première production d’eau chaude.';
  }
  if (S.clim && S.clim.on && S.clim.surface !== '' && !(+S.clim.surface > 0 && +S.clim.surface <= +S.sh))
    return 'Climatisation : la surface refroidie doit être inférieure ou égale à la surface habitable (laissez vide pour tout le logement).';
  if (S.murs.some((m) => +m.adjacence === 10) && !(S.veranda && S.veranda.on))
    return 'Un mur donne sur une véranda : décrivez-la dans la section « Véranda ou loggia fermée ».';
  if (S.veranda && S.veranda.on && !(+S.veranda.surface > 0 && +S.veranda.surface <= 200)) return 'Véranda : indiquez la surface vitrée (entre 0 et 200 m²).';
  if (S.pv && S.pv.on && !(Number.isInteger(+S.pv.modules) && +S.pv.modules > 0 && +S.pv.modules <= 200))
    return 'Photovoltaïque : indiquez un nombre de panneaux entier entre 1 et 200.';
  if (!S.murs.length || !S.pbs.length || !S.phs.length) return 'Il faut au moins un mur, un plancher bas et une toiture.';
  for (const liste of [S.murs, S.pbs, S.phs])
    for (const x of liste)
      if (x.iso && x.iso.mode === 'u' && !(+x.iso.u > 0 && +x.iso.u <= 6)) return `U de « ${x.nom} » : indiquez une valeur entre 0 et 6 W/m²·K.`;
  for (const p of S.portes)
    if (p.u !== '' && p.u !== undefined && p.u !== null && !(+p.u > 0 && +p.u <= 6))
      return `U de la porte « ${p.nom} » : indiquez une valeur entre 0 et 6 W/m²·K, ou laissez vide.`;
  for (const m of S.murs) if (!(+m.longueur > 0) || !(+m.hauteur > 0)) return `Le mur « ${m.nom} » n’a pas de dimensions.`;
  for (const m of S.murs)
    if (m.faitage !== '' && m.faitage !== undefined && m.faitage !== null && !(+m.faitage > +m.hauteur && +m.faitage <= +m.hauteur * 3))
      return `Le mur « ${m.nom} » : la hauteur au faîtage doit dépasser la hauteur du mur (et rester raisonnable), ou être laissée vide.`;
  for (const p of S.pbs) if (!(+p.surface > 0)) return `Le plancher « ${p.nom} » n’a pas de surface.`;
  for (const p of S.phs) if (!(+p.surface > 0)) return `La toiture « ${p.nom} » n’a pas de surface.`;
  for (const b of S.baies) if (!(+b.largeur > 0) || !(+b.hauteur > 0)) return `Les fenêtres « ${b.nom} » n’ont pas de dimensions.`;
  return null;
}
