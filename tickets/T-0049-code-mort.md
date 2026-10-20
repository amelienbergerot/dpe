# T-0049 — Supprimer le code mort et les commentaires faux ; aligner les constantes

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-14 (Q-2 à Q-5 / OBS-003, OBS-004)
- **Dépendances :** aucune

## Contexte / pourquoi
Bloc vide dans le builder, variables inutilisées, branche morte des portes sans `Number()`, commentaire « est puis ouest » faux, constantes redéfinies avec des limites divergentes.

## Critères d'acceptation
- Code mort supprimé, constantes importées et alignées.
- Tests inchangés au vert.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- Supprimés : bloc vide des refends dans le builder, variables `c0` / `f0` de `toEngine`, `eauOk` et `surlignePont` de l'interface, redéfinition de `MAX_ECS_EXTRA` dans l'interface (importée du module).
- `MAX_INSTALLATIONS_CHAUFFAGE = 3` : une seule limite pour le bouton, les actions, `validate()` et l'import (qui acceptait jusqu'à 10 installations alors que l'interface en propose 3).
- Périmètre des portes : `Number()` explicite (avec des chaînes, `largeur + hauteur` concaténait et le pont thermique était omis sans erreur).
- Commentaire « est, puis ouest » corrigé en « ouest, puis est » (le code et l'aide disaient déjà cela).
- Tests : `test/code_mort.test.mjs`. Un linter (T-0050) évitera le retour du code mort.
