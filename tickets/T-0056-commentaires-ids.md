# T-0056 — Commenter la source des correspondances d'identifiants du moteur

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation M-1
- **Dépendances :** aucune

## Contexte / pourquoi
Les correspondances d'ids (ex. id ECS = id chauffage − 40) sont écrites en dur et compressées dans `form.mjs`.

## Critères d'acceptation
- Chaque décalage ou plage porte un commentaire sur sa source dans `enums.js`.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- Légende de `FAM` (clés k, e, em, ids, off, ecs, comb) avec la source dans `enums.js`, les décalages exacts par bloc (gaz −40, fioul −40, bois −40, charbon −35, GPL −35), les correspondances explicites (chaudière électrique, poêles bouilleurs, réseau de chaleur) ; commentaires sur `ECS_FAM`, `ecsIdFor` et `APPOINT_IDS`. Les valeurs ont été relevées par `scratch_debug/enums_ids.mjs` dans le moteur 1.9.0 ; `test/catalogues.test.mjs` continue de les contrôler. Aucun changement de comportement.
