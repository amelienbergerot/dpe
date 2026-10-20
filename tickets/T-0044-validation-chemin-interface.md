# T-0044 — Mesurer la précision par le chemin réel de l'interface

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-08 (A-1, D-1, DT-1 / OBS-016, Q2)
- **Dépendances :** aucune

## Contexte / pourquoi
La validation passe par `dpeToState -> buildDpe`, avec ≥ 10 entrées que le formulaire ne sait pas produire (masques, dormant, retour d'isolation, U0, réseau isolé…) : les « 92/102 à ±10 % » ne mesurent pas l'interface.

## Critères d'acceptation
- Variante de validation limitée aux entrées que l'interface peut produire.
- Résultat publié à côté de l'existant, pied de page et README corrigés.
- Baseline et seuils de régression pour cette variante.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- Constat confirmé : `dpeToState` donne au builder des entrées que `toEngine` ne produit jamais (liste mesurée par `scratch_debug/cles_roundtrip.mjs`). Nouvelle **variante C** = variante A passée par `projeterSurFormulaire` (clés retirées, année représentative déduite de la période quand le DPE n'a pas d'année).
- Résultat : ±10 % **80/102** (A : 92), même étiquette 74/102, à une étiquette près 100/102, biais −3,1 % (A : +0,4 %). Ablation clé par clé : la surface opaque exacte des murs coûte 10 maisons (92 → 82) ; les autres entrées pèsent 0 à 1 maison.
- Pied de page de l'interface et README corrigés : les chiffres publiés sont ceux de la variante C ; A est cité comme ce qu'atteint un diagnostiqueur avec davantage de détails. Chiffres lus au build dans `validation/baseline.json`.
- `validation/compare.mjs` : seuils de régression aussi pour C (si la baseline la contient). Baseline mise à jour. Tests : `test/validation_variante_c.test.mjs`.
- Q2 de l'audit résolue : la précision réelle du mode avancé via l'interface est de 80/102 à ±10 %, non 92/102.
