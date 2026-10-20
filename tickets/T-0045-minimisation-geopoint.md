# T-0045 — Corpus ADEME : retirer `_geopoint` et les champs `_*`

- **Statut :** TODO
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-09 (S-1 / OBS-022, Q3)
- **Dépendances :** aucune

## Contexte / pourquoi
186 lignes sur 200 du corpus versionné contiennent des coordonnées GPS précises, alors que le README annonce leur retrait.

## Critères d'acceptation
- Le script de récupération filtre `_geopoint` et tout champ commençant par `_`.
- Corpus régénéré sans ces champs ; test qui relit les clés du JSONL.
- Décision sur l'historique Git laissée au porteur du projet (non réécrit).

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
