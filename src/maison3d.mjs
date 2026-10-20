// Maquette 3D simplifiée de la maison saisie : un parallélépipède (X = est-ouest, Y = nord-sud, Z = hauteur), ses ouvertures et sa toiture,
// décomposé en faces reliées aux éléments du calcul (références du moteur : mur_0, baie_vitree_1…). Aucun DOM : le dessin est fait par l'interface.
// `dir` = sens de l'éclaté (vecteur × distance en mètres à éclatement 1).

const NORMALE = { sud: [0, -1, 0], nord: [0, 1, 0], est: [1, 0, 0], ouest: [-1, 0, 0] };
const DIST_MUR = 3,
  DIST_OUVERTURE = 1.6,
  DIST_BAS = 3,
  DIST_HAUT = 2.5,
  DIST_TOIT = 5;
const MAX_OUVERTURES = 60; // plafond de dessin par groupe : une saisie démesurée ne doit pas bloquer l'onglet
const ALLEGE = 0.9,
  HAUTEUR_PORTE_MAX = 2.2,
  LARGEUR_PORTE = 0.9;

const mul = (v, k) => v.map((x) => x * k);
const add = (a, b) => a.map((x, i) => x + b[i]);

/** Répartit la longueur d'un côté entre les murs qui l'occupent, proportionnellement à leur longueur saisie. */
function segments(murs, orientation, longueurCote) {
  const idx = murs.map((m, i) => i).filter((i) => murs[i].orientation === orientation);
  const somme = idx.reduce((a, i) => a + (Number(murs[i].longueur) || 0), 0) || 1;
  let x = 0;
  const seg = {};
  for (const i of idx) {
    const l = ((Number(murs[i].longueur) || 0) / somme) * longueurCote;
    seg[i] = [x, x + l];
    x += l;
  }
  return seg;
}

/** Dimensions de l'emprise : X depuis les murs sud / nord, Y depuis les murs est / ouest, à défaut depuis la surface du plancher bas. */
export function emprise(st) {
  const somme = (o) => st.murs.filter((m) => m.orientation === o).reduce((a, m) => a + (Number(m.longueur) || 0), 0);
  const X = Math.max(somme('sud'), somme('nord')),
    Y = Math.max(somme('est'), somme('ouest'));
  const surf =
    (st.planchersBas ?? []).reduce((a, p) => a + (Number(p.surface) || 0), 0) || Number(st.surfaceHabitable) / Math.max(1, Number(st.niveaux) || 1) || 50;
  if (X > 0 && Y > 0) return { X, Y };
  if (X > 0) return { X, Y: surf / X };
  if (Y > 0) return { X: surf / Y, Y };
  return { X: Math.sqrt(surf * 1.5), Y: Math.sqrt(surf / 1.5) };
}

/**
 * @param st état « moteur » (sortie de `toEngine`) ; @param dep résultat de `deperditionsParElement`
 * @returns {{faces: Array, X: number, Y: number, H: number, faitage: number}}
 */
