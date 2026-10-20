# T-0015 — Extraire la logique du formulaire dans src/ pour la tester

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** T-0012 (fait) ; à faire avant ou avec T-0008

## Contexte / pourquoi
`toEngine()`, `isoOut()`, `validate()`, les catalogues (`FAM`, `ECS_FAM`, `JOULE`, `EAU_EM`…) et leurs helpers (`famCh`, `ecsIdFor`) vivent dans `app/app.html`, donc ne sont pas testables unitairement. Exigence : chaque fonction testée.

## Approche envisagée
Créer `src/form.mjs` (état formulaire → état moteur, validation, catalogues) importé par `app/app.html` via le bundle (`engine-entry.mjs`). L'UI ne garde que le rendu et les événements. Tests dans `test/form.test.mjs` (cas : chaque famille de générateur, mixte/séparé, appoint, ouvertures > mur, erreurs de validation). À combiner avec T-0002 (contrôle des ids contre `enums.js`).

## Critères d'acceptation
- `app/app.html` n'embarque plus de logique de conversion ; l'UI chargée dans jsdom fonctionne. ✔
- Résultat strictement identique avant/après (comparaison sur l'état `SAMPLE`). ✔ (hash du texte des résultats identique : sha1 07f4d32a…)
- Chaque fonction extraite a des tests nominaux et limites. ✔

## Journal
- 2026-10-20 : ticket créé en clôturant T-0012.

## Décisions / tests / problèmes
- 2026-10-20 : `src/form.mjs` créé (catalogues FAM/JOULE/EAU_EM/ECS_FAM/APPOINT_IDS, `famCh`, `famEcs`, `ecsIdFor`, `SAMPLE`, `mkMur`, `lncCfg`, `isoOut`, `jn`, `toEngine(S)`, `validate(S)`), réexporté par `engine-entry.mjs` ; `app/app.html` passe de 640 à 532 lignes. Code déplacé tel quel (style compact de l'UI conservé).
- Tests : `test/form.test.mjs` (48 tests dont un calcul par famille de chauffage, par famille ECS et par identifiant d'appoint : tous donnent un EP fini) et `test/ui.test.mjs` (jsdom : chargement sans erreur, recalcul, erreur de saisie, valeur de référence 142 kWh/m² classe C). Total `npm test` : 124 tests, couverture lignes 100 %, branches 82 %.
- jsdom ajouté en devDependency : il remplace `smoke_ui.mjs` (Playwright/Chromium, chemins propres à une autre machine), conservé pour captures d'écran. jsdom n'expose pas `structuredClone` : injecté dans le test.
- Le test des familles ne vérifie que le premier id de chaque plage : le contrôle exhaustif des ids contre `enums.js` reste le ticket T-0002.
