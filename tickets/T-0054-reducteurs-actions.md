# T-0054 — Extraire les actions de l'interface (ajout, suppression, listes dépendantes) en fonctions pures testées

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation DT-2, M-2, T-3
- **Dépendances :** aucune

## Contexte / pourquoi
Les effets de bord de `onChange` et des boutons ajouter / supprimer (≈ 770 lignes de JS dans l'interface) ne sont pas testés ; R-c et R-e s'y trouvaient.

## Critères d'acceptation
- Réducteurs dans `src/`, couverts par des tests.
- L'interface appelle ces fonctions sans changement de comportement.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- `src/actions.mjs` : `appliquerAction(S, 'add-xxx' | 'del-xxx', i)` (renvoie le préfixe d'élagage des incertitudes) et `appliquerChangement(S, chemin)` (famille de chauffage, ECS, chaudière en relève, type de clim ; renvoie si le formulaire doit être redessiné). L'interface les appelle sans changement de comportement visible (tests UI inchangés au vert).
- Tests : `test/actions.test.mjs`.
