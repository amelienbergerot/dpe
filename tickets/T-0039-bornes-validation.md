# T-0039 — Bornes de validation et d'import des saisies

- **Statut :** DONE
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
- `BORNES` + `bornes(S)` dans `validate()` : surface 5-5000 m², année 1000-2100, niveaux entiers 1-10, hsp 1,5-6 m, murs (≤ 200 m, ≤ 30 m), fenêtres (entier 1-100, ≤ 10 m), portes, planchers / toitures ≤ 5000 m², modèle de chauffage / ECS ∈ ids de la famille (indice de liste pour l'électrique), appoint ∈ APPOINT_IDS.
- Import : nombres au-delà de 1e6 ramenés à la valeur du modèle ; modèle incohérent, émetteur et appoint inconnus ramenés à une valeur valide (comportement déjà appliqué aux familles).
- Maquette 3D : au plus 60 ouvertures dessinées par groupe (nombre énorme = boucle bornée).
- Tests : `test/bornes.test.mjs` (7 tests, 22 bornes).
