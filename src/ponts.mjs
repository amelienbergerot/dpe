// Ponts thermiques saisissables : liste modifiable qui remplace celle que le builder déduit de la géométrie (T-0060).
// Un pont du formulaire : { liaison, mur, autre, longueur, k }
//   liaison : '1' plancher bas / mur, '2' plancher intermédiaire lourd / mur, '3' plancher haut lourd / mur, '4' refend / mur, '5' menuiserie / mur (enums.type_liaison)
//   mur     : indice du mur (liste « Murs »)
//   autre   : élément de l'autre côté de la liaison : 'pb:i' plancher bas, 'ph:i' plancher haut, 'baie:i' fenêtre, 'porte:i' porte, '' pour les liaisons 2 et 4
//   longueur: longueur de la liaison (m) ; k : valeur justifiée (W/m·K) ou '' pour la valeur forfaitaire de la méthode, retrouvée par le moteur

export const LIAISONS = [
  ['1', 'Plancher bas / mur'],
  ['2', 'Plancher intermédiaire lourd / mur'],
  ['3', 'Plancher haut lourd / mur'],
  ['4', 'Refend / mur'],
  ['5', 'Menuiserie / mur']
];
export const MAX_PONTS = 80;
export const K_MAX = 2;
const MOTIF_AUTRE = /^(pb|ph|baie|porte):(\d+)$/;

export const mkPont = () => ({ liaison: '1', mur: 0, autre: 'pb:0', longueur: '', k: '' });

/** Type de l'« autre » élément attendu pour une liaison : 'pb' | 'ph' | 'ouverture' | null (aucun). */
export const typeAutre = (liaison) => ({ 1: 'pb', 3: 'ph', 5: 'ouverture' })[String(liaison)] ?? null;

/** Éléments possibles pour « autre » selon la liaison, à partir de l'état du formulaire : [[valeur, libellé]]. */
export function choixAutre(S, liaison) {
  const t = typeAutre(liaison);
  if (t === 'pb') return S.pbs.map((p, i) => [`pb:${i}`, p.nom || `Plancher bas ${i + 1}`]);
  if (t === 'ph') return S.phs.map((p, i) => [`ph:${i}`, p.nom || `Toiture ${i + 1}`]);
  if (t === 'ouverture')
    return [...S.baies.map((b, i) => [`baie:${i}`, b.nom || `Fenêtres ${i + 1}`]), ...S.portes.map((p, i) => [`porte:${i}`, p.nom || `Porte ${i + 1}`])];
  return [];
}

/** Message d'erreur d'une liste de ponts (état du formulaire), ou null. */
export function validerPonts(S) {
  if (S.ponts === null || S.ponts === undefined) return null;
  if (!Array.isArray(S.ponts)) return 'La liste des ponts thermiques est invalide.';
  if (S.ponts.length > MAX_PONTS) return `Au plus ${MAX_PONTS} ponts thermiques.`;
  for (const [i, p] of S.ponts.entries()) {
    const nom = `Pont thermique ${i + 1}`;
    if (!LIAISONS.some(([k]) => k === String(p.liaison))) return `${nom} : type de liaison inconnu.`;
    if (!(Number.isInteger(+p.mur) && +p.mur >= 0 && +p.mur < S.murs.length)) return `${nom} : choisissez le mur.`;
    if (!(+p.longueur > 0 && +p.longueur <= 500)) return `${nom} : la longueur doit être comprise entre 0 et 500 m.`;
    if (p.k !== '' && p.k !== undefined && p.k !== null && !(+p.k > 0 && +p.k <= K_MAX))
      return `${nom} : k doit être compris entre 0 et ${K_MAX} W/m·K (ou laissé vide : valeur forfaitaire).`;
    const attendu = typeAutre(p.liaison);
    if (attendu) {
      const m = MOTIF_AUTRE.exec(String(p.autre ?? ''));
      const bonType =
        m && ((attendu === 'pb' && m[1] === 'pb') || (attendu === 'ph' && m[1] === 'ph') || (attendu === 'ouverture' && (m[1] === 'baie' || m[1] === 'porte')));
      const liste = m && { pb: S.pbs, ph: S.phs, baie: S.baies, porte: S.portes }[m[1]];
      if (!bonType || !(+m[2] < liste.length)) return `${nom} : choisissez l'élément de l'autre côté de la liaison.`;
    }
  }
  return null;
}

