# T-0002 — Vérifier FAM/ECS_FAM contre enums.js du moteur

- **Statut :** TODO
- **Priorité :** P1
- **Dépendances :** aucune

## Contexte / pourquoi
Les familles de générateurs de `app/app.html` (const FAM, ECS_FAM) mappent des plages d'ids d'énumération ; non revérifié contre `enums.js` du moteur Open3CL.

## Critères d'acceptation
- Chaque plage d'ids de FAM/ECS_FAM correspond à une entrée valide de `enums.js`.
- Script de contrôle automatisé (échoue si un id est inconnu).
- `validate_maisons.mjs` sans régression (EP ±10 % : 46/50).

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
(à compléter)
