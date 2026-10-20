# T-0017 — Réduire les écarts résiduels sur DPE réels (ponts thermiques, DPE 2187E0982013C)

- **Statut :** TODO
- **Priorité :** P2
- **Dépendances :** T-0013 (fait)

## Contexte / pourquoi
La validation T-0013 montre 4 maisons au-delà de ±10 % (variante A). Pour 3 d'entre elles la variante B (ponts repris du DPE) ramène l'écart à 1-7 % : notre génération des ponts thermiques depuis la géométrie surestime. La quatrième (2187E0982013C, +25 % même en B) a une autre cause. Seulement 39/50 maisons ont la même classe : réduire le biais A (+1,8 %) vers B (−0,4 %) aiderait.

## Approche envisagée
1. Comparer, sur les 50 maisons, les ponts du DPE (type de liaison, longueur) à ceux générés ; chercher les règles manquantes (planchers intermédiaires, refends, longueurs de liaison avec l'ouverture, absence de pont sur parois isolées par l'extérieur…).
2. Investiguer 2187E0982013C poste par poste (déperditions, besoins, rendements) contre le DPE d'origine.
3. Corriger `builder.mjs`, vérifier `npm run validate` (la baseline doit s'améliorer, jamais régresser), puis `npm run validate:update`.

## Critères d'acceptation
- Cause de 2187E0982013C identifiée et consignée (corrigée ou documentée comme non exprimable).
- Biais médian A rapproché de B ; EP à ±10 % ≥ 47/50 sans dégrader la classe (≥ 39/50).
- Tests unitaires ajoutés pour toute règle de ponts modifiée.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0013.

## Décisions / tests / problèmes
(à compléter)