/**
 * Liste de ponts du formulaire équivalente aux ponts d'un DPE calculé (point de départ de la personnalisation) ou d'un DPE d'origine.
 * Les éléments sont retrouvés par leurs références (le mur peut être la première ou la seconde), à défaut par leurs descriptions (« Mur nord / Fenêtre 1 »),
 * comme le fait le moteur pour les DPE anciens. Les ponts dont un élément reste introuvable sont ignorés.
 */
export function pontsDepuisDpe(dpe, { avecK = false } = {}) {
  const env = dpe.logement.enveloppe;
  const liste = (col) => {
    const v = Object.values(col ?? {})[0];
    return Array.isArray(v) ? v : v ? [v] : [];
  };
  const elements = (col) => liste(col).map((x) => x.donnee_entree);
  const murs = elements(env.mur_collection),
    pbs = elements(env.plancher_bas_collection),
    phs = elements(env.plancher_haut_collection),
    baies = elements(env.baie_vitree_collection),
    portes = elements(env.porte_collection);
  const parRef = (tab, ...refs) => tab.findIndex((e) => e.reference !== undefined && refs.some((r) => r !== undefined && r === e.reference));
  const parNom = (tab, ...noms) => tab.findIndex((e) => e.description && noms.some((n) => n && e.description.includes(n)));
  const out = [];
  for (const p of liste(env.pont_thermique_collection)) {
    const de = p.donnee_entree;
    const liaison = String(de.enum_type_liaison_id);
    const [r1, r2] = [de.reference_1, de.reference_2];
    const morceaux = /^(.+) \/ (.+)$/.exec(de.description ?? '') ?? /^(.+)-(.+)$/.exec(de.description ?? '');
    const [n1, n2] = morceaux ? [morceaux[1], morceaux[2]] : [undefined, undefined];
    const mur = r1 !== undefined || r2 !== undefined ? parRef(murs, r1, r2) : parNom(murs, n1, n2);
    const murTrouve = mur >= 0 ? mur : parNom(murs, n1, n2);
    if (murTrouve < 0) continue;
    const ref = (tab, type) => {
      const i = r1 !== undefined || r2 !== undefined ? parRef(tab, r1, r2) : parNom(tab, n1, n2);
      return i >= 0 ? `${type}:${i}` : null;
    };
    let autre = '';
    if (liaison === '1') autre = ref(pbs, 'pb');
    else if (liaison === '3') autre = ref(phs, 'ph');
    else if (liaison === '5') autre = ref(baies, 'baie') ?? ref(portes, 'porte');
    if (autre === null) continue;
    // avecK : reprend la valeur k du DPE (déjà pondérée par `pourcentage_valeur_pont_thermique`, 0,5 quand le pont ne sépare pas deux pièces du même lot)
    const kDpe = Number(p.donnee_intermediaire?.k) * (Number(de.pourcentage_valeur_pont_thermique) || 1);
    out.push({ liaison, mur: murTrouve, autre, longueur: de.l, k: avecK && kDpe > 0 ? Math.round(kDpe * 1000) / 1000 : '' });
  }
  return out;
}

/** Après suppression de l'élément `i` d'une liste, retire les ponts qui y étaient attachés et décale les indices suivants. */
export function nettoyerPonts(S, type, i) {
  if (!Array.isArray(S.ponts)) return;
  const decale = (v) => (v > i ? v - 1 : v);
  S.ponts = S.ponts
    .filter((p) => (type === 'mur' ? +p.mur !== i : !String(p.autre).startsWith(`${type}:`) || +String(p.autre).split(':')[1] !== i))
    .map((p) => {
      const q = { ...p };
      if (type === 'mur') q.mur = decale(+p.mur);
      else if (String(p.autre).startsWith(`${type}:`)) q.autre = `${type}:${decale(+String(p.autre).split(':')[1])}`;
      return q;
    });
}
