# T-0017 — Réduire les écarts résiduels sur DPE réels : génération des ponts thermiques

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0013 (fait)

## Contexte / pourquoi
La validation T-0013 montre 4 maisons au-delà de ±10 % (variante A). Pour 3 d'entre elles la variante B (ponts repris du DPE) ramène l'écart à 1-7 % : notre génération des ponts thermiques depuis la géométrie surestime. La quatrième (2187E0982013C, +25 % même en B) a une autre cause. Seulement 39/50 maisons ont la même classe : réduire le biais A (+1,8 %) vers B (−0,4 %) aiderait.

## Approche envisagée
1. Comparer, sur les 50 maisons, les ponts du DPE (type de liaison, longueur) à ceux générés ; chercher les règles manquantes (planchers intermédiaires, refends, longueurs de liaison avec l'ouverture, absence de pont sur parois isolées par l'extérieur…).
2. Investiguer 2187E0982013C poste par poste (déperditions, besoins, rendements) contre le DPE d'origine.
3. Corriger `builder.mjs`, vérifier `npm run validate` (la baseline doit s'améliorer, jamais régresser), puis `npm run validate:update`.

## Critères d'acceptation
- Cause de 2187E0982013C identifiée : **reportée au ticket T-0020** (hors ponts thermiques).
- Biais médian A rapproché de B ; EP à ±10 % ≥ 47/50 sans dégrader la classe (≥ 39/50). ✔ (49/50, biais −0,4 %, classe 39/50)
- Tests unitaires ajoutés pour toute règle de ponts modifiée. ✔

## Journal
- 2026-10-20 : ticket créé en clôturant T-0013.

## Décisions / tests / problèmes
- 2026-10-20 : diagnostic (`scratch_debug/ponts_diag.mjs`, `ponts_rules2.mjs`) sur les 50 maisons : le builder créait une liaison plancher haut / mur (type 3) pour chaque mur (1933 m, 695 W/K) alors que les DPE réels n'en déclarent que 158 m (80 W/K). Probabilité de déclaration mesurée : plafond léger ≈ 1-3 %, plafond lourd ≈ 60 % ; plancher bas lourd ≈ 46-55 %, léger sur terre-plein/vide sanitaire ≈ 42 %, léger sur autre adjacence ≈ 14 %.
- Règle retenue (`src/builder.mjs`) : liaison plancher haut / mur seulement si plafond lourd (dalle béton 8, entrevous terre-cuite 11) ; liaison plancher bas / mur si plancher lourd (8, 9, 11, 12) ou sur terre-plein / vide sanitaire. Le reste de la sur-déclaration (≈ 54 % des liaisons plancher bas) dépend du diagnostiqueur et n'est pas déterministe.
- Résultat variante A : EP ±10 % 46 -> 49/50, ±5 % 34 -> 40/50, biais +1,8 % -> −0,4 % (identique à la variante B), même classe 39/50 inchangé. Baseline mise à jour.
- Les liaisons plancher intermédiaire lourd (type 2) et refend (type 4), présentes dans 5 et 21 DPE (≈ 260 W/K au total sur les fixtures), restent non générées par le formulaire : option `plancherIntermediaireLourd`/`refendsLongueur` existante mais non exposée dans l'UI (candidat pour le mode avancé, T-0008).
- `validation/compare.mjs` : une amélioration n'est plus comptée comme régression (seule l'aggravation de |biais| ou de |écart| d'une maison échoue).