export function construireMaison(st, dep) {
  const wk = Object.fromEntries(dep.elements.map((e) => [e.id, e]));
  const { X, Y } = emprise(st);
  const H = Math.max(2, ...st.murs.map((m) => Number(m.hauteur) || 0));
  const niveaux = Math.max(1, Number(st.niveaux) || 1);
  const faitage = H + Math.min(X, Y) * 0.3;
  const faces = [];
  const face = (f) => faces.push({ ...f, wk: f.id && wk[f.id] ? wk[f.id].wk : 0, part: f.id && wk[f.id] ? wk[f.id].part : 0 });

  const cotes = {
    sud: {
      long: X,
      base: (a, b) => [
        [a, 0, 0],
        [b, 0, 0],
        [b, 0, H],
        [a, 0, H]
      ]
    },
    nord: {
      long: X,
      base: (a, b) => [
        [X - b, Y, 0],
        [X - a, Y, 0],
        [X - a, Y, H],
        [X - b, Y, H]
      ]
    },
    est: {
      long: Y,
      base: (a, b) => [
        [X, a, 0],
        [X, b, 0],
        [X, b, H],
        [X, a, H]
      ]
    },
    ouest: {
      long: Y,
      base: (a, b) => [
        [0, Y - b, 0],
        [0, Y - a, 0],
        [0, Y - a, H],
        [0, Y - b, H]
      ]
    }
  };
  const seg = {};
  for (const o of Object.keys(cotes)) seg[o] = segments(st.murs, o, cotes[o].long);

  st.murs.forEach((m, i) => {
    const c = cotes[m.orientation];
    if (!c || !seg[m.orientation][i]) return;
    const [a, b] = seg[m.orientation][i];
    face({ id: `mur_${i}`, kind: 'mur', name: m.nom, pts: c.base(a, b), dir: mul(NORMALE[m.orientation], DIST_MUR) });
  });

  // ouvertures posées sur le mur, en rangées par niveau
  const pose = (idMur, lIt, hIt, nb, hBas, kind, id, name) => {
    const m = st.murs[idMur];
    if (!m || !cotes[m.orientation] || !seg[m.orientation][idMur]) return;
    const c = cotes[m.orientation],
      [a, b] = seg[m.orientation][idMur];
    const larg = b - a,
      hEtage = H / niveaux;
    const parRang = Math.max(1, Math.floor((larg - 0.2) / (lIt + 0.3)));
    const n = NORMALE[m.orientation];
    for (let k = 0; k < Math.min(nb, MAX_OUVERTURES); k++) {
      const rang = Math.floor(k / parRang),
        col = k % parRang;
      const nbCol = Math.min(parRang, nb - rang * parRang);
      const x0 = a + (larg - nbCol * lIt - (nbCol - 1) * 0.3) / 2 + col * (lIt + 0.3);
      const z0 = Math.min(rang, niveaux - 1) * hEtage + hBas;
      const z1 = Math.min(z0 + hIt, H);
      const q = c.base(x0, x0 + lIt).map((p) => [p[0], p[1], p[2] === 0 ? z0 : z1]);
      face({ id, kind, name, pts: q.map((p) => add(p, mul(n, 0.03))), dir: mul(n, DIST_MUR + DIST_OUVERTURE) });
    }
  };
  (st.baies ?? []).forEach((b, i) =>
    pose(Number(b.mur), Number(b.largeur) || 1, Number(b.hauteur) || 1, Math.max(1, Number(b.nombre) || 1), ALLEGE, 'baie', `baie_vitree_${i}`, b.nom)
  );
  (st.portes ?? []).forEach((p, i) => {
    const hp = Math.min(HAUTEUR_PORTE_MAX, Math.max(1.5, (Number(p.surface) || 2) / LARGEUR_PORTE));
    pose(Number(p.mur), LARGEUR_PORTE, hp, Math.max(1, Number(p.nombre) || 1), 0, 'porte', `porte_${i}`, p.nom);
  });

  // planchers : bandes selon la surface déclarée
  const bandes = (liste, z, kind, prefixe, dist) => {
    const total = liste.reduce((a, p) => a + (Number(p.surface) || 0), 0) || 1;
    let x = 0;
    liste.forEach((p, i) => {
      const l = ((Number(p.surface) || 0) / total) * X;
      face({
        id: `${prefixe}_${i}`,
        kind,
        name: p.nom,
        pts: [
          [x, 0, z],
          [x + l, 0, z],
          [x + l, Y, z],
          [x, Y, z]
        ],
        dir: [0, 0, dist]
      });
      x += l;
    });
  };
  bandes(st.planchersBas ?? [], 0, 'plancher_bas', 'plancher_bas', -DIST_BAS);
  bandes(st.planchersHauts ?? [], H, 'plancher_haut', 'plancher_haut', DIST_HAUT);

  // toiture : décor sans déperdition propre (portée par le plancher haut)
  const toit = [0, 0, DIST_TOIT];
  face({
    id: null,
    kind: 'toit',
    name: 'Toiture',
    pts: [
      [0, 0, H],
      [X, 0, H],
      [X, Y / 2, faitage],
      [0, Y / 2, faitage]
    ],
    dir: toit
  });
  face({
    id: null,
    kind: 'toit',
    name: 'Toiture',
    pts: [
      [0, Y, H],
      [X, Y, H],
      [X, Y / 2, faitage],
      [0, Y / 2, faitage]
    ],
    dir: toit
  });
  face({
    id: null,
    kind: 'toit',
    name: 'Toiture',
    pts: [
      [0, 0, H],
      [0, Y, H],
      [0, Y / 2, faitage]
    ],
    dir: add(toit, mul(NORMALE.ouest, DIST_MUR))
  });
  face({
    id: null,
    kind: 'toit',
    name: 'Toiture',
    pts: [
      [X, 0, H],
      [X, Y, H],
      [X, Y / 2, faitage]
    ],
    dir: add(toit, mul(NORMALE.est, DIST_MUR))
  });
  return { faces, X, Y, H, faitage };
}

