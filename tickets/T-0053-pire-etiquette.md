# T-0053 — Une seule fonction « pire étiquette »

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-18 (Q-6)
- **Dépendances :** aucune

## Contexte / pourquoi
La « pire étiquette » est écrite à trois endroits.

## Critères d'acceptation
- Une fonction, réutilisée.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- `compute.mjs` utilisait déjà `pire` depuis T-0038 ; `uncertainty.mjs` recalculait à la main : remplacé. Le test vérifie la fonction sur toutes les paires et qu'aucun module ne recalcule la comparaison. Les seuils recopiés du moteur restent couverts par `test/etiquettes.test.mjs`.
