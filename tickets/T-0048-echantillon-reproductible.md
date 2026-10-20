# T-0048 — Échantillon ADEME hors calibration reproductible

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-13 (D-4 / OBS-023, Q4)
- **Dépendances :** aucune

## Contexte / pourquoi
Le résultat « 646 maisons hors échantillon » n'est pas rejouable : l'ordre de l'API (`sort=_rand`) n'est pas démontré stable.

## Critères d'acceptation
- Stabilité de l'ordre vérifiée (deux requêtes identiques).
- Liste des `numero_dpe` de l'échantillon versionnée, et option de récupération par identifiants.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- **Q4 résolue** : deux requêtes identiques `sort=_rand` donnent le même ordre (et `sort=numero_dpe` aussi), mais le jeu grossit (686 910 maisons depuis 2026-01-01 aujourd'hui) : les lignes 1000-1999 d'une requête ultérieure ne seront plus les mêmes. D'où le rejeu par numéros.
- `validation/ademe_hors_echantillon_ids.json` : les 1000 `numero_dpe` évalués (aucun recouvrement avec le corpus de calibration versionné). `tools/fetch_ademe_ids.mjs` les récupère par lots de 40 (données minimisées, ordre conservé, introuvables comptés). `validation/hors_echantillon.mjs` (`npm run validate:hors-echantillon`) recalcule et compare au résultat publié (seuils de `compareAdeme`) ; `-- --update` met à jour le résultat.
- Vérifié : les 1000 DPE récupérés par identifiants redonnent exactement les chiffres publiés (646 convertibles, ±20 % 374, même étiquette 316, ±1 étiquette 571, biais −3,17 %), avec les données minimisées.
- Tests (hors réseau) : `test/echantillon_reproductible.test.mjs`.
