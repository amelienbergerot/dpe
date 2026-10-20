# T-0037 — Tests indépendants de l'horloge et date injectable

- **Statut :** TODO
- **Priorité :** P0
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-03 (T-1, C-1 / OBS-026)
- **Dépendances :** aucune

## Contexte / pourquoi
Les tests du panneau réglementaire exigent « 2026 en vigueur / 2027 à venir » avec l'horloge réelle : échec garanti à partir du 01/01/2027, ce qui bloque aussi `npm run deploy`.

## Critères d'acceptation
- Un module d'horloge unique (date locale, remplaçable).
- Tests à dates figées : veille / jour / lendemain de chaque jalon.
- Aucun test ne dépend du jour d'exécution (vérifié en simulant 2027).

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
