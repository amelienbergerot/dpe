# T-0045 — Corpus ADEME : retirer `_geopoint` et les champs `_*`

- **Statut :** DONE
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
- Constat confirmé : la regex du script ne retirait pas `_geopoint` (186 lignes sur 200 avec coordonnées précises).
- `tools/minimiser_ademe.mjs` (liste des champs retirés : tout `_*`, adresse, commune en clair, géocodage, identifiants BAN / RNB…) utilisé par `fetch_ademe_opendata.mjs` et en ligne de commande ; corpus nettoyé (10 clés retirées : _geopoint, _id, _i, _rand, _score, nom_commune_ban, nom_commune_brut, score_ban, statut_geocodage, provenance_id_rnb). Validation inchangée (aucun de ces champs n'est lu).
- `numero_dpe` conservé : identifiant public du registre, nécessaire à la reproductibilité (T-0048).
- **Décision laissée au porteur du projet (question Q3)** : l'historique Git (commit initial, déjà poussé sur le remote) contient encore les coordonnées ; le réécrire est coûteux si le remote est partagé. Les données sont publiques à la source (Licence Ouverte), mais contraires à la politique écrite du projet. Je n'ai pas réécrit l'historique.
- Tests : `test/minimisation_ademe.test.mjs`.
