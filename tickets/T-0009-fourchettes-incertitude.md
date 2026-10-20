# T-0009 — Fourchettes et valeurs multiples sur les champs incertains

- **Statut :** TODO
- **Priorité :** P1
- **Dépendances :** T-0008, T-0012

## Contexte / pourquoi
Pour les champs dont l'utilisateur doute (isolation, année de pose, type de vitrage, etc.), il doit pouvoir saisir une fourchette ou plusieurs valeurs candidates et obtenir une fourchette de résultats (EP, EGES, étiquettes, probabilité de chaque étiquette).

## Approche envisagée
Représenter un champ incertain par une liste de valeurs (énumérés) ou un intervalle (numériques, discrétisé). Exécuter `compute()` sur les combinaisons : produit cartésien si peu de combinaisons, sinon échantillonnage (Monte-Carlo/LHS, graine fixe). Agréger : min / médiane / max, répartition des étiquettes, contribution de chaque champ à la dispersion (cf. `ablate_fields.mjs`). Calcul dans un Worker côté navigateur ; mesurer d'abord le temps d'un `compute`.

## Critères d'acceptation
- Tout champ du formulaire (au moins en mode avancé) accepte valeur unique, liste ou intervalle.
- Résultat : fourchette + distribution d'étiquettes + champs les plus influents.
- Valeur unique ⇒ résultat identique à l'actuel (non-régression).
- Test : fourchette contenant la valeur réelle sur les maisons du roundtrip dont un champ est masqué.
- Plafond de combinaisons et message clair au-delà.

## Questions ouvertes
- Fourchettes indépendantes entre champs (hypothèse par défaut) ?
- Distribution uniforme par défaut ?

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
(à compléter)