/** Vues prédéfinies (angle de rotation autour de la verticale, inclinaison) ; « sud » = observateur au sud, etc. */
export const VUES = {
  perspective: { yaw: 0.65, pitch: 0.5 },
  sud: { yaw: 0, pitch: 0.12 },
  nord: { yaw: Math.PI, pitch: 0.12 },
  est: { yaw: -Math.PI / 2, pitch: 0.12 },
  ouest: { yaw: Math.PI / 2, pitch: 0.12 },
  dessus: { yaw: 0, pitch: 1.45 }
};

/**
 * Projection orthographique d'un point monde vers l'écran. `vue` = { yaw, pitch, centre:[x,y,z] }.
 * Retourne { x (droite), y (haut), profondeur (plus grand = plus loin de l'observateur) }.
 * À yaw = 0 l'observateur est au sud et regarde vers le nord ; pitch > 0 le place au-dessus.
 */
export function projeter(p, vue) {
  const [x, y, z] = [p[0] - vue.centre[0], p[1] - vue.centre[1], p[2] - vue.centre[2]];
  const cy = Math.cos(vue.yaw),
    sy = Math.sin(vue.yaw),
    cp = Math.cos(vue.pitch),
    sp = Math.sin(vue.pitch);
  const x1 = x * cy - y * sy,
    y1 = x * sy + y * cy;
  return { x: x1, y: y1 * sp + z * cp, profondeur: y1 * cp - z * sp };
}

const sub = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const norme = (a) => Math.sqrt(dot(a, a));

/** Segment commun de deux segments colinéaires [a0,a1] et [b0,b1], ou null. */
function recouvrement(a0, a1, b0, b1) {
  const d = sub(a1, a0),
    L2 = dot(d, d);
  if (L2 < 1e-12) return null;
  const t = (p) => dot(sub(p, a0), d) / L2;
  const surLaDroite = (p) => norme(sub(p, add(a0, mul(d, t(p))))) < 1e-4;
  if (!surLaDroite(b0) || !surLaDroite(b1)) return null;
  const lo = Math.max(0, Math.min(t(b0), t(b1))),
    hi = Math.min(1, Math.max(t(b0), t(b1)));
  if (hi - lo < 1e-6) return null;
  return [add(a0, mul(d, lo)), add(a0, mul(d, hi))];
}
const cotesDe = (pts) => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);

/**
 * Arêtes de la maquette où s'applique un pont thermique entre deux éléments (références du moteur).
 * Menuiserie : pourtour de chaque ouverture ; sinon arêtes communes aux faces des deux parois (reportées sur chacune pour l'éclaté).
 * @returns {Array<{pts: [number[], number[]], dir: number[], ref: string, longueur: number}>}
 */
export function aretesPont(model, ref1, ref2) {
  const de = (ref) => model.faces.filter((f) => f.id === ref);
  const out = [];
  const ajoute = (pts, f, ref) => out.push({ pts, dir: f.dir, ref, longueur: norme(sub(pts[1], pts[0])) });
  if (/^(baie_vitree|porte)_/.test(String(ref2))) {
    for (const f of de(ref2)) for (const [a, b] of cotesDe(f.pts)) ajoute([a, b], f, ref2);
    return out;
  }
  for (const fa of de(ref1))
    for (const fb of de(ref2)) {
      for (const [a0, a1] of cotesDe(fa.pts))
        for (const [b0, b1] of cotesDe(fb.pts)) {
          const c = recouvrement(a0, a1, b0, b1);
          if (c) {
            ajoute(c, fa, ref1);
            ajoute(c, fb, ref2);
          }
        }
    }
  return out;
}
