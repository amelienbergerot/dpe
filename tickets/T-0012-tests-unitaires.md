# T-0012 — Tests unitaires de chaque fonction (npm test)

- **Statut :** TODO
- **Priorité :** P1
- **Dépendances :** aucune

## Contexte / pourquoi
Exigence de robustesse : chaque fonction doit être testée. Aujourd'hui seuls des scripts de validation globaux existent (`test_synth.mjs`, `validate_maisons.mjs`, `smoke_ui.mjs`), sans runner ni mesure de couverture.

## Approche envisagée
`node:test` + `node --test --experimental-test-coverage` (zéro dépendance). Tests par module : `zones.mjs`, `builder.mjs` (parois, baies, ponts, ventilation, chauffage, ECS), `compute.mjs`, et la conversion `toEngine()` de l'UI (à extraire dans un module testable). Cas limites et erreurs (entrées vides, codes postaux invalides, valeurs extrêmes). Script `npm test`.

## Critères d'acceptation
- `npm test` passe ; couverture mesurée et documentée dans `CLAUDE.md`.
- Chaque fonction exportée de `src/` a ≥ 1 test nominal et ≥ 1 test limite/erreur.
- Toute fonction ajoutée par les tickets suivants vient avec ses tests.

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
(à compléter)
