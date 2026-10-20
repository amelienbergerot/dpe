// Actions de l'interface sur l'état du formulaire (ajouter / supprimer un élément, effets d'un changement de liste), sans DOM.
// Elles modifient l'état passé en paramètre. L'interface les appelle puis redessine ; les tests les exercent directement.
import { mkPont, nettoyerPonts, choixAutre, MAX_PONTS } from './ponts.mjs';
import { famCh, famEcs, mkMur, mkEcsExtra, MAX_ECS_EXTRA, MAX_INSTALLATIONS_CHAUFFAGE } from './form.mjs';

const milieu = (f) => f.ids[Math.min(f.ids.length - 1, Math.floor(f.ids.length / 2))];
const isoParDefaut = () => ({ mode: 'construction', type: 3, epaisseur: 10, resistance: 2, periode: 3, u: 0.5 });

/** Nouvel indice d'une référence après suppression de l'élément `i` : l'élément supprimé est remplacé par le premier, les suivants reculent d'un rang. */
export const apresSuppression = (ref, i) => (+ref === i ? 0 : +ref > i ? +ref - 1 : +ref);

const ajouts = {
  mur: (S) => S.murs.push(mkMur('Mur ' + (S.murs.length + 1), 'sud', 10, (+S.hsp || 2.5) * (+S.niveaux || 1))),
  pb: (S) => S.pbs.push({ nom: 'Plancher bas ' + (S.pbs.length + 1), adj: 3, surface: 20, perimetre: 18, type: 10, iso: isoParDefaut() }),
  ph: (S) => S.phs.push({ nom: 'Toiture ' + (S.phs.length + 1), adj: 1, surface: 20, type: 12, iso: isoParDefaut() }),
  baie: (S) =>
    S.baies.push({
      nom: 'Fenêtres ' + (S.baies.length + 1),
      mur: 0,
      largeur: 1.2,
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
    }),
  porte: (S) => S.portes.push({ nom: 'Porte ' + (S.portes.length + 1), mur: 0, surface: 2, nombre: 1, type: 1, pose: 2, joints: 'oui', u: '' }),
  pont: (S) => {
    if (Array.isArray(S.ponts) && S.ponts.length < MAX_PONTS) S.ponts.push(mkPont());
  },
  ecs: (S) => {
    if ((S.ecsExtra || []).length < MAX_ECS_EXTRA) (S.ecsExtra = S.ecsExtra || []).push(mkEcsExtra());
  },
  ch: (S) => {
    if (S.ch.length >= MAX_INSTALLATIONS_CHAUFFAGE) return;
    // la première installation, sans surface, chauffe encore toute la maison : on la ramène à la moitié pour que l'état reste valide
    if (S.ch.length === 1 && S.ch[0].surface === '' && +S.sh > 0) S.ch[0].surface = Math.round(+S.sh / 2);
    S.ch.push({
      fam: 'joule',
      modele: 0,
      surface: '',
      emIdx: 0,
      haute: false,
      reg: true,
      interm: 1,
      per: 3,
      puissance: '',
      scop: '',
      ventouse: false,
      hors: false,
      appoint: { on: false, gen: 34 },
      sdb: { on: false, modele: 1, surface: 5 },
      releve: { on: false, fam: 'gaz', modele: 93 },
      ecsMixte: false
    });
  }
};

const suppressions = {
  mur: (S, i) => {
    S.murs.splice(i, 1);
    nettoyerPonts(S, 'mur', i);
    for (const x of [...S.baies, ...S.portes]) x.mur = apresSuppression(x.mur, i);
  },
  pb: (S, i) => {
    S.pbs.splice(i, 1);
    nettoyerPonts(S, 'pb', i);
    for (const m of S.murs) m.pb = apresSuppression(m.pb ?? 0, i);
  },
  ph: (S, i) => {
    S.phs.splice(i, 1);
    nettoyerPonts(S, 'ph', i);
    for (const m of S.murs) m.ph = apresSuppression(m.ph ?? 0, i);
  },
  baie: (S, i) => {
    S.baies.splice(i, 1);
    nettoyerPonts(S, 'baie', i);
  },
  porte: (S, i) => {
    S.portes.splice(i, 1);
    nettoyerPonts(S, 'porte', i);
  },
  pont: (S, i) => {
    S.ponts.splice(i, 1);
  },
  ecs: (S, i) => {
    S.ecsExtra.splice(i, 1);
  },
  ch: (S, i) => {
    S.ch.splice(i, 1);
  }
};

// préfixe des chemins d'incertitude à élaguer quand la liste change
const PREFIXES = { pont: 'ponts.', mur: 'murs.', pb: 'pbs.', ph: 'phs.', baie: 'baies.', porte: 'portes.', ch: 'ch.', ecs: 'ecsExtra.' };

/**
 * Applique une action « add-xxx » ou « del-xxx » (xxx : mur, pb, ph, baie, porte, ecs, ch) à l'état.
 * @returns {string|null} préfixe des chemins d'incertitude à élaguer, ou null si l'action est inconnue ou sans effet
 */
export function appliquerAction(S, action, i) {
  const m = /^(add|del)-(\w+)$/.exec(action ?? '');
  if (!m || !PREFIXES[m[2]]) return null;
  const [, sens, type] = m;
  if (sens === 'add') ajouts[type](S);
  else {
    const liste = { pont: S.ponts ?? [], mur: S.murs, pb: S.pbs, ph: S.phs, baie: S.baies, porte: S.portes, ecs: S.ecsExtra ?? [], ch: S.ch }[type];
    if (!Number.isInteger(i) || i < 0 || i >= liste.length) return null;
    suppressions[type](S, i);
  }
  return PREFIXES[type];
}

/**
 * Effets de bord d'un changement de champ sur les listes dépendantes (famille -> modèle, émetteurs, ECS mixte…).
 * @param chemin chemin du champ modifié (ex. « ch.0.fam »)
 * @returns {boolean} true si le formulaire doit être redessiné (les listes proposées changent)
 */
export function appliquerChangement(S, chemin) {
  let m = /^ch\.(\d+)\.fam$/.exec(chemin);
  if (m) {
    const c = S.ch[+m[1]],
      f = famCh(c.fam);
    c.modele = f.em === 'joule' ? 0 : milieu(f);
    c.emIdx = 0;
    c.interm = f.em === 'eau' ? 3 : 1;
    c.ecsMixte = !!f.comb || f.k === 'celec';
    return true;
  }
  m = /^ecsExtra\.(\d+)\.fam$/.exec(chemin);
  if (m) {
    const x = S.ecsExtra[+m[1]],
      f = famEcs(x.fam);
    x.modele = f.ids[0];
    x.volume = f.vol;
    return false;
  }
  m = /^ch\.(\d+)\.releve\.fam$/.exec(chemin);
  if (m) {
    const r = S.ch[+m[1]].releve,
      f = famCh(r.fam);
    r.modele = milieu(f);
    return false;
  }
  m = /^ponts\.(\d+)\.liaison$/.exec(chemin);
  if (m) {
    const p = S.ponts[+m[1]];
    p.liaison = String(p.liaison);
    p.autre = choixAutre(S, p.liaison)[0]?.[0] ?? '';
    return true;
  }
  if (chemin === 'clim.type' && S.clim.type === 'airair' && +S.clim.periode > 3) S.clim.periode = 3;
  if (chemin === 'ecs.fam') {
    const f = famEcs(S.ecs.fam);
    S.ecs.modele = f.ids[0];
    S.ecs.volume = f.vol;
    return true;
  }
  return false;
}
