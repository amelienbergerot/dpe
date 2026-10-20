// Déperditions par élément de l'enveloppe (W/K), recalculées à partir de la sortie du moteur : b × U × S (parois, baies, portes) et k × l (ponts thermiques).
// La somme de chaque famille est celle de `logement.sortie.deperdition` (vérifié par test).

const liste = (col) => {
  const v = Object.values(col ?? {})[0];
  return Array.isArray(v) ? v : v ? [v] : [];
};
const n = (x) => Number(x ?? 0) || 0;

/**
 * @param dpe objet DPE calculé (sortie de `compute().dpe`)
 * @returns {{elements: Array, totalEnveloppe: number, totalAir: number, total: number}}
 *   élément : { id (= référence du moteur, ex. « mur_0 »), type, nom, surface, u, b, wk, part }
 */
export function deperditionsParElement(dpe) {
  const env = dpe.logement.enveloppe;
  const sortie = dpe.logement.sortie.deperdition;
  const elements = [];
  const ajoute = (type, col, surf, u) => {
    for (const p of liste(col)) {
      const de = p.donnee_entree,
        di = p.donnee_intermediaire;
      const surface = surf(de),
        b = n(di.b),
        uu = u(di);
      elements.push({ id: de.reference, type, nom: de.description, surface, u: uu, b, wk: b * uu * surface });
    }
  };
  ajoute(
    'mur',
    env.mur_collection,
    (de) => n(de.surface_paroi_opaque),
    (di) => n(di.umur)
  );
  ajoute(
    'plancher_bas',
    env.plancher_bas_collection,
    (de) => n(de.surface_paroi_opaque),
    (di) => n(di.upb_final)
  );
  ajoute(
    'plancher_haut',
    env.plancher_haut_collection,
    (de) => n(de.surface_paroi_opaque),
    (di) => n(di.uph)
  );
  ajoute(
    'baie',
    env.baie_vitree_collection,
    (de) => n(de.surface_totale_baie),
    (di) => n(di.ujn)
  );
  for (const p of liste(env.porte_collection)) {
    const de = p.donnee_entree,
      di = p.donnee_intermediaire;
    const surface = n(de.surface_porte) * n(de.nb_porte ?? 1);
    elements.push({ id: de.reference, type: 'porte', nom: de.description, surface, u: n(di.uporte), b: n(di.b), wk: n(di.b) * n(di.uporte) * surface });
  }
  const ponts = liste(env.pont_thermique_collection).map((p) => ({
    nom: p.donnee_entree.description,
    ref1: p.donnee_entree.reference_1,
    ref2: p.donnee_entree.reference_2,
    longueur: n(p.donnee_entree.l),
    k: n(p.donnee_intermediaire.k),
    wk: n(p.donnee_intermediaire.k) * n(p.donnee_entree.l)
  }));
  elements.push({ id: 'ponts', type: 'ponts', nom: 'Ponts thermiques', surface: 0, u: 0, b: 1, wk: ponts.reduce((a, p) => a + p.wk, 0), detail: ponts });
  const totalAir = n(sortie.deperdition_renouvellement_air);
  elements.push({ id: 'air', type: 'air', nom: 'Renouvellement d’air', surface: 0, u: 0, b: 1, wk: totalAir });
  const total = elements.reduce((a, e) => a + e.wk, 0);
  for (const e of elements) e.part = total > 0 ? e.wk / total : 0;
  return { elements, totalEnveloppe: n(sortie.deperdition_enveloppe), totalAir, total };
}
