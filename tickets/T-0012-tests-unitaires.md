# T-0012 — Tests unitaires de chaque fonction (npm test)

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** aucune

## Contexte / pourquoi
Exigence de robustesse : chaque fonction doit être testée. Aujourd'hui seuls des scripts de validation globaux existent (`test_synth.mjs`, `validate_maisons.mjs`, `smoke_ui.mjs`), sans runner ni mesure de couverture.

## Approche envisagée
`node:test` + `node --test --experimental-test-coverage` (zéro dépendance). Tests par module : `zones.mjs`, `builder.mjs` (parois, baies, ponts, ventilation, chauffage, ECS), `compute.mjs`, (la conversion `toEngine()` de l'UI, qui vit dans `app/app.html`, est reportée au ticket T-0015). Cas limites et erreurs (entrées vides, codes postaux invalides, valeurs extrêmes). Script `npm test`.

## Critères d'acceptation
- `npm test` passe ; couverture mesurée et documentée dans `CLAUDE.md`. ✔
- Chaque fonction exportée de `src/` a ≥ 1 test nominal et ≥ 1 test limite/erreur. ✔ (périmètre `src/` ; l'UI : T-0015)
- Toute fonction ajoutée par les tickets suivants vient avec ses tests.

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
- 2026-10-20 : `node:test` (zéro dépendance). `npm test` = 68 tests (`test/zones`, `test/builder`, `test/compute`), `npm run test:coverage` pour la couverture. Couverture : lignes 100 %, fonctions 100 %, branches 79 % (builder 77 %, compute 93 %).
- `isolationFields`, `adjFields`, `round` exportés de `builder.mjs` pour être testés. Maison synthétique déplacée dans `test/fixture.mjs` (réutilisée par `test_synth.mjs`).
- **Défauts trouvés par les tests** : (1) une maison sans parois levait un `TypeError` cryptique du moteur ; (2) surface nulle/non numérique ou générateur de chauffage inconnu donnaient `Infinity`/`NaN` sans erreur. Corrigé dans `compute.mjs` : erreurs explicites, console toujours restaurée.
- Non fait : tests de `toEngine()`/`validate()` de l'UI (T-0015) ; branches restantes de `builder.mjs` (options rares du formulaire avancé) à compléter avec T-0008.
