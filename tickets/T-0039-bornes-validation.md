# T-0039 — Bornes de validation et d'import des saisies

- **Statut :** TODO
- **Priorité :** P1
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-05 (R-b, R-f / OBS-006, OBS-020, OBS-028)
- **Dépendances :** aucune

## Contexte / pourquoi
Acceptés sans erreur : fenêtres en nombre négatif, générateur incohérent avec sa famille (gaz + modèle PAC), surface de 1e7 m², année 9999 ; un très grand nombre de fenêtres bloque la maquette 3D.

## Critères d'acceptation
- `validate()` et l'import bornent nombres, surfaces, année, modèle ∈ ids de la famille, appoint ∈ APPOINT_IDS.
- La maquette 3D borne le nombre d'ouvertures dessinées.
- Tests pour chaque borne.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
(à compléter)
