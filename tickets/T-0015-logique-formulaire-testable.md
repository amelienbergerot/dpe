# T-0015 — Extraire la logique du formulaire dans src/ pour la tester

- **Statut :** TODO
- **Priorité :** P1
- **Dépendances :** T-0012 (fait) ; à faire avant ou avec T-0008

## Contexte / pourquoi
`toEngine()`, `isoOut()`, `validate()`, les catalogues (`FAM`, `ECS_FAM`, `JOULE`, `EAU_EM`…) et leurs helpers (`famCh`, `ecsIdFor`) vivent dans `app/app.html`, donc ne sont pas testables unitairement. Exigence : chaque fonction testée.

## Approche envisagée
Créer `src/form.mjs` (état formulaire → état moteur, validation, catalogues) importé par `app/app.html` via le bundle (`engine-entry.mjs`). L'UI ne garde que le rendu et les événements. Tests dans `test/form.test.mjs` (cas : chaque famille de générateur, mixte/séparé, appoint, ouvertures > mur, erreurs de validation). À combiner avec T-0002 (contrôle des ids contre `enums.js`).

## Critères d'acceptation
- `app/app.html` n'embarque plus de logique de conversion ; `smoke_ui.mjs` inchangé et vert.
- Résultat strictement identique avant/après (comparaison sur l'état `SAMPLE`).
- Chaque fonction extraite a des tests nominaux et limites.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0012.

## Décisions / tests / problèmes
(à compléter)
